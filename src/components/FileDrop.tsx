import { useRef, useState, type DragEvent } from 'react';

interface Props {
  busy: boolean;
  onFile: (file: File) => void;
  onSample: () => void;
}

export function FileDrop({ busy, onFile, onSample }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  }

  return (
    <div
      className={dragging ? 'dropzone dropzone--active' : 'dropzone'}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <p className="dropzone__title">Drop your workout CSV here</p>
      <p className="dropzone__hint">
        In Hevy: Profile → Settings → Export &amp; Import Data → Export Workouts
      </p>
      <div className="dropzone__actions">
        <button type="button" className="button button--primary" disabled={busy} onClick={() => input.current?.click()}>
          Choose file
        </button>
        <button type="button" className="button" disabled={busy} onClick={onSample}>
          Try with sample data
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        hidden
        aria-label="Workout CSV file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
    </div>
  );
}
