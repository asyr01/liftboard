import { useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatKg, formatNumber, formatShortDate } from '../lib/format';
import { exerciseHistory, type ExerciseInfo } from '../lib/stats';
import type { Workout } from '../lib/types';
import { ACCENT, ACCENT_SOFT, AXIS, GRID, TOOLTIP_STYLE } from './chartTheme';

interface Props {
  workouts: Workout[];
  exercises: ExerciseInfo[];
}

export function ExerciseProgress({ workouts, exercises }: Props) {
  const [selected, setSelected] = useState(exercises[0]?.name ?? '');
  const history = useMemo(() => exerciseHistory(workouts, selected), [workouts, selected]);

  const estimates = history.flatMap((session) => (session.bestE1rmKg === null ? [] : [session.bestE1rmKg]));
  const first = estimates[0] ?? null;
  const best = estimates.length > 0 ? Math.max(...estimates) : null;
  const change = first !== null && best !== null ? best - first : null;

  const data = history.map((session) => ({
    date: formatShortDate(session.date),
    e1rm: session.bestE1rmKg === null ? null : Math.round(session.bestE1rmKg * 10) / 10,
    topSet: session.topSetKg,
  }));

  if (exercises.length === 0) {
    return <p className="muted">No weighted sets in this file yet.</p>;
  }

  return (
    <div className="progress">
      <div className="progress__header">
        <label className="select">
          <span>Exercise</span>
          <select value={selected} onChange={(event) => setSelected(event.target.value)}>
            {exercises.map((exercise) => (
              <option key={exercise.name} value={exercise.name}>
                {exercise.name} ({exercise.sessions})
              </option>
            ))}
          </select>
        </label>
        {best !== null && (
          <p className="progress__stat">
            Best est. 1RM <strong>{formatKg(Math.round(best * 10) / 10)}</strong>
            {change !== null && change > 0 && (
              <span className="delta">
                +{formatNumber(change, 1)} kg since {formatShortDate(history[0]!.date)}
              </span>
            )}
          </p>
        )}
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="date" tickLine={false} minTickGap={24} {...AXIS} />
          <YAxis tickLine={false} axisLine={false} unit=" kg" domain={['auto', 'auto']} {...AXIS} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => `${formatNumber(Number(value), 1)} kg`} />
          <Legend iconType="plainline" wrapperStyle={{ fontSize: 13 }} />
          <Line type="monotone" dataKey="e1rm" name="Estimated 1RM" stroke={ACCENT} strokeWidth={2.5} dot={false} connectNulls />
          <Line type="monotone" dataKey="topSet" name="Top set" stroke={ACCENT_SOFT} strokeWidth={2} strokeDasharray="4 4" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
