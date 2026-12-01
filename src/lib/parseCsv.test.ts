import { describe, expect, it } from 'vitest';
import { CsvFormatError, normalizeHeader, parseWorkoutCsv } from './parseCsv';

const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Push","4 Jan 2024, 18:00","4 Jan 2024, 19:05","","Bench Press (Barbell)","","","0","warmup","40","10","","",""
"Push","4 Jan 2024, 18:00","4 Jan 2024, 19:05","","Bench Press (Barbell)","","","1","normal","80","5","","","8"
"Push","4 Jan 2024, 18:00","4 Jan 2024, 19:05","","Bench Press (Barbell)","","","2","normal","80","5","","","8.5"
"Push","4 Jan 2024, 18:00","4 Jan 2024, 19:05","","Push Up","","","0","normal","","20","","",""
"Legs","2 Jan 2024, 17:30","2 Jan 2024, 18:40","","Squat (Barbell)","","","0","normal","100","5","","","7"
`;

describe('normalizeHeader', () => {
  it('turns any header style into snake case', () => {
    expect(normalizeHeader(' Exercise Name ')).toBe('exercise_name');
    expect(normalizeHeader('weight_kg')).toBe('weight_kg');
    expect(normalizeHeader('Set Order')).toBe('set_order');
  });
});

describe('parseWorkoutCsv', () => {
  it('groups Hevy rows into workouts sorted by date', () => {
    const { workouts, skippedRows, sourceUnit } = parseWorkoutCsv(HEVY);

    expect(skippedRows).toBe(0);
    expect(sourceUnit).toBe('kg');
    expect(workouts.map((w) => w.title)).toEqual(['Legs', 'Push']);

    const push = workouts[1]!;
    expect(push.start).toEqual(new Date(2024, 0, 4, 18, 0));
    expect(push.end).toEqual(new Date(2024, 0, 4, 19, 5));
    expect(push.sets).toHaveLength(4);
    expect(push.sets[0]).toMatchObject({ exercise: 'Bench Press (Barbell)', type: 'warmup', weightKg: 40, reps: 10 });
    expect(push.sets[2]).toMatchObject({ setIndex: 2, type: 'normal', weightKg: 80, reps: 5, rpe: 8.5 });
    expect(push.sets[3]).toMatchObject({ exercise: 'Push Up', weightKg: null, reps: 20 });
  });

  it('converts lbs exports to kg', () => {
    const csv = `title,start_time,exercise_title,set_type,weight_lbs,reps
Pull,"3 Feb 2024, 10:00",Deadlift (Barbell),normal,225,5`;
    const { workouts, sourceUnit } = parseWorkoutCsv(csv);
    expect(sourceUnit).toBe('lbs');
    expect(workouts[0]!.sets[0]!.weightKg).toBeCloseTo(102.06, 2);
  });

  it('understands Strong exports', () => {
    const csv = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2024-03-01 09:15:00,Morning,1h 2m,Overhead Press (Barbell),1,50,6,0,0,,,
2024-03-01 09:15:00,Morning,1h 2m,Overhead Press (Barbell),2,50,5,0,0,,,9`;
    const { workouts } = parseWorkoutCsv(csv);
    expect(workouts).toHaveLength(1);
    expect(workouts[0]!.title).toBe('Morning');
    expect(workouts[0]!.sets.map((s) => [s.setIndex, s.weightKg, s.reps, s.rpe])).toEqual([
      [1, 50, 6, null],
      [2, 50, 5, 9],
    ]);
  });

  it('skips rows without an exercise or a readable date', () => {
    const csv = `title,start_time,exercise_title,weight_kg,reps
A,"4 Jan 2024, 18:00",Squat,100,5
A,not a date,Squat,100,5
A,"4 Jan 2024, 18:00",,100,5`;
    const { workouts, skippedRows } = parseWorkoutCsv(csv);
    expect(skippedRows).toBe(2);
    expect(workouts[0]!.sets).toHaveLength(1);
  });

  it('handles a byte order mark and comma decimals', () => {
    const csv = `\uFEFFtitle,start_time,exercise_title,weight_kg,reps
A,"4 Jan 2024, 18:00",Curl,"12,5",10`;
    expect(parseWorkoutCsv(csv).workouts[0]!.sets[0]!.weightKg).toBe(12.5);
  });

  it('rejects files that are not workout exports', () => {
    expect(() => parseWorkoutCsv('name,email\nAli,test@example.com')).toThrow(CsvFormatError);
  });
});
