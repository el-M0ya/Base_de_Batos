# Plan de Pruebas de Aceptación y Regresión (E10-04)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #142 — E10-04: Run Full-System Acceptance and Regression Tests  
> **Fecha:** 2026-12-14  
> **Versión:** 1.0

---

## 1. Objetivo

Verificar el funcionamiento integral del sistema mediante pruebas de aceptación que cubran:
- **Requisitos funcionales**: RF-01 a RF-45
- **Requisitos no funcionales**: RNF-01 a RNF-12
- **4 perfiles de usuario**: Administrador, Entrenador, Jefe de sala, Cliente

---

## 2. Alcance de Pruebas por Perfil

### 2.1 Administrador

| RF | Funcionalidad | Endpoint API | Casos de Prueba |
|----|---------------|--------------|-----------------|
| RF-01 | Autenticación | `POST /auth/login` | Login exitoso, credenciales inválidas, usuario inactivo |
| RF-02 | Gestión roles | `GET /users`, `POST /users` | Ver usuarios, crear/modificar/desactivar |
| RF-03 | Gestión cuentas | `PATCH /users/{id}`, `DELETE /users/{id}` | Modificar usuario, desactivar, validar email único |
| RF-04 | Gestión entrenadores | `GET /trainers`, `POST /trainers` | CRUD entrenadores, especialidades |
| RF-05 | Gestión clientes | `GET /clients`, `POST /clients` | CRUD clientes, edad, sede |
| RF-06 | Gestión sedes | `GET /sites`, `POST /sites` | CRUD sedes, nombre único |
| RF-08 | Gestión programas | `GET /training-programs`, `POST /training-programs` | CRUD programas, nombre único, objetivo |
| RF-09 | Grupos musculares | `GET /muscle-groups`, `POST /muscle-groups` | CRUD grupos, nombre único |
| RF-10 | Cobertura programa | `GET /training-programs/{id}/muscle-groups`, `POST` | Asignar/consultar MG a programa |
| RF-14 | Prevenir duplicados ejercicios | `POST /exercises` | Validar U-12 (nombre normalizado + MG) |
| RF-16 | Autorizar entrenadores | `POST /authorisations` | can_generate, can_validate por programa |
| RF-17 | Inscribir clientes | `POST /enrolments` | Inscribir cliente en programa |
| RF-28 | Asignar rutinas | `POST /assignments` | Validar U-9, R6 (inscripción previa) |

### 2.2 Entrenador

| RF | Funcionalidad | Endpoint API | Casos de Prueba |
|----|---------------|--------------|-----------------|
| RF-11 | Registrar ejercicios | `POST /exercises` | Solo entrenadores, validar campos |
| RF-12 | Clasificar ejercicios | `PATCH /exercises/{id}` | Solo creador (R2), MG, tipo, intensidad |
| RF-13 | Consultar banco | `GET /exercises` | Filtros MG, tipo, intensidad, orden |
| RF-15 | Reclasificar propios | `PATCH /exercises/{id}` | Solo creador (R2) |
| RF-18 | Generar rutinas | `POST /routines/generate` | Solo con can_generate vigente (R3) |
| RF-19 | Consultar rutinas otros | `GET /routines` | Mismo programa (R4) |
| RF-20 | Generar automáticas | `POST /routines/generate` | Parámetros: intensidad, proporciones, total |
| RF-21 | Criterios generación | `POST /routines/generate` | Proporciones suman 1, total > 0 |
| RF-22 | Guardar parámetros | Ver BD `parameters_routine` | Persistencia junto a rutina |
| RF-23 | Registrar procedencia | Ver BD `routine` | Programa, creador, fecha |
| RF-24 | Composición rutina | Ver BD `contains` | Orden, series, repeticiones, descanso |
| RF-31 | Reportes progreso | `GET /reports/...` | Programas donde entrena |

### 2.3 Jefe de Sala (Entrenador con `can_validate`)

