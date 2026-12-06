# Missing data and coverage limits

- **No extra CES series are missing for the requested mapping:** all 30 series
  IDs (10 groups × employment, hourly earnings, and weekly earnings) were found
  in `raw/ce.data.0.AllCESSeries`.
- **Agric and Other have no matching group** in the supplied CES mapping, so
  those two French industries have no labor line or labor comparison value.
- **Hourly and weekly earnings are unavailable before 2007** when using
  complete-year averages. The selected CES series begin in March 2006, so 2006
  does not have 12 monthly observations. The chart leaves earlier earnings
  blank and uses 2007 as the percent-change baseline for those measures.
- **The 47 matched French industries are represented by 10 BLS aggregates.**
  The chart now draws one line per BLS group. French industry selection
  highlights its mapped aggregate. This follows the supplied mapping; it is
  not industry-level BLS data. Distinct lines for every French industry would
  require detailed CES series plus an agreed SIC-to-NAICS concordance,
  especially for mixed categories such as Oil, Books, Softw, and Fun.
- **QCEW is not used in the UI.** Its raw national quarterly files currently
  cover 2014 Q1–2026 Q2 and are combined unchanged by `process_qcew.py`. Bringing
  QCEW into the chart would require a separate decision about NAICS aggregation
  and how to reconcile quarterly QCEW employment/wages with annual CES values.
