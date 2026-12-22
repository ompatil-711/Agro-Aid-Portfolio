import { AlertTriangle, RotateCw } from 'lucide-react';

export function PageHead({ title, children }) {
  return (
    <div className="page-head">
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}

export function Examples({ items, onPick, current }) {
  return (
    <div className="examples" role="group" aria-label="Example readings">
      <span>Try an example</span>
      {items.map((e) => (
        <button key={e.name} type="button" className="chip" aria-pressed={current === e.values} onClick={() => onPick(e.values)}>{e.name}</button>
      ))}
    </div>
  );
}

/** A number box with its unit, an optional slider, and its own error line. */
export function Reading({ field, value, onChange, error, slider = false }) {
  const { id, label, unit, min, max, step = 1 } = field;
  const note = `${id}-note`;
  return (
    <div className="reading">
      <label htmlFor={id}>{label}</label>
      <span className="reading-box">
        <input id={id} type="number" inputMode="decimal" min={min} max={max} step="any" value={value} aria-invalid={Boolean(error)} aria-describedby={error ? note : undefined} onChange={(e) => onChange(id, e.target.value)} />
        {unit && <span>{unit}</span>}
      </span>
      {slider && (
        <input type="range" aria-label={`${label} slider`} min={min} max={max} step={step} value={Number(value) || 0} style={{ '--at': `${Math.min(100, Math.max(0, ((Number(value) - min) / (max - min)) * 100))}%` }} onChange={(e) => onChange(id, e.target.value)} />
      )}
      {error && <span id={note} className="field-error">{error}</span>}
    </div>
  );
}

/** The reading strip: where a value sits, with the good range shaded. */
export function Strip({ min, max, from, to, value, bad }) {
  const at = (v) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100));
  return (
    <span className="strip" aria-hidden="true">
      <span className="strip-good" style={{ left: `${at(from)}%`, right: `${100 - at(to)}%` }} />
      <span className={bad ? 'strip-pin bad' : 'strip-pin'} style={{ left: `${at(value)}%` }} />
    </span>
  );
}

export function Notice({ children }) {
  return <p className="notice"><AlertTriangle size={18} aria-hidden="true" /><span>{children}</span></p>;
}

export function LoadState({ error, retry, what }) {
  if (!error) return <p className="loading" role="status">Loading {what}…</p>;
  return (
    <div className="load-error" role="alert">
      <p>Could not load {what}. Check your connection and try again.</p>
      <button type="button" className="btn btn-line" onClick={retry}><RotateCw size={18} aria-hidden="true" />Try again</button>
    </div>
  );
}

export const percent = (p) => `${Math.round(p * 100)}%`;
