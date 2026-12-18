import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MM } from '../plan/units';
import { camera, dom, furnGroup, redraw, root } from '../render/scene';
import { afterEdit, findByUid, moveTo, select, type Item } from '../furniture/items';
import { changed, refreshInspector } from './inspector';
import { ui } from './state';
import { measureClick, measureHover } from './overlays';

/* Picking & dragging. These listeners are registered BEFORE OrbitControls so a press on furniture
   can disable orbiting before the controls see it. */

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _p = new THREE.Vector3();

function setNdc(e: PointerEvent): void {
  const r = dom.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}

function pickItem(): Item | null {
  for (const h of ray.intersectObjects(furnGroup.children, true)) {
    let o: THREE.Object3D | null = h.object;
    while (o && o.userData.uid == null) o = o.parent;
    if (o) { const it = findByUid(o.userData.uid); if (it) return it; }
  }
  return null;
}

/** Ray/floor intersection in plan mm (accounts for mirroring). */
function groundPoint(): { x: number; y: number } | null {
  if (!ray.ray.intersectPlane(groundPlane, _p)) return null;
  const l = root.worldToLocal(_p.clone());
  return { x: l.x / MM, y: l.z / MM };
}

let drag: { it: Item; dx: number; dy: number; moved: boolean; id: number } | null = null;
let down: { x: number; y: number; hit: boolean; id: number } | null = null;
/** Pointers currently pressed on the canvas (more than one = pinch/two-finger gesture). */
const pressed = new Set<number>();

dom.addEventListener('pointerdown', (e) => {
  pressed.add(e.pointerId);
  if (e.button !== 0) return;
  if (pressed.size > 1) { down = null; return; } // second finger: a pinch/pan, never a tap or a new drag
  setNdc(e);
  if (ui.measuring) { down = { x: e.clientX, y: e.clientY, hit: true, id: e.pointerId }; return; } // orbit still works; a tap measures
  const hit = pickItem();
  down = { x: e.clientX, y: e.clientY, hit: !!hit, id: e.pointerId };
  if (hit) {
    select(hit);
    const p = groundPoint();
    if (p) {
      controls.enabled = false;
      drag = { it: hit, dx: hit.x - p.x, dy: hit.y - p.y, moved: false, id: e.pointerId };
      try { dom.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
  }
}, true);

dom.addEventListener('pointermove', (e) => {
  if (ui.measuring && !drag) {
    if (e.pointerType !== 'mouse' || pressed.size) return; // live preview follows the mouse only
    setNdc(e);
    const p = groundPoint();
    if (p) measureHover([p.x, p.y], e.shiftKey);
    return;
  }
  if (!drag || e.pointerId !== drag.id) return;
  setNdc(e);
  const p = groundPoint();
  if (!p) return;
  let nx = p.x + drag.dx, ny = p.y + drag.dy;
  if (ui.snap) { nx = Math.round(nx / 50) * 50; ny = Math.round(ny / 50) * 50; }
  if (Math.abs(nx - drag.it.x) > 0.5 || Math.abs(ny - drag.it.y) > 0.5) {
    moveTo(drag.it, nx, ny);
    drag.moved = true;
    afterEdit(drag.it);
    refreshInspector(true);
  }
});

function endDrag(e: PointerEvent): void {
  pressed.delete(e.pointerId);
  if (drag && e.pointerId !== drag.id) return;
  if (down && e.pointerId !== down.id) return;
  const tapSlop = e.pointerType === 'mouse' ? 4 : 10;
  if (ui.measuring) {
    if (down && e.type === 'pointerup' && Math.hypot(e.clientX - down.x, e.clientY - down.y) < tapSlop) {
      setNdc(e);
      const p = groundPoint();
      if (p) measureClick([p.x, p.y], e.shiftKey);
    }
    down = null;
    return;
  }
  if (drag) {
    const m = drag.moved;
    drag = null;
    controls.enabled = true;
    if (m) changed();
  } else if (down && !down.hit && Math.hypot(e.clientX - down.x, e.clientY - down.y) < tapSlop) select(null);
  down = null;
}
dom.addEventListener('pointerup', endDrag);
dom.addEventListener('pointercancel', endDrag);

export const controls = new OrbitControls(camera, dom);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.minDistance = 1;
controls.maxDistance = 40;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.screenSpacePanning = true;
controls.addEventListener('change', redraw);
