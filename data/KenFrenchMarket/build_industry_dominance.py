#!/usr/bin/env python3
"""Build yearly industry dominance shares from Ken French section CSVs.

market_value ≈ number_of_firms × average_firm_size
For each calendar year, use the December (YYYY12) row.

For 49 industries, also parse Siccodes49.txt so each industry carries
subcategory / example-company lines for treemap tooltips.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
MISSING = {-99.99, -999.0, -999}

HEADER_RE = re.compile(
    r"^\s*(\d+)\s+([A-Za-z][A-Za-z0-9]*)\s{2,}(.+?)\s*$"
)
# "0100-0199 Agricultural production - crops" or spaced variants
SUB_RE = re.compile(r"^\s*\d{3,4}\s*-\s*\d{3,4}\s+(.+?)\s*$")


def section_dir(industries: int) -> Path:
    return BASE_DIR / str(industries) / f"{industries}_Industry_Portfolios_sections"


def parse_siccodes(path: Path) -> dict[str, dict]:
    """Return {short_code: {n, s, subs: [descriptions...]}} from SiccodesN.txt."""
    text = path.read_text(encoding="utf-8-sig")
    industries: dict[str, dict] = {}
    current: str | None = None

    for raw in text.splitlines():
        if not raw.strip():
            continue
        header = HEADER_RE.match(raw)
        if header:
            short = header.group(2)
            name = header.group(3).strip()
            current = short
            industries[short] = {"k": short, "s": short, "n": name, "subs": []}
            continue
        if current is None:
            continue
        sub = SUB_RE.match(raw)
        if sub:
            industries[current]["subs"].append(sub.group(1).strip())

    return industries


def read_keyed_csv(path: Path) -> tuple[list[str], dict[str, dict[str, float]]]:
    with path.open(newline="", encoding="utf-8-sig") as f:
        rows = list(csv.reader(f))
    if not rows:
        raise ValueError(f"Empty CSV: {path}")
    keys = [c.strip() for c in rows[0][1:]]
    data: dict[str, dict[str, float]] = {}
    for row in rows[1:]:
        if not row or not row[0].strip():
            continue
        date = row[0].strip()
        values = {}
        for i, key in enumerate(keys):
            raw = row[i + 1].strip() if i + 1 < len(row) else ""
            if not raw:
                values[key] = 0.0
                continue
            val = float(raw)
            values[key] = 0.0 if val in MISSING else val
        data[date] = values
    return keys, data


def december_key(year: int, firms: dict[str, dict[str, float]]) -> str | None:
    exact = f"{year}12"
    if exact in firms:
        return exact
    prefix = str(year)
    candidates = sorted(k for k in firms if k.startswith(prefix) and len(k) == 6)
    return candidates[-1] if candidates else None


def market_value(firms: float, size: float) -> float:
    if firms <= 0 or size <= 0:
        return 0.0
    return firms * size


def build(
    industries: int,
    year0: int,
    year1: int,
    output: Path,
) -> Path:
    root = section_dir(industries)
    firms_path = root / "number_of_firms_in_portfolios.csv"
    size_path = root / "average_firm_size.csv"
    if not firms_path.is_file() or not size_path.is_file():
        raise FileNotFoundError(
            f"Missing section CSVs under {root}. Run split_industry_portfolios.py first."
        )

    keys, firms = read_keyed_csv(firms_path)
    _, sizes = read_keyed_csv(size_path)

    sic_path = BASE_DIR / str(industries) / f"Siccodes{industries}.txt"
    sic_meta = parse_siccodes(sic_path) if sic_path.is_file() else {}

    years: dict[str, dict] = {}
    for year in range(year0, year1 + 1):
        date = december_key(year, firms)
        if date is None or date not in sizes:
            continue
        values = {
            k: market_value(firms[date].get(k, 0.0), sizes[date].get(k, 0.0))
            for k in keys
        }
        total = sum(values.values())
        if total <= 0:
            continue
        shares = {k: round(values[k] / total * 100, 4) for k in keys}
        years[str(year)] = {
            "date": date,
            "total": round(total, 2),
            "shares": shares,
        }

    industry_rows = []
    for k in keys:
        meta = sic_meta.get(k, {})
        industry_rows.append(
            {
                "k": k,
                "s": meta.get("s", k),
                "n": meta.get("n", k),
                "subs": meta.get("subs", []),
            }
        )

    payload = {
        "source": "Ken French industry portfolios",
        "industries_n": industries,
        "method": "number_of_firms * average_firm_size (December snapshot)",
        "total_unit": "millions of dollars",
        "siccodes": str(sic_path.relative_to(BASE_DIR.parent)) if sic_path.is_file() else None,
        "industries": industry_rows,
        "years": years,
    }

    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return output


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--industries", "-n", type=int, default=49)
    parser.add_argument("--year0", type=int, default=1995)
    parser.add_argument("--year1", type=int, default=2025)
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="output JSON path (default: data/industry_dominance_N.json)",
    )
    args = parser.parse_args()

    output = args.output or (
        BASE_DIR.parent / f"industry_dominance_{args.industries}.json"
    )
    path = build(args.industries, args.year0, args.year1, output)
    print(f"Wrote {path}")


if __name__ == "__main__":
    main()
