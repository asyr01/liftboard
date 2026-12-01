import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { WEEKDAYS } from '../lib/stats';
import { ACCENT, AXIS, TOOLTIP_STYLE } from './chartTheme';

interface Props {
  data: { day: (typeof WEEKDAYS)[number]; workouts: number }[];
}

export function WeekdayChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
        <XAxis dataKey="day" tickLine={false} {...AXIS} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} {...AXIS} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#94a3b822' }} />
        <Bar dataKey="workouts" name="Workouts" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ResponsiveContainer>
  );
}
