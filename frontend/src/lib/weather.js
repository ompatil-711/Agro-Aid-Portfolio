// Weather and place search from Open-Meteo, which needs no API key.
const getJson = async (url, signal) => {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Weather service replied ${res.status}`);
  return res.json();
};

export async function searchPlaces(name, signal) {
  const q = new URLSearchParams({ name, count: '6', language: 'en' });
  const data = await getJson(`https://geocoding-api.open-meteo.com/v1/search?${q}`, signal);
  return (data.results ?? []).map((r) => ({
    name: r.name,
    region: [r.admin1, r.country].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
  }));
}

// WMO weather codes → [words, icon]
const CODES = [
  [[0], 'Clear sky', 'sun'], [[1, 2], 'Partly cloudy', 'partly'], [[3], 'Overcast', 'cloud'], [[45, 48], 'Fog', 'fog'],
  [[51, 53, 55, 56, 57], 'Drizzle', 'drizzle'], [[61, 63, 80, 81], 'Rain', 'rain'], [[65, 82], 'Heavy rain', 'rain'],
  [[66, 67], 'Freezing rain', 'rain'], [[71, 73, 75, 77, 85, 86], 'Snow', 'snow'], [[95, 96, 99], 'Thunderstorm', 'storm'],
];
export const describe = (code) => {
  const [, words, icon] = CODES.find(([codes]) => codes.includes(code)) ?? [null, 'Unknown', 'cloud'];
  return { words, icon };
};

export async function getForecast({ lat, lon }, signal) {
  const q = new URLSearchParams({
    latitude: lat, longitude: lon, timezone: 'auto', forecast_days: '7',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m',
    hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max,et0_fao_evapotranspiration',
  });
  const d = await getJson(`https://api.open-meteo.com/v1/forecast?${q}`, signal);
  const start = d.hourly.time.findIndex((t) => t >= d.current.time.slice(0, 13));
  const hours = d.hourly.time.map((time, i) => ({
    time,
    temp: d.hourly.temperature_2m[i],
    humidity: d.hourly.relative_humidity_2m[i],
    rain: d.hourly.precipitation_probability[i] ?? 0,
    wind: d.hourly.wind_speed_10m[i],
    day: d.hourly.is_day[i] === 1,
  }));
  return {
    now: {
      temp: d.current.temperature_2m, feels: d.current.apparent_temperature, humidity: d.current.relative_humidity_2m,
      wind: d.current.wind_speed_10m, gusts: d.current.wind_gusts_10m, ...describe(d.current.weather_code),
    },
    days: d.daily.time.map((date, i) => ({
      date, ...describe(d.daily.weather_code[i]),
      max: d.daily.temperature_2m_max[i], min: d.daily.temperature_2m_min[i],
      rain: d.daily.precipitation_sum[i] ?? 0, chance: d.daily.precipitation_probability_max[i] ?? 0,
      uv: d.daily.uv_index_max[i], et0: d.daily.et0_fao_evapotranspiration[i] ?? 0,
    })),
    hours: hours.slice(start, start + 48).map((h, i) => ({ ...h, block: sprayBlock(h, hours.slice(start + i, start + i + 5)) })),
  };
}

/** Why an hour is wrong for spraying, or null when it is fine. */
export function sprayBlock(hour, next) {
  if (!hour.day) return 'dark';
  if (hour.wind > 15) return 'too windy';
  if (next.some((h) => h.rain >= 40)) return 'rain likely';
  if (hour.temp > 32) return 'too hot';
  if (hour.temp < 8) return 'too cold';
  if (hour.humidity < 35) return 'too dry';
  if (hour.humidity > 95) return 'fog or dew on leaves';
  return null;
}

/** Longest unbroken run of good hours. */
export function sprayWindow(hours) {
  let best = null;
  let from = -1;
  hours.forEach((h, i) => {
    if (h.block) { from = -1; return; }
    if (from < 0) from = i;
    if (!best || i - from + 1 > best.length) best = { from, length: i - from + 1 };
  });
  return best && { start: hours[best.from].time, length: best.length };
}

export function fieldNotes(days) {
  const next = days.slice(0, 3);
  const rain = next.reduce((s, d) => s + d.rain, 0);
  const use = next.reduce((s, d) => s + d.et0, 0);
  const notes = [];
  notes.push(rain >= use
    ? { title: 'Hold irrigation', text: `${rain.toFixed(0)} mm of rain is forecast over three days, more than the ${use.toFixed(0)} mm a full crop would use.` }
    : { title: 'Plan for irrigation', text: `Over three days a full crop would use about ${use.toFixed(0)} mm of water and ${rain.toFixed(0)} mm of rain is forecast.` });
  const wet = days.find((d) => d.chance >= 60 && d.rain >= 5);
  notes.push(wet
    ? { title: 'Protect cut crop', text: `Rain is likely on ${dayName(wet.date)} (${wet.rain.toFixed(0)} mm). Harvest and cover before then.` }
    : { title: 'Dry week for harvest', text: 'No day this week shows a strong chance of more than 5 mm of rain.' });
  const cold = days.find((d) => d.min <= 4);
  const hot = days.find((d) => d.max >= 40);
  if (cold) notes.push({ title: 'Frost risk', text: `${dayName(cold.date)} could drop to ${cold.min.toFixed(0)}°C. A light irrigation the evening before protects young plants.` });
  if (hot) notes.push({ title: 'Heat stress risk', text: `${dayName(hot.date)} could reach ${hot.max.toFixed(0)}°C. Irrigate in the evening and avoid transplanting.` });
  return notes;
}

export const dayName = (date) => new Date(`${date}T12:00`).toLocaleDateString('en-IN', { weekday: 'long' });
export const clock = (time) => new Date(time).toLocaleTimeString('en-IN', { hour: 'numeric', hour12: true });
