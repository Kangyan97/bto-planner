import * as THREE from 'three';
import { MM } from '../plan/units';
import { S, styleState } from '../styles/styles';
import { M } from '../render/materials';
import { mk, cyl, ico, nocast } from '../render/geometry';
import { rnd } from '../textures/textures';

/**
 * Procedural furniture builders. Units are mm in the item's local frame:
 * x = width, y = up, z = depth (+z is the front). Builders read the current style.
 */
export type Builder = (b: THREE.Group, w: number, d: number, h: number, it?: { uid: number }) => void;

export function leg(b: THREE.Group, x: number, z: number, h: number): void {
  const l = S().legs;
  if (l === 'taper') cyl('wood', 13, h, x, h / 2, z, b, 10, 24);
  else if (l === 'block') mk('woodDark', 58, h, 58, x, h / 2, z, b);
  else if (l === 'hair') { mk('metal', 10, h, 10, x - 14, h / 2, z, b); mk('metal', 10, h, 10, x + 14, h / 2, z, b); mk('metal', 38, 8, 8, x, h * 0.5, z, b); }
  else if (l === 'brass') { cyl('metal', 13, h - 12, x, h / 2 + 6, z, b, 12); cyl('metal', 20, 12, x, 6, z, b, 16); }
  else cyl('metal', 8, h, x, h / 2, z, b, 8);
}

function handle(b: THREE.Group, x: number, y: number, z: number, len: number): void {
  const h = S().front.handle;
  if (!h) return;
  if (h === 'wood') mk('wood', 16, Math.min(110, len), 16, x, y, z + 8, b);
  else mk('metal', 12, Math.min(260, len), 14, x, y, z + 7, b);
}

export interface CabinetOpts { legs?: boolean; top?: boolean; doors?: number; drawers?: number; hy?: number }
export function cabinet(b: THREE.Group, w: number, d: number, h: number, o: CabinetOpts = {}): void {
  const st = S(), f = st.front, lh = o.legs ? Math.min(st.legH, 120) : 0, top = !!o.top, hb = h - lh - (top ? 40 : 0), zf = d / 2;
  if (lh) for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(b, sx * (w / 2 - 60), sz * (d / 2 - 45), lh);
  mk('front', w, hb, d, 0, lh + hb / 2, 0, b);
  if (top) mk('counter', w + 20, 40, d + 20, 0, lh + hb + 20, 0, b);
  const deco = (x0: number, x1: number, y0: number, y1: number) => {
    const ww = x1 - x0, hh = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (f.type === 'slat') { for (let x = x0 + 14; x < x1 - 10; x += 40) nocast(mk('woodDark', 12, hh - 24, 6, x, cy, zf + 3, b)); }
    else if (f.type === 'fluted') { for (let x = x0 + 10; x < x1 - 8; x += 28) nocast(mk('front', 17, hh - 20, 9, x, cy, zf + 4, b)); }
    else if (f.type === 'cane') mk('cane', ww - 36, hh - 36, 5, cx, cy, zf + 2, b);
  };
  const n = o.doors || 0, r = o.drawers || 0;
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + (i * w) / n + 8, x1 = -w / 2 + ((i + 1) * w) / n - 8, y0 = lh + (top ? 30 : 25), y1 = lh + hb - 25;
    deco(x0, x1, y0, y1);
    if (i > 0) mk('seam', 4, hb - 20, 4, -w / 2 + (i * w) / n, lh + hb / 2, zf + 1, b);
    const hx = (x0 + x1) / 2 + (i % 2 ? -1 : 1) * ((x1 - x0) / 2 - 34);
    handle(b, hx, lh + hb * (o.hy || 0.6), zf + (f.type === 'cane' ? 4 : f.type === 'fluted' ? 8 : 0), hb * 0.22);
  }
  for (let j = 0; j < r; j++) {
    const y0d = lh + (j * hb) / r + 8, y1d = lh + ((j + 1) * hb) / r - 8;
    deco(-w / 2 + 10, w / 2 - 10, y0d, y1d);
    if (j > 0) mk('seam', w - 20, 4, 4, 0, lh + (j * hb) / r, zf + 1, b);
    if (f.handle) mk(f.handle === 'wood' ? 'wood' : 'metal', Math.min(240, w * 0.3), 12, 14, 0, (y0d + y1d) / 2, zf + (f.type === 'cane' ? 10 : f.type === 'fluted' ? 13 : 7), b);
  }
}

