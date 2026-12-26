import { describe, expect, it } from "vitest";
import { moonPosition } from "../../../geo/moon";
import { horizontal } from "../../../geo/nightWindow";
import { DEG } from "../../../geo/sphere";
import { gmstDeg } from "../../../geo/stars";
import stars from "../../../geo/stars.json";
import { sunElevation } from "../../../geo/sun";
import { exposure } from "./exposure";
import { catalogueTracks, poleCamera, trailDuration, trailSites } from "./projection";

for (const site of ["north", "south"] as const) {
  const place = trailSites[site];
  describe(place.city, () => {
    it("holds the entire four hours between 22:00 and 02:00 under a dark, moonless sky", () => {
      const time = new Intl.DateTimeFormat("en-GB", {
        timeZone: place.zone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      });
      expect(time.format(place.start)).toBe("22:00");
      expect(time.format(place.start + trailDuration)).toBe("02:00");
      for (let i = 0; i <= 24; i++) {
        const at = place.start + (trailDuration * i) / 24;
        expect(sunElevation(place.lon, place.lat, at)).toBeLessThan(-18);
        expect(horizontal(place, moonPosition(at)).altitude).toBeLessThan(-1);
      }
    });

    it("keeps the reference star near the pole and follows the apparent sidereal direction", () => {
      const { reference, camera, groups } = catalogueTracks(site, 390, 844, stars);
      expect(reference.radius).toBeGreaterThan(0);
      expect(reference.radius).toBe(Math.min(...groups.flat().map((track) => track.radius)));
      expect(camera.turn(-1)).toBeCloseTo(0, 10);
      expect(camera.turn(trailDuration) / DEG).toBeCloseTo(site === "north" ? -60.16427 : 60.16427, 4);
      expect(camera.turn(trailDuration * 2)).toBe(camera.turn(trailDuration));
      expect(camera.turn(trailDuration / 2) * 2).toBeCloseTo(camera.turn(trailDuration), 8);
    });

    it("keeps stars that enter the frame during the exposure", () => {
      const { camera, groups } = catalogueTracks(site, 390, 844, stars);
      const kept = new Set(groups.flat().map((t) => t.angle + ":" + t.radius));
      let entrants = 0;
      for (let i = 0; i < stars.length; i += 3) {
        const angle = camera.angle(stars[i]!);
        const radius = camera.radius(stars[i + 1]!);
        const visible = (turn: number) => {
          const x = camera.x + radius * Math.cos(angle + turn);
          const y = camera.y + radius * Math.sin(angle + turn);
          return x > 0 && x < 390 && y > 0 && y < 844 * 0.8;
        };
        if (visible(0) || !visible(camera.turn(trailDuration / 2))) continue;
        expect(kept.has(angle + ":" + radius)).toBe(true);
        entrants++;
      }
      expect(entrants).toBeGreaterThan(10);
    });

    it("deposits and removes the same light when scrubbing across saturated trails", () => {
      const width = 122,
        height = 131;
      const frame = { width, height, data: new Uint8ClampedArray(width * height * 4) };
      const sky = catalogueTracks(site, width, height, stars);
      const expose = exposure(frame, sky, 1);
      const middle = sky.camera.turn(0.61 * trailDuration);
      expose(middle);
      const half = frame.data.slice();
      expect(half.some((p, i) => i % 4 !== 3 && p === 255)).toBe(true);
      expose(sky.camera.turn(trailDuration));
      expose(middle);
      expect(frame.data.every((p, i) => i % 4 === 3 || p === half[i])).toBe(true);
      expose(0);
      expect(frame.data.every((p) => p === 0)).toBe(true);
      for (let i = 1; i <= 100; i++) expose((middle * i) / 100);
      expect(frame.data.every((p, i) => i % 4 === 3 || p === half[i])).toBe(true);
    });

    it("projects catalogued positions at the same altitude and bearing as the local sky", () => {
      const view = poleCamera(site, 1280, 800);
      const pole = Math.sign(place.lat);
      const phi = Math.abs(place.lat) * DEG;
      for (const elapsed of [0, 142_305, trailDuration]) {
        const at = place.start + elapsed;
        for (const ra of [0, 86.15, 220, 359.95]) {
          const dec = pole * 55;
          const point = horizontal(place, { lat: dec, lon: ra - gmstDeg(at) });
          const head = point.azimuth * DEG;
          const alt = point.altitude * DEG;
          const east = Math.cos(alt) * Math.sin(head);
          const north = Math.cos(alt) * Math.cos(head);
          const up = Math.sin(alt);
          const right = pole * east;
          const cameraUp = up * Math.cos(phi) - pole * north * Math.sin(phi);
          const front = up * Math.sin(phi) + pole * north * Math.cos(phi);
          const angle = view.angle(ra) + view.turn(elapsed);
          expect(view.radius(dec) * Math.cos(angle)).toBeCloseTo((view.scale * right) / (1 + front), 6);
          expect(view.radius(dec) * Math.sin(angle)).toBeCloseTo((-view.scale * cameraUp) / (1 + front), 6);
        }
      }
    });
  });
}
