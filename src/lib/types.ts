export type SetType = 'normal' | 'warmup' | 'failure' | 'dropset';

export interface WorkoutSet {
  exercise: string;
  setIndex: number;
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  distanceKm: number | null;
  durationSeconds: number | null;
}

export interface Workout {
  id: string;
  title: string;
  start: Date;
  end: Date | null;
  sets: WorkoutSet[];
}

export interface ParsedLog {
  workouts: Workout[];
  skippedRows: number;
  // weights are always stored in kg, this is only what the file used
  sourceUnit: 'kg' | 'lbs';
}