function vase(b: THREE.Group, x: number, y: number, z: number, k: number): void {
  cyl('pot', 50 * k, 200 * k, x, y + 100 * k, z, b, 16, 30 * k);
  ico('plant', 70 * k, x, y + 260 * k, z, b);
}
function books(b: THREE.Group, x: number, y: number, z: number): void {
  mk('fabric2', 230, 28, 170, x, y + 14, z, b);
  mk('accent', 210, 24, 155, x + 8, y + 40, z - 5, b);
  mk('white', 190, 20, 140, x - 5, y + 62, z + 4, b);
}

export interface TableOpts { low?: boolean; decor?: 'dining' | 'coffee' }
export function table(b: THREE.Group, w: number, d: number, h: number, o: TableOpts = {}): void {
  const top = S().tableTop, tt = top === 'marble' ? 32 : 40, lh = h - tt;
  mk(top, w, tt, d, 0, h - tt / 2, 0, b);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(b, sx * (w / 2 - 70), sz * (d / 2 - 70), lh);
  if (o.low) mk('woodDark', w - 130, 18, d - 130, 0, 110, 0, b);
  if (o.decor === 'dining') { mk('fabric2', w * 0.7, 5, 170, 0, h + 2.5, 0, b); vase(b, 0, h + 5, 0, 1); }
  if (o.decor === 'coffee') { mk(top === 'marble' ? 'metal' : 'woodDark', 380, 22, 250, -w * 0.17, h + 11, 0, b); books(b, w * 0.22, h, 0); vase(b, -w * 0.17, h + 22, 0, 0.7); }
}

export const sofa: Builder = (b, w, d, h) => {
  const st = S(), R = st.sofaRole, seat = st.sofaSeat, lh = st.legH, arm = 170, cush = 120;
  if (st.plinth) mk('woodDark', w - 90, lh, d - 90, 0, lh / 2, 0, b);
  else for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) leg(b, q[0] * (w / 2 - 75), q[1] * (d / 2 - 75), lh);
  const baseH = seat - cush - lh;
  mk(R, w, baseH, d, 0, lh + baseH / 2, 0, b);
  mk(R, w, h - lh, 190, 0, lh + (h - lh) / 2, -(d / 2 - 95), b);
  for (const s of [-1, 1]) { const ah = seat + 190 - lh; mk(R, arm, ah, d - 190, s * (w / 2 - arm / 2), lh + ah / 2, 95, b); }
  const inner = w - 2 * arm, n = Math.max(1, Math.round(inner / 650)), cw = inner / n;
  for (let i = 0; i < n; i++) {
    const cx = -inner / 2 + cw * (i + 0.5);
    mk(R, cw - 8, cush, d - 210, cx, seat - cush / 2, 85, b);
    const bc = mk(R, cw - 8, 360, 140, cx, seat + 160, -(d / 2 - 190 - 70), b);
    bc.rotation.x = -0.16;
    if (st.tuft) for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) nocast(mk('metal', 14, 14, 10, cx + (c - 1) * cw * 0.28, seat + 90 + r * 170, -(d / 2 - 190 - 70) + 74, b)).rotation.x = -0.16;
  }
  if (w > 1000) {
    mk('fabric2', 380, 330, 110, -(inner / 2 - 210), seat + 190, -(d / 2 - 190 - 150), b).rotation.x = -0.3;
    mk('accent', 380, 330, 110, inner / 2 - 210, seat + 190, -(d / 2 - 190 - 150), b).rotation.x = -0.3;
  }
};

