export interface Size { w?: number; d?: number; h?: number }
export type StarterEntry = [catId: string, x: number, y: number, rot: number, size?: Size];

export const STARTER: StarterEntry[] = [
  ['rug', 10550, 2300, 90, { w: 2000, d: 1400 }], ['tvc', 9490, 2300, 90], ['tv', 9490, 2300, 90], ['sofa3', 11450, 2300, -90], ['coffee', 10300, 2300, 90], ['plant', 12450, 1700, 0], ['lamp', 12350, 3550, 0],
  ['dt6', 8000, 5250, 0], ['dch', 7600, 4700, 0], ['dch', 8400, 4700, 0], ['dch', 7600, 5800, 180], ['dch', 8400, 5800, 180], ['dch', 6850, 5250, 90], ['dch', 9150, 5250, -90], ['shoe', 11185, 7300, -90], // clear of the main door's swing
  ['bedq', 2150, 1300, -90], ['bsd', 2950, 325, -90], ['bsd', 2950, 2275, -90], ['w180', 1000, 4100, 180], ['art', 3150, 1300, -90, { w: 1000, d: 30, h: 600 }],
  // Bedroom 2 (3 m wide) can't fit bed + walkway + desk, so it has bed and wardrobe only.
  ['beds', 4350, 850, 90], ['w150', 4000, 2850, 180],
  // Bedroom 3: desk under the window, bed foot towards the window, plant out of the door's swing.
  ['desk', 7450, 420, 0], ['och', 7450, 1000, 180], ['beds', 8600, 1950, 180], ['plant', 6450, 1700, 0],
  // First cabinet pair sits 25 mm further north than the prototype so both 1.2 m runs fit before the south wall.
  ['bcab', 9460, 6925, -90], ['bcab', 9460, 8125, -90], ['wcab', 9595, 6925, -90], ['wcab', 9595, 8125, -90], ['fri', 7900, 6650, 0], ['wsh', 6500, 8450, 180],
  ['art', 3750, 3250, 0], ['art', 4700, 3250, 0],
];
