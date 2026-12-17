/**
 * Tipos de dominio para rutinas de entrenamiento (E6-05 y E7-04).
 *
 * @remarks
 * Estos tipos modelan la información de rutinas que consumen tanto la base de
 * visualización de rutinas (E6-05) como la interfaz de revisión y validación
 * (E7-04). Se definen en `shared/types` para que cualquiera de esas features
 * los use sin importarse entre sí, respetando la regla de dependencia de E3-02.
 *
 * La forma de estos tipos se basa en los DTOs de aplicación del backend
 * (`routine_dto.ts`, `routine_retrieval_dto.ts`, `routine_review_dto.ts`,
 * `routine_replacement_dto.ts`) y en las entidades de dominio
 * (`routine.ts`, `routine_validation.ts`). No asume la forma exacta de los
 * endpoints: esa correspondencia se resuelve en el adaptador de API cuando
 * cada endpoint esté disponible.
 */

// ---------------------------------------------------------------------------
// Estados de la rutina (RoutineStatus del dominio)
//
// @remarks
// Los valores internos coinciden con los del backend (inglés) para facilitar
// el mapeo con la API. Para mostrar al usuario se usan las etiquetas en
// español centralizadas en `shared/i18n/messages.ts` bajo `routines.status`.
// ---------------------------------------------------------------------------

/**
 * Estado del ciclo de vida de una rutina.
 *
 * @remarks
 * Coincide con `RoutineStatus` del dominio de Python. Las transiciones válidas
 * son gestionadas por el patrón State en el backend; el frontend solo las
 * muestra y permite acciones según el estado actual.
 *
 * - `DRAFT`: borrador aún no enviado a revisión.
 * - `PENDING_REVIEW`: lista para ser revisada por el jefe de sala.
 * - `APPROVED`: aprobada, sin transiciones salientes.
 * - `REJECTED`: rechazada, puede volver a `PENDING_REVIEW` (reenvío).
 * - `REPLACED`: sustituida por una rutina sucesora, sin transiciones salientes.
 */
export type RoutineStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'REPLACED';

/**
 * Etiqueta de estado para mostrar en la interfaz (español).
 *
 * @remarks
 * Se deriva de `RoutineStatus`. Los textos finales viven en
 * `shared/i18n/messages.ts` (`routines.status`), pero este mapeo permite
 * mostrar una etiqueta sin depender del i18n en componentes puros.
 */
export const ROUTINE_STATUS_LABEL: Record<RoutineStatus, string> = {
  DRAFT: 'Borrador',
  PENDING_REVIEW: 'Pendiente de revisión',
  APPROVED: 'Aprobada',
  REJECTED: 'Rechazada',
  REPLACED: 'Sustituida',
} as const;

// ---------------------------------------------------------------------------
// Decisión de validación (ValidationDecision del dominio)
// ---------------------------------------------------------------------------

/**
 * Decisión que el revisor registra sobre una rutina.
 *
 * @remarks
 * Coincide con `ValidationDecision` del dominio de Python. Solo hay dos
 * decisiones posibles: aprobación o rechazo. Una decisión desfavorable
 * (rechazo) exige observaciones obligatorias (R10).
 */
export type RoutineDecision = 'APPROVED' | 'REJECTED';

/**
 * Etiqueta de decisión para mostrar en la interfaz (español).
 */
export const ROUTINE_DECISION_LABEL: Record<RoutineDecision, string> = {
  APPROVED: 'Aprobada',
  REJECTED: 'Rechazada',
} as const;

// ---------------------------------------------------------------------------
// Estructura de bloques JSONB (variable, fuera de tablas relacionales)
// ---------------------------------------------------------------------------

/**
 * Un bloque individual de la estructura variable de una rutina (JSONB).
 *
 * @remarks
 * La estructura de bloques no se guarda en tablas relacionales del dominio:
 * vive como JSONB en `routine_structure` (1:1 con `routine`). Este tipo es
 * recursivo porque un bloque de tipo `circuit` puede contener bloques
 * anidados (`blocks`). Se basa en el ejemplo de `design.md` §4.4.
 */