export const chair: Builder = (b, w, d, h) => {
  const st = S(), sr = st.chairSeat, bk = st.chairBack, sh = 450;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(b, sx * (w / 2 - 30), sz * (d / 2 - 30), sh - 20);
  if (sr === 'cane') { mk('wood', w, 30, d, 0, sh - 5, 0, b); mk('cane', w - 60, 14, d - 60, 0, sh + 12, 0, b); }
  else { mk(sr, w, 38, d, 0, sh, 0, b); if (sr === 'fabric' || sr === 'leather') mk(sr, w - 30, 30, d - 30, 0, sh + 30, 0, b); }
  const by = sh + 20, bh = h - by, z = -(d / 2 - 14);
  if (bk === 'slat') {
    for (let i = 0; i < 4; i++) mk('wood', 32, bh, 20, -(w / 2 - 50) + i * ((w - 100) / 3), by + bh / 2, z, b);
    mk('wood', w, 50, 24, 0, h - 25, z, b);
  } else if (bk === 'solid') mk(sr === 'leather' || sr === 'white' ? sr : 'wood', w, bh * 0.7, 28, 0, by + bh * 0.65, z, b);
  else if (bk === 'padded') { mk('fabric', w - 10, bh * 0.75, 56, 0, by + bh * 0.6, z, b); mk('metal', w, 16, 30, 0, h - 10, z, b); }
  else { mk('wood', w, bh, 24, 0, by + bh / 2, z, b); mk('cane', w - 70, bh - 90, 10, 0, by + bh / 2, z + 12, b); }
};

export const ochair: Builder = (b, w, d, h) => {
  cyl('metal', 250, 24, 0, 18, 0, b, 5);
  cyl('metal', 24, 380, 0, 215, 0, b, 12);
  mk('fabric', w, 90, d, 0, 470, 0, b);
  mk('fabric', w - 20, h - 520, 60, 0, 520 + (h - 520) / 2, -(d / 2 - 30), b);
};

