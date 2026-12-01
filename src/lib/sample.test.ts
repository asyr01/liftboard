import { describe, expect, it } from 'vitest';
import sample from '../../public/sample-workouts.csv?raw';
import { parseWorkoutCsv } from './parseCsv';
import { exerciseHistory, personalRecords, summarize } from './stats';

// keeps the demo data honest: if the generator or the parser changes, this should still hold
describe('sample data', () => {
  const { workouts, skippedRows } = parseWorkoutCsv(sample);

  it('parses without skipping rows', () => {
    expect(skippedRows).toBe(0);
    expect(workouts.length).toBeGreaterThan(80);
    expect(summarize(workouts).averageMinutes).toBeGreaterThan(40);
  });

  it('shows progress on the main lifts', () => {
    const squat = exerciseHistory(workouts, 'Squat (Barbell)');
    expect(squat.at(-1)!.topSetKg).toBeGreaterThan(squat[0]!.topSetKg);
    const bench = personalRecords(workouts).find((record) => record.exercise === 'Bench Press (Barbell)');
    expect(bench?.e1rmKg).toBeGreaterThan(85);
  });
});
