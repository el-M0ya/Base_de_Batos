# Diseño del Dataset Oficial de Pruebas (E10-01)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #139 — E10-01: Design the Official Test Dataset and Reusable Builders  
> **Fecha:** 2026-12-14  
> **Versión:** 1.0

---

## 1. Propósito

Este documento describe el diseño del conjunto de datos oficial de pruebas para el proyecto Base de Batos. El dataset es **independiente del seed simulado del frontend** y está diseñado para:

- Verificar todas las consultas informativas (REP-01 a REP-06)
- Validar todas las restricciones de integridad (U-1 a U-12, R1 a R13)
- Cubrir todos los requerimientos informacionales (RI-01 a RI-35)
- Proporcionar casos normales, extremos y excepcionales
- Ser **determinista y reproducible**

---

## 2. Cantidades Mínimas Requeridas

| Entidad | Mínimo | IDs Asignados | Notas |
|---------|--------|---------------|-------|
| Sedes (`site`) | 3 | 1-3 | Distribución geográfica |
| Grupos musculares (`muscle_group`) | 8 | 1-8 | Catálogo completo |
| Programas (`workout_program`) | 4 | 1-4 | Diferentes objetivos |
| Administradores | 1 | 1 | Usuario único |
| Entrenadores | 6 | 2-7 | Al menos 2 con `can_validate` |
| Clientes | 60 | 100-159 | Distribuidos en 3 sedes |
| Ejercicios | 150 | 1-150 | Variados por tipo/intensidad |
| Rutinas | 40 | 1-40 | Estados variados + reemplazadas |
| Sesiones | 800+ | 1-800+ | Completadas e incompletas |
| Solicitudes de ajuste | 15 | 1-15 | Estados variados |

---

## 3. Distribución y Diseño de Datos

### 3.1 Sedes (3)
| ID | Nombre | Dirección |
|----|--------|-----------|
| 1 | Gimnasio Central | Av. Siempre Viva 123 |
| 2 | Gimnasio Norte | Calle del Norte 456 |
| 3 | Gimnasio Sur | Avenida del Sur 789 |

Los 60 clientes se distribuyen equitativamente (20 por sede).

### 3.2 Grupos Musculares (8)
| ID | Nombre |
|----|--------|
| 1 | Pecho |
| 2 | Espalda |
| 3 | Piernas |
| 4 | Hombros |
| 5 | Brazos |
| 6 | Abdomen |
| 7 | Glúteos |
| 8 | Cardio |

### 3.3 Programas de Entrenamiento (4)
| ID | Nombre | Objetivo | Grupos Musculares Cubiertos |
|----|--------|----------|----------------------------|
| 1 | Fuerza Básica | Desarrollo de fuerza general para principiantes | 1,2,3,4 (Pecho, Espalda, Piernas, Hombros) |
| 2 | Hipertrofia Superior | Hipertrofia de tren superior | 1,2,3,4 (Pecho, Espalda, Hombros, Brazos) |
| 3 | Potencia Inferior | Potencia y fuerza de tren inferior | 2,5,6 (Piernas, Glúteos, Abdomen) |
| 4 | Resistencia Cardiovascular | Mejora de capacidad aeróbica | 3,5,7 (Cardio, Piernas, Abdomen) |

### 3.4 Entrenadores (6)

| ID | Nombre | Especialidad | `can_generate` | `can_validate` |
|----|--------|--------------|----------------|----------------|
| 2 | Carlos Ruiz | FUERZA | Programas 1-4 | Programas 1,2 |
| 3 | Ana López | HIPERTROFIA | Programas 1-4 | Programas 2,3 |
| 4 | Miguel Torres | CARDIO | Programas 3,4 | — |
| 5 | Sara Gómez | FLEXIBILIDAD | Programas 1,4 | — |
| 6 | David Martín | ROOM_CHIEF | Programas 1,2 | **Programas 1-4** |
| 7 | Laura Jiménez | GENERAL | Programas 2,3 | — |

**Total con `can_validate`: 3** (IDs 2, 3, 6) — supera el mínimo de 2.

### 3.5 Ejercicios (150)

**Distribución por tipo:**
- **Fuerza**: 60 ejercicios (40%)
- **Cardio**: 50 ejercicios (33%)
- **Flexibilidad**: 40 ejercicios (27%)

