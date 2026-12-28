// data.js — embedded dataset for MandiMitra.
//
// Prices are ILLUSTRATIVE, modelled on recent MSP / typical UP mandi
// levels (₹/quintal), not a live APMC feed. Each crop–mandi pair gets a
// deterministic 30-day series: a seeded PRNG (mulberry32) drives a gentle
// random walk around the crop's base price with a per-mandi level shift,
// so the data is identical on every load and in every browser — no API,
// no key, no network. Swap `PRICES` for a real feed later; the shape
// ({ cropId: { mandiId: [30 numbers, oldest → newest] } }) stays the same.

export const MANDIS = [
  { id: "gorakhpur", nameEn: "Gorakhpur", nameHi: "गोरखपुर", distanceKm: 0, level: 0.0 },
  { id: "varanasi", nameEn: "Varanasi", nameHi: "वाराणसी", distanceKm: 200, level: 0.012 },
  { id: "lucknow", nameEn: "Lucknow", nameHi: "लखनऊ", distanceKm: 270, level: 0.02 },
  { id: "kanpur", nameEn: "Kanpur", nameHi: "कानपुर", distanceKm: 340, level: 0.028 },
];
// distanceKm: approximate road distance from Gorakhpur (farmer's base).

export const CROPS = [
  {
    id: "wheat",
    nameEn: "Wheat", nameHi: "गेहूँ", season: "Rabi · रबी",
    basePrice: 2425, // ₹/quintal, around MSP level
    volatility: 0.006,
    sowingMonths: [11, 12], harvestMonths: [4, 5],
    waterNeed: "Medium · मध्यम (4–5 सिंचाई)",
    typicalYield: 18, // quintals / acre
    defaultCosts: { seed: 1800, fertilizer: 4500, labour: 6000, irrigation: 3000, other: 2500 },
  },
  {
    id: "paddy",
    nameEn: "Paddy", nameHi: "धान", season: "Kharif · खरीफ",
    basePrice: 2369,
    volatility: 0.007,
    sowingMonths: [6, 7], harvestMonths: [10, 11],
    waterNeed: "High · अधिक (खड़ा पानी)",
    typicalYield: 22,
    defaultCosts: { seed: 1500, fertilizer: 5000, labour: 9000, irrigation: 5000, other: 3000 },
  },
  {
    id: "maize",
    nameEn: "Maize", nameHi: "मक्का", season: "Kharif / Rabi · खरीफ / रबी",
    basePrice: 2400,
    volatility: 0.009,
    sowingMonths: [6, 7, 10, 11], harvestMonths: [9, 10, 3, 4],
    waterNeed: "Medium · मध्यम",
    typicalYield: 20,
    defaultCosts: { seed: 2200, fertilizer: 4800, labour: 6500, irrigation: 3500, other: 2500 },
  },
  {
    id: "potato",
    nameEn: "Potato", nameHi: "आलू", season: "Rabi · रबी",
    basePrice: 1050,
    volatility: 0.02, // potato is famously volatile
    sowingMonths: [10, 11], harvestMonths: [1, 2],
    waterNeed: "Medium · मध्यम",
    typicalYield: 90,
    defaultCosts: { seed: 18000, fertilizer: 9000, labour: 12000, irrigation: 6000, other: 8000 },
  },
  {
    id: "onion",
    nameEn: "Onion", nameHi: "प्याज", season: "Rabi · रबी",
    basePrice: 1650,
    volatility: 0.018,
    sowingMonths: [10, 11, 12, 1], harvestMonths: [4, 5],
    waterNeed: "Medium · मध्यम (हल्की, बार-बार)",
    typicalYield: 80,
    defaultCosts: { seed: 6000, fertilizer: 8000, labour: 14000, irrigation: 7000, other: 6000 },
  },
  {
    id: "mustard",
    nameEn: "Mustard", nameHi: "सरसों", season: "Rabi · रबी",
    basePrice: 5950,
    volatility: 0.008,
    sowingMonths: [10, 11], harvestMonths: [2, 3],
    waterNeed: "Low · कम (1–2 सिंचाई)",
    typicalYield: 7,
    defaultCosts: { seed: 900, fertilizer: 3500, labour: 4500, irrigation: 1800, other: 2000 },
  },
];

export const MONTH_NAMES = [
  "Jan · जन", "Feb · फर", "Mar · मार्च", "Apr · अप्रैल",
  "May · मई", "Jun · जून", "Jul · जुल", "Aug · अग",
  "Sep · सित", "Oct · अक्टू", "Nov · नव", "Dec · दिस",
];

// --- deterministic series generation -------------------------------------

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSeries(crop, mandi, days = 30) {
  const rand = mulberry32(hashSeed(`${crop.id}:${mandi.id}`));
  const centre = crop.basePrice * (1 + mandi.level);
  // Start a little off-centre, then random-walk with mean reversion so the
  // series looks like mandi arrivals pressure rather than pure noise.
  let price = centre * (1 + (rand() - 0.5) * crop.volatility * 6);
  const series = [];
  for (let i = 0; i < days; i++) {
    const shock = (rand() - 0.48) * 2 * crop.volatility; // slight upward drift
    const reversion = ((centre - price) / centre) * 0.08;
    price = price * (1 + shock + reversion);
    series.push(Math.round(price / 5) * 5); // mandi quotes move in ₹5 steps
  }
  return series;
}

/** PRICES[cropId][mandiId] = 30 daily prices (₹/quintal), oldest → newest. */
export const PRICES = Object.fromEntries(
  CROPS.map((crop) => [
    crop.id,
    Object.fromEntries(MANDIS.map((mandi) => [mandi.id, buildSeries(crop, mandi)])),
  ])
);

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? CROPS[0];
}

export function mandiById(id) {
  return MANDIS.find((m) => m.id === id) ?? MANDIS[0];
}

export function latestPrice(cropId, mandiId) {
  const s = PRICES[cropId]?.[mandiId] ?? [];
  return s[s.length - 1] ?? null;
}
