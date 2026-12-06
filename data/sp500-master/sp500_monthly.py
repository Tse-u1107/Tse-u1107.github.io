#!/usr/bin/env python3
"""Reduce daily S&P 500 membership snapshots to month starts and changes."""

import argparse
import csv
from datetime import date
from pathlib import Path
from typing import Iterable, TextIO


DEFAULT_INPUT = Path(__file__).with_name("S&P 500 Historical Components & Changes (Updated).csv")
DEFAULT_OUTPUT = Path(__file__).with_name("S&P 500 Historical Components & Changes (Monthly).csv")


def selected_rows(source: TextIO) -> Iterable[dict[str, str]]:
    """Yield the first row in each month and rows where membership changes."""
    reader = csv.DictReader(source)
    if reader.fieldnames is None or not {"date", "tickers"}.issubset(reader.fieldnames):
        raise ValueError("Input CSV must contain 'date' and 'tickers' columns")

    previous_tickers: frozenset[str] | None = None
    previous_date: date | None = None
    previous_month: tuple[int, int] | None = None

    for line_number, row in enumerate(reader, start=2):
        try:
            row_date = date.fromisoformat(row["date"].strip())
        except (AttributeError, ValueError) as exc:
            raise ValueError(f"Invalid ISO date on CSV line {line_number}: {row.get('date')!r}") from exc

        if previous_date is not None and row_date <= previous_date:
            raise ValueError(f"Dates must be strictly increasing (CSV line {line_number})")

        tickers = row["tickers"]
        current_tickers = frozenset(ticker.strip() for ticker in tickers.split(",") if ticker.strip())
        current_month = (row_date.year, row_date.month)

        if current_month != previous_month or current_tickers != previous_tickers:
            added = sorted(current_tickers - previous_tickers) if previous_tickers is not None else []
            removed = sorted(previous_tickers - current_tickers) if previous_tickers is not None else []
            yield {
                "date": row_date.isoformat(),
                "tickers": tickers,
                "added": ",".join(added),
                "removed": ",".join(removed),
            }

        previous_date = row_date
        previous_month = current_month
        previous_tickers = current_tickers


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Keep the first daily membership snapshot in each month and all membership changes."
    )
    parser.add_argument("input", nargs="?", type=Path, default=DEFAULT_INPUT, help="daily membership CSV")
    parser.add_argument("output", nargs="?", type=Path, default=DEFAULT_OUTPUT, help="output CSV")
    args = parser.parse_args()

    with args.input.open("r", newline="", encoding="utf-8-sig") as source:
        rows = list(selected_rows(source))

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", newline="", encoding="utf-8") as destination:
        writer = csv.DictWriter(destination, fieldnames=["date", "tickers", "added", "removed"])
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote {len(rows):,} rows to {args.output}")


if __name__ == "__main__":
    main()
