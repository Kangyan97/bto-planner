import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { setMaxAnisotropy } from '../textures/textures';

/*
 * The prototype ran on three r128, which had no colour management and "legacy" light units.
 * These settings reproduce that look on current three:
 *  - colours/textures are used as-is (no sRGB conversion in or out),
 *  - light intensities are scaled by PI to match the old non-physical units.
 */
THREE.ColorManagement.enabled = false;
const LEGACY_LIGHT = Math.PI;

export const viewport = document.getElementById('viewport') as HTMLElement;

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap was removed from three
viewport.insertBefore(renderer.domElement, viewport.firstChild);
export const dom = renderer.domElement;
setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

export const scene = new THREE.Scene();
const cssVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#e9ecef';
scene.background = new THREE.Color(cssVar('--view'));

export const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);

/** root is mirrored for "Mirror plan"; everything plan-related hangs off it. */
export const root = new THREE.Group(); scene.add(root);
export const wallsGroup = new THREE.Group(); root.add(wallsGroup);
export const featGroup = new THREE.Group(); wallsGroup.add(featGroup);
export const curtGroup = new THREE.Group(); wallsGroup.add(curtGroup);
export const furnGroup = new THREE.Group(); root.add(furnGroup);
export const floorGroup = new THREE.Group(); root.add(floorGroup);
export const fixedGroup = new THREE.Group(); root.add(fixedGroup);

/**
 * Room reflections. Current three ignores material.envMapIntensity for scene.environment, so the
 * styled materials get this texture as their own envMap (see applyMaterials) to keep per-material intensities.
 */
export let envTexture: THREE.Texture | null = null;
try {
  const pm = new THREE.PMREMGenerator(renderer);
  envTexture = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pm.dispose();
} catch { /* no env map on very old GPUs */ }

const hemi = new THREE.HemisphereLight(0xffffff, 0xb9b2a8, 0.42 * LEGACY_LIGHT);
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffffff, 0.55 * LEGACY_LIGHT);
sun.position.set(-4, 17, 22);
sun.target.position.set(6.6, 0, 4.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera;
sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 60;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
scene.add(sun);
scene.add(sun.target);

/** Rendering is on demand: call redraw() after any change. */
export const renderState = { dirty: true };
export function redraw(): void { renderState.dirty = true; }
