import * as THREE from 'three';

/** Procedural canvas textures. All are greyscale-ish and tinted by material colour. */

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

let maxAniso = 1;
export function setMaxAnisotropy(n: number): void { maxAniso = n; }

/** Park–Miller PRNG so textures are identical every load. */
export function rnd(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function ct(w: number, h: number, draw: Draw, rep?: number, clamp?: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  if (!clamp) { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep); }
  t.anisotropy = maxAniso;
  return t;
}

function woodTex(seed: number, contrast: number, bands: number) {
  return ct(512, 512, (g, S) => {
    const R = rnd(seed);
    g.fillStyle = '#ebebeb'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < bands; i++) {
      const y = R() * S, amp = 3 + R() * 8, n = 1 + Math.floor(R() * 3), ph = R() * 6.283, a = 0.04 + R() * contrast, th = 0.7 + R() * 2.4;
      g.strokeStyle = 'rgba(70,45,20,' + a.toFixed(3) + ')'; g.lineWidth = th; g.beginPath();
      for (let x = 0; x <= S; x += 8) { const yy = y + Math.sin((x / S) * 6.283 * n + ph) * amp; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); }
      g.stroke();
    }
    for (let k = 0; k < 2; k++) {
      const cx = R() * S, cy = R() * S;
      for (let r = 10; r > 1; r -= 2) {
        g.strokeStyle = 'rgba(70,45,20,' + (0.05 + (10 - r) * 0.012).toFixed(3) + ')'; g.lineWidth = 1.3;
        g.beginPath(); g.ellipse(cx, cy, r * 3.2, r * 0.9, 0, 0, 6.283); g.stroke();
      }
    }
  }, 1);
}

function marbleTex(seed: number, rep: number, grid: number) {
  return ct(512, 512, (g, S) => {
    const R = rnd(seed);
    const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#fbfbfb'); gr.addColorStop(1, '#eeeeee');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 11; k++) {
      let x = R() * S, y = R() * S, ang = R() * 6.283;
      const wd = 0.6 + R() * 2.2, al = 0.12 + R() * 0.3;
      g.lineWidth = wd; g.strokeStyle = 'rgba(90,95,105,' + al.toFixed(3) + ')'; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 30; s++) { ang += (R() - 0.5) * 0.9; x += Math.cos(ang) * 18; y += Math.sin(ang) * 18; g.lineTo(x, y); }
      g.stroke(); g.lineWidth = wd * 6; g.strokeStyle = 'rgba(120,125,135,0.05)'; g.stroke();
    }
    if (grid) { g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3; g.strokeRect(0, 0, S, S); }
  }, rep);
}

function concreteTex(seed: number, rep: number, joint: boolean | number, base?: string) {
  return ct(512, 512, (g, S) => {
    const R = rnd(seed);
    g.fillStyle = base || '#e2e2e2'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 46; i++) {
      const x = R() * S, y = R() * S, r = 30 + R() * 80, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, R() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let j = 0; j < 2600; j++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.2)'; g.fillRect(R() * S, R() * S, 1 + R() * 1.5, 1 + R() * 1.5); }
    if (joint) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; g.strokeRect(0, 0, S, S); }
  }, rep);
}

function plankTex(rows: number, seed: number, tone: number, range: number, lineA: number, rep: number) {
  return ct(512, 512, (g, S) => {
    const R = rnd(seed), h = S / rows;
    for (let r = 0; r < rows; r++) {
      let x = R() * S, segs = 0;
      while (x < S * 2 && segs < 8) {
        const len = S * (0.5 + R() * 0.5), t = tone + Math.floor(R() * range), xs = x % S;
        g.fillStyle = 'rgb(' + t + ',' + t + ',' + t + ')'; g.fillRect(xs, r * h, len, h);
        if (xs + len > S) g.fillRect(xs - S, r * h, len, h);
        g.strokeStyle = 'rgba(70,45,20,0.12)'; g.lineWidth = 1;
        for (let q = 0; q < 3; q++) { const yy = r * h + h * (0.2 + R() * 0.6); g.beginPath(); g.moveTo(xs, yy); g.lineTo(xs + len, yy + (R() - 0.5) * 4); g.stroke(); }
        g.fillStyle = 'rgba(0,0,0,' + lineA + ')'; g.fillRect(xs, r * h, 2, h);
        x += len; segs++;
      }
      g.fillStyle = 'rgba(0,0,0,' + lineA + ')'; g.fillRect(0, r * h, S, 2);
    }
  }, rep);
}

