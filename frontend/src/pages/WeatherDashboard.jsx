import { useEffect, useState } from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSun, LocateFixed, Search, Snowflake, Sun } from 'lucide-react';
import { LoadState, PageHead } from '../components/ui';
import { clock, dayName, fieldNotes, getForecast, searchPlaces, sprayWindow } from '../lib/weather';

const ICONS = { sun: Sun, partly: CloudSun, cloud: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, snow: Snowflake, storm: CloudLightning };
const TOWNS = [
  { name: 'Ludhiana', region: 'Punjab, India', lat: 30.91, lon: 75.85 },
  { name: 'Nashik', region: 'Maharashtra, India', lat: 19.997, lon: 73.79 },
  { name: 'Guntur', region: 'Andhra Pradesh, India', lat: 16.3, lon: 80.46 },
  { name: 'Karnal', region: 'Haryana, India', lat: 29.69, lon: 76.98 },
  { name: 'Nagpur', region: 'Maharashtra, India', lat: 21.15, lon: 79.08 },
];
const KEY = 'agroaid.place';

function savedPlace() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? TOWNS[0]; } catch { return TOWNS[0]; }
}

function Finder({ onPick }) {
  const [text, setText] = useState('');
  const [found, setFound] = useState(null);
  const [message, setMessage] = useState('');

  const search = async (e) => {
    e.preventDefault();
    if (text.trim().length < 2) { setMessage('Type at least two letters.'); return; }
    setMessage('Searching…');
    setFound(null);
    try {
      const places = await searchPlaces(text.trim());
      setFound(places);
      setMessage(places.length ? '' : `No place called “${text.trim()}”. Check the spelling or try the nearest town.`);
    } catch {
      setMessage('Search is not working right now. Try again in a minute.');
    }
  };

  const pick = (place) => { setFound(null); setText(''); setMessage(''); onPick(place); };

  const locate = () => {
    if (!navigator.geolocation) { setMessage('This browser cannot share your location. Search for a town instead.'); return; }
    setMessage('Finding you…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => pick({ name: 'Your location', region: '', lat: Number(coords.latitude.toFixed(2)), lon: Number(coords.longitude.toFixed(2)) }),
      () => setMessage('Could not get your location. Search for a town instead.'),
      { timeout: 10000 },
    );
  };

  return (
    <div className="finder">
      <form onSubmit={search} role="search">
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} aria-label="Town or village" placeholder="Town or village" />
        <button type="submit" className="btn btn-main"><Search size={18} aria-hidden="true" />Search</button>
        <button type="button" className="btn btn-line" onClick={locate}><LocateFixed size={18} aria-hidden="true" />Use my location</button>
      </form>
      <p className="finder-note" role="status">{message}</p>
      {found?.length > 0 && (
        <ul className="found">
          {found.map((p) => <li key={`${p.lat},${p.lon}`}><button type="button" onClick={() => pick(p)}><b>{p.name}</b> {p.region}</button></li>)}
        </ul>
      )}
      <div className="examples" role="group" aria-label="Towns">
        {TOWNS.map((t) => <button key={t.name} type="button" className="chip" onClick={() => pick(t)}>{t.name}</button>)}
      </div>
    </div>
  );
}

