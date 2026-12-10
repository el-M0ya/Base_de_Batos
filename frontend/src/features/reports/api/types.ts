/** Filters for REP-01 and REP-02, where workout program ids come from UI selectors. */
export interface WorkoutProgramReportFilters {
  idWorkoutProgram: string | number;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

/** Filters for REP-01. */
export type Rep01Filters = WorkoutProgramReportFilters;

/** Filters for REP-02. */
export type Rep02Filters = WorkoutProgramReportFilters;

/** Filters for REP-03. */
export interface Rep03Filters {
  idReviewer: string | number;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

/** REP-01 result row. */
export interface Rep01Result {
  idRoutine: number;
  status: string;
  idTrainerCreator: number;
  trainerName: string;
  creationDate: string;
  totalExercises: number;
  intensityLevel: string;
  cardioRatio: number;
  strengthRatio: number;
  flexibilityRatio: number;
  coveredMuscleGroupIds: number[];
}

/** REP-02 result row. */
export interface Rep02Result {
  idExercise: number;
  exerciseName: string;
  routineIntensity: string;
  idMuscleGroup: number;
  muscleGroupName: string;
  usageCount: number;
}

/** REP-03 result row. */
export interface Rep03Result {
  idValidation: number;
  idRoutine: number;
  idReviewer: number;
  reviewerName: string;
  validationDate: string;
  decision: string;
  observations: string | null;
}

/** Shared contract for the three report endpoints. */
export interface ReportsApi {
  getRep01(filters: Rep01Filters): Promise<Rep01Result[]>;
  getRep02(filters: Rep02Filters): Promise<Rep02Result[]>;
  getRep03(filters: Rep03Filters): Promise<Rep03Result[]>;
}
