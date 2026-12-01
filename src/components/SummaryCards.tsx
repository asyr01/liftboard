import { formatNumber, formatTonnes } from '../lib/format';
import type { Summary } from '../lib/stats';

export function SummaryCards({ summary }: { summary: Summary }) {
  const cards = [
    { label: 'Workouts', value: formatNumber(summary.workouts), note: `${formatNumber(summary.workoutsPerWeek, 1)} per week` },
    { label: 'Working sets', value: formatNumber(summary.workingSets), note: 'warm-ups excluded' },
    { label: 'Total volume', value: formatTonnes(summary.totalVolumeKg), note: 'weight × reps' },
    {
      label: 'Avg. session',
      value: summary.averageMinutes === null ? '–' : `${formatNumber(summary.averageMinutes)} min`,
      note: 'start to finish',
    },
    { label: 'Longest streak', value: `${summary.longestStreakWeeks} wk`, note: 'weeks in a row' },
  ];

  return (
    <dl className="cards">
      {cards.map((card) => (
        <div className="card" key={card.label}>
          <dt>{card.label}</dt>
          <dd>{card.value}</dd>
          <span className="card__note">{card.note}</span>
        </div>
      ))}
    </dl>
  );
}
