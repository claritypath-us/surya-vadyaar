"""Write Swiss Ephemeris reference values used to test the TypeScript engine.

Run with any Python that has pyswisseph, e.g. Kula's virtualenv:
    ../kula/.venv/bin/python scripts/make_fixtures.py
"""

import json
from pathlib import Path

import swisseph as swe

OUTPUT = Path(__file__).resolve().parents[1] / "src/lib/engine/fixtures.json"
# Arbitrary instants and places; no real person's birth data.
CASES = [
    (1925, 3, 9, 4.5, 13.0827, 80.2707),
    (1961, 11, 30, 18.25, 9.9252, 78.1198),
    (1987, 7, 4, 0.0, 40.7128, -74.006),
    (2001, 1, 15, 12.0, 51.5074, -0.1278),
    (2026, 8, 17, 0.5, 33.7488, -84.388),
    (2044, 5, 21, 21.75, -33.8688, 151.2093),
]
BODIES = {"Su": swe.SUN, "Mo": swe.MOON, "Ma": swe.MARS, "Me": swe.MERCURY,
          "Ju": swe.JUPITER, "Ve": swe.VENUS, "Sa": swe.SATURN, "Ra": swe.MEAN_NODE}


def reference(case: tuple[int, int, int, float, float, float]) -> dict:
    """Return sidereal (Lahiri) longitudes and the ascendant for one case."""
    year, month, day, hour, lat, lon = case
    jd = swe.julday(year, month, day, hour)
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    longitudes = {k: swe.calc_ut(jd, v, swe.FLG_SIDEREAL)[0][0] % 360 for k, v in BODIES.items()}
    longitudes["La"] = swe.houses_ex(jd, lat, lon, b"P", swe.FLG_SIDEREAL)[1][0] % 360
    instant = f"{year:04}-{month:02}-{day:02}T{int(hour):02}:{int(hour % 1 * 60):02}:00Z"
    return {"instant": instant, "lat": lat, "lon": lon, "longitudes": longitudes}


OUTPUT.write_text(json.dumps([reference(case) for case in CASES], indent=1) + "\n")
