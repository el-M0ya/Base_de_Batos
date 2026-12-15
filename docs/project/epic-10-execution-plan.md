# Plan de Ejecución de la Épica 10: Test Data, System Verification, and Project Closeout

> **Proyecto:** Base de Batos — Sistema de generación automática de planes de entrenamiento  
> **Épica principal:** #102 — [E10] Test Data, System Verification, and Project Closeout  
> **Fecha:** 2026-12-14  
> **Versión:** 1.1 (Revisión FASE 0)  
> **Estado:** Planificación (FASE 0) — Pendiente de aprobación

---

## 1. Resumen y Objetivos de E10

La Épica 10 no desarrolla nuevas funcionalidades de negocio. Su objetivo es **garantizar que las funcionalidades implementadas en las épicas anteriores funcionan correctamente, pueden probarse de forma reproducible y están preparadas para su entrega académica**.

### Objetivos específicos:
1. **E10-01** — Diseñar e implementar el dataset oficial de pruebas con builders reutilizables
2. **E10-02** — Implementar el script reproducible de carga de datos de prueba (solo BD `_test`)
3. **E10-03** — Configurar CI del backend con pruebas automatizadas (GitHub Actions)
4. **E10-04** — Ejecutar pruebas de aceptación y regresión del sistema completo (4 perfiles)
5. **E10-05** — Completar documentación técnica y manuales del sistema
6. **E10-06** — Preparar la entrega académica y verificación final (instalación limpia, GitHub Pages, demo)

---

## 2. Estado Inicial del Proyecto (Actualizado)

### 2.1 Epics completadas (✅)
| Épica | Completadas / Total | Estado |
|-------|---------------------|--------|
| E0 — Planificación y gobierno | 10 / 10 | ✅ |
| E1 — Base de datos e infraestructura SQL | 11 / 11 | ✅ |
| E2 — Backend y Clean Architecture | 14 / 14 | ✅ |
| E3 — Frontend foundations | 10 / 10 | ✅ |
| E4 — Autenticación, usuarios y catálogos | 7 / 7 | ✅ |
| E5 — Ejercicios, autorizaciones e inscripciones | 6 / 6 | ✅ |
| E6 — Generación de rutinas | 4 / 4 | ✅ |
| E7 — Validación del ciclo de vida | 4 / 4 | ✅ |
| E8 — Asignación, sesiones y ajustes | 8 / 8 | ✅ |
| **E9 — Informes y exportación** | **6 / 6** | **✅** |

