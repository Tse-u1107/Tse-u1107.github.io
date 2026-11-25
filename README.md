# The Price of Progress

Interactive D3 visualization exploring how corporate wealth, employment, and wages have moved across American sectors — alongside technological and economic events.

**Live site:** [tse-u1107.github.io](https://tse-u1107.github.io)

## What’s here

- **Treemap** — sector share of S&P 500 market cap by year
- **Labor lines** — employment, hourly, and weekly earnings (actual or change since 1995)
- **Timeline** — technology, economy, policy, and layoff checkpoints with before/after detail

All chart values in this mock are **synthetic**, invented for layout and interaction testing — not real S&P 500 or BLS data.

## Stack

Plain HTML, CSS, and JavaScript with [D3.js](https://d3js.org/) (CDN). No build step.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8765
```

Then visit `http://127.0.0.1:8765/`.

## Project layout

```
index.html   # page structure
css/         # styles
js/          # D3 charts, controls, and mock data
```
