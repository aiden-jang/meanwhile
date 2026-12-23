import { RADIUS_SPHERE } from "./radii";
import { refineLand } from "./refineLand";
import earcut from "earcut";
import { feature } from "topojson-client";
import type { Topology, GeometryObject } from "topojson-specification";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import topology from "world-atlas/land-110m.json";
import { spanDeg, toVec3 } from "./sphere";

/* Natural Earth 110m, as a filled land mesh and a coastline stroke. See ARCHITECTURE.md#srcgeolandts. */

/** Ring edges longer than this get points inserted, so the coastline hugs the sphere. */
const DENSIFY_DEG = 1.5;

/**
 * Widest a triangle may be, in degrees of longitude, before it is split rather than subdivided. Ninety is a
 * margin rather than a measurement: a 200-degree triangle drew a wash and streaks, and nothing said 180.
 */
const MAX_TRI_SPAN_DEG = 90;

const RADIUS_COAST = 1.004;

type Ring = number[][];

/** Every landmass as a polygon: one outer ring, then any holes. `objects.land` mixes Polygon and
 * MultiPolygon, and both are flattened here so nothing downstream has to care which it was. */
export function rings(): Ring[][] {
  const topo = topology as unknown as Topology;
  const land = feature(topo, topo.objects.land as GeometryObject) as
    Feature<Polygon | MultiPolygon> | FeatureCollection<Polygon | MultiPolygon>;

  const features = land.type === "FeatureCollection" ? land.features : [land];
  const out: Ring[][] = [];
  for (const f of features) {
    if (f.geometry.type === "Polygon") out.push(f.geometry.coordinates as unknown as Ring[]);
    else for (const p of f.geometry.coordinates) out.push(p as unknown as Ring[]);
  }
  return out;
}

/**
 * Longitudes made continuous around a ring, so a landmass crossing the date line stays one shape. See
 * ARCHITECTURE.md#srcgeolandts.
 */
export function unwrap(ring: Ring): { ring: Ring; mean: number } {
  const out: Ring = [ring[0]!];
  let prev = ring[0]![0]!;
  let sum = prev;
  for (let i = 1; i < ring.length; i += 1) {
    let lon = ring[i]![0]!;
    // Nearest equivalent to the point before it, not the nearest to zero.
    while (lon - prev > 180) lon -= 360;
    while (lon - prev < -180) lon += 360;
    out.push([lon, ring[i]![1]!]);
    prev = lon;
    sum += lon;
  }
  return { ring: out, mean: sum / out.length };
}

/** Whole turns to add so a hole sits in the frame of the outline that contains it. See ARCHITECTURE.md#srcgeolandts. */
function reframe(mean: number, outlineMean: number): number {
  const turns = Math.round((outlineMean - mean) / 360);
  // Not `turns * 360` unguarded: that gives negative zero for the common case, which compares unequal.
  return turns === 0 ? 0 : turns * 360;
}

/**
 * Closes a ring that wraps the world instead of closing, by walking it round the pole. See
 * ARCHITECTURE.md#srcgeolandts.
 */
function closeAtPole(ring: Ring): Ring {
  const first = ring[0]!;
  const last = ring[ring.length - 1]!;
  if (Math.abs(last[0]! - first[0]!) <= 180) return ring;
  const pole = first[1]! < 0 ? -90 : 90;
  // Carrying on the way the ring was already travelling. Turning back folds the cap over the coast.
  const end = last[0]! > first[0]! ? 180 : -180;
  return [...ring, [end, last[1]!], [end, pole], [-end, pole]];
}

/** Whole turns to add so a ring's longitudes sit around the prime meridian rather than a turn away. */
export function recentre(mean: number): number {
  const turns = Math.round(mean / 360);
  // Not `-turns * 360`: that gives negative zero for the common case, which compares unequal.
  return turns === 0 ? 0 : -turns * 360;
}

/** Insert points until no edge exceeds `DENSIFY_DEG`, so a straight edge becomes a curved one. */
function densify(ring: Ring): Ring {
  const out: Ring = [];
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    out.push(a);
    const steps = Math.floor(spanDeg(a[0]!, a[1]!, b[0]!, b[1]!) / DENSIFY_DEG);
    for (let s = 1; s < steps; s += 1) {
      const t = s / steps;
      let d = b[0]! - a[0]!;
      if (d > 180) d -= 360;
      else if (d < -180) d += 360;
      out.push([a[0]! + d * t, a[1]! + (b[1]! - a[1]!) * t]);
    }
  }
  return out;
}

