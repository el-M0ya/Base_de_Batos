# Decisiones Pendientes (E10-05)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #143 — E10-05: Complete Technical Documentation and System Manuals  
> **Fecha:** 2026-12-14  
> **Versión:** 1.0

---

Este documento registra expresamente las decisiones técnicas que **no han sido resueltas** al cierre del proyecto. No se presentan como definitivas; requieren confirmación del equipo o de los profesores antes de considerarse cerradas.

---

## 1. Tasa de abandono por ejercicio (RF-41, REP-06b, RI-33)

**Problema:** La sesión guarda un único indicador `completada` para toda la sesión, no por ejercicio individual. No existe una definición aprobada para "tasa de abandono por ejercicio".

**Propuesta del informe (no confirmada):** Proporción de sesiones no completadas sobre rutinas que contienen el ejercicio.

**Decisión requerida:** Confirmar con los profesores la fórmula exacta antes de implementar REP-06b.

**Impacto:** REP-06b (Top 10 ejercicios con mayor tasa de abandono) no es verificable sin esta definición.

---

## 2. Criterios de balance de rutinas (R9, REP-05)

**Problema:** No hay umbral numérico definido para "equilibrio cumplido" en la comparación de rutinas entre programas (REP-05).

**Propuesta:** Definir umbral numérico (ej. desviación estándar máxima, porcentaje de desviación permitida) para considerar que una rutina está "balanceada".

**Decisión requerida:** Confirmar con los profesores el umbral numérico.

**Impacto:** REP-05 (Comparación de rutinas entre programas) no puede determinar "equilibrio cumplido" sin este criterio.

---

## 3. Estado `APPROVED` final (R3, RF-25, RF-26)

**Problema:** El informe no prohíbe expresamente transiciones desde `APPROVED`. El patrón State actual no define transiciones salientes desde `APPROVED`.

**Pregunta:** ¿Puede una rutina aprobada volver a `PENDING_REVIEW` o ser modificada?

**Decisión requerida:** Confirmar con los profesores si `APPROVED` es estado final.

**Impacto:** Afecta el patrón State y las transiciones permitidas en el ciclo de vida de la rutina.

---

## 4. Endpoints de autenticación (RF-01)

**Problema:** No existen issues de endpoints de autenticación en el backend. El frontend usa mock y el backend un actor provisional de desarrollo.

**Pregunta:** ¿Se implementan endpoints de autenticación reales en E10 o quedan en mock/actor provisional?

**Decisión requerida:** Definir si se implementan en E10 o se dejan como deuda técnica documentada.

**Impacto:** Afecta la seguridad real del sistema vs. demo.

---

## 5. Quién asigna rutinas, gestiona catálogos y autoriza entrenadores

**Problema:** El informe no lo precisa; supuesto actual: administrador.

**Pregunta:** Confirmar si el administrador es quien asigna rutinas, gestiona catálogos (grupos musculares, tipos de ejercicio), y autoriza entrenadores.

**Decisión requerida:** Confirmar con los profesores.

**Impacto:** Afecta los permisos RF-03, RF-06, RF-08, RF-09, RF-10, RF-16, RF-17, RF-28.

---

## 6. Mecanismo de rutina activa (RNF-03)

**Problema:** El informe menciona índices GIN y caché en memoria; decidir la solución final.

**Estado actual:** Redis está **excluido** por ADR-002. La solución se basa en PostgreSQL: índices adecuados (cliente, fecha fin asignación, PK rutina), índice GIN sobre JSONB si se requieren búsquedas internas, y consulta directa optimizada.

**Pregunta:** ¿Solo índices + consulta directa o añadir caché en memoria tras puerto de aplicación (patrón `design.md` §5.3)?

**Decisión requerida:** Medir con dataset oficial; solo añadir caché si mediciones no cumplen objetivo acordado.

**Nota:** Redis **excluido** por ADR-002. Caché sería en memoria tras puerto de aplicación (patrón `design.md` §5.3), no Redis directo.

---

## 7. `flexibility_ratio` en `parameters_routine`

**Problema:** La tabla física solo tiene `cardio_ratio` y `strength_ratio`. ¿Se deriva `flexibility_ratio` por complemento (1 - cardio - strength)?

**Decisión requerida:** Confirmar con el equipo/profesores.

**Impacto:** Afecta `parameters_routine` y la validación de proporciones (deben sumar 1).

---

## 8. Caché Redis para rutina activa (RNF-03)

**Decisión documentada:** Redis **excluido** por ADR-002. La solución se basa en PostgreSQL con índices optimizados. Solo si las mediciones con dataset oficial no cumplen el objetivo acordado, se evalúa añadir caché en memoria **tras un puerto de aplicación** (patrón `design.md` §5.3), no Redis directo.

**Nota:** Esta decisión ya está documentada en ADR-002 y `design.md` §5.3. Se registra aquí para trazabilidad.

---

## Resumen de decisiones requeridas antes del cierre académico

| # | Decisión | Responsable | Impacto |
|---|----------|-------------|---------|
| 1 | Tasa de abandono por ejercicio | Profesores/Equipo | REP-06b |
| 2 | Umbral de balance (R9) | Profesores/Equipo | REP-05 |
| 3 | Estado APPROVED final | Profesores/Equipo | State pattern, RF-25/26 |
| 4 | Endpoints auth reales | Equipo | Seguridad, RF-01 |
| 5 | Quién asigna/gestiona/autoriza | Profesores | RF-03,06,08,09,10,16,17,28 |
| 6 | Caché rutina activa | Equipo (medir primero) | RNF-03 |
| 7 | `flexibility_ratio` derivado | Profesores/Equipo | `parameters_routine` |

---

> **Nota:** Estas decisiones deben resolverse antes de la entrega académica final. Cada decisión debe quedar registrada en acta o commit con la confirmación correspondiente.