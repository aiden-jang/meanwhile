"""Build the Ridgecrest field atlas from the USGS 3DEP TIFF and USGS measurement ZIP.

Run with the two downloaded files named in ridgecrest-study-provenance.json:
python3 tools/make-ridgecrest-study.py <3dep.tif> <survey.zip>
The committed fault archive and ALOS-2 raster supply the other two geographic layers.
"""
import csv
import hashlib
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageDraw

SOURCE = Path(__file__).resolve().parents[1] / "src/sources/earth-stories"
ASSETS = SOURCE / "assets"
META = json.loads((SOURCE / "ridgecrest-study-provenance.json").read_text())
WEST, SOUTH, EAST, NORTH = META["bounds"]
SITE_IDS = ["29269", "30360", "11374", "11261", "10714", "30377", "10674", "28767"]
NAMES = {"11374": "Communications wire", "10714": "Channel bed"}


def checked(path, source):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != META["inputs"][source]["sha256"]:
        raise ValueError(f"{source} differs from the recorded source revision")
    return io.BytesIO(raw)


def relief(elevation):
    height, width = elevation.shape
    dy, dx = np.gradient(elevation, 111000 * (NORTH - SOUTH) / height, 90300 * (EAST - WEST) / width)
    shade = (0.60 + dx * 0.72 - dy * 0.76) / np.sqrt(1 + dx * dx + dy * dy)
    light = np.clip(0.53 + (shade - 0.60) * 0.85 + (elevation - 900) / 9200, 0, 1)
    palette = [(84, 155, 216, 236, 249), (81, 143, 203, 224, 241), (68, 119, 169, 192, 221)]
    rgb = np.stack([np.interp(light, [0, .28, .54, .73, 1], ramp) for ramp in palette], axis=-1)
    slope = np.hypot(np.gradient(elevation, axis=1), np.gradient(elevation, axis=0))
    for interval, contrast, weight in [(100, .12, .55), (500, .14, .67)]:
        distance = np.abs((elevation + interval / 2) % interval - interval / 2) / (slope + .0001)
        rgb *= 1 - (contrast * np.clip(1 - distance / weight, 0, 1))[:, :, None]
    return Image.fromarray(np.uint8(np.clip(rgb, 0, 255)))


def make_images(path):
    terrain = relief(np.asarray(Image.open(checked(path, "dem")), dtype="float32"))
    width, height = terrain.size

    def pixel(lon, lat):
        return (lon - WEST) / (EAST - WEST) * width, (NORTH - lat) / (NORTH - SOUTH) * height

    field = terrain.copy()
    radar = Image.open(checked(ASSETS / "fault-insar.webp", "radar")).convert("RGBA")
    west, south, east, north = json.loads((SOURCE / "fault-radar.json").read_text())["bounds"]
    left, top = map(round, pixel(west, north))
    right, bottom = map(round, pixel(east, south))
    radar = radar.resize((right - left, bottom - top), Image.Resampling.LANCZOS)
    scan = terrain.copy()
    scan.paste(radar, (left, top), radar.getchannel("A"))
    archive = json.load(checked(SOURCE / "fault.json", "ruptures"))
    for event, field_ink, radar_ink in [(1, (25, 68, 69), (24, 57, 59)), (0, (150, 47, 25), (128, 41, 22))]:
        mask = Image.new("L", terrain.size)
        pen = ImageDraw.Draw(mask)
        for source_event, line in archive["lines"]:
            if source_event == event:
                pen.line([pixel(*point) for point in line], fill=255, width=4)
        field.paste(field_ink, mask=mask)
        scan.paste(radar_ink, mask=mask)
    field.save(ASSETS / "ridgecrest-topography.webp", quality=90, method=5)
    scan.save(ASSETS / "ridgecrest-radar.webp", quality=94, method=5)


def make_sites(path):
    with ZipFile(checked(path, "surveys")) as archive:
        name = next(n for n in archive.namelist() if n.endswith(".csv") and not n.startswith("__"))
        text = archive.read(name).decode("utf-8-sig")
    rows = {row["intid"]: row for row in csv.DictReader(io.StringIO(text))}
    sites = []
    for site_id in SITE_IDS:
        row = rows[site_id]
        sites.append(dict(
            id=site_id, name=NAMES.get(site_id, row["observed_feature"]),
            lon=float(row["longitude"]), lat=float(row["latitude"]),
            low=float(row["horiz_offset_min"]), value=float(row["horiz_offset_pref"]),
            high=float(row["horiz_offset_max"]), sense=row["sense"].split(" - ")[0].lower(),
            magnitude=row["source"], date=row["obs_date"][:10],
        ))
    data = dict(bounds=META["bounds"], sites=sites)
    (SOURCE / "ridgecrest-study.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    make_images(sys.argv[1])
    make_sites(sys.argv[2])