export interface LandGeometry {
  /** Shared vertices for the filled shell, already on the sphere. */
  position: Float32Array;
  /** Triangle indices into `position`. Indexed, because subdivision shares every midpoint between
   *  two triangles and a soup would store each one twice. */
  index: Uint32Array;
  /**
   * The longitude and latitude each vertex was triangulated in, per vertex.
   *
   * Never recover these from the sphere position with `atan2`: `densify` emits longitudes past 180, earcut
   * triangulates happily there, and atan2 folds 180.5 back to -179.5 so a two-degree triangle spans the world.
   */
  lonLat: Float32Array;
  /** How many triangles arrived wound the wrong way. Zero would mean the source became consistent. */
  flipped: number;
  /** How many triangles were bisected for being too wide to draw. Zero would mean no ring spans 180. */
  split: number;
  /** How many were repeated across the seam. Zero would mean no ring is drawn outside its own copy. */
  wrapped: number;
  /** Line segment pairs for the coastline stroke. */
  coast: Float32Array;
  /** Lon/lat for each coastline vertex, in the same order as `coast`. */
  coastLonLat: Float32Array;
  stats: {
    vertices: number;
    triangles: number;
    segments: number;
    /** Longest triangle edge left after subdivision, in degrees. */
    maxEdgeDeg: number;
    /** How far that edge chords inside the sphere, in radii. Now a fill-vs-coastline gap, not a hole. */
    maxPullIn: number;
  };
}

