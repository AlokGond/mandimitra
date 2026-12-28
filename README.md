# 🌾 MandiMitra · मंडी मित्र

**UP mandi price tracker + crop profit calculator + sowing-window advisory for Purvanchal farmers.**

🔗 **Live demo:** https://alokgond.github.io/mandimitra/

**Zero dependencies · Vanilla JS + SVG · 14 unit tests · MIT license**

## The problem

In Purvanchal (eastern UP), most small farmers sell their harvest at the nearest
mandi or to a local trader **without knowing the going price** — not in their own
mandi over the last month, and not in the bigger mandis a few hours away. A higher
headline price in Lucknow or Kanpur can still leave the farmer worse off once
transport (ढुलाई) is paid, and without a break-even number there is no way to know
whether a crop is actually profitable on their land. MandiMitra puts those three
numbers — **bhaav (भाव), net realization after transport, and break-even price** —
on one mobile-friendly page, in Hindi + English.

## Features

- **📈 30-day mandi price tracker** — wheat (गेहूँ), paddy (धान), maize (मक्का),
  potato (आलू), onion (प्याज) and mustard (सरसों) across Gorakhpur, Varanasi,
  Lucknow and Kanpur mandis. Hand-rolled SVG line chart (no chart library) with
  crop/mandi selectors, today's price, 7-day trend %, and 30-day min / max / average.
- **🚜 Best-mandi-to-sell recommendation** — enter crop, quantity (quintals) and
  transport rate (₹/km); the app ranks all four mandis by **net realization**
  (quantity × price − distance × transport rate, distances from Gorakhpur) and
  tells you in plain language whether the trip is worth it or selling locally wins.
- **🧮 Crop profit calculator** — per-crop presets (typical yield and itemised
  per-acre costs: seed, fertilizer, labour, irrigation, other) that you can edit.
  Live-updates total cost, total yield, revenue, profit, margin %, ROI and the
  **break-even price** (₹/quintal below which you lose money).
- **🌱 Sowing-window advisory** — per-crop cards with ideal sowing months, harvest
  months, water need, and a **"sow now?" (अभी बोयें?)** indicator computed from the
  current month.
- **Glassmorphism dark UI**, fully responsive, Hindi + English labels throughout.
  Zero dependencies, no CDN, no backend, no API keys — works offline once loaded.

> **Data note:** prices are illustrative, modelled on MSP / typical UP mandi levels
> (₹/quintal) with a deterministic seeded series per crop–mandi pair, so the demo is
> identical on every load. They are **not** a live APMC feed — always confirm the
> day's bhaav before selling. The data module is shaped so a real feed can replace
> it without touching the UI or logic.

## Tech stack

- HTML5 + CSS3 (glassmorphism, `backdrop-filter`, CSS grid/flex, mobile-first)
- Vanilla JavaScript (ES modules) — no framework, no build step
- Hand-rolled SVG chart
- Node.js built-in test runner (`node:test`) for unit tests

## Architecture

```
mandimitra/
├── index.html          # page structure (4 sections)
├── css/
│   └── styles.css      # glassmorphism dark theme, responsive layout
├── js/
│   ├── data.js         # embedded dataset: crops, mandis, deterministic
│   │                   #   30-day price series (seeded PRNG), sowing windows
│   ├── logic.mjs       # pure logic, no DOM: profitCalc, bestMandi,
│   │                   #   trend, seriesStats, sowStatus
│   └── app.js          # DOM wiring + SVG chart rendering only
└── tests/
    ├── logic.test.mjs  # unit tests for logic.mjs (14 tests)
    └── index.js        # entry shim so `node --test tests/` works on Node ≥ 22
```

The key design choice: **`logic.mjs` is pure and environment-agnostic** — the same
file is imported by the browser (`<script type="module">`) and by the Node test
suite, so the maths that ships is exactly the maths that is tested. `data.js` is
the only place prices live; swapping the seeded series for a live mandi API later
means changing one module.

## Run locally

```bash
git clone https://github.com/alokgond/mandimitra.git
cd mandimitra
python3 -m http.server 8000
# open http://localhost:8000
```

(A static server is needed because the app uses ES modules; opening `index.html`
directly via `file://` will block module imports in most browsers.)

## Tests

```bash
node --test tests/
```

14 tests covering profit calculation, break-even price (including the
sell-at-break-even ⇒ zero-profit identity), best-mandi selection (small lot →
nearest mandi wins; large lot → distant high-price mandi wins), 7-day trend %,
series statistics and sowing-window status.

## Roadmap

- [ ] Live mandi prices via the AGMARKNET / data.gov.in API (with offline fallback to the embedded dataset)
- [ ] Farmer's own location as base instead of fixed Gorakhpur distances
- [ ] MSP comparison badge per crop (above/below MSP)
- [ ] Price-drop alerts (WhatsApp/SMS) for a watched crop–mandi pair
- [ ] More crops (arhar, chana, sugarcane) and Purvanchal mandis (Deoria, Azamgarh, Basti)
- [ ] Hindi voice readout of today's bhaav for low-literacy users
- [ ] PWA install + offline caching for low-connectivity villages

## License

[MIT](LICENSE) © 2026 Alok Kumar Gond
