#!/usr/bin/env python3
"""Build Section 4 housing, food security, poverty, and health series."""

import csv
import json
from datetime import datetime
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HPI_FILE = ROOT / "housing" / "hpi_master.csv"
INCOME_FILE = ROOT / "census" / "real_median_household_income_1995_2025.csv"
RENTER_FILE = ROOT / "census" / "renter_cost_burden_2001_2024.csv"
FOOD_FILE = ROOT / "food" / "food_insecurity_households_1995_2024.csv"
SPM_FILE = ROOT / "poverty" / "supplemental_poverty_measure_2009_2025.csv"
MORTALITY_FILE = ROOT / "health" / "oecd_preventable_mortality_2010_2023.csv"
UNINSURED_FILE = ROOT / "health" / "nhis_uninsured_under65_1995_2025.csv"
SOURCE_DIR = ROOT / "source"
FINANCIAL_OUTPUT = ROOT / "processed" / "financial_pressure_1995_2026.csv"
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


def read_food_security():
    with FOOD_FILE.open(newline="", encoding="utf-8") as f:
        rows = []
        for row in csv.DictReader(f):
            legacy = row["series_type"] == "legacy_adjusted"
            rows.append({
                "year": int(row["year"]),
                "legacyAdjustedFoodInsecurityPct": (
                    float(row["food_insecurity_pct"]) if legacy else None
                ),
                "foodInsecurityPct": (
                    None if legacy else float(row["food_insecurity_pct"])
                ),
                "veryLowFoodSecurityPct": (
                    None if legacy else float(row["very_low_food_security_pct"])
                ),
                "seriesType": row["series_type"],
            })
        return rows


def read_spm():
    with SPM_FILE.open(newline="", encoding="utf-8") as f:
        return [
            {
                "year": int(row["year"]),
                "povertyRatePct": float(row["spm_poverty_rate_pct"]),
                "sourceYearLabel": row["source_year_label"],
            }
            for row in csv.DictReader(f)
        ]


def read_preventable_mortality():
    with MORTALITY_FILE.open(newline="", encoding="utf-8") as f:
        return [
            {
                "year": int(row["year"]),
                "ratePer100000": float(row["preventable_mortality_per_100000"]),
            }
            for row in csv.DictReader(f)
        ]


def read_uninsured():
    with UNINSURED_FILE.open(newline="", encoding="utf-8") as f:
        return [
            {
                "year": int(row["year"]),
                "ratePct": float(row["uninsured_rate_pct"]),
                "populationMillions": float(row["uninsured_population_millions"]),
            }
            for row in csv.DictReader(f)
        ]


def read_fred_series(filename, column):
    with (SOURCE_DIR / filename).open(newline="", encoding="utf-8") as f:
        return [
            (datetime.strptime(row["observation_date"], "%Y-%m-%d"), float(row[column]))
            for row in csv.DictReader(f)
            if row[column] not in ("", ".")
        ]


def annual_means(series, minimum_year, maximum_year):
    grouped = defaultdict(list)
    for date, value in series:
        if minimum_year <= date.year <= maximum_year:
            grouped[date.year].append(value)
    return {
        year: sum(values) / len(values)
        for year, values in grouped.items()
        if len(values) == 12 or len(values) == 4
    }


def read_bls_cpi(filename):
    source = json.loads((SOURCE_DIR / filename).read_text(encoding="utf-8"))
    rows = []
    for item in source["data"]:
        period = item["period"]
        if period.startswith("M") and period != "M13" and item["value"] not in ("", "-", "."):
            rows.append((int(item["year"]), int(period[1:]), float(item["value"])))
    grouped = defaultdict(list)
    for year, month, value in rows:
        if BASE_YEAR <= year <= 2025:
            grouped[year].append((month, value))
    return {
        year: sum(value for _, value in sorted(values)) / len(values)
        for year, values in grouped.items()
        if len(values) == 12 or (year == 2025 and len(values) == 11)
    }


