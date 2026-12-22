import { useMemo, useState } from 'react';
import { readForm, useModel } from '../lib/models';
import { LoadState, Notice, PageHead, Reading } from '../components/ui';

const UNIT = { t: 'tonnes', bales: 'bales', nuts: 'nuts' };
const fmt = (n) => n.toLocaleString('en-IN', { maximumSignificantDigits: 3 });
const find = (rows, crop, season) => rows?.find((r) => r[0] === crop && r[1] === season);

function Select({ id, label, value, onChange, options }) {
  return (
    <div className="reading">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

/** Median dot on a line that spans the middle half of records, one row per area. */
function Ranges({ rows, own, unit }) {
  const max = Math.max(own ?? 0, ...rows.map((r) => r.high)) * 1.08;
  const at = (v) => `${(v / max) * 100}%`;
  return (
    <ul className="ranges" aria-label={`Yields in ${unit} per hectare`}>
      {rows.map((r) => (
        <li key={r.name} title={`Middle half of records: ${fmt(r.low)} to ${fmt(r.high)}`}>
          <span>{r.name}</span>
          <span className="range-track">
            <span className="range-line" style={{ left: at(r.low), width: `calc(${at(r.high)} - ${at(r.low)})` }} />
            <span className="range-dot" style={{ left: at(r.mid) }} />
            {own && <span className="range-own" style={{ left: at(own) }} />}
          </span>
          <span>{fmt(r.mid)}</span>
        </li>
      ))}
    </ul>
  );
}

function Lookup({ data }) {
  const wanted = new URLSearchParams(window.location.search).get('crop');
  const [pick, setPick] = useState({ state: 'Punjab', district: 'Ludhiana', crop: data.crops.includes(wanted) ? wanted : 'Wheat', season: 'Rabi' });
  const [form, setForm] = useState({ area: '2.5', harvest: '' });

  // Each list offers only what the records contain; a choice that no longer fits falls back to the first that does.
  const choose = (list, value) => (list.includes(value) ? value : list[0]);
  const cropId = data.crops.indexOf(pick.crop);
  const hasCrop = (rows) => rows.some((r) => r[0] === cropId);
  const states = Object.keys(data.states).filter((s) => hasCrop(data.states[s].all));
  const state = choose(states, pick.state);
  const all = data.states[state];
  const districts = Object.keys(all.districts).filter((d) => hasCrop(all.districts[d]));
  const district = choose(districts, pick.district);
  const rows = all.districts[district];
  const seasons = rows.filter((r) => r[0] === cropId).sort((a, b) => b[2] - a[2]).map((r) => data.seasons[r[1]]);
  const season = choose(seasons, pick.season);
  const seasonId = data.seasons.indexOf(season);

  const [, , records, low, mid, high] = find(rows, cropId, seasonId);
  const unit = UNIT[data.units[cropId]];
  const areaField = { id: 'area', label: 'Your land', unit: 'hectares', min: 0.01, max: 10000 };
  const harvestField = { id: 'harvest', label: 'Your last harvest (optional)', unit, min: 0, max: 1e8 };
  const { values, errors } = readForm(form.harvest === '' ? [areaField] : [areaField, harvestField], form);
  const own = form.harvest !== '' && !errors.harvest && !errors.area ? values.harvest / values.area : null;
  const compare = [[district, [0, 0, records, low, mid, high]], [state, find(all.all, cropId, seasonId)], ['All India', find(data.india, cropId, seasonId)]]
    .map(([name, r]) => ({ name, low: r[3], mid: r[4], high: r[5] }));
  const gap = own && Math.round((own / mid - 1) * 100);
  const set = (key) => (value) => setPick({ state, district, crop: pick.crop, season, [key]: value });

  return (
    <div className="tool">
      <form className="panel" onSubmit={(e) => e.preventDefault()}>
        <h2>Your field</h2>
        <div className="boxes two">
          <Select id="crop" label="Crop" value={pick.crop} onChange={set('crop')} options={data.crops} />
          <Select id="season" label="Season" value={season} onChange={set('season')} options={seasons} />
          <Select id="state" label="State" value={state} onChange={set('state')} options={states} />
          <Select id="district" label="District" value={district} onChange={set('district')} options={districts} />
          <Reading field={areaField} value={form.area} error={errors.area} onChange={(id, v) => setForm({ ...form, [id]: v })} />
          <Reading field={harvestField} value={form.harvest} error={errors.harvest} onChange={(id, v) => setForm({ ...form, [id]: v })} />
        </div>
        <p className="hint">Lists show only what the records contain. 1 hectare is about 2.5 acres.</p>
      </form>
      <section className="panel result" aria-live="polite" aria-label="Result">
        <p className="result-label">Typical {pick.crop.split(' (')[0].toLowerCase()} yield in {district}</p>
        <h2 className="result-name">{fmt(mid)} <small>{unit} per hectare</small></h2>
        {!errors.area && <p className="result-sub">From {fmt(values.area)} hectares, expect about {fmt(mid * values.area)} {unit}. Most records would give {fmt(low * values.area)} to {fmt(high * values.area)}.</p>}
        {records < 3 && <Notice>Only {records === 1 ? 'one record' : 'two records'} for this district and season. Give more weight to the state figure.</Notice>}
        {own !== null && <p className="fix"><strong>Your field: {fmt(own)} {unit} per hectare.</strong> {gap === 0 ? 'The same as' : `${Math.abs(gap)}% ${gap > 0 ? 'above' : 'below'}`} the typical field in {district}.</p>}
        <h3>How that compares</h3>
        <Ranges rows={compare} own={own} unit={unit} />
        <p className="hint">Dot: the middle record. Bar: the middle half of records.{own ? ' Yellow line: your field.' : ''} Based on {records} district record{records === 1 ? '' : 's'} and {data.metrics.rows.toLocaleString('en-IN')} across India.</p>
      </section>
    </div>
  );
}

const CLIMATE = [
  { id: 'rainfall', label: 'Season rainfall', unit: 'mm', min: 100, max: 1000 },
  { id: 'temperature', label: 'Average temperature', unit: '°C', min: 15, max: 40 },
  { id: 'days', label: 'Days to harvest', unit: 'days', min: 60, max: 149 },
];

function WhatIf() {
  const { data: model, error, retry } = useModel('whatif');
  const [form, setForm] = useState({ rainfall: 550, temperature: 27, days: 105, fertilizer: false, irrigation: false });
  const { values, errors, ok } = useMemo(() => readForm(CLIMATE, form), [form]);
  if (!model) return <LoadState error={error} retry={retry} what="the planner" />;

  const estimate = (v) => Math.max(0, model.features.reduce((sum, f, i) => sum + model.weights[i] * Number(v[f]), model.intercept));
  const now = { ...values, fertilizer: form.fertilizer, irrigation: form.irrigation };
  const options = [['Neither', false, false], ['Fertiliser only', true, false], ['Irrigation only', false, true], ['Both', true, true]]
    .map(([name, fertilizer, irrigation]) => ({ name, chosen: fertilizer === form.fertilizer && irrigation === form.irrigation, y: estimate({ ...now, fertilizer, irrigation }) }));
  const top = Math.max(...options.map((o) => o.y), 0.1);

  return (
    <div className="tool">
      <form className="panel" onSubmit={(e) => e.preventDefault()}>
        <h2>Conditions</h2>
        <div className="sliders">
          {CLIMATE.map((f) => <Reading key={f.id} field={f} slider value={form[f.id]} error={errors[f.id]} onChange={(id, v) => setForm({ ...form, [id]: v })} />)}
        </div>
        <div className="checks">
          {[['fertilizer', 'Fertiliser used'], ['irrigation', 'Irrigated']].map(([id, label]) => (
            <label key={id}><input type="checkbox" checked={form[id]} onChange={(e) => setForm({ ...form, [id]: e.target.checked })} />{label}</label>
          ))}
        </div>
      </form>
      <section className="panel result" aria-live="polite" aria-label="Result">
        {!ok ? <Notice>Correct the marked values to see an estimate.</Notice> : (
          <>
            <p className="result-label">Estimated cereal yield</p>
            <h2 className="result-name">{estimate(now).toFixed(1)} <small>tonnes per hectare</small></h2>
            <p className="result-sub">Give or take {model.metrics.typicalError} tonnes.</p>
            <h3>What each input adds</h3>
            <ul className="votes">
              {options.map((o) => <li key={o.name} className={o.chosen ? 'chosen' : ''}><span>{o.name}</span><span className="vote-track"><span style={{ width: `${(o.y / top) * 100}%` }} /></span><span>{o.y.toFixed(1)}</span></li>)}
            </ul>
            <Notice>This planner learned from computer-generated practice data. Use it to compare options, not to forecast a harvest.</Notice>
          </>
        )}
      </section>
    </div>
  );
}

export default function YieldPrediction() {
  const { data, error, retry } = useModel('yield');
  const [tab, setTab] = useState('records');
  return (
    <div className="wrap page">
      <PageHead title="See what your field could yield">Look up past harvests in your district, or compare the effect of rain, fertiliser and irrigation.</PageHead>
      <div className="tabs" role="group" aria-label="Method">
        <button type="button" aria-pressed={tab === 'records'} onClick={() => setTab('records')}>District records</button>
        <button type="button" aria-pressed={tab === 'whatif'} onClick={() => setTab('whatif')}>What-if planner</button>
      </div>
      {tab === 'whatif' ? <WhatIf /> : data ? <Lookup data={data} /> : <LoadState error={error} retry={retry} what="the yield records" />}
    </div>
  );
}
