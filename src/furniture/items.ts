import * as THREE from 'three';
import { MM, rad } from '../plan/units';
import { STARTER, type Size } from '../plan/starter';
import { CAT } from '../catalog/catalog';
import { fits, moveItem, placeFree, resolve } from '../collision/collision';
import { furnGroup, redraw } from '../render/scene';
import { disposeTree } from '../render/geometry';
import { blockersOf, elevationFor, type ItemData } from './body';
import { issuesFor, worstLevel } from './checks';

interface Marks { mark: THREE.Group; plane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; line: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>; front: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> }

export interface Item extends ItemData {
  group: THREE.Group | null;
  marks?: Marks;
}

export const items: Item[] = [];
let uid = 1;
let sel: Item | null = null;
export const getSelected = (): Item | null => sel;

/** Furniture-vs-furniture blocking (walls always block). */
export const settings = { blockOverlaps: true };

/** UI hooks, wired up in main.ts. */
export const hooks = {
  /** Selection changed or the selected item needs its inspector refreshed. */
  selection: () => {},
  /** Layout changed (item moved/added/removed). */
  changed: () => {},
  /** Called after any item is placed/rebuilt (for overlays that follow furniture). */
  placed: () => {},
};

const noRaycast = () => {};
const obstacles = (it: Item) => (settings.blockOverlaps ? blockersOf(it, items) : []);

/** Push an item out of walls and (if enabled) other furniture. */
export function resolveItem(it: Item): void {
  resolve(it, obstacles(it));
  it.z = elevationFor(it, items);
}

/** Move an item towards (nx, ny), sliding along walls/furniture. */
export function moveTo(it: Item, nx: number, ny: number): void {
  moveItem(it, nx, ny, obstacles(it));
  it.z = elevationFor(it, items);
}

export function build(it: Item): void {
  const def = CAT[it.cat];
  if (it.group) { furnGroup.remove(it.group); disposeTree(it.group); }
  const g = new THREE.Group();
  g.userData.uid = it.uid;
  const b = new THREE.Group();
  b.position.y = def.lift ? def.lift * MM : 0;
  g.add(b);
  def.build(b, it.w, it.d, it.h, it);

  // Selection / problem marker: footprint fill + outline + front bar (drawn on the floor).
  const mark = new THREE.Group(); mark.visible = false;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(it.w * MM, it.d * MM), new THREE.MeshBasicMaterial({ color: '#3b82f6', transparent: true, opacity: 0.28, depthWrite: false }));
  plane.rotation.x = -Math.PI / 2; plane.position.y = 0.012; plane.raycast = noRaycast;
  const hw = (it.w * MM) / 2, hd = (it.d * MM) / 2;
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-hw, 0, -hd), new THREE.Vector3(hw, 0, -hd), new THREE.Vector3(hw, 0, hd), new THREE.Vector3(-hw, 0, hd), new THREE.Vector3(-hw, 0, -hd)]), new THREE.LineBasicMaterial({ color: '#3b82f6' }));
  line.position.y = 0.014; line.raycast = noRaycast;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(0.5, hw * 1.2), 0.04), new THREE.MeshBasicMaterial({ color: '#3b82f6' }));
  front.rotation.x = -Math.PI / 2; front.position.set(0, 0.015, hd + 0.03); front.raycast = noRaycast;
  mark.add(plane, line, front);
  g.add(mark);
  it.marks = { mark, plane, line, front };
  it.group = g;
  furnGroup.add(g);
  place(it);
}

/** Sync the 3D group to the item's x/y/rot/z and refresh every marker (one move can affect others). */
export function place(it: Item): void {
  const g = it.group!;
  g.position.set(it.x * MM, it.z * MM, it.y * MM);
  g.rotation.y = rad(it.rot);
  refreshAllMarks();
  redraw();
  hooks.placed();
}

const MARK_COLOURS = { ok: '#3b82f6', warn: '#e09b1a', error: '#e5484d' };

function refreshMark(it: Item): void {
  if (!it.marks) return;
  const u = it.marks, lvl = worstLevel(issuesFor(it, items)), show = sel === it || lvl !== null, col = MARK_COLOURS[lvl || 'ok'];
  u.plane.material.color.set(col); u.line.material.color.set(col); u.front.material.color.set(col);
  // Markers stay on the floor even when the item stands on a surface.
  u.mark.position.y = -it.z * MM;
  u.mark.visible = show;
  for (const c of u.mark.children) c.visible = show;
}

export function refreshAllMarks(): void { for (const i of items) refreshMark(i); }

/** Recompute elevation of all stackable items (after a surface moved or was removed). */
export function restackAll(): void {
  for (const i of items) {
    const z = elevationFor(i, items);
    if (z !== i.z && i.group) { i.z = z; i.group.position.y = z * MM; }
  }
}

/** Add an item. findSpace: if it lands on other furniture, move it to the nearest free floor spot (new/duplicated items). */
export function addItem(catId: string, x: number, y: number, rot = 0, o: Size = {}, opts: { findSpace?: boolean } = {}): Item {
  const def = CAT[catId];
  const it: Item = { uid: uid++, cat: catId, w: o.w || def.w, d: o.d || def.d, h: o.h || def.h, x, y, rot, z: 0, group: null };
  items.push(it);
  if (opts.findSpace && settings.blockOverlaps) placeFree(it, obstacles(it), fits);
  else resolve(it); // walls only: loading a layout never shoves furniture around
  it.z = elevationFor(it, items);
  build(it);
  return it;
}

export function removeItem(it: Item): void {
  const i = items.indexOf(it);
  if (i >= 0) items.splice(i, 1);
  if (it.group) { furnGroup.remove(it.group); disposeTree(it.group); }
  if (sel === it) select(null);
  restackAll();
  refreshAllMarks();
  redraw();
  hooks.placed();
  hooks.changed();
}

export function select(it: Item | null): void {
  sel = it;
  refreshAllMarks();
  hooks.selection();
  hooks.placed();
  redraw();
}

/** Re-run wall collision (feature walls change with style) and rebuild meshes (after a style change). */
export function rebuildAll(): void {
  for (const it of items) { resolve(it); it.z = elevationFor(it, items); build(it); }
}

/** Called after an item moved or changed size: restack decor and refresh markers. */
export function afterEdit(it: Item): void {
  place(it);
  restackAll();
  refreshAllMarks();
}

export function clearItems(): void {
  while (items.length) {
    const it = items.pop()!;
    if (it.group) { furnGroup.remove(it.group); disposeTree(it.group); }
  }
  sel = null;
  hooks.selection();
  hooks.placed();
  redraw();
}

export function loadStarter(): void {
  clearItems();
  for (const s of STARTER) addItem(s[0], s[1], s[2], s[3], s[4]);
  select(null);
}

export const findByUid = (id: number): Item | undefined => items.find((i) => i.uid === id);