export interface RoutineStructureBlock {
  /** Tipo de bloque: `warmup`, `circuit`, `set`, `rest`. */
  type: string;
  /** Orden del bloque dentro de la rutina. */
  order: number;
  /** Identificador del ejercicio (solo para bloques `set`). */
  exerciseId?: number;
  /** Número de series (solo para bloques `set`). */
  sets?: number;
  /** Número de repeticiones (solo para bloques `set`). */
  reps?: number;
  /** Descanso en segundos (solo para bloques `set`). */
  restSec?: number;
  /** Duración en minutos (solo para bloques `warmup`). */
  durationMin?: number;
  /** Duración en segundos (solo para bloques `rest`). */
  durationSec?: number;
  /** Número de rondas (solo para bloques `circuit`). */
  rounds?: number;
  /** Descanso entre rondas en segundos (solo para bloques `circuit`). */
  restBetweenRoundsSec?: number;
  /** Nota opcional del entrenador. */
  notes?: string;
  /** Bloques anidados (solo para bloques `circuit`). */
  blocks?: RoutineStructureBlock[];
}

/**
 * Documento JSONB completo de la estructura de bloques de una rutina.
 */
export interface RoutineStructure {
  /** Lista de bloques de primer nivel. */
  blocks: RoutineStructureBlock[];
}

// ---------------------------------------------------------------------------
// Composición de ejercicios (tabla CONTAINS)
// ---------------------------------------------------------------------------

/**
 * Un ejercicio dentro de la composición de una rutina.
 *
 * @remarks
 * Corresponde a una fila de `CONTAINS`: ejercicio con su orden, series,
 * repeticiones y tiempo de descanso. La restricción U-6 garantiza que una
 * rutina no repita el mismo ejercicio, y U-7 garantiza que el orden sea único.
 */
export interface RoutineCompositionEntry {
  /** Identificador del ejercicio en el catálogo. */
  idExercise: number;
  /** Orden de ejecución dentro de la rutina (entero > 0). */
  executionOrder: number;
  /** Número de series (no negativo). */
  sets: number;
  /** Número de repeticiones (no negativo). */
  repetitions: number;
  /** Tiempo de descanso entre series en segundos (no negativo). */
  restSeconds: number;
}

// ---------------------------------------------------------------------------
// Parámetros de generación (tabla PARAMETERS_ROUTINE)
// ---------------------------------------------------------------------------

/**
 * Parámetros con los que se generó la rutina.
 *
 * @remarks
 * Se guardan junto a la rutina (RF-22, R8). Las proporciones se expresan como
 * números entre 0 y 100 (por ejemplo 60 para el 60 %) y su suma debe ser 100.
 * La intensidad objetivo reusa el dominio de intensidad del ejercicio.
 */
export interface RoutineParameters {
  /** Cantidad total de ejercicios (entero > 0). */
  totalExercises: number;
  /** Nivel de intensidad objetivo (bajo, medio o alto). */
  intensityLevel: string;
  /** Proporción de ejercicios de fuerza (0 a 100). */
  strengthRatio: number;
  /** Proporción de ejercicios de cardio (0 a 100). */
  cardioRatio: number;
  /** Proporción de ejercicios de flexibilidad (0 a 100). */
  flexibilityRatio: number;
  /** Identificadores de los grupos musculares que cubre la rutina. */
  coveredMuscleGroupIds: number[];
}

// ---------------------------------------------------------------------------
// Entidad principal: Rutina
// ---------------------------------------------------------------------------

/**
 * Rutina de entrenamiento con su información completa.
 *
 * @remarks
 * Modelo de lectura que une la cabecera de la rutina, sus parámetros de
 * generación, la composición de ejercicios y la estructura JSONB de bloques.
 * Corresponde al `RoutineResponse` del backend (`GET /routines/{id}`).
 */
export interface Routine {
  /** Identificador único de la rutina. */
  id: number;
  /** Nombre que le dio el entrenador al generarla (issue #241). */
  name: string;
  /** Identificador del programa de entrenamiento al que pertenece. */
  idWorkoutProgram: number;
  /** Identificador del entrenador que la creó. */
  idTrainerCreator: number;
  /** Fecha de creación. */
  creationDate: string;
  /** Estado actual del ciclo de vida. */
  status: RoutineStatus;
  /** Parámetros de generación utilizados. */
  parameters: RoutineParameters;
  /** Ejercicios con orden, series, repeticiones y descanso. */
  composition: RoutineCompositionEntry[];
  /** Estructura variable de bloques (JSONB). */
  structure: RoutineStructure;
  /** Identificador de la rutina de origen, si esta rutina fue generada tras una revisión (R11, RF-27). */
  idRoutineOrigin?: number;
  /** Identificador de la rutina sucesora generada tras sustituir esta rutina (R11, RF-27). */
  idSuccessorRoutine?: number;
}

