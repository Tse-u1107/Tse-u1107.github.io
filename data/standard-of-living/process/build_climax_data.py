#!/usr/bin/env python3
"""Build Section 4 housing affordability series from the cited source tables."""

import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HPI_FILE = ROOT / "housing" / "hpi_master.csv"
INCOME_FILE = ROOT / "census" / "real_median_household_income_1995_2025.csv"
RENTER_FILE = ROOT / "census" / "renter_cost_burden_2001_2024.csv"
OUTPUT_FILE = ROOT / "processed" / "climax.json"
BASE_YEAR = 1995
LAST_YEAR = 2025


def read_income():
    with INCOME_FILE.open(newline="", encoding="utf-8") as f:
        return {int(row["year"]): int(row["real_median_household_income_2025_dollars"])
                for row in csv.DictReader(f)}


def read_annual_hpi():
    monthly = defaultdict(list)
    with HPI_FILE.open(newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            if (row["hpi_type"] == "traditional" and
                    row["hpi_flavor"] == "purchase-only" and
                    row["frequency"] == "monthly" and
                    row["level"] == "USA or Census Division" and
                    row["place_id"] == "USA"):
                value = row["index_sa"]
                if value:
                    year = int(row["yr"])
                    if BASE_YEAR <= year <= LAST_YEAR:
                        monthly[year].append(float(value))
    return {year: sum(values) / len(values) for year, values in monthly.items()}


def read_renter_counts():
    with RENTER_FILE.open(newline="", encoding="utf-8") as f:
        return [
            {
                "year": int(row["year"]),
                "severe": float(row["severely_cost_burdened_millions"]),
                "moderate": float(row["moderately_cost_burdened_millions"]),
                "total": float(row["total_cost_burdened_millions"]),
            }
            for row in csv.DictReader(f)
        ]


def main():
    income = read_income()
    hpi = read_annual_hpi()
    if BASE_YEAR not in income or BASE_YEAR not in hpi:
        raise ValueError("The 1995 baseline must exist in both source datasets.")

    years = sorted(set(income) & set(hpi))
    base_income = income[BASE_YEAR]
    base_hpi = hpi[BASE_YEAR]
    affordability = []
    for year in years:
        home_index = hpi[year] / base_hpi * 100
        income_index = income[year] / base_income * 100
        affordability.append({
            "year": year,
            "homePriceIndex": round(home_index, 2),
            "realIncomeIndex": round(income_index, 2),
            "priceToIncomeIndex": round(home_index / income_index * 100, 2),
            "realMedianIncome2025Dollars": income[year],
        })

    payload = {
        "baselineYear": BASE_YEAR,
        "lastYear": years[-1],
        "homePriceMethod": "Annual mean of FHFA national monthly seasonally adjusted purchase-only HPI",
        "incomeUnit": "2025 dollars",
        "renterCountsNote": "Millions of renter households; rounded chart estimates from JCHS Figure 3. 2020 omitted by source.",
        "affordability": affordability,
        "renterCostBurden": read_renter_counts(),
        "sources": [
            "FHFA House Price Index monthly purchase-only national series",
            "U.S. Census Bureau real median household income via FRED series MEHOINUSA672N",
            "Harvard Joint Center for Housing Studies, America's Rental Housing 2026, Figure 3",
        ],
    }
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
