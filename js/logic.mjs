// logic.mjs — pure business logic for MandiMitra.
// No DOM, no globals, no dependencies: importable from the browser
// (via <script type="module">) and from Node tests alike.

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

/**
 * Crop profit calculation. All cost inputs are per acre (₹/acre),
 * yield is quintals per acre, price is ₹/quintal.
 *
 * @param {object} input
 * @param {number} input.acres
 * @param {number} input.yieldPerAcre   quintals / acre
 * @param {number} input.pricePerQuintal ₹ / quintal
 * @param {object} [input.costsPerAcre] { seed, fertilizer, labour, irrigation, other } ₹/acre
 * @returns {{acres:number,totalYield:number,costPerAcre:number,totalCost:number,
 *   revenue:number,profit:number,marginPct:number|null,roiPct:number|null,
 *   breakEvenPrice:number|null,costPerQuintal:number|null}}
 *   marginPct = profit / revenue × 100; roiPct = profit / totalCost × 100.
 *   breakEvenPrice is the ₹/quintal at which profit is exactly zero
 *   (null when there is no yield to sell).
 */
export function profitCalc(input = {}) {
  const acres = Math.max(0, num(input.acres));
  const yieldPerAcre = Math.max(0, num(input.yieldPerAcre));
  const price = Math.max(0, num(input.pricePerQuintal));
  const c = input.costsPerAcre ?? {};
  const costPerAcre =
    Math.max(0, num(c.seed)) +
    Math.max(0, num(c.fertilizer)) +
    Math.max(0, num(c.labour)) +
    Math.max(0, num(c.irrigation)) +
    Math.max(0, num(c.other));

  const totalYield = acres * yieldPerAcre;
  const totalCost = acres * costPerAcre;
  const revenue = totalYield * price;
  const profit = revenue - totalCost;

  return {
    acres,
    totalYield: round2(totalYield),
    costPerAcre: round2(costPerAcre),
    totalCost: round2(totalCost),
    revenue: round2(revenue),
    profit: round2(profit),
    marginPct: revenue > 0 ? round2((profit / revenue) * 100) : null,
    roiPct: totalCost > 0 ? round2((profit / totalCost) * 100) : null,
    breakEvenPrice: totalYield > 0 ? round2(totalCost / totalYield) : null,
    costPerQuintal: totalYield > 0 ? round2(totalCost / totalYield) : null,
  };
}

/**
 * Rank mandis by net realization for a given lot.
 * Transport is charged once for the trip: distanceKm × transportCostPerKm
 * (vehicle rate, ₹/km), so a higher headline price far away can lose to
 * a nearer mandi once transport is deducted.
 *
 * @param {object} input
 * @param {Array<{mandi:string,price:number,distanceKm:number}>} input.options
 *   price = ₹/quintal at that mandi, distanceKm from the farmer's base.
 * @param {number} input.quantityQuintals
 * @param {number} input.transportCostPerKm ₹/km for the vehicle/trip
 * @returns {{ranked:Array<object>, best:object|null}}
 *   ranked is sorted best-first; each entry adds gross, transportCost,
 *   net and netPerQuintal. best is ranked[0] (null if no options).
 */
export function bestMandi(input = {}) {
  const qty = Math.max(0, num(input.quantityQuintals));
  const rate = Math.max(0, num(input.transportCostPerKm));
  const options = Array.isArray(input.options) ? input.options : [];

  const ranked = options
    .map((o) => {
      const price = Math.max(0, num(o.price));
      const distanceKm = Math.max(0, num(o.distanceKm));
      const gross = qty * price;
      const transportCost = distanceKm * rate;
      const net = gross - transportCost;
      return {
        mandi: o.mandi,
        price,
        distanceKm,
        gross: round2(gross),
        transportCost: round2(transportCost),
        net: round2(net),
        netPerQuintal: qty > 0 ? round2(net / qty) : null,
      };
    })
    .sort((a, b) => b.net - a.net || a.distanceKm - b.distanceKm);

  return { ranked, best: ranked.length ? ranked[0] : null };
}

/**
 * Price trend over the last `days` steps of a series:
 * latest value vs the value `days` entries earlier
 * (falls back to the first entry for short series).
 *
 * @param {number[]} series oldest → newest
 * @param {number} [days=7]
 * @returns {{from:number|null,to:number|null,change:number|null,
 *   pct:number|null,direction:'up'|'down'|'flat'}}
 */
export function trend(series, days = 7) {
  const s = (Array.isArray(series) ? series : []).map((v) => num(v, NaN)).filter(Number.isFinite);
  if (s.length < 2) {
    return { from: s[0] ?? null, to: s[0] ?? null, change: null, pct: null, direction: "flat" };
  }
  const to = s[s.length - 1];
  const fromIdx = Math.max(0, s.length - 1 - Math.max(1, Math.floor(num(days, 7))));
  const from = s[fromIdx];
  const change = to - from;
  return {
    from,
    to,
    change: round2(change),
    pct: from !== 0 ? round2((change / from) * 100) : null,
    direction: change > 0 ? "up" : change < 0 ? "down" : "flat",
  };
}

/** Min / max / average / latest for a price series. */
export function seriesStats(series) {
  const s = (Array.isArray(series) ? series : []).map((v) => num(v, NaN)).filter(Number.isFinite);
  if (!s.length) return { min: null, max: null, avg: null, latest: null, count: 0 };
  const sum = s.reduce((a, b) => a + b, 0);
  return {
    min: Math.min(...s),
    max: Math.max(...s),
    avg: round2(sum / s.length),
    latest: s[s.length - 1],
    count: s.length,
  };
}

/**
 * Sowing-window status for a crop in a given month.
 * @param {number[]} sowingMonths 1–12
 * @param {number} month 1–12 (current month)
 * @returns {'now'|'soon'|'off'} now = inside window,
 *   soon = window opens next month, off = otherwise.
 */
export function sowStatus(sowingMonths, month) {
  const months = Array.isArray(sowingMonths) ? sowingMonths : [];
  const m = ((Math.floor(num(month, 1)) - 1) % 12 + 12) % 12 + 1;
  if (months.includes(m)) return "now";
  const next = m === 12 ? 1 : m + 1;
  if (months.includes(next)) return "soon";
  return "off";
}