function tileTex(n: number, seed: number, tone: number, range: number, groutA: number, rep: number) {
  return ct(512, 512, (g, S) => {
    const R = rnd(seed), c = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const t = tone + Math.floor(R() * range); g.fillStyle = 'rgb(' + t + ',' + t + ',' + t + ')'; g.fillRect(i * c, j * c, c, c); }
    g.fillStyle = 'rgba(0,0,0,' + groutA + ')';
    for (let k = 0; k < n; k++) { g.fillRect(k * c - 1.5, 0, 3, S); g.fillRect(0, k * c - 1.5, S, 3); }
  }, rep);
}

function dots(g: CanvasRenderingContext2D, S: number, R: () => number, n: number, rmin: number, rmax: number, colA: string, colB: string, pA: number) {
  for (let i = 0; i < n; i++) { const r = rmin + R() * (rmax - rmin); g.fillStyle = R() < pA ? colA : colB; g.beginPath(); g.arc(R() * S, R() * S, r, 0, 6.283); g.fill(); }
}

const diamond = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.fill();
};

export const TG: Record<string, () => THREE.CanvasTexture> = {
  oak: () => woodTex(3, 0.16, 70),
  walnut: () => woodTex(5, 0.3, 90),
  whiteoak: () => woodTex(9, 0.07, 50),
  linen: () => ct(256, 256, (g, S) => {
    const R = rnd(21); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1100; i++) { const x = R() * S, y = R() * S, l = 6 + R() * 20; g.strokeStyle = 'rgba(0,0,0,' + (0.03 + R() * 0.05).toFixed(3) + ')'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); }
    for (let j = 0; j < 800; j++) { const x2 = R() * S, y2 = R() * S, l2 = 6 + R() * 16; g.strokeStyle = 'rgba(255,255,255,' + (0.18 + R() * 0.2).toFixed(3) + ')'; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2, y2 + l2); g.stroke(); }
  }, 1),
  boucle: () => ct(256, 256, (g, S) => { const R = rnd(33); g.fillStyle = '#ededed'; g.fillRect(0, 0, S, S); dots(g, S, R, 3400, 1.2, 3.6, 'rgba(255,255,255,0.7)', 'rgba(0,0,0,0.14)', 0.5); }, 1),
  velvet: () => ct(256, 256, (g, S) => {
    const R = rnd(44); const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#fbfbfb'); gr.addColorStop(0.5, '#eeeeee'); gr.addColorStop(1, '#f6f6f6');
    g.fillStyle = gr; g.fillRect(0, 0, S, S); dots(g, S, R, 2600, 0.6, 1.2, 'rgba(255,255,255,0.3)', 'rgba(0,0,0,0.05)', 0.5);
  }, 1),
  leather: () => ct(256, 256, (g, S) => {
    const R = rnd(55); g.fillStyle = '#efefef'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 650; i++) { const x = R() * S, y = R() * S, r = 5 + R() * 7; g.strokeStyle = 'rgba(0,0,0,' + (0.05 + R() * 0.09).toFixed(3) + ')'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); }
    dots(g, S, R, 900, 0.8, 1.6, 'rgba(255,255,255,0.4)', 'rgba(0,0,0,0.12)', 0.5);
  }, 1),
  cane: () => ct(256, 256, (g, S) => {
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, S, S); const c = S / 16; g.strokeStyle = 'rgba(60,45,25,0.42)'; g.lineWidth = 2.2;
    for (let i = -16; i < 32; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c + S, S); g.stroke(); g.beginPath(); g.moveTo(i * c, S); g.lineTo(i * c + S, 0); g.stroke(); }
    g.fillStyle = 'rgba(40,30,15,0.6)';
    for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { g.beginPath(); g.arc(a * c + c / 2, b * c + c / 2, c * 0.2, 0, 6.283); g.fill(); }
  }, 1),
  plaster: () => ct(256, 256, (g, S) => {
    const R = rnd(8); g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.5)'; g.fillRect(R() * S, R() * S, 1 + R() * 2, 1 + R() * 2); }
  }, 1),
  pleat: () => ct(256, 256, (g, S) => {
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x++) { const k = 0.5 + 0.5 * Math.cos((x / S) * 6.283 * 8); g.fillStyle = 'rgba(0,0,0,' + (0.2 * (1 - k)).toFixed(3) + ')'; g.fillRect(x, 0, 1, S); }
  }, 1),
  slat: () => ct(256, 256, (g, S) => {
    const R = rnd(66); g.fillStyle = '#efefef'; g.fillRect(0, 0, S, S); const w = S / 8;
    for (let i = 0; i < 8; i++) {
      const gr = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0.32)'); gr.addColorStop(0.2, 'rgba(0,0,0,0)'); gr.addColorStop(0.85, 'rgba(0,0,0,0.04)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)');
      g.fillStyle = gr; g.fillRect(i * w, 0, w, S);
      for (let q = 0; q < 5; q++) { const x = i * w + 4 + R() * (w - 8); g.strokeStyle = 'rgba(60,40,20,0.12)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + R() * 3, S); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(i * w, 0, 3, S);
    }
  }, 1),
  flute: () => ct(256, 256, (g, S) => {
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, S, S); const w = S / 16;
    for (let i = 0; i < 16; i++) {
      const gr = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0.38)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.4)');
      g.fillStyle = gr; g.fillRect(i * w, 0, w, S);
    }
  }, 1),
  brick: () => ct(256, 256, (g, S) => {
    const R = rnd(14); g.fillStyle = '#d6cfc4'; g.fillRect(0, 0, S, S); const rh = S / 8, bw = S / 2;
    for (let r = 0; r < 8; r++) {
      const off = ((r % 2) * bw) / 2;
      for (let c = -1; c < 3; c++) {
        const x = c * bw + off, rr = 148 + Math.floor(R() * 40), gg = 78 + Math.floor(R() * 24), bb = 62 + Math.floor(R() * 20);
        g.fillStyle = 'rgb(' + rr + ',' + gg + ',' + bb + ')'; g.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4);
        g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(x + 2, r * rh + rh - 6, bw - 4, 4);
      }
    }
    for (let d = 0; d < 500; d++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(R() * S, R() * S, 2, 2); }
  }, 1),
  marble: () => marbleTex(7, 1, 0),
  concrete: () => concreteTex(12, 1, 0, '#dcdcdc'),
  tile60: () => tileTex(2, 3, 238, 16, 0.15, 1 / 1.2),
  floorMicro: () => concreteTex(23, 1 / 1.2, true, '#e6e3dd'),
  floorConcrete: () => concreteTex(31, 1 / 1.2, true, '#d6d6d6'),
  floorMarble: () => marbleTex(9, 1 / 0.9, 1),
  floorBig: () => tileTex(1, 4, 246, 4, 0.12, 1 / 0.9),
  floorTerra: () => tileTex(3, 5, 225, 30, 0.22, 1 / 0.9),
  plankNarrow: () => plankTex(6, 7, 236, 18, 0.2, 1 / 0.9),
  plankWide: () => plankTex(3, 17, 230, 22, 0.2, 1 / 0.9),
  plankDark: () => plankTex(3, 27, 218, 30, 0.34, 1 / 0.9),
  plankGloss: () => plankTex(4, 37, 226, 28, 0.22, 1 / 0.9),
  plankWhite: () => plankTex(6, 47, 244, 10, 0.1, 1 / 0.9),
  wet: () => tileTex(4, 6, 242, 12, 0.16, 1 / 1.2),
  rugGeo: () => ct(512, 512, (g, S) => {
    g.fillStyle = '#efebe3'; g.fillRect(0, 0, S, S); const c = S / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const cx = i * c + c / 2, cy = j * c + c / 2;
      g.fillStyle = (i + j) % 2 ? '#a4a9ae' : '#d8d4ca'; diamond(g, cx, cy, c * 0.46);
      g.fillStyle = '#efebe3'; diamond(g, cx, cy, c * 0.2);
    }
  }, 1),
  rugZen: () => ct(256, 256, (g, S) => {
    const R = rnd(70); g.fillStyle = '#e8dfcf'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < S; i += 8) { g.fillStyle = 'rgba(120,100,70,' + (0.05 + R() * 0.06).toFixed(3) + ')'; g.fillRect(0, i, S, 3); }
    dots(g, S, R, 1400, 0.6, 1.2, 'rgba(255,255,255,0.4)', 'rgba(80,60,30,0.14)', 0.5);
  }, 1),
  rugVintage: () => ct(512, 512, (g, S) => {
    g.fillStyle = '#7b2f27'; g.fillRect(0, 0, S, S); const cx = S / 2, cy = S / 2;
    const cols = ['#2a3b57', '#d9c7a0', '#9c3d2f', '#2a3b57', '#d9c7a0'], rs = [236, 190, 140, 90, 45];
    for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; diamond(g, cx, cy, rs[i]); }
    g.fillStyle = '#d9c7a0';
    for (const p of [[0, 0], [S, 0], [0, S], [S, S]]) diamond(g, p[0], p[1], 60);
    const R = rnd(90);
    for (let d = 0; d < 1400; d++) { g.fillStyle = 'rgba(255,255,255,' + (R() * 0.07).toFixed(3) + ')'; g.fillRect(R() * S, R() * S, 3, 1); }
  }, 1),
  rugLuxe: () => ct(512, 512, (g, S) => {
    const R = rnd(81); g.fillStyle = '#28374f'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 9; k++) {
      g.lineWidth = 2 + R() * 5; g.strokeStyle = 'rgba(201,164,90,' + (0.45 + R() * 0.4).toFixed(2) + ')'; g.beginPath();
      const y0 = R() * S, ph = R() * 6.28, a = 20 + R() * 50;
      for (let x = 0; x <= S; x += 8) { const y = y0 + Math.sin((x / S) * 6.283 * 2 + ph) * a; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
    for (let p = 0; p < 6; p++) { g.fillStyle = 'rgba(235,228,214,' + (0.1 + R() * 0.12).toFixed(2) + ')'; g.beginPath(); g.ellipse(R() * S, R() * S, 30 + R() * 60, 14 + R() * 30, R() * 3, 0, 6.283); g.fill(); }
  }, 1),
  rugPlain: () => ct(256, 256, (g, S) => {
    const R = rnd(91); g.fillStyle = '#e7e7e4'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < S; i += 6) { g.fillStyle = 'rgba(0,0,0,0.045)'; g.fillRect(0, i, S, 2); }
    dots(g, S, R, 900, 0.6, 1.1, 'rgba(255,255,255,0.5)', 'rgba(0,0,0,0.08)', 0.5);
  }, 1),
  rugJute: () => ct(512, 512, (g, S) => {
    g.fillStyle = '#cdb68b'; g.fillRect(0, 0, S, S); const c = S / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      g.strokeStyle = 'rgba(90,65,30,0.35)'; g.lineWidth = 2;
      for (let q = 0; q < 5; q++) {
        g.beginPath();
        if ((i + j) % 2) { g.moveTo(i * c + (q * c) / 5 + 3, j * c); g.lineTo(i * c + (q * c) / 5 + 3, (j + 1) * c); }
        else { g.moveTo(i * c, j * c + (q * c) / 5 + 3); g.lineTo((i + 1) * c, j * c + (q * c) / 5 + 3); }
        g.stroke();
      }
      g.strokeStyle = 'rgba(255,240,200,0.25)'; g.strokeRect(i * c, j * c, c, c);
    }
  }, 1),
  artGeo: () => ct(512, 340, (g, W, H) => {
    g.fillStyle = '#f3eee5'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e2b9a3'; g.beginPath(); g.arc(170, 170, 105, 0, 6.283); g.fill();
    g.fillStyle = '#7fa3a1'; g.beginPath(); g.arc(330, 250, 110, Math.PI, 6.283); g.fill();
    g.fillStyle = '#d9b25f'; g.beginPath(); g.arc(390, 110, 52, 0, 6.283); g.fill();
    g.strokeStyle = '#3b3b38'; g.lineWidth = 4; g.beginPath(); g.moveTo(60, 285); g.lineTo(450, 285); g.stroke();
    g.beginPath(); g.arc(170, 170, 140, 0.3, 1.4); g.stroke();
  }, 1, true),
  artZen: () => ct(512, 340, (g, W, H) => {
    g.fillStyle = '#eadfcc'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(30,30,26,' + (0.16 + i * 0.1).toFixed(2) + ')'; g.lineWidth = 26 - i * 3; g.beginPath(); g.arc(250, 165, 96 + i * 0.5, 0.35 * Math.PI + i * 0.02, 1.85 * Math.PI - i * 0.02); g.stroke(); }
    g.fillStyle = '#b5392b'; g.fillRect(400, 238, 34, 34); g.fillStyle = 'rgba(30,30,26,0.55)'; g.fillRect(90, 60, 70, 3);
  }, 1, true),
  artInd: () => ct(512, 340, (g, W, H) => {
    g.fillStyle = '#dedcd7'; g.fillRect(0, 0, W, H); g.fillStyle = '#c1783a'; g.fillRect(250, 60, 170, 150);
    g.strokeStyle = '#202020'; g.lineWidth = 14; g.beginPath(); g.arc(200, 170, 100, 0, 6.283); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(40, 300); g.lineTo(470, 40); g.stroke();
    for (let i = 1; i < 5; i++) { g.lineWidth = 2; g.beginPath(); g.moveTo(i * 100, 0); g.lineTo(i * 100, H); g.stroke(); }
  }, 1, true),
  artLuxe: () => ct(512, 340, (g, W, H) => {
    g.fillStyle = '#1d2b44'; g.fillRect(0, 0, W, H); const R = rnd(5);
    for (let k = 0; k < 9; k++) {
      g.lineWidth = 1.5 + R() * 3; g.strokeStyle = 'rgba(205,168,92,' + (0.4 + R() * 0.5).toFixed(2) + ')'; g.beginPath();
      const y0 = 60 + k * 28, ph = R() * 6;
      for (let x = 0; x <= W; x += 8) { const y = y0 + Math.sin((x / W) * 6.283 * 1.5 + ph) * 26; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
    const gr = g.createRadialGradient(390, 100, 5, 390, 100, 55); gr.addColorStop(0, '#f1dc9b'); gr.addColorStop(1, '#b8924a');
    g.fillStyle = gr; g.beginPath(); g.arc(390, 100, 52, 0, 6.283); g.fill();
  }, 1, true),
  artMin: () => ct(512, 340, (g, W, H) => {
    g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, W, H); g.strokeStyle = '#161616'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(120, 260); g.bezierCurveTo(140, 60, 300, 40, 250, 170); g.bezierCurveTo(220, 250, 330, 260, 390, 90); g.stroke();
    g.fillStyle = '#e9c3b3'; g.beginPath(); g.arc(300, 200, 34, 0, 6.283); g.fill();
  }, 1, true),
  artBot: () => ct(512, 340, (g, W, H) => {
    g.fillStyle = '#e8edd9'; g.fillRect(0, 0, W, H); g.fillStyle = '#d9a07f'; g.beginPath(); g.arc(300, 140, 100, 0, 6.283); g.fill();
    const cols = ['#4f7a4a', '#6b9460', '#3f6b45'];
    ([[140, 320, -0.2], [250, 330, 0.1], [350, 320, 0.35]] as const).forEach((s, si) => {
      g.strokeStyle = '#3f5f3b'; g.lineWidth = 4; g.beginPath(); g.moveTo(s[0], s[1]);
      g.quadraticCurveTo(s[0] + s[2] * 120, s[1] - 130, s[0] + s[2] * 200, s[1] - 250); g.stroke();
      for (let l = 0; l < 8; l++) {
        const t = (l + 1) / 9, x = s[0] + s[2] * 200 * t, y = s[1] - 250 * t;
        g.fillStyle = cols[(l + si) % 3]; g.beginPath(); g.ellipse(x + (l % 2 ? 22 : -22), y, 34, 12, l % 2 ? 0.5 : -0.5, 0, 6.283); g.fill();
      }
    });
  }, 1, true),
};

const TX: Record<string, THREE.CanvasTexture> = {};
/** Cached texture by generator name. */
export function tx(n: string | null | undefined): THREE.CanvasTexture | null {
  if (!n) return null;
  if (!TX[n]) TX[n] = TG[n]();
  return TX[n];
}
