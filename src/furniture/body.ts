import { SPECS } from '../catalog/specs';
import { blocks, footprintPoly, polysOverlap, type Body, type Footprint } from '../collision/collision';

/** The plain-data part of a placed item (no three.js), so rules can be unit-tested. */
export interface ItemData extends Footprint {
  uid: number;
  cat: string;
  h: number;
  /** Extra elevation in mm when standing on a surface (stackable decor); 0 otherwise. */
  z: number;
}

export function bodyOf(it: ItemData): Body {
  const s = SPECS[it.cat], z0 = (s.lift || 0) + it.z;
  return { x: it.x, y: it.y, w: it.w, d: it.d, rot: it.rot, z0, z1: z0 + it.h, flat: s.flat, seat: s.seat, table: s.table, surface: s.surface, stack: s.stack };
}

/** Top of an item in mm above the floor. */
export const topOf = (it: ItemData): number => (SPECS[it.cat].lift || 0) + it.z + it.h;

/** Other items that `it` must not overlap. */
export function blockersOf(it: ItemData, all: readonly ItemData[]): ItemData[] {
  const b = bodyOf(it);
  return all.filter((o) => o !== it && blocks(b, bodyOf(o)));
}

/** Where a stackable item should stand: on top of the highest surface it overlaps, else the floor. */
export function elevationFor(it: ItemData, all: readonly ItemData[]): number {
  if (!SPECS[it.cat].stack) return 0;
  const p = footprintPoly(it);
  let z = 0;
  for (const o of all) {
    if (o === it || !SPECS[o.cat].surface) continue;
    if (polysOverlap(p, footprintPoly(o))) z = Math.max(z, topOf(o));
  }
  return z;
}
