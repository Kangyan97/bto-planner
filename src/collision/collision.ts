import { rad, type Pt, type Rect } from '../plan/units';
import { STATIC_COLLIDERS } from '../plan/walls';
import { inAnyZone } from '../plan/zones';

/** Anything with a rotated rectangular footprint in plan mm. rot is degrees (plan y down). */
export interface Footprint { x: number; y: number; w: number; d: number; rot: number }

/** Walls, columns and fixtures. Never changes. */
export const COLS: Rect[] = STATIC_COLLIDERS.slice();
/** Feature-wall panels; depend on the current style. */
export const featRects: Rect[] = [];
export function setFeatureRects(r: Rect[]): void { featRects.length = 0; featRects.push(...r); }

/** SAT test of a rotated footprint against an AABB. Returns the minimum push-out vector, or null. */
export function satPush(it: Footprint, r: Rect): Pt | null {
  const t = rad(it.rot), c = Math.cos(t), s = Math.sin(t), hw = it.w / 2, hd = it.d / 2, ux = c, uy = -s, vx = s, vy = c;
  const rcx = (r[0] + r[2]) / 2, rcy = (r[1] + r[3]) / 2, rhx = (r[2] - r[0]) / 2, rhy = (r[3] - r[1]) / 2, dx = it.x - rcx, dy = it.y - rcy;
  const axes: Pt[] = [[1, 0], [0, 1], [ux, uy], [vx, vy]];
  let best = 1e9, bx = 0, by = 0;
  for (const [nx, ny] of axes) {
    const ro = hw * Math.abs(ux * nx + uy * ny) + hd * Math.abs(vx * nx + vy * ny);
    const rr = rhx * Math.abs(nx) + rhy * Math.abs(ny);
    const dist = dx * nx + dy * ny, ov = ro + rr - Math.abs(dist);
    if (ov <= 0.5) return null;
    if (ov < best) { best = ov; const sg = dist >= 0 ? 1 : -1; bx = nx * sg * ov; by = ny * sg * ov; }
  }
  return [bx, by];
}

/** Local axes of a footprint in plan coords (u = width direction, v = depth/front direction). */
function axesOf(f: Footprint): [Pt, Pt] {
  const t = rad(f.rot), c = Math.cos(t), s = Math.sin(t);
  return [[c, -s], [s, c]];
}
const radiusOn = (f: Footprint, u: Pt, v: Pt, n: Pt) => (f.w / 2) * Math.abs(u[0] * n[0] + u[1] * n[1]) + (f.d / 2) * Math.abs(v[0] * n[0] + v[1] * n[1]);

/** SAT test of two rotated footprints. Returns the vector that pushes `a` out of `b`, or null. */
export function obbPush(a: Footprint, b: Footprint): Pt | null {
  const [au, av] = axesOf(a), [bu, bv] = axesOf(b), dx = a.x - b.x, dy = a.y - b.y;
  let best = 1e9, bx = 0, by = 0;
  for (const n of [bu, bv, au, av]) {
    const dist = dx * n[0] + dy * n[1], ov = radiusOn(a, au, av, n) + radiusOn(b, bu, bv, n) - Math.abs(dist);
    if (ov <= 0.5) return null;
    if (ov < best) { best = ov; const sg = dist >= 0 ? 1 : -1; bx = n[0] * sg * ov; by = n[1] * sg * ov; }
  }
  return [bx, by];
}

/** Push the footprint out of every wall/column/fixture, then out of `obstacles` (other furniture). */
export function resolve(it: Footprint, obstacles: readonly Footprint[] = []): boolean {
  const rs = COLS.concat(featRects);
  let moved = false;
  for (let k = 0; k < 10; k++) {
    let any = false;
    for (const r of rs) {
      const p = satPush(it, r);
      if (p) { it.x += p[0]; it.y += p[1]; any = true; moved = true; }
    }
    for (const o of obstacles) {
      const p = obbPush(it, o);
      if (!p) continue;
      any = true; moved = true;
      // Apply big furniture push-outs in <= 60 mm sub-steps with wall checks, so they can't jump through a wall.
      const n = Math.max(1, Math.ceil(Math.hypot(p[0], p[1]) / 60));
      for (let s = 0; s < n; s++) {
        it.x += p[0] / n; it.y += p[1] / n;
        for (const r of rs) { const q = satPush(it, r); if (q) { it.x += q[0]; it.y += q[1]; } }
      }
    }
    if (!any) break;
  }
  // Walls always win: if furniture pushed the item back into a wall, push it out of walls only.
  if (obstacles.length) {
    for (let k = 0; k < 10; k++) {
      let any = false;
      for (const r of rs) {
        const p = satPush(it, r);
        if (p) { it.x += p[0]; it.y += p[1]; any = true; moved = true; }
      }
      if (!any) break;
    }
  }
  it.x = Math.round(it.x * 10) / 10;
  it.y = Math.round(it.y * 10) / 10;
  return moved;
}

/** True if the footprint still overlaps a wall, column, fixture or one of `obstacles`. */
export function collides(it: Footprint, obstacles: readonly Footprint[] = []): boolean {
  for (const r of COLS) if (satPush(it, r)) return true;
  for (const r of featRects) if (satPush(it, r)) return true;
  for (const o of obstacles) if (obbPush(it, o)) return true;
  return false;
}

