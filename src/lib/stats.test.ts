import { describe, expect, it } from 'vitest';
import {
  estimateOneRepMax,
  exerciseHistory,
  exercisesByFrequency,
  personalRecords,
  summarize,
  weeklyVolume,
  workoutsByWeekday,
} from './stats';
import type { Workout, WorkoutSet } from './types';

function set(exercise: string, weightKg: number | null, reps: number, type: WorkoutSet['type'] = 'normal'): WorkoutSet {
  return { exercise, setIndex: 0, type, weightKg, reps, rpe: null, distanceKm: null, durationSeconds: null };
}

function workout(start: Date, sets: WorkoutSet[], minutes = 60): Workout {
  return { id: start.toISOString(), title: 'Workout', start, end: new Date(start.getTime() + minutes * 60_000), sets };
}

const workouts: Workout[] = [
  // week of 1 Jan 2024
  workout(new Date(2024, 0, 1, 18), [set('Squat', 60, 10, 'warmup'), set('Squat', 100, 5), set('Squat', 100, 5)], 70),
  workout(new Date(2024, 0, 3, 18), [set('Bench', 80, 5), set('Bench', 80, 4), set('Plank', null, 1)], 50),
  // week of 8 Jan is empty
  // week of 15 Jan
  workout(new Date(2024, 0, 19, 18), [set('Squat', 105, 5), set('Bench', 82.5, 3)], 60),
];

describe('estimateOneRepMax', () => {
  it('uses the Epley formula', () => {
    expect(estimateOneRepMax(100, 5)).toBeCloseTo(116.67, 2);
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  it('ignores sets that are too long or empty', () => {
    expect(estimateOneRepMax(50, 20)).toBeNull();
    expect(estimateOneRepMax(0, 5)).toBeNull();
  });
});

describe('summarize', () => {
  it('counts working sets and volume without warm-ups', () => {
    const summary = summarize(workouts);
    expect(summary.workouts).toBe(3);
    expect(summary.workingSets).toBe(6);
    expect(summary.totalVolumeKg).toBe(500 + 500 + 400 + 320 + 525 + 247.5);
    expect(summary.averageMinutes).toBe(60);
    expect(summary.firstWorkout).toEqual(new Date(2024, 0, 1, 18));
    expect(summary.lastWorkout).toEqual(new Date(2024, 0, 19, 18));
    expect(summary.workoutsPerWeek).toBe(1);
    expect(summary.longestStreakWeeks).toBe(1);
  });

  it('handles an empty log', () => {
    expect(summarize([])).toMatchObject({ workouts: 0, workingSets: 0, averageMinutes: null, workoutsPerWeek: 0 });
  });
});

describe('weeklyVolume', () => {
  it('fills weeks without training with zeros', () => {
    expect(weeklyVolume(workouts)).toEqual([
      { weekStart: '2024-01-01', volumeKg: 1720, workouts: 2 },
      { weekStart: '2024-01-08', volumeKg: 0, workouts: 0 },
      { weekStart: '2024-01-15', volumeKg: 772.5, workouts: 1 },
    ]);
  });
});

describe('exercise stats', () => {
  it('orders exercises by how often they were trained', () => {
    expect(exercisesByFrequency(workouts).map((e) => [e.name, e.sessions, e.workingSets])).toEqual([
      ['Squat', 2, 3],
      ['Bench', 2, 3],
    ]);
  });

  it('builds a per-session history for one exercise', () => {
    const history = exerciseHistory(workouts, 'Squat');
    expect(history.map((s) => s.date)).toEqual(['2024-01-01', '2024-01-19']);
    expect(history[0]).toMatchObject({ topSetKg: 100, volumeKg: 1000 });
    expect(history[1]!.bestE1rmKg).toBeCloseTo(122.5, 2);
  });

  it('keeps the best estimated 1RM per exercise', () => {
    const records = personalRecords(workouts);
    expect(records.map((r) => r.exercise)).toEqual(['Squat', 'Bench']);
    expect(records[0]).toMatchObject({ weightKg: 105, reps: 5, date: new Date(2024, 0, 19, 18) });
    expect(records[1]).toMatchObject({ weightKg: 80, reps: 5 });
  });

  it('counts workouts per weekday', () => {
    const days = workoutsByWeekday(workouts);
    expect(days.find((d) => d.day === 'Mon')?.workouts).toBe(1);
    expect(days.find((d) => d.day === 'Wed')?.workouts).toBe(1);
    expect(days.find((d) => d.day === 'Fri')?.workouts).toBe(1);
  });
});