export function buildLand(): LandGeometry {
  const polygons = rings();
  const verts: number[] = [];
  const tris: number[] = [];
  const coast: number[] = [];
  const coastLonLat: number[] = [];

  for (const polygon of polygons) {
    const flat: number[] = [];
    const holes: number[] = [];
    const base = verts.length / 2;
    let outlineMean = 0;

    polygon.forEach((raw, ringIndex) => {
      // GeoJSON closes every ring by repeating the first point. earcut treats that as a degenerate
      // edge, so it comes off before triangulation and goes back on for the stroke.
      const un = unwrap(raw.slice(0, -1) as Ring);
      /*
       * Recentring asks where the polygon should sit; reframing asks where this ring sits relative to the
       * one containing it. A hole only ever has the second, and answering it with the first put the Caspian
       * a turn east of Eurasia.
       */
      const shift = ringIndex === 0 ? recentre(un.mean) : reframe(un.mean, outlineMean);
      if (ringIndex === 0) outlineMean = un.mean + shift;
      const moved = shift === 0 ? un.ring : un.ring.map(([lon, lat]) => [lon! + shift, lat!]);

      const sealed = closeAtPole(moved);
      const closed = densify(sealed);
      if (ringIndex > 0) holes.push(flat.length / 2);
      for (const [lon, lat] of closed) flat.push(lon!, lat!);

      // Built from the ring before the cap. The cap is triangulation, not geography: stroked, it draws a
      // line down the antimeridian where there is no coast.
      const outline = sealed === moved ? closed : densify(moved);
      for (let i = 0; i < outline.length; i += 1) {
        const a = outline[i]!;
        const b = outline[(i + 1) % outline.length]!;
        /*
         * Segments crossing the antimeridian are dropped, as the plate boundaries already drop theirs.
         * Flattened, such a segment is a line the full width of the world. The fragment-derivative trick
         * that catches spanning triangles cannot catch these: a 1px line has almost no derivative along it.
         */
        if (Math.abs(b[0]! - a[0]!) > 180) continue;
        coast.push(...toVec3(a[0]!, a[1]!, RADIUS_COAST), ...toVec3(b[0]!, b[1]!, RADIUS_COAST));
        coastLonLat.push(a[0]!, a[1]!, b[0]!, b[1]!);
      }
    });

    const indices = earcut(flat, holes, 2);
    for (const i of indices) tris.push(base + i);
    for (const v of flat) verts.push(v);
  }

  /* Split wide triangles here, before anything subdivides them. See ARCHITECTURE.md#srcgeolandts. */
  const flatTris: number[] = [];
  let split = 0;
  const splitMids = new Map<number, number>();
  const lonOf = (v: number): number => verts[v * 2]!;
  /** Shared by pair, so two wide neighbours cut a common edge in the same place. */
  const bisect = (i: number, j: number): number => {
    const key = i < j ? i * 1e7 + j : j * 1e7 + i;
    const hit = splitMids.get(key);
    if (hit !== undefined) return hit;
    const idx = verts.length / 2;
    verts.push((verts[i * 2]! + verts[j * 2]!) / 2, (verts[i * 2 + 1]! + verts[j * 2 + 1]!) / 2);
    splitMids.set(key, idx);
    return idx;
  };

  // Depth is a backstop, not a budget: Antarctica's widest needs four levels and the cap is eight. It emits
  // rather than drops when it runs out, because a hole is the bug being fixed.
  const emit = (a: number, b: number, c: number, depth: number): void => {
    const lons = [lonOf(a), lonOf(b), lonOf(c)];
    if (Math.max(...lons) - Math.min(...lons) <= MAX_TRI_SPAN_DEG || depth === 0) {
      flatTris.push(a, b, c);
      return;
    }
    split += 1;
    const ab = Math.abs(lonOf(a) - lonOf(b));
    const bc = Math.abs(lonOf(b) - lonOf(c));
    const ca = Math.abs(lonOf(c) - lonOf(a));
    // Each child keeps the parent's winding, which the back-face cull below depends on.
    if (ab >= bc && ab >= ca) {
      const m = bisect(a, b);
      emit(a, m, c, depth - 1);
      emit(m, b, c, depth - 1);
    } else if (bc >= ca) {
      const m = bisect(b, c);
      emit(b, m, a, depth - 1);
      emit(m, c, a, depth - 1);
    } else {
      const m = bisect(c, a);
      emit(c, m, b, depth - 1);
      emit(m, a, b, depth - 1);
    }
  };

  for (let i = 0; i < tris.length; i += 3) emit(tris[i]!, tris[i + 1]!, tris[i + 2]!, 8);

  const { index, wrapped } = refineLand(verts, flatTris);

  const count = verts.length / 2;
  const position = new Float32Array(count * 3);
  for (let v = 0; v < count; v += 1) {
    const [x, y, z] = toVec3(verts[v * 2]!, verts[v * 2 + 1]!, RADIUS_SPHERE);
    position[v * 3] = x;
    position[v * 3 + 1] = y;
    position[v * 3 + 2] = z;
  }

  // Keep measuring the longest chord after refinement so atlas and triangulation changes remain visible.
  let maxEdgeDeg = 0;
  for (let t = 0; t < index.length; t += 3) {
    for (let e = 0; e < 3; e += 1) {
      const a = index[t + e]!;
      const b = index[t + ((e + 1) % 3)]!;
      const dx = Math.abs(verts[a * 2]! - verts[b * 2]!);
      const dy = Math.abs(verts[a * 2 + 1]! - verts[b * 2 + 1]!);
      if (dx + dy <= maxEdgeDeg) continue;
      const s = spanDeg(verts[a * 2]!, verts[a * 2 + 1]!, verts[b * 2]!, verts[b * 2 + 1]!);
      if (s > maxEdgeDeg) maxEdgeDeg = s;
    }
  }

  /* Every triangle wound so its face points away from the centre. See ARCHITECTURE.md#srcgeolandts. */
  const lonLat = new Float32Array(verts);
  let flipped = 0;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]! * 3;
    const b = index[i + 1]! * 3;
    const c = index[i + 2]! * 3;
    const ux = position[b]! - position[a]!;
    const uy = position[b + 1]! - position[a + 1]!;
    const uz = position[b + 2]! - position[a + 2]!;
    const vx = position[c]! - position[a]!;
    const vy = position[c + 1]! - position[a + 1]!;
    const vz = position[c + 2]! - position[a + 2]!;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    // The outward direction at a vertex on a unit sphere is the vertex itself.
    if (nx * position[a]! + ny * position[a + 1]! + nz * position[a + 2]! < 0) {
      const swap = index[i + 1]!;
      index[i + 1] = index[i + 2]!;
      index[i + 2] = swap;
      flipped += 1;
    }
  }

  return {
    position,
    index,
    lonLat,
    flipped,
    split,
    wrapped,
    coast: new Float32Array(coast),
    coastLonLat: new Float32Array(coastLonLat),
    stats: {
      vertices: count,
      triangles: index.length / 3,
      segments: coast.length / 6,
      maxEdgeDeg,
      maxPullIn: 1 - Math.cos((maxEdgeDeg / 2) * (Math.PI / 180)),
    },
  };
}
