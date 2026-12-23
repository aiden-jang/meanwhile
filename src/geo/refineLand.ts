import { spanDeg } from "./sphere";

// Three uniform passes keep the fill close to the globe. Cap the remaining long edges
// without introducing cracks between neighbours. See ARCHITECTURE.md#srcgeorefinelandts.
const MAX_EDGE_DEG = 4;
const SUBDIVISIONS = 3;

// Store each edge under its lower endpoint. A shared edge must reuse one midpoint,
// even when the neighbouring triangle visits it in the opposite direction.
function midpoints(verts: number[], edgeCount: number) {
  const base = verts.length / 2;
  const head = new Uint32Array(base);
  const other = new Uint32Array(edgeCount);
  const previous = new Uint32Array(edgeCount);
  return (i: number, j: number) => {
    const lo = Math.min(i, j),
      hi = Math.max(i, j);
    for (let link = head[lo]!; link; link = previous[link - 1]!) {
      if (other[link - 1] === hi) return base + link - 1;
    }
    const next = verts.length / 2;
    const edge = next - base;
    previous[edge] = head[lo]!;
    other[edge] = hi;
    head[lo] = edge + 1;
    // Longitude is already continuous across the seam. Folding the mean back would tear the map.
    verts.push((verts[i * 2]! + verts[j * 2]!) / 2, (verts[i * 2 + 1]! + verts[j * 2 + 1]!) / 2);
    return next;
  };
}
function quarters(verts: number[], tris: Uint32Array) {
  const mid = midpoints(verts, tris.length);
  const out = new Uint32Array(tris.length * 4);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t]!,
      b = tris[t + 1]!,
      c = tris[t + 2]!;
    const ab = mid(a, b),
      bc = mid(b, c),
      ca = mid(c, a);
    out.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], t * 4);
  }
  return out;
}

function capEdges(verts: number[], tris: Uint32Array) {
  // Both owners see the same length. Most edges are short enough to skip the polar correction.
  function long(i: number, j: number) {
    const x = verts[2 * i]!,
      y = verts[2 * i + 1]!,
      u = verts[2 * j]!,
      v = verts[2 * j + 1]!;
    if (Math.abs(x - u) + Math.abs(y - v) < MAX_EDGE_DEG) return false;
    return spanDeg(x, y, u, v) > MAX_EDGE_DEG;
  }
  // Only the children of a split face can need another pass.
  let ranges = [0, tris.length];
  for (let pass = 0; pass < 6; pass++) {
    const edits: { at: number; a: number; b: number; c: number; count: number }[] = [];
    let splits = 0;
    for (let i = 0; i < ranges.length; i += 2) {
      for (let t = ranges[i]!; t < ranges[i + 1]!; t += 3) {
        const a = tris[t]!,
          b = tris[t + 1]!,
          c = tris[t + 2]!;
        const ab = long(a, b),
          bc = long(b, c),
          ca = long(c, a);
        const count = Number(ab) + Number(bc) + Number(ca);
        if (!count) continue;
        splits += count;
        // Rotate a single split to ab, or a pair to ab and bc, preserving the winding.
        if (ab && (!ca || bc)) edits.push({ at: t, a, b, c, count });
        else if (bc && (!ab || ca)) edits.push({ at: t, a: b, b: c, c: a, count });
        else edits.push({ at: t, a: c, b: a, c: b, count });
      }
    }
    if (!splits) break;
    const mid = midpoints(verts, splits);
    const out = new Uint32Array(tris.length + splits * 3);
    let source = 0,
      dest = 0;
    ranges = [];
    for (const { at: t, a, b, c, count } of edits) {
      if (t > source) {
        out.set(tris.subarray(source, t), dest);
        dest += t - source;
      }
      source = t + 3;
      const start = dest;
      const p = mid(a, b);
      if (count === 1) {
        out.set([a, p, c, p, b, c], dest);
        dest += 6;
      } else {
        const q = mid(b, c);
        if (count === 2) {
          out.set([a, p, c, p, b, q, p, q, c], dest);
          dest += 9;
        } else {
          const r = mid(c, a);
          out.set([a, p, r, p, b, q, r, q, c, p, q, r], dest);
          dest += 12;
        }
      }
      ranges.push(start, dest);
    }
    out.set(tris.subarray(source), dest);
    tris = out;
  }
  return tris;
}

export function refineLand(verts: number[], faces: number[]) {
  let tris: Uint32Array = Uint32Array.from(faces);
  for (let pass = 0; pass < SUBDIVISIONS; pass++) tris = quarters(verts, tris);
  tris = capEdges(verts, tris);
  // Duplicate whole triangles in the adjacent map copy. Never clip a seam edge.
  const copies: number[] = [];
  for (let t = 0; t < tris.length; t += 3) {
    const x = verts[tris[t]! * 2]!,
      y = verts[tris[t + 1]! * 2]!,
      z = verts[tris[t + 2]! * 2]!;
    const turn = Math.max(x, y, z) > 180 ? -360 : Math.min(x, y, z) < -180 ? 360 : 0;
    if (!turn) continue;
    for (let i = 0; i < 3; i++) {
      const v = tris[t + i]!;
      copies.push(verts.length / 2);
      verts.push(verts[v * 2]! + turn, verts[v * 2 + 1]!);
    }
  }
  if (!copies.length) return { index: tris, wrapped: 0 };
  const index = new Uint32Array(tris.length + copies.length);
  index.set(tris);
  index.set(copies, tris.length);
  return { index, wrapped: copies.length / 3 };
}
