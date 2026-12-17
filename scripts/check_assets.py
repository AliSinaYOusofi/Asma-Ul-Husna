"""Audit the artwork, standalone previews, and Sky URLs using Python 3."""

import base64
import json
import math
import re
import xml.etree.ElementTree as ET
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
REFERENCE = ROOT / "reference" / "assets"
SVG = "{http://www.w3.org/2000/svg}"
NAME_IDS = set(range(1, 100))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_svg(path):
    root = ET.fromstring(path.read_bytes())
    require(root.tag == f"{SVG}svg", f"{path}: missing SVG root")
    view_box = root.get("viewBox", "")
    dimensions = [float(value) for value in re.split(r"[\s,]+", view_box.strip()) if value]
    require(
        len(dimensions) == 4 and all(map(math.isfinite, dimensions)) and min(dimensions[2:]) > 0,
        f"{path}: invalid viewBox",
    )
    return root


def check_collection(folder, dataset, archived_ids=()):
    rows = json.loads(dataset.read_bytes())
    require(len(rows) == 99 and {row["id"] for row in rows} == NAME_IDS, f"{dataset}: invalid IDs")
    expected = {f"{name_id:02}.svg" for name_id in NAME_IDS if name_id not in archived_ids}
    found = {path.name for path in folder.glob("*.svg")}
    require(found == expected, f"{folder}: missing {sorted(expected - found)}, extra {sorted(found - expected)}")

    for row in rows:
        asset_folder = dataset.parent if row["id"] in archived_ids else folder
        path = asset_folder / f"{row['id']:02}.svg"
        svg = read_svg(path)
        paths = [element.get("d") for element in svg.iter(f"{SVG}path")]
        expected_paths = row["paths"] if "paths" in row else [row["d"]]
        require(svg.get("viewBox") == row["viewBox"], f"{path}: viewBox differs from JSON")
        require(bool(paths) and all(paths) and paths == expected_paths, f"{path}: paths differ from JSON")
        if "arabic" in row:
            require(svg.findtext(f"{SVG}title") == row["arabic"], f"{path}: Arabic title differs from JSON")

    print(f"{folder.name}: 99 SVGs match their reference data")
    return rows


def check_sky():
    css = (ROOT / "features/environments/sky/Sky.module.css").read_text(encoding="utf-8")
    urls = set(re.findall(r'url\(\s*["\']?(/assets/environments/sky/[^)"\'\s]+)', css))
    directory = PUBLIC / "assets/environments/sky"
    reference_layers = {
        "arch.svg", "moon.svg", "sun.svg", "mountains.svg",
        "clouds-far.svg", "clouds-middle.svg", "clouds-near.svg",
    }
    svg_files = set(directory.glob("*.svg"))
    webp_files = set(directory.glob("*.webp"))
    require(reference_layers <= {path.name for path in svg_files}, "Sky's original SVGs are missing")
    active_files = {path for path in svg_files | webp_files if path.name not in reference_layers}
    expected = {f"/{path.relative_to(PUBLIC).as_posix()}" for path in active_files}
    require(urls and urls == expected, f"Unmatched Sky assets or URLs: {sorted(urls ^ expected)}")
    for file in svg_files:
        read_svg(file)
    for file in webp_files:
        riff = file.read_bytes()
        require(riff[:4] == b"RIFF" and riff[8:12] == b"WEBP" and int.from_bytes(riff[4:8], "little") + 8 == len(riff),
                f"{file}: invalid WebP container")

    preview = (REFERENCE / "sky/Preview.html").read_text(encoding="utf-8")
    embedded = re.findall(r"data:image/svg\+xml;base64,([A-Za-z0-9+/=]+)", preview)
    require(bool(embedded), "Sky preview has no embedded SVG layers")
    for layer in embedded:
        root = ET.fromstring(base64.b64decode(layer, validate=True))
        require(root.tag == f"{SVG}svg", "Sky preview contains an invalid SVG layer")
    print(f"Sky: {len(active_files)} active layers, {len(reference_layers)} reference SVGs, and {len(embedded)} embedded preview layers")


def main():
    for asset_folder, reference_folder in (("lateef", "Lateef"), ("scheherazade", "ScheherazadeNew")):
        folder = PUBLIC / "assets/names" / asset_folder
        check_collection(folder, REFERENCE / "readable" / reference_folder / "paths.json", archived_ids=(80,))
        require("SIL OPEN FONT LICENSE" in (folder / "OFL.txt").read_text(encoding="utf-8-sig"),
                f"{folder}: SIL Open Font License missing")

    calligraphy = REFERENCE / "hadysylmy"
    rows = check_collection(calligraphy / "names", calligraphy / "paths.json")
    demo = (calligraphy / "preview.html").read_text(encoding="utf-8")
    start = re.search(r"\bconst data\s*=\s*(?=\[)", demo)
    require(start is not None, "Hadysylmy preview has no embedded catalog")
    require(json.JSONDecoder().raw_decode(demo[start.end():])[0] == rows, "Hadysylmy preview catalog differs from JSON")
    check_sky()


if __name__ == "__main__":
    main()
