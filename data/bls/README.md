# BLS data

This folder contains raw BLS CES and QCEW source files, processors, and the
annual labor data used by the visualization. Source URLs are listed in
[`src.txt`](src.txt).

## Build the data

Run from the repository root:

```bash
python3 data/bls/process_ces.py
python3 data/bls/process_qcew.py
```

`process_ces.py` reads `raw/ce.data.0.AllCESSeries` and writes:

- `processed/ces_annual_by_bls_group.csv` — annual rows for the 10 requested
  CES groups and three measures.
- `processed/ces_annual_by_french_industry.csv` — the same official group
  observations repeated for each French industry in the supplied mapping.
- `processed/labor_data.json` — chart-ready values loaded by `js/main.js`.

The processor averages the 12 seasonally adjusted monthly observations in each
complete calendar year. It leaves incomplete years and unavailable measures
blank. Employment is converted from thousands of jobs to millions; hourly and
weekly earnings remain in dollars. This produces employment for 1995–2025 and
hourly/weekly earnings for 2007–2025, given the selected CES series coverage.

The mapping is intentionally broad. The chart draws one line per matched BLS
group; selecting a French industry highlights its mapped group. This does not
estimate individual French-industry employment or earnings. `Agric` and
`Other` have no CES match and do not highlight a line.

`process_qcew.py` combines the quarterly national QCEW CSVs without changing
their columns or values. The resulting `processed/qcew_national_quarterly.csv`
is a separate source for later comparisons; the chart currently uses CES.

## Mapping

The complete mapping is encoded in `process_ces.py` and follows the supplied
table:

- Mining and logging → Gold, Mines, Coal, Oil
- Construction → Cnstr
- Manufacturing → Food, Soda, Beer, Smoke, Toys, Hshld, Clths, MedEq, Drugs,
  Chems, Rubbr, Txtls, BldMt, Steel, FabPr, Mach, ElcEq, Autos, Aero, Ships,
  Guns, Hardw, Chips, LabEq, Paper, Boxes
- Trade, transportation, utilities → Trans, Whlsl, Rtail, Util
- Information → Telcm, Softw, Books
- Financial activities → Banks, Insur, RlEst, Fin
- Professional and business services → BusSv
- Education and health → Hlth
- Leisure and hospitality → Meals, Fun
- Other services → PerSv
- No CES match → Agric, Other

The project UI structure is unchanged. The labor chart and event comparison
now use the processed BLS CES data instead of generated values.

