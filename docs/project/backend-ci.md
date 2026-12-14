# Backend Continuous Integration (E10-03)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #141 — E10-03: Configure Backend Continuous Integration and Automated Tests  
> **Fecha:** 2026-12-14  
> **Versión:** 1.0

---

## 1. Propósito

Este documento describe la configuración de GitHub Actions para el backend que ejecuta automáticamente las pruebas en Pull Requests que afecten al backend, garantizando que:

1. **Calidad del código**: tipos correctos (mypy), estilo (ruff)
2. **Pruebas unitarias**: tests de dominio, aplicación, presentación (`tests/unit`)
3. **Pruebas de integración**: con PostgreSQL real, schema scripts (001-014), dataset oficial, tests verticales (`tests/integration`)
4. **Validación SQL**: integridad referencial, triggers, constraints
5. **End-to-end API**: servidor FastAPI real, health check, pruebas contra API real

---

## 2. Workflow: `.github/workflows/backend.yml`

### 2.1 Triggers

```yaml
on:
  push:
    branches: [main]
    paths:
      - 'backend/**'
      - '.github/workflows/backend.yml'
  pull_request:
    branches: [main]
    paths:
      - 'backend/**'
      - '.github/workflows/backend.yml'
```

- Se ejecuta en push a `main` y en PRs hacia `main`
- **Path filtering**: solo si cambian archivos en `backend/**` o el propio workflow
- **Concurrency**: cancela runs anteriores del mismo commit (`backend-${{ github.ref }}`)

### 2.2 Jobs

| Job | Nombre | Depende de | Descripción |
|-----|--------|------------|-------------|
| `quality` | Tipos, estilo y pruebas unitarias | — | mypy, ruff, pytest unit |
| `integration` | Pruebas de integración con PostgreSQL | `quality` | BD real, schema scripts, dataset, tests verticales |
| `sql-validation` | Validación de scripts SQL | `quality` | FKs, triggers, constraints |
| `e2e-api` | Pruebas end-to-end de API | `integration` | FastAPI real, health check, API tests |

---

## 3. Job `quality` — Tipos, Estilo y Pruebas Unitarias

```yaml
runs-on: ubuntu-latest
working-directory: backend
```

**Pasos:**
1. `actions/checkout@v4`
2. `actions/setup-python@v5` — Python 3.11, cache pip
3. `pip install -r requirements.txt`
4. `python -m mypy .` — verificación de tipos estáticos
5. `python -m ruff check .` — linting estilo
6. `python -m pytest tests/unit -v --tb=short` — pruebas unitarias

**Cubre:**
- Dominio: entidades, value objects, estrategias, estados
- Aplicación: casos de uso con repositorios en memoria
- Presentación: manejadores de errores, CORS, dependencias

---

## 4. Job `integration` — Pruebas de Integración con PostgreSQL

```yaml
needs: quality
runs-on: ubuntu-latest
services:
  postgres:
    image: postgres:17-alpine
    env:
      POSTGRES_USER: basedebatos
      POSTGRES_PASSWORD: basedebatos
      POSTGRES_DB: basedebatos_test
    ports: ["5432:5432"]
    options: healthcheck pg_isready...
```

**Pasos:**
1. Checkout + setup Python + install deps
2. **Wait for PostgreSQL** — loop `pg_isready` hasta 30 intentos
3. **Apply schema scripts** — `apply_schema_scripts()` (scripts 001-014 en orden)
4. **Load official dataset** — `python scripts/load_test_data.py --reset`
4. **Run integration tests** — `pytest tests/integration -v --tb=short`

**Cubre:**
- Repositorios SQL reales
- Transacciones y gestor de transacciones
- Restricciones U-1 a U-12, triggers, reglas R1-R13
- Flujos verticales HTTP → PostgreSQL

---

## 5. Job `sql-validation` — Validación de Scripts SQL

```yaml
needs: quality
runs-on: ubuntu-latest
```

**Validaciones:**
- **Foreign keys**: `COUNT(*) FROM information_schema.table_constraints WHERE constraint_type = 'FOREIGN KEY'` > 0
- **Triggers**: `COUNT(*) FROM information_schema.triggers WHERE trigger_schema = 'public'` > 0
- **Unique constraints**: conteo constraints UNIQUE
- **Check constraints**: conteo constraints CHECK
- **Scripts aplicados en orden**: re-ejecutar `apply_schema_scripts()` sin errores

---

## 6. Job `e2e-api` — Pruebas End-to-End de API

```yaml
needs: integration
services:
  postgres: (mismo que integration)
```

**Pasos:**
1. Checkout + setup Python + install deps
2. Wait for PostgreSQL
4. **Apply schema + load dataset** — `apply_schema_scripts()` + `load_test_data.py --reset`
5. **Start FastAPI** — `nohup uvicorn app.main:app --host 0.0.0.0 --port 8000 > uvicorn.log 2>&1 &`
5. **Health check** — loop `curl -f http://localhost:8000/health` hasta 10 intentos
6. **Run API tests** — `pytest tests/integration -k "e2e or api" -v --tb=short`
7. **Cleanup** — `pkill -f "uvicorn app.main:app"`

---

## 7. Ejecución Local