def read_financial_and_education():
    dpi = annual_means(
        read_fred_series("fred_real_disposable_personal_income_per_capita.csv", "A229RX0"),
        BASE_YEAR, 2025,
    )
    wages = annual_means(
        read_fred_series("fred_median_weekly_real_earnings.csv", "LES1252881600Q"),
        BASE_YEAR, 2025,
    )
    base_years = sorted(set(dpi) & set(wages))
    if BASE_YEAR not in base_years:
        raise ValueError("The 1995 baseline is missing from real income or wage data.")
    base_dpi = dpi[BASE_YEAR]
    base_wage = wages[BASE_YEAR]
    financial = []
    for year in base_years:
        financial.append({
            "year": year,
            "realDpiPerCapita": round(dpi[year], 2),
            "realDpiIndex": round(dpi[year] / base_dpi * 100, 2),
            "medianRealWeeklyEarnings": round(wages[year], 2),
            "realWeeklyWageIndex": round(wages[year] / base_wage * 100, 2),
        })

    debt_service = [
        {"date": date.strftime("%Y-%m-%d"), "year": date.year,
         "quarter": (date.month - 1) // 3 + 1, "ratePct": round(value, 3)}
        for date, value in read_fred_series("fred_household_debt_service_ratio.csv", "TDSP")
    ]
    debt_by_year = defaultdict(list)
    for row in debt_service:
        debt_by_year[row["year"]].append(row["ratePct"])

    tuition = read_bls_cpi("bls_cpi_college_tuition_raw.json")
    prices = read_bls_cpi("bls_cpi_all_items_raw.json")
    if BASE_YEAR not in tuition or BASE_YEAR not in prices:
        raise ValueError("The 1995 baseline is missing from the CPI source data.")
    education = []
    for year in sorted(set(tuition) & set(prices)):
        tuition_index = tuition[year] / tuition[BASE_YEAR] * 100
        all_items_index = prices[year] / prices[BASE_YEAR] * 100
        education.append({
            "year": year,
            "collegeTuitionIndex": round(tuition_index, 2),
            "allItemsCpiIndex": round(all_items_index, 2),
            "tuitionRelativeToCpiIndex": round(tuition_index / all_items_index * 100, 2),
        })

    FINANCIAL_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with FINANCIAL_OUTPUT.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["year", "real_dpi_per_capita", "real_dpi_index_1995_100", "median_real_weekly_earnings", "real_weekly_wage_index_1995_100", "household_debt_service_pct", "debt_service_quarters_available"])
        writer.writeheader()
        writer.writerows({
            "year": year,
            "real_dpi_per_capita": next((row["realDpiPerCapita"] for row in financial if row["year"] == year), ""),
            "real_dpi_index_1995_100": next((row["realDpiIndex"] for row in financial if row["year"] == year), ""),
            "median_real_weekly_earnings": next((row["medianRealWeeklyEarnings"] for row in financial if row["year"] == year), ""),
            "real_weekly_wage_index_1995_100": next((row["realWeeklyWageIndex"] for row in financial if row["year"] == year), ""),
            "household_debt_service_pct": round(sum(debt_by_year[year]) / len(debt_by_year[year]), 3) if debt_by_year[year] else "",
            "debt_service_quarters_available": len(debt_by_year[year]) or "",
        } for year in range(BASE_YEAR, 2027))
    return financial, debt_service, education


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

    financial, debt_service, education_prices = read_financial_and_education()

    payload = {
        "baselineYear": BASE_YEAR,
        "lastYear": years[-1],
        "homePriceMethod": "Annual mean of FHFA national monthly seasonally adjusted purchase-only HPI",
        "incomeUnit": "2025 dollars",
        "renterCountsNote": "Millions of renter households; rounded chart estimates from JCHS Figure 3. 2020 omitted by source.",
        "affordability": affordability,
        "renterCostBurden": read_renter_counts(),
        "foodSecurity": read_food_security(),
        "supplementalPovertyMeasure": read_spm(),
        "preventableMortality": read_preventable_mortality(),
        "uninsured": read_uninsured(),
        "financialPressure": financial,
        "householdDebtService": debt_service,
        "educationPrices": education_prices,
        "educationPricesNote": "College tuition CPI annual mean; October 2025 value is unavailable, so the 2025 mean uses the 11 available months.",
        "financialPressureNote": "Annual means rebased to 1995=100. Real DPI is aggregate disposable income divided by population, not median income. Real weekly earnings are BLS quarterly medians for full-time wage and salary workers; years require all four quarters.",
        "householdDebtServiceNote": "Quarterly Federal Reserve debt service ratio starts in 2005; methodology changed beginning 2024 Q2. 2026 contains two quarters.",
        "sources": [
            "FHFA House Price Index monthly purchase-only national series",
            "U.S. Census Bureau real median household income via FRED series MEHOINUSA672N",
            "Harvard Joint Center for Housing Studies, America's Rental Housing 2026, Figure 3",
            "USDA ERS household food security series and adjusted 1995–2000 legacy estimates",
            "U.S. Census Bureau Supplemental Poverty Measure Table 8, 2009–2025",
            "OECD Avoidable mortality dataset, U.S. preventable mortality, 2010–2023",
            "CDC/NCHS NHIS health insurance trend tables, under age 65, 1995–2025",
            "BEA real disposable personal income per capita via FRED, monthly",
            "BLS median real usual weekly earnings via FRED, quarterly",
            "Federal Reserve household debt service ratio via FRED, quarterly",
            "BLS CPI-U college tuition and fees and all-items indexes, monthly",
        ],
    }
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
