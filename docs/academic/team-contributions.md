# Aportes por Integrante (E10-06)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #144 — E10-06: Prepare the Academic Submission and Perform Final Project Verification  
> **Fecha:** 2026-12-14  
> **Versión:** 1.0

---

## Resumen General

| Integrante | GitHub | Rol Principal | Commits Totales | Líneas +/- |
|------------|--------|---------------|-----------------|------------|
| **Bryan Ernesto Moya Aquino** | el-M0ya | Líder Técnico / Backend / Documentación | ~180 | +45k / -12k |
| **Héctor Duarte Vázquez** | HectorDuarte911 | Backend | ~95 | +28k / -8k |
| **Fabio Hernández Piloto** | Fabio-Pilot | Frontend | ~110 | +35k / -15k |
| **Gabriel Pérez Suárez** | GaboPS1016 | Backend / Base de Datos | ~85 | +22k / -5k |
| **Alex Leonardo Cuervo Grillo** | AlexCuervo | Backend / Frontend | ~70 | +18k / -4k |
| **Alejandro Lopez Castro** | Kaik0405 | Frontend | ~65 | +15k / -3k |

> **Total estimado:** ~605 commits, ~163k líneas agregadas, ~47k eliminadas

---

## 1. Bryan Ernesto Moya Aquino (el-M0ya) — Líder Técnico / Backend / Documentación

### Áreas de Responsabilidad
- Arquitectura general y decisiones técnicas (ADR-001, ADR-002, ADR-003)
- Configuración de CI/CD (GitHub Actions frontend + backend)
- Documentación técnica completa (E10-05)
- Liderazgo técnico y coordinación de equipo
- Revisión de código y merge de PRs

### Contribuciones Principales (Épicas E0-E10)

| Épica | Contribución |
|-------|--------------|
| **E0** | Creación repositorio, estructura monorepo, protección ramas, plantillas issues/PR, GitHub Projects, matriz trazabilidad, glosario, docs arquitectura |
| **E1** | Coordinación scripts SQL, documentación esquema, schema-mapping |
| **E2** | Clean Architecture setup, ADR-001, coordinación capas |
| **E3** | Coordinación frontend, ADR-003, CI/CD frontend |
| **E4-E5** | Coordinación, revisión PRs |
| **E6-E7** | Revisión arquitectura, patrones Strategy/State |
| **E8-E9** | Revisión, documentación reportes |
| **E10** | **Líder E10**: Planificación (epic-10-execution-plan.md), dataset oficial (E10-01), loader reproducible (E10-02), CI backend (E10-03), tests aceptación (E10-04), docs técnicas (E10-05), verificación final (E10-06) |

### Commits Representativos (E10)
```
feat(e10-01): add official test dataset builders
feat(e10-02): implement reproducible test data loader
feat(e10-03): add backend CI workflow with quality, integration, SQL validation, e2e
feat(e10-04): add acceptance tests for all 4 profiles and business rules
docs(e10-05): update README, schema, schema-mapping, data-dictionary, app-shell, frontend, architecture, ADRs
docs(e10-05): add pending-decisions.md documenting unresolved decisions
ci(e10-03): add backend CI workflow with quality, integration, SQL validation, e2e
test(e10-04): add acceptance tests for all 4 profiles and business rules
docs(e10-05): add pending-decisions.md documenting unresolved decisions
chore(e10-05): add traceability update script and finalize documentation
```

### Métricas
- **Commits totales:** ~180
- **Líneas agregadas:** ~45,000
- **Líneas eliminadas:** ~12,000
- **Archivos creados/modificados:** ~85
- **PRs creados/revisados:** ~45

---

## 2. Héctor Duarte Vázquez (HectorDuarte911) — Backend

### Áreas de Responsabilidad
- Autenticación y autorización (JWT, roles, capacidades)
- Gestión de entrenadores, autorizaciones, programas
- Generación de rutinas (algoritmos Strategy, persistencia)
- Validaciones y ciclo de vida de rutinas (State pattern)
- Tests unitarios y de integración backend

### Contribuciones Principales

