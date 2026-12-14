# Procedimiento de Carga Reproducible de Datos de Prueba (E10-02)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #140 — E10-02: Implement the Reproducible Test Data Loading Script  
> **Fecha:** 2026-12-14  
> **Versión:** 1.0

---

## 1. Propósito

Este documento describe el procedimiento automatizado para preparar la base de datos de pruebas y cargar el dataset oficial de E10-01. El procedimiento:

- Es **reproducible y determinista**: ejecuciones repetidas generan resultados idénticos
- Usa **Python y `psycopg`** (sin depender de `psql`)
- Ejecuta los **scripts SQL en orden** (001–014)
- **Respeta la restricción crítica**: solo opera sobre bases cuyo nombre termina en `_test`
- **Valida** conteos mínimos, integridad referencial y triggers post-carga

---

## 2. Requisitos Previos

- PostgreSQL 17 accesible en `localhost:5432` (o configurado via variables de entorno)
- Usuario `basedebatos` con permisos para crear bases de datos
- Python 3.11+ con dependencias de `backend/requirements.txt`
- Docker Compose levantado (`docker compose up -d`) para PostgreSQL y Redis

---

## 3. Variables de Entorno

| Variable | Valor por Defecto | Descripción |
|----------|-------------------|-------------|
| `TEST_DB_HOST` | `localhost` | Host de PostgreSQL |
| `TEST_DB_PORT` | `5432` | Puerto de PostgreSQL |
| `TEST_DB_NAME` | `basedebatos_test` | **Debe terminar en `_test`** |
| `TEST_DB_USER` | `basedebatos` | Usuario de PostgreSQL |
| `TEST_DB_PASSWORD` | `basedebatos` | Contraseña de PostgreSQL |

> **Importante**: La variable `TEST_DB_NAME` **debe terminar en `_test`**. El script rechazará la ejecución si no se cumple, como medida de seguridad para evitar operaciones destructivas en bases de producción o desarrollo.

---

## 4. Scripts Disponibles

### 4.1 `backend/scripts/load_test_data.py` — Script Principal

Carga completa del dataset oficial con validación.

```bash
# Carga completa con reset (elimina y recrea la BD)
python backend/scripts/load_test_data.py --reset

# Carga sin reset (asume BD existente con esquema)
python backend/scripts/load_test_data.py

# Solo validar datos existentes
python backend/scripts/load_test_data.py --validate-only

# Sobrescribir nombre de BD (debe terminar en _test)
TEST_DB_NAME=mi_bd_test python backend/scripts/load_test_data.py --reset
```

**Códigos de salida:**
- `0` — Éxito
- `1` — Validación fallida o error
- `2` — Guardia de seguridad (nombre de BD no termina en `_test`)

### 4.2 `backend/scripts/test_db_manager.py` — Gestor de BD de Pruebas

Módulo reutilizable para gestión programática de la BD de pruebas.

```python
from backend.scripts.test_db_manager import (
    ensure_test_database_ready,
    reset_test_database,
    validate_test_database,
    get_connection,
)

# Preparar BD (crear si no existe, aplicar esquema)
ensure_test_database_ready()

# Reset completo (drop, create, apply schema)
reset_test_database()

# Validar BD existente
validation = validate_test_database()
print(validation["schema_valid"])  # True/False

# Conexión directa para consultas custom
conn = get_connection()
```

### 4.3 `backend/tests/testdata/loaders.py` — Cargadores Modulares

Para cargar partes específicas del dataset de forma granular.

```python
from backend.tests.testdata.loaders import (
    load_sites,
    load_muscle_groups,
    load_trainers,
    load_clients,
    load_workout_programs,
    load_exercises,
    load_routines,
    load_assignments,
    load_sessions,
    load_adjustment_requests,
    load_full_dataset,
)

# Carga completa
result = load_full_dataset()

# Carga granular
site_ids = load_sites()
muscle_groups = load_muscle_groups()
trainers = load_trainers()
# ...
```

---

## 5. Procedimiento de Ejecución

### 5.1 Preparación del Entorno

```bash
# 1. Levantar PostgreSQL y Redis
docker compose up -d

# 2. Verificar que PostgreSQL está listo
docker exec basedebatos-postgres pg_isready -U basedebatos

# 3. Instalar dependencias Python
cd backend
pip install -r requirements.txt
```

### 5.2 Ejecución Estándar (con reset)

```bash
cd backend
python scripts/load_test_data.py --reset
```

**Salida esperada:**
```
============================================================
Reproducible Test Data Loader (E10-02)
============================================================
Target database: basedebatos_test
Host: localhost:5432
------------------------------------------------------------
  [INFO] Resetting test database...
  [INFO] Dropping test database 'basedebatos_test'...
  [INFO] Creating test database 'basedebatos_test'...
  [INFO] Applying schema scripts...
  [INFO] Schema applied successfully
  [INFO] Loading official test dataset...
  [INFO] Dataset loaded successfully
  [INFO] Validating loaded data...
  Minimum requirements check:
  ✓ sites: 3 (minimum: 3)
  ✓ muscle_groups: 8 (minimum: 8)
  ✓ programs: 4 (minimum: 4)
  ✓ admins: 1 (minimum: 1)
  ✓ trainers: 6 (minimum: 6)
  ✓ trainers_with_validate: 3 (minimum: 2)
  ✓ clients: 60 (minimum: 60)
  ✓ exercises: 150 (minimum: 150)
  ✓ routines: 40 (minimum: 40)
  ✓ assignments: 60 (minimum: 1)
  ✓ sessions: 800 (minimum: 800)
  ✓ adjustment_requests: 15 (minimum: 15)
  [INFO] Running database integrity validation...
  ✓ Schema valid (all expected tables present)
  ✓ Foreign key constraints present
  ✓ Triggers present
  ✓ All expected trigger functions present
------------------------------------------------------------
✓ All validations passed! Dataset loaded successfully.
============================================================
```

