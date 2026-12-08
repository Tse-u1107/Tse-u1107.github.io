#!/usr/bin/env python3
"""Extract cited USDA and Census tables into tidy CSV inputs for Section 4."""

import csv
import re
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / "source"
FOOD_OUTPUT = ROOT / "food" / "food_insecurity_households_1995_2024.csv"
SPM_OUTPUT = ROOT / "poverty" / "supplemental_poverty_measure_2009_2025.csv"
MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS = {"m": MAIN_NS}

# ERS's Figure 1 in Household Food Security in the United States, 2000.
# These are the adjusted legacy series, reported to one decimal place.
LEGACY_FOOD_INSECURITY = {
    1995: 10.3,
    1996: 10.4,
    1997: 8.7,
    1998: 10.0,
    1999: 8.7,
    2000: 9.1,
}


def column_name(cell_ref):
    return "".join(char for char in cell_ref if char.isalpha())


def workbook_rows(path):
    """Yield worksheet rows as {column: value} maps using only stdlib XML."""
    with ZipFile(path) as workbook:
        shared_strings = []
        if "xl/sharedStrings.xml" in workbook.namelist():
            strings = ET.fromstring(workbook.read("xl/sharedStrings.xml"))
            shared_strings = [
                "".join(node.text or "" for node in item.findall(".//m:t", NS))
                for item in strings.findall("m:si", NS)
            ]

        book = ET.fromstring(workbook.read("xl/workbook.xml"))
        relationships = ET.fromstring(workbook.read("xl/_rels/workbook.xml.rels"))
        targets = {item.attrib["Id"]: item.attrib["Target"] for item in relationships}
        sheet = book.find("m:sheets/m:sheet", NS)
        target = targets[sheet.attrib[f"{{{REL_NS}}}id"]]
        sheet_path = target if target.startswith("xl/") else f"xl/{target}"
        root = ET.fromstring(workbook.read(sheet_path))

        for row in root.findall(".//m:sheetData/m:row", NS):
            values = {}
            for cell in row.findall("m:c", NS):
                ref = cell.attrib.get("r", "")
                value = cell.find("m:v", NS)
                if value is None:
                    if cell.attrib.get("t") == "inlineStr":
                        value = cell.find("m:is/m:t", NS)
                    if value is None:
                        continue
                text = value.text or ""
                if cell.attrib.get("t") == "s":
                    text = shared_strings[int(text)]
                values[column_name(ref)] = text
            yield int(row.attrib["r"]), values


def extract_food_security():
    source = SOURCE_DIR / "usda_food_security_trends_2001_2024.xlsx"
    rows = []
    for year, rate in LEGACY_FOOD_INSECURITY.items():
        rows.append({
            "year": year,
            "food_insecurity_pct": rate,
            "very_low_food_security_pct": "",
            "series_type": "legacy_adjusted",
            "source_year_label": "USDA 2000 adjusted legacy estimate",
        })

    for row_number, values in workbook_rows(source):
        if row_number < 3 or not values.get("A", "").isdigit():
            continue
        rows.append({
            "year": int(values["A"]),
            "food_insecurity_pct": f"{float(values['B']):.1f}",
            "very_low_food_security_pct": f"{float(values['C']):.1f}",
            "series_type": "current_annual",
            "source_year_label": "USDA ERS trends workbook",
        })

    rows.sort(key=lambda row: row["year"])
    if [row["year"] for row in rows] != list(range(1995, 2025)):
        raise ValueError("Expected a continuous 1995–2024 food-security input series.")
    FOOD_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with FOOD_OUTPUT.open("w", newline="", encoding="utf-8") as output:
        writer = csv.DictWriter(output, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)


def extract_spm():
    source = SOURCE_DIR / "census_table_8_spm_hist_2009_2025.xlsx"
    rows = []
    in_all_races = False
    seen_years = set()
    for _row_number, values in workbook_rows(source):
        label = values.get("A", "").strip()
        if label == "ALL RACES":
            in_all_races = True
            continue
        if not in_all_races:
            continue
        match = re.match(r"^(20\d{2})", label)
        if not match:
            if label:
                break
            continue
        year = int(match.group(1))
        if year in seen_years:
            continue
        seen_years.add(year)
        rows.append({
            "year": year,
            "spm_poverty_rate_pct": f"{float(values['E']):.1f}",
            "source_year_label": label,
        })

    rows.sort(key=lambda row: row["year"])
    if [row["year"] for row in rows] != list(range(2009, 2026)):
        raise ValueError("Expected one ALL RACES SPM rate for every year, 2009–2025.")
    SPM_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with SPM_OUTPUT.open("w", newline="", encoding="utf-8") as output:
        writer = csv.DictWriter(output, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    extract_food_security()
    extract_spm()