| RF | Funcionalidad | Endpoint API | Casos de Prueba |
|----|---------------|--------------|-----------------|
| RF-25 | Revisar rutina | `POST /routine-reviews` | Registrar fecha, observaciones |
| RF-26 | Aprobar/Rechazar | `POST /routine-reviews` | Aprobar o solicitar otra (R10: obs. obligatorias si rechazo) |
| RF-27 | Linaje rutina | Ver BD `routine.id_routine_origin` | Nueva rutina referencia a original (R11) |
| RF-31 | Reportes progreso | `GET /reports/...` | Programas donde valida |

### 2.4 Cliente

| RF | Funcionalidad | Endpoint API | Casos de Prueba |
|----|---------------|--------------|-----------------|
| RF-29 | Consultar asignadas | `GET /assignments/my` | Rutinas asignadas al cliente |
| RF-30 | Registrar sesión | `POST /training-sessions` | Validar R7 (rutina asignada), U-10 |
| RF-31 | Consultar progreso | `GET /reports/client-progress` | Solo sus datos |
| RF-32 | Solicitar ajuste | `POST /adjustment-requests` | Validar R12 (sin pendientes) |
| RF-33 | Elegir entrenador | `POST /adjustment-requests` | Especificar trainer_id |
| RF-34 | Historial ajustes | `GET /adjustment-requests/my` | Ver solicitudes y resultados |

---

## 3. Reglas de Negocio (R1-R13)

| Regla | Descripción | Verificación |
|-------|-------------|--------------|
| R1 | Ejercicio duplicado = mismo nombre normalizado + mismo MG | `POST /exercises` → 409 |
| R2 | Solo creador reclasifica | `PATCH /exercises/{id}` → 403 si no es creador |
| R3 | Generar/validar solo con auth vigente | `POST /routines/generate` → 403 sin can_generate |
| R4 | Consultar rutinas mismo programa | `GET /routines` → solo mismo programa |
| R5 | No asignar duplicado rutina-cliente | `POST /assignments` → 409 (U-9) |
| R6 | Asignar solo a inscritos | `POST /assignments` → 403 sin inscripción (R6) |
| R7 | Sesión solo en rutina asignada | `POST /training-sessions` → 403 sin asignación |
| R8 | Parámetros guardados con rutina | Ver BD `parameters_routine` |
| R9 | MG coherentes con programa | Ver BD `covers` vs `parameters_routine.covered_muscle_group_ids` |
| R10 | Rechazo requiere observaciones | `POST /routine-reviews` decision=REJECTED → 422 sin obs. |
| R11 | Rutina reemplazo conserva linaje | Ver `routine.id_routine_origin` |
| R12 | Sin ajustes concurrentes | `POST /adjustment-requests` → 409 si hay pendiente (R12) |
| R13 | Unicidad en asociativas | U-4, U-5, U-6, U-13 |

---

## 4. Requisitos No Funcionales (RNF-01 a RNF-12)

| RNF | Descripción | Verificación |
|-----|-------------|--------------|
| RNF-01 | Multiplataforma | Probar en Chrome, Firefox, Safari, Edge; Windows, Linux, macOS |
| RNF-02 | Usabilidad | Navegación intuitiva, textos en español, responsive |
| RNF-03 | Rutina activa inmediata | Latencia < 100ms p95 consulta rutina activa |
| RNF-04 | Concurrencia | 50 usuarios concurrentes, latencia < 500ms p95 |
| RNF-05 | Arquitectura desacoplada | Frontend/Backend separados, API contracts |
| RNF-06 | Patrones de diseño | Repository, Strategy, State, Custom Hooks, Container/Presentational |
| RNF-07 | Buenas prácticas | Docstrings (Python), TSDoc (TypeScript), linter sin errores |
| RNF-08 | Pruebas unitarias | Backend: unittest, Frontend: Vitest + RTL |
| RNF-09 | Control versiones | GitHub, ramas protegidas, commits atómicos |
| RNF-10 | Planificación CASE | GitHub Projects (Kanban) |
| RNF-11 | Persistencia histórica | Soft delete, FKs RESTRICT, auditoría |
| RNF-12 | Export PDF + ordenación | DataTable exporta PDF, ordena por cualquier columna |

