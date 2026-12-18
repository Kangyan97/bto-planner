import * as THREE from 'three';
import { MM } from '../plan/units';
import { ZONES } from '../plan/zones';
import { camera, redraw, root, viewport, wallsGroup } from '../render/scene';
import { controls } from './interaction';
import { changed } from './inspector';
import { $ } from './dom';
import { ui, type WallMode } from './state';
import { settings } from '../furniture/items';

/* ---------- Wall display mode ---------- */
export function setWalls(m: WallMode): void {
  ui.wallMode = m;
  wallsGroup.visible = m !== 'none';
  wallsGroup.scale.y = m === 'half' ? 0.4 : 1;
  document.querySelectorAll<HTMLElement>('[data-walls]').forEach((b) => b.classList.toggle('on', b.dataset.walls === m));
  redraw();
}

/* ---------- Mirror plan ---------- */
export function setMirror(on: boolean): void {
  ui.mirrored = on;
  root.scale.x = on ? -1 : 1;
  root.position.x = on ? 13.31 : 0;
  root.updateMatrixWorld(true);
  $('tMirror').classList.toggle('on', on);
  redraw();
  changed();
}

/* ---------- Room labels (HTML overlays projected from plan points) ---------- */
const labelEls: Record<string, HTMLElement> = {};
const _v = new THREE.Vector3();
export function initLabels(): void {
  for (const [k, z] of Object.entries(ZONES)) {
    const d = document.createElement('div');
    d.className = 'lbl';
    d.innerHTML = '<b>' + z.name + '</b><br>' + z.area.toFixed(1) + ' m²';
    $('labels').appendChild(d);
    labelEls[k] = d;
  }
}
export function updateLabels(): void {
  const W = viewport.clientWidth, H = viewport.clientHeight, eye = ui.wallMode === 'full' && camera.position.y < 2.4;
  for (const [k, el] of Object.entries(labelEls)) {
    if (!ui.showLabels || eye) { el.style.display = 'none'; continue; }
    const z = ZONES[k];
    _v.set(z.lab[0] * MM, 0.05, z.lab[1] * MM);
    root.localToWorld(_v);
    _v.project(camera);
    if (_v.z > 1 || _v.z < -1) { el.style.display = 'none'; continue; }
    el.style.display = 'block';
    el.style.left = ((_v.x + 1) / 2) * W + 'px';
    el.style.top = ((1 - _v.y) / 2) * H + 'px';
  }
}

/* ---------- Camera presets (plan-local metres; converted through root so mirroring works) ---------- */
type V3 = [number, number, number];
interface Preset { label: string; pos: V3; tgt: V3; walls: WallMode; room?: string; fov?: number }
export const PRESETS: Record<string, Preset> = {
  overview: { label: 'Overview', pos: [14.2, 11.5, 15.5], tgt: [6.6, 0, 4.4], walls: 'half' },
  top: { label: 'Top-down', pos: [6.65, 19.5, 5.0], tgt: [6.65, 0, 4.5], walls: 'half' },
  living: { label: 'Living', pos: [12.65, 1.55, 1.5], tgt: [9.8, 0.85, 3.2], walls: 'full', room: 'living', fov: 68 },
  mb: { label: 'Main bed', pos: [0.45, 1.5, 3.35], tgt: [2.5, 0.5, 1.0], walls: 'full', room: 'mb', fov: 70 },
  b1: { label: 'Bed 2', pos: [6.1, 1.55, 3.1], tgt: [4.2, 0.8, 0.8], walls: 'full', room: 'b1', fov: 68 },
  b2: { label: 'Bed 3', pos: [9.1, 1.55, 3.1], tgt: [7.4, 0.8, 0.7], walls: 'full', room: 'b2', fov: 68 },
  kitchen: { label: 'Kitchen', pos: [8.3, 1.6, 5.5], tgt: [9.4, 0.8, 7.7], walls: 'full', room: 'kitchen', fov: 70 },
};

interface Tween { t0: number; dur: number; p0: THREE.Vector3; t0v: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; f0: number; f1: number }
let tween: Tween | null = null;

const toWorld = (a: V3) => root.localToWorld(new THREE.Vector3(a[0], a[1], a[2]));

export function goPreset(k: string, instant?: boolean): void {
  const p = PRESETS[k];
  setWalls(p.walls);
  if (p.room) $<HTMLSelectElement>('spawnRoom').value = p.room;
  const pos = toWorld(p.pos), tgt = toWorld(p.tgt), fov = p.fov || 40;
  // Whole-flat views were framed for a landscape viewport; on a portrait/phone screen pull back so it all fits.
  if (!p.room && camera.aspect < 1.45) pos.sub(tgt).multiplyScalar(Math.min(1.9, Math.pow(1.45 / camera.aspect, 0.6))).add(tgt);
  if (instant) {
    camera.position.copy(pos); controls.target.copy(tgt); camera.fov = fov; camera.updateProjectionMatrix(); controls.update(); redraw();
    return;
  }
  tween = { t0: performance.now(), dur: 650, p0: camera.position.clone(), t0v: controls.target.clone(), p1: pos, t1: tgt, f0: camera.fov, f1: fov };
  redraw();
}

/** Advance the camera tween. Returns true while animating. */
export function stepTween(now: number): boolean {
  if (!tween) return false;
  const k = Math.min(1, (now - tween.t0) / tween.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  camera.position.lerpVectors(tween.p0, tween.p1, e);
  controls.target.lerpVectors(tween.t0v, tween.t1, e);
  camera.fov = tween.f0 + (tween.f1 - tween.f0) * e;
  camera.updateProjectionMatrix();
  if (k >= 1) tween = null;
  return true;
}

/* ---------- Toolbar ---------- */
export function initToolbar(): void {
  const presetBox = $('presets');
  for (const k of Object.keys(PRESETS)) {
    const b = document.createElement('button');
    b.className = 'btn'; b.textContent = PRESETS[k].label;
    b.onclick = () => goPreset(k);
    presetBox.appendChild(b);
  }
  document.querySelectorAll<HTMLElement>('[data-walls]').forEach((b) => { b.onclick = () => setWalls(b.dataset.walls as WallMode); });
  const tLabels = $('tLabels'), tSnap = $('tSnap');
  tLabels.onclick = () => { ui.showLabels = !ui.showLabels; tLabels.classList.toggle('on', ui.showLabels); redraw(); };
  tLabels.classList.add('on');
  tSnap.onclick = () => { ui.snap = !ui.snap; tSnap.classList.toggle('on', ui.snap); };
  tSnap.classList.add('on');
  const tBlock = $('tBlock');
  tBlock.onclick = () => { settings.blockOverlaps = !settings.blockOverlaps; tBlock.classList.toggle('on', settings.blockOverlaps); };
  tBlock.classList.toggle('on', settings.blockOverlaps);
  $('tMirror').onclick = () => { setMirror(!ui.mirrored); goPreset('overview', true); };
}
