// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { profitCalc, bestMandi, trend, seriesStats, sowStatus } from "../js/logic.mjs";

// ── profitCalc ─────────────────────────────────────────────────────────────

test("profitCalc: wheat on 2 acres", () => {
  const r = profitCalc({
    acres: 2,
    yieldPerAcre: 18,
    pricePerQuintal: 2425,
    costsPerAcre: { seed: 1800, fertilizer: 4500, labour: 6000, irrigation: 3000, other: 2500 },
  });
  assert.equal(r.costPerAcre, 17800);
  assert.equal(r.totalCost, 35600);
  assert.equal(r.totalYield, 36);
  assert.equal(r.revenue, 87300);
  assert.equal(r.profit, 51700);
  assert.equal(r.marginPct, 59.22); // 51700 / 87300 × 100
  assert.equal(r.roiPct, 145.22); // 51700 / 35600 × 100
});

test("profitCalc: loss when price is below cost", () => {
  const r = profitCalc({
    acres: 1, yieldPerAcre: 10, pricePerQuintal: 1000,
    costsPerAcre: { seed: 2000, fertilizer: 3000, labour: 4000, irrigation: 1000, other: 2000 },
  });
  assert.equal(r.totalCost, 12000);
  assert.equal(r.revenue, 10000);
  assert.equal(r.profit, -2000);
  assert.ok(r.marginPct < 0);
});

test("profitCalc: missing cost fields default to zero", () => {
  const r = profitCalc({ acres: 3, yieldPerAcre: 20, pricePerQuintal: 2000, costsPerAcre: { seed: 1000 } });
  assert.equal(r.totalCost, 3000);
  assert.equal(r.profit, 120000 - 3000);
});

test("break-even price: selling exactly at break-even gives zero profit", () => {
  const input = {
    acres: 2.5, yieldPerAcre: 16,
    costsPerAcre: { seed: 1800, fertilizer: 4500, labour: 6000, irrigation: 3000, other: 2500 },
  };
  const { breakEvenPrice } = profitCalc({ ...input, pricePerQuintal: 0 });
  assert.equal(breakEvenPrice, 1112.5); // (2.5 × 17800) / (2.5 × 16)
  const atBreakEven = profitCalc({ ...input, pricePerQuintal: breakEvenPrice });
  assert.equal(atBreakEven.profit, 0);
  // one rupee above break-even per quintal = totalYield rupees of profit
  const above = profitCalc({ ...input, pricePerQuintal: breakEvenPrice + 1 });
  assert.equal(above.profit, above.totalYield);
});

test("break-even is null when there is no yield", () => {
  const r = profitCalc({ acres: 2, yieldPerAcre: 0, pricePerQuintal: 2425, costsPerAcre: { seed: 1000 } });
  assert.equal(r.breakEvenPrice, null);
  assert.equal(r.marginPct, null);
  assert.equal(r.profit, -2000);
});

// ── bestMandi ──────────────────────────────────────────────────────────────

const OPTIONS = [
  { mandi: "gorakhpur", price: 2425, distanceKm: 0 },
  { mandi: "varanasi", price: 2445, distanceKm: 200 },
  { mandi: "lucknow", price: 2515, distanceKm: 270 },
  { mandi: "kanpur", price: 2470, distanceKm: 340 },
];

test("bestMandi: small lot — nearest mandi wins despite lower headline price", () => {
  // 50 q: Lucknow pays ₹90/q more (= ₹4,500) but transport is 270 × ₹35 = ₹9,450.
  const { ranked, best } = bestMandi({ options: OPTIONS, quantityQuintals: 50, transportCostPerKm: 35 });
  assert.equal(best.mandi, "gorakhpur");
  assert.equal(best.net, 50 * 2425);
  assert.equal(ranked.length, 4);
  // ranked is sorted best-first
  for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].net >= ranked[i].net);
});

test("bestMandi: large lot — higher-price distant mandi wins after transport", () => {
  // 500 q: Lucknow extra = 500 × 90 = ₹45,000 vs ₹9,450 transport.
  const { best } = bestMandi({ options: OPTIONS, quantityQuintals: 500, transportCostPerKm: 35 });
  assert.equal(best.mandi, "lucknow");
  assert.equal(best.gross, 500 * 2515);
  assert.equal(best.transportCost, 270 * 35);
  assert.equal(best.net, 500 * 2515 - 270 * 35);
  assert.equal(best.netPerQuintal, 2496.1);
});

test("bestMandi: zero transport cost picks the highest price", () => {
  const { best } = bestMandi({ options: OPTIONS, quantityQuintals: 10, transportCostPerKm: 0 });
  assert.equal(best.mandi, "lucknow");
});

test("bestMandi: no options → best is null", () => {
  assert.deepEqual(bestMandi({ options: [], quantityQuintals: 10, transportCostPerKm: 35 }),
    { ranked: [], best: null });
});

// ── trend / seriesStats ────────────────────────────────────────────────────

test("trend: 7-day percentage change", () => {
  const series = [100, 101, 102, 103, 104, 105, 106, 110]; // 8 points, 7 steps
  const t = trend(series, 7);
  assert.equal(t.from, 100);
  assert.equal(t.to, 110);
  assert.equal(t.change, 10);
  assert.equal(t.pct, 10);
  assert.equal(t.direction, "up");
});

test("trend: falling series reports down with negative pct", () => {
  const t = trend([2000, 1950, 1900, 1850, 1800, 1750, 1720, 1700], 7);
  assert.equal(t.pct, -15);
  assert.equal(t.direction, "down");
});

test("trend: short series falls back to first value; flat series is flat", () => {
  assert.equal(trend([100, 105], 7).pct, 5);
  assert.equal(trend([100, 100, 100], 7).direction, "flat");
  assert.equal(trend([100], 7).pct, null);
  assert.equal(trend([], 7).pct, null);
});

test("seriesStats: min, max, avg, latest", () => {
  const s = seriesStats([2400, 2450, 2380, 2425]);
  assert.equal(s.min, 2380);
  assert.equal(s.max, 2450);
  assert.equal(s.avg, 2413.75);
  assert.equal(s.latest, 2425);
  assert.equal(s.count, 4);
  assert.deepEqual(seriesStats([]), { min: null, max: null, avg: null, latest: null, count: 0 });
});

// ── sowStatus ──────────────────────────────────────────────────────────────

test("sowStatus: now / soon / off, including December→January wrap", () => {
  assert.equal(sowStatus([11, 12], 12), "now"); // wheat in December
  assert.equal(sowStatus([11, 12], 10), "soon"); // window opens next month
  assert.equal(sowStatus([11, 12], 6), "off");
  assert.equal(sowStatus([1], 12), "soon"); // January window seen from December
  assert.equal(sowStatus([6, 7], 12), "off"); // paddy in December
});
