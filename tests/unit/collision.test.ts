import { describe, expect, it } from 'vitest';
import { COLS, featRects, fits, moveItem, resolve, satPush, setFeatureRects, type Footprint } from '../../src/collision/collision';
import { STARTER } from '../../src/plan/starter';
import { ZONES } from '../../src/plan/zones';
import { STYLES } from '../../src/styles/styles';
import type { Rect } from '../../src/plan/units';

// Catalogue default sizes for the starter items (kept here so the test needs no three.js).
const SIZE: Record<string, [number, number]> = {
  rug: [2000, 1400], tvc: [1800, 400], tv: [1230, 60], sofa3: [2100, 900], coffee: [1100, 600], plant: [450, 450], lamp: [350, 350],
  dt6: [1600, 850], dch: [440, 480], shoe: [900, 350], bedq: [1500, 1900], bsd: [450, 400], w180: [1800, 600], art: [900, 30],
  beds: [1070, 2000], w150: [1500, 600], desk: [1200, 600], och: [480, 480], bcab: [1200, 600], wcab: [1200, 330], fri: [700, 700], wsh: [600, 600],
};

/** Scandi feature-wall rects (same numbers as render/building.ts buildFeatures). */
function scandiFeatures(): Rect[] {
  const f = STYLES.scandi.feat, tvTh = f.tv.m === 'paint' ? 4 : 15, bedTh = f.bed.m === 'paint' ? 4 : 15;
  return [[9275, 1275, 9275 + tvTh, 3150], [3150 - bedTh, 250, 3150, 2350]];
}

const fp = (x: number, y: number, w: number, d: number, rot = 0): Footprint => ({ x, y, w, d, rot });

/** Same overlap check as the old prototype/collision-test.js (footprint shrunk by 5 mm). */
function overlaps(it: Footprint, rects: Rect[]): number {
  const t = (it.rot * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), hw = it.w / 2 - 5, hd = it.d / 2 - 5;
  const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => [it.x + q[0] * hw * c + q[1] * hd * s, it.y - q[0] * hw * s + q[1] * hd * c]);
  const xs = cs.map((a) => a[0]), ys = cs.map((a) => a[1]);
  return rects.filter((r) => Math.min(...xs) < r[2] && Math.max(...xs) > r[0] && Math.min(...ys) < r[3] && Math.max(...ys) > r[1]).length;
}

describe('plan', () => {
  it('has the expected zone areas', () => {
    expect(ZONES.mb.area).toBeCloseTo(14.24, 2);
    expect(ZONES.b1.area).toBeCloseTo(9.6, 2);
    expect(Object.keys(ZONES)).toHaveLength(10);
  });
  it('builds static colliders for walls, columns and fixtures', () => {
    expect(COLS.length).toBeGreaterThan(30);
  });
});

describe('collision', () => {
  setFeatureRects(scandiFeatures());

  it('starter layout ends with no wall overlaps after resolve()', () => {
    const bad: string[] = [];
    for (const [c, x, y, r, o] of STARTER) {
      const it = fp(x, y, o?.w || SIZE[c][0], o?.d || SIZE[c][1], r);
      resolve(it);
      if (overlaps(it, COLS) > 0) bad.push(`${c}@${Math.round(it.x)},${Math.round(it.y)}`);
    }
    expect(bad).toEqual([]);
  });

  it('stops a bed pushed through the north wall at the wall face', () => {
    const it = fp(4350, 850, 1070, 2000, 90);
    resolve(it);
    moveItem(it, 4350, -1500);
    // Rotated 90°, the bed spans x 3350–5350 and is 1070 deep in y. It stops on the column at
    // x 5000–6750 whose south face is y = 320 (deeper than the wall face at y = 75).
    expect(it.y).toBeCloseTo(320 + 1070 / 2, 0);
    expect(overlaps(it, COLS)).toBe(0);
  });

  it('stops a coffee table pushed east at the living-room wall', () => {
    const it = fp(10300, 2300, 1100, 600, 0);
    resolve(it);
    moveItem(it, 15000, 2300);
    expect(it.x).toBeLessThanOrEqual(12800 - 75 - 550 + 1);
    expect(it.x).toBeGreaterThan(12000);
  });

  it('does not let a sofa tunnel south through a bedroom wall', () => {
    const it = fp(6700, 800, 2100, 900, 0);
    resolve(it);
    moveItem(it, 6700, 5000);
    expect(it.y).toBeLessThan(3200);
    expect(overlaps(it, COLS.concat(featRects))).toBe(0);
  });

  it('satPush returns null for separated shapes', () => {
    expect(satPush(fp(0, 0, 100, 100), [500, 500, 600, 600])).toBeNull();
  });

  it('fits() flags items outside the floor area', () => {
    expect(fits(fp(1600, 2200, 1000, 1000))).toBe(true);
    expect(fits(fp(-2000, 2200, 1000, 1000))).toBe(false);
    expect(fits(fp(3450, 7025, 400, 400))).toBe(false); // A/C ledge is off-limits
  });
});