export const bed: Builder = (b, w, d, h) => {
  const t = S().bed, baseH = t === 'slat' ? 170 : t === 'frame' ? 300 : 250;
  if (t === 'frame') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk('metal', 40, sz < 0 ? h : 480, 40, sx * (w / 2 - 20), (sz < 0 ? h : 480) / 2, sz * (d / 2 - 20), b);
    mk('metal', w, 30, 30, 0, 350, d / 2 - 20, b);
    mk('metal', w, 30, 30, 0, 350, -(d / 2 - 20), b);
    for (const sx of [-1, 1]) mk('metal', 30, 30, d, sx * (w / 2 - 20), 350, 0, b);
    mk('woodDark', w - 60, 28, d - 60, 0, baseH - 30, 0, b);
    for (let q = 0; q < 3; q++) mk('metal', w - 60, 18, 18, 0, h * (0.5 + q * 0.2), -(d / 2 - 20), b);
    for (let p = 0; p < 6; p++) mk('metal', 16, h * 0.5, 16, -(w / 2 - 70) + p * ((w - 140) / 5), h * 0.75, -(d / 2 - 20), b);
  } else if (t === 'slat') {
    mk('woodDark', w, baseH, d, 0, baseH / 2, 0, b);
    const n = Math.round(w / 80);
    for (let s = 0; s < n; s++) mk('woodDark', 38, h * 0.78, 38, -(w / 2 - 60) + s * ((w - 120) / (n - 1)), baseH + h * 0.34, -(d / 2 - 30), b);
    mk('wood', w, 60, 50, 0, baseH + h * 0.74, -(d / 2 - 30), b);
  } else if (t === 'tufted') {
    mk('fabric', w, baseH - 60, d, 0, 60 + (baseH - 60) / 2, 0, b);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(b, sx * (w / 2 - 50), sz * (d / 2 - 50), 60);
    mk('fabric', w, h * 1.12, 90, 0, h * 0.56, -(d / 2 - 45), b);
    for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) nocast(mk('metal', 16, 16, 10, -(w / 2 - w / 10) + c * ((w - w / 5) / 4), h * (0.4 + r * 0.25), -(d / 2 - 90) + 5, b));
  } else if (t === 'cane') {
    mk('wood', w, baseH, d, 0, baseH / 2, 0, b);
    mk('wood', w, h * 0.9, 50, 0, h * 0.45 + baseH * 0.3, -(d / 2 - 25), b);
    mk('cane', w - 120, h * 0.9 - 130, 10, 0, h * 0.45 + baseH * 0.3, -(d / 2 - 50), b);
  } else if (t === 'simple') {
    mk('white', w, baseH - 60, d, 0, 60 + (baseH - 60) / 2, 0, b);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(b, sx * (w / 2 - 50), sz * (d / 2 - 50), 60);
    mk('white', w, h * 0.6, 60, 0, h * 0.4, -(d / 2 - 30), b);
  } else {
    mk('wood', w, baseH, d, 0, baseH / 2, 0, b);
    mk('wood', w, h * 0.85, 60, 0, h * 0.45 + 60, -(d / 2 - 30), b);
  }
  const mt = t === 'frame' ? baseH + 20 : baseH;
  mk('white', w - 80, 230, d - 140, 0, mt + 115, 50, b);
  const np = w > 1200 ? 2 : 1;
  for (let i = 0; i < np; i++) mk('white', (w - 120) / np - 50, 110, 380, -(w - 120) / 2 + ((w - 120) / np) * (i + 0.5), mt + 230 + 55, -(d / 2 - 330), b);
  mk('fabric2', w - 60, 50, d * 0.52, 0, mt + 230 + 25, d / 2 - d * 0.26 - 60, b);
  mk('accent', w * 0.5, 40, d * 0.2, 0, mt + 230 + 55, d / 2 - d * 0.46, b);
  if (w > 1200) mk('accent', 420, 260, 100, 0, mt + 230 + 150, -(d / 2 - 520), b).rotation.x = -0.3;
};

export const bookshelf: Builder = (b, w, d, h, it) => {
  const metal = styleState.key === 'industrial', sr = metal ? 'woodDark' : 'wood', n = Math.max(2, Math.round(h / 360));
  for (const s of [-1, 1]) mk(metal ? 'metal' : 'wood', metal ? 22 : 30, h, d, s * (w / 2 - 15), h / 2, 0, b);
  mk('woodDark', w - 60, h, 10, 0, h / 2, -(d / 2 - 5), b);
  const R = rnd(31 + ((it && it.uid) || 1)), roles = ['accent', 'fabric', 'fabric2', 'leather', 'white'];
  for (let i = 0; i <= n; i++) mk(sr, w - 60, 25, d - 10, 0, 12 + (i * (h - 25)) / n, 0, b);
  for (let s2 = 0; s2 < Math.min(n, 4); s2++) {
    let x = -(w / 2) + 50;
    while (x < w / 2 - 90) {
      const bw = 26 + R() * 26, bh = 190 + R() * 100;
      mk(roles[Math.floor(R() * 5)], bw, bh, d - 90, x + bw / 2, 25 + (s2 * (h - 25)) / n + bh / 2, -10, b);
      x += bw + 3;
      if (R() < 0.15) x += 130;
    }
  }
};

export const plant: Builder = (b, w, _d, h) => {
  const st = S(), r = w / 2;
  if (st.basket) cyl('cane', r * 0.85, h * 0.3, 0, h * 0.15, 0, b, 20, r * 0.75);
  else cyl('pot', r * 0.78, h * 0.28, 0, h * 0.14, 0, b, 20, r * 0.62);
  const L = st.leafy
    ? [[0, 0.5, 0, 1.05], [0.35, 0.72, 0.2, 0.85], [-0.3, 0.86, -0.15, 0.7], [0.2, 0.62, -0.35, 0.6], [-0.4, 0.6, 0.25, 0.55], [0.05, 0.98, 0.1, 0.5]]
    : [[0, 0.5, 0, 1.05], [0.35, 0.72, 0.2, 0.85], [-0.3, 0.86, -0.15, 0.7]];
  for (const l of L) ico('plant', r * l[3], r * l[0], h * l[1], r * l[2], b);
};

