# The Price of Progress

Interactive D3 visualization exploring how corporate wealth, employment, and wages have moved across American industries — alongside technological and economic events.

**Live site:** [tse-u1107.github.io](https://tse-u1107.github.io)

## What’s here

- **Treemap + area chart** — monthly Ken French **49-industry** shares of US equity market value (`firms × average firm size`). Tooltips list SIC subcategories from `Siccodes49.txt`.
- **Labor lines** — 10 annual BLS CES group series for employment / hourly / weekly earnings; French industry selection highlights its mapped BLS group
- **Timeline** — technology, economy, policy, and layoff checkpoints with before/after detail

## Stack

Plain HTML, CSS, and JavaScript with [D3.js](https://d3js.org/) (CDN). No frontend bundler.

## Run locally

Serve the project root (needed so `fetch` can load the JSON):

```bash
python3 -m http.server 8765
```

Then open `http://127.0.0.1:8765/`.

## Controls (UI)

| Control | What it does |
|---|---|
| **Month** slider | Sets the treemap and area chart monthly snapshot (1995–2025) |
| **Labor indicator** | Switches the line chart among employment / hourly / weekly earnings |
| **Values** | Actual levels vs % change from the first complete year (employment 1995; earnings 2007) |
| **Events** chips | Show/hide timeline categories (Technology, Economy, Policy, Layoffs) |
| **Industry** chips | Highlight one Ken French industry across views (same as clicking a treemap tile) |
| **Reset** | Clears selection and restores defaults |
| Timeline markers | Select an event to shade its years and show before/after market-share detail |

## Rebuild data

Ken French combined CSVs live under `data/KenFrenchMarket/{12,49}/`. Split them into section files, then rebuild the treemap JSON.

```bash
# 1) Split the combined portfolio CSV into section CSVs
python3 data/KenFrenchMarket/split_industry_portfolios.py --industries 49
# or: python3 data/KenFrenchMarket/split_industry_portfolios.py --industries 12

# 2) Build monthly market-cap shares (+ SIC subcategory labels for 49)
python3 data/KenFrenchMarket/build_industry_dominance.py --industries 49
```

Outputs:

- `data/KenFrenchMarket/49/49_Industry_Portfolios_sections/*.csv`
- `data/industry_dominance_49.json` ← loaded by `js/main.js`

Optional flags:

```bash
python3 data/KenFrenchMarket/build_industry_dominance.py -n 49 --year0 1995 --year1 2025
python3 data/KenFrenchMarket/build_industry_dominance.py -n 12   # 12-industry variant
```

Method: for each month (`YYYYMM`), `market_value ≈ number_of_firms × average_firm_size`, then normalize to percent shares. Missing Ken French codes (`-99.99` / `-999`) are treated as zero. Annual December snapshots are also kept for event comparisons.

Related helpers:

```bash
# Drop rows with no letters (headers / section titles only)
python3 strip_numbers.py data/KenFrenchMarket/49/49_Industry_Portfolios.csv
```

## Project layout

```
index.html
css/style.css
js/main.js
data/
  industry_dominance_49.json
  bls/
    raw/ce.data.0.AllCESSeries
    process_ces.py
    process_qcew.py
    processed/labor_data.json
  KenFrenchMarket/
    split_industry_portfolios.py
    build_industry_dominance.py
    49/
      49_Industry_Portfolios.csv
      Siccodes49.txt
      49_Industry_Portfolios_sections/
    12/
      ...
```
