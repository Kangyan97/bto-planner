import { SPECS } from '../catalog/specs';
import { COLS, expandedPoly, featRects, fits, footprintPoly, obbPush, polysOverlap, rectPoly } from '../collision/collision';
import { DOORS, doorSwingPoly } from '../plan/walls';
import type { Pt } from '../plan/units';
import { blockersOf, bodyOf, type ItemData } from './body';

export interface Issue { level: 'error' | 'warn'; text: string }

const nameOf = (it: ItemData) => SPECS[it.cat].name.toLowerCase();
const SWINGS = DOORS.map((d) => ({ door: d, poly: doorSwingPoly(d) }));
const WALL_POLYS = () => [...COLS, ...featRects].map(rectPoly);

/** Recommended free zone around an item (footprint grown by its clearance), or null if it has none. */
export function clearancePoly(it: ItemData): Pt[] | null {
  const c = SPECS[it.cat].clear;
  if (!c) return null;
  const a = c.all || 0, f = Math.max(c.front || 0, a);
  return expandedPoly(it, a, a, a, f);
}

/** Items that don't count as blocking another item's clearance zone. */
function ignoredForClearance(it: ItemData, o: ItemData): boolean {
  const si = SPECS[it.cat], so = SPECS[o.cat], b = bodyOf(o);
  if (o === it || so.flat) return true;
  if (b.z0 >= 1000) return true;              // wall cabinets, art: above head height
  if (o.z > 0) return true;                   // decor standing on a surface
  if (si.table && so.seat) return true;       // chairs belong at tables and desks
  if (si.bed && so.companion) return true;    // bedside tables belong beside beds
  return false;
}

/** What blocks an item's clearance zone: 'a wall' and/or names of furniture. */
export function clearanceBlockers(it: ItemData, all: readonly ItemData[]): string[] {
  const zone = clearancePoly(it);
  if (!zone) return [];
  const out: string[] = [];
  if (WALL_POLYS().some((w) => polysOverlap(zone, w, 1))) out.push('a wall');
  const own = footprintPoly(it);
  for (const o of all) {
    if (ignoredForClearance(it, o)) continue;
    const p = footprintPoly(o);
    if (polysOverlap(zone, p, 1) && !polysOverlap(own, p, 1)) out.push('the ' + nameOf(o));
  }
  return [...new Set(out)];
}

/** Names of doors whose swing this item is in. Rugs and wall-mounted items don't block doors. */
export function blockedDoors(it: ItemData): string[] {
  const s = SPECS[it.cat];
  if (s.flat || s.lift) return [];
  const p = footprintPoly(it);
  return SWINGS.filter((sw) => polysOverlap(p, sw.poly, 1)).map((sw) => sw.door.name);
}

/** Everything worth flagging about one item's placement. */
export function issuesFor(it: ItemData, all: readonly ItemData[]): Issue[] {
  const out: Issue[] = [];
  if (!fits(it)) out.push({ level: 'error', text: 'Part of this item is outside the floor area.' });
  const hits = blockersOf(it, all).filter((o) => obbPush(it, o));
  if (hits.length) out.push({ level: 'error', text: 'Overlaps the ' + [...new Set(hits.map(nameOf))].join(', ') + '.' });
  for (const d of blockedDoors(it)) out.push({ level: 'warn', text: `In the ${d} door's swing — the door can't open fully.` });
  const cb = clearanceBlockers(it, all);
  if (cb.length) {
    const c = SPECS[it.cat].clear!;
    const need = c.all ? `${c.all} mm all round` : `${c.front} mm in front`;
    out.push({ level: 'warn', text: `Needs ${need}; blocked by ${cb.join(', ')}.` });
  }
  return out;
}

export const worstLevel = (issues: readonly Issue[]): Issue['level'] | null =>
  issues.some((i) => i.level === 'error') ? 'error' : issues.length ? 'warn' : null;