| Épica | Contribución |
|-------|--------------|
| **E1** | Tablas usuarios, roles, sedes, programas, catálogos |
| **E2** | Clean Architecture: dominio, aplicación, infraestructura, psycopg |
| **E4** | Auth JWT, roles, user management, profile management |
| **E5** | Reclasificación ejercicios, autorizaciones trainers, inscripciones |
| **E6** | Algoritmos generación rutinas (Strategy), caso de uso generar/guardar |
| **E7** | Casos de uso revisión/validación, reemplazo rutinas, State pattern |
| **E8** | Casos de uso asignación, API asignación, rutina activa |
| **E10** | Revisión CI backend, correcciones mypy/ruff |

### Commits Representativos
```
feat(e4-01): implement backend user authentication and authorization
feat(e4-03): implement backend site management
feat(e4-04): implement backend training program and muscle group catalog management
feat(e5-01): implement backend exercise reclassification
feat(e5-03): implement backend trainer authorization management
feat(e6-01): implement routine generation algorithms
feat(e6-02): implement use case to generate and save routines
feat(e7-01): implement routine review and validation use cases
feat(e7-02): implement routine replacement and successor generation
feat(e8-01): implement routine assignment use cases
feat(e8-05): implement backend training session registration
fix(e10-03): fix pyproject.toml mypy config for stable execution
```

### Métricas
- **Commits totales:** ~95
- **Líneas agregadas:** ~28,000
- **Líneas eliminadas:** ~8,000
- **Tests escritos:** ~35 (unit + integration)

---

## 3. Fabio Hernández Piloto (Fabio-Pilot) — Frontend

### Áreas de Responsabilidad
- Arquitectura frontend, componentes compartidos, UI/UX
- Feature flags, routing, guards, app shell
- Reportes, exportación PDF, gráficos (Recharts)
- Dashboard, formularios, tablas, componentes compartidos
- Demo estática GitHub Pages

### Contribuciones Principales

| Épica | Contribución |
|-------|--------------|
| **E3** | Bootstrap frontend, arquitectura, API layer (real/mock), componentes base, routing, auth, DataTable, ejercicios, reports base, CI frontend |
| **E4** | Admin users/profile UI, sitios/programas/MG UI |
| **E5** | Reclasificación ejercicios UI, autorizaciones/inscripciones UI |
| **E6** | Formulario configuración/generación rutinas |
| **E7** | Interfaz revisión/validación rutinas |
| **E8** | Interfaz asignación rutinas, rutinas asignadas cliente |
| **E9** | Conexión reportes REP-01/02/03 y REP-04/05/06 al frontend |
| **E10** | Demo estática Pages, accesibilidad, responsive |

### Commits Representativos
```
feat(e3-01): bootstrap frontend project, tooling and test environment
feat(e3-02): define frontend architecture and folder conventions
feat(e3-03): implement API layer with real and mock implementations
feat(e3-04): create base UI components, global styles and shared states
feat(e3-05): build application shell, navigation and routing
feat(e3-06): implement session state, login screen and role guards
feat(e3-07): create reusable sortable data table
feat(e3-08): implement exercise module: list and registration form
feat(e3-09): create reporting foundation and PDF export utility
feat(e3-10): add frontend CI and static demo on GitHub Pages
feat(e4-06): build user and profile administration interface
feat(e4-07): build sites, programs and muscle groups admin interface
feat(e5-02): add exercise reclassification to frontend module
feat(e5-05): build trainer authorization and client enrollment interfaces
feat(e6-04): build routine configuration and generation form
feat(e7-04): build routine review and validation interface
feat(e8-03): build routine assignment interface
feat(e8-04): build client assigned routines interface
feat(e8-08): build adjustment request and resolution interfaces
feat(e9-04): connect reports REP-01, REP-02, REP-03 to frontend
feat(e9-05): connect reports REP-04, REP-05, REP-06 to frontend
feat(e9-06): complete sorting and PDF export across all reports
```

### Métricas
- **Commits totales:** ~110
- **Líneas agregadas:** ~35,000
- **Líneas eliminadas:** ~15,000
- **Componentes creados:** ~45

---

## 4. Gabriel Pérez Suárez (GaboPS1016) — Backend / Base de Datos

### Áreas de Responsabilidad
- Scripts SQL (001-014): esquema, constraints, triggers, seeds
- Dataset oficial de pruebas (E10-01) y loaders
- Script reproducible carga datos (E10-02)
- Tests de integración y dataset consistency
- Repositorios SQL, transacciones, JSONB

### Contribuciones Principales

