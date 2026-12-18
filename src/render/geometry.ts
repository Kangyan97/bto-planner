import * as THREE from 'three';
import { MM } from '../plan/units';
import { M } from './materials';

/** Rescale box UVs so textures tile at ~500 mm regardless of box size; swaps U/V on tall faces. */
export function uvScale(geo: THREE.BufferGeometry, sx: number, sy: number, sz: number, noSwap?: boolean): void {
  const uv = geo.attributes.uv as THREE.BufferAttribute, T = 500;
  const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) {
    const a = dims[f][0] / T, b = dims[f][1] / T, sw = !noSwap && b > a * 1.4;
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v, u0 = uv.getX(i), v0 = uv.getY(i);
      if (sw) uv.setXY(i, v0 * b, u0 * a); else uv.setXY(i, u0 * a, v0 * b);
    }
  }
  uv.needsUpdate = true;
}

/** Box of size (sx, sy, sz) mm centred at (px, py, pz) mm, material role `role`. */
export function mk(role: string, sx: number, sy: number, sz: number, px: number, py: number, pz: number, parent: THREE.Object3D, noSwap?: boolean): THREE.Mesh {
  const g = new THREE.BoxGeometry(sx * MM, sy * MM, sz * MM);
  uvScale(g, sx, sy, sz, noSwap);
  const m = new THREE.Mesh(g, M[role]);
  m.position.set(px * MM, py * MM, pz * MM);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function cyl(role: string, r: number, h: number, px: number, py: number, pz: number, parent: THREE.Object3D, seg?: number, rTop?: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry((rTop == null ? r : rTop) * MM, r * MM, h * MM, seg || 24), M[role]);
  m.position.set(px * MM, py * MM, pz * MM);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function ico(role: string, r: number, px: number, py: number, pz: number, parent: THREE.Object3D): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * MM, 1), M[role]);
  m.position.set(px * MM, py * MM, pz * MM);
  m.castShadow = true;
  parent.add(m);
  return m;
}

export function nocast<T extends THREE.Object3D>(m: T): T { m.castShadow = false; return m; }

export function disposeTree(g: THREE.Object3D): void {
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
}
export function clearGroup(g: THREE.Group): void {
  while (g.children.length) disposeTree(g.children.pop()!);
}