**Distribución por intensidad:**
- **Bajo**: ~30%
- **Medio**: ~40%
- **Alto**: ~30%

**Creadores:** Cada entrenador crea ~25 ejercicios.

**Grupos musculares:** Todos los 8 grupos se usan.

**Nomenclatura:** Nombres únicos normalizados (minúsculas, sin tildes, espacios colapsados) por grupo muscular para respetar U-12/R1.

### 3.6 Rutinas (40)

**Distribución por estado:**
| Estado | Cantidad | IDs |
|--------|----------|-----|
| PENDING_REVIEW | 10 | 1-10 |
| APPROVED | 10 | 11-20 |
| REJECTED | 10 | 21-30 |
| REPLACED | 5 | 31-35 |
| DRAFT | 5 | 36-40 |

**Características:**
- Total ejercicios por rutina: 6-15
- Intensidad objetivo: LOW, MEDIUM, HIGH variadas
- Proporciones: cardio (0.1-0.3), strength (0.4-0.8), flexibility (0.1-0.3)
- Todas suman 1.0 (validación de dominio)
- Estructuras de bloques JSONB variadas:
  - Simple: calentamiento + series + descanso
  - Circuit: 2-3 circuitos con rounds
  - Superset: pares de ejercicios antagonistas
  - Complex: bloques anidados múltiples niveles
- **Rutinas reemplazadas (31-35)** tienen `id_routine_origin` apuntando a rutinas REJECTED (21-25)

### 3.7 Asignaciones
- Primeras 20 rutinas (APPROVED) asignadas a 1-2 clientes cada una
- Clientes inscritos en el programa correspondiente (respeta R6)
- No duplicados (respeta U-9/R5)
- Fechas de asignación escalonadas desde 2026-04-01

### 3.8 Sesiones (800+)
- 5-15 sesiones por asignación
- Fechas escalonadas cada 2-3 días desde 2026-04-05
- Horarios: 07:00-08:15 o 18:30-19:45
- **~66% completadas**, 34% incompletadas
- Intensidad percibida (1-10) solo en completadas
- Observaciones aleatorias en algunas

### 3.9 Solicitudes de Ajuste (15)
| ID | Estado | Cliente | Rutina | Entrenador | Resultado |
|----|--------|---------|--------|------------|-----------|
| 1 | PENDING | 100 | 1 | 2 | — |
| 2 | IN_PROGRESS | 101 | 2 | 3 | — |
| 3 | RESOLVED | 102 | 3 | 4 | Nueva rutina opcional |
| 4 | CANCELLED | 103 | 4 | 5 | — |
| 5-15 | Variados | ... | ... | ... | ... |

Las RESUELTAS tienen `adjustment_result` con descripción y entrenador resolutor correcto (respeta trigger).

---

## 4. Builders Reutilizables

Ubicación: `backend/tests/testdata/builders.py`

### Funciones Principales

| Builder | Descripción |
|---------|-------------|
| `build_site` | Crea sede |
| `build_muscle_group` | Crea grupo muscular |
| `build_user` / `build_trainer` / `build_client` / `build_admin` | Usuarios con roles y especializaciones |
| `build_workout_program` | Crea programa |
| `build_covers` | Asocia programa-grupo muscular |
| `build_exercise` | Crea ejercicio con validaciones |
| `build_authorisation` | Autoriza entrenador en programa |
| `build_enrolment` | Inscribe cliente en programa |
| `build_complete_routine` | **Atómico**: rutina + parámetros + contains + JSONB |
| `build_validation` | Valida rutina |
| `build_assignment` | Asigna rutina a cliente |
| `build_training_session` | Registra sesión |
| `build_adjustment_request` | Solicita ajuste |
| `build_adjustment_result` | Resuelve ajuste |

### Características Clave
- **Respeto a triggers**: Usuario → especialización, Estado ↔ Validación, Ajuste ↔ Entrenador
- **IDs determinísticos**: Parámetro `id_xxx` opcional para reproducibilidad
- **Transacciones atómicas**: `build_complete_routine` usa una sola conexión
- **Retorno de entidades de dominio**: Para validación inmediata en tests

---

## 5. Factories para Casos Borde

Ubicación: `backend/tests/testdata/factories.py`

