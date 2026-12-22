import { useMemo, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { Link } from '../lib/router';
import { predict, useModel } from '../lib/models';
import { CROPS } from '../lib/crops';
import { percent } from '../components/ui';

const TOOLS = [
  ['/crop', 'seedlings', 'What should I plant?', 'Enter seven soil and climate readings and compare 22 crops.'],
  ['/soil', 'soil', 'What does my soil need?', 'Type in your soil health card and get a plain list of what to add.'],
  ['/yield', 'grain', 'How much could I harvest?', 'See past yields for your district, crop and season.'],
  ['/stress', 'leaf-crop', 'Is my crop under stress?', 'Check sensor readings and see which one to fix first.'],
  ['/weather', 'rain', 'When can I spray?', 'Find dry, calm hours in the next two days for your town.'],
  ['/forum', 'ploughing', 'Has anyone else seen this?', 'Browse worked examples and keep notes on your own questions.'],
];

const SLIDERS = [
  { id: 'rainfall', label: 'Rainfall', unit: 'mm' },
  { id: 'humidity', label: 'Humidity', unit: '%' },
  { id: 'potassium', label: 'Potassium', unit: 'kg/ha' },
];
const START = { nitrogen: 80, phosphorus: 47, potassium: 40, temperature: 24, humidity: 82, ph: 6.4, rainfall: 230 };

function TryIt() {
  const { data: model, error } = useModel('crop');
  const [values, setValues] = useState(START);
  const best = useMemo(() => model && predict(model, values)[0], [model, values]);

  return (
    <div className="tryit">
      <h2>Move a slider, watch the crop change</h2>
      {SLIDERS.map(({ id, label, unit }) => {
        const [min, , max] = model?.ranges[id] ?? [0, 0, 300];
        const [low, high] = [Math.ceil(min), Math.floor(max)];
        return (
          <label key={id}>
            <span>{label}<b>{values[id]} {unit}</b></span>
            <input type="range" min={low} max={high} value={values[id]} style={{ '--at': `${((values[id] - low) / (high - low)) * 100}%` }} onChange={(e) => setValues({ ...values, [id]: Number(e.target.value) })} />
          </label>
        );
      })}
      <p className="tryit-answer" aria-live="polite">
        <span>{best ? `Best match, ${percent(best.p)} of the vote` : error ? 'The model did not load' : 'Loading the model'}</span>
        <strong>{best ? CROPS[best.label].name : '…'}</strong>
      </p>
    </div>
  );
}

function YieldChart({ yields }) {
  const [crop, setCrop] = useState('Wheat');
  const rows = yields[crop];
  const top = rows[0][1];
  return (
    <div className="chart">
      <div className="tabs" role="group" aria-label="Crop">
        {Object.keys(yields).map((c) => <button key={c} type="button" aria-pressed={c === crop} onClick={() => setCrop(c)}>{c}</button>)}
      </div>
      <table>
        <caption>{crop} yield in tonnes per hectare</caption>
        <tbody>
          {rows.map(([state, value]) => (
            <tr key={state}>
              <th scope="row">{state}</th>
              <td><span className="bar" style={{ width: `${(value / top) * 100}%` }} /></td>
              <td>{value.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const count = (n) => n.toLocaleString('en-IN');

export default function Home({ openChat }) {
  const { data: home } = useModel('home');
  const m = home?.models;

  return (
    <>
      <section className="hero">
        <img src="/photos/sprouts.webp" srcSet="/photos/sprouts-sm.webp 900w, /photos/sprouts.webp 2200w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="wrap hero-grid">
          <div>
            <h1>Crop, soil and yield tools for Indian farms</h1>
            <p>Enter your readings and get an answer in plain words. Free, with no account needed.</p>
            <div className="actions">
              <Link className="btn btn-sun" to="/crop">Find a crop<ArrowRight size={20} aria-hidden="true" /></Link>
              <Link className="btn btn-glass" to="/soil">Read a soil test</Link>
            </div>
          </div>
          <TryIt />
        </div>
      </section>

      <section className="wrap section">
        <h2 className="section-title">Six questions these tools answer</h2>
        <ul className="tools">
          {TOOLS.map(([to, photo, title, text]) => (
            <li key={to}>
              <Link to={to}>
                <span className="photo"><img src={`/photos/${photo}.webp`} alt="" loading="lazy" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {home && (
        <section className="band">
          <div className="wrap split">
            <div>
              <h2 className="section-title">The same crop yields three times more in some states</h2>
              <p>Punjab gets 4.9 tonnes of wheat from a hectare. Maharashtra gets 1.5. Compare your field with your own district before you judge a harvest.</p>
              <Link className="btn btn-main" to="/yield">Look up your district<ArrowRight size={20} aria-hidden="true" /></Link>
            </div>
            <YieldChart yields={home.yields} />
          </div>
        </section>
      )}

      {m && (
        <section className="wrap section">
          <h2 className="section-title">How far you can trust each model</h2>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Model checks">
            <table className="facts">
              <thead><tr><th scope="col">Tool</th><th scope="col">Learned from</th><th scope="col">Checked on unseen data</th><th scope="col">Keep in mind</th></tr></thead>
              <tbody>
                <tr><th scope="row">Crop</th><td>{count(m.crop.rows)} field readings</td><td>{(m.crop.accuracy * 100).toFixed(1)}% correct</td><td>Knows 22 crops. Wheat and sugarcane are not among them.</td></tr>
                <tr><th scope="row">Soil</th><td>{count(m.soil.rows)} soil tests</td><td>{percent(m.soil.accuracy)} correct</td><td>Few “highly fertile” samples, so it often misses that grade.</td></tr>
                <tr><th scope="row">Yields</th><td>{count(m.yield.rows)} district records</td><td>Usually within {percent(m.yield.medianError)}</td><td>Shows what fields produced in the past, not this year’s weather.</td></tr>
                <tr><th scope="row">Stress</th><td>{count(m.stress.rows)} sensor readings</td><td>{percent(m.stress.accuracy)} correct</td><td>Ten plants over one month. Useful for learning, not for diagnosis.</td></tr>
              </tbody>
            </table>
          </div>
          <div className="closing">
            <p>Not sure which tool you need?</p>
            <button type="button" className="btn btn-line" onClick={openChat}><MessageCircle size={20} aria-hidden="true" />Ask AgroBot</button>
          </div>
        </section>
      )}
    </>
  );
}
