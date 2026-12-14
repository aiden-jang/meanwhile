import { cityPaint, type Paint } from "./cityPaint";
import type { CityName } from "./cityLight";
import { bridge, manhattan, tokyoTower } from "./landmarks";
function sky({ start, end, alpha, dyn, n, glow, line, path, tokyo, id }: Paint) {
  path("M0 0H800V555H0Z", "@sky");
  const stars = ["", "", ""];
  for (let i = 0; i < 227; i++) {
    const j = n(0, 2);
    stars[j] += "M" + n(0, 800) + " " + n(0, 412) + "h.2";
  }
  start("", alpha("stars"));
  stars.forEach((d, i) =>
    line(
      d,
      "#f0faff",
      [0.65, 1.1, 1.65][i],
      [0.38, 0.68, 0.91][i],
      'stroke-linecap="round"' + (i === 2 ? ' class="' + id + 'twinkle"' : ""),
    ),
  );
  end();
  start("", dyn("transform", "azimuth"));
  start("", alpha("backlight"));
  glow(0, 15, 484, 245, "@aura", 1);
  glow(0, 25, 339, 208, "@warm", 0.74);
  glow(0, 41, 183, 149, "@ivory", 0.77);
  end();
  end();
  start("", dyn("transform", "sunPose"));
  start("", alpha("sun"));
  glow(0, 0, 142, 142, "@warm", 0.78);
  glow(0, 0, 84, 84, "@ivory", 0.92);
  glow(0, 0, 28, 28, "@white");
  glow(0, 0, 27, 27, "#fff8d8", 0.94);
  end();
  end();
  start("", dyn("transform", "moonPose"));
  start("", alpha("moon"));
  glow(0, 0, 66, 66, "@blue", 0.38);
  glow(0, 0, 27, 27, "@ivory", 0.26);
  path("M-6-14A15 15 0 1 0 14 5A15 15 0 0 1-6-14", "#f4f0db");
  end();
  end();
  // Thin banks of clouds catch light from beneath.
  for (let b = 0; b < 4; b++) {
    const center = [123, 282, 380, 428][b],
      a = ["", "", ""];
    for (let i = 0; i < 26; i++) {
      const x = n(-75, 800),
        y = center + n(-29, 20) - Math.round(x * (b < 2 ? 0.078 : 0.045));
      const w = n(21, 176),
        f = n(1, 8);
      a[i % 3] +=
        "M" +
        x +
        " " +
        y +
        "q" +
        (w >> 2) +
        " -" +
        f +
        " " +
        w +
        " -" +
        (w >> 4) +
        "l-" +
        (w >> 2) +
        " " +
        Math.round(f * 0.57) +
        "z";
    }
    start("", alpha("bright"));
    a.forEach((d, i) => path(d, ["#ffe9ce", "rim", "#182750"][i], [0.096, 0.2, 0.091][i]));
    end();
  }
  if (tokyo) {
    const snow = "M18 478L95 436 152 402 194 366 228 340 247 339 261 343 299 379 368 423 432 452 540 500H3Z";
    path(snow, "fuji", 0.81);
    path("M95 436L152 402 228 340 237 340 193 384 208 379 160 407 177 402Z", "#293358", 0.49);
    path(
      "M169 387L228 340 247 339 261 343 308 385 277 368 297 388 267 370 272 380 249 367 259 379 235 360 228 371 226 363 197 383 211 366Z",
      "#ffeddc",
      0.81,
    );
    path("M237 342L215 368 222 365 192 387 201 374 192 376 229 340Z", "#405b89", 0.52);
    path(
      "M28 449L120 424 165 430 218 417 317 444 372 426 439 448 510 434 577 445 705 404 765 423 800 414V512H0Z",
      "far",
      0.63,
    );
    path("M0 340H800V487H0Z", "@fog", 0.64);
  }
}
export function skyline(city: CityName, hour: number, uid: string) {
  const paint = cityPaint(city, hour, uid);
  const { start, end, alpha, dyn, r, n, glow, line, path, reflect, tokyo, tower, nightLamp, id, finish } =
    paint;
  sky(paint);
  function mass(
    base: number,
    min: number,
    max: number,
    wMin: number,
    wMax: number,
    limit: (x: number) => number,
    layer: string,
    cuts: number,
  ) {
    const b = ["", "", "", "", ""];
    let rooftop = "",
      edge = "",
      aerial = "",
      rows = "",
      roofs = "",
      beacons = "";
    for (let x = -9; x < 800;) {
      const w = n(wMin, wMax),
        h = n(min, max);
      let y = base - h;
      const clamp = limit(x + w / 2);
      if (clamp) y = Math.max(y, clamp + n(0, 22));
      const step = n(2, 5),
        right = x + w,
        v = Math.floor(x + w * 0.64),
        j = n(0, 4);
      const d = "M" + x + " " + base + "V" + y + "h" + w + "V" + base + "Z";
      b[j] += d;
      if (w > 7 && r() > 0.25)
        rooftop += "M" + (x + 3) + " " + y + "v-" + step + "h" + Math.max(1, w - 7) + "v" + step + "Z";
      if (w > 7 && r() > 0.54) {
        const height = n(6, 22),
          cx = n(x + 2, right - 2);
        aerial += "M" + cx + " " + y + "v-" + height;
        if (h > 45) beacons += "M" + cx + " " + (y - height) + "h1";
      }
      if (w > 7) {
        edge += "M" + x + " " + y + "H" + right + "M" + (tokyo ? right : x) + " " + y + "V" + base;
        roofs += "M" + v + " " + y + "H" + right + "V" + base + "H" + v + "Z";
      }
      if (w > 22 && r() > 0.43)
        for (let i = y + 6; i < base; i += n(8, 14)) rows += "M" + x + " " + i + "h" + w;
      x += w + n(-2, 5);
    }
    path(b.join("") + rooftop, layer);
    line(aerial, layer, 0.9);
    path(roofs, "#020a22", 0.25);
    path(b.join(""), "@grid", cuts);
    line(rows, "#12233d", 1.45, 0.69);
    line(edge, "rim", 0.78, cuts * 0.7);
    start("", alpha("dark"));
    b.forEach((d, i) => path(d, "@tiles" + i, cuts * [0.97, 0.68, 0.72, 0.36, 0.87][i]));
    line(beacons, "#ff4938", 1.5, 0.88, 'stroke-linecap="round" class="' + id + 'twinkle"');
    end();
  }
  start("urban");
  path("M0 516H800V556H0Z", "wall");
  mass(500, 24, 96, 4, 15, () => (tokyo ? 431 : 373), "mist", 0.19);
  mass(
    521,
    46,
    144,
    6,
    22,
    (x) => (tokyo ? (x > 266 && x < 590 ? 416 : 396) : x > 290 && x < 577 ? 394 : 347),
    "far",
    0.36,
  );
  if (!tokyo) manhattan(paint);
  mass(
    537,
    51,
    tokyo ? 132 : 137,
    12,
    35,
    (x) => (tokyo ? (x > 356 && x < 540 ? 448 : 408) : x > 330 && x < 552 ? 409 : 384),
    "@edge",
    0.69,
  );
  if (tokyo) {
    tower(160, 387, 39, 145, "@edge", "@tiles0");
    tower(601, 375, 54, 152, "@edge", "@tiles1");
    tower(673, 399, 20, 130, "@glass", "@tiles2");
    tower(334, 402, 37, 137, "@shadow", "@tiles1");
    line("M349 376V404M357 388V404M613 361V375M633 356V375", "wall", 1.9);
    nightLamp(633, 358, 6);
    nightLamp(349, 377, 7);
    tokyoTower(paint);
  }
  mass(554, 37, 93, 13, 41, (x) => (tokyo && x > 383 && x < 545 ? 473 : 467), "@shadow", 1);
  const railing = "M0 548H800V561H0Z";
  path(railing, "base");
  start("", alpha("dark"));
  for (let x = 5; x < 800; x += n(16, 70)) {
    const w = n(7, 40);
    glow(x, 543, w * 1.5, w * 0.96, "@aura", 0.46);
    glow(x, 548, w, w * 0.37, r() > 0.6 ? "@blue" : "@warm", 0.57);
  }
  line("M0 548H800", "#ffe393", 1.7, 0.92, 'stroke-dasharray="2 6 3 9 8 4 1 4 1 6 2 12 6 4 7 6"');
  line("M0 551H800", "#aecbff", 1, 0.78, 'stroke-dasharray="2 6 14 7 2 18 4 12 5 21 9 7 10 12"');
  end();
  bridge(paint);
  end();
  path("M0 556H800V800H0Z", "@river");
  start("", 'clip-path="url(#' + id + 'pool)"');
  start("", alpha("reflected"));
  reflect("urban", "translate(0 1056.4) scale(1 -.9)", 0.72);
  end();
  path("M0 556H800V800H0Z", "@fall");
  let shade = "",
    peach = "",
    blue = "",
    cream = "",
    light = "",
    cross = "";
  for (let i = 0; i < 870; i++) {
    const y = n(557, 799),
      v = (y - 556) / 244,
      x = n(-30, 800),
      w = n(1, Math.round(3 + v * 71));
    const d = "M" + x + " " + y + "l" + w + " " + n(0, 1);
    if (i % 7 === 0) peach += d;
    else if (i % 4 === 0) blue += d;
    else shade += d;
  }
  start("", dyn("transform", "shine"));
  start("", alpha("sun"));
  glow(0, 35, 152, 127, "@warm", 0.39);
  glow(0, 6, 53, 134, "@ivory", 0.54);
  for (let i = 0; i < 176; i++) {
    const y = n(3, 170);
    cream += "M" + Math.round((r() - 0.5) * (60 + y * 0.71)) + " " + y + "h" + n(2, 19);
  }
  line(cream, "#ffe0a3", 1.4, 0.64);
  end();
  end();
  for (let j = 0; j < 43; j++) {
    const x = n(9, 791),
      height = n(20, 165);
    let d = "";
    for (let i = 0; i < 23; i++) {
      const y = Math.round(height * Math.pow(r(), 2));
      d += "M" + (x + n(-5, 5) - 3) + " " + (557 + y) + "h" + n(2, 12);
    }
    if (j % 3 === 0) cross += d;
    else light += d;
  }
  start("", alpha("dark"));
  line(cross, "#8ad7ff", 1.2, 0.49);
  line(light, "#ffbd71", 1.2, 0.6);
  end();
  line(peach, "rim", 1.1, 0.25);
  line(blue, "#b4e0fa", 0.9, 0.19);
  line(shade, "deep", 2.1, 0.67);
  start("", 'class="' + id + 'wave"');
  line(peach, "#ffeac6", 1.46, 0.27);
  line(blue, "#fdfaff", 1.1, 0.2);
  end();
  path("M0 558H800V800H0Z", "@base");
  start("", 'class="' + id + 'boat"');
  start("", 'transform="translate(' + (tokyo ? 241 : 545) + " " + (tokyo ? 609 : 593) + ')"');
  path("M-75 10L-18 3L-11 4Z", "#b1d0e6", 0.33);
  path("M-62 9L-14 3L-14 5Z", "#dceffa", 0.47);
  path("M-25-3H-16V-9H9V-4H25L18 3H-20Z", "#0a1827");
  path("M-17-9H12V-7H-17Z", "#d8d6ce");
  line("M-14-5H6", "#ffefc9", 1.9, 0.99, 'stroke-dasharray="3 1"');
  nightLamp(17, -2, 9, "@warm");
  end();
  end();
  end();
  path("M0 0H800V800H0Z", "@dim");

  return finish();
}
