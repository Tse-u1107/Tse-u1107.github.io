#!/usr/bin/env python3
"""Combine downloaded national QCEW quarterly CSVs without altering fields."""

from __future__ import annotations

import argparse
import csv
import re
from pathlib import Path


HERE = Path(__file__).resolve().parent
DEFAULT_INPUT_DIR = HERE / "qcew" / "quarterly"
DEFAULT_OUTPUT = HERE / "processed" / "qcew_national_quarterly.csv"
FILENAME = re.compile(r"qcew_national_(\d{4})_q([1-4])\.csv$")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, default=DEFAULT_INPUT_DIR)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    inputs = sorted(
        (path for path in args.input_dir.glob("qcew_national_*_q*.csv") if FILENAME.fullmatch(path.name)),
        key=lambda path: tuple(map(int, FILENAME.fullmatch(path.name).groups())),
    )
    if not inputs:
        raise SystemExit(f"No QCEW quarterly CSV files found in {args.input_dir}")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    expected_header: list[str] | None = None
    with args.output.open("w", encoding="utf-8", newline="") as destination:
        writer = None
        for path in inputs:
            with path.open("r", encoding="utf-8-sig", newline="") as source:
                reader = csv.reader(source)
                header = next(reader, None)
                if header is None:
                    continue
                if expected_header is None:
                    expected_header = header
                    writer = csv.writer(destination)
                    writer.writerow(header)
                elif header != expected_header:
                    raise ValueError(f"Unexpected QCEW columns in {path}")
                assert writer is not None
                writer.writerows(reader)

    print(f"Combined {len(inputs)} QCEW quarter files into {args.output}")


if __name__ == "__main__":
    main()
