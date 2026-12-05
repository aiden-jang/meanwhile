"""Rasterize the closed continental polygons shipped with the GPlates reconstruction."""

import json
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageDraw

SOURCE = Path(__file__).resolve().parents[1] / "src/sources/observations/recordings"
OUTPUT = SOURCE / "plate-land"
WIDTH, HEIGHT = 2048, 1024


def land_mask(outlines):
    # GPlates splits rings at the date line. Signed crossings preserve both holes and overlaps.
    crossings = defaultdict(list)
    for ring in outlines:
        if ring[:2] != ring[-2:]:
            raise ValueError("Open continental outline")
        points = [((lon + 18000) * WIDTH / 36000, (9000 - lat) * HEIGHT / 18000)
                  for lon, lat in zip(ring[::2], ring[1::2])]
        for (x1, y1), (x2, y2) in zip(points, points[1:]):
            if y1 == y2:
                continue
            sign = 1 if y1 < y2 else -1
            low, high = sorted((y1, y2))
            for y in range(max(0, int(low + .5)), min(HEIGHT, int(high + .5))):
                x = x1 + (y + .5 - y1) * (x2 - x1) / (y2 - y1)
                crossings[y].append((x, sign))
    mask = Image.new("L", (WIDTH, HEIGHT))
    draw = ImageDraw.Draw(mask)
    for y, edges in crossings.items():
        last, winding = 0, 0
        for x, sign in sorted(edges):
            start, stop = int(last + .5), int(x + .5) - 1
            if winding and stop >= start:
                draw.line((start, y, stop, y), fill=255)
            winding += sign
            last = x
        assert winding == 0
    return mask.resize((WIDTH // 2, HEIGHT // 2), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    OUTPUT.mkdir(exist_ok=True)
    for frame in json.loads((SOURCE / "deep-time.json").read_text()):
        mask = land_mask(frame["outlines"])
        color = Image.new("RGBA", mask.size, "#809585")
        color.putalpha(mask.point(lambda value: round(value * 7 / 255) * 255 // 7))
        color.save(OUTPUT / f"{frame['age']}.webp", lossless=True, method=5)
