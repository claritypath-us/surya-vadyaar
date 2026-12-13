"""Build public/data/cities.json from GeoNames dumps (CC BY 4.0).

Usage:
    python -I scripts/build_cities.py cities15000.txt admin1CodesASCII.txt countryInfo.txt
"""

import json
import sys
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "public/data/cities.json"


def rows(path: str) -> list[list[str]]:
    """Return the tab-separated, non-comment rows of a GeoNames file."""
    text = Path(path).read_text(encoding="utf-8")
    return [line.split("\t") for line in text.split("\n") if line and not line.startswith("#")]


def main(cities: str, regions: str, countries: str) -> None:
    """Write the compact city list, most populous first."""
    region_names = {row[0]: row[1] for row in rows(regions)}
    country_names = {row[0]: row[4] for row in rows(countries)}
    zones: list[str] = []
    out = []
    for row in sorted(rows(cities), key=lambda r: -int(r[14] or 0)):
        zone = row[17]
        if not zone:
            continue
        if zone not in zones:
            zones.append(zone)
        out.append([
            row[2] or row[1],
            region_names.get(f"{row[8]}.{row[10]}", ""),
            country_names.get(row[8], row[8]),
            round(float(row[4]), 4),
            round(float(row[5]), 4),
            zones.index(zone),
        ])
    OUTPUT.write_text(json.dumps({"zones": zones, "cities": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(out)} cities")


if __name__ == "__main__":
    main(*sys.argv[1:4])