> **Nota:** Según estado actual de GitHub (verificado 2026-12-14), las seis issues hijas de E9 (#133 a #138) están **cerradas**. La épica padre #101 permanece abierta pero sus tareas están completadas. La issue #130 (E8-06) también está **cerrada**.

### 2.2 Épica 10 — Pendiente (⬜)
| Issue | Título | Estado | Asignado | Dependencias (según issues #139–#144) |
|-------|--------|--------|----------|----------------------------------------|
| #139 | E10-01: Diseñar dataset oficial y builders | ⬜ | GaboPS1016 | #29 (E1-11), #87 (E2-02), #89 (E2-06) |
| #140 | E10-02: Script reproducible de carga | ⬜ | GaboPS1016 | E10-01, #28 (E1-10), #89 (E2-06) |
| #141 | E10-03: CI backend y pruebas automatizadas | ⬜ | el-M0ya, HectorDuarte911 | #90 (E2-07), #91 (E2-08), E10-02, #72 (E3-10) |
| #142 | E10-04: Pruebas de aceptación y regresión | ⬜ | Kaik0405 | #109 (E4-07), #115 (E5-06), #120 (E6-05), #124 (E7-04), #132 (E8-08), #138 (E9-06), E10-02 |
| #143 | E10-05: Documentación técnica y manuales | ⬜ | el-M0ya, Fabio-Pilot | E10-04, #29 (E1-11), #91 (E2-08), #72 (E3-10) |
| #144 | E10-06: Entrega académica y verificación final | ⬜ | el-M0ya | E10-03, E10-04, E10-05, #72 (E3-10) |

> **Regla:** Las dependencias se toman **exactamente** de las issues #139–#144 en GitHub. No se omiten aunque las issues correspondientes estén cerradas.

### 2.3 Issues abiertos relacionados (fuera de E10) — Impacto en E10-04
| Issue | Título | Estado | Impacto en pruebas de aceptación (E10-04) |
|-------|--------|--------|--------------------------------------------|
| **#204** | Let administrators list routines: GET /routines | Abierto | **Bloqueo parcial**: Afecta verificación de RF-28 (asignación de rutinas) y RF-35 (REP-01). El administrador necesita listar rutinas para asignarlas. Se puede probar asignación vía API directa, pero la interfaz de administración queda incompleta. |
| **#201** | Report can_generate / can_validate in GET /training-programs/authorized | Abierto | **Defecto conocido**: Afecta verificación de RF-18/R3 (autorización generación) y RF-25/R26 (validación). El frontend no recibe las capacidades por programa; los tests de aceptación deben verificar autorización en backend directamente. |
| **#198** | Enrolments API: add admin guard, list endpoint and update/delete | Abierto | **Dependencia externa**: Afecta verificación de RF-17 (inscripción cliente) y RF-6/R6 (asignación solo a inscritos). Faltan endpoint de listado y guard de admin. Los tests pueden usar API directa con usuario admin provisional, pero la funcionalidad completa de gestión de inscripciones no está verificada end-to-end. |

> **Clasificación:** Ninguna de estas issues se resuelve dentro de E10. Son **bloqueos/defectos conocidos** que limitan el alcance de verificación end-to-end en E10-04. Se documentan en `docs/testing/acceptance-test-plan.md` como limitaciones de las pruebas de aceptación.

### 2.4 Stack tecnológico confirmado
| Capa | Tecnología |
|------|------------|
| Frontend | React 19 + TypeScript 6 (strict) + Vite 8, CSS Modules, TanStack Query 5, Vitest + RTL |
| Backend | FastAPI + Pydantic + Uvicorn, Clean Architecture, `psycopg` (SQL directo), `unittest` |
| Base de datos | PostgreSQL 17 (relacional + JSONB en `routine_structure`) |
| Cache | Redis 8 (provisionado en Docker Compose; **excluido como alternativa de implementación para RNF-03** por decisiones arquitectónicas vigentes — ADR-002) |
| Infraestructura | Docker Compose, GitHub Actions (frontend), GitHub Pages (demo estática) |

### 2.5 Decisiones arquitectónicas clave (ADRs)
- **ADR-001:** Clean Architecture en backend
- **ADR-002:** PostgreSQL + JSONB + SQL directo (sin ORM, sin migraciones, sin Redis como caché autoritario)
- **ADR-003:** Arquitectura frontend (React, TanStack Query, Vite, jsPDF, Recharts)

---

## 3. Análisis Detallado de Cada Issue

### 3.1 E10-01: Diseñar el Dataset Oficial y Builders Reutilizables (#139)

**Objetivo:** Crear un conjunto de datos de prueba oficial, independiente del seed del frontend, que permita verificar consultas informativas (REP-01 a REP-06) y restricciones de integridad (U-1 a U-12, R1 a R13, RI-01 a RI-35).

**Criterios de aceptación (del issue #139):**
- Dataset definido mediante builders reutilizables en Python
- Cantidades mínimas: 3 sedes, 4 programas, 8 grupos musculares, 1 admin, 6 entrenadores (2 con `can_validate`), 60 clientes, 150 ejercicios, 40 rutinas, 800+ sesiones, 15 solicitudes de ajuste
- Variedad suficiente para verificar: diferentes tipos/intensidades de ejercicios, estados de rutinas, estructuras de bloques, rutinas reemplazadas, sesiones completadas/incompletas, programas sin rutinas, ejercicios sin uso, relaciones válidas/inválidas
- Documentación de builders y distribución del dataset
- Pruebas de consistencia de los datos generados

**Dependencias declaradas en #139:** #29 (E1-11), #87 (E2-02), #89 (E2-06)

**Componentes existentes relevantes:**
- `backend/tests/integration/support/builders.py` — Builders básicos para tests de integración (sitios, usuarios, entrenadores, clientes, programas, ejercicios)
- `backend/tests/integration/support/database.py` — Soporte de BD de pruebas (creación, limpieza, guard `_test`)
- Scripts SQL en `backend/database/scripts/` (001–014)
- Entidades de dominio en `backend/app/domain/entities/`
- Estrategias de generación en `backend/app/domain/strategies/`
- Estados de rutina en `backend/app/domain/states/`

**Archivos nuevos previstos:**
- `backend/tests/testdata/builders.py` — Builders completos del dataset oficial (extiende/separa de los de integración)
- `backend/tests/testdata/dataset.py` — Definición del dataset oficial (distribución, cantidades, relaciones)
- `backend/tests/testdata/factories.py` — Factories para generar variaciones (ejercicios por tipo/intensidad, rutinas por estado, etc.)
- `backend/tests/testdata/__init__.py`
- `backend/tests/unit/testdata/test_dataset_consistency.py` — Pruebas de consistencia del dataset
- `docs/project/test-dataset-design.md` — Documentación del diseño del dataset

**Riesgos técnicos:**
- Los builders actuales de integración usan IDs fijos (TEST_TRAINER_ID=1001) que pueden colisionar
- Necesidad de respetar triggers (rol ↔ especialización, estado ↔ validación, ajuste ↔ entrenador solicitado)
- Distribución de ejercicios debe permitir consultas REP-02 y REP-06b significativas
- Rutinas con estados variados (PENDING_REVIEW, APPROVED, REJECTED, REPLACED) y linaje correcto
- JSONB `routine_structure` debe tener estructuras heterogéneas (calentamiento, circuitos, series, descansos)

---

### 3.2 E10-02: Implementar el Script Reproducible de Carga de Datos (#140)

**Objetivo:** Automatizar la preparación de la BD de pruebas y la carga del dataset de E10-01.

**Criterios de aceptación (del issue #140):**
- Procedimiento en Python con `psycopg` (sin depender de `psql`)
- Ejecuta scripts SQL en orden (001–014)
- Carga el dataset de E10-01 usando los builders
- Ejecuciones repetidas generan resultados idénticos (determinista)
- Valida cantidades mínimas y relaciones/integridad
- **Restricción crítica:** Solo opera sobre BD cuyo nombre termina en `_test`
- Documenta procedimiento de preparación y reinicialización

**Dependencias declaradas en #140:** E10-01, #28 (E1-10), #89 (E2-06)

**Componentes existentes relevantes:**
- `backend/tests/integration/support/database.py` — Ya tiene `create_test_database`, `apply_schema_scripts`, `clean_all_tables`, `_guard_test_database_name`
- `backend/scripts/setup_dev_db.sh` — Script bash actual (usa `psql`, para desarrollo)
- Builders de `backend/tests/integration/support/builders.py`

**Archivos nuevos previstos:**
- `backend/scripts/load_test_data.py` — Script principal de carga reproducible
- `backend/scripts/test_db_manager.py` — Gestor de BD de pruebas (wrapper reutilizable)
- `backend/tests/testdata/loaders.py` — Cargadores que usan los builders del dataset oficial
- `docs/database/test-data-loading.md` — Documentación del procedimiento

**Riesgos técnicos:**
- No debilitar la protección `_test` existente en `database.py`
- Transacciones atómicas para la escritura completa de rutinas (rutina + parámetros + composición + JSONB)
- Manejo de IDs: los builders deben poder insertar con IDs específicos o dejar que la BD los genere
- Validación post-carga: conteos, integridad referencial, triggers funcionando

---

### 3.3 E10-03: Configurar CI del Backend y Pruebas Automatizadas (#141)

**Objetivo:** GitHub Actions para ejecutar pruebas del backend en PRs que afecten al backend.

**Criterios de aceptación (del issue #141):**
- Workflow independiente del frontend (no duplicar E3-10)
- Ejecuta: pruebas unitarias de dominio, aplicación, presentación, integración con PostgreSQL, verificaciones de integridad de datos, scripts SQL, flujos end-to-end de API
- Instala dependencias automáticamente
- Crea y usa BD exclusiva para pruebas (nombre `_test`)
- Aplica scripts de inicialización y carga dataset cuando corresponda
- Mantiene protección `_test`
- Informa errores claramente
- Impide integración si fallan checks obligatorios
- Documenta cómo ejecutar localmente los mismos controles

**Dependencias declaradas en #141:** #90 (E2-07), #91 (E2-08), E10-02, #72 (E3-10)

**Componentes existentes relevantes:**
- Frontend CI: `.github/workflows/` (E3-10 completada)
- `backend/tests/unit/` — Pruebas unitarias (dominio, aplicación, adapters, infrastructure)
- `backend/tests/integration/` — Pruebas de integración (requieren BD)
- `backend/tests/integration/support/database.py` — Ya crea BD `_test` y aplica scripts
- `backend/requirements.txt` — Dependencias (incluye `pytest` aunque el proyecto usa `unittest`)

**Archivos nuevos previstos:**
- `.github/workflows/backend-ci.yml` — Workflow principal
- `.github/workflows/backend-ci-test.yml` — Workflow específico para tests (opcional, si se separa)
- `backend/test-requirements.txt` — Dependencias extra para tests (si hace falta)
- `docs/project/backend-ci.md` — Documentación de ejecución local

**Riesgos técnicos:**
- GitHub Actions runners tienen PostgreSQL disponible pero hay que configurar la BD `_test`
- Tiempo de ejecución: tests de integración pueden ser lentos
- `pytest` en requirements.txt pero proyecto usa `unittest` — verificar compatibilidad
- Secrets: credenciales de BD de prueba en GitHub Actions (usar variables de entorno)

---

### 3.4 E10-04: Pruebas de Aceptación y Regresión del Sistema Completo (#142)

**Objetivo:** Verificar funcionamiento integral cubriendo RF-01 a RF-45 y RNF-01 a RNF-12.

**Criterios de aceptación (del issue #142):**
- Pruebas por 4 perfiles: Administrador, Entrenador, Jefe de sala, Cliente
- Verificar reglas de negocio (duplicados, autorizaciones, inscripciones, transiciones de estado, ajustes, restricciones temporales, integridad referencial, permisos)
- Integración frontend/backend: contratos API, respuestas/errors, compatibilidad mock/real, flujos completos UI→PostgreSQL
- Autorización en backend (no solo ocultar botones en frontend)
- Rendimiento: RNF-03 (rutina activa inmediata) y RNF-04 (concurrencia) — proponer métricas/umbrales
- Documentar: casos de prueba, requisitos cubiertos, resultado esperado/obtenido, evidencias, defectos, correcciones, regresiones, limitaciones

**Dependencias declaradas en #142:** #109 (E4-07), #115 (E5-06), #120 (E6-05), #124 (E7-04), #132 (E8-08), #138 (E9-06), E10-02

**Componentes existentes relevantes:**
- Backend: casos de uso implementados para todos los RF principales
- Frontend: features para auth, ejercicios, rutinas, reportes, ajustes, sesiones
- API contracts definidos en `specs.md` §8 y implementados en `backend/app/presentation/api/routes/`
- Mock API en `frontend/src/shared/api/*.mock.ts`
- Pruebas frontend: Vitest + RTL en `frontend/src/test/` y junto a componentes

**Archivos nuevos previstos:**
- `docs/testing/acceptance-test-plan.md` — Plan de pruebas de aceptación
- `docs/testing/acceptance-test-results.md` — Resultados y evidencias
- `docs/testing/performance-baseline.md` — Métricas de rendimiento (RNF-03, RNF-04)
- `backend/tests/acceptance/` — Pruebas de aceptación backend (opcional, si no caben en integration)
- `frontend/src/test/acceptance/` — Pruebas de aceptación frontend (opcional)

**Riesgos técnicos y limitaciones conocidas:**
- **#204 (abierto):** Listado de rutinas para admin incompleto — limita verificación end-to-end de asignación (RF-28) y REP-01 (RF-35) desde UI admin.
- **#201 (abierto):** Capacidades `can_generate`/`can_validate` no reportadas en endpoint de programas autorizados — limita verificación de autorización efectiva (RF-18, R3) desde UI entrenador/jefe de sala.
- **#198 (abierto):** Enrolments API incompleta (falta listado, guard admin, update/delete) — limita verificación de inscripción previa (RF-6, R6) y gestión de inscripciones desde UI admin.
- **Definición de "tasa de abandono" (RI-33, RF-41/REP-06b) no confirmada** — ver §11.2.
- **Umbrales de rendimiento no definidos en requisitos** — proponer y acordar con el equipo.

---

### 3.5 E10-05: Completar Documentación Técnica y Manuales (#143)

**Objetivo:** Documentación coherente con código, SQL, pruebas y comportamiento real.

**Dependencias declaradas en #143:** E10-04, #29 (E1-11), #91 (E2-08), #72 (E3-10)

**Documentos a revisar/actualizar:**

| Categoría | Documentos |
|-----------|------------|
| General | README principal, instalación, dependencias, variables de entorno, ejecución local, Docker Compose, configuración PostgreSQL |
| Backend | Arquitectura Clean Architecture, responsabilidades por capa, organización de módulos, casos de uso, persistencia, API/endpoints, manejo de errores, pruebas |
| Frontend | Arquitectura, organización por features, componentes compartidos, convenciones, integración API, implementaciones mock/real |
| Base de datos | Diccionario de datos, esquema lógico, esquema físico, correspondencia, restricciones, índices, triggers, JSONB `routine_structure` |
| Diagramas | Arquitectura, casos de uso, ciclo de vida de rutinas, BD pertinentes |
| ADRs | Actualizar para reflejar decisiones implementadas efectivamente |
| Pruebas | Dataset oficial, builders, carga de datos, pruebas backend, frontend, CI, aceptación |
| GitHub Pages | Demo estática, datos simulados, aviso visible |
| Trazabilidad | Actualizar `docs/requirements/traceability-matrix.csv` |

**Decisiones pendientes a documentar expresamente (sin inventar respuestas):**
1. **Diferencias informe académico vs esquema físico** — `room_chief` (tabla inexistente en informe) y ubicación JSONB (`routine_structure` vs `ROUTINE.refEstructura`).
2. **Definición de tasa de abandono por ejercicio** — El informe usa un único indicador `completada` por sesión (sesión completa), no por ejercicio. No existe fórmula aprobada. Ver §11.2.
3. **Criterios de balance de rutinas (R9)** — No hay umbral numérico definido para "equilibrio cumplido" en REP-05.
4. **Decisiones de rendimiento rutina activa (RNF-03)** — **Redis está excluido** por ADR-002. La solución debe basarse en PostgreSQL: índices adecuados (cliente, fecha fin asignación, PK rutina), índice GIN sobre JSONB si se requieren búsquedas internas, y consulta directa optimizada. Solo si las mediciones con dataset oficial no cumplen el objetivo acordado, se evalúa añadir caché en memoria **tras un puerto de aplicación** (patrón definido en `design.md` §5.3), no Redis directo.
5. **Endpoints de autenticación** — Inexistentes en issues backend; frontend usa mock y backend actor provisional de desarrollo.
6. **Quién asigna rutinas, gestiona catálogos y autoriza** — Supuesto: administrador (no precisado en informe).
7. **Si estado `APPROVED` es final** — El informe no lo prohíbe expresamente; el patrón State actual no define transiciones salientes.

**Archivos a actualizar/crear:**
- `docs/architecture/overview.md` — Actualizar
- `docs/architecture/decisions/ADR-001-clean-architecture.md` — Verificar
- `docs/architecture/decisions/ADR-002-postgresql-jsonb-direct-sql.md` — Verificar (confirmar exclusión Redis para RNF-03)
- `docs/architecture/decisions/ADR-003-frontend-architecture.md` — Verificar
- `docs/database/schema.md` — Actualizar
- `docs/database/schema-mapping.md` — Verificar/actualizar
- `docs/database/data-dictionary.md` — Actualizar
- `docs/database/integrity-constraints.md` — Verificar
- `docs/database/consistency-triggers.md` — Verificar
- `docs/database/storage-adaptation.md` — Verificar
- `docs/database/informational-reports.md` — Actualizar con queries finales
- `docs/frontend/*.md` — Actualizar según implementación real
- `docs/requirements/traceability-matrix.csv` — Completar (estado real, evidencia, test ID)
- `docs/project/test-dataset-design.md` — Nuevo (de E10-01)
- `docs/database/test-data-loading.md` — Nuevo (de E10-02)
- `docs/project/backend-ci.md` — Nuevo (de E10-03)
- `docs/testing/acceptance-test-plan.md` — Nuevo (de E10-04)
- `docs/testing/acceptance-test-results.md` — Nuevo (de E10-04)
- `docs/testing/performance-baseline.md` — Nuevo (de E10-04)
- `docs/project/pending-decisions.md` — Nuevo (decisiones pendientes documentadas sin respuestas inventadas)

**Riesgos técnicos:**
- La matriz de trazabilidad tiene muchos requisitos en estado "Defined—implementation/test pending" — hay que actualizar con realidad
- No inventar fórmulas ni presentar decisiones pendientes como definitivas
- Diagramas (Mermaid) deben reflejar implementación real

---

### 3.6 E10-06: Verificación Final y Entrega Académica (#144)

**Objetivo:** Última comprobación y preparación de presentación/entrega.

**Dependencias declaradas en #144:** E10-03, E10-04, E10-05, #72 (E3-10)

**Actividades:**
1. **Instalación desde cero** — Entorno limpio siguiendo solo README; Docker Compose, PostgreSQL, scripts SQL, backend, frontend, comunicación real
2. **GitHub Pages** — Demo estática: inicio, navegación, flujos principales, datos simulados, aviso visible
3. **Compatibilidad y accesibilidad** — Navegadores, sistemas, responsive, usabilidad, accesibilidad, errores visuales/funcionales
4. **Documentos PDF académicos** — Según orientaciones vigentes, basados en documentación real
5. **Demostración del sistema** — Secuencia cubriendo: arquitectura, capas, PostgreSQL/JSONB, patrones, generación automática, validación/ciclo de vida, restricciones, reglas de negocio, consultas informativas, pruebas/resultados, decisiones técnicas, limitaciones conocidas

**Archivos/entregables:**
- `docs/academic/submission-checklist.md` — Checklist de entrega
- `docs/academic/demo-script.md` — Guion de demostración
- `docs/academic/team-contributions.md` — Aportes por integrante (basado en commits)
- PDFs finales para Bases de Datos II e Ingeniería de Software

**Riesgos técnicos:**
- README puede tener gaps para instalación limpia (verificar en entorno fresco)
- GitHub Pages build puede fallar si `VITE_API_MODE=mock` no está bien configurado
- Documentos PDF deben reflejar estado real, no aspiracional

---

## 4. Dependencias y Orden de Ejecución

```mermaid
graph TD
    E10_01[E10-01: Dataset oficial y builders] --> E10_02[E10-02: Carga reproducible]
    E10_02 --> E10_03[E10-03: CI Backend]
    E10_02 --> E10_04[E10-04: Pruebas aceptación]
    E10_04 --> E10_05[E10-05: Documentación técnica]
    E10_03 --> E10_06[E10-06: Verificación final]
    E10_04 --> E10_06
    E10_05 --> E10_06
    E3_10[E3-10: CI Frontend] --> E10_03
    E3_10 --> E10_06
```

### Orden secuencial obligatorio (basado en dependencias declaradas en issues #139–#144):

1. **E10-01** → Requiere #29, #87, #89. Base para todo lo demás.
2. **E10-02** → Requiere E10-01, #28, #89. Base para CI y pruebas.
3. **E10-03** → Requiere #90, #91, E10-02, #72. Puede paralelizarse parcialmente con E10-04.
4. **E10-04** → Requiere #109, #115, #120, #124, #132, #138, E10-02. Puede empezar mientras E10-03 corre.
5. **E10-05** → Requiere E10-04, #29, #91, #72.
6. **E10-06** → Requiere E10-03, E10-04, E10-05, #72.

> **Nota:** E9-06 (#138) está completada (cerrada en GitHub), por lo que no es bloqueo activo. Las issues #198, #201, #204 abiertas se documentan como limitaciones en el plan de aceptación (§3.4).

---

## 5. Estrategia de Ramas y Commits

### Ramas (una por issue, según convención):
| Issue | Rama | Base |
|-------|------|------|
| #139 | `feature/e10-01-test-dataset` | `main` actualizado |
| #140 | `feature/e10-02-test-data-loader` | `feature/e10-01-test-dataset` (tras merge) |
| #141 | `feature/e10-03-backend-ci` | `feature/e10-02-test-data-loader` (tras merge) |
| #142 | `feature/e10-04-system-acceptance-tests` | `feature/e10-02-test-data-loader` (tras merge) |
| #143 | `feature/e10-05-technical-documentation` | `feature/e10-04-system-acceptance-tests` (tras merge) |
| #144 | `feature/e10-06-final-verification` | `feature/e10-05-technical-documentation` (tras merge) |

> **Regla:** No desarrollar directamente sobre `main`. Cada rama parte de la integración de la anterior cuando hay dependencia. **Una rama por issue.**

### Convención de commits (obligatoria):
- **Un commit por archivo creado/modificado** cuando sea unidad de trabajo independiente
- **Commits atómicos** por implementación lógica diferenciada
- **Pruebas en commits identificables** (prefijo `test(`)
- **Mensajes:** `type(scope): descripción`
  - `feat(e10-01): add site builder for official test dataset`
  - `test(e10-01): validate dataset consistency with RI-01 to RI-35`
  - `feat(e10-02): implement deterministic test data loader`
  - `ci(e10-03): add backend integration test workflow`
  - `docs(e10-05): update traceability matrix with verification evidence`

### Tipos de commit:
- `feat` — Nueva funcionalidad
- `fix` — Corrección de defecto
- `test` — Pruebas
- `docs` — Documentación
- `ci` — Configuración CI/CD
- `refactor` — Refactor sin cambio funcional
- `chore` — Tareas de mantenimiento

---

## 6. Arquitectura y Componentes que se Modificarán

### Backend (Clean Architecture)
| Capa | Componentes afectados |
|------|----------------------|
| **Domain** | Entidades existentes (sin cambios), nuevos builders/factories en `tests/testdata/` |
| **Application** | Casos de uso existentes (sin cambios), nuevos tests de aceptación |
| **Infrastructure** | `database.py` (ya existe), nuevos `load_test_data.py`, `test_db_manager.py` |
| **Presentation** | Sin cambios (solo tests de integración end-to-end) |

### Frontend
| Área | Componentes afectados |
|------|----------------------|
| **Features** | Reportes (ya completados en E9), sesiones (E8-06 completado) |
| **Shared** | API client, mock data (para compatibilidad con dataset oficial) |
| **Tests** | Nuevas pruebas de aceptación/integración |

### Base de Datos
- **No hay cambios de esquema** en E10 (scripts 001–014 ya existen)
- Solo carga de datos y validación

### Infraestructura
- `.github/workflows/` — Nuevo workflow backend CI
- `compose.yaml` — Verificar que soporta entorno de pruebas

---

## 7. Archivos Existentes que se Reutilizarán

| Archivo | Uso en E10 |
|---------|------------|
| `backend/tests/integration/support/builders.py` | Base para builders del dataset oficial (E10-01) |
| `backend/tests/integration/support/database.py` | Base para script de carga y CI (E10-02, E10-03) |
| `backend/database/scripts/001–014` | Aplicación de esquema en BD de pruebas |
| `backend/app/domain/entities/*` | Entidades para builders y validación |
| `backend/app/domain/strategies/*` | Para generar rutinas variadas en dataset |
| `backend/app/domain/states/*` | Para crear rutinas en diferentes estados |
| `frontend/src/shared/api/*.mock.ts` | Datos simulados compatibles con dataset oficial |
| `docs/requirements/traceability-matrix.csv` | Base para actualizar con evidencias reales |
| `docs/database/schema-mapping.md` | Referencia para documentar dataset |

---

## 8. Archivos Nuevos Previstos

### E10-01: Dataset y Builders
```
backend/tests/testdata/
├── __init__.py
├── builders.py           # Builders completos (sitio, admin, entrenadores, clientes, programas, MG, ejercicios, rutinas, sesiones, ajustes)
├── dataset.py            # Definición del dataset oficial (distribución, cantidades, relaciones)
├── factories.py          # Factories para variaciones (ejercicios por tipo/intensidad, rutinas por estado, estructuras JSONB)
└── test_dataset_consistency.py  # Pruebas unitarias de consistencia

docs/project/
└── test-dataset-design.md
```

### E10-02: Carga Reproducible
```
backend/scripts/
├── load_test_data.py     # Script principal
├── test_db_manager.py    # Gestor reutilizable de BD _test
└── loaders.py            # Cargadores que usan builders del dataset

docs/database/
└── test-data-loading.md
```

### E10-03: CI Backend
```
.github/workflows/
└── backend-ci.yml        # Workflow principal

docs/project/
└── backend-ci.md
```

### E10-04: Pruebas de Aceptación
```
docs/testing/
├── acceptance-test-plan.md
├── acceptance-test-results.md
└── performance-baseline.md

backend/tests/acceptance/  (opcional)
frontend/src/test/acceptance/  (opcional)
```

### E10-05: Documentación
```
docs/architecture/overview.md              (actualizar)
docs/database/schema.md                    (actualizar)
docs/database/schema-mapping.md            (actualizar)
docs/database/data-dictionary.md           (actualizar)
docs/database/informational-reports.md     (actualizar)
docs/frontend/*.md                         (actualizar)
docs/requirements/traceability-matrix.csv  (completar)
docs/project/pending-decisions.md          (nuevo)
```

### E10-06: Verificación Final
```
docs/academic/
├── submission-checklist.md
├── demo-script.md
└── team-contributions.md
```

---

## 9. Estrategia de Pruebas

### 9.1 Niveles de prueba (según `design.md` §7)

| Nivel | Herramienta | Qué se prueba en E10 |
|-------|-------------|----------------------|
| Unitarias dominio | `unittest` | Builders, factories, consistencia dataset, estrategias, estados |
| Unitarias aplicación | `unittest` | Casos de uso con repositorios en memoria + dataset oficial |
| Unitarias presentación | `unittest` + TestClient | Manejadores errores, CORS, endpoints con dataset oficial |
| Integración backend | `unittest` + BD `_test` | Repositorios, transacciones, restricciones, triggers, flujos verticales |
| Frontend | Vitest + RTL | Hooks, vistas con props, contenedores con API mock, DataTable, export PDF |
| Contrato API | Suite compartida | Mock vs API real con dataset oficial |
| Aceptación | Manual + automatizado | 4 perfiles, RF-01 a RF-45, RNF-01 a RNF-12 |

### 9.2 Dataset oficial como fixture compartido
- El dataset de E10-01 se usa en: tests unitarios (con repos en memoria), tests de integración (BD real), tests de aceptación, CI backend
- Debe ser **determinista**: misma semilla → mismos datos
- Los builders deben permitir override para casos borde en tests específicos

### 9.3 Validación del dataset (E10-01)
- Conteos mínimos por entidad
- Integridad referencial completa
- Triggers funcionando (rol↔especialización, estado↔validación, ajuste↔entrenador)
- Restricciones U-1 a U-12 respetadas
- Reglas R1 a R13 respetadas
- RI-01 a RI-35 cubiertas (datos para cada consulta informacional)
- REP-01 a REP-06 devuelven resultados significativos
- Casos borde: programas sin rutinas, ejercicios sin uso, rutinas REPLACED con linaje

### 9.4 Pruebas de rendimiento (RNF-03, RNF-04)
- **RNF-03:** Latencia consulta rutina activa (asignación → rutina → JSONB). Solución basada en **PostgreSQL**: índices adecuados (cliente, fecha fin asignación, PK rutina), índice GIN sobre JSONB si se requieren búsquedas internas, consulta directa optimizada. **Redis excluido** por ADR-002. Meta propuesta: < 100ms p95 con dataset oficial (sujeto a aprobación del equipo).
- **RNF-04:** Concurrencia — simular N usuarios consultando rutinas activas. Meta propuesta: < 500ms p95 con 50 usuarios concurrentes (sujeto a aprobación del equipo).
- **Nota:** Umbrales son **propuestas para aprobación del equipo**, no requisitos del informe.

---

## 10. Matriz de Trazabilidad: Issues E10 ↔ Requisitos

| Issue E10 | Requisitos Principales Cubiertos | Evidencia de Verificación Esperada |
|-----------|----------------------------------|-----------------------------------|
| **E10-01** | RI-01 a RI-35 (datos para consultas), U-1 a U-12 (datos que respetan unicidad), R1 a R13 (datos que respetan reglas), RF-35 a RF-42 (datos para reportes) | Dataset documentado, builders probados, conteos validados |
| **E10-02** | RNF-11 (persistencia), RNF-08 (pruebas requieren datos), RI-01 a RI-35 (carga reproducible) | Script carga determinista, validación post-carga, protección `_test` |
| **E10-03** | RNF-08 (pruebas unitarias backend), RNF-09 (CI en GitHub), RNF-05 (arquitectura verificada) | Workflow verde, tests unitarios/integración pasan, reporte cobertura |
| **E10-04** | **RF-01 a RF-45** (todos los funcionales), **RNF-01 a RNF-12** (todos los no funcionales) | Plan de aceptación, resultados por perfil, defectos documentados, métricas rendimiento |
| **E10-05** | RNF-07 (documentación), RNF-10 (planificación CASE - GitHub Projects), Todos (trazabilidad) | Docs actualizadas, matriz trazabilidad completada, ADRs reflejan decisiones reales |
| **E10-06** | RNF-01 (multiplataforma), RNF-02 (usabilidad), RNF-05 (desacoplado), Entrega académica | Instalación limpia OK, GitHub Pages OK, PDFs académicos, demo preparada |

---

## 11. Riesgos y Decisiones Pendientes

### 11.1 Riesgos Técnicos Identificados

| Riesgo | Impacto | Probabilidad | Mitigación |
|--------|---------|--------------|------------|
| #204 (listar rutinas admin) abierto | Limita verificación end-to-end RF-28, RF-35 | Alta | Documentar como limitación en plan de aceptación; probar vía API directa |
| #201 (capacidades can_generate/can_validate) abierto | Limita verificación autorización efectiva RF-18, R3 | Alta | Documentar como limitación; verificar autorización en backend directamente |
| #198 (Enrolments API incompleta) abierto | Limita verificación RF-6, R6, gestión inscripciones | Media | Documentar como limitación; usar API directa con admin provisional |
| Definición de "tasa de abandono" (RF-41, RI-33) no confirmada | REP-06b no verificable | Alta | Documentar limitación en `pending-decisions.md`; acordar con profesores |
| Umbrales rendimiento (RNF-03, RNF-04) no definidos | No hay criterio de paso/fallo | Media | Proponer métricas basadas en mediciones con dataset oficial; documentar como propuesta |
| Diferencias informe vs esquema físico (`room_chief`, JSONB) | Documentación inconsistente | Media | Documentar explícitamente en `schema-mapping.md` y `pending-decisions.md` |
| Builders de integración usan IDs fijos (1001, 1002) | Colisiones en dataset grande | Media | Rediseñar builders para dataset oficial con generación de IDs o rangos dedicados |
| `pytest` en requirements.txt pero proyecto usa `unittest` | Confusión en CI | Baja | Verificar y documentar: tests son `unittest`, `pytest` puede ser para plugins o error |

### 11.2 Decisiones que Requieren Confirmación del Equipo/Profesores (Sin Respuestas Inventadas)

1. **Tasa de abandono por ejercicio (RF-41, REP-06b, RI-33)** — **No se acepta la propuesta** de calcular el abandono utilizando el indicador global `completada` de la sesión. Ese indicador pertenece a la **sesión completa** y no identifica qué ejercicio fue abandonado. La fórmula **debe ser confirmada por el equipo o los profesores**. Se documenta la limitación en `pending-decisions.md`.

2. **Criterios de balance de rutinas (R9, REP-05)** — ¿Qué umbral numérico define "equilibrio cumplido"? No hay definición en el informe.

3. **Estado `APPROVED` final** — ¿Puede una rutina aprobada volver a `PENDING_REVIEW`? (Ver `specs.md` §6, `design.md` §3). El informe no lo prohíbe expresamente.

4. **Endpoints de autenticación** — ¿Se implementan en E10 o quedan en mock/actor provisional? No existen en issues backend.

5. **Quién asigna rutinas, gestiona catálogos, autoriza entrenadores** — Supuesto: administrador (confirmar con profesores; el informe no lo precisa).

6. **Mecanismo rutina activa (RNF-03)** — **Redis está excluido** por ADR-002. La solución se basa en PostgreSQL: índices adecuados, índice GIN sobre JSONB si procede, consulta directa optimizada. Solo si las mediciones con dataset oficial no cumplen el objetivo acordado, se evalúa añadir caché en memoria **tras un puerto de aplicación** (patrón definido en `design.md` §5.3).

7. **Flexibilidad en `parameters_routine`** — Solo `cardio_ratio` y `strength_ratio`; ¿`flexibility_ratio` se deriva por complemento (1 - cardio - strength)? Confirmar.

> Estas decisiones se documentarán en `docs/project/pending-decisions.md` y **no se presentarán como definitivas sin aprobación**.

---

## 12. Criterios para Considerar Cada Issue Completada

| Issue | Criterios de Finalización (Definition of Done) |
|-------|------------------------------------------------|
| **E10-01** | ✅ Builders creados y documentados<br>✅ Dataset definido con cantidades mínimas<br>✅ Pruebas de consistencia pasan (conteos, integridad, triggers, reglas, RI)<br>✅ `docs/project/test-dataset-design.md` completado<br>✅ Commits atómicos, sin cambios sin confirmar |
| **E10-02** | ✅ Script `load_test_data.py` funcional y determinista<br>✅ Protección `_test` respetada y probada<br>✅ Validación post-carga (conteos, integridad, triggers)<br>✅ Documentación `docs/database/test-data-loading.md`<br>✅ Ejecución repetida genera BD idéntica |
| **E10-03** | ✅ Workflow `.github/workflows/backend-ci.yml` funcional<br>✅ Ejecuta: unit (dominio, app, presentation), integration, SQL checks, e2e API<br>✅ Usa BD `_test` exclusiva, aplica scripts, carga dataset<br>✅ Falla PR si checks obligatorios fallan<br>✅ Documentación `docs/project/backend-ci.md` con ejecución local |
| **E10-04** | ✅ Plan de aceptación documentado (`acceptance-test-plan.md`)<br>✅ Pruebas ejecutadas por 4 perfiles (Admin, Trainer, Room Chief, Client)<br>✅ Reglas de negocio verificadas (duplicados, auth, inscripciones, estados, ajustes, temporales, RI, permisos)<br>✅ Integración frontend/backend verificada (contratos, mock/real, flujos completos, auth backend)<br>✅ Rendimiento: métricas RNF-03/RNF-04 medidas y documentadas<br>✅ Resultados en `acceptance-test-results.md` con evidencias, defectos, regresiones, **limitaciones conocidas (#204, #201, #198)** |
| **E10-05** | ✅ README, instalación, Docker, variables actualizadas<br>✅ Docs backend: arquitectura, capas, casos de uso, API, errores, pruebas<br>✅ Docs frontend: arquitectura, features, shared, API, mock/real<br>✅ Docs BD: diccionario, esquemas, correspondencia, restricciones, índices, triggers, JSONB<br>✅ Diagramas actualizados (arquitectura, casos de uso, ciclo de vida, BD)<br>✅ ADRs reflejan decisiones implementadas (confirmar ADR-002 excluye Redis para RNF-03)<br>✅ Docs pruebas: dataset, builders, carga, CI, aceptación<br>✅ GitHub Pages documentado (demo estática, datos simulados, aviso)<br>✅ Matriz trazabilidad completada (estado real, evidencia, test ID)<br>✅ `pending-decisions.md` con decisiones pendientes documentadas sin respuestas inventadas |
| **E10-06** | ✅ Instalación desde cero siguiendo README: Docker, PostgreSQL, scripts, backend, frontend, comunicación real<br>✅ GitHub Pages: inicio, navegación, flujos principales, datos simulados, aviso visible<br>✅ Compatibilidad: navegadores, sistemas, responsive, usabilidad, accesibilidad<br>✅ PDFs académicos preparados (basados en docs reales, sin info ficticia)<br>✅ Demo script: 12 puntos cubiertos, cada integrante explica su aporte<br>✅ Checklist de entrega completado |

---

## 13. Procedimiento de Revisión e Integración

1. **Al terminar cada issue:**
   - Autor crea PR desde su rama `feature/e10-xx-*` hacia `main`
   - PR vinculado a la issue correspondiente (#139–#144)
   - Mínimo 1 revisor del equipo (rotación según `responsibilities.md`)
   - Checks obligatorios: lint, typecheck, tests (unit + integration donde aplique), build
   - No merge sin aprobaciones y checks verdes
   - No `force-push` en ramas compartidas; no reescribir historial

2. **Integración secuencial:**
   - E10-01 → merge a `main` → E10-02 parte de `main` actualizado
   - E10-02 → merge a `main` → E10-03 y E10-04 parten de `main` actualizado
   - E10-03 y E10-04 pueden desarrollarse en paralelo (ramas separadas)
   - E10-05 parte tras merge de E10-04
   - E10-06 parte tras merge de E10-03, E10-04, E10-05

3. **Comunicación:**
   - Cada issue completada: informe con resumen, archivos, commits, tests, criterios cumplidos, limitaciones, estado rama
   - Bloqueadores: identificar y comunicar inmediatamente (no simular dependencias completadas)

---

## 14. Validación Obligatoria del Plan (Post-Revisión)

Antes de presentar al usuario, se verifica:

- [x] **No contradice las issues** — Cada criterio de aceptación de #139–#144 tiene estrategia
- [x] **Respeta la arquitectura** — Clean Architecture, patrones permitidos, sin tecnologías prohibidas (Redis excluido para RNF-03)
- [x] **Dependencias correctamente representadas** — Usan exactamente las declaradas en issues #139–#144 (#29, #87, #89, #28, #90, #91, #109, #115, #120, #124, #132, #138, #72)
- [x] **E9 actualizada** — 6/6 completadas (#133–#138 cerradas), #130 cerrada; eliminadas de bloqueos
- [x] **Issues abiertas analizadas** — #198, #201, #204 documentadas como limitaciones en E10-04
- [x] **Decisiones pendientes corregidas** — Tasa de abandono no acepta propuesta; Redis excluido para RNF-03; sin respuestas inventadas
- [x] **Estrategia Git verificada** — Una rama por issue, commits granulares, sin main directo
- [x] **Criterios de aceptación con estrategia de verificación** — Todos mapeados en §12
- [x] **Archivos existentes identificados para reutilizar** — §7
- [x] **Archivos nuevos previstos listados** — §8
- [x] **Riesgos y decisiones pendientes documentados** — §11

---

## 15. Resumen de Modificaciones en esta Revisión (v1.1)

| Sección | Cambio |
|---------|--------|
| **§2.1** | E9 actualizada a ✅ (6/6 completadas, issues #133–#138 cerradas); #130 cerrado |
| **§2.2** | Dependencias de E10-01, E10-02, E10-03, E10-04, E10-05, E10-06 corregidas según issues #139–#144 exactas |
| **§2.3** | Nueva sección: Issues abiertas relacionadas (#198, #201, #204) con análisis de impacto en E10-04 |
| **§2.4** | Nota: Redis excluido para RNF-03 por ADR-002 |
| **§3.1** | Dependencias: #29, #87, #89 |
| **§3.2** | Dependencias: E10-01, #28, #89 |
| **§3.3** | Dependencias: #90, #91, E10-02, #72 |
| **§3.4** | Dependencias: #109, #115, #120, #124, #132, #138, E10-02; limitaciones #204, #201, #198 documentadas |
| **§3.5** | Decisiones pendientes actualizadas: tasa de abandono (no aceptar propuesta), Redis excluido para RNF-03, sin respuestas inventadas |
| **§4** | Grafo de dependencias corregido; E9-06 ya no es bloqueo activo |
| **§11.1** | Riesgos actualizados con #204, #201, #198 como limitaciones documentadas |
| **§11.2** | Decisiones pendientes: tasa de abandono explícitamente no acepta propuesta; Redis excluido; sin respuestas inventadas |
| **§12** | E10-04 incluye limitaciones conocidas; E10-05 incluye ADR-002 y pending-decisions.md |
| **§14** | Validación completa con todos los checks actualizados |

---

## 16. Próximos Pasos Inmediatos

1. **Aprobación del plan v1.1** por el usuario/líder del equipo
2. **Crear rama `feature/e10-01-test-dataset`** desde `main` actualizado
3. **Iniciar E10-01:** Analizar builders existentes, diseñar dataset, implementar builders/factories, escribir pruebas de consistencia, documentar

---

*Documento actualizado como parte de la FASE 0 — Planificación General de la Épica 10 (Revisión v1.1).  
No se han modificado código, scripts SQL, configuración funcional ni pruebas durante esta fase.  
**FASE 0 permanece abierta a la espera de aprobación explícita para proceder a E10-01.***