# Standard of living data sources

## Existing reference datasets in this folder

- **Dataset:** `consumer-price-index/CPIAUCSL.csv`.
- **Source:** U.S. Bureau of Labor Statistics, [Consumer Price Index for All Urban Consumers: All Items in U.S. City Average (CPIAUCSL)](https://fred.stlouisfed.org/series/CPIAUCSL), distributed by FRED. Monthly, seasonally adjusted CPI-U all-items index.
- **Use in Section 4:** Not used in the housing affordability chart; retained and documented as an existing cost-of-living reference dataset.

- **Dataset:** `poverty/PPAAUS00000A156NCEN.csv`.
- **Source:** U.S. Census Bureau, [Estimated Percent of People of All Ages in Poverty for United States (PPAAUS00000A156NCEN)](https://fred.stlouisfed.org/series/PPAAUS00000A156NCEN), distributed by FRED. Annual, not seasonally adjusted estimate.
- **Use in Section 4:** Not used in the housing affordability chart; retained and documented as an existing quality-of-life reference dataset.

## FHFA national house prices

- **Dataset:** `housing/hpi_master.csv` (existing source file; the analysis selects the United States monthly traditional purchase-only index, seasonally adjusted).
- **Source:** Federal Housing Finance Agency, [FHFA House Price Index datasets](https://www.fhfa.gov/data/hpi/datasets?tab=hpi-summary-table). FHFA describes the index as measuring changes in single-family home values and provides national monthly purchase-only indexes from January 1991 onward.
- **Use:** Annual mean of monthly seasonally adjusted national index observations. The chart rebases the series to 1995 = 100. HPI measures price changes, not the cost of an identical house in dollars.

## Real median household income

- **Dataset:** `census/real_median_household_income_1995_2025.csv`.
- **Source:** U.S. Census Bureau, [Income, Poverty and Health Insurance Coverage in the United States: 2025](https://www.census.gov/newsroom/press-releases/2026/income-poverty-health-insurance-coverage.html); annual series distributed by FRED as [Real Median Household Income in the United States (MEHOINUSA672N)](https://fred.stlouisfed.org/data/MEHOINUSA672N).
- **Use:** Annual median household income in 2025 dollars. The file contains the 1995–2025 values shown in the FRED source table. Census reports $87,460 for 2025. The visualization rebases the income series to 1995 = 100.

## Renter housing cost burden

- **Dataset:** `census/renter_cost_burden_2001_2024.csv`.
- **Source:** Harvard Joint Center for Housing Studies, [America's Rental Housing 2026, Figure 3](https://www.jchs.harvard.edu/sites/default/files/reports/files/Harvard_JCHS_Americas_Rental_Housing_2026.pdf), using tabulations of U.S. Census Bureau American Community Survey 1-year estimates.
- **Use:** Approximate annual counts, in millions, transcribed from the report's chart and rounded to 0.1 million. “Moderate” means spending 30–50% of income on rent and utilities; “severe” means spending more than 50%. The report omits 2020 because of pandemic data collection problems. Component sums may differ slightly from totals reported in the text because the chart components are rounded.
- **Reported context:** The report states that 22.7 million renter households were cost-burdened in 2024, about 49% of renters, and that the cost-burden rate increased 8.8 percentage points from 2001.

## Derived visualization data

- **Dataset:** `processed/climax.json`.
- **Processing:** `process/build_climax_data.py` computes annual mean FHFA HPI, rebases house prices and real median household income to 1995 = 100, and calculates a relative home-price-to-income index. It also carries the cited renter cost-burden counts through for plotting. The relative index compares the growth of nominal home prices with the growth of real median income; it is a broad national affordability indicator, not a mortgage payment or household-level burden measure.
