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
- **Mandi price-board UI** (see [Design](#design)), fully responsive and
  mobile-first, Hindi + English labels throughout. Zero JS dependencies, no
  backend, no API keys; the only external request is Google Fonts, with system
  font fallbacks if it cannot load.

> **Data note:** prices are illustrative, modelled on MSP / typical UP mandi levels
> (₹/quintal) with a deterministic seeded series per crop–mandi pair, so the demo is
> identical on every load. They are **not** a live APMC feed — always confirm the
> day's bhaav before selling. The data module is shaped so a real feed can replace
> it without touching the UI or logic.

## Design

**Identity — a modern mandi price-board / agricultural almanac.** The page opens
the way a farmer's day at the mandi opens: with the rate board. Today's
Gorakhpur bhaav for all six crops sits chalked on a deep leaf-green board in
divided cells with harvest-amber figures — the one bold, memorable element.
Everything below stays quiet, disciplined paper so the board carries the
identity alone: the price chart and best-mandi ranking read like ruled ledger
entries (stat strips and tables divided by hairlines, not identical cards),
the profit calculator sits on a leaf tint, and the sowing advisory opens
directly onto the paper with sow-now crops tinted leaf-green.

- **Palette:** board/leaf green `#143d22` / `#1e5631` (primary), harvest amber
  `#f2b705` (best-price and sow-now highlights, always paired with text —
  never colour alone), warm paper `#f6f4e9`, surface `#fffdf4`, soil-brown
  ink `#33291d`, muted `#5f5947`. Body text contrast is ≥ 6.3:1; no
  gradients, no gradient text.
- **Type:** [Fraunces](https://fonts.google.com/specimen/Fraunces) (display —
  characterful serif for the board title and section headings) +
  [Hind](https://fonts.google.com/specimen/Hind) (body; supports Devanagari
  for Hindi crop names), `font-display: swap` with system fallbacks. Prices
  use tabular numerals so figures line up like a ledger.
- **Principles:** mobile-first for farmers on phones (375px with no
  page-level horizontal scroll; the chart scrolls inside its own box so axis
  labels stay legible), 44px+ touch targets, visible 3px focus rings,
  `aria-live` result regions, empty states that say what to enter next,
  inline SVG icons in one stroke style (no emoji icons), one orchestrated
  load reveal with `prefers-reduced-motion` respected, and themed selection,
  caret and scrollbars.

Design guidance applied from downloaded agent skills: Anthropic's
**frontend-design** (subject-grounded identity, boldness spent in one place),
**ui-ux-pro-max** quick reference (accessibility, touch, layout, typography,
forms and chart rules), Impeccable's **craft floor** (contrast, states,
browser surfaces, no eyebrow kickers / identical card grids / gradient text),
and the **taste-skill** (plain language, one dominant idea, restraint).

## Tech stack

- HTML5 + CSS3 (custom properties, CSS grid/flex, mobile-first, no framework)
- Vanilla JavaScript (ES modules) — no framework, no build step
- Hand-rolled SVG chart
- Node.js built-in test runner (`node:test`) for unit tests

## Architecture

```
mandimitra/
├── index.html          # page structure (4 sections)
├── css/
│   └── styles.css      # price-board design system, responsive layout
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
