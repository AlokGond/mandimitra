// app.js — DOM wiring for MandiMitra. All maths lives in logic.mjs,
// all data in data.js; this file only renders and listens.
import { CROPS, MANDIS, PRICES, MONTH_NAMES, cropById, mandiById, latestPrice } from "./data.js";
import { profitCalc, bestMandi, trend, seriesStats, sowStatus } from "./logic.mjs";

const $ = (id) => document.getElementById(id);
const inr = (v) =>
  v === null || v === undefined || !Number.isFinite(v)
    ? "—"
    : "₹" + Math.round(v).toLocaleString("en-IN");
const signedPct = (v) => (v === null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(2)}%`);

function fillSelect(el, items, label) {
  el.innerHTML = items.map((i) => `<option value="${i.id}">${label(i)}</option>`).join("");
}
const cropLabel = (c) => `${c.nameHi} · ${c.nameEn}`;
const mandiLabel = (m) => `${m.nameHi} · ${m.nameEn}`;

// ── Hero chips: today's Gorakhpur bhaav per crop ─────────────────────────
$("heroStats").innerHTML = CROPS.map(
  (c) => `<span class="chip"><span class="chip-name">${c.nameHi} · ${c.nameEn}</span><b>${inr(latestPrice(c.id, "gorakhpur"))}</b></span>`
).join("");

// ── Price chart ──────────────────────────────────────────────────────────
fillSelect($("chartCrop"), CROPS, cropLabel);
fillSelect($("chartMandi"), MANDIS, mandiLabel);

function dateLabel(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function renderChart() {
  const crop = cropById($("chartCrop").value);
  const mandi = mandiById($("chartMandi").value);
  const series = PRICES[crop.id][mandi.id];
  const stats = seriesStats(series);
  const t7 = trend(series, 7);
  const arrow = t7.direction === "up" ? "▲" : t7.direction === "down" ? "▼" : "■";

  $("chartStats").innerHTML = `
    <div class="stat"><div class="k">Aaj ka bhaav · आज</div><div class="v">${inr(stats.latest)}<small>/q</small></div></div>
    <div class="stat"><div class="k">7-din trend</div><div class="v ${t7.direction}">${arrow} ${signedPct(t7.pct)}</div></div>
    <div class="stat"><div class="k">30-din avg · औसत</div><div class="v">${inr(stats.avg)}<small>/q</small></div></div>
    <div class="stat"><div class="k">Sabse kam · न्यूनतम</div><div class="v">${inr(stats.min)}<small>/q</small></div></div>
    <div class="stat"><div class="k">Sabse zyada · अधिकतम</div><div class="v">${inr(stats.max)}<small>/q</small></div></div>`;

  // Hand-rolled SVG line chart (no chart library, no CDN).
  const W = 920, H = 320, padL = 64, padR = 18, padT = 26, padB = 36;
  const iw = W - padL - padR, ih = H - padT - padB;
  const lo = stats.min, hi = stats.max;
  const span = Math.max(hi - lo, hi * 0.02);
  const yMin = lo - span * 0.25, yMax = hi + span * 0.25;
  const x = (i) => padL + (i / (series.length - 1)) * iw;
  const y = (v) => padT + (1 - (v - yMin) / (yMax - yMin)) * ih;

  const points = series.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${padL},${padT + ih} ${points} ${padL + iw},${padT + ih}`;

  let grid = "";
  for (let g = 0; g <= 4; g++) {
    const v = yMin + ((yMax - yMin) * g) / 4;
    grid += `<line class="grid" x1="${padL}" y1="${y(v)}" x2="${padL + iw}" y2="${y(v)}"/>
             <text class="axis" x="${padL - 8}" y="${y(v) + 4}" text-anchor="end">₹${Math.round(v).toLocaleString("en-IN")}</text>`;
  }
  let xLabels = "";
  for (let i = 0; i < series.length; i += 7) {
    xLabels += `<text class="axis" x="${x(i)}" y="${H - 12}" text-anchor="middle">${dateLabel(series.length - 1 - i)}</text>`;
  }
  xLabels += `<text class="axis" x="${x(series.length - 1)}" y="${H - 12}" text-anchor="middle">Aaj · आज</text>`;

  const minI = series.indexOf(lo), maxI = series.indexOf(hi), lastI = series.length - 1;
  $("chartBox").innerHTML = `
  <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-label="${crop.nameEn} price in ${mandi.nameEn}, last 30 days">
    <defs>
      <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1e5631" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#1e5631" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${grid}
    <polygon points="${area}" fill="url(#fill)"/>
    <polyline class="line" points="${points}"/>
    <circle class="dot" cx="${x(minI)}" cy="${y(lo)}" r="4"/>
    <circle class="dot" cx="${x(maxI)}" cy="${y(hi)}" r="4"/>
    <circle class="dot-latest" cx="${x(lastI)}" cy="${y(stats.latest)}" r="5.5"/>
    <text class="axis-title" x="${padL}" y="16">₹/quintal · ₹/क्विंटल</text>
    <text class="tag-soft" x="${x(maxI)}" y="${Math.max(y(hi) - 10, 16)}" text-anchor="middle">zyada ${inr(hi)}</text>
    <text class="tag-soft" x="${x(minI)}" y="${Math.min(y(lo) + 20, H - padB - 4)}" text-anchor="middle">kam ${inr(lo)}</text>
    <text class="tag" x="${Math.min(x(lastI), W - 90)}" y="${Math.max(y(stats.latest) - 12, 16)}" text-anchor="middle">aaj ${inr(stats.latest)}/q</text>
    ${xLabels}
  </svg>`;
  $("chartBox").setAttribute("aria-label",
    `${crop.nameEn} (${crop.nameHi}) in ${mandi.nameEn}: today ${inr(stats.latest)} per quintal, 7-day trend ${signedPct(t7.pct)}`);
}

