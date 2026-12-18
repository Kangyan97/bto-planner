import { rad, type Pt, type Rect } from './units';

/**
 * Door leaf: which jamb the hinge is on ('start' = nearer wall point a) and which side of the wall it
 * opens into (+1 = left of the aâ†’b direction in plan coords, i.e. along (-uy, ux); -1 = the other side).
 * Swing directions are ESTIMATES (the source plan does not show them); check against the official plan.
 */
export interface Swing { name: string; hinge: 'start' | 'end'; side: 1 | -1 }
export interface Opening { p: number; w: number; sill: number; h: number; k: 'win' | 'door'; swing?: Swing }
export interface WallSpec {
  a: Pt; b: Pt;
  /** Thickness in mm. */
  t: number;
  opens: Opening[];
  /** Reinforced-concrete wall (darker material). */
  rc?: boolean;
  /** Height override (parapets). */
  h?: number;
  /** No collision rect for the solid run (parapets). */
  noCol?: boolean;
}

export const WIN = (p: number, w: number, sill = 900, h = 1300): Opening => ({ p, w, sill, h, k: 'win' });
export const DOOR = (p: number, w: number, swing?: Swing): Opening => ({ p, w, sill: 0, h: 2100, k: 'door', swing });
const SW = (name: string, hinge: Swing['hinge'], side: Swing['side']): Swing => ({ name, hinge, side });
const W = (a: Pt, b: Pt, t: number, opens: Opening[] = [], o: Partial<WallSpec> = {}): WallSpec => ({ a, b, t, opens, ...o });

/** Full-height walls, in the same order as the prototype (order affects collision resolution). */
export const WALLS: WallSpec[] = [
  W([0, 0], [9200, 0], 150, [WIN(300, 2800), WIN(3400, 1600), WIN(6800, 2300)]),
  W([0, 0], [0, 4450], 150, [WIN(1600, 1500)]),
  W([0, 4450], [6400, 4450], 100, [DOOR(3500, 800, SW('Bath (main bed side)', 'end', 1)), DOOR(4650, 800, SW('Bath (yard side)', 'start', 1))]),
  W([3200, 0], [3200, 4450], 100, [DOOR(3300, 900, SW('Main bedroom', 'end', 1))]),
  W([6200, 0], [6200, 3200], 100),
  W([3200, 3200], [6200, 3200], 100, [DOOR(2000, 900, SW('Bedroom 2', 'end', -1))]),
  W([6200, 3200], [9200, 3200], 100, [DOOR(300, 900, SW('Bedroom 3', 'start', -1))]),
  W([9200, 0], [9200, 3200], 150),
  W([9200, 1200], [12800, 1200], 150, [WIN(200, 2700, 700, 1500)]),
  W([12800, 1200], [12800, 4640], 150, [WIN(300, 2400, 700, 1500)]),
  W([11460, 4640], [13310, 4640], 200, [], { rc: true }),
  W([13310, 4640], [13310, 7540], 200, [], { rc: true }),
  W([13310, 7540], [11460, 7540], 200, [], { rc: true }),
  W([11460, 7540], [11460, 4640], 200, [DOOR(1240, 800, SW('Household shelter', 'end', -1))], { rc: true }),
  W([11460, 7540], [11460, 8800], 150),
  W([9860, 8800], [11460, 8800], 150, [DOOR(260, 1000, SW('Main entrance', 'start', -1))]),
  W([9860, 6200], [9860, 8800], 200, [], { rc: true }),
  W([5990, 8800], [9860, 8800], 150, [WIN(250, 900, 900, 1200), WIN(2100, 1400, 900, 1200)]),
  W([5990, 6400], [5990, 8800], 100),
  W([5990, 6400], [7460, 6400], 100),
  W([7460, 6400], [7460, 8800], 100, [DOOR(1000, 900, SW('Service yard', 'start', 1))]),
  W([2150, 6400], [4500, 6400], 100, [WIN(500, 900, 1500, 500)]),
  W([4500, 6400], [6400, 6400], 100, [WIN(400, 900, 1500, 500)]),
  W([2150, 4450], [2150, 6400], 200, [], { rc: true }),
  W([4500, 4450], [4500, 6400], 100),
  W([6400, 4450], [6400, 6400], 200, [], { rc: true }),
];

/** Structural columns as [x, y, w, h]. */
export const COLUMNS: [number, number, number, number][] = [
  [-100, 0, 200, 1600], [-100, 3100, 200, 1350], [5000, -80, 1750, 400], [9300, 0, 300, 1350], [12400, 730, 800, 610],
];

/** Low A/C ledge parapets (no collision; the ledge zone is off-limits anyway). */
export const PARAPETS: WallSpec[] = [
  W([2150, 7650], [4750, 7650], 80, [], { h: 1100, noCol: true }),
  W([2150, 6400], [2150, 7650], 80, [], { h: 1100, noCol: true }),
  W([4750, 6400], [4750, 7650], 80, [], { h: 1100, noCol: true }),
];

export interface WallFrame { x1: number; y1: number; ux: number; uy: number; L: number; horiz: boolean }
export function wallFrame(w: WallSpec): WallFrame {
  const [x1, y1] = w.a, [x2, y2] = w.b, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
  return { x1, y1, ux: dx / L, uy: dy / L, L, horiz: Math.abs(dx) >= Math.abs(dy) };
}
export const sortedOpenings = (w: WallSpec): Opening[] => w.opens.slice().sort((p, q) => p.p - q.p);