function Forecast({ place, data, unit, setUnit }) {
  const deg = (c) => `${Math.round(unit === 'F' ? c * 1.8 + 32 : c)}°`;
  const spray = sprayWindow(data.hours);
  const Now = ICONS[data.now.icon];
  const lows = Math.min(...data.days.map((d) => d.min));
  const span = Math.max(...data.days.map((d) => d.max)) - lows || 1;
  const blocks = data.hours.reduce((days, h) => {
    const date = h.time.slice(0, 10);
    (days[date] ??= []).push(h);
    return days;
  }, {});

  return (
    <>
      <div className="weather-top">
        <section className="panel now" aria-label="Now">
          <div>
            <h2>{place.name}</h2>
            <p>{place.region}</p>
          </div>
          <div className="tabs" role="group" aria-label="Temperature unit">
            {['C', 'F'].map((u) => <button key={u} type="button" aria-pressed={unit === u} aria-label={u === 'C' ? 'Celsius' : 'Fahrenheit'} onClick={() => setUnit(u)}>°{u}</button>)}
          </div>
          <p className="now-temp"><Now size={52} strokeWidth={1.5} aria-hidden="true" />{deg(data.now.temp)}</p>
          <dl>
            <div><dt>{data.now.words}</dt><dd>feels {deg(data.now.feels)}</dd></div>
            <div><dt>Humidity</dt><dd>{data.now.humidity}%</dd></div>
            <div><dt>Wind</dt><dd>{Math.round(data.now.wind)} km/h</dd></div>
            <div><dt>Gusts</dt><dd>{Math.round(data.now.gusts)} km/h</dd></div>
          </dl>
        </section>

        <section className="panel spray" aria-label="Spraying">
          <p className="result-label">Best time to spray</p>
          <h2 className="result-name">{spray ? `${dayName(spray.start.slice(0, 10))}, ${clock(spray.start)}` : 'Not in the next two days'}</h2>
          <p className="result-sub">{spray ? `${spray.length} good hour${spray.length === 1 ? '' : 's'} in a row: calm, dry and not too hot.` : 'Every daylight hour is too windy, damp, hot, cold or dry.'}</p>
          {Object.entries(blocks).map(([date, hours]) => (
            <div key={date} className="hours">
              <span>{dayName(date).slice(0, 3)}</span>
              <ol>
                {hours.map((h) => (
                  <li key={h.time} className={h.block ? (h.block === 'dark' ? 'dark' : 'no') : 'yes'} title={`${clock(h.time)}: ${h.block ?? 'good'}`}>
                    <span className="sr">{clock(h.time)}: {h.block ?? 'good'}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <p className="key"><span className="yes" />Good<span className="no" />Avoid<span className="dark" />Night</p>
        </section>
      </div>

      <section className="week">
        <h2>Next seven days</h2>
        <ul>
          {data.days.map((d, i) => {
            const Icon = ICONS[d.icon];
            return (
              <li key={d.date}>
                <span>{i === 0 ? 'Today' : dayName(d.date)}</span>
                <span className="week-sky"><Icon size={22} aria-hidden="true" />{d.words}</span>
                <span className="week-rain">{d.rain >= 0.5 ? `${d.rain.toFixed(0)} mm` : 'Dry'}<small>{d.chance}% chance</small></span>
                <span className="week-temp">
                  <span>{deg(d.min)}</span>
                  <span className="range-track"><span className="range-line" style={{ left: `${((d.min - lows) / span) * 100}%`, width: `${((d.max - d.min) / span) * 100}%` }} /></span>
                  <span>{deg(d.max)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="field-notes">
        <h2>What it means for your field</h2>
        <ul>{fieldNotes(data.days).map((n) => <li key={n.title}><h3>{n.title}</h3><p>{n.text}</p></li>)}</ul>
      </section>
    </>
  );
}

export default function WeatherDashboard() {
  const [place, setPlace] = useState(savedPlace);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ data: null, error: null });
  const [unit, setUnit] = useState('C');

  useEffect(() => {
    const stop = new AbortController();
    getForecast(place, stop.signal).then(
      (data) => setState({ data, error: null, place }),
      (error) => { if (!stop.signal.aborted) setState({ data: null, error }); },
    );
    return () => stop.abort();
  }, [place, attempt]);

  const pick = (next) => {
    setState({ data: null, error: null });
    setPlace(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: place lasts for this visit */ }
  };
  const retry = () => { setState({ data: null, error: null }); setAttempt(attempt + 1); };

  return (
    <div className="wrap page">
      <PageHead title="Plan field work around the weather">Find a safe time to spray, irrigate or harvest in your town.</PageHead>
      <Finder onPick={pick} />
      {state.data ? <Forecast place={place} data={state.data} unit={unit} setUnit={setUnit} /> : <LoadState error={state.error} retry={retry} what={`the forecast for ${place.name}`} />}
    </div>
  );
}
