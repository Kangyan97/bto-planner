import type { Pt } from './units';

export type ZoneType = 'living' | 'bed' | 'wet' | 'ledge';

export interface Zone {
  key: string;
  name: string;
  type: ZoneType;
  /** Floor polygon in plan mm. */
  poly: Pt[];
  /** Optional [x, y, w, h] source rect (poly is derived from it). */
  rect?: [number, number, number, number];
  /** Label anchor. */
  lab: Pt;
  /** Where new furniture appears when this room is chosen. */
  spawn: Pt;
  noFurniture?: boolean;
  /** Floor area in m². */
  area: number;
}

type ZoneDef = Omit<Zone, 'key' | 'poly' | 'area'> & { poly?: Pt[] };

const DEFS: Record<string, ZoneDef> = {
  living: { name: 'Living / Dining', type: 'living', poly: [[9200, 1200], [12800, 1200], [12800, 4640], [11460, 4640], [11460, 8800], [9860, 8800], [9860, 6200], [7460, 6200], [7460, 6400], [6400, 6400], [6400, 4450], [3200, 4450], [3200, 3200], [9200, 3200]], lab: [10900, 3100], spawn: [10500, 2500] },
  mb: { name: 'Main bedroom', type: 'bed', rect: [0, 0, 3200, 4450], lab: [1600, 3500], spawn: [1600, 2200] },
  b1: { name: 'Bedroom 2', type: 'bed', rect: [3200, 0, 3000, 3200], lab: [4700, 1500], spawn: [4700, 1600] },
  b2: { name: 'Bedroom 3', type: 'bed', rect: [6200, 0, 3000, 3200], lab: [7700, 1500], spawn: [7700, 1600] },
  bath1: { name: 'Bath / WC', type: 'wet', rect: [2150, 4450, 2350, 1950], lab: [3300, 5650], spawn: [3300, 5400] },
  bath2: { name: 'Bath / WC', type: 'wet', rect: [4500, 4450, 1900, 1950], lab: [5450, 5650], spawn: [5450, 5400] },
  kitchen: { name: 'Kitchen', type: 'wet', rect: [7460, 6200, 2400, 2600], lab: [8660, 7500], spawn: [8660, 7500] },
  yard: { name: 'Service yard', type: 'wet', rect: [5990, 6400, 1470, 2400], lab: [6725, 7300], spawn: [6725, 7700] },
  shelter: { name: 'Household shelter', type: 'wet', rect: [11460, 4640, 1850, 2900], lab: [12385, 6100], spawn: [12385, 6100] },
  ledge: { name: 'A/C ledge', type: 'ledge', rect: [2150, 6400, 2600, 1250], lab: [3450, 7025], spawn: [3450, 7025], noFurniture: true },
};

function polyArea(p: Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    a += p[i][0] * q[1] - q[0] * p[i][1];
  }
  return Math.abs(a) / 2 / 1e6;
}

export const ZONES: Record<string, Zone> = {};
for (const [key, z] of Object.entries(DEFS)) {
  let poly = z.poly as Pt[];
  if (z.rect) {
    const r = z.rect;
    poly = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]];
  }
  ZONES[key] = { ...z, key, poly, area: polyArea(poly) };
}

/** Point-in-polygon (even-odd). */
export function pip(pt: Pt, poly: Pt[]): boolean {
  const x = pt[0], y = pt[1];
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

export function inAnyZone(pt: Pt): boolean {
  for (const k in ZONES) {
    if (ZONES[k].noFurniture) continue;
    if (pip(pt, ZONES[k].poly)) return true;
  }
  return false;
}
