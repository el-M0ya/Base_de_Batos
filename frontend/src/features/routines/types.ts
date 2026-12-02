/** Numeric or string identifier accepted by backend endpoints. */
export type EntityId = string | number;

/** Status values defined by the routine domain. */
export type RoutineStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'REPLACED';

/** Summary fields returned by the program routine-list endpoint. */
export interface RoutineSummary {
  /** Routine identifier. */
  routineId: string;
  /** Identifier of the associated training program. */
  trainingProgramId: string;
  /** Identifier of the trainer who created the routine. */
  trainerCreatorId: string;
  /** Routine creation date in ISO format. */
  creationDate: string;
  /** Current domain status. */
  status: RoutineStatus;
}

/** Intensity values accepted by the routine-generation domain. */
export type RoutineIntensityLevel = 'LOW' | 'MEDIUM' | 'HIGH';

/** Generation parameter snapshot returned with a routine. */
export interface RoutineGenerationParameters {
  /** Number of exercises requested for generation. */
  totalExercises: number;
  /** Target intensity selected for generation. */
  intensityLevel: RoutineIntensityLevel;
  /** Percentage of cardio exercises, serialized by the backend as a decimal string. */
  cardioRatio: string;
  /** Percentage of strength exercises, serialized by the backend as a decimal string. */
  strengthRatio: string;
  /** Percentage of flexibility exercises, serialized by the backend as a decimal string. */
  flexibilityRatio: string;
  /** Muscle-group identifiers covered by the routine. */
  coveredMuscleGroupIds: string[];
}

/** Exercise entry returned by the routine composition contract. */
export interface RoutineExerciseComposition {
  /** Exercise identifier. */
  exerciseId: string;
  /** Position in the flat composition. */
  executionOrder: number;
  /** Number of sets. */
  sets: number;
  /** Repetitions per set. */
  repetitions: number;
  /** Rest period after the exercise, in seconds. */
  restSeconds: number;
}

/** Block types supported by the routine structure domain. */
export type RoutineBlockType = 'WARM_UP' | 'CIRCUIT' | 'SET' | 'REST' | 'EXERCISE';

/** Shared fields available on routine structure blocks. */
export interface RoutineBlockBase {
  /** Position among sibling blocks. */
  order: number;
  /** Nested child blocks, including an empty array when there are none. */
  children: RoutineBlock[];
  /** Optional exercise identifier. */
  exerciseId?: string;
  /** Optional number of sets. */
  sets?: number;
  /** Optional repetitions per set. */
  repetitions?: number;
  /** Optional rest period, in seconds. */
  restSeconds?: number;
  /** Optional block duration, in seconds. */
  durationSeconds?: number;
  /** Optional trainer note. */
  notes?: string;
}

/** Container blocks that may hold nested structure. */
export interface RoutineContainerBlock extends RoutineBlockBase {
  blockType: 'WARM_UP' | 'CIRCUIT';
}

/** A set block must reference an exercise and specify sets and repetitions. */
export interface RoutineSetBlock extends RoutineBlockBase {
  blockType: 'SET';
  exerciseId: string;
  sets: number;
  repetitions: number;
}

/** An exercise block must reference an exercise. */
export interface RoutineExerciseBlock extends RoutineBlockBase {
  blockType: 'EXERCISE';
  exerciseId: string;
}

/** A rest block must specify either a duration or a rest period. */
export type RoutineRestBlock = RoutineBlockBase &
  (
    | { blockType: 'REST'; durationSeconds: number; restSeconds?: number }
    | { blockType: 'REST'; durationSeconds?: number; restSeconds: number }
  );

/** Recursive block union matching the backend domain invariants. */
export type RoutineBlock =
  RoutineContainerBlock | RoutineSetBlock | RoutineExerciseBlock | RoutineRestBlock;

/** Root object for a routine's nested structure. */
export interface RoutineStructure {
  blocks: RoutineBlock[];
}

/** Complete routine returned by the routine-detail endpoint. */
export interface RoutineDetail extends RoutineSummary {
  /** Generation parameters recorded with the routine. */
  parameters: RoutineGenerationParameters;
  /** Flat list of exercises composing the routine. */
  composition: RoutineExerciseComposition[];
  /** Nested routine structure. */
  structure: RoutineStructure;
}

/** A training program the authenticated trainer is authorized to access. */
export interface AuthorizedRoutineProgram {
  /** Training program identifier. */
  id: string;
  /** Training program name. */
  name: string;
}

/** Data operations implemented by the real and mock routine APIs. */
export interface RoutineApi {
  /** Lists programs with an active authorization for the authenticated trainer. */
  listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]>;
  /** Lists routines available through a training program. */
  listByProgram(programId: EntityId): Promise<RoutineSummary[]>;
  /** Retrieves the complete routine by identifier. */
  getById(routineId: EntityId): Promise<RoutineDetail>;
}
