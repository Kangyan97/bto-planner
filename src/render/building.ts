import * as THREE from 'three';
import { MM, WALL_H, rad, type Rect } from '../plan/units';
import { ZONES } from '../plan/zones';
import { WALLS, PARAPETS, COLUMNS, FIXTURES, CURTAIN_WINDOWS, wallFrame, sortedOpenings, type WallSpec } from '../plan/walls';
import { setFeatureRects } from '../collision/collision';
import { S, type FeatureDef } from '../styles/styles';
import { scene, wallsGroup, featGroup, curtGroup, floorGroup, fixedGroup } from './scene';
import { M, FM } from './materials';
import { mk, uvScale, clearGroup } from './geometry';

/** Floor slabs per zone + a large ground plane. */
export function buildFloors(): void {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#dfe2e4', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(6.6, -0.1, 4.5); ground.receiveShadow = true;
  scene.add(ground);
  for (const z of Object.values(ZONES)) {
    const sh = new THREE.Shape();
    z.poly.forEach((p, i) => { if (i === 0) sh.moveTo(p[0] * MM, -p[1] * MM); else sh.lineTo(p[0] * MM, -p[1] * MM); });
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false });
    const m = new THREE.Mesh(geo, FM[z.type]);
    m.rotation.x = -Math.PI / 2; m.position.y = -0.08; m.receiveShadow = true;
    floorGroup.add(m);
  }
}

/** Wall meshes with door/window openings. Collision rects come from plan/walls.ts. */
function wallMeshes(w: WallSpec): void {
  const f = wallFrame(w), t = w.t, H = w.h || WALL_H, mat = M[w.rc ? 'rc' : 'wall'];
  const seg = (s: number, e: number, y0: number, y1: number, m: THREE.Material, cast = true) => {
    const len = e - s, hh = y1 - y0;
    if (len < 1 || hh < 1) return null;
    const cx = f.x1 + f.ux * (s + len / 2), cy = f.y1 + f.uy * (s + len / 2);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry((f.horiz ? len : t) * MM, hh * MM, (f.horiz ? t : len) * MM), m);
    mesh.position.set(cx * MM, (y0 + hh / 2) * MM, cy * MM);
    if (cast) { mesh.castShadow = true; mesh.receiveShadow = true; }
    wallsGroup.add(mesh);
    return mesh;
  };
  let cur = -t / 2;
  for (const op of sortedOpenings(w)) {
    const sill = op.sill || 0;
    seg(cur, op.p, 0, H, mat);
    seg(op.p, op.p + op.w, 0, sill, mat);
    seg(op.p, op.p + op.w, sill + op.h, H, mat);
    if (op.k === 'win') {
      const g = seg(op.p, op.p + op.w, sill, sill + op.h, M.glass, false);
      if (g) g.scale.set(f.horiz ? 1 : 0.12, 1, f.horiz ? 0.12 : 1);
    }
    cur = op.p + op.w;
  }
  seg(cur, f.L + t / 2, 0, H, mat);
}

export function buildWalls(): void {
  WALLS.forEach(wallMeshes);
  for (const c of COLUMNS) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(c[2] * MM, WALL_H * MM, c[3] * MM), M.rc);
    m.position.set((c[0] + c[2] / 2) * MM, (WALL_H * MM) / 2, (c[1] + c[3] / 2) * MM);
    m.castShadow = m.receiveShadow = true;
    wallsGroup.add(m);
  }
  PARAPETS.forEach(wallMeshes);
}

/** WCs and basins (their collision rects are in plan/walls.ts). */
export function buildFixtures(): void {
  for (const fx of FIXTURES) {
    const g = new THREE.Group();
    if (fx.kind === 'wc') { mk('ceramic', 380, 420, 170, 0, 210, -250, g); mk('ceramic', 360, 380, 520, 0, 190, 0, g); }
    else { mk('ceramic', 500, 120, 380, 0, 850, 0, g); mk('ceramic', 180, 800, 160, 0, 400, -110, g); }
    g.position.set(fx.x * MM, 0, fx.y * MM);
    g.rotation.y = rad(fx.rot);
    fixedGroup.add(g);
  }
}

/** Feature-wall panels (TV wall + bed-head wall). They also become colliders. */
export function buildFeatures(): void {
  clearGroup(featGroup);
  const f = S().feat, rects: Rect[] = [];
  const panel = (def: FeatureDef | null, x0: number, y0: number, x1: number, y1: number, paintKey: string) => {
    if (!def) return;
    let mat: THREE.MeshStandardMaterial;
    if (def.m === 'paint') {
      // Each painted panel gets its own material so the TV and bed walls can differ (the prototype shared one).
      mat = M[paintKey]; mat.color.set(def.c); mat.map = null;
    } else {
      mat = M[def.m];
      if (def.m !== 'brick') mat.color.set(def.c);
    }
    const sx = x1 - x0, sz = y1 - y0;
    const g = new THREE.BoxGeometry(sx * MM, WALL_H * MM, sz * MM);
    uvScale(g, sx, WALL_H, sz, true);
    const m = new THREE.Mesh(g, mat);
    m.position.set((x0 + sx / 2) * MM, (WALL_H * MM) / 2, (y0 + sz / 2) * MM);
    m.castShadow = false; m.receiveShadow = true;
    featGroup.add(m);
    rects.push([x0, y0, x1, y1]);
  };
  const tvTh = f.tv && f.tv.m === 'paint' ? 4 : 15, bedTh = f.bed && f.bed.m === 'paint' ? 4 : 15;
  panel(f.tv, 9275, 1275, 9275 + tvTh, 3150, 'paint');
  panel(f.bed, 3150 - bedTh, 250, 3150, 2350, 'paint2');
  setFeatureRects(rects);
}

/** Curtains, sheers and rods on the main windows. */
export function buildCurtains(): void {
  clearGroup(curtGroup);
  const c = S().curtain;
  M.curtain.color.set(c.c);
  for (const w of CURTAIN_WINDOWS) {
    const hw = 75, pw = Math.max(380, Math.min(780, w.len * 0.27));
    const box = (role: string, t0: number, t1: number, off: number, th: number, y0: number, y1: number) => {
      const len = t1 - t0, tc = (t0 + t1) / 2;
      let sx: number, sz: number, px: number, pz: number;
      if (w.ax === 'x') { sx = len; sz = th; px = w.x + tc; pz = w.y + w.ny * off; }
      else { sx = th; sz = len; px = w.x + w.nx * off; pz = w.y + tc; }
      const geo = new THREE.BoxGeometry(sx * MM, (y1 - y0) * MM, sz * MM);
      uvScale(geo, sx, y1 - y0, sz, true);
      const m = new THREE.Mesh(geo, role === 'sheer' ? M.sheer : M[role]);
      m.position.set(px * MM, ((y0 + y1) / 2) * MM, pz * MM);
      m.castShadow = false; m.receiveShadow = role !== 'sheer';
      curtGroup.add(m);
      return m;
    };
    box('curtain', -90, pw, hw + 42, 50, 40, 2300);
    box('curtain', w.len - pw, w.len + 90, hw + 42, 50, 40, 2300);
    box('sheer', 0, w.len, hw + 16, 10, 60, 2290);
    box('metal', -140, w.len + 140, hw + 62, 18, 2310, 2340);
    M.metal.needsUpdate = true;
  }
}
