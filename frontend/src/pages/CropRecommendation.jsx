import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '../lib/router';
import { predict, readForm, useModel } from '../lib/models';
import { CROPS, EXAMPLES } from '../lib/crops';
import { Examples, LoadState, Notice, PageHead, Reading, Strip, percent } from '../components/ui';

const FIELDS = [
  { id: 'nitrogen', label: 'Nitrogen (N)', unit: 'kg/ha', min: 0, max: 140 },
  { id: 'phosphorus', label: 'Phosphorus (P)', unit: 'kg/ha', min: 5, max: 145 },
  { id: 'potassium', label: 'Potassium (K)', unit: 'kg/ha', min: 5, max: 205 },
  { id: 'temperature', label: 'Temperature', unit: '°C', min: 8, max: 44, step: 0.1 },
  { id: 'humidity', label: 'Humidity', unit: '%', min: 14, max: 100 },
  { id: 'ph', label: 'Soil pH', unit: '', min: 3.5, max: 10, step: 0.1 },
  { id: 'rainfall', label: 'Rainfall', unit: 'mm', min: 20, max: 300 },
];

function Result({ model, values }) {
  const [best, ...rest] = predict(model, values);
  const crop = CROPS[best.label];
  const profile = model.profiles[best.label];
  const outside = FIELDS.filter(({ id }) => values[id] < profile[id][0] || values[id] > profile[id][2]);

  return (
    <>
      <p className="result-label">Best match</p>
      <h2 className="result-name">{crop.name}</h2>
      <p className="result-sub">{percent(best.p)} of the model’s vote</p>
      {best.p < 0.5 && <Notice>No crop is a clear winner for these readings. Treat this as a weak suggestion.</Notice>}

      <ul className="votes" aria-label="Next best crops">
        {rest.slice(0, 2).filter((c) => c.p >= 0.01).map((c) => (
          <li key={c.label}><span>{CROPS[c.label].name}</span><span className="vote-track"><span style={{ width: percent(c.p) }} /></span><span>{percent(c.p)}</span></li>
        ))}
      </ul>

      <h3>Your readings against fields that grew it</h3>
      <ul className="strips">
        {FIELDS.map(({ id, label, unit, min, max }) => {
          const [from, , to] = profile[id];
          const off = values[id] < from ? 'Below' : values[id] > to ? 'Above' : null;
          return (
            <li key={id}>
              <span>{label}</span>
              <Strip min={min} max={max} from={from} to={to} value={values[id]} bad={off} />
              <span className={off ? 'state bad' : 'state'}>{off ? `${off} ${off === 'Below' ? from : to} ${unit}` : 'In range'}</span>
            </li>
          );
        })}
      </ul>
      {outside.length === 0 && <p className="hint">The shaded part of each strip covers 9 in 10 of those fields.</p>}

      <dl className="crop-facts">
        <div><dt>Season</dt><dd>{crop.season}</dd></div>
        <div><dt>Time to harvest</dt><dd>{crop.duration}</dd></div>
        <div><dt>Water need</dt><dd>{crop.water}</dd></div>
      </dl>
      <h3>Growing notes</h3>
      <ul className="notes">{crop.tips.map((t) => <li key={t}>{t}</li>)}</ul>
      {crop.yieldName && (
        <Link className="btn btn-line" to={`/yield?crop=${encodeURIComponent(crop.yieldName)}`}>See {crop.name.split(' (')[0].toLowerCase()} yields<ArrowRight size={18} aria-hidden="true" /></Link>
      )}
    </>
  );
}

export default function CropRecommendation() {
  const { data: model, error, retry } = useModel('crop');
  const [picked, setPicked] = useState(EXAMPLES[0].values);
  const [form, setForm] = useState(picked);
  const { values, errors, ok } = useMemo(() => readForm(FIELDS, form), [form]);

  return (
    <div className="wrap page">
      <PageHead title="Find a crop for your field">Change the readings to match your field. The answer updates as you type.</PageHead>
      <Examples items={EXAMPLES} current={form === picked ? picked : null} onPick={(v) => { setPicked(v); setForm(v); }} />
      <div className="tool">
        <form className="panel" onSubmit={(e) => e.preventDefault()}>
          <h2>Your readings</h2>
          <div className="sliders">
            {FIELDS.map((f) => <Reading key={f.id} field={f} slider value={form[f.id]} error={errors[f.id]} onChange={(id, v) => setForm({ ...form, [id]: v })} />)}
          </div>
          <p className="hint">Use rainfall for the growing season’s average month. The model has not seen values outside these sliders.</p>
        </form>
        <section className="panel result" aria-live="polite" aria-label="Result">
          {!model ? <LoadState error={error} retry={retry} what="the crop model" />
            : ok ? <Result model={model} values={values} />
              : <Notice>Correct the marked readings to see a crop.</Notice>}
        </section>
      </div>
    </div>
  );
}
