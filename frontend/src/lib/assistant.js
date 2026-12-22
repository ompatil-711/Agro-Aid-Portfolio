// Asks the Gemini backend (app.py). When it is not running, answers from this short guide.
const GUIDE = [
  { words: ['yellow', 'yellowing', 'chlorosis', 'pale'], text: 'Yellow leaves have a few common causes:\n• Older, lower leaves yellow first: usually short of nitrogen. Top-dress with urea.\n• New leaves yellow between green veins: usually short of iron or zinc.\n• Yellow powder that rubs off on your finger (wheat): yellow rust. Spray propiconazole 25% EC at 1 ml per litre.\n• Whole plant pale in a wet field: poor drainage.', link: ['/soil', 'Check your soil test'] },
  { words: ['armyworm', 'whorl'], text: 'For fall armyworm in maize:\n• Look inside the whorl twice a week for fresh droppings and ragged holes.\n• While larvae are small, spray neem (1500 ppm, 5 ml per litre) or Bt into the whorl in the evening.\n• Hang 5 pheromone traps per acre to catch moths.\n• If more than 1 plant in 10 is damaged, ask your KVK which insecticide is approved locally.' },
  { words: ['pest', 'pests', 'insect', 'insects', 'aphid', 'aphids', 'whitefly', 'bollworm', 'borer', 'thrips'], text: 'Work through pests in this order:\n• Scout twice a week and look under the leaves.\n• Use traps: yellow sticky traps for aphids and whitefly, pheromone traps for borers and bollworm.\n• Start with neem oil when numbers are low.\n• Use a chemical only once damage passes the local threshold, and rotate products.', link: ['/weather', 'Find a good spray time'] },
  { words: ['fungus', 'fungal', 'blight', 'rust', 'mildew', 'rot', 'disease', 'wilt'], text: 'To limit fungal disease:\n• Treat seed with Trichoderma or carbendazim before sowing.\n• Water early in the day so leaves dry.\n• Give plants space and remove infected ones.\n• Spray a fungicide at the first spots, not after it spreads.', link: ['/weather', 'Find a good spray time'] },
  { words: ['fertilizer', 'fertiliser', 'fertilizers', 'urea', 'dap', 'npk', 'potash', 'dose', 'basal', 'manure'], text: 'A general fertiliser plan:\n• At sowing: all the phosphorus and potash, and a third to half of the nitrogen.\n• Later: split the remaining nitrogen over one or two top-dressings.\n• Irrigated rice and wheat are often given about 120:60:40 kg/ha of N, P₂O₅ and K₂O.\n• A soil test lets you cut what you do not need.', link: ['/soil', 'Read your soil test'] },
  { words: ['ph', 'acidic', 'alkaline', 'lime', 'gypsum', 'saline', 'salty', 'salinity'], text: 'Most crops do best between pH 6.5 and 7.5.\n• Acidic soil: apply lime at the rate your lab gives.\n• Alkaline or sodic soil: apply gypsum and add organic matter.\n• Salty soil: improve drainage and flush with good water.', link: ['/soil', 'Check your soil test'] },
  { words: ['irrigate', 'irrigation', 'water', 'watering', 'drip', 'moisture'], text: 'Water at the stages that matter most:\n• Wheat: crown root stage, about 21 days after sowing, then flowering.\n• Rice: tillering and flowering.\n• Maize: tasselling and silking.\n• Cotton: flowering and boll filling.\nPush a finger 5 cm into the soil: if it is dry there, it is time.', link: ['/weather', 'See rain and water use this week'] },
  { words: ['weather', 'rain', 'forecast', 'spray', 'spraying', 'wind'], text: 'Spray when wind is under 15 km/h, no rain is due for 4 hours, and it is not the hottest part of the day. The weather page finds those hours for your town.', link: ['/weather', 'Open the weather page'] },
  { words: ['yield', 'production', 'tonnes', 'harvest'], text: 'The yield page shows what fields in your district have produced before, by crop and season, so you can compare your own harvest.', link: ['/yield', 'Look up a yield'] },
  { words: ['recommend', 'sow', 'plant', 'grow', 'loamy', 'sandy', 'clay', 'best', 'which'], text: 'Match the crop to your soil and water:\n• Clay or alluvial soil with plenty of water: rice, jute, sugarcane.\n• Black soil with medium rain: cotton, soybean, chickpea.\n• Loam: most crops, including wheat, maize and vegetables.\n• Sandy soil with little water: bajra, moth bean, groundnut.\nFor an answer from your own readings, use the crop tool.', link: ['/crop', 'Find a crop'] },
  { words: ['scheme', 'subsidy', 'loan', 'insurance', 'kisan', 'pmfby'], text: 'Main central schemes:\n• PM-KISAN: ₹6,000 a year in three instalments.\n• PMFBY: crop insurance.\n• Kisan Credit Card: short-term crop loans.\nFor eligibility and forms, call the Kisan Call Centre on 1800-180-1551.' },
  { words: ['seed', 'seeds', 'germination', 'sowing'], text: 'Before sowing:\n• Buy certified seed and check the date on the tag.\n• Test it: wrap 100 seeds in a damp cloth. If fewer than 80 sprout, sow more or change the lot.\n• Treat seed with Trichoderma (4 g/kg), and pulses with Rhizobium too.' },
  { words: ['hello', 'hi', 'namaste', 'hey', 'help'], text: 'Namaste! Ask about yellow leaves, pests, fertiliser, irrigation, seed or government schemes.' },
];

const UNKNOWN = 'I do not have an answer for that in the offline guide. Try naming the crop problem, such as "yellow leaves" or "armyworm". For advice from a person, call the Kisan Call Centre on 1800-180-1551 (free).';

export function answerOffline(question) {
  const asked = new Set(question.toLowerCase().match(/[a-z]+/g) ?? []);
  let best = null;
  let bestScore = 0;
  for (const entry of GUIDE) {
    const score = entry.words.filter((w) => asked.has(w)).length;
    if (score > bestScore) { best = entry; bestScore = score; } // ties go to the earlier, more specific entry
  }
  return { text: best?.text ?? UNKNOWN, link: best?.link, source: 'Offline guide' };
}

export async function ask(question, history) {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: question, history }),
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) {
      const { reply } = await res.json();
      if (reply) return { text: reply, source: 'Gemini' };
    }
  } catch {
    // Backend not running, or no JSON came back: use the guide
  }
  return answerOffline(question);
}