/**
 * Resumen ligero de una rutina para listados.
 *
 * @remarks
 * Corresponde al `RoutineSummaryDTO` del backend
 * (`GET /routines/pending-review`, `list_for_trainer`). No incluye
 * composición ni estructura JSONB, solo metadatos para la bandeja.
 */
export interface RoutineSummary {
  /** Identificador único de la rutina. */
  id: number;
  /** Nombre que le dio el entrenador al generarla (issue #241). */
  name: string;
  /** Identificador del programa de entrenamiento. */
  idWorkoutProgram: number;
  /** Identificador del entrenador creador. */
  idTrainerCreator: number;
  /** Fecha de creación. */
  creationDate: string;
  /** Estado actual. */
  status: RoutineStatus;
}

/** A training program the authenticated trainer is authorized to access. */
export interface AuthorizedRoutineProgram {
  id: number;
  name: string;
  /**
   * Whether the authorization lets the trainer generate routines in the program.
   *
   * @remarks
   * `undefined` when the backend does not report it: today
   * `/training-programs/authorized` lists the programs the trainer may
   * generate **or** validate in, without saying which.
   */
  canGenerate?: boolean;
}

// ---------------------------------------------------------------------------
// Routine generation (E6-03 backend, E6-04 form)
// ---------------------------------------------------------------------------

/** Exercise type the generator distributes (backend `ExerciseType`). */
export type RoutineExerciseType = 'fuerza' | 'cardio' | 'flexibilidad';

/** Target intensity accepted by the generator (backend `IntensityLevel`). */
export type RoutineTargetIntensity = 'bajo' | 'medio' | 'alto';

/**
 * Parameters to generate a routine automatically.
 *
 * @remarks
 * Sent in `POST /routines/`. Proportions are whole percentages (0 to 100)
 * that must add up to 100; the adapter converts them to the fractions the
 * backend expects. The backend offers a single strategy (`balanced`), so the
 * input does not choose one.
 */
export interface GenerateRoutineInput {
  /** Name chosen by the trainer (1 to 100 characters, issue #241). */
  name: string;
  /** Program the routine is generated for. */
  programId: number;
  /** Number of exercises in the routine (integer > 0). */
  totalExercises: number;
  /** Intensity the generator prefers when picking exercises. */
  targetIntensity: RoutineTargetIntensity;
  /** Percentage of exercises of each type; the three add up to 100. */
  proportions: Record<RoutineExerciseType, number>;
}

// ---------------------------------------------------------------------------
// Validación de rutina (tabla VALIDATE)
// ---------------------------------------------------------------------------

/**
 * Registro de una decisión de revisión sobre una rutina.
 *
 * @remarks
 * Corresponde a una fila de `VALIDATE`: revisor, fecha, decisión y
 * observaciones. Una decisión desfavorable (rechazo) exige observaciones
 * no vacías (R10). `routineStatus` solo se popula en la respuesta de una
 * revisión nueva; en el historial describe decisiones pasadas sin afirmar
 * el estado actual.
 */
export interface RoutineValidation {
  /** Identificador único de la validación. */
  id: number;
  /** Identificador de la rutina revisada. */
  idRoutine: number;
  /** Identificador del entrenador revisor (jefe de sala). */
  idReviewer: number;
  /** Decisión registrada. */
  decision: RoutineDecision;
  /** Fecha de la validación. */
  validationDate: string;
  /** Observaciones (obligatorias si la decisión es REJECTED). */
  observations?: string;
  /** Estado de la rutina tras esta decisión (solo en revisión nueva). */
  routineStatus?: RoutineStatus;
}

// ---------------------------------------------------------------------------
// Entrada de decisión para envío al backend
// ---------------------------------------------------------------------------

/**
 * Datos para registrar una decisión de aprobación o rechazo.
 *
 * @remarks
 * Se envía en `POST /routines/{id}/review`. Las observaciones son
 * obligatorias cuando la decisión es `REJECTED`; el backend lo valida
 * y responde 422 si faltan.
 */
