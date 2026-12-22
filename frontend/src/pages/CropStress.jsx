import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '../lib/router';
import { bestSingleChange, predict, readForm, useModel } from '../lib/models';
import { Examples, LoadState, PageHead, Notice, Reading, percent } from '../components/ui';

const FIELDS = [
  { id: 'soil_moisture', label: 'Soil moisture', unit: '%', min: 10, max: 40 },
  { id: 'nitrogen', label: 'Nitrogen', unit: 'mg/kg', min: 10, max: 50 },
  { id: 'phosphorus', label: 'Phosphorus', unit: 'mg/kg', min: 10, max: 50 },
  { id: 'potassium', label: 'Potassium', unit: 'mg/kg', min: 10, max: 50 },
  { id: 'soil_ph', label: 'Soil pH', unit: '', min: 5.5, max: 7.5, step: 0.1 },
  { id: 'soil_temperature', label: 'Soil temperature', unit: '°C', min: 15, max: 25, step: 0.1 },
  { id: 'ambient_temperature', label: 'Air temperature', unit: '°C', min: 18, max: 30, step: 0.1 },
  { id: 'humidity', label: 'Humidity', unit: '%', min: 40, max: 70 },
  { id: 'light_intensity', label: 'Light', unit: 'lux', min: 200, max: 1000 },
  { id: 'chlorophyll', label: 'Chlorophyll', unit: 'SPAD', min: 20, max: 50 },
  { id: 'electrochemical', label: 'Leaf signal', unit: 'mV', min: 0, max: 2, step: 0.01 },
];
const base = { soil_moisture: 34, nitrogen: 38, phosphorus: 30, potassium: 30, soil_ph: 6.5, soil_temperature: 20, ambient_temperature: 24, humidity: 55, light_intensity: 610, chlorophyll: 36, electrochemical: 1 };
const EXAMPLES = [
  { name: 'Dry bed', values: { ...base, soil_moisture: 14 } },
  { name: 'Short of nitrogen', values: { ...base, nitrogen: 15 } },
  { name: 'Well kept', values: base },
];

// Only readings a grower can change
const CAN_CHANGE = {
  soil_moisture: 'Irrigate lightly and check again tomorrow. Mulch to slow drying.',
  nitrogen: 'Top-dress with nitrogen in a small dose, then water it in.',
  phosphorus: 'Add phosphorus near the roots, or at the next sowing.',
  potassium: 'Add potash, then water it in.',
  soil_ph: 'Ask your soil lab for a lime or gypsum rate.',
};
const NOTES = {
  Healthy: 'These readings look like the healthy plants in the data. Keep to your current watering and feeding.',
  'Moderate stress': 'These readings look like plants under some stress. Act this week.',
  'High stress': 'These readings look like badly stressed plants. Act today.',
};

function Result({ model, values }) {
  const classes = predict(model, values);
  const [top] = classes;
  const fix = top.label === 'Healthy' ? null : bestSingleChange(model, values, 'Healthy', Object.keys(CAN_CHANGE));
  const field = fix && FIELDS.find((f) => f.id === fix.feature);

  return (
    <>
      <p className="result-label">Model’s reading</p>
      <h2 className="result-name">{top.label}</h2>
      <p>{NOTES[top.label]}</p>
      <ul className="votes" aria-label="Vote for each level">
        {['Healthy', 'Moderate stress', 'High stress'].map((label) => {
          const { p } = classes.find((c) => c.label === label);
          return <li key={label}><span>{label}</span><span className="vote-track"><span style={{ width: percent(p) }} /></span><span>{percent(p)}</span></li>;
        })}
      </ul>
      {top.label !== 'Healthy' && (
        <>
          <h3>What to change first</h3>
          {fix ? (
            <div className="fix">
              <p><strong>{field.label}</strong> from {values[fix.feature]} to about {Number(fix.to.toFixed(fix.feature === 'soil_ph' ? 1 : 0))} {field.unit}</p>
              <p>{CAN_CHANGE[fix.feature]} With this one change the model’s vote for healthy goes from {percent(classes.find((c) => c.label === 'Healthy').p)} to {percent(fix.p)}.</p>
            </div>
          ) : <p>No single change is enough here. Start with soil moisture, then nitrogen, and check again.</p>}
          <Link className="btn btn-line" to="/weather">Check rain before you irrigate<ArrowRight size={18} aria-hidden="true" /></Link>
        </>
      )}
      <p className="hint">Learned from ten plants over one month, so use it to learn how readings interact. For a sick crop, ask your KVK.</p>
    </>
  );
}

export default function CropStress() {
  const { data: model, error, retry } = useModel('stress');
  const [picked, setPicked] = useState(EXAMPLES[0].values);
  const [form, setForm] = useState(picked);
  const { values, errors, ok } = useMemo(() => readForm(FIELDS, form), [form]);

  return (
    <div className="wrap page">
      <PageHead title="Check a plant for stress">Enter readings from soil and leaf sensors. You will see the stress level and the one change that helps most.</PageHead>
      <Examples items={EXAMPLES} current={form === picked ? picked : null} onPick={(v) => { setPicked(v); setForm(v); }} />
      <div className="tool">
        <form className="panel" onSubmit={(e) => e.preventDefault()}>
          <h2>Sensor readings</h2>
          <div className="sliders">
            {FIELDS.map((f) => <Reading key={f.id} field={f} slider value={form[f.id]} error={errors[f.id]} onChange={(id, v) => setForm({ ...form, [id]: v })} />)}
          </div>
        </form>
        <section className="panel result" aria-live="polite" aria-label="Result">
          {!model ? <LoadState error={error} retry={retry} what="the stress model" />
            : ok ? <Result model={model} values={values} />
              : <Notice>Correct the marked readings to see the result.</Notice>}
        </section>
      </div>
    </div>
  );
}
