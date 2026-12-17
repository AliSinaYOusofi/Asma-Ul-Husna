"""Pack the HYG v4.1 bright stars for the Milky Way renderer."""

import csv
import hashlib
import math
import struct
import sys
from pathlib import Path

if len(sys.argv) != 2:
    raise SystemExit("Usage: python scripts/prepare_stars.py <hygdata_v41.csv>")
source = Path(sys.argv[1])
expected = "d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd"
if hashlib.sha256(source.read_bytes()).hexdigest() != expected:
    raise ValueError("Expected the original Astronexus HYG v4.1 CSV")

stars = []
with source.open(encoding="utf-8", newline="") as stream:
    for row in csv.DictReader(stream):
        mag = float(row["mag"])
        if row["id"] == "0" or mag > 6.5:  # Exclude the Sun and faint stars.
            continue
        # Use hours and degrees because HYG 119625 rounds rarad to three decimals.
        ra, dec = math.radians(float(row["ra"]) * 15), math.radians(float(row["dec"]))
        x, y, z = math.cos(ra) * math.cos(dec), math.sin(ra) * math.cos(dec), math.sin(dec)
        # Equatorial to Galactic, reordered for the panorama (right = decreasing longitude).
        right = -0.494109428 * x + 0.444829630 * y - 0.746982244 * z
        north = -0.867666149 * x - 0.198076373 * y + 0.455983776 * z
        core = -0.054875560 * x - 0.873437090 * y - 0.483835016 * z
        direction = [round(v * 32767) for v in (right, north, core)]
        bv = round(float(row["ci"]) * 1000) if row["ci"] else -32768
        stars.append((*direction, round(mag * 100), bv))

stars.sort(key=lambda star: star[3])  # A shorter draw still includes the brightest stars.
output = Path(__file__).resolve().parents[1] / "public/assets/environments/milky-way/stars.bin"
output.write_bytes(b"".join(struct.pack("<5h", *star) for star in stars))
print(f"{len(stars)} stars, {output.stat().st_size} bytes")