// ── Best mandi ───────────────────────────────────────────────────────────
fillSelect($("bestCrop"), CROPS, cropLabel);

function renderBest() {
  const crop = cropById($("bestCrop").value);
  const qty = Number($("bestQty").value) || 0;
  const rate = Number($("bestRate").value) || 0;
  const options = MANDIS.map((m) => ({
    mandi: m.id, price: latestPrice(crop.id, m.id), distanceKm: m.distanceKm,
  }));
  const { ranked, best } = bestMandi({ options, quantityQuintals: qty, transportCostPerKm: rate });
  const home = ranked.find((r) => r.mandi === "gorakhpur");

  const rows = ranked.map((r, i) => {
    const m = mandiById(r.mandi);
    return `<tr class="${i === 0 ? "best-row" : ""}">
      <td>${m.nameHi} · ${m.nameEn}${i === 0 ? '<span class="badge">Best · सबसे अच्छा</span>' : ""}</td>
      <td class="hide-sm">${r.distanceKm} km</td>
      <td>${inr(r.price)}/q</td>
      <td class="hide-sm">${inr(r.gross)}</td>
      <td>−${inr(r.transportCost)}</td>
      <td>${inr(r.net)}</td>
      <td class="hide-sm">${inr(r.netPerQuintal)}/q</td>
    </tr>`;
  }).join("");

  let verdict = "";
  if (best && qty > 0) {
    const bm = mandiById(best.mandi);
    const extra = home ? best.net - home.net : 0;
    verdict = best.mandi === "gorakhpur"
      ? `<div class="recommend"><b>Gorakhpur mein hi bechen · गोरखपुर में ही बेचें</b> — door ki mandi ka zyada bhaav dhulai mein kha jata hai. Net: <b>${inr(best.net)}</b> (${inr(best.netPerQuintal)}/quintal).</div>`
      : `<div class="recommend"><b>${bm.nameHi} · ${bm.nameEn} le jayen</b> — dhulai ke baad bhi Gorakhpur se <b>${inr(extra)} zyada</b> milega. Net: <b>${inr(best.net)}</b> (${inr(best.netPerQuintal)}/quintal).</div>`;
  }

  if (qty <= 0) {
    verdict = `<div class="recommend empty">Matra (quintal) bharein — phir har mandi ka net hisaab aur sahi salah yahan dikhegi.</div>`;
  }

  $("bestResult").innerHTML = `
    <div class="table-scroll"><table class="rank">
      <caption>${crop.nameHi} · ${crop.nameEn} — dhulai ke baad net, sabse zyada upar</caption>
      <thead><tr><th scope="col">Mandi · मंडी</th><th scope="col" class="hide-sm">Doori</th><th scope="col">Bhaav</th>
      <th scope="col" class="hide-sm">Kul · कुल</th><th scope="col">Dhulai · ढुलाई</th><th scope="col">Net haath mein</th><th scope="col" class="hide-sm">Net/q</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>${verdict}`;
}

// ── Profit calculator ────────────────────────────────────────────────────
fillSelect($("profitCrop"), CROPS, cropLabel);

function applyProfitPreset() {
  const crop = cropById($("profitCrop").value);
  $("pYield").value = crop.typicalYield;
  $("pPrice").value = latestPrice(crop.id, "gorakhpur");
  $("cSeed").value = crop.defaultCosts.seed;
  $("cFertilizer").value = crop.defaultCosts.fertilizer;
  $("cLabour").value = crop.defaultCosts.labour;
  $("cIrrigation").value = crop.defaultCosts.irrigation;
  $("cOther").value = crop.defaultCosts.other;
  renderProfit();
}