/** Collision rects of one wall. Doors are gaps, windows block. */
export function wallColliders(w: WallSpec): Rect[] {
  const f = wallFrame(w), t = w.t, out: Rect[] = [];
  const colSeg = (s: number, e: number) => {
    if (e - s < 1) return;
    const ax1 = f.x1 + f.ux * s, ay1 = f.y1 + f.uy * s, ax2 = f.x1 + f.ux * e, ay2 = f.y1 + f.uy * e;
    let xa = Math.min(ax1, ax2), xb = Math.max(ax1, ax2), ya = Math.min(ay1, ay2), yb = Math.max(ay1, ay2);
    if (f.horiz) { ya -= t / 2; yb += t / 2; } else { xa -= t / 2; xb += t / 2; }
    out.push([xa, ya, xb, yb]);
  };
  let cc = -t / 2;
  for (const op of sortedOpenings(w)) {
    if (op.k === 'door') { colSeg(cc, op.p); cc = op.p + op.w; }
  }
  if (!w.noCol) colSeg(cc, f.L + t / 2);
  return out;
}

/** Fixed bathroom fittings. lz0/lz1/lx describe the local footprint used for collision. */
export interface FixtureSpec { kind: 'wc' | 'basin'; x: number; y: number; rot: number; lz0: number; lz1: number; lx: number }
export const FIXTURES: FixtureSpec[] = [
  { kind: 'wc', x: 4120, y: 5850, rot: -90, lz0: -330, lz1: 260, lx: 190 },
  { kind: 'basin', x: 4260, y: 5200, rot: -90, lz0: -190, lz1: 190, lx: 250 },
  { kind: 'basin', x: 4740, y: 5200, rot: 90, lz0: -190, lz1: 190, lx: 250 },
  { kind: 'wc', x: 5970, y: 5850, rot: -90, lz0: -330, lz1: 260, lx: 190 },
];
export function fixtureRect(f: FixtureSpec): Rect {
  const t = rad(f.rot), c = Math.round(Math.cos(t)), s = Math.round(Math.sin(t));
  const xs: number[] = [], ys: number[] = [];
  for (const p of [[-f.lx, f.lz0], [f.lx, f.lz0], [f.lx, f.lz1], [-f.lx, f.lz1]]) {
    xs.push(f.x + p[0] * c + p[1] * s);
    ys.push(f.y - p[0] * s + p[1] * c);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Every static collider (walls, columns, fixtures), in prototype order. */
export const STATIC_COLLIDERS: Rect[] = [
  ...WALLS.flatMap(wallColliders),
  ...COLUMNS.map((c): Rect => [c[0], c[1], c[0] + c[2], c[1] + c[3]]),
  ...PARAPETS.flatMap(wallColliders),
  ...FIXTURES.map(fixtureRect),
];

/** Windows that get curtains. */
export interface CurtainWindow { x: number; y: number; len: number; ax: 'x' | 'y'; nx: number; ny: number }
export const CURTAIN_WINDOWS: CurtainWindow[] = [
  { x: 300, y: 0, len: 2800, ax: 'x', nx: 0, ny: 1 }, { x: 0, y: 1600, len: 1500, ax: 'y', nx: 1, ny: 0 },
  { x: 3400, y: 0, len: 1600, ax: 'x', nx: 0, ny: 1 }, { x: 6800, y: 0, len: 2300, ax: 'x', nx: 0, ny: 1 },
  { x: 9400, y: 1200, len: 2700, ax: 'x', nx: 0, ny: 1 }, { x: 12800, y: 1500, len: 2400, ax: 'y', nx: -1, ny: 0 },
];

/* ---------- Door swings ---------- */
export interface Door {
  name: string;
  /** Hinge point on the wall face the door opens towards. */
  hinge: Pt;
  /** Unit vector from the hinge along the closed leaf, and towards the open (90°) leaf. */
  closed: Pt; open: Pt;
  width: number;
}

export const DOORS: Door[] = WALLS.flatMap((w) => {
  const f = wallFrame(w);
  return w.opens.filter((o) => o.k === 'door' && o.swing).map((o): Door => {
    const s = o.swing!, n: Pt = [-f.uy * s.side, f.ux * s.side];
    const along = s.hinge === 'start' ? o.p : o.p + o.w;
    const dir = s.hinge === 'start' ? 1 : -1;
    return {
      name: s.name,
      hinge: [f.x1 + f.ux * along + n[0] * (w.t / 2), f.y1 + f.uy * along + n[1] * (w.t / 2)],
      closed: [f.ux * dir, f.uy * dir],
      open: n,
      width: o.w,
    };
  });
});

/** Quarter-disc swept by the door leaf, as a convex polygon (hinge + arc points). */
export function doorSwingPoly(d: Door, segs = 10): Pt[] {
  const pts: Pt[] = [d.hinge];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a);
    pts.push([d.hinge[0] + (d.closed[0] * c + d.open[0] * s) * d.width, d.hinge[1] + (d.closed[1] * c + d.open[1] * s) * d.width]);
  }
  return pts;
}
