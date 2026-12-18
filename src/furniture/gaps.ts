import { SPECS } from '../catalog/specs';
import { COLS, featRects, footprintPoly } from '../collision/collision';
import type { Pt, Rect } from '../plan/units';
import { bodyOf, type ItemData } from './body';

export type Dir = 'left' | 'right' | 'up' | 'down';
/** Free distance from one face of the item to the nearest wall/furniture, with the two ends of the dimension line. */
export interface Gap { dir: Dir; mm: number; from: Pt; to: Pt }

const aabb = (p: Pt[]): Rect => [Math.min(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[0])), Math.max(...p.map((v) => v[1]))];

/**
 * Gaps on the four plan sides (left = -x, right = +x, up = -y, down = +y) of an item that is square to the walls.
 * Returns [] for items at odd angles. Directions with nothing within `max` mm are left out.
 */
export function gapsFor(it: ItemData, all: readonly ItemData[], max = 6000): Gap[] {
  if (Math.abs(it.rot % 90) > 0.01) return [];
  const [x0, y0, x1, y1] = aabb(footprintPoly(it));
  const obstacles: Rect[] = [...COLS, ...featRects];
  for (const o of all) {
    if (o === it || SPECS[o.cat].flat || o.z > 0 || bodyOf(o).z0 >= 1000) continue;
    obstacles.push(aabb(footprintPoly(o)));
  }
  const best: Record<Dir, number> = { left: max, right: max, up: max, down: max };
  for (const r of obstacles) {
    const yOver = Math.min(y1, r[3]) - Math.max(y0, r[1]) > 1, xOver = Math.min(x1, r[2]) - Math.max(x0, r[0]) > 1;
    if (yOver && r[0] >= x1 - 1) best.right = Math.min(best.right, r[0] - x1);
    if (yOver && r[2] <= x0 + 1) best.left = Math.min(best.left, x0 - r[2]);
    if (xOver && r[1] >= y1 - 1) best.down = Math.min(best.down, r[1] - y1);
    if (xOver && r[3] <= y0 + 1) best.up = Math.min(best.up, y0 - r[3]);
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, out: Gap[] = [];
  const g = (dir: Dir, mm: number, from: Pt, to: Pt) => { if (mm < max) out.push({ dir, mm: Math.max(0, Math.round(mm)), from, to }); };
  g('left', best.left, [x0, cy], [x0 - best.left, cy]);
  g('right', best.right, [x1, cy], [x1 + best.right, cy]);
  g('up', best.up, [cx, y0], [cx, y0 - best.up]);
  g('down', best.down, [cx, y1], [cx, y1 + best.down]);
  return out;
}