export interface ReviewRoutineInput {
  /** Decisión: `APPROVED` o `REJECTED`. */
  decision: RoutineDecision;
  /** Observaciones técnicas (obligatorias para rechazo). */
  observations?: string;
  /** Fecha de validación (por defecto, hoy). */
  validationDate?: string;
}

/**
 * Respuesta de una decisión de revisión registrada.
 *
 * @remarks
 * Corresponde al `ReviewResponse` del backend
 * (`POST /routines/{id}/review`).
 */
export interface ReviewRoutineOutput {
  /** Identificador de la validación registrada. */
  idValidation: number;
  /** Identificador de la rutina revisada. */
  idRoutine: number;
  /** Identificador del revisor. */
  idReviewer: number;
  /** Decisión registrada. */
  decision: RoutineDecision;
  /** Fecha de validación. */
  validationDate: string;
  /** Observaciones registradas. */
  observations?: string;
  /** Estado resultante de la rutina. */
  routineStatus?: RoutineStatus;
}

// ---------------------------------------------------------------------------
// Solicitud de sustitución (R11, RF-27)
// ---------------------------------------------------------------------------

/**
 * Datos para solicitar la generación de una rutina sucesora.
 *
 * @remarks
 * Se envía en `POST /routines/{id}/replacement`. Cuando se solicita una nueva
 * rutina, la anterior pasa a estado `REPLACED` y la nueva conserva el
 * identificador de origen (R11).
 */
export interface ReplaceRoutineInput {
  /** Nombre de la sucesora; si se omite, conserva el de la rutina sustituida. */
  name?: string;
  /** Nombre de la estrategia de generación a utilizar. */
  strategyName: string;
  /** Cantidad total de ejercicios (entero > 0). */
  totalExercises: number;
  /** Intensidad objetivo. */
  targetIntensity: RoutineTargetIntensity;
  /** Porcentaje de ejercicios de cada tipo (0-100); los tres suman 100. El adaptador los envía como fracciones. */
  exerciseTypeProportions: Record<RoutineExerciseType, number>;
  /** Fecha de la solicitud (por defecto, hoy). */
  requestDate?: string;
}

/**
 * Respuesta de una solicitud de sustitución.
 *
 * @remarks
 * Corresponde al `RoutineReplacementResponse` del backend
 * (`POST /routines/{id}/replacement`).
 */
export interface ReplaceRoutineOutput {
  /** Identificador de la rutina reemplazada. */
  idReplacedRoutine: number;
  /** Estado de la rutina reemplazada. */
  replacedStatus: RoutineStatus;
  /** Identificador de la rutina sucesora generada. */
  idSuccessorRoutine: number;
  /** Nombre de la rutina sucesora. */
  successorName: string;
  /** Identificador de la rutina de origen (la reemplazada). */
  idRoutineOrigin: number;
  /** Identificador del programa de entrenamiento. */
  idWorkoutProgram: number;
  /** Identificador del entrenador creador de la sucesora. */
  idTrainerCreator: number;
  /** Estado de la rutina sucesora. */
  successorStatus: RoutineStatus;
  /** Fecha de creación de la sucesora. */
  creationDate: string;
}

// ---------------------------------------------------------------------------
// Reenvío de rutina rechazada para nueva revisión
// ---------------------------------------------------------------------------

/**
 * Datos para reenviar una rutina rechazada a revisión.
 *
 * @remarks
 * Cuando un entrenador creador tiene una rutina en estado `REJECTED`,
 * puede solicitar que vuelva a `PENDING_REVIEW` para ser revisada de nuevo.
 * Esto corresponde al ciclo de vida del patrón State donde una rutina
 * rechazada puede volver a pendiente de revisión.
 */
export interface ResubmitRoutineInput {
  /** Identificador de la rutina a reenviar. */
  id: number;
  /** Observaciones opcionales del creador al reenviar. */
  observations?: string;
}

/**
 * Respuesta de un reenvío de rutina a revisión.
 */
export interface ResubmitRoutineOutput {
  /** Identificador de la rutina reenviada. */
  idRoutine: number;
  /** Nuevo estado de la rutina (debe ser PENDING_REVIEW). */
  status: RoutineStatus;
}