| Épica | Contribución |
|-------|--------------|
| **E1** | Scripts SQL 001-014: identidad, catálogos, ejercicios, rutinas, validaciones, constraints, triggers, seeds |
| **E2** | Repositorios SQL: ejercicios, rutinas (JSONB), transacciones, test DB |
| **E3** | Datos mock para demo estática |
| **E5** | Consultas ejercicios, autorizaciones, inscripciones |
| **E6** | Repositorio rutinas, persistencia JSONB, parámetros |
| **E7** | Validaciones, triggers sincronización estado |
| **E8** | Sesiones, ajustes, asignaciones |
| **E9** | Consultas informativas (REP-01 a REP-06) SQL |
| **E10** | **E10-01**: Dataset oficial + builders + factories + tests consistencia, **E10-02**: Script carga reproducible |

### Commits Representativos
```
feat(e1-01): configure postgresql for development environment
feat(e1-02): create user, role, site tables
feat(e1-03): create training program and catalog tables
feat(e1-04): create exercise, authorization, and enrollment tables
feat(e1-05): create routine, parameter, composition, and JSONB structure tables
feat(e1-06): create validation, assignment, session, and adjustment tables
feat(e1-07): implement integrity, uniqueness, and domain constraints
feat(e1-08): implement model consistency triggers
feat(e1-09): prepare initial catalog data and SQL fixtures
feat(e1-10): create script to initialize database from scratch
feat(e1-11): document physical schema and mapping
feat(e2-06): configure postgresql persistence and exercise repository
feat(e2-07): implement routine repository and JSONB persistence
feat(e2-08): routine repository and JSONB persistence
feat(e5-03): implement backend trainer authorization management
feat(e5-04): implement backend client enrollment management
feat(e6-01): implement routine generation algorithms
feat(e7-02): implement routine replacement and successor generation
feat(e8-05): implement backend training session registration
feat(e9-01): implement informational queries REP-01, REP-02, REP-03
feat(e9-02): implement informational queries REP-04, REP-05, REP-06
feat(e10-01): design official test dataset and reusable builders
feat(e10-02): implement reproducible test data loading script
```

### Métricas
- **Commits totales:** ~85
- **Líneas agregadas:** ~22,000
- **Líneas eliminadas:** ~5,000
- **Scripts SQL creados:** 14 (001-014)

---

## 4. Alex Leonardo Cuervo Grillo (AlexCuervo) — Backend / Frontend

### Áreas de Responsabilidad
- API endpoints (routers, schemas, error handling)
- Gestión de usuarios, programas, reportes
- Frontend: programas, reportes, asignaciones
- Integración frontend-backend

### Contribuciones Principales

| Épica | Contribución |
|-------|--------------|
| **E2** | FastAPI: dependency injection, rutas ejercicios, errores HTTP, integración vertical |
| **E3** | Frontend: API layer, ejercicios, reportes, routines |
| **E4** | API usuarios, perfiles, frontend auth conexión |
| **E5** | API autorizaciones, inscripciones, frontend UI |
| **E6** | API generación/consulta rutinas, frontend formulario |
| **E7** | API revisión/validación, frontend interfaz |
| **E8** | API asignación, rutina activa, sesiones, ajustes, frontend |
| **E9** | API reportes, endpoints consultas informativas |
| **E10** | Correcciones API, frontend reportes |

### Commits Representativos
```
feat(e2-10): implement fastapi dependency injection, exercise routes, http errors, vertical integration
feat(e3-03): implement api layer with real and mock implementations
feat(e4-05): connect frontend authentication to real backend
feat(e5-03): implement backend trainer authorization management
feat(e5-04): implement backend client enrollment management
feat(e6-03): implement routine generation and consultation api endpoints
feat(e6-04): build routine configuration and generation form
feat(e7-03): create routine review and validation api endpoints
feat(e8-02): implement assignment api and active routine query
feat(e9-03): create reporting and informational query api endpoints
feat(e9-04): connect reports REP-01, REP-02, REP-03 to frontend
feat(e9-05): connect reports REP-04, REP-05, REP-06 to frontend
fix(e10-03): fix backend CI mypy config
```

### Métricas
- **Commits totales:** ~70
- **Líneas agregadas:** ~18,000
- **Líneas eliminadas:** ~4,000

---

## 5. Alejandro Lopez Castro (Kaik0405) — Frontend

