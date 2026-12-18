/** Plan units are millimetres, origin top-left, y runs down the page. 3D: X = x/1000, Z = y/1000 (metres). */
export const MM = 0.001;
export const WALL_H = 2600;

export type Pt = [number, number];
/** Axis-aligned rectangle as [x0, y0, x1, y1] in plan mm. */
export type Rect = [number, number, number, number];

export const rad = (d: number): number => (d * Math.PI) / 180;
