import { useMemo, useState } from 'react';
import { predict, readForm, useModel } from '../lib/models';
import { SOIL_EXAMPLES, SOIL_FIELDS, rate, soilAdvice } from '../lib/soil';
import { Examples, LoadState, Notice, PageHead, Reading, Strip, percent } from '../components/ui';

const GROUPS = [...new Set(SOIL_FIELDS.map((f) => f.group))];

function Result({ model, values }) {
  const [grade] = predict(model, values);
  const advice = soilAdvice(values);
  const short = SOIL_FIELDS.filter((f) => rate(f, values[f.id]).bad).length;
  // The training soils sit inside these limits; beyond them the forest is guessing
  const strange = model.features.filter((f) => values[f] < model.ranges[f][0] || values[f] > model.ranges[f][2]);

  return (
    <>
      <p className="result-label">Model’s grade</p>
      <h2 className="result-name">{grade.label}</h2>
      <p className="result-sub">{percent(grade.p)} of the vote. {short === 0 ? 'All 12 readings are fine.' : `${short} of 12 readings need attention.`}</p>
      {strange.length > 0 && <Notice>{strange.map((f) => SOIL_FIELDS.find((s) => s.id === f).label).join(', ')}: outside the soils the model learned from, so give the grade less weight.</Notice>}

      <h3>What to do</h3>
      {advice.length ? <ul className="notes">{advice.map((a) => <li key={a}>{a}</li>)}</ul> : <p>Nothing is short. Keep to your crop’s usual fertiliser dose and test again in two to three years.</p>}

      <h3>Each reading</h3>
      <ul className="strips">
        {SOIL_FIELDS.map((f) => {
          const r = rate(f, values[f.id]);
          const goodTo = f.low === undefined || f.bothBad ? f.high : f.scale;
          return (
            <li key={f.id}>
              <span>{f.label}</span>
              <Strip min={0} max={f.scale} from={f.low ?? 0} to={goodTo} value={values[f.id]} bad={r.bad} />
              <span className={r.bad ? 'state bad' : 'state'}>{r.name}</span>
            </li>
          );
        })}
      </ul>
      <p className="hint">Limits follow the ones used on Indian soil health cards.</p>
    </>
  );
}

export default function SoilFertility() {
  const { data: model, error, retry } = useModel('soil');
  const [picked, setPicked] = useState(SOIL_EXAMPLES[1].values);
  const [form, setForm] = useState(picked);
  const { values, errors, ok } = useMemo(() => readForm(SOIL_FIELDS, form), [form]);

  return (
    <div className="wrap page">
      <PageHead title="Read your soil test">Copy the 12 values from your soil health card or lab report to see what is short and what to add.</PageHead>
      <Examples items={SOIL_EXAMPLES} current={form === picked ? picked : null} onPick={(v) => { setPicked(v); setForm(v); }} />
      <div className="tool">
        <form className="panel" onSubmit={(e) => e.preventDefault()}>
          <h2>Lab values</h2>
          {GROUPS.map((g) => (
            <fieldset key={g}>
              <legend>{g}</legend>
              <div className="boxes">
                {SOIL_FIELDS.filter((f) => f.group === g).map((f) => <Reading key={f.id} field={f} value={form[f.id]} error={errors[f.id]} onChange={(id, v) => setForm({ ...form, [id]: v })} />)}
              </div>
            </fieldset>
          ))}
        </form>
        <section className="panel result" aria-live="polite" aria-label="Result">
          {!model ? <LoadState error={error} retry={retry} what="the soil model" />
            : ok ? <Result model={model} values={values} />
              : <Notice>Correct the marked values to see the result.</Notice>}
        </section>
      </div>
    </div>
  );
}
