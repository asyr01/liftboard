import { lazy, Suspense, useState } from 'react';
import { FileDrop } from './components/FileDrop';
import { CsvFormatError, parseWorkoutCsv } from './lib/parseCsv';
import type { ParsedLog } from './lib/types';

// recharts is the biggest dependency, so it is only loaded once there is data to show
const Dashboard = lazy(() => import('./components/Dashboard'));

export default function App() {
  const [log, setLog] = useState<ParsedLog | null>(null);
  const [source, setSource] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load(name: string, read: () => Promise<string>) {
    setBusy(true);
    setError(null);
    try {
      const parsed = parseWorkoutCsv(await read());
      if (parsed.workouts.length === 0) {
        throw new CsvFormatError('No workouts found in this file.');
      }
      setLog(parsed);
      setSource(name);
    } catch (err) {
      setError(err instanceof CsvFormatError ? err.message : 'Something went wrong while reading the file.');
    } finally {
      setBusy(false);
    }
  }

  function loadSample() {
    void load('Sample data', async () => {
      const response = await fetch(`${import.meta.env.BASE_URL}sample-workouts.csv`);
      if (!response.ok) throw new Error(`Could not load sample data (${response.status})`);
      return response.text();
    });
  }

  return (
    <div className="app">
      <header className="header">
        <a className="brand" href="./">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={26} height={26} />
          Liftboard
        </a>
        {log && (
          <button type="button" className="button" onClick={() => setLog(null)}>
            Load another file
          </button>
        )}
      </header>

      <main className="main">
        {log ? (
          <Suspense fallback={<p className="muted">Loading charts…</p>}>
            <Dashboard log={log} source={source} />
          </Suspense>
        ) : (
          <section className="intro">
            <h1>See how your training is actually going</h1>
            <p className="intro__lead">
              Upload your Hevy workout export and get strength progress, personal records and weekly volume. Everything
              runs in your browser, your data never leaves your device.
            </p>
            <FileDrop busy={busy} onFile={(file) => void load(file.name, () => file.text())} onSample={loadSample} />
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <a href="https://github.com/asyr01/liftboard">Source on GitHub</a>
      </footer>
    </div>
  );
}
