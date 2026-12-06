#!/usr/bin/env python3
"""Drop CSV rows with no letters; write stripped_<filename> next to the input.

Rows that only contain numbers, dashes, dots, commas, spaces, etc. are removed.
A row is kept if any cell has at least one letter (a-z / A-Z).
"""

import argparse
import csv
import re
from pathlib import Path

HAS_LETTER = re.compile(r"[A-Za-z]")


def row_has_letter(row: list[str]) -> bool:
    return any(HAS_LETTER.search(cell) for cell in row)


def strip_csv(input_path: Path, output_path: Path | None = None) -> Path:
    input_path = input_path.resolve()
    if output_path is None:
        output_path = input_path.with_name(f"stripped_{input_path.name}")

    with input_path.open(newline="", encoding="utf-8-sig") as src:
        reader = csv.reader(src)
        rows = [row for row in reader if row_has_letter(row)]

    with output_path.open("w", newline="", encoding="utf-8") as dst:
        writer = csv.writer(dst)
        writer.writerows(rows)

    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description=(
            "Remove CSV rows that contain no letters "
            "(numbers, dashes, dots alone are dropped)."
        )
    )
    parser.add_argument("csv_file", type=Path, help="Path to the input CSV file")
    args = parser.parse_args()

    if not args.csv_file.is_file():
        raise SystemExit(f"File not found: {args.csv_file}")

    out = strip_csv(args.csv_file)
    print(f"Wrote {out}")


if __name__ == "__main__":
    main()