### 5.3 Verificación de Determinismo

```bash
# Ejecutar dos veces y comparar
python scripts/load_test_data.py --reset
python scripts/load_test_data.py --reset

# Ambos deben producir exactamente los mismos conteos
```

---

## 6. Validaciones Post-Carga

El script verifica automáticamente:

### 6.1 Conteos Mínimos (E10-01)

| Entidad | Mínimo | Verificación |
|---------|--------|--------------|
| Sitios | 3 | ✓ |
| Grupos musculares | 8 | ✓ |
| Programas | 4 | ✓ |
| Admin | 1 | ✓ |
| Entrenadores | 6 | ✓ |
| Entrenadores con `can_validate` | ≥2 | ✓ |
| Clientes | 60 | ✓ |
| Ejercicios | 150 | ✓ |
| Rutinas | 40 | ✓ |
| Asignaciones | ≥1 | ✓ |
| Sesiones | 800+ | ✓ |
| Solicitudes de ajuste | 15 | ✓ |

### 6.2 Integridad de Base de Datos

- ✅ Todas las tablas esperadas existen (21 tablas)
- ✅ Claves foráneas válidas (FK count > 0)
- ✅ Triggers presentes (5 funciones de trigger esperadas)
- ✅ Funciones de trigger específicas:
  - `check_trainer_user_role`
  - `check_client_user_role`
  - `sync_routine_status_from_validate`
  - `verify_adjustment_trainer`
  - `enforce_session_not_before_assignment`

### 6.3 Reglas de Negocio (R1–R13)

- **R1/U-12**: Ejercicios duplicados (mismo nombre normalizado + mismo MG) → constraint unique
- **R3**: Entrenador genera solo con autorización vigente → FK `authorises` + check `can_generate`
- **R5/U-9**: Asignación duplicada rutina-cliente → constraint unique
- **R6**: Asignación solo a inscritos → FK `inscribed` + trigger
- **R10**: Rechazo requiere observaciones → trigger `sync_routine_status_from_validate`
- **R12**: Sin solicitudes concurrentes → constraint unique en `request`

---

## 7. Determinismo

El dataset es **determinista por diseño**:

- **IDs fijos**: Sitios (1-3), Programas (1-4), MG (1-8), Admin (1), Trainers (2-7), Clientes (100-159), Ejercicios (1-150), Rutinas (1-40)
- **Datos fijos**: Nombres, emails, fechas, descripciones predefinidos
- **Distribución algorítmica**: Ejercicios por tipo/intensidad/MG calculados determinísticamente
- **Ejecuciones repetidas** sobre BD limpia producen **conteos idénticos**

```bash
# Verificar determinismo
python scripts/load_test_data.py --reset 2>&1 | grep -E "(sites|exercises|sessions):"
python scripts/load_test_data.py --reset 2>&1 | grep -E "(sites|exercises|sessions):"
# Ambas salidas deben ser idénticas
```

---

## 8. Integración con CI/CD

Para usar en GitHub Actions (E10-03):

```yaml
# .github/workflows/backend-ci.yml
- name: Setup test database
  run: |
    docker compose up -d
    sleep 10
    cd backend
    pip install -r requirements.txt
    python scripts/load_test_data.py --reset
```

---

## 9. Solución de Problemas

| Problema | Causa | Solución |
|----------|-------|----------|
| `psycopg.OperationalError: connection refused` | PostgreSQL no listo | Esperar `docker exec basedebatos-postgres pg_isready` |
| `UniqueViolation: duplicate key` | BD no limpia | Usar `--reset` o `reset_test_database()` |
| `ForeignKeyViolation` | Datos inconsistentes | Verificar orden de carga (loaders.py) |
| `CheckViolation: Session date cannot precede assignment` | Fecha sesión < asignación | `create_sessions` usa `assignment_dates` |
| `NameError: RequestStatus` | Import faltante | Importar desde `app.domain.entities.adjustment_request` |
| `ERROR: Test database name must end in '_test'` | Nombre inválido | Usar `basedebatos_test` o `*_test` |

---

## 10. Archivos Relacionados

| Archivo | Descripción |
|---------|-------------|
| `backend/scripts/load_test_data.py` | Script principal de carga |
| `backend/scripts/test_db_manager.py` | Gestor reutilizable de BD `_test` |
| `backend/tests/testdata/dataset.py` | Definición del dataset oficial |
| `backend/tests/testdata/builders.py` | Builders de entidades |
| `backend/tests/testdata/loaders.py` | Cargadores modulares |
| `backend/tests/testdata/factories.py` | Factories para casos borde |
| `backend/tests/unit/testdata/test_dataset_consistency.py` | Tests de consistencia |
| `backend/tests/integration/support/database.py` | Soporte BD async (E2-06/E2-07) |
| `docs/project/test-dataset-design.md` | Diseño del dataset (E10-01) |

---

## 11. Referencias

- **Issue #140**: E10-02 Implement the Reproducible Test Data Loading Script
- **Issue #139**: E10-01 Design the Official Test Dataset and Reusable Builders
- **Issue #89**: E2-06 PostgreSQL Persistence: Transactions, Test Database, and Exercise Repository
- **Issue #28**: E1-10 Create a Script to Initialize a Database from Scratch
- **ADR-002**: PostgreSQL + JSONB + Direct SQL
- **Scripts SQL**: `backend/database/scripts/001_*` a `014_*`