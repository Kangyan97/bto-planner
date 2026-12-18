import * as THREE from 'three';
import { envTexture, sun } from './scene';
import { tx } from '../textures/textures';
import { S, styleState } from '../styles/styles';
import type { ZoneType } from '../plan/zones';

/** Shared materials by role. Builders refer to these by name; applyMaterials() restyles them in place. */
export const M: Record<string, THREE.MeshStandardMaterial> = {};

const stdMat = (c: THREE.ColorRepresentation, r?: number) => new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.85 : r, metalness: 0 });

for (const k of ['wall', 'rc', 'wood', 'woodDark', 'fabric', 'fabric2', 'accent', 'metal', 'leather', 'front', 'seam', 'marble', 'cane', 'rug', 'curtain', 'slat', 'brick', 'flute', 'paint', 'paint2']) M[k] = stdMat('#ffffff');
M.white = stdMat('#f1f1ee'); M.black = stdMat('#1b1c1e', 0.45); M.appliance = stdMat('#d5d9dc', 0.35); M.counter = stdMat('#e9e7e2', 0.3);
M.ceramic = stdMat('#f3f3f1', 0.2);
M.plant = new THREE.MeshStandardMaterial({ color: '#527a4b', roughness: 0.85, flatShading: true });
M.pot = stdMat('#8d7f73', 0.6);
M.shade = new THREE.MeshStandardMaterial({ color: '#fff1d1', emissive: '#ffdc9a', emissiveIntensity: 0.55, roughness: 0.9 });
M.glass = new THREE.MeshStandardMaterial({ color: '#9cc6e6', transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false });
M.sheer = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.32, roughness: 1, depthWrite: false, side: THREE.DoubleSide });
M.art = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
M.marble.roughness = 0.18; M.fabric.roughness = 0.95; M.fabric2.roughness = 0.95; M.leather.roughness = 0.5; M.front.roughness = 0.5; M.woodDark.roughness = 0.6; M.wood.roughness = 0.65;
M.curtain.side = THREE.DoubleSide; M.cane.roughness = 0.8;

/** Floor materials by zone type. */
export const FM: Record<ZoneType, THREE.MeshStandardMaterial> = {
  living: new THREE.MeshStandardMaterial({ roughness: 0.35 }),
  bed: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
  wet: new THREE.MeshStandardMaterial({ map: tx('wet'), roughness: 0.4 }),
  ledge: new THREE.MeshStandardMaterial({ color: '#b9bcbe', roughness: 0.95 }),
};

export function setMap(mat: THREE.MeshStandardMaterial, name: string | null): void {
  const t = name ? tx(name) : null;
  if (mat.map !== t) { mat.map = t; mat.needsUpdate = true; }
}
export function darker(hex: THREE.ColorRepresentation, k: number): THREE.Color {
  return new THREE.Color(hex).multiplyScalar(k);
}
export function setWallColor(hex: string): void {
  M.wall.color.set(hex);
  M.rc.color.copy(darker(hex, 0.82));
}

export function applyMaterials(): void {
  const s = S(), key = styleState.key;
  for (const r of ['wood', 'woodDark', 'fabric', 'fabric2', 'accent', 'leather'] as const) { M[r].color.set(s[r]); setMap(M[r], s.maps[r]); }
  M.metal.color.set(s.metal); M.metal.metalness = s.metalP.m; M.metal.roughness = s.metalP.r; M.metal.envMapIntensity = 1.4;
  M.front.color.set(s.front.color); setMap(M.front, s.front.map); M.front.roughness = key === 'luxe' ? 0.28 : 0.55;
  M.seam.color.copy(darker(s.front.color, 0.45));
  M.cane.color.set(key === 'bio' ? '#dcc79f' : '#e4d2a8'); setMap(M.cane, 'cane');
  M.marble.color.set('#f2efe9'); setMap(M.marble, 'marble');
  M.counter.color.set(s.counter.color); setMap(M.counter, s.counter.map); M.counter.roughness = s.counter.map === 'marble' ? 0.15 : 0.3;
  M.pot.color.set(s.pot);
  M.rug.color.set('#ffffff'); setMap(M.rug, s.rug);
  M.curtain.color.set(s.curtain.c); setMap(M.curtain, 'pleat');
  M.slat.color.set('#ffffff'); setMap(M.slat, 'slat');
  M.brick.color.set('#ffffff'); setMap(M.brick, 'brick');
  M.flute.color.set('#ffffff'); setMap(M.flute, 'flute');
  setMap(M.wall, 'plaster'); setMap(M.rc, 'concrete');
  M.art.map = tx(s.art.k); M.art.needsUpdate = true;
  FM.living.color.set(s.floorLiving); setMap(FM.living, s.floors.liv);
  FM.living.roughness = key === 'luxe' ? 0.12 : key === 'industrial' ? 0.3 : 0.4;
  FM.bed.color.set(s.floorBed); setMap(FM.bed, s.floors.bed); FM.bed.roughness = key === 'luxe' ? 0.25 : 0.6;
  FM.wet.color.set(s.floorWet);
  sun.color.set(s.sun);
  for (const k of Object.keys(M)) if (k !== 'metal' && k !== 'marble' && k !== 'glass') M[k].envMapIntensity = 0.25;
  M.marble.envMapIntensity = 0.5;
  for (const m of Object.values(FM)) m.envMapIntensity = 0.25;
  if (key === 'luxe') FM.living.envMapIntensity = 0.6;
  M.metal.envMapIntensity = 0.9;
  for (const m of [...Object.values(M), ...Object.values(FM)]) {
    if (m.envMap !== envTexture) { m.envMap = envTexture; m.needsUpdate = true; }
  }
}