---

## 5. Consultas Informativas (REP-01 a REP-06)

| Informe | Endpoint | Verificación |
|---------|----------|--------------|
| REP-01 | `GET /reports/routines-by-program` | Rutinas auto, creador, fecha, parámetros |
| REP-02 | `GET /reports/exercises-usage` | Ejercicios más usados, por intensidad/MG |
| REP-03 | `GET /reports/validations-by-reviewer` | Validaciones por revisor, fecha, obs. |
| REP-04 | `GET /reports/routine-performance` | Desempeño por intensidad, tasas finalización |
| REP-05 | `GET /reports/routine-comparison` | Comparar programas, balance MG/intensidad |
| REP-06a | `GET /reports/intensity-performance` | Correlación intensidad-rendimiento |
| REP-06b | `GET /reports/top-abandonment` | Top 10 abandono, creador, programa |
| REP-06c | `GET /reports/adjustment-cohort` | Ajuste vs promedio sede |

**Transversales**: Ordenar por cualquier columna, exportar PDF (RF-44, RF-45)

---

## 6. Matriz de Trazabilidad Pruebas ↔ Requisitos

| Test Case ID | Perfil | RF/RNF | Descripción | Estado |
|--------------|--------|--------|-------------|--------|
| TC-ADM-001 | Admin | RF-01 | Login admin exitoso | Pendiente |
| TC-ADM-002 | Admin | RF-03 | Crear usuario trainer | Pendiente |
| TC-ADM-003 | Admin | RF-06 | Crear sede | Pendiente |
| TC-ADM-004 | Admin | RF-08 | Crear programa entrenamiento | Pendiente |
| TC-ADM-005 | Admin | RF-09 | Crear grupo muscular | Pendiente |
| TC-ADM-006 | Admin | RF-10 | Asignar MG a programa | Pendiente |
| TC-ADM-007 | Admin | RF-14 | Prevenir ejercicio duplicado | Pendiente |
| TC-ADM-008 | Admin | RF-16 | Autorizar trainer en programa | Pendiente |
| TC-ADM-009 | Admin | RF-17 | Inscribir cliente en programa | Pendiente |
| TC-ADM-010 | Admin | RF-28 | Asignar rutina a cliente | Pendiente |
| TC-TRN-001 | Trainer | RF-11 | Registrar ejercicio | Pendiente |
| TC-TRN-002 | Trainer | RF-12 | Clasificar ejercicio | Pendiente |
| TC-TRN-003 | Trainer | RF-13 | Consultar banco ejercicios | Pendiente |
| TC-TRN-004 | Trainer | RF-15 | Reclasificar ejercicio propio | Pendiente |
| TC-TRN-005 | Trainer | RF-18 | Generar rutina (con auth) | Pendiente |
| TC-TRN-006 | Trainer | RF-19 | Ver rutinas otros trainers | Pendiente |
| TC-TRN-006 | Trainer | RF-20 | Generar con parámetros | Pendiente |
| TC-TRN-007 | Trainer | RF-31 | Ver reportes progreso | Pendiente |
| TC-CHF-001 | Chief | RF-25 | Revisar rutina con observaciones | Pendiente |
| TC-CHF-002 | Chief | RF-26 | Aprobar rutina | Pendiente |
| TC-CHF-003 | Chief | RF-26 | Rechazar rutina (con obs.) | Pendiente |
| TC-CHF-004 | Chief | RF-27 | Ver linaje rutina reemplazada | Pendiente |
| TC-CLI-001 | Client | RF-29 | Ver rutinas asignadas | Pendiente |
| TC-CLI-002 | Client | RF-30 | Registrar sesión entrenamiento | Pendiente |
| TC-CLI-003 | Client | RF-31 | Ver progreso personal | Pendiente |
| TC-CLI-004 | Client | RF-32 | Solicitar ajuste (sin pendientes) | Pendiente |
| TC-CLI-005 | Client | RF-33 | Elegir entrenador para ajuste | Pendiente |
| TC-CLI-006 | Client | RF-34 | Ver historial ajustes | Pendiente |
| TC-BUS-001 | All | R1 | Ejercicio duplicado rechazado | Pendiente |
| TC-BUS-002 | All | R2 | Solo creador reclasifica | Pendiente |
| TC-BUS-003 | All | R3 | Auth vigente para generar | Pendiente |
| TC-BUS-004 | All | R5 | No asignación duplicada | Pendiente |
| TC-BUS-004 | All | R6 | Solo inscritos | Pendiente |
| TC-BUS-005 | All | R7 | Sesión solo en asignada | Pendiente |
| TC-BUS-006 | All | R10 | Rechazo requiere obs. | Pendiente |
| TC-BUS-007 | All | R11 | Linaje rutina reemplazada | Pendiente |
| TC-BUS-008 | All | R12 | Sin ajustes concurrentes | Pendiente |
| TC-NF-001 | All | RNF-03 | Latencia rutina activa < 100ms | Pendiente |
| TC-NF-002 | All | RNF-04 | 50 usuarios concurrentes | Pendiente |
| TC-NF-003 | All | RNF-07 | Linter sin errores | Pendiente |
| TC-NF-004 | All | RNF-08 | Tests unitarios pasan | Pendiente |
| TC-NF-005 | All | RNF-12 | PDF export + ordenación | Pendiente |
| TC-REP-001 | All | REP-01 | Informe rutinas por programa | Pendiente |
| TC-REP-002 | All | REP-02 | Ejercicios más usados | Pendiente |
| TC-REP-003 | All | REP-03 | Validaciones por revisor | Pendiente |
| TC-REP-004 | All | REP-04 | Desempeño por rutina | Pendiente |
| TC-REP-005 | All | REP-05 | Comparación programas | Pendiente |
| TC-REP-006 | All | REP-06 | Correlación, abandono, cohorte | Pendiente |

