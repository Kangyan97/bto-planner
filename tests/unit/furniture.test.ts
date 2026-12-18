import { describe, expect, it } from 'vitest';
import { SPECS } from '../../src/catalog/specs';
import { STARTER } from '../../src/plan/starter';
import { moveItem, obbPush, polysOverlap, resolve, expandedPoly } from '../../src/collision/collision';
import { blockersOf, elevationFor, type ItemData } from '../../src/furniture/body';
import { issuesFor } from '../../src/furniture/checks';

let uid = 1;
function add(all: ItemData[], cat: string, x: number, y: number, rot = 0, o: { w?: number; d?: number; h?: number } = {}): ItemData {
  const s = SPECS[cat];
  const it: ItemData = { uid: uid++, cat, x, y, rot, w: o.w || s.w, d: o.d || s.d, h: o.h || s.h, z: 0 };
  all.push(it);
  resolve(it, blockersOf(it, all));
  it.z = elevationFor(it, all);
  return it;
}
/** Starter layout as the app loads it: walls-only resolve, no furniture shoving. */
function starter(): ItemData[] {
  const all: ItemData[] = [];
  for (const [c, x, y, r, o] of STARTER) {
    const s = SPECS[c];
    const it: ItemData = { uid: uid++, cat: c, x, y, rot: r, w: o?.w || s.w, d: o?.d || s.d, h: o?.h || s.h, z: 0 };
    all.push(it);
    resolve(it);
  }
  for (const it of all) it.z = elevationFor(it, all);
  return all;
}
const overlapping = (all: ItemData[]) =>
  all.flatMap((a) => blockersOf(a, all).filter((b) => a.uid < b.uid && obbPush(a, b)).map((b) => `${a.cat}/${b.cat}`));

describe('furniture collision', () => {
  it('starter layout has no blocking furniture overlaps', () => {
    expect(overlapping(starter())).toEqual([]);
  });

  it('starter layout has no placement errors', () => {
    const all = starter();
    const errs = all.flatMap((i) => issuesFor(i, all).filter((x) => x.level === 'error').map((x) => `${i.cat}: ${x.text}`));
    expect(errs).toEqual([]);
  });

  it('starter layout barely moves (only small nudges)', () => {
    const all = starter();
    STARTER.forEach(([, x, y], i) => {
      expect(Math.hypot(all[i].x - x, all[i].y - y)).toBeLessThan(60);
    });
  });

  it('dining chairs tuck under the table; a TV hangs above its console', () => {
    const all: ItemData[] = [];
    const t = add(all, 'dt6', 8000, 5250);
    const c = add(all, 'dch', 7600, 4700);
    expect(obbPush(c, t)).not.toBeNull(); // still overlapping = tucked in
    const con = add(all, 'tvc', 9490, 2300, 90);
    const tv = add(all, 'tv', 9490, 2300, 90);
    expect([tv.x, tv.y]).toEqual([con.x, con.y]);
  });

  it('a sofa pushed into another sofa stops against it', () => {
    const all: ItemData[] = [];
    const a = add(all, 'sofa3', 10500, 2000);
    const b = add(all, 'sofa3', 10500, 4000);
    moveItem(b, 10500, 1000, blockersOf(b, all));
    expect(obbPush(a, b)).toBeNull();
    expect(b.y).toBeCloseTo(a.y + 900, 0);
  });

  it('wall cabinets block fridges (overlapping heights) but not base cabinets', () => {
    const all: ItemData[] = [];
    const base = add(all, 'bcab', 9460, 6950, -90);
    const wall = add(all, 'wcab', 9595, 6950, -90);
    expect(blockersOf(wall, all)).not.toContain(base);
    const fr = add(all, 'fri', 9300, 8200, -90);
    const w2 = add(all, 'wcab', 9595, 8200, -90);
    expect(blockersOf(w2, all)).toContain(fr);
  });

  it('small decor stands on the surface it is placed on', () => {
    const all: ItemData[] = [];
    const sb = add(all, 'sbd', 10500, 2300);
    const lamp = add(all, 'tlamp', 10600, 2300);
    expect(lamp.z).toBe(SPECS.sbd.h);
    expect([lamp.x, lamp.y]).toEqual([10600, 2300]);
    const floorLamp = add(all, 'tlamp', 10500, 4000);
    expect(floorLamp.z).toBe(0);
    expect(sb.z).toBe(0);
  });

  it('flags overlaps as errors', () => {
    const all: ItemData[] = [];
    const a = add(all, 'sofa3', 10500, 2000);
    const b: ItemData = { ...a, uid: 999 }; // forced onto the same spot
    all.push(b);
    expect(issuesFor(b, all).map((i) => i.level)).toContain('error');
  });
});

describe('polygon overlap', () => {
  it('detects overlap and separation', () => {
    const a = expandedPoly({ x: 0, y: 0, w: 100, d: 100, rot: 45 }, 0, 0, 0, 0);
    expect(polysOverlap(a, [[0, 0], [10, 0], [10, 10], [0, 10]])).toBe(true);
    expect(polysOverlap(a, [[200, 200], [300, 200], [300, 300], [200, 300]])).toBe(false);
  });
});