### 7.1 Pre-requisitos

```bash
# Levantar PostgreSQL y Redis
docker compose up -d

# Verificar PostgreSQL
docker exec basedebatos-postgres pg_isready -U basedebatos -d basedebatos_test

# Instalar dependencias
cd backend
pip install -r requirements.txt
pip install mypy ruff pytest pytest-asyncio httpx
```

### 7.2 Ejecutar Checks Individuales

```bash
cd backend

# Tipos (mypy)
python -m mypy .

# Estilo (ruff)
python -m ruff check .

# Pruebas unitarias
python -m pytest tests/unit -v --tb=short

# Pruebas de integración (requiere PostgreSQL corriendo)
# Primero aplicar schema y cargar dataset
python -c "
import asyncio, sys
sys.path.insert(0, '.')
from tests.integration.support.database import apply_schema_scripts
asyncio.run(apply_schema_scripts())
"
python scripts/load_test_data.py --reset

# Pruebas de integración
python -m pytest tests/integration -v --tb=short

# Validación SQL
python -c "
import psycopg
conn = psycopg.connect('host=localhost port=5432 dbname=basedebatos_test user=basedebatos password=basedebatos', autocommit=True)
with conn.cursor() as cur:
    cur.execute('SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_type = '\''FOREIGN KEY'\''')
    print(f'FKs: {cur.fetchone()[0]}')
    cur.execute('SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema = '\''public'\''')
    print(f'Triggers: {cur.fetchone()[0]}')
conn.close()
"
```

### 7.3 Ejecutar E2E API Local

```bash
cd backend

# 1. Preparar BD
python -c "
import asyncio, sys
sys.path.insert(0, '.')
from tests.integration.support.database import apply_schema_scripts
asyncio.run(apply_schema_scripts())
"
python scripts/load_test_data.py --reset

# 2. Iniciar FastAPI
nohup uvicorn app.main:app --host 0.0.0.0 --port 8000 > uvicorn.log 2>&1 &
sleep 5

# 3. Verificar health
curl -f http://localhost:8000/health

# 4. Ejecutar tests E2E
python -m pytest tests/integration -k "e2e or api" -v --tb=short

# 5. Cleanup
pkill -f "uvicorn app.main:app"
```

---

## 8. Configuración de Base de Datos de Pruebas

### 8.1 Nombre de Base de Datos

**Obligatorio**: `basedebatos_test` (o cualquier nombre que termine en `_test`)

El guard `_guard_test_database_name()` en `tests/integration/support/database.py` bloquea operaciones destructivas si el nombre no termina en `_test`.

### 8.2 Variables de Entorno

| Variable | Valor por Defecto | Descripción |
|----------|-------------------|-------------|
| `TEST_DB_HOST` | `localhost` | Host PostgreSQL |
| `TEST_DB_PORT` | `5432` | Puerto PostgreSQL |
| `TEST_DB_NAME` | `basedebatos_test` | **Debe terminar en `_test`** |
| `TEST_DB_USER` | `basedebatos` | Usuario |
| `TEST_DB_PASSWORD` | `basedebatos` | Contraseña |

### 8.3 Seguridad

El script `load_test_data.py` y `test_db_manager.py` validan que `TEST_DB_NAME` termine en `_test` antes de cualquier operación destructiva (`DROP DATABASE`, `TRUNCATE`, etc.).

---

## 9. Dependencias de Testing

Añadir a `backend/requirements.txt` (si no están):

```txt
# Testing
pytest>=8.0.0
pytest-asyncio>=0.23.0
httpx>=0.27.0
mypy>=1.10.0
ruff>=0.5.0
```

---

## 10. Troubleshooting

| Problema | Causa | Solución |
|----------|-------|----------|
| `pg_isready` falla en CI | PostgreSQL no listo | Aumentar `health-interval` / `health-retries` |
| `ModuleNotFoundError: psycopg` | Deps no instaladas | Verificar `pip install -r requirements.txt` |
| `connection refused` en CI | Puerto 5432 no expuesto | Verificar `services.postgres.ports` |
| `UniqueViolation` en load | BD no limpia | Usar `--reset` o `reset_test_database()` |
| `CheckViolation: Session date` | Fecha sesión < asignación | `create_sessions` usa `assignment_dates` mapping |
| `ForeignKeyViolation` en adjustment | Rutina resultante no existe | Usar `rid + 10` o `None` en lugar de `rid + 100` |

---

## 11. Referencias

- **Issue #141**: E10-03 Configure Backend Continuous Integration and Automated Tests
- **Issue #140**: E10-02 Implement the Reproducible Test Data Loading Script
- **Issue #90**: E2-07 Implement the Routine Repository and JSONB Persistence
- **Issue #91**: E2-08 FastAPI: Dependency Injection, Exercise Routes, HTTP Errors, and Vertical Integration
- **Issue #72**: E3-10 Add frontend CI and publish the static demo on GitHub Pages
- **ADR-002**: PostgreSQL + JSONB + Direct SQL
- **Scripts SQL**: `backend/database/scripts/001_*` a `014_*`
- **Dataset oficial**: `backend/tests/testdata/dataset.py`
- **Loader**: `backend/scripts/load_test_data.py`