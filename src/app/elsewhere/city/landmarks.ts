import type { Paint } from "./cityPaint";
export function manhattan(paint: Paint) {
  const { line, glow, path, tower, nightLamp, start, alpha, end } = paint;
  // Empire State Building, viewed from the East River.
  const d =
    "M340 527V428H348V396H355V365H360V316H366V301H374V289H380V270H386V289H395V301H402V316H408V365H413V397H421V428H429V527Z";
  path(d, "@glass");
  path(d, "@grid", 0.74);
  path("M392 289V301H401V317H407V365H412V396H420V430H430V520H392Z", "#07102a", 0.48);
  line("M383 227V289", "wall", 2.1);
  line("M383 245V289", "rim", 1.3);
  path("M378 288V267H380V250H386V267H388V288Z", "glass");
  let vertical = "",
    cross = "";
  for (let j = 365; j <= 406; j += 5) vertical += "M" + j + " 321V510";
  for (let y = 328; y < 504; y += 12) cross += "M364 " + y + "H405";
  line(cross, "wall", 1.6);
  line(vertical, "base", 2.4, 0.76);
  line("M360 398V316H366V301H374V289H380V270H386M356 410V365H360M345 485V438H350V395H355", "rim", 1.55, 0.9);
  start("", alpha("dark"));
  path(d, "@tiles1", 0.75);
  glow(382, 302, 57, 45, "@warm", 0.47);
  glow(382, 296, 42, 34, "@ivory", 0.38);
  line("M375 289H393M368 301H400M361 317H407M378 267H388M381 253H385", "#fff6dc", 2.1);
  line(
    "M378 269V289M382 260V289M386 269V289M375 290V300M380 290V300M385 290V300M390 290V300M370 304V314M375 304V314M380 304V314M385 304V314M390 304V314M395 304V314",
    "#ffd299",
    2.5,
    0.93,
  );
  line("M361 318V362M368 318V362M385 318V362M404 318V362", "#ffce8a", 1.18, 0.57);
  end();
  nightLamp(383, 228, 7);
  nightLamp(382, 291, 14, "@warm");
  // Tapered crown of the Chrysler Building.
  tower(496, 412, 51, 113, "@edge", "@tiles4");
  tower(501, 384, 41, 137, "@glass", "@tiles0");
  line("M521 315V370", "glass", 1.25);
  const crown = "M501 391Q500 369 508 361Q511 347 521 327Q532 348 534 361Q542 369 542 391Z";
  path(crown, "@glass");
  path("M521 329Q534 357 535 368L541 385H521Z", "#12223d", 0.53);
  let arcs = "";
  for (let i = 0; i < 6; i++)
    arcs +=
      "M" +
      (501 + i * 2.5) +
      " " +
      (392 - i * 7) +
      "Q521 " +
      (351 - i * 6) +
      " " +
      (541 - i * 2.5) +
      " " +
      (392 - i * 7);
  line(arcs, "rim", 1.8, 0.88);
  start("", alpha("dark"));
  line(arcs, "#fff0c0", 1.7);
  glow(520, 364, 30, 35, "@ivory", 0.25);
  line("M503 394V410H540V394M498 414V441M546 414V441", "#ffe9aa", 1.6, 0.85);
  end();
  nightLamp(521, 315, 6);
  const corner = "M48 514V355L99 321V528Z";
  path(corner, "@glass");
  path(corner, "@grid");
  path("M82 332L99 321V513H82Z", "#050d25", 0.28);
  start("", alpha("dark"));
  path(corner, "@tiles0", 0.95);
  end();
  line("M48 355L99 321V497", "rim", 1.8);
  tower(104, 344, 28, 180, "@edge");
  tower(189, 369, 33, 133, "@glass", "@tiles0");
  tower(230, 351, 39, 168, "@edge", "@tiles2");
  tower(238, 334, 23, 29, "@shadow", "@tiles1");
  tower(595, 382, 29, 139, "@glass");
  tower(642, 347, 33, 177, "@glass", "@tiles1");
  tower(705, 303, 21, 213, "@glass", "@tiles4", 0.64);
  tower(747, 379, 39, 133, "@edge", "@tiles3");
  line("M250 312V337M716 298V303", "glass", 1);
  nightLamp(250, 310, 6);
}
export function tokyoTower(paint: Paint) {
  const { line, glow, path, nightLamp, start, alpha, end } = paint;
  // Tokyo Tower's open steel framework.
  const mid = 465;
  const x = (y: number) => Math.floor(3 + (y - 284) * 0.13 + Math.pow(Math.max(0, y - 390), 2) * 0.0023);
  let air = "",
    brace = "",
    metal = "",
    supports = "",
    ivory = "",
    decks = "";
  for (let y = 286; y < 491;) {
    const b = y + Math.max(8, Math.round(x(y) * 0.62)),
      u = x(y),
      v = x(b),
      l = mid - u,
      h = mid + u,
      l2 = mid - v,
      h2 = mid + v;
    const sides = "M" + l + " " + y + "L" + l2 + " " + b + "M" + h + " " + y + "L" + h2 + " " + b;
    metal += sides;
    if ((y >= 297 && y < 327) || (y >= 356 && y < 374) || (y >= 393 && y < 416)) ivory += sides;
    if (y < 445) {
      air += "M" + l + " " + y + "H" + h + "L" + h2 + " " + b + "H" + l2 + "Z";
      brace +=
        "M" +
        l +
        " " +
        y +
        "L" +
        h2 +
        " " +
        b +
        "M" +
        h +
        " " +
        y +
        "L" +
        l2 +
        " " +
        b +
        "M" +
        l +
        " " +
        y +
        "H" +
        h;
    } else {
      brace += "M" + l + " " + y + "L" + (l2 + 21) + " " + b + "M" + h + " " + y + "L" + (h2 - 21) + " " + b;
    }
    for (const sign of [-1, 1])
      supports +=
        "M" +
        (mid + sign * u) +
        " " +
        y +
        "L" +
        (mid + sign * v * 0.52) +
        " " +
        b +
        "M" +
        (mid + sign * u * 0.52) +
        " " +
        y +
        "L" +
        (mid + sign * v) +
        " " +
        b;
    y = b;
  }
  line("M465 219V264", "#693139", 2.5);
  line("M465 229V286", "#f6e5dc", 3);
  line("M465 228V286", "#ca4b32", 3.15, 1, 'stroke-dasharray="9 9"');
  line("M465 255V294", "#bc432c", 4.5);
  path(air, "#983b31", 0.57);
  line(metal, "#572a31", 5);
  line(metal, "#e25220", 3);
  line(brace, "#833636", 1.9);
  line(supports, "#ba4f31", 1.8);
  line(ivory, "#f3ddd1", 2.8);
  line("M407 502Q465 419 523 502", "#592e37", 6);
  line("M407 502Q465 419 523 502", "#e37643", 3);
  start("", alpha("dark"));
  glow(465, 378, 84, 204, "@orange", 0.58);
  glow(465, 345, 45, 151, "@red", 0.48);
  glow(465, 300, 24, 86, "@warm", 0.58);
  glow(465, 450, 80, 104, "@orange", 0.75);
  line(brace, "#ffce67", 1.6);
  line(metal, "#ffb437", 3.55);
  line(supports, "#ff7e23", 1.9);
  line(ivory, "#ffe9af", 1.65);
  line("M465 232V289", "#ffd695", 1.45);
  line("M408 500Q465 421 522 500", "#ffc453", 2.8);
  end();
  for (const [y, u, h] of [
    [306, 10, 9],
    [404, 29, 15],
    [421, 22, 5],
    [450, 35, 4],
  ]) {
    const l = mid - u;
    path("M" + l + " " + y + "h" + u * 2 + "l-2 " + h + "h-" + (u * 2 - 4) + "Z", "#492937");
    line("M" + l + " " + y + "h" + u * 2 + "M" + (l + 2) + " " + (y + h) + "h" + (u * 2 - 4), "#ffbd74", 2.6);
    decks += "M" + (l + 2) + " " + (y + Math.floor(h * 0.54)) + "h" + (u * 2 - 4);
    start("", alpha("dark"));
    glow(465, y, u * 2.7, h + 13, "@warm", 0.73);
    end();
  }
  line(decks, "#fff5bb", 3, 0.87, 'stroke-dasharray="3 1"');
  nightLamp(465, 219, 12);
  nightLamp(465, 273, 7);
  nightLamp(465, 308, 12, "@orange");
}

