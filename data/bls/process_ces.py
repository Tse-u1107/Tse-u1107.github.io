#!/usr/bin/env python3
"""Build annual CES series and the chart-ready BLS-to-Ken-French mapping.

Input is the unmodified BLS CES all-series tab-delimited file. The output
contains annual averages only for complete calendar years. Employment is
converted from the BLS unit (thousands) to millions to match the chart.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
from collections import defaultdict
from pathlib import Path


HERE = Path(__file__).resolve().parent
DEFAULT_INPUT = HERE / "raw" / "ce.data.0.AllCESSeries"
OUTPUT_DIR = HERE / "processed"
DEFAULT_YEAR0 = 1995
DEFAULT_YEAR1 = 2025

INDUSTRIES = {
    "10": "Mining and logging",
    "20": "Construction",
    "30": "Manufacturing",
    "40": "Trade, transportation, utilities",
    "50": "Information",
    "55": "Financial activities",
    "60": "Professional and business services",
    "65": "Education and health",
    "70": "Leisure and hospitality",
    "80": "Other services",
}

MEASURES = {
    "01": ("employment", "millions of jobs"),
    "03": ("hourly_earnings", "dollars per hour"),
    "11": ("weekly_earnings", "dollars per week"),
}

# The BLS supersector observations are deliberately reused for each mapped
# French industry. This is a broad-group match, not a detailed NAICS/SIC model.
FRENCH_INDUSTRIES_BY_BLS_GROUP = {
    "Mining and logging": ["Gold", "Mines", "Coal", "Oil"],
    "Construction": ["Cnstr"],
    "Manufacturing": [
        "Food", "Soda", "Beer", "Smoke", "Toys", "Hshld", "Clths",
        "MedEq", "Drugs", "Chems", "Rubbr", "Txtls", "BldMt", "Steel",
        "FabPr", "Mach", "ElcEq", "Autos", "Aero", "Ships", "Guns",
        "Hardw", "Chips", "LabEq", "Paper", "Boxes",
    ],
    "Trade, transportation, utilities": ["Trans", "Whlsl", "Rtail", "Util"],
    "Information": ["Telcm", "Softw", "Books"],
    "Financial activities": ["Banks", "Insur", "RlEst", "Fin"],
    "Professional and business services": ["BusSv"],
    "Education and health": ["Hlth"],
    "Leisure and hospitality": ["Meals", "Fun"],
    "Other services": ["PerSv"],
}

UNMATCHED_FRENCH_INDUSTRIES = ["Agric", "Other"]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--year0", type=int, default=DEFAULT_YEAR0)
    parser.add_argument("--year1", type=int, default=DEFAULT_YEAR1)
    parser.add_argument("--output-dir", type=Path, default=OUTPUT_DIR)
    return parser.parse_args()


def build_wanted_series() -> dict[str, tuple[str, str, str]]:
    wanted = {}
    for industry_code, bls_group in INDUSTRIES.items():
        for data_type_code, (measure, _unit) in MEASURES.items():
            series_id = f"CES{industry_code}000000{data_type_code}"
            wanted[series_id] = (bls_group, measure, data_type_code)
    return wanted


def clean_row(row: dict[str, str]) -> dict[str, str]:
    return {(key or "").strip(): (value or "").strip() for key, value in row.items()}


def read_monthly(input_path: Path, year0: int, year1: int):
    wanted = build_wanted_series()
    observations: dict[tuple[str, str, int], dict[int, tuple[float, str]]] = defaultdict(dict)
    seen_series: set[str] = set()

    with input_path.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, delimiter="\t")
        for raw_row in reader:
            row = clean_row(raw_row)
            series_id = row.get("series_id", "")
            if series_id not in wanted:
                continue
            try:
                year = int(row["year"])
                month_text = row["period"]
                if not month_text.startswith("M"):
                    continue
                month = int(month_text[1:])
                value = float(row["value"])
            except (KeyError, TypeError, ValueError):
                continue
            if not year0 <= year <= year1 or not 1 <= month <= 12 or not math.isfinite(value):
                continue
            bls_group, measure, _data_type = wanted[series_id]
            footnotes = row.get("footnote_codes", "")
            observations[(bls_group, measure, year)][month] = (value, footnotes)
            seen_series.add(series_id)

    annual: dict[tuple[str, str, int], dict[str, object]] = {}
    for (bls_group, measure, year), months in observations.items():
        # Require every calendar month. This excludes partial years, including
        # the current year, and avoids silently presenting a partial mean.
        if set(months) != set(range(1, 13)):
            continue
        raw_mean = sum(value for value, _note in months.values()) / 12
        value = raw_mean / 1000 if measure == "employment" else raw_mean
        footnotes = sorted({note for _value, note in months.values() if note})
        annual[(bls_group, measure, year)] = {
            "value": value,
            "months_available": 12,
            "footnote_codes": ",".join(footnotes),
        }

    return annual, seen_series, observations


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, object]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as output:
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    args = parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    annual, seen_series, monthly = read_monthly(args.input, args.year0, args.year1)

    group_rows: list[dict[str, object]] = []
    group_values: dict[str, dict[int, dict[str, float | None]]] = defaultdict(dict)
    for bls_group in INDUSTRIES.values():
        for year in range(args.year0, args.year1 + 1):
            point: dict[str, float | None] = {}
            for data_type_code, (measure, unit) in MEASURES.items():
                record = annual.get((bls_group, measure, year))
                value = record["value"] if record else None
                point[measure] = value  # type: ignore[assignment]
                group_rows.append({
                    "year": year,
                    "bls_group": bls_group,
                    "measure": measure,
                    "value": "" if value is None else f"{value:.8g}",
                    "unit": unit,
                    "series_id": f"CES{next(code for code, name in INDUSTRIES.items() if name == bls_group)}000000{data_type_code}",
                    "months_available": record["months_available"] if record else 0,
                    "footnote_codes": record["footnote_codes"] if record else "",
                })
            group_values[bls_group][year] = point

    group_csv = args.output_dir / "ces_annual_by_bls_group.csv"
    write_csv(
        group_csv,
        ["year", "bls_group", "measure", "value", "unit", "series_id", "months_available", "footnote_codes"],
        group_rows,
    )

    french_to_group = {
        french: bls_group
        for bls_group, french_industries in FRENCH_INDUSTRIES_BY_BLS_GROUP.items()
        for french in french_industries
    }
    monthly_series = {}
    monthly_employment = {}
    for french, bls_group in french_to_group.items():
        monthly_series[french] = [
            {"date": f"{year}-{month:02d}-01", "hr": months[month][0]}
            for (group, measure, year), months in sorted(monthly.items())
            if group == bls_group and measure == "hourly_earnings"
            for month in sorted(months)
        ]
        monthly_employment[french] = [
            {"date": f"{year}-{month:02d}-01", "emp": months[month][0] / 1000}
            for (group, measure, year), months in sorted(monthly.items())
            if group == bls_group and measure == "employment"
            for month in sorted(months)
        ]
    french_rows: list[dict[str, object]] = []
    chart_series: dict[str, list[dict[str, object]]] = {}
    for french, bls_group in french_to_group.items():
        chart_series[french] = []
        for year in range(args.year0, args.year1 + 1):
            values = group_values[bls_group].get(year, {})
            chart_series[french].append({
                "y": year,
                "emp": values.get("employment"),
                "hr": values.get("hourly_earnings"),
                "wk": values.get("weekly_earnings"),
            })
            for data_type_code, (measure, unit) in MEASURES.items():
                record = annual.get((bls_group, measure, year))
                value = record["value"] if record else None
                french_rows.append({
                    "year": year,
                    "french_industry": french,
                    "bls_group": bls_group,
                    "measure": measure,
                    "value": "" if value is None else f"{value:.8g}",
                    "unit": unit,
                    "series_id": f"CES{next(code for code, name in INDUSTRIES.items() if name == bls_group)}000000{data_type_code}",
                    "months_available": record["months_available"] if record else 0,
                    "footnote_codes": record["footnote_codes"] if record else "",
                })

    french_csv = args.output_dir / "ces_annual_by_french_industry.csv"
    write_csv(
        french_csv,
        ["year", "french_industry", "bls_group", "measure", "value", "unit", "series_id", "months_available", "footnote_codes"],
        french_rows,
    )

    payload = {
        "source": "U.S. Bureau of Labor Statistics, Current Employment Statistics (CES)",
        "source_file": str(args.input.relative_to(HERE.parent.parent)) if args.input.is_relative_to(HERE.parent.parent) else str(args.input),
        "year_start": args.year0,
        "year_end": args.year1,
        "annual_method": "Mean of the 12 seasonally adjusted monthly values; incomplete calendar years are null.",
        "units": {"emp": "millions of jobs", "hr": "dollars per hour", "wk": "dollars per week"},
        "series": chart_series,
        "monthly_hourly_series": monthly_series,
        "monthly_employment_series": monthly_employment,
        "french_to_bls_group": french_to_group,
        "unmatched_french_industries": UNMATCHED_FRENCH_INDUSTRIES,
        "series_ids_found": sorted(seen_series),
    }
    json_path = args.output_dir / "labor_data.json"
    json_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")

    missing_ids = sorted(set(build_wanted_series()) - seen_series)
    print(f"Wrote {group_csv}")
    print(f"Wrote {french_csv}")
    print(f"Wrote {json_path}")
    print(f"Found {len(seen_series)} of {len(build_wanted_series())} requested CES series")
    if missing_ids:
        print("Missing CES series IDs:")
        print("\n".join(missing_ids))


if __name__ == "__main__":
    main()
