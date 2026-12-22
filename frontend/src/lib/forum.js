// The forum has no server. Everything a visitor adds is kept in this browser.
const KEY = 'agroaid.forum';
const OLD_KEY = 'agro_forum_posts';

export const CATEGORIES = ['Crop care', 'Pests', 'Soil', 'Irrigation', 'Prices'];

export const EXAMPLES = [
  {
    id: 1, category: 'Crop care', title: 'Why are the lower leaves on my wheat turning yellow?',
    body: 'The crop is 45 days old and the lower leaves show yellow streaks. Is it short of nitrogen, or is this yellow rust?',
    answers: [{ id: 101, body: 'Rub a leaf. If yellow powder comes off on your finger it is yellow rust: spray propiconazole 25% EC at 1 ml per litre. If there is no powder and the leaf yellows evenly from the tip, it is short of nitrogen: top-dress with urea.' }],
  },
  {
    id: 2, category: 'Pests', title: 'How do I control fall armyworm in sweet corn without strong chemicals?',
    body: 'I can see damage in the whorl and droppings on the plants. I would like to use biological control first.',
    answers: [{ id: 201, body: 'Spray Bt (Bacillus thuringiensis kurstaki) at 2 g per litre straight into the whorl in the evening, while the larvae are small. Hang 5 pheromone traps per acre to catch the moths.' }],
  },
  {
    id: 3, category: 'Irrigation', title: 'Does drip irrigation work for cotton in black soil?',
    body: 'My soil has a lot of clay. What dripper spacing and flow should I use?',
    answers: [{ id: 301, body: 'Yes. Use 16 mm inline laterals 1.2 to 1.5 m apart, with 2 to 2.4 litre-per-hour drippers every 40 cm. Clay spreads water sideways, so give shorter runs and let the soil breathe between them.' }],
  },
];

const empty = { posts: [], answers: {}, votes: {} };

// Bring over anything written in the first version of the forum
function fromOldVersion() {
  const names = { 'Crop Care': 'Crop care', 'Pest Management': 'Pests', 'Soil Health': 'Soil', 'Market Prices': 'Prices' };
  const old = JSON.parse(localStorage.getItem(OLD_KEY) ?? 'null');
  if (!Array.isArray(old)) return empty;
  const written = (a) => a.id > 1e12; // user entries used Date.now() as id
  const answers = {};
  for (const p of old) {
    const mine = (p.answers ?? []).filter(written).map((a) => ({ id: a.id, body: a.content }));
    if (mine.length) answers[p.id] = mine;
  }
  return {
    posts: old.filter(written).map((p) => ({ id: p.id, title: p.title, body: p.content, category: names[p.category] ?? p.category, answers: [] })),
    answers, votes: {},
  };
}

export function loadForum() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return saved ? { ...empty, ...saved } : fromOldVersion();
  } catch {
    return empty;
  }
}

export function saveForum(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false; // storage full or blocked
  }
}
