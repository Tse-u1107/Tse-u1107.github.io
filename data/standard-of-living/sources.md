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

## Household food insecurity

- **Source workbooks:** `source/usda_food_security_trends_2001_2024.xlsx`, from the USDA ERS [food security trends workbook](https://ers.usda.gov/media/6990/trends.xlsx); and the adjusted early estimates in USDA ERS, [Household Food Security in the United States, 2000](https://www.ers.usda.gov/publications/46605), Figure 1.
- **Dataset:** `food/food_insecurity_households_1995_2024.csv`.
- **Processing:** `process/extract_food_poverty_inputs.py` extracts the annual USDA workbook rates and transcribes the report's approximate adjusted legacy estimates for 1995–2000 from Figure 1. `process/build_climax_data.py` formats these for the visualization.
- **Measure:** Share of households reporting food insecurity; for 2001–2024, the file also includes USDA's “very low food security” rate. This is a household measure, not a count of people who were hungry.
- **Comparability:** ERS says the 1995–2000 Figure 1 estimates were adjusted for comparability across those years. They use the legacy survey design; the current ERS annual trends workbook begins in 2001. Section 4 draws a visible break and does not join the two periods. The early adjusted values are approximate readings from the figure and rounded to one decimal place.

## Supplemental Poverty Measure

- **Source workbook:** `source/census_table_8_spm_hist_2009_2025.xlsx`, U.S. Census Bureau [Poverty in the United States: 2025, Table 8](https://www.census.gov/library/publications/2026/demo/p60-290.html), direct [Table 8 workbook](https://www2.census.gov/programs-surveys/demo/tables/p60/290/table_8_spm_hist.xlsx).
- **Dataset:** `poverty/supplemental_poverty_measure_2009_2025.csv`.
- **Processing:** `process/extract_food_poverty_inputs.py` selects the “ALL RACES” / “All People” percentage column and uses the updated row when the table gives two estimates for one year. For 2013, that is the estimate from the redesigned-question subsample noted in Table 8. `process/build_climax_data.py` carries the annual rates into the visualization data.
- **Measure:** Percent of people below the Supplemental Poverty Measure. Census describes SPM resources as an expanded after-tax, after-transfer measure: it adds noncash benefits and subtracts taxes and necessary expenses such as work, child care, and medical costs. SPM is distinct from the official poverty measure. For 2019–2024, use the updated historical estimates released after Census corrected the underlying BLS thresholds; see the [Census Bureau methodology update](https://www.census.gov/newsroom/press-releases/2026/statement-on-supplemental-poverty-measure.html).

## Preventable mortality

- **Dataset:** `health/oecd_preventable_mortality_2010_2023.csv`.
- **Source:** OECD, [Avoidable mortality dataset, version 1.1](https://data-explorer.oecd.org/vis?df%5Bag%5D=OECD.ELS.HD&df%5Bds%5D=dsDisseminateFinalDMZ&df%5Bid%5D=DSD_HEALTH_STAT%40DF_AM&df%5Bvs%5D=1.1&dq=USA.A.PREVM.DT_10P5HB._T._T._Z._Z.STANDARD._Z._Z._Z._Z&pd=2010%2C&to%5BTIME_PERIOD%5D=false&vw=tb); methodology in [Health at a Glance 2025: Avoidable mortality](https://www.oecd.org/en/publications/health-at-a-glance-2025_8f9e3f98-en/full-report/avoidable-mortality-preventable-and-treatable_e2e21c0b.html).
- **Measure:** Annual age-standardized preventable mortality rate per 100,000, U.S., 2010–2023. In the OECD/Eurostat definition, preventable causes are deaths before age 75 that are mainly avoidable through public health and primary prevention; the current list includes COVID-19. OECD standardizes to the 2015 OECD population.
- **Processing:** Annual values transcribed from the filtered OECD Data Explorer table and carried into `processed/climax.json` by `process/build_climax_data.py`.

## Uninsured population under age 65

- **Dataset:** `health/nhis_uninsured_under65_1995_2025.csv`.
- **Source:** CDC/National Center for Health Statistics, [Long-term trends in health insurance: Estimates from the National Health Interview Survey, United States, 1968–2025](https://www.cdc.gov/nchs/media/pdfs/2026/11/Trend-HealthInsurance1968-2025.pdf), Tables 1–2.
- **Measure:** Annual uninsured percentage and count (millions) for people younger than 65, 1995–2025. This series is not the all-ages Census CPS estimate.
- **Processing and comparability:** Values transcribed from the NCHS tables and carried into `processed/climax.json` by `process/build_climax_data.py`. NCHS notes that NHIS questionnaire changes may contribute to trend breaks; its present questionnaire design began in 2019, which is marked on the chart.

## Financial pressure

- **Source files:** `source/fred_real_disposable_personal_income_per_capita.csv`, `source/fred_median_weekly_real_earnings.csv`, and `source/fred_household_debt_service_ratio.csv`, downloaded from the linked FRED tables.
- **Real disposable income:** BEA, [Real Disposable Personal Income: Per Capita (A229RX0)](https://fred.stlouisfed.org/series/A229RX0), monthly, seasonally adjusted annual rate, chained 2017 dollars. This is total disposable personal income divided by population, not a median household measure.
- **Real wages:** BLS, [Median usual weekly real earnings for full-time wage and salary workers (LES1252881600Q)](https://fred.stlouisfed.org/series/LES1252881600Q), quarterly, seasonally adjusted, in 1982–84 CPI-adjusted dollars. It covers wage and salary workers age 16 and over, excludes self-employed workers, and is based on usual weekly earnings. Annual chart values average four quarterly medians. Because the source has no 2025 Q4 value, the indexed comparison ends in 2024 rather than using an incomplete year.
- **Household debt service:** Federal Reserve Board, [Household Debt Service Payments as a Percent of Disposable Personal Income (TDSP)](https://fred.stlouisfed.org/series/TDSP), quarterly and seasonally adjusted. The series available from the Fed begins in 2005; the Board introduced a credit-bureau-based method beginning in 2024 Q2. See the [methodology transition notice](https://www.federalreserve.gov/releases/housedebt/) and the [new-method description](https://www.federalreserve.gov/econres/notes/feds-notes/introducing-a-credit-bureau-based-measure-of-u-s-household-debt-service-20240904.html). The chart marks the method change; 2026 currently contains two quarters.
- **Processing:** `process/build_climax_data.py` calculates annual means, indexes per-capita disposable income and median weekly earnings to 1995 = 100, and carries quarterly debt-service observations into `processed/climax.json`. `processed/financial_pressure_1995_2026.csv` is a compact annual export; blanks indicate years where a particular series has no complete annual comparison.

## Education prices

- **Source files:** `source/bls_cpi_college_tuition_raw.json` and `source/bls_cpi_all_items_raw.json`, containing monthly BLS Public Data API v2 observations for CPI-U series `CUUR0000SEEB01` and `CUUR0000SA0`.
- **Source and measure:** BLS [college tuition CPI-U series CUUR0000SEEB01](https://data.bls.gov/timeseries/CUUR0000SEEB01), [all-items CPI-U series CUUR0000SA0](https://data.bls.gov/timeseries/CUUR0000SA0), and [college tuition and fixed fees CPI methodology](https://www.bls.gov/cpi/factsheets/college-tuition.htm). The tuition index covers eligible degree-program tuition and required fees; BLS adjusts selected observations for scholarships and grants. Room and board and textbooks are counted elsewhere in CPI. The series is a sampled price index, not average tuition, sticker price, or a student’s net bill.
- **Processing and comparability:** `process/build_climax_data.py` averages monthly CPI-U indexes by calendar year and rebases college tuition and all-items CPI to 1995 = 100. BLS did not collect CPI survey data for October 2025 during a lapse in appropriations, so the 2025 chart value averages the 11 available months; see the [BLS shutdown data notice](https://www.bls.gov/cpi/additional-resources/2025-federal-government-shutdown-impact-cpi.htm).

## Derived visualization data

- **Dataset:** `processed/climax.json`.
- **Processing:** `process/build_climax_data.py` computes annual mean FHFA HPI, rebases house prices and real median household income to 1995 = 100, and calculates a relative home-price-to-income index. It also carries the cited renter cost-burden counts, household food-security rates, SPM rates, health measures, financial pressure measures, and education prices through for plotting. The relative index compares the growth of nominal home prices with the growth of real median income; it is a broad national affordability indicator, not a mortgage payment or household-level burden measure.
