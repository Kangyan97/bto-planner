export type WallMode = 'full' | 'half' | 'none';

/** View toggles shared by the UI modules. */
export const ui = {
  wallMode: 'half' as WallMode,
  showLabels: true,
  snap: true,
  mirrored: false,
  /** Door swing arcs on the floor. */
  showDoors: true,
  /** Clearance zones for every item (otherwise only the selected item's). */
  showClearances: false,
  /** Measure tool active: clicks set points instead of picking furniture. */
  measuring: false,
};
