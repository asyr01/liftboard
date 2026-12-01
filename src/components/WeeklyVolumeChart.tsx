import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber, formatShortDate } from '../lib/format';
import type { WeekStats } from '../lib/stats';
import { ACCENT, AXIS, GRID, TOOLTIP_STYLE } from './chartTheme';

export function WeeklyVolumeChart({ weeks }: { weeks: WeekStats[] }) {
  const data = weeks.map((week) => ({
    week: formatShortDate(week.weekStart),
    tonnes: Math.round(week.volumeKg / 100) / 10,
    workouts: week.workouts,
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="week" tickLine={false} minTickGap={24} {...AXIS} />
        <YAxis tickLine={false} axisLine={false} unit=" t" {...AXIS} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(value, _name, item) => [
            `${formatNumber(Number(value), 1)} t in ${item.payload.workouts} workouts`,
            'Volume',
          ]}
          labelFormatter={(label) => `Week of ${label}`}
        />
        <Bar dataKey="tonnes" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}
