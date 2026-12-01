import { useMemo } from 'react';
import { formatDate } from '../lib/format';
import { exercisesByFrequency, personalRecords, summarize, weeklyVolume, workoutsByWeekday } from '../lib/stats';
import type { ParsedLog } from '../lib/types';
import { ExerciseProgress } from './ExerciseProgress';
import { PersonalRecords } from './PersonalRecords';
import { SummaryCards } from './SummaryCards';
import { WeekdayChart } from './WeekdayChart';
import { WeeklyVolumeChart } from './WeeklyVolumeChart';

interface Props {
  log: ParsedLog;
  source: string;
}

export default function Dashboard({ log, source }: Props) {
  const { workouts } = log;
  const summary = useMemo(() => summarize(workouts), [workouts]);
  const weeks = useMemo(() => weeklyVolume(workouts), [workouts]);
  const exercises = useMemo(() => exercisesByFrequency(workouts), [workouts]);
  const records = useMemo(() => personalRecords(workouts).slice(0, 8), [workouts]);
  const weekdays = useMemo(() => workoutsByWeekday(workouts), [workouts]);

  return (
    <div className="dashboard">
      <div className="dashboard__title">
        <h1>Training overview</h1>
        <p className="muted">
          {source}
          {summary.firstWorkout && summary.lastWorkout && (
            <> · {formatDate(summary.firstWorkout)} – {formatDate(summary.lastWorkout)}</>
          )}
          {log.sourceUnit === 'lbs' && <> · converted from lbs</>}
          {log.skippedRows > 0 && <> · {log.skippedRows} unreadable rows skipped</>}
        </p>
      </div>

      <SummaryCards summary={summary} />

      <div className="grid">
        <section className="panel panel--wide">
          <h2>Weekly volume</h2>
          <WeeklyVolumeChart weeks={weeks} />
        </section>
        <section className="panel panel--wide">
          <h2>Strength progress</h2>
          <ExerciseProgress workouts={workouts} exercises={exercises} />
        </section>
        <section className="panel">
          <h2>Personal records</h2>
          <PersonalRecords records={records} />
        </section>
        <section className="panel">
          <h2>Training days</h2>
          <WeekdayChart data={weekdays} />
        </section>
      </div>
    </div>
  );
}