export function bridge(paint: Paint) {
  const { tokyo, line, path, nightLamp, start, alpha, end } = paint;
  if (tokyo) {
    line("M0 539Q430 521 800 538", "#112139", 7.7);
    let chords = "";
    for (let x = 124; x <= 680; x += 8) {
      const y = Math.round(524 - 67 * Math.pow((x - 402) / 278, 2));
      chords += "M" + x + " " + y + "V530";
    }
    line(chords, "#9bb4c5", 0.72, 0.91);
    for (const l of [122, 679]) {
      path("M" + l + " 562V453h6v109Z", "#8e9cad");
      path("M" + (l - 12) + " 561V453h6v108Z", "#394768");
      line("M" + (l - 9) + " 455h14M" + (l - 9) + " 479h14M" + (l - 9) + " 512h14", "#bdcddf", 4);
      line("M" + l + " 456v75", "#e8ead7", 1.6);
      nightLamp(l, 454, 11);
    }
    const rail = "M0 521L122 455Q402 592 679 455L800 520";
    line(rail, "#364863", 2.5);
    line(rail, "#ffffff", 1, 0.8);
    start("", alpha("dark"));
    line(rail, "#fffed0", 2.6, 0.92, 'stroke-dasharray="1 7"');
    line("M0 536Q430 519 800 534", "#a7d9ff", 1.8, 0.94, 'stroke-dasharray="7 8 4 12 10 21 14 3"');
    end();
  } else {
    const tracks = "M-12 462L196 484Q364 502 805 538",
      cable = "M-3 452L195 386Q470 554 748 476L800 494";
    line(tracks, "#030b1e", 7);
    line("M-11 460L196 482Q364 501 805 536", "glass", 1);
    let c = "";
    for (let t = 0; t < 1; t += 0.014) {
      const x = Math.round(195 + t * 553),
        y = Math.round(386 + 336 * t - 246 * t * t);
      c += "M" + x + " " + y + "V" + Math.round(484 + t * 49);
    }
    line(c, "#0a1322", 0.85, 0.82);
    line(cable, "#071322", 1.95);
    line("M-3 448L192 382Q468 550 746 472L800 491", "#050f21", 1.25);
    start("", alpha("dark"));
    line(cable, "#ffbd77", 2.1, 0.86, 'stroke-dasharray="1 14"');
    line(cable, "#ffce8e", 1.45, 1, 'stroke-dasharray="1 6"');
    line(tracks, "#ffda9a", 1.5, 0.95, 'stroke-dasharray="2 10 4 8 10 4 3 7"');
    end();
    for (const [x, y, k] of [
      [195, 383, 1.09],
      [746, 472, 0.54],
    ]) {
      start("", 'transform="translate(' + x + " " + y + ") scale(" + k + ')"');
      path(
        "M-26 167V0H-18V5H-3V0H4V5H18V0H26V167H18V43Q18 29 11 22Q4 29 4 43V167H-4V43Q-4 29-11 22Q-18 29-18 43V167Z",
        "#071321",
      );
      path("M-22 167V1H-19V8H18V1H22V21H-19V167Z", "@glass", 0.71);
      line("M-17 5H-3M4 5H20M-26 84H26", "rim", 1.5);
      line("M-21 90V129M-1 90V129M19 90V129", "#223451", 3);
      nightLamp(0, 3, 8);
      end();
    }
  }
}