/**
 * Move in <= 60 mm steps so items slide along walls/furniture and cannot tunnel through them.
 * If a step ends up wedged (pushed back into something), the item stays at the last good spot.
 * Furniture it already overlaps when the move starts is ignored, so an overlapping item can be dragged free.
 */
export function moveItem(it: Footprint, nx: number, ny: number, obstacles: readonly Footprint[] = []): void {
  const dx = nx - it.x, dy = ny - it.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 60)), sx = dx / n, sy = dy / n;
  const obs = obstacles.filter((o) => !obbPush(it, o));
  for (let i = 0; i < n; i++) {
    const px = it.x, py = it.y;
    it.x += sx; it.y += sy;
    resolve(it, obs);
    if (obs.length && collides(it, obs)) { it.x = px; it.y = py; break; }
  }
}

/**
 * Resolve, and if the item is still wedged, search outward in rings (100 mm steps, up to 4 m)
 * for the nearest spot where it is clear of everything and passes `ok` (e.g. "on the floor").
 */
export function placeFree(it: Footprint, obstacles: readonly Footprint[], ok: (f: Footprint) => boolean = () => true): boolean {
  resolve(it, obstacles);
  if (!collides(it, obstacles) && ok(it)) return true;
  const x0 = it.x, y0 = it.y;
  for (let r = 100; r <= 4000; r += 100) {
    const n = Math.max(8, Math.round((2 * Math.PI * r) / 150));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * Math.PI;
      it.x = x0 + Math.cos(a) * r; it.y = y0 + Math.sin(a) * r;
      if (!collides(it, obstacles) && ok(it)) { it.x = Math.round(it.x); it.y = Math.round(it.y); return true; }
    }
  }
  it.x = x0; it.y = y0;
  resolve(it, obstacles);
  return false;
}

/** True corners of a footprint. */
export function footprintPoly(it: Footprint): Pt[] {
  return expandedPoly(it, 0, 0, 0, 0);
}

/** Footprint grown by the given margins (left = -x, right = +x, back = -z, front = +z in item space). */
export function expandedPoly(it: Footprint, left: number, right: number, back: number, front: number): Pt[] {
  const t = rad(it.rot), c = Math.cos(t), s = Math.sin(t);
  const x0 = -it.w / 2 - left, x1 = it.w / 2 + right, z0 = -it.d / 2 - back, z1 = it.d / 2 + front;
  return ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as Pt[]).map(([x, z]) => [it.x + x * c + z * s, it.y - x * s + z * c] as Pt);
}

export const rectPoly = (r: Rect): Pt[] => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];

/** SAT overlap of two convex polygons; touching or overlapping by <= eps mm does not count. */
export function polysOverlap(a: readonly Pt[], b: readonly Pt[], eps = 0.5): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      let nx = q[1] - p[1], ny = p[0] - q[0];
      const L = Math.hypot(nx, ny);
      if (L < 1e-9) continue;
      nx /= L; ny /= L;
      let amin = Infinity, amax = -Infinity, bmin = Infinity, bmax = -Infinity;
      for (const v of a) { const d = v[0] * nx + v[1] * ny; amin = Math.min(amin, d); amax = Math.max(amax, d); }
      for (const v of b) { const d = v[0] * nx + v[1] * ny; bmin = Math.min(bmin, d); bmax = Math.max(bmax, d); }
      if (Math.min(amax, bmax) - Math.max(amin, bmin) <= eps) return false;
    }
  }
  return true;
}

/** A footprint plus its vertical extent and behaviour flags (see catalog/specs.ts). */
export interface Body extends Footprint {
  z0: number; z1: number;
  flat?: boolean; seat?: boolean; table?: boolean; surface?: boolean; stack?: boolean;
}

/** Furniture-vs-furniture rule: should `a` and `b` be kept apart? */
export function blocks(a: Body, b: Body): boolean {
  if (a.flat || b.flat) return false;                          // rugs sit under everything
  if ((a.seat && b.table) || (b.seat && a.table)) return false; // chairs tuck under tables/desks
  if ((a.stack && b.surface) || (b.stack && a.surface)) return false; // small decor hops onto surfaces
  return a.z0 < b.z1 && b.z0 < a.z1;                           // otherwise only if their heights overlap
}

/** Footprint corners, inset 30 mm each side (used for the floor-area check). */
export function corners(it: Footprint): Pt[] {
  const w = it.w - 60, d = it.d - 60, t = rad(it.rot), c = Math.cos(t), s = Math.sin(t);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Pt[]).map(([qx, qz]) => {
    const x = (qx * w) / 2, z = (qz * d) / 2;
    return [it.x + x * c + z * s, it.y - x * s + z * c] as Pt;
  });
}

/** True when the whole footprint sits on furnishable floor. */
export function fits(it: Footprint): boolean {
  return corners(it).every(inAnyZone);
}

export const normRot = (r: number): number => { r = ((r % 360) + 360) % 360; return r > 180 ? r - 360 : r; };
