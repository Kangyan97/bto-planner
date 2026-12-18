import * as THREE from 'three';
import { MM, type Pt } from '../plan/units';
import { DOORS, doorSwingPoly } from '../plan/walls';
import { COLS, featRects, footprintPoly } from '../collision/collision';
import { camera, redraw, root, viewport } from '../render/scene';
import { clearGroup } from '../render/geometry';
import { getSelected, hooks, items } from '../furniture/items';
import { clearanceBlockers, clearancePoly } from '../furniture/checks';
import { gapsFor } from '../furniture/gaps';
import { inspectorExtras } from './inspector';
import { ui } from './state';
import { $, toast } from './dom';

/* Floor overlays drawn in plan space (children of root, so they mirror with the plan). */

const group = new THREE.Group(); root.add(group);
const doorsG = new THREE.Group(); group.add(doorsG);
const clearG = new THREE.Group(); group.add(clearG);
const gapG = new THREE.Group(); group.add(gapG);
const measureG = new THREE.Group(); group.add(measureG);
const noRay = () => {};

const mat = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const lineMat = (color: string) => new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true });
const MAT = {
  door: mat('#7c5cff', 0.14), doorLine: lineMat('#7c5cff'),
  clear: mat('#e09b1a', 0.16), clearBad: mat('#e5484d', 0.2), clearLine: lineMat('#e09b1a'),
  gap: lineMat('#1d6fd8'), measure: lineMat('#d6336c'),
};

