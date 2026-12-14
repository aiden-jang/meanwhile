import { cityLight, type CityName } from "./cityLight";
export type Paint = ReturnType<typeof cityPaint>;
export function cityPaint(city: CityName, hour: number, uid: string) {
  const tokyo = city === "tokyo",
    id = "mwCity" + String(uid).replace(/[^a-z0-9_-]/gi, "_");
  let z = tokyo ? 4446 : 9815;
  const r = () => (z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296,
    n = (a: number, b: number) => Math.floor(a + r() * (b - a + 1));
  const values = cityLight(city, hour);
  const dyn = (key: string, name: string) =>
      key + '="' + values[name] + '" data-ink="' + key + " " + name + '"',
    col = (v: string) =>
      v[0] === "#"
        ? 'fill="' + v + '"'
        : v[0] === "@"
          ? 'fill="url(#' + id + v.slice(1) + ')"'
          : dyn("fill", v),
    alpha = (v: string) => dyn("opacity", v);
  let s =
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 800 800" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" data-city="' +
    (tokyo ? "tokyo" : "ny") +
    '" aria-hidden="true" focusable="false" style="display:block;overflow:hidden">';
  const start = (name: string, attr = "") =>
      (s += "<g" + (name ? ' id="' + id + name + '"' : "") + " " + attr + ">"),
    end = () => (s += "</g>");
  const path = (d: string, v: string, o = 1, attr = "") => {
    if (d) s += '<path d="' + d + '" ' + col(v) + ' opacity="' + o + '" ' + attr + "/>";
  };
  const line = (d: string, color: string, w: number, o = 1, attr = "") => {
    if (d)
      s +=
        '<path fill="none" d="' +
        d +
        '" ' +
        (color[0] === "#"
          ? 'stroke="' + color + '"'
          : color[0] === "@"
            ? 'stroke="url(#' + id + color.slice(1) + ')"'
            : dyn("stroke", color)) +
        ' stroke-width="' +
        w +
        '" opacity="' +
        o +
        '" ' +
        attr +
        "/>";
  };
  const glow = (x: number, y: number, a: number, b: number, v: string, o = 1) =>
    (s +=
      '<ellipse cx="' +
      x +
      '" cy="' +
      y +
      '" rx="' +
      a +
      '" ry="' +
      b +
      '" ' +
      col(v) +
      ' opacity="' +
      o +
      '"/>');
  const reflect = (name: string, transform = "", opacity = 1) =>
    (s +=
      '<use href="#' +
      id +
      name +
      '" xlink:href="#' +
      id +
      name +
      '" transform="' +
      transform +
      '" opacity="' +
      opacity +
      '"/>');
  const vert = (name: string, stops: [number, string, number?][], xy = 'x2="0" y2="1"', radial = false) => {
    const kind = radial ? "radialGradient" : "linearGradient";
    s +=
      "<" +
      kind +
      ' id="' +
      id +
      name +
      '" ' +
      xy +
      ">" +
      stops
        .map(
          ([at, v, o = 1]) =>
            '<stop offset="' +
            at +
            '" ' +
            (v[0] === "#" ? 'stop-color="' + v + '"' : dyn("stop-color", v)) +
            ' stop-opacity="' +
            o +
            '"/>',
        )
        .join("") +
      "</" +
      kind +
      ">";
  };
  s += "<defs>";
  vert("sky", [
    [0, "top"],
    [0.35, "high"],
    [0.74, "low"],
    [0.95, "horizon"],
    [1, "mist"],
  ]);
  vert("fog", [
    [0, "horizon", 0],
    [1, "horizon", 0.5],
  ]);
  vert("edge", [
    [0, "glass"],
    [0.46, "wall"],
    [0.99, "base"],
  ]);
  vert("shadow", [
    [0, "wall"],
    [1, "base"],
  ]);
  vert("glass", [
    [0, "rim", 0.97],
    [0.29, "glass"],
    [0.6, "wall"],
    [1, "base"],
  ]);
  vert("river", [
    [0, "water"],
    [0.18, "water"],
    [0.82, "deep"],
    [1, "base"],
  ]);
  vert("base", [
    [0, "#010816", 0],
    [1, "#010512", 0.6],
  ]);
  vert("fall", [
    [0, "#001226", 0],
    [0.51, "deep", 0.38],
    [1, "deep", 1],
  ]);
  vert("white", [
    [0, "#fffef1"],
    [1, "#ffc799"],
  ]);
  for (const [name, color] of [
    ["warm", "#ffa962"],
    ["ivory", "#fff5bb"],
    ["blue", "#89dafa"],
    ["red", "#ff523c"],
    ["orange", "#ff7431"],
    ["aura", "rim"],
    ["purple", "#a69fe5"],
  ])
    vert(
      name,
      [
        [0, color, 1],
        [0.3, color, 0.48],
        [0.68, color, 0.1],
        [1, color, 0],
      ],
      "",
      true,
    );
  vert(
    "dim",
    [
      [0, "#000610", 0],
      [0.52, "#000818", 0],
      [1, "#00051b", 0.48],
    ],
    "",
    true,
  );
  s +=
    '<pattern id="' +
    id +
    'grid" width="37" height="40" patternUnits="userSpaceOnUse"><path d="M0 1H37M0 6H37M0 11H37M0 16H37M0 21H37M0 26H37M0 31H37M0 36H37" stroke="#000617" opacity=".45"/><path d="M1 0V40M6 0V40M11 0V40M16 0V40M21 0V40M26 0V40M31 0V40M36 0V40" stroke="#b7def7" stroke-width=".35" opacity=".33"/></pattern>';
  for (let j = 0; j < 5; j++) {
    s += '<pattern id="' + id + "tiles" + j + '" width="63" height="103" patternUnits="userSpaceOnUse">';
    const a = ["", "", "", ""];
    for (let y = 0; y < 102; y += 5)
      for (let x = 0; x < 61; x += 4) {
        if (r() > (j === 2 ? 0.38 : 0.61)) a[n(0, 3)] += "M" + x + " " + y + "h" + (r() < 0.7 ? 2 : 3);
      }
    [j % 2 ? "#b8dafe" : "#ffc283", "#eef6fc", "#f9e3af", "#98bcf1"].forEach((v, i) =>
      line(a[i], v, 1.6, [0.97, 0.66, 0.8, 0.25][i]),
    );
    s += "</pattern>";
  }
  s += '<clipPath id="' + id + 'pool"><path d="M0 556H800V800H0Z"/></clipPath></defs>';
  s +=
    "<style>@keyframes " +
    id +
    "ship{from{transform:translateX(-68px)}to{transform:translateX(92px)}}@keyframes " +
    id +
    "stars{0%,100%{opacity:.38}50%{opacity:.91}}@keyframes " +
    id +
    "water{from{transform:translateX(-3px);opacity:.25}to{transform:translateX(3px);opacity:.84}}@media(prefers-reduced-motion:no-preference){." +
    id +
    "boat{animation:" +
    id +
    "ship 95s linear infinite alternate}." +
    id +
    "twinkle{animation:" +
    id +
    "stars 5s ease-in-out infinite}." +
    id +
    "wave{animation:" +
    id +
    "water 3.75s ease-in-out infinite alternate}}</style>";
  function tower(x: number, y: number, w: number, h: number, kind: string, texture = "@tiles1", sky = 0.88) {
    const d = "M" + x + " " + y + "h" + w + "v" + h + "h-" + w + "Z";
    path(d, kind);
    path(d, "@grid", 0.94);
    path("M" + (x + w * 0.63) + " " + y + "H" + (x + w) + "v" + h + "h-" + w * 0.37 + "Z", "#071223", 0.4);
    line("M" + x + " " + (y + h) + "V" + y + "h" + w, "rim", 1, sky);
    start("", alpha("dark"));
    path(d, texture, sky);
    end();
  }
  function nightLamp(x: number, y: number, radius: number, color = "@red") {
    start("", alpha("dark"));
    glow(x, y, radius, radius, color, 0.73);
    glow(x, y, 1.1, 1.1, "#fffceb");
    end();
  }

  return {
    start,
    end,
    alpha,
    dyn,
    r,
    n,
    glow,
    line,
    path,
    reflect,
    tokyo,
    tower,
    nightLamp,
    id,
    finish: () => s + "</svg>",
  };
}