function renderProfit() {
  const r = profitCalc({
    acres: Number($("pAcres").value) || 0,
    yieldPerAcre: Number($("pYield").value) || 0,
    pricePerQuintal: Number($("pPrice").value) || 0,
    costsPerAcre: {
      seed: Number($("cSeed").value) || 0,
      fertilizer: Number($("cFertilizer").value) || 0,
      labour: Number($("cLabour").value) || 0,
      irrigation: Number($("cIrrigation").value) || 0,
      other: Number($("cOther").value) || 0,
    },
  });
  const price = Number($("pPrice").value) || 0;
  $("profitResult").innerHTML = `
    <div class="stat"><div class="k">Kul kharcha · कुल खर्चा</div><div class="v">${inr(r.totalCost)}</div></div>
    <div class="stat"><div class="k">Kul paidavaar · पैदावार</div><div class="v">${r.totalYield.toLocaleString("en-IN")}<small> quintal</small></div></div>
    <div class="stat"><div class="k">Aamdani · आमदनी</div><div class="v">${inr(r.revenue)}</div></div>
    <div class="stat"><div class="k">Munafa · मुनाफा</div><div class="v ${r.profit >= 0 ? "pos" : "neg"}">${r.profit < 0 ? "−" : ""}${inr(Math.abs(r.profit))}</div></div>
    <div class="stat"><div class="k">Margin</div><div class="v ${r.profit >= 0 ? "pos" : "neg"}">${r.marginPct === null ? "—" : r.marginPct.toFixed(1) + "%"}</div></div>
    <div class="stat"><div class="k">Break-even bhaav</div><div class="v">${inr(r.breakEvenPrice)}<small>/q</small></div></div>`;

  $("profitVerdict").textContent =
    r.breakEvenPrice === null
      ? "Zameen aur paidavaar bharein — break-even bhaav yahan dikhega."
      : price >= r.breakEvenPrice
        ? `Break-even ${inr(r.breakEvenPrice)}/quintal hai — isse upar ka har ₹ seedha munafa hai. (ROI on cost: ${r.roiPct === null ? "—" : r.roiPct.toFixed(1) + "%"})`
        : `Is bhaav par ghata hai — kam se kam ${inr(r.breakEvenPrice)}/quintal chahiye kharcha nikalne ke liye.`;
}

// ── Sowing advisory ──────────────────────────────────────────────────────
function renderSowing() {
  const now = new Date();
  const month = now.getMonth() + 1;
  $("sowingMonth").textContent =
    `sow now? · अभी बोयें? — based on current month: ${MONTH_NAMES[month - 1]} ${now.getFullYear()}`;
  const months = (arr) => arr.map((m) => MONTH_NAMES[m - 1]).join(", ");
  const badge = {
    now: '<span class="badge">Abhi boyen · अभी बोयें</span>',
    soon: '<span class="badge soon">Agle mahine · अगले महीने</span>',
    off: '<span class="badge off">Abhi nahi · अभी नहीं</span>',
  };
  $("cropGrid").innerHTML = CROPS.map((c) => `
    <article class="crop-card">
      <h3>${c.nameHi} · ${c.nameEn}</h3>
      <p class="season">${c.season}</p>
      <dl>
        <dt>Buwai · बुवाई</dt><dd>${months(c.sowingMonths)}</dd>
        <dt>Katai · कटाई</dt><dd>${months(c.harvestMonths)}</dd>
        <dt>Pani · पानी</dt><dd>${c.waterNeed}</dd>
        <dt>Aaj ka bhaav (Gorakhpur)</dt><dd>${inr(latestPrice(c.id, "gorakhpur"))}/q</dd>
      </dl>
      <p class="sow">${badge[sowStatus(c.sowingMonths, month)]}</p>
    </article>`).join("");
}

// ── Wire up ──────────────────────────────────────────────────────────────
$("chartCrop").addEventListener("change", renderChart);
$("chartMandi").addEventListener("change", renderChart);
for (const id of ["bestCrop", "bestQty", "bestRate"]) $(id).addEventListener("input", renderBest);
$("profitCrop").addEventListener("change", applyProfitPreset);
for (const id of ["pAcres", "pYield", "pPrice", "cSeed", "cFertilizer", "cLabour", "cIrrigation", "cOther"])
  $(id).addEventListener("input", renderProfit);

renderChart();
renderBest();
applyProfitPreset();
renderSowing();
