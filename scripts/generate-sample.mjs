// Writes public/sample-workouts.csv: ~6 months of push/pull/legs training in Hevy's export format.
// Seeded, so the output only changes when this file changes.
import { writeFileSync } from 'node:fs';

let seed = 20260504;
function random() {
  // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (min, max) => min + Math.floor(random() * (max - min + 1));

const PLAN = {
  Push: [
    { name: 'Bench Press (Barbell)', start: 70, perWeek: 0.9, step: 2.5, sets: 4, reps: [5, 8], main: true },
    { name: 'Overhead Press (Barbell)', start: 40, perWeek: 0.45, step: 2.5, sets: 3, reps: [6, 8], main: true },
    { name: 'Incline Bench Press (Dumbbell)', start: 24, perWeek: 0.35, step: 2, sets: 3, reps: [8, 10] },
    { name: 'Triceps Pushdown (Cable)', start: 25, perWeek: 0.35, step: 2.5, sets: 3, reps: [10, 12] },
    { name: 'Lateral Raise (Dumbbell)', start: 8, perWeek: 0.12, step: 1, sets: 3, reps: [12, 15] },
  ],
  Pull: [
    { name: 'Deadlift (Barbell)', start: 110, perWeek: 1.8, step: 2.5, sets: 3, reps: [3, 5], main: true },
    { name: 'Lat Pulldown (Cable)', start: 55, perWeek: 0.55, step: 2.5, sets: 3, reps: [8, 10] },
    { name: 'Bent Over Row (Barbell)', start: 60, perWeek: 0.75, step: 2.5, sets: 3, reps: [6, 8] },
    { name: 'Face Pull', start: 20, perWeek: 0.25, step: 2.5, sets: 3, reps: [12, 15] },
    { name: 'Bicep Curl (Dumbbell)', start: 12, perWeek: 0.18, step: 1, sets: 3, reps: [10, 12] },
  ],
  Legs: [
    { name: 'Squat (Barbell)', start: 90, perWeek: 1.4, step: 2.5, sets: 4, reps: [5, 6], main: true },
    { name: 'Romanian Deadlift (Barbell)', start: 80, perWeek: 0.9, step: 2.5, sets: 3, reps: [8, 10] },
    { name: 'Leg Press (Machine)', start: 140, perWeek: 2.5, step: 5, sets: 3, reps: [10, 12] },
    { name: 'Leg Extension (Machine)', start: 45, perWeek: 0.5, step: 5, sets: 3, reps: [12, 15] },
    { name: 'Standing Calf Raise', start: 60, perWeek: 0.7, step: 5, sets: 4, reps: [12, 15] },
  ],
};
const ROTATION = ['Push', 'Pull', 'Legs'];
const FIRST_MONDAY = new Date(2026, 4, 4);
const WEEKS = 28;
const HOLIDAY_WEEKS = new Set([12, 13]);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n) => String(n).padStart(2, '0');
const hevyDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const roundTo = (value, step) => Math.round(value / step) * step;

function workingWeight(lift, week) {
  // every 7th week is a deload
  const deload = week % 7 === 6 ? 0.9 : 1;
  // a bit slower after the summer break
  const effectiveWeeks = week >= 14 ? week - 2 : week;
  return roundTo((lift.start + lift.perWeek * effectiveWeeks) * deload, lift.step);
}

function pickDays(count) {
  const preferred = [0, 1, 3, 4, 5, 2, 6];
  return preferred.slice(0, count).sort((a, b) => a - b);
}

const rows = [];
let next = 0;

for (let week = 0; week < WEEKS; week++) {
  if (HOLIDAY_WEEKS.has(week)) continue;
  const sessions = week === 20 ? 2 : between(3, 5);

  for (const dayOffset of pickDays(sessions)) {
    const title = ROTATION[next++ % ROTATION.length];
    const start = new Date(FIRST_MONDAY);
    start.setDate(start.getDate() + week * 7 + dayOffset);
    const weekend = dayOffset >= 5;
    start.setHours(weekend ? between(9, 11) : between(17, 19), between(0, 59));

    const sessionRows = [];
    for (const lift of PLAN[title]) {
      const weight = workingWeight(lift, week);
      let index = 0;
      if (lift.main) {
        for (const ratio of [0.5, 0.7]) {
          sessionRows.push([lift.name, index++, 'warmup', roundTo(weight * ratio, lift.step), between(5, 8), '']);
        }
      }
      for (let s = 0; s < lift.sets; s++) {
        const tired = s === lift.sets - 1 && random() < 0.35 ? 1 : 0;
        const reps = Math.max(1, between(lift.reps[0], lift.reps[1]) - tired);
        const rpe = lift.main ? String(Math.min(10, 7 + Math.round(random() * 5) / 2)) : '';
        sessionRows.push([lift.name, index++, 'normal', weight, reps, rpe]);
      }
    }

    const end = new Date(start.getTime() + (sessionRows.length * 2.6 + between(-4, 8)) * 60_000);
    for (const [exercise, index, type, weight, reps, rpe] of sessionRows) {
      rows.push([title, hevyDate(start), hevyDate(end), '', exercise, '', '', index, type, weight, reps, '', '', rpe]);
    }
  }
}

const header = [
  'title', 'start_time', 'end_time', 'description', 'exercise_title', 'superset_id', 'exercise_notes',
  'set_index', 'set_type', 'weight_kg', 'reps', 'distance_km', 'duration_seconds', 'rpe',
];
const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
const csv = [header, ...rows].map((row) => row.map(quote).join(',')).join('\n') + '\n';

writeFileSync(new URL('../public/sample-workouts.csv', import.meta.url), csv);
console.log(`wrote ${rows.length} sets`);