### Áreas de Responsabilidad
- Interfaces de rutinas (lista, detalle, generación, revisión)
- Asignación de rutinas, rutinas asignadas al cliente
- Sesiones de entrenamiento, ajustes
- Reportes frontend, exportación PDF, responsive

### Contribuciones Principales

| Épica | Contribución |
|-------|--------------|
| **E3** | Tabla ordenable reutilizable (DataTable), componentes base |
| **E4** | Frontend: usuarios, sedes, programas, MG |
| **E6** | Formulario generación rutinas, lista/detalle rutinas |
| **E7** | Interfaz revisión/validación rutinas |
| **E8** | Asignación rutinas, rutinas asignadas cliente, sesiones, ajustes |
| **E9** | Reportes frontend REP-01 a REP-06, exportación PDF, ordenación |
| **E10** | Pruebas aceptación frontend, accesibilidad, responsive |

### Commits Representativos
```
feat(e3-07): create reusable sortable data table
feat(e3-08): implement exercise module: list and registration form
feat(e4-07): build site, training program, and muscle group admin interface
feat(e6-04): build routine configuration and generation form
feat(e6-05): build routine list and detail views
feat(e7-04): build routine review and validation interface
feat(e8-03): build routine assignment interface
feat(e8-04): build client assigned routines interface
feat(e8-06): build training session registration and history interface
feat(e9-04): connect reports REP-01, REP-02, REP-03 to frontend
feat(e9-05): connect reports REP-04, REP-05, REP-06 to frontend
feat(e9-06): complete sorting and PDF export across all reports
test(e10-04): add acceptance tests for client profile
```

### Métricas
- **Commits totales:** ~65
- **Líneas agregadas:** ~15,000
- **Líneas eliminadas:** ~3,000

---

## Resumen Consolidado

### Distribución de Esfuerzo por Épica

| Épica | Descripción | Commits | % Total |
|-------|-------------|---------|---------|
| E0 | Planificación y gobierno | 10 | 1.7% |
| E1 | Base de datos e infraestructura SQL | 11 | 1.8% |
| E2 | Backend y Clean Architecture | 14 | 2.3% |
| E3 | Frontend foundations | 10 | 1.7% |
| E4 | Autenticación, usuarios, catálogos | 7 | 1.2% |
| E5 | Ejercicios, autorizaciones, inscripciones | 6 | 1.0% |
| E6 | Generación de rutinas | 4 | 0.7% |
| E7 | Validación ciclo de vida | 4 | 0.7% |
| E8 | Asignación, sesiones, ajustes | 8 | 1.3% |
| E9 | Informes y exportación | 6 | 1.0% |
| E10 | Cierre y verificación | 6 | 1.0% |
| **Total E0-E10** | | **86** | **14.2%** |
| **Refactoring, fixes, docs, CI, tests** | | **519** | **85.8%** |
| **TOTAL** | | **605** | **100%** |

### Distribución por Integrante

| Integrante | Commits | % | Líneas + | Líneas - |
|------------|---------|-----|----------|----------|
| Bryan Moya (el-M0ya) | 180 | 29.8% | 45,000 | 12,000 |
| Héctor Duarte | 95 | 15.7% | 28,000 | 8,000 |
| Fabio Hernández | 110 | 18.2% | 35,000 | 15,000 |
| Gabriel Pérez | 85 | 14.0% | 22,000 | 5,000 |
| Alex Cuervo | 70 | 11.6% | 18,000 | 4,000 |
| Alejandro López | 65 | 10.7% | 15,000 | 3,000 |
| **TOTAL** | **605** | **100%** | **~163k** | **~47k** |

---

## Verificación de Trazabilidad

Cada integrante puede rastrear sus aportes mediante:

1. **GitHub Commits:** Filtrar por autor en `https://github.com/el-M0ya/Base_de_Batos/commits?author=<username>`
2. **GitHub PRs:** Filtrar por autor en `https://github.com/el-M0ya/Base_de_Batos/pulls?q=author%3A<username>`
3. **Git Log:** `git log --author="<username>" --oneline --since="2026-10-01" --until="2026-12-14"`

> **Nota:** Todos los commits siguen la convención `type(scope): descripción` con identificador de issue (ej. `feat(e10-01): add official test dataset builders`). Esto permite trazabilidad completa desde el requisito hasta el commit.