/** Flat convex polygon on the floor at height y (metres). */
function fan(poly: Pt[], y: number, m: THREE.Material): THREE.Mesh {
  const pos: number[] = [];
  for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) pos.push(p[0] * MM, y, p[1] * MM);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const mesh = new THREE.Mesh(g, m);
  mesh.raycast = noRay; mesh.renderOrder = 2;
  return mesh;
}
function line(pts: Pt[], y: number, m: THREE.LineBasicMaterial, closed = false): THREE.Line {
  const v = pts.map((p) => new THREE.Vector3(p[0] * MM, y, p[1] * MM));
  if (closed) v.push(v[0].clone());
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), m);
  l.raycast = noRay; l.renderOrder = 3;
  return l;
}
/** Dimension line with end ticks. */
function dim(a: Pt, b: Pt, y: number, m: THREE.LineBasicMaterial): THREE.Group {
  const g = new THREE.Group(), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = (-dy / L) * 70, ny = (dx / L) * 70;
  g.add(line([a, b], y, m));
  g.add(line([[a[0] - nx, a[1] - ny], [a[0] + nx, a[1] + ny]], y, m));
  g.add(line([[b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], y, m));
  return g;
}

/* ---------- HTML labels anchored to plan points ---------- */
interface Tag { el: HTMLElement; at: Pt; y: number }
const tags = new Map<string, Tag[]>();
function setTags(key: string, list: { at: Pt; text: string; cls: string; y?: number }[]): void {
  for (const t of tags.get(key) || []) t.el.remove();
  const out: Tag[] = list.map((d) => {
    const el = document.createElement('div');
    el.className = 'tag ' + d.cls;
    el.textContent = d.text;
    $('labels').appendChild(el);
    return { el, at: d.at, y: d.y ?? 0.03 };
  });
  tags.set(key, out);
}
const _v = new THREE.Vector3();
export function updateOverlayLabels(): void {
  const W = viewport.clientWidth, H = viewport.clientHeight;
  for (const list of tags.values()) for (const t of list) {
    _v.set(t.at[0] * MM, t.y, t.at[1] * MM);
    root.localToWorld(_v);
    _v.project(camera);
    if (_v.z > 1 || _v.z < -1) { t.el.style.display = 'none'; continue; }
    t.el.style.display = 'block';
    t.el.style.left = ((_v.x + 1) / 2) * W + 'px';
    t.el.style.top = ((1 - _v.y) / 2) * H + 'px';
  }
}

const fmt = (mm: number) => Math.round(mm).toLocaleString('en-SG') + ' mm';

/* ---------- Door swings (static) ---------- */
function buildDoors(): void {
  for (const d of DOORS) {
    const p = doorSwingPoly(d, 16);
    doorsG.add(fan(p, 0.004, MAT.door));
    doorsG.add(line(p.slice(1), 0.006, MAT.doorLine)); // the arc
    doorsG.add(line([d.hinge, [d.hinge[0] + d.open[0] * d.width, d.hinge[1] + d.open[1] * d.width]], 0.006, MAT.doorLine)); // open leaf
  }
}

/* ---------- Clearance zones + gap dimensions (follow furniture) ---------- */
let pending = false;
/** Redraw clearance zones and gap dimensions (batched to once per task). */
export function refreshDynamic(): void {
  if (pending) return;
  pending = true;
  queueMicrotask(() => { pending = false; rebuildDynamic(); });
}
function rebuildDynamic(): void {
  clearGroup(clearG);
  clearGroup(gapG);
  const sel = getSelected();
  const show = ui.showClearances ? items : sel ? [sel] : [];
  for (const it of show) {
    const zone = clearancePoly(it);
    if (!zone) continue;
    const bad = clearanceBlockers(it, items).length > 0;
    clearG.add(fan(zone, 0.008, bad ? MAT.clearBad : MAT.clear));
    clearG.add(line(zone, 0.01, MAT.clearLine, true));
  }
  const labels: { at: Pt; text: string; cls: string }[] = [];
  if (sel) {
    for (const g of gapsFor(sel, items)) {
      gapG.add(dim(g.from, g.to, 0.02, MAT.gap));
      labels.push({ at: [(g.from[0] + g.to[0]) / 2, (g.from[1] + g.to[1]) / 2], text: fmt(g.mm), cls: 'gap' });
    }
  }
  setTags('gaps', labels);
  redraw();
}

/* ---------- Measure tool ---------- */
let mA: Pt | null = null, mB: Pt | null = null, mFixed = false;

/** Snap a plan point to 10 mm, and to nearby wall/furniture edges (within 80 mm). */
export function snapMeasure(p: Pt, from: Pt | null, axisLock: boolean): Pt {
  let [x, y] = p;
  if (axisLock && from) { if (Math.abs(x - from[0]) > Math.abs(y - from[1])) y = from[1]; else x = from[0]; }
  const rects = [...COLS, ...featRects];
  for (const it of items) {
    const fp = footprintPoly(it);
    rects.push([Math.min(...fp.map((v) => v[0])), Math.min(...fp.map((v) => v[1])), Math.max(...fp.map((v) => v[0])), Math.max(...fp.map((v) => v[1]))]);
  }
  let bx = 81, by = 81, sx = x, sy = y;
  for (const r of rects) {
    if (y > r[1] - 80 && y < r[3] + 80) for (const e of [r[0], r[2]]) { const d = Math.abs(e - x); if (d < bx) { bx = d; sx = e; } }
    if (x > r[0] - 80 && x < r[2] + 80) for (const e of [r[1], r[3]]) { const d = Math.abs(e - y); if (d < by) { by = d; sy = e; } }
  }
  if (!(axisLock && from && y === from[1])) y = by <= 80 ? sy : Math.round(y / 10) * 10;
  if (!(axisLock && from && x === from[0])) x = bx <= 80 ? sx : Math.round(x / 10) * 10;
  return [x, y];
}

function drawMeasure(): void {
  clearGroup(measureG);
  const labels: { at: Pt; text: string; cls: string }[] = [];
  if (mA) {
    measureG.add(fan(circle(mA, 45), 0.025, mat('#d6336c', 0.9)));
    if (mB) {
      measureG.add(dim(mA, mB, 0.025, MAT.measure));
      measureG.add(fan(circle(mB, 45), 0.025, mat('#d6336c', 0.9)));
      const dx = mB[0] - mA[0], dy = mB[1] - mA[1];
      const parts = Math.abs(dx) > 1 && Math.abs(dy) > 1 ? `  (${fmt(Math.abs(dx))} × ${fmt(Math.abs(dy))})` : '';
      labels.push({ at: [(mA[0] + mB[0]) / 2, (mA[1] + mB[1]) / 2], text: fmt(Math.hypot(dx, dy)) + parts, cls: 'measure' });
    }
  }
  setTags('measure', labels);
  redraw();
}
const circle = (c: Pt, r: number): Pt[] => Array.from({ length: 16 }, (_, i) => [c[0] + Math.cos((i / 16) * 2 * Math.PI) * r, c[1] + Math.sin((i / 16) * 2 * Math.PI) * r] as Pt);

/** Click on the floor while measuring: first click = start, second = end, third starts again. */
export function measureClick(p: Pt, axisLock: boolean): void {
  if (!mA || mFixed) { mA = snapMeasure(p, null, false); mB = null; mFixed = false; }
  else { mB = snapMeasure(p, mA, axisLock); mFixed = true; }
  drawMeasure();
}
export function measureHover(p: Pt, axisLock: boolean): void {
  if (!mA || mFixed) return;
  mB = snapMeasure(p, mA, axisLock);
  drawMeasure();
}
export function setMeasuring(on: boolean): void {
  ui.measuring = on;
  $('tMeasure').classList.toggle('on', on);
  viewport.classList.toggle('measuring', on);
  if (!on) { mA = mB = null; mFixed = false; drawMeasure(); }
  else toast('Measure: click two points on the floor · Shift = straight line · Esc to stop');
}

export function initOverlays(): void {
  buildDoors();
  doorsG.visible = ui.showDoors;
  hooks.placed = refreshDynamic;
  const tDoors = $('tDoors'), tClear = $('tClear'), tMeasure = $('tMeasure');
  tDoors.classList.toggle('on', ui.showDoors);
  tDoors.onclick = () => { ui.showDoors = !ui.showDoors; doorsG.visible = ui.showDoors; tDoors.classList.toggle('on', ui.showDoors); redraw(); };
  tClear.onclick = () => { ui.showClearances = !ui.showClearances; tClear.classList.toggle('on', ui.showClearances); refreshDynamic(); };
  tMeasure.onclick = () => setMeasuring(!ui.measuring);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.measuring) setMeasuring(false); });

  // Gaps listed in the inspector too.
  const names = { up: '↑', down: '↓', left: '←', right: '→' } as const;
  inspectorExtras.push(() => {
    const sel = getSelected();
    if (!sel) return '';
    const g = gapsFor(sel, items);
    return g.length ? 'Free space: ' + g.map((x) => `${names[x.dir]} ${x.mm.toLocaleString('en-SG')}`).join(' · ') + ' mm' : '';
  });
  refreshDynamic();
}
