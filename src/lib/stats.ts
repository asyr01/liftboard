import { addDays, startOfWeek, toDateKey } from './dates';
import type { Workout, WorkoutSet } from './types';

type WorkingSet = WorkoutSet & { weightKg: number; reps: number };

// Warm-ups and bodyweight sets don't count toward volume or records.
export function isWorkingSet(set: WorkoutSet): set is WorkingSet {
  return set.type !== 'warmup' && (set.weightKg ?? 0) > 0 && (set.reps ?? 0) > 0;
}

// Epley formula. Above ~12 reps the estimate gets too noisy to be useful.
export function estimateOneRepMax(weightKg: number, reps: number): number | null {
  if (weightKg <= 0 || reps < 1 || reps > 12) return null;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

export function workoutVolume(workout: Workout): number {
  let volume = 0;
  for (const set of workout.sets) {
    if (isWorkingSet(set)) volume += set.weightKg * set.reps;
  }
  return volume;
}

export interface WeekStats {
  weekStart: string;
  volumeKg: number;
  workouts: number;
}

// One entry per week between the first and last workout, empty weeks included.
export function weeklyVolume(workouts: Workout[]): WeekStats[] {
  if (workouts.length === 0) return [];

  const weeks = new Map<string, WeekStats>();
  let first = startOfWeek(workouts[0]!.start);
  let last = first;

  for (const workout of workouts) {
    const week = startOfWeek(workout.start);
    if (week < first) first = week;
    if (week > last) last = week;

    const key = toDateKey(week);
    const stats = weeks.get(key) ?? { weekStart: key, volumeKg: 0, workouts: 0 };
    stats.workouts++;
    stats.volumeKg += workoutVolume(workout);
    weeks.set(key, stats);
  }

  const result: WeekStats[] = [];
  for (let week = first; week <= last; week = addDays(week, 7)) {
    const key = toDateKey(week);
    result.push(weeks.get(key) ?? { weekStart: key, volumeKg: 0, workouts: 0 });
  }
  return result;
}

export function longestStreak(weeks: WeekStats[]): number {
  let best = 0;
  let current = 0;
  for (const week of weeks) {
    current = week.workouts > 0 ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return best;
}

export interface Summary {
  workouts: number;
  workingSets: number;
  totalVolumeKg: number;
  averageMinutes: number | null;
  firstWorkout: Date | null;
  lastWorkout: Date | null;
  workoutsPerWeek: number;
  longestStreakWeeks: number;
}

export function summarize(workouts: Workout[]): Summary {
  let workingSets = 0;
  let totalVolumeKg = 0;
  let totalMinutes = 0;
  let timedWorkouts = 0;
  let firstWorkout: Date | null = null;
  let lastWorkout: Date | null = null;

  for (const workout of workouts) {
    for (const set of workout.sets) {
      if (!isWorkingSet(set)) continue;
      workingSets++;
      totalVolumeKg += set.weightKg * set.reps;
    }
    if (workout.end && workout.end > workout.start) {
      totalMinutes += (workout.end.getTime() - workout.start.getTime()) / 60_000;
      timedWorkouts++;
    }
    if (!firstWorkout || workout.start < firstWorkout) firstWorkout = workout.start;
    if (!lastWorkout || workout.start > lastWorkout) lastWorkout = workout.start;
  }

  const weeks = weeklyVolume(workouts);
  return {
    workouts: workouts.length,
    workingSets,
    totalVolumeKg,
    averageMinutes: timedWorkouts > 0 ? totalMinutes / timedWorkouts : null,
    firstWorkout,
    lastWorkout,
    workoutsPerWeek: weeks.length > 0 ? workouts.length / weeks.length : 0,
    longestStreakWeeks: longestStreak(weeks),
  };
}

export interface ExerciseInfo {
  name: string;
  sessions: number;
  workingSets: number;
}

export function exercisesByFrequency(workouts: Workout[]): ExerciseInfo[] {
  const exercises = new Map<string, ExerciseInfo>();
  for (const workout of workouts) {
    const seen = new Set<string>();
    for (const set of workout.sets) {
      if (!isWorkingSet(set)) continue;
      const info = exercises.get(set.exercise) ?? { name: set.exercise, sessions: 0, workingSets: 0 };
      info.workingSets++;
      if (!seen.has(set.exercise)) {
        info.sessions++;
        seen.add(set.exercise);
      }
      exercises.set(set.exercise, info);
    }
  }
  return [...exercises.values()].sort((a, b) => b.sessions - a.sessions || b.workingSets - a.workingSets);
}

export interface ExerciseSession {
  date: string;
  bestE1rmKg: number | null;
  topSetKg: number;
  volumeKg: number;
}

export function exerciseHistory(workouts: Workout[], exercise: string): ExerciseSession[] {
  const sessions: ExerciseSession[] = [];
  for (const workout of workouts) {
    const sets = workout.sets.filter((set): set is WorkingSet => set.exercise === exercise && isWorkingSet(set));
    if (sets.length === 0) continue;

    let bestE1rmKg: number | null = null;
    let topSetKg = 0;
    let volumeKg = 0;
    for (const set of sets) {
      const e1rm = estimateOneRepMax(set.weightKg, set.reps);
      if (e1rm !== null && (bestE1rmKg === null || e1rm > bestE1rmKg)) bestE1rmKg = e1rm;
      topSetKg = Math.max(topSetKg, set.weightKg);
      volumeKg += set.weightKg * set.reps;
    }
    sessions.push({ date: toDateKey(workout.start), bestE1rmKg, topSetKg, volumeKg });
  }
  return sessions.sort((a, b) => a.date.localeCompare(b.date));
}

export interface PersonalRecord {
  exercise: string;
  e1rmKg: number;
  weightKg: number;
  reps: number;
  date: Date;
}

// Best estimated 1RM per exercise, strongest lifts first.
export function personalRecords(workouts: Workout[]): PersonalRecord[] {
  const records = new Map<string, PersonalRecord>();
  for (const workout of workouts) {
    for (const set of workout.sets) {
      if (!isWorkingSet(set)) continue;
      const e1rmKg = estimateOneRepMax(set.weightKg, set.reps);
      if (e1rmKg === null) continue;
      const current = records.get(set.exercise);
      if (!current || e1rmKg > current.e1rmKg) {
        records.set(set.exercise, {
          exercise: set.exercise,
          e1rmKg,
          weightKg: set.weightKg,
          reps: set.reps,
          date: workout.start,
        });
      }
    }
  }
  return [...records.values()].sort((a, b) => b.e1rmKg - a.e1rmKg);
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function workoutsByWeekday(workouts: Workout[]) {
  const counts = WEEKDAYS.map((day) => ({ day, workouts: 0 }));
  for (const workout of workouts) {
    counts[(workout.start.getDay() + 6) % 7]!.workouts++;
  }
  return counts;
}
