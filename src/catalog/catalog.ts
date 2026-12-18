import * as B from './builders';
import type { Builder } from './builders';
import { SPECS, type Spec } from './specs';

export { CATS, type Category } from './specs';

export interface CatalogItem extends Spec { build: Builder }

const BUILDERS: Record<string, Builder> = {
  sofa3: B.sofa, sofa2: B.sofa, arm: B.sofa,
  coffee: (b, w, d, h) => B.table(b, w, d, h, { low: true, decor: 'coffee' }),
  side: B.sidetable,
  tvc: (b, w, d, h) => B.cabinet(b, w, d, h, { doors: 3, legs: true }),
  tv: B.tv, rug: B.rug, shelf: B.bookshelf,
  dt4: (b, w, d, h) => B.table(b, w, d, h, { decor: 'dining' }),
  dt6: (b, w, d, h) => B.table(b, w, d, h, { decor: 'dining' }),
  dch: B.chair,
  sbd: (b, w, d, h) => B.cabinet(b, w, d, h, { doors: 3, legs: true }),
  shoe: (b, w, d, h) => B.cabinet(b, w, d, h, { doors: 2, hy: 0.7 }),
  bedk: B.bed, bedq: B.bed, beds: B.bed,
  bsd: (b, w, d, h) => B.cabinet(b, w, d, h, { drawers: 2, legs: true }),
  w150: (b, w, d, h) => B.cabinet(b, w, d, h, { doors: Math.round(w / 450), hy: 0.5 }),
  w180: (b, w, d, h) => B.cabinet(b, w, d, h, { doors: Math.round(w / 450), hy: 0.5 }),
  w240: (b, w, d, h) => B.cabinet(b, w, d, h, { doors: Math.round(w / 450), hy: 0.5 }),
  dres: (b, w, d, h) => B.cabinet(b, w, d, h, { drawers: 3, legs: true }),
  desk: B.desk, och: B.ochair,
  fri: B.fridge, wsh: B.washer,
  bcab: (b, w, d, h) => B.cabinet(b, w, d, h, { doors: 2, top: true, hy: 0.8 }),
  wcab: (b, w, d, h) => B.cabinet(b, w, d, h, { doors: 2, hy: 0.2 }),
  plant: B.plant, splant: B.plant, tlamp: B.tableLamp, lamp: B.lamp, art: B.art,
};

export const CAT: Record<string, CatalogItem> = {};
for (const [id, s] of Object.entries(SPECS)) {
  const build = BUILDERS[id];
  if (!build) throw new Error(`No builder for catalogue item "${id}"`);
  CAT[id] = { ...s, build };
}
