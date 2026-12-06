#!/usr/bin/env python3
"""Split a Ken French industry-portfolios CSV into its data sections.

Works for any industry count (12, 49, …). Pass a file path, or select by count:

  python3 split_industry_portfolios.py --industries 12
  python3 split_industry_portfolios.py 12/12_Industry_Portfolios.csv

Section titles come from a nearby *_section_headers.csv when present; otherwise
they are auto-detected as lettered title lines followed by an industry header.
"""

from __future__ import annotations

import argparse
import csv
import re
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
HAS_LETTER = re.compile(r"[A-Za-z]")


def slugify(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", title.lower()).strip("_")


def resolve_input(industries: int | None, input_path: Path | None) -> Path:
    if input_path is not None:
        return input_path
    if industries is None:
        raise ValueError("Provide an input CSV path or --industries N")
    candidate = BASE_DIR / str(industries) / f"{industries}_Industry_Portfolios.csv"
    if not candidate.is_file():
        raise FileNotFoundError(f"Expected file not found: {candidate}")
    return candidate


def default_headers_path(input_path: Path) -> Path:
    return input_path.with_name(f"{input_path.stem}_section_headers.csv")


def is_industry_header(line: str) -> bool:
    """Header rows start with a blank date cell, then lettered industry names."""
    stripped = line.strip()
    if not stripped.startswith(","):
        return False
    cells = next(csv.reader([stripped]))
    names = [c.strip() for c in cells[1:] if c.strip()]
    return bool(names) and all(HAS_LETTER.search(name) for name in names)


def is_intro_prose(line: str) -> bool:
    lower = line.lower()
    return (
        line.endswith(".")
        or "database" in lower
        or "portfolios are" in lower
        or "missing data" in lower
        or "annual returns are" in lower
        or "it contains" in lower
    )


def load_section_titles(headers_path: Path) -> list[str]:
    """Pull section titles from a stripped section-headers reference file."""
    titles: list[str] = []
    for raw in headers_path.read_text(encoding="utf-8-sig").splitlines():
        line = raw.strip()
        if not line or line.startswith(",") or line.lower().startswith("copyright"):
            continue
        if is_intro_prose(line):
            continue
        if HAS_LETTER.search(line):
            titles.append(line)
    return titles


def find_section_starts(
    lines: list[str], titles: list[str] | None
) -> list[tuple[int, str]]:
    """Return (line_index, title) for each section start in the full CSV."""
    title_set = {t.casefold() for t in titles} if titles else None
    starts: list[tuple[int, str]] = []

    for index, raw in enumerate(lines):
        title = raw.strip()
        if not title or not HAS_LETTER.search(title):
            continue
        if title.startswith(",") or re.match(r"^\d", title):
            continue
        if title.lower().startswith("copyright") or is_intro_prose(title):
            continue

        if title_set is not None:
            if title.casefold() not in title_set:
                continue
        else:
            next_index = index + 1
            while next_index < len(lines) and not lines[next_index].strip():
                next_index += 1
            if next_index >= len(lines) or not is_industry_header(lines[next_index]):
                continue

        starts.append((index, title))

    return starts


def split_sections(
    input_path: Path,
    output_dir: Path,
    headers_path: Path | None = None,
) -> list[Path]:
    lines = input_path.read_text(encoding="utf-8-sig").splitlines()
    output_dir.mkdir(parents=True, exist_ok=True)

    titles = None
    if headers_path and headers_path.is_file():
        titles = load_section_titles(headers_path)
        if not titles:
            raise ValueError(f"No section titles found in {headers_path}")

    starts = find_section_starts(lines, titles)
    if not starts:
        raise ValueError(f"No data sections found in {input_path}")

    outputs: list[Path] = []
    for i, (start, title) in enumerate(starts):
        end = starts[i + 1][0] if i + 1 < len(starts) else len(lines)

        header_index = start + 1
        while header_index < end and not lines[header_index].strip():
            header_index += 1
        if header_index >= end or not is_industry_header(lines[header_index]):
            raise ValueError(f"Missing industry header after section: {title}")

        rows = [next(csv.reader([lines[header_index]]))]
        for data_index in range(header_index + 1, end):
            line = lines[data_index].strip()
            if not line or line.lower().startswith("copyright"):
                continue
            rows.append(next(csv.reader([lines[data_index]])))

        output_path = output_dir / f"{slugify(title)}.csv"
        with output_path.open("w", newline="", encoding="utf-8") as output_file:
            csv.writer(output_file).writerows(rows)
        outputs.append(output_path)

    return outputs


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "input",
        nargs="?",
        type=Path,
        help="path to an N_Industry_Portfolios.csv file",
    )
    parser.add_argument(
        "--industries",
        "-n",
        type=int,
        help="industry count shortcut, e.g. 12 or 49 (looks under ./N/)",
    )
    parser.add_argument(
        "--headers",
        type=Path,
        help="optional section-headers CSV (default: <stem>_section_headers.csv)",
    )
    parser.add_argument("--output-dir", type=Path, help="directory for the split CSV files")
    args = parser.parse_args()

    input_path = resolve_input(args.industries, args.input)
    if not input_path.is_file():
        raise SystemExit(f"File not found: {input_path}")

    output_dir = args.output_dir or input_path.parent / f"{input_path.stem}_sections"
    headers_path = args.headers or default_headers_path(input_path)
    if not headers_path.is_file():
        headers_path = None

    outputs = split_sections(input_path, output_dir, headers_path)
    print(f"Split {input_path.name} into {len(outputs)} sections -> {output_dir}")
    for path in outputs:
        print(f"- {path.name}")


if __name__ == "__main__":
    main()
