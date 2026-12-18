/**
 * Furniture catalogue data (no three.js, so collision/clearance rules can be unit-tested).
 * Builders live in builders.ts and are attached in catalog.ts.
 */
export const CATS = ['Living', 'Dining & entry', 'Bedroom', 'Kitchen & utility', 'Decor'] as const;
export type Category = (typeof CATS)[number];

export interface Spec {
  id: string;
  cat: Category;
  name: string;
  /** Default width / depth / height in mm. Front of the item is local +z (the depth direction). */
  w: number; d: number; h: number;
  /** Mounted height off the floor (TV, wall cabinet, art). */
  lift?: number;
  /** Lies flat on the floor; never collides (rug). */
  flat?: boolean;
  /** Can tuck under a table. */
  seat?: boolean;
  /** Seats may tuck under it. */
  table?: boolean;
  /** Small items can stand on top of it. */
  surface?: boolean;
  /** Small item that hops onto surfaces (vase, table lamp, plant). */
  stack?: boolean;
  /** Sits right beside a bed; ignored by the bed's clearance check. */
  companion?: boolean;
  /** Is a bed (bedside tables don't count against its clearance). */
  bed?: boolean;
  /** Recommended free space in mm: in front of the item, and/or all around it. */
  clear?: { front?: number; all?: number };
}

export const SPECS: Record<string, Spec> = {};
function spec(cat: Category, id: string, name: string, w: number, d: number, h: number, extra: Partial<Spec> = {}): void {
  SPECS[id] = { id, cat, name, w, d, h, ...extra };
}

spec('Living', 'sofa3', '3-seater sofa', 2100, 900, 850);
spec('Living', 'sofa2', '2-seater sofa', 1600, 900, 850);
spec('Living', 'arm', 'Armchair', 800, 800, 850);
spec('Living', 'coffee', 'Coffee table', 1100, 600, 400, { surface: true });
spec('Living', 'side', 'Side table', 450, 450, 520, { surface: true });
spec('Living', 'tvc', 'TV console', 1800, 400, 500, { surface: true });
spec('Living', 'tv', 'TV 55"', 1230, 60, 720, { lift: 500 });
spec('Living', 'rug', 'Rug', 2000, 1400, 18, { flat: true });
spec('Living', 'shelf', 'Bookshelf', 800, 300, 1800, { clear: { front: 500 } });
spec('Dining & entry', 'dt4', 'Dining table (4)', 1200, 750, 750, { table: true, surface: true, clear: { all: 600 } });
spec('Dining & entry', 'dt6', 'Dining table (6)', 1600, 850, 750, { table: true, surface: true, clear: { all: 600 } });
spec('Dining & entry', 'dch', 'Dining chair', 440, 480, 850, { seat: true });
spec('Dining & entry', 'sbd', 'Sideboard', 1500, 400, 850, { surface: true, clear: { front: 500 } });
spec('Dining & entry', 'shoe', 'Shoe cabinet', 900, 350, 1100, { surface: true, clear: { front: 500 } });
spec('Bedroom', 'bedk', 'King bed', 1800, 2000, 1000, { bed: true, clear: { front: 500 } });
spec('Bedroom', 'bedq', 'Queen bed', 1500, 1900, 1000, { bed: true, clear: { front: 500 } });
spec('Bedroom', 'beds', 'Super single bed', 1070, 2000, 900, { bed: true, clear: { front: 500 } });
spec('Bedroom', 'bsd', 'Bedside table', 450, 400, 450, { surface: true, companion: true });
spec('Bedroom', 'w150', 'Wardrobe 1.5 m', 1500, 600, 2200, { clear: { front: 600 } });
spec('Bedroom', 'w180', 'Wardrobe 1.8 m', 1800, 600, 2200, { clear: { front: 600 } });
spec('Bedroom', 'w240', 'Wardrobe 2.4 m', 2400, 600, 2200, { clear: { front: 600 } });
spec('Bedroom', 'dres', 'Dresser', 1000, 450, 800, { surface: true, clear: { front: 600 } });
spec('Bedroom', 'desk', 'Desk 1.2 m', 1200, 600, 750, { table: true, surface: true, clear: { front: 700 } });
spec('Bedroom', 'och', 'Office chair', 480, 480, 950, { seat: true });
spec('Kitchen & utility', 'fri', 'Fridge', 700, 700, 1800, { clear: { front: 900 } });
spec('Kitchen & utility', 'wsh', 'Washing machine', 600, 600, 850, { surface: true, clear: { front: 700 } });
spec('Kitchen & utility', 'bcab', 'Base cabinet 1.2 m', 1200, 600, 850, { surface: true, clear: { front: 900 } });
spec('Kitchen & utility', 'wcab', 'Wall cabinet 1.2 m', 1200, 330, 700, { lift: 1400 });
spec('Decor', 'plant', 'Plant', 450, 450, 1100, { stack: true });
spec('Decor', 'splant', 'Small plant', 250, 250, 450, { stack: true });
spec('Decor', 'tlamp', 'Table lamp', 300, 300, 550, { stack: true });
spec('Decor', 'lamp', 'Floor lamp', 350, 350, 1600);
spec('Decor', 'art', 'Wall art', 900, 30, 600, { lift: 1250 });
