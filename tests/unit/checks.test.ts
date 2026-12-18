import { describe, expect, it } from 'vitest';
import { SPECS } from '../../src/catalog/specs';
import { STARTER } from '../../src/plan/starter';
import { DOORS, doorSwingPoly } from '../../src/plan/walls';
import { resolve, setFeatureRects } from '../../src/collision/collision';
import { elevationFor, type ItemData } from '../../src/furniture/body';
import { blockedDoors, clearanceBlockers, issuesFor } from '../../src/furniture/checks';
import { gapsFor } from '../../src/furniture/gaps';
import { STYLES } from '../../src/styles/styles';

const f = STYLES.scandi.feat;
setFeatureRects([[9275, 1275, 9275 + (f.tv.m === 'paint' ? 4 : 15), 3150], [3150 - 4, 250, 3150, 2350]]);

let uid = 1;
const mk = (cat: string, x: number, y: number, rot = 0, o: { w?: number; d?: number; h?: number } = {}): ItemData => {
  const s = SPECS[cat];
  return { uid: uid++, cat, x, y, rot, w: o.w || s.w, d: o.d || s.d, h: o.h || s.h, z: 0 };
};
function starter(): ItemData[] {
  const all = STARTER.map(([c, x, y, r, o]) => { const it = mk(c, x, y, r, o); resolve(it); return it; });
  for (const it of all) it.z = elevationFor(it, all);
  return all;
}

describe('door swings', () => {
  it('has all 8 doors with quarter-circle swings of the right radius', () => {
    expect(DOORS).toHaveLength(8);
    for (const d of DOORS) {
      const p = doorSwingPoly(d);
      const far = Math.max(...p.map((v) => Math.hypot(v[0] - d.hinge[0], v[1] - d.hinge[1])));
      expect(far).toBeCloseTo(d.width, 0);
    }
  });
  it('main bedroom door opens into the main bedroom (x < 3200)', () => {
    const d = DOORS.find((x) => x.name === 'Main bedroom')!;
    expect(d.open[0]).toBe(-1);
  });
  it('flags furniture placed in a door swing', () => {
    const chair = mk('dch', 5650, 2800); // just inside Bedroom 2 door
    expect(blockedDoors(chair)).toContain('Bedroom 2');
    expect(blockedDoors(mk('rug', 5650, 2800))).toEqual([]); // rugs don't block doors
  });
});

describe('clearances', () => {
  it('flags a wardrobe facing a wall too closely', () => {
    const w = mk('w150', 1600, 400, 0); // front faces +y into the room → fine
    expect(clearanceBlockers(w, [w])).toEqual([]);
    const tight = mk('w150', 1600, 4100, 0); // front faces the bottom wall, 300 mm away
    expect(clearanceBlockers(tight, [tight])).toContain('a wall');
  });
  it('chairs do not count against a dining table, but a sideboard does', () => {
    const t = mk('dt6', 8000, 5250), c = mk('dch', 7600, 4700), s = mk('sbd', 8000, 4300);
    expect(clearanceBlockers(t, [t, c])).toEqual([]);
    expect(clearanceBlockers(t, [t, s])).toContain('the sideboard');
  });
});

describe('starter layout', () => {
  it('has no warnings or errors', () => {
    const all = starter();
    const list = all.flatMap((i) => issuesFor(i, all).map((x) => `${i.cat}@${Math.round(i.x)},${Math.round(i.y)}: ${x.text}`));
    expect(list).toEqual([]);
  });
});

describe('gaps', () => {
  it('measures a sofa to the surrounding walls', () => {
    const s = mk('sofa3', 10500, 2300, 0);
    resolve(s);
    const g = Object.fromEntries(gapsFor(s, [s]).map((x) => [x.dir, x.mm]));
    // Sofa spans x 9450–11550, y 1850–2750. Above it the column at x 9300–9600 ends at y = 1350;
    // the TV feature wall face is x = 9279.
    expect(g.up).toBe(1850 - 1350);
    expect(g.left).toBe(9450 - 9279);
  });
});
