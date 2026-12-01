import Papa from 'papaparse';
import { parseExportDate } from './dates';
import type { ParsedLog, SetType, Workout, WorkoutSet } from './types';

const LBS_TO_KG = 0.45359237;
const MILES_TO_KM = 1.609344;

// Header names after normalizeHeader(). Hevy names come first, Strong names second.
const COLUMNS = {
  title: ['title', 'workout_name'],
  start: ['start_time', 'date'],
  end: ['end_time'],
  exercise: ['exercise_title', 'exercise_name'],
  setIndex: ['set_index', 'set_order'],
  setType: ['set_type'],
  weightKg: ['weight_kg', 'weight'],
  weightLbs: ['weight_lbs'],
  reps: ['reps'],
  rpe: ['rpe'],
  distanceKm: ['distance_km', 'distance'],
  distanceMiles: ['distance_miles'],
  duration: ['duration_seconds', 'seconds'],
} as const;

type Field = keyof typeof COLUMNS;

export class CsvFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvFormatError';
  }
}

export function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function parseWorkoutCsv(text: string): ParsedLog {
  const { data, meta } = Papa.parse<Record<string, string | undefined>>(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: normalizeHeader,
  });

  const headers = new Set(meta.fields ?? []);
  const column = (field: Field) => COLUMNS[field].find((name) => headers.has(name));

  const exerciseCol = column('exercise');
  const startCol = column('start');
  if (!exerciseCol || !startCol) {
    throw new CsvFormatError(
      "This doesn't look like a workout export. Expected columns like exercise_title and start_time.",
    );
  }

  const titleCol = column('title');
  const endCol = column('end');
  const setIndexCol = column('setIndex');
  const setTypeCol = column('setType');
  const lbsCol = column('weightLbs');
  const kgCol = lbsCol ? undefined : column('weightKg');
  const repsCol = column('reps');
  const rpeCol = column('rpe');
  const milesCol = column('distanceMiles');
  const kmCol = milesCol ? undefined : column('distanceKm');
  const durationCol = column('duration');

  const value = (row: Record<string, string | undefined>, col: string | undefined) =>
    col ? toNumber(row[col]) : null;

  const workouts = new Map<string, Workout>();
  let skippedRows = 0;

  for (const row of data) {
    const exercise = row[exerciseCol]?.trim();
    const start = parseExportDate(row[startCol] ?? '');
    if (!exercise || !start) {
      skippedRows++;
      continue;
    }

    const title = (titleCol && row[titleCol]?.trim()) || 'Workout';
    const id = `${start.toISOString()}|${title}`;
    let workout = workouts.get(id);
    if (!workout) {
      workout = {
        id,
        title,
        start,
        end: endCol ? parseExportDate(row[endCol] ?? '') : null,
        sets: [],
      };
      workouts.set(id, workout);
    }

    const lbs = value(row, lbsCol);
    const miles = value(row, milesCol);
    const set: WorkoutSet = {
      exercise,
      setIndex: value(row, setIndexCol) ?? workout.sets.length,
      type: toSetType(setTypeCol ? row[setTypeCol] : undefined),
      weightKg: lbs !== null ? round(lbs * LBS_TO_KG, 2) : value(row, kgCol),
      reps: value(row, repsCol),
      rpe: value(row, rpeCol),
      distanceKm: miles !== null ? round(miles * MILES_TO_KM, 3) : value(row, kmCol),
      durationSeconds: value(row, durationCol),
    };
    workout.sets.push(set);
  }

  return {
    workouts: [...workouts.values()].sort((a, b) => a.start.getTime() - b.start.getTime()),
    skippedRows,
    sourceUnit: lbsCol ? 'lbs' : 'kg',
  };
}

function toNumber(raw: string | undefined): number | null {
  const text = raw?.trim().replace(',', '.');
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

function toSetType(raw: string | undefined): SetType {
  const text = raw?.trim().toLowerCase() ?? '';
  if (text.startsWith('warm')) return 'warmup';
  if (text.startsWith('fail')) return 'failure';
  if (text.startsWith('drop')) return 'dropset';
  return 'normal';
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