| Factory | Propósito | Regla/Constraint Probada |
|---------|-----------|--------------------------|
| `create_duplicate_exercise_scenario` | Ejercicio duplicado mismo MG | U-12, R1 |
| `create_exercise_same_name_different_muscle_group` | Mismo nombre, MG distinto (válido) | U-12 excepción |
| `create_routine_with_invalid_proportions` | Proporciones > 1 | Validación dominio |
| `create_routine_with_zero_exercises` | Total ejercicios = 0 | Validación dominio |
| `create_exercise_with_zero_order` | Orden = 0 en contains | U-7 |
| `create_duplicate_routine_client_assignment` | Asignación duplicada | U-9, R5 |
| `create_session_before_assignment` | Sesión anterior a asignación | Regla temporal |
| `create_session_with_end_before_start` | fin < inicio | Validación dominio |
| `create_adjustment_request_while_pending_exists` | Segunda solicitud pendiente | R12 |
| `create_adjustment_result_wrong_trainer` | Resolutor ≠ solicitado | Trigger coherencia |
| `create_routine_replacement_chain` | Cadena A→B→C | R11, linaje |
| `create_program_without_routines` | Programa sin rutinas | REP-01 edge case |
| `create_exercises_never_used` | Ejercicios sin uso | REP-02 edge case |
| `create_client_not_enrolled_in_program` | Asignación sin inscripción | R6 |
| `create_trainer_without_authorisation` | Generación sin autorización | R3 |
| `create_invalid_routine_status_transition` | Transición inválida | State pattern |
| `create_validation_without_observations_on_rejection` | Rechazo sin observaciones | R10 |

---

## 6. Pruebas de Consistencia

Ubicación: `backend/tests/unit/testdata/test_dataset_consistency.py`

### Cobertura de Tests

| Categoría | Tests |
|-----------|-------|
| **Cantidades mínimas** | 10 tests (sitios, MG, programas, admin, trainers, clientes, ejercicios, rutinas, sesiones, ajustes) |
| **Integridad U-1 a U-12** | 12 tests (unicidad en todas las tablas) |
| **Integridad referencial** | 1 test (FKs válidas en todas las relaciones) |
| **Reglas de negocio R1-R13** | 7 tests (R1, R2, R3, R5, R6, R7, R9, R10, R12) |
| **RI-01 a RI-35** | 9 tests (cobertura por grupos de RI) |
| **Variedad** | 6 tests (tipos ejercicios, intensidades, estados rutinas, reemplazadas, sesiones, edge cases) |
| **Determinismo** | 1 test (ejecución repetida = mismos conteos) |
| **Factories edge cases** | 2 tests (duplicados, mismo nombre distinto MG) |

**Total: ~47 tests unitarios**

---

## 7. Relación con Requerimientos

### Consultas Informativas (REP-01 a REP-06)

| Informe | Datos Requeridos | Cobertura en Dataset |
|---------|------------------|---------------------|
| **REP-01** | Rutinas automáticas por programa | 40 rutinas en 4 programas con parámetros |
| **REP-02** | Ejercicios más usados en rutinas finales | 150 ejercicios, rutinas APPROVED con contains |
| **REP-03** | Rutinas validadas por revisor | 3 entrenadores con `can_validate`, validaciones registradas |
| **REP-04** | Desempeño clientes por rutina | 800+ sesiones con completed/intensity |
| **REP-05** | Comparación rutinas entre programas | 4 programas con rutinas en todos |
| **REP-06a** | Correlación intensidad-rendimiento | Intensidad objetivo + sesiones completadas |
| **REP-06b** | Top 10 abandono por ejercicio | **Limitación**: definición de abandono pendiente (ver §9) |
| **REP-06c** | Ajuste vs promedio sede | 15 solicitudes, clientes con sedes |

### Restricciones de Integridad

| Constraint | Verificación |
|------------|--------------|
| U-1 (email único) | Test automatizado |
| U-2 (nombre programa único) | Test automatizado |
| U-3 (catálogos únicos) | Test automatizado |
| U-4 (cliente-programa único) | Test automatizado |
| U-5 (entrenador-programa único) | Test automatizado |
| U-6 (rutina-ejercicio único) | Test automatizado |
| U-7 (rutina-orden único) | Test automatizado |
| U-8 (una param por rutina) | Test automatizado |
| U-9 (rutina-cliente único) | Test automatizado |
| U-10 (asignación-fecha única) | Test automatizado |
| U-11 (un resultado por solicitud) | Test automatizado |
| U-12 (ejercicio-MG único) | Test automatizado + factory |

