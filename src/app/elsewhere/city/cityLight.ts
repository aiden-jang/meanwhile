export type CityName = "ny" | "tokyo";
const keys = "top high low horizon mist far wall glass base rim water deep".split(" ");
const tones: [number, string, number, number][] = [
  [0, "030917 0a1733 193864 936e71 22304c 152038 08152a 0b1e37 060e1e 425076 162741 041024", 1, 0],
  [4.5, "050c20 0f2141 3a537a c68680 4b475f 272840 12192e 1e3047 0b1226 6b677c 32405f 070f20", 0.99, 0],
  [5.75, "081737 254872 a38493 ffb389 896474 4a4259 252943 30415e 101b35 bc7e78 705460 0a1d36", 0.87, 0],
  [6.5, "102b52 596d9d ffa686 ffdfa0 d78e79 895565 48394b 4b4c68 17233a fdb589 b77972 173354", 0.64, 1],
  [7.5, "173b68 7da4c3 ffd0aa fff0c6 e1aa94 96767e 53495f 51637d 203551 ffd0a5 c39085 23416a", 0.25, 1],
  [10, "133f70 5698c6 b6d6e3 ffdfbe 91a7b6 617f9c 35526d 587a97 183554 c7d9de 85aec0 274b75", 0.02, 0.85],
  [14.75, "133d66 4d86bc b6d4e2 ffdcbe 8f97b2 60749a 394e71 5b7096 1f3456 c2d5ed 759bb9 1f4467", 0.04, 0.9],
  [16.8, "142d59 5b7ca6 e3b397 ffd798 cb907e 926779 523f56 535675 202940 fbc390 b88382 1a3359", 0.25, 1],
  [17.65, "10234a 465b87 f78969 ffd28b d07162 8f4a59 433047 4c4160 141d36 ff9a5c a65358 182544", 0.67, 1],
  [18.1, "0a1738 2b4677 bd606c ffaf69 9c4f5e 64394e 332642 373557 101732 f57c56 854653 0f1b38", 0.92, 0.65],
  [18.85, "060d27 182e5c 644574 fa7955 71435e 452e4d 201d39 263059 0b1330 cd5662 554268 081738", 1, 0],
  [19.8, "030918 101c3d 2a4976 b85e64 392e50 252244 101834 17284e 08142b 6a597e 273a5f 06122a", 1, 0],
  [22, "030917 0c1a39 203e62 996571 2a2d4b 1c2038 0c1732 14203e 08142a 495a76 172947 061125", 1, 0],
  [24, "030917 0a1733 193864 936e71 22304c 152038 08152a 0b1e37 060e1e 425076 162741 041024", 1, 0],
];
export function cityLight(city: CityName, hour: number) {
  const t = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 0,
    jp = city === "tokyo";

  const next = tones.findIndex((d) => d[0] > t),
    a = tones[next - 1],
    b = tones[next],
    p = (t - a[0]) / (b[0] - a[0]);
  const mix = (x: number, y: number, k = p) => x + (y - x) * k,
    lin = (x: string, y: string, k = p) =>
      "#" +
      [0, 2, 4]
        .map((i) =>
          Math.round(mix(parseInt(x.slice(i, i + 2), 16), parseInt(y.slice(i, i + 2), 16), k))
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
  const vals: Record<string, string | number> = {};
  const colors = b[1].split(" ");
  a[1].split(" ").forEach((v, i) => (vals[keys[i]] = lin(v, colors[i])));
  const dark = mix(a[2], b[2]),
    sun = mix(a[3], b[3]),
    sunT = Math.min(1, Math.max(0, (t - 6.05) / 12.25)),
    moonT = ((t + 6) % 24) / 12;
  const sx = jp ? 557 - 300 * sunT : 524 - 244 * sunT;
  const sy = 432 - 336 * Math.sin(sunT * Math.PI),
    high = Math.sin(sunT * Math.PI);
  const moonAngle = Math.min(1, Math.max(0, moonT)) * Math.PI;
  Object.assign(vals, {
    dark,
    sun,
    stars: Math.pow(dark, 3) * 0.84,
    bright: 1 - dark * 0.69,
    backlight: 0.1 + sun * 0.65,
    reflected: 0.2 + dark * 0.43,
    sunPose: "translate(" + sx.toFixed(1) + " " + sy.toFixed(1) + ")",
    shine: "translate(" + Math.round(sx) + " 556)",
    azimuth: "translate(" + Math.round(sx) + " " + Math.round(425 - high * 116) + ")",
    moonPose:
      "translate(" +
      Math.round((jp ? 202 : 545) + (jp ? 1 : -1) * 390 * moonT) +
      " " +
      Math.round(435 - 226 * Math.sin(moonAngle)) +
      ")",
    moon: Math.max(0, Math.min(1, Math.sin(moonAngle) * 4)) * (moonT > 1 ? 0 : 1) * dark,
    fuji: lin("505074", "afb6c7", 1 - dark),
  });
  return vals;
}
