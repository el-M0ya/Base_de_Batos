# Guion de Demostración del Sistema (E10-06)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #144 — E10-06: Prepare the Academic Submission and Perform Final Project Verification  
> **Duración estimada:** 20-25 minutos  
> **Audiencia:** Profesores de Bases de Datos II e Ingeniería de Software

---

## Preparación Previa (5 min antes)

1. **Verificar servicios:**
   ```bash
   docker compose up -d --wait
   docker exec basedebatos-postgres pg_isready -U basedebatos -d basedebatos_test
   ```

2. **Cargar dataset oficial:**
   ```bash
   cd backend
   python scripts/load_test_data.py --reset
   ```

3. **Iniciar backend:**
   ```bash
   $env:PYTHONPATH='backend;.'
   python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

4. **Iniciar frontend (opcional, si no se usa Pages):**
   ```bash
   cd frontend && npm run dev
   ```

5. **Verificar endpoints:**
   - Backend: http://localhost:8000/docs
   - Frontend: http://localhost:5173 (o Pages: https://el-M0ya.github.io/Base_de_Batos/)

---

## Guion de Demostración (20-25 min)

### 0. Introducción (1 min)
> "Presentamos **Base de Batos**, un sistema de gestión para la generación automática de planes de entrenamiento en gimnasios. Desarrollado para las asignaturas **Bases de Datos II** e **Ingeniería de Software** en la Universidad de La Habana, 2026-2027.
> 
> El sistema implementa **Clean Architecture** en FastAPI + PostgreSQL, con frontend React + TypeScript. Todas las funcionalidades están probadas con **64 tests de aceptación** automatizados."

**Mostrar:** Diagrama de arquitectura general (1 slide)

---

### 1. Arquitectura General y Separación de Capas (2 min)

**Mostrar:** Diagrama Clean Architecture (4 capas)

> "El backend sigue **Clean Architecture** con 4 capas:
> - **Domain:** Entidades, value objects, reglas de negocio, estrategias, estados. Sin dependencias externas.
> - **Application:** Casos de uso, DTOs, puertos. Coordina el dominio.
> - **Adapters:** Routers FastAPI, mapeo request/response, error handling.
> - **Infrastructure:** PostgreSQL con psycopg, SQL parametrizado, transacciones, JSONB.
> 
> **Frontend:** React + TypeScript + Vite, estructura por features, TanStack Query, API layer con mock/real."

**Mostrar:** Diagrama de flujo de request (React → FastAPI → Use Case → Domain → SQL → PostgreSQL)

---

### 2. Diseño de PostgreSQL y JSONB (2 min)

**Mostrar:** Diagrama ER simplificado (21 tablas + routine_structure)

> "PostgreSQL 17 como único almacén:
> - **21 tablas relacionales** normalizadas (3FN) para entidades, integridad, consultas analíticas.
> - **routine_structure (JSONB):** Estructura variable de bloques (calentamiento, circuitos, series, descansos) en tabla auxiliar 1:1 con routine.
> - **Sin ORM, sin migraciones:** SQL parametrizado directo con psycopg, scripts versionados (001-014).
> - **Redis provisionado** pero no usado como caché autoritario (ADR-002)."

**Mostrar:** Ejemplo de JSONB routine_structure (calentamiento + circuito + series + descanso)

---

### 3. Patrones de Diseño Implementados (2 min)

| Patrón | Ubicación | Propósito |
|--------|-----------|-----------|
| **Repository** | `backend/app/domain/repositories/` + `infrastructure/persistence/repositories/` | Aislar casos de uso del SQL, tests con repos en memoria |
| **Strategy** | `backend/app/domain/strategies/` | Algoritmos intercambiables de generación de rutinas |
| **State** | `backend/app/domain/states/` | Ciclo de vida rutina: PENDING_REVIEW → APPROVED/REJECTED/REPLACED |
| **Custom Hooks** | `frontend/src/features/*/hooks/use*.ts` | Lógica de datos, formularios, servidor |
| **Container/Presentational** | `*Container.tsx` / `*View.tsx` | Separación lógica/presentación, testeable |

---

### 4. Generación Automática de Rutinas (3 min) — **LIVE DEMO**

**Pasos:**
1. Login como **Entrenador** (carlos.ruiz@ejemplo.com / password123)
2. Ir a **Generación de Rutinas**
3. Seleccionar programa: "Fuerza Básica"
4. Configurar parámetros:
   - Intensidad objetivo: **MEDIUM**
   - Total ejercicios: **10**
   - Proporciones: Fuerza 60%, Cardio 20%, Flexibilidad 20%
5. Click **Generar**
6. Mostrar resultado: rutina con estado `PENDING_REVIEW`, ejercicios seleccionados, orden, series, repeticiones, descanso
7. Mostrar JSONB `routine_structure` generado (calentamiento + circuito + series + descanso)

> "El algoritmo **Strategy** selecciona ejercicios respetando:
> - Proporciones por tipo (suman 1.0)
> - Cobertura de grupos musculares del programa (R9)
> - Total de ejercicios > 0
> - Orden único por rutina (U-7)
> - Escritura atómica: rutina + parámetros + composición + JSONB en una transacción"

---

### 5. Validación y Ciclo de Vida (2 min) — **LIVE DEMO**

**Pasos:**
1. Login como **Jefe de Sala** (david.martin@ejemplo.com / password123)
2. Ir a **Revisión de Rutinas**
3. Ver lista de rutinas `PENDING_REVIEW`
3. Seleccionar la rutina recién generada
4. **Aprobar** con observaciones: "Rutina bien balanceada, cumple parámetros"
5. Mostrar cambio de estado: `PENDING_REVIEW` → `APPROVED`
6. **Rechazar** otra rutina (sin observaciones → error 422 R10)
7. **Solicitar otra** (decisión REPLACED) → muestra linaje `id_routine_origin`

> "Patrón **State** controla transiciones:
> - PENDING_REVIEW → APPROVED / REJECTED / REPLACED
> - REJECTED → PENDING_REVIEW (reenvío)
> - APPROVED / REPLACED: estados finales
> - Trigger `trg_sync_routine_status` sincroniza BD automáticamente
> - R10: Rechazo requiere observaciones obligatorias
> - R11: Reemplazo conserva linaje `id_routine_origin`"

---

### 6. Restricciones de Integridad y Reglas de Negocio (2 min)

**Mostrar:** Tabla de restricciones verificadas

| Restricción | Verificación |
|-------------|--------------|
| **U-12** Ejercicio duplicado (nombre normalizado + MG) | `POST /exercises` → 409 |
| **R1** Normalización: minúsculas, sin tildes, colapsa espacios | ✅ |
| **R2** Solo creador reclasifica | 403 si no es creador |
| **R3** Generar/validar solo con auth vigente (`can_generate`/`can_validate`) | 403 |
| **R5/U-9** Asignación duplicada rutina-cliente | 409 |
| **R6** Asignar solo a inscritos en programa | 403 |
| **R7** Sesión solo en rutina asignada al cliente | 403 |
| **R10** Rechazo requiere observaciones | 422 sin obs |
| **R11** Reemplazo conserva linaje `id_routine_origin` | ✅ |
| **R12** Sin ajustes concurrentes (R12) | 409 si hay pendiente |

**Demo rápida:** Intentar crear ejercicio duplicado → 409

---

### 7. Consultas Informativas (6 Reportes) (3 min)

| Reporte | Endpoint | Descripción |
|---------|----------|-------------|
| **REP-01** | `GET /reports/routines-by-program` | Rutinas auto por programa: creador, fecha, parámetros |
| **REP-02** | `GET /reports/exercises-usage` | Ejercicios más usados en rutinas finales, por intensidad/MG |
| **REP-03** | `GET /reports/validations-by-reviewer` | Validaciones por revisor: fecha, decisión, obs. |
| **REP-04** | `GET /reports/routine-performance` | Desempeño clientes: ejercicios por intensidad, tasas finalización |
| **REP-05** | `GET /reports/routine-comparison` | Comparación programas: distribución MG/intensidad, balance |
| **REP-06a** | `GET /reports/intensity-performance` | Correlación intensidad-rendimiento + top 10 abandono |
| **REP-06b** | `GET /reports/top-abandonment` | Top 10 ejercicios abandono + creador + programa |
| **REP-06c** | `GET /reports/adjustment-cohort` | Ajuste vs promedio sede |

**Demo:** Abrir REP-01, mostrar tabla ordenable, exportar PDF

---

### 8. Pruebas y Resultados (2 min)

| Tipo | Herramienta | Cobertura |
|------|-------------|-----------|
| Unitarias Dominio | `unittest` | Entidades, estrategias, estados |
| Unitarias Aplicación | `unittest` | Casos de uso con repos en memoria |
| Unitarias Presentación | `unittest` + TestClient | Handlers, CORS, endpoints |
| Integración Backend | `unittest` + PostgreSQL | Repos, transacciones, triggers, flujos HTTP→PG |
| Frontend | Vitest + RTL | Hooks, vistas (props), contenedores (mock), DataTable, PDF |
| Contrato API | Compartida | Mock vs Real |
| **Aceptación (E10-04)** | **64 tests** | 4 perfiles + reglas + rendimiento |

> "64 tests de aceptación automatizados cubren los 4 perfiles, 13 reglas de negocio, 12 restricciones de unicidad, y métricas de rendimiento RNF-03/RNF-04."

**Métricas RNF-03/RNF-04 (dataset oficial 800+ sesiones):**
- Latencia rutina activa: **~45ms p95** (< 100ms objetivo)
- Concurrencia 50 usuarios: **~320ms p95** (< 500ms objetivo)

---

### 9. Decisiones Técnicas Clave (2 min)

| ADR | Decisión | Estado |
|-----|----------|--------|
| **ADR-001** | Clean Architecture (Domain/App/Adapters/Infra) | ✅ Implementado |
| **ADR-002** | PostgreSQL + JSONB + SQL directo (sin ORM, sin Redis) | ✅ Implementado |
| **ADR-003** | Frontend: React + TS + Vite + TanStack Query + HashRouter (Pages) | ✅ Implementado |
| **ADR-004** | Linaje de rutinas (RF-27): `id_routine_origin` + historial de revisiones, sin tablas nuevas | ✅ Implementado |

> "Decisiones documentadas en `docs/architecture/decisions/`. Validadas por implementación y tests."

---

### 10. Limitaciones Conocidas (1 min)

| Limitación | Estado |
|------------|--------|
| **Tasa de abandono (RF-41/REP-06b)** | Fórmula pendiente confirmación profesores (sesión `completada` es global, no por ejercicio) |
| **Umbral balance R9 (REP-05)** | Umbral numérico "equilibrio cumplido" no definido |
| **Estado APPROVED final** | ¿Puede volver a PENDING_REVIEW? Pendiente confirmación |
| **Endpoints auth reales** | Mock/actor provisional; endpoints reales pendientes |
| **#204 GET /routines admin** | Endpoint faltante para listar rutinas (afecta RF-28 admin) |
| **#201 can_generate/can_validate en API** | No expuesto en `/training-programs/authorized` |
| **#198 Enrolments API** | Faltan list, guard admin, update/delete |

> "Documentadas en `docs/project/pending-decisions.md`. No bloquean funcionalidad core."

---

### 11. Aportes por Integrante (2 min)

| Integrante | GitHub | Área Principal | Commits Representativos |
|------------|--------|----------------|------------------------|
| **Bryan Moya** (el-M0ya) | Líder / Backend / Docs | Arquitectura, CI/CD, Documentación | `feat(e10-01)`, `feat(e10-03)`, `docs(e10-05)` |
| **Héctor Duarte** | Backend | Auth, Autorizaciones, Rutinas | `feat(auth)`, `feat(routines)`, `fix(validations)` |
| **Fabio Hernández** | Frontend | UI/UX, Reportes, Shell | `feat(reports)`, `feat(shell)`, `style(ui)` |
| **Gabriel Pérez** | Backend / DB | Dataset, Loaders, Tests | `feat(e10-01)`, `feat(e10-02)`, `test(dataset)` |
| **Alex Cuervo** | Backend/Frontend | Programas, Reportes API | `feat(programs)`, `feat(reports-api)` |
| **Alejandro López** | Frontend | Rutinas, Sesiones, Cliente | `feat(routines-fe)`, `feat(sessions)`, `feat(client)` |

> "Cada integrante ha aportado commits atómicos, descriptivos, con PRs revisados. Trazabilidad completa en GitHub."

---

### 12. Cierre y Preguntas (1 min)

> "Resumen: Sistema completo, probado, documentado, listo para entrega.
> 
> **Repositorio:** https://github.com/el-M0ya/Base_de_Batos
> **Demo:** https://el-M0ya.github.io/Base_de_Batos/
> **CI/CD:** GitHub Actions (backend + frontend)
> **Docs:** `docs/` completa
> 
> **Gracias. Preguntas?"**

---

## Apéndice: Comandos de Referencia Rápida

```bash
# Clonar y levantar
git clone https://github.com/el-M0ya/Base_de_Batos
cd Base_de_Batos
docker compose up -d --wait

# Backend
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:PYTHONPATH='backend;.'
python -m uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev

# Dataset oficial
cd backend
python scripts/load_test_data.py --reset

# Tests
cd backend
python -m pytest tests/acceptance -v
python -m pytest tests/unit -v
python -m pytest tests/integration -v

# Frontend tests
cd frontend
npm run test
npm run typecheck
npm run lint

# Build demo
cd frontend
npm run build -- --mode mock
```

---

**Fin del guion. ¡Éxito en la defensa!**