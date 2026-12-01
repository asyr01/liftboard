import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

const CSV = `"title","start_time","end_time","exercise_title","set_index","set_type","weight_kg","reps","rpe"
"Legs","1 Jul 2024, 18:00","1 Jul 2024, 19:00","Squat (Barbell)","0","warmup","60","8",""
"Legs","1 Jul 2024, 18:00","1 Jul 2024, 19:00","Squat (Barbell)","1","normal","100","5","8"
"Push","3 Jul 2024, 18:00","3 Jul 2024, 19:10","Bench Press (Barbell)","0","normal","80","5","8"
`;

function upload(content: string, name = 'workouts.csv') {
  const file = new File([content], name, { type: 'text/csv' });
  fireEvent.change(screen.getByLabelText('Workout CSV file'), { target: { files: [file] } });
}

describe('App', () => {
  it('shows the upload screen first', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /how your training is actually going/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try with sample data' })).toBeEnabled();
  });

  it('shows the dashboard after a valid export is uploaded', async () => {
    render(<App />);
    upload(CSV);

    expect(await screen.findByRole('heading', { name: 'Training overview' })).toBeInTheDocument();
    expect(screen.getByText('workouts.csv', { exact: false })).toBeInTheDocument();

    const records = screen.getByRole('table');
    expect(records).toHaveTextContent('Squat (Barbell)');
    expect(records).toHaveTextContent('100 kg × 5');
    expect(records).toHaveTextContent('116.7 kg');

    fireEvent.click(screen.getByRole('button', { name: 'Load another file' }));
    expect(screen.getByRole('button', { name: 'Choose file' })).toBeInTheDocument();
  });

  it('explains what went wrong for a file that is not an export', async () => {
    render(<App />);
    upload('name,email\nAli,ali@example.com', 'contacts.csv');
    expect(await screen.findByRole('alert')).toHaveTextContent("doesn't look like a workout export");
  });
});