### Reglas de Negocio

| Regla | Verificación |
|-------|--------------|
| R1 (duplicados normalizados) | U-12 + factory |
| R2 (solo creador reclasifica) | Test FK creator |
| R3 (auth vigente para generar) | Test authorisations |
| R4 (consulta mismo programa) | Datos distribuidos por programa |
| R5 (no asignación duplicada) | U-9 |
| R6 (inscripción previa) | Test enrolments |
| R7 (sesión en asignación) | Test FK assignment |
| R8 (parámetros conservados) | parameters_routine poblada |
| R9 (MG coherentes con programa) | Test covers + parameters |
| R10 (obs. en rechazo) | Test validate observations |
| R11 (reemplazo con origen) | 5 rutinas REPLACED con origin |
| R12 (no ajustes concurrentes) | Test request status |
| R13 (sin duplicados en asociativas) | U-4, U-5, U-6 |

---

## 8. Ejecución y Uso

### Crear Dataset Completo

```python
from backend.tests.integration.support.database import apply_schema_scripts
from backend.tests.testdata.dataset import create_official_dataset

apply_schema_scripts()  # Aplica scripts 001-014
result = create_official_dataset()
print(result)
# {'sites': 3, 'muscle_groups': 8, 'admins': 1, 'trainers': 6, ...}
```

### Ejecutar Tests de Consistencia

```bash
cd backend
python -m unittest tests.unit.testdata.test_dataset_consistency -v
```

### Usar Builders en Tests Propios

```python
from backend.tests.testdata.builders import (
    build_trainer, build_exercise, build_complete_routine
)
from backend.tests.testdata.factories import create_duplicate_exercise_scenario

# En test de integración
trainer = build_trainer(...)
exercise = build_exercise(...)
routine = build_complete_routine(spec)
```

### Usar Factories para Casos Borde

```python
from backend.tests.testdata.factories import (
    create_duplicate_exercise_scenario,
    create_session_before_assignment,
)

# En test de validación de reglas
ex1, ex2 = create_duplicate_exercise_scenario(trainer_id=2, muscle_group_id=1)
# ex2 debería fallar por U-12
```

---

## 9. Limitaciones y Decisiones Pendientes

### 9.1 Tasa de Abandono (REP-06b, RF-41, RI-33)

**Problema:** La sesión guarda un único indicador `completada` para toda la sesión, no por ejercicio individual. No existe una definición aprobada para "tasa de abandono por ejercicio".

**Propuesta del informe (no confirmada):** Proporción de sesiones no completadas sobre rutinas que contienen el ejercicio.

**Decisión:** **No se implementa fórmula por defecto**. La consulta REP-06b requiere confirmación del equipo/profesores. Documentado en `pending-decisions.md`.

### 9.2 Criterios de Balance (R9, REP-05)

No hay umbral numérico definido para "equilibrio cumplido" en la comparación de rutinas entre programas.

### 9.3 Estado APPROVED Final

El informe no prohíbe expresamente transiciones desde APPROVED. El patrón State actual no define salidas.

### 9.4 Endpoints de Autenticación

No existen en issues backend; frontend usa mock y backend actor provisional.

### 9.5 Quién Asigna/Gestiona/Autoriza

Supuesto: Administrador (no precisado en informe).

---

## 10. Mantenimiento

- **No modificar** builders/factories sin actualizar tests de consistencia
- **IDs fijos** para reproducibilidad; nuevos datos usan rangos > 1000
- **Schema changes** → actualizar builders + tests
- **Nuevos edge cases** → añadir factory + test correspondiente

---

## 11. Archivos Relacionados

| Archivo | Descripción |
|---------|-------------|
| `backend/tests/testdata/builders.py` | Builders principales |
| `backend/tests/testdata/dataset.py` | Definición del dataset oficial |
| `backend/tests/testdata/factories.py` | Factories para casos borde |
| `backend/tests/unit/testdata/test_dataset_consistency.py` | Tests de validación |
| `backend/tests/testdata/__init__.py` | Exports públicos |
| `docs/project/pending-decisions.md` | Decisiones pendientes documentadas |