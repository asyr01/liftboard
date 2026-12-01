import { formatDate, formatKg } from '../lib/format';
import type { PersonalRecord } from '../lib/stats';

export function PersonalRecords({ records }: { records: PersonalRecord[] }) {
  if (records.length === 0) {
    return <p className="muted">No weighted sets in this file yet.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Exercise</th>
            <th scope="col">Best set</th>
            <th scope="col" className="num">Est. 1RM</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.exercise}>
              <th scope="row">{record.exercise}</th>
              <td>
                <span className="table__set">
                  {formatKg(record.weightKg)} × {record.reps}
                </span>
                <span className="table__date">{formatDate(record.date)}</span>
              </td>
              <td className="num">{formatKg(Math.round(record.e1rmKg * 10) / 10)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