---

## 7. Limitaciones Conocidas (Issues Abiertas)

| Issue | Descripción | Impacto en Pruebas |
|-------|-------------|-------------------|
| #204 | `GET /routines` para admin faltante | No se puede probar asignación admin (RF-28) end-to-end |
| #201 | `can_generate`/`can_validate` no en `/training-programs/authorized` | No se verifica auth efectiva en UI trainer/chief |
| #198 | Enrolments API incompleta (falta list, guard admin, update/delete) | Gestión inscripciones incompleta |

---

## 8. Criterios de Aceptación Generales

Un test case se considera **PASSED** si:
1. El endpoint responde con el código HTTP esperado (200, 201, 400, 403, 409, 422)
2. La respuesta JSON cumple el schema esperado
3. Los datos en BD son consistentes (FKs, constraints, triggers)
4. Las reglas de negocio (R1-R13) se respetan
5. Para RNF-03/RNF-04: métricas dentro de umbrales acordados

Un test case se considera **FAILED** si:
- Error 500 o excepción no manejada
- Violación de constraint BD (FK, unique, check)
- Regla de negocio violada
- Respuesta no cumple schema

---

## 9. Entregables

1. **`docs/testing/acceptance-test-plan.md`** — Este documento
2. **`docs/testing/acceptance-test-results.md`** — Resultados con evidencias
3. **`docs/testing/performance-baseline.md`** — Métricas RNF-03/RNF-04
4. **Tests automatizados** en `backend/tests/acceptance/` y `frontend/src/test/acceptance/`

---

## 10. Próximos Pasos

1. ✅ Crear plan de pruebas (este documento)
2. 🔄 Implementar tests de aceptación backend (pytest)
3. 🔄 Implementar tests de aceptación frontend (Vitest + RTL)
4. 🔄 Ejecutar suite completa con dataset oficial
4. 🔄 Documentar resultados en `acceptance-test-results.md`
5. 🔄 Medir performance RNF-03/RNF-04
6. 🔄 Documentar limitaciones y defectos encontrados

---

*Documento generado como parte de E10-04. Pendiente de ejecución y validación.*