export const lamp: Builder = (b, w, _d, h) => {
  cyl('metal', w * 0.4, 20, 0, 10, 0, b, 24);
  cyl('metal', 11, h - 250, 0, (h - 250) / 2 + 20, 0, b, 10);
  cyl('shade', w * 0.5, 260, 0, h - 130, 0, b, 24, w * 0.36);
};

export const tableLamp: Builder = (b, w, _d, h) => {
  cyl('pot', w * 0.22, h * 0.45, 0, h * 0.225, 0, b, 20, w * 0.14);
  cyl('metal', 6, h * 0.2, 0, h * 0.55, 0, b, 8);
  cyl('shade', w * 0.5, h * 0.4, 0, h * 0.8, 0, b, 24, w * 0.34);
};

export const rug: Builder = (b, w, d) => { mk('rug', w, 14, d, 0, 7, 0, b); };

export const tv: Builder = (b, w, _d, h) => { mk('black', w, h, 40, 0, h / 2, 0, b); mk('black', 360, 14, 200, 0, 7, 0, b); };

export const fridge: Builder = (b, w, d, h) => {
  mk('appliance', w, h, d, 0, h / 2, 0, b);
  mk('black', w - 20, 8, 4, 0, h * 0.62, d / 2 + 1, b);
  mk('metal', 20, 380, 22, -(w / 2 - 45), h * 0.8, d / 2 + 10, b);
  mk('metal', 20, 300, 22, -(w / 2 - 45), h * 0.45, d / 2 + 10, b);
};

export const washer: Builder = (b, w, d, h) => {
  mk('appliance', w, h, d, 0, h / 2, 0, b);
  const c = cyl('black', 200, 20, 0, h * 0.48, d / 2 + 2, b, 24);
  c.rotation.x = Math.PI / 2;
  mk('black', w - 40, 40, 6, 0, h - 80, d / 2 + 2, b);
};

export const sidetable: Builder = (b, w, _d, h) => {
  cyl(S().tableTop === 'marble' ? 'marble' : 'wood', w / 2, 30, 0, h - 15, 0, b, 28);
  cyl('metal', 18, h - 60, 0, (h - 60) / 2 + 15, 0, b, 10);
  cyl('metal', w * 0.3, 18, 0, 9, 0, b, 20);
};

export const art: Builder = (b, w, _d, h) => {
  const fr = S().art.frame, role = fr === 'black' ? 'black' : fr === 'metal' ? 'metal' : fr === 'woodDark' ? 'woodDark' : 'wood', fw = 24;
  mk(role, w, fw, 30, 0, h - fw / 2, 0, b);
  mk(role, w, fw, 30, 0, fw / 2, 0, b);
  mk(role, fw, h - 2 * fw, 30, -(w / 2 - fw / 2), h / 2, 0, b);
  mk(role, fw, h - 2 * fw, 30, w / 2 - fw / 2, h / 2, 0, b);
  mk('white', w - 2 * fw, h - 2 * fw, 6, 0, h / 2, -9, b);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry((w - 2 * fw - 50) * MM, (h - 2 * fw - 50) * MM), M.art);
  pl.position.set(0, (h / 2) * MM, 0.0125);
  b.add(pl);
};

export const desk: Builder = (b, w, d, h) => {
  const tt = S().tableTop, top = tt === 'marble' ? 'wood' : tt;
  mk(top, w, 36, d, 0, h - 18, 0, b);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(b, sx * (w / 2 - 50), sz * (d / 2 - 50), h - 36);
  mk('front', 380, 190, d - 80, w / 2 - 260, h - 36 - 95, 0, b);
};
