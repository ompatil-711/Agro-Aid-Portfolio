// Limits used on Indian soil health cards: below `low` is short, above `high` is plenty.
// `scale` is only the end of the bar that shows the reading.
export const SOIL_FIELDS = [
  { id: 'n', label: 'Nitrogen (N)', unit: 'kg/ha', low: 280, high: 560, scale: 700, group: 'Main nutrients' },
  { id: 'p', label: 'Phosphorus (P)', unit: 'kg/ha', low: 10, high: 25, scale: 50, group: 'Main nutrients' },
  { id: 'k', label: 'Potassium (K)', unit: 'kg/ha', low: 110, high: 280, scale: 600, group: 'Main nutrients' },
  { id: 'ph', label: 'pH', unit: '', low: 6.5, high: 8.5, scale: 14, step: 0.1, group: 'Soil condition', names: ['Acidic', 'Normal', 'Alkaline'], bothBad: true },
  { id: 'ec', label: 'Salinity (EC)', unit: 'dS/m', high: 1, scale: 3, step: 0.01, group: 'Soil condition', names: ['', 'Normal', 'Salty'], bothBad: true },
  { id: 'oc', label: 'Organic carbon', unit: '%', low: 0.5, high: 0.75, scale: 1.5, step: 0.01, group: 'Soil condition' },
  { id: 's', label: 'Sulphur (S)', unit: 'mg/kg', low: 10, scale: 30, step: 0.1, group: 'Micronutrients and sulphur' },
  { id: 'zn', label: 'Zinc (Zn)', unit: 'mg/kg', low: 0.6, scale: 2, step: 0.01, group: 'Micronutrients and sulphur' },
  { id: 'fe', label: 'Iron (Fe)', unit: 'mg/kg', low: 4.5, scale: 12, step: 0.01, group: 'Micronutrients and sulphur' },
  { id: 'cu', label: 'Copper (Cu)', unit: 'mg/kg', low: 0.2, scale: 2, step: 0.01, group: 'Micronutrients and sulphur' },
  { id: 'mn', label: 'Manganese (Mn)', unit: 'mg/kg', low: 2, scale: 12, step: 0.01, group: 'Micronutrients and sulphur' },
  { id: 'b', label: 'Boron (B)', unit: 'mg/kg', low: 0.5, scale: 2, step: 0.01, group: 'Micronutrients and sulphur' },
].map((f) => ({ min: 0, max: { ph: 14, n: 1000, p: 200, k: 1500, ec: 20, oc: 10 }[f.id] ?? 100, step: 1, ...f }));

export function rate(field, value) {
  const names = field.names ?? ['Low', field.high ? 'Medium' : 'Enough', 'High'];
  if (field.low !== undefined && value < field.low) return { level: 'low', name: names[0], bad: true };
  if (field.high !== undefined && value > field.high) return { level: 'high', name: names[2], bad: Boolean(field.bothBad) };
  return { level: 'ok', name: names[1], bad: false };
}

const ADVICE = {
  n: 'Nitrogen is low. Give your crop about 25% more than its usual nitrogen dose, split into two or three applications.',
  p: 'Phosphorus is low. Give about 25% more than the usual phosphorus dose, placed near the seed at sowing (SSP or DAP).',
  k: 'Potassium is low. Give about 25% more than the usual potash dose at sowing (MOP).',
  oc: 'Organic carbon is low. Work in 5 to 10 tonnes of well-rotted farmyard manure per hectare, or grow a green manure crop such as dhaincha.',
  s: 'Sulphur is low. Use SSP as the phosphorus source, or gypsum, since both supply sulphur.',
  zn: 'Zinc is low. Apply 25 kg of zinc sulphate per hectare at sowing. One dose usually lasts two to three crops.',
  fe: 'Iron is low. Spray 0.5 to 1% ferrous sulphate on the leaves, two or three times, a week or more apart.',
  cu: 'Copper is low. Ask your soil lab for a copper sulphate dose: too much is harmful.',
  mn: 'Manganese is low. Spray 0.5% manganese sulphate on the leaves two or three times.',
  b: 'Boron is low. Apply about 10 kg of borax per hectare, and no more: the gap between enough and too much is small.',
};

export function soilAdvice(values) {
  const advice = [];
  for (const field of SOIL_FIELDS) {
    const r = rate(field, values[field.id]);
    if (field.id === 'ph' && r.level === 'low') advice.push('The soil is acidic. Ask your soil lab for its lime requirement and apply lime a few weeks before sowing.');
    else if (field.id === 'ph' && r.level === 'high') advice.push('The soil is alkaline. Ask your soil lab for its gypsum requirement, and add organic matter.');
    else if (field.id === 'ec' && r.level === 'high') advice.push('Salts are high. Improve drainage, flush with good-quality water, and pick a salt-tolerant crop such as barley or cotton.');
    else if (r.level === 'low') advice.push(ADVICE[field.id]);
    else if (['n', 'p', 'k'].includes(field.id) && r.level === 'high') advice.push(`${field.label.split(' (')[0]} is already high. You can cut the usual dose by about 25%.`);
  }
  return advice;
}

export const SOIL_EXAMPLES = [
  { name: 'Balanced loam', values: { n: 340, p: 18, k: 240, ph: 7.2, ec: 0.45, oc: 0.72, s: 14, zn: 1.1, fe: 6.8, cu: 0.8, mn: 6.2, b: 0.65 } },
  { name: 'Salty alkaline soil', values: { n: 160, p: 7.5, k: 420, ph: 8.9, ec: 1.8, oc: 0.32, s: 8, zn: 0.4, fe: 2.6, cu: 0.6, mn: 3.1, b: 0.9 } },
  { name: 'Acidic hill soil', values: { n: 290, p: 8, k: 95, ph: 5.3, ec: 0.2, oc: 1.2, s: 9, zn: 0.8, fe: 24, cu: 0.9, mn: 14, b: 0.3 } },
];
