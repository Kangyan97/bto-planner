import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { camera, dom, redraw, renderer, root, scene, viewport } from '../render/scene';
import { items, refreshAllMarks } from '../furniture/items';
import { download, stamp } from './persistence';
import { $, toast } from './dom';

/** Hide selection/problem markers while capturing, then put them back. */
async function withoutMarkers<T>(f: () => Promise<T> | T): Promise<T> {
  for (const i of items) if (i.marks) i.marks.mark.visible = false;
  try { return await f(); }
  finally { refreshAllMarks(); redraw(); }
}

/** Render the current view at 2x (min) resolution and download it as PNG. */
export async function savePhoto(): Promise<void> {
  const w = viewport.clientWidth, h = viewport.clientHeight, prev = renderer.getPixelRatio();
  const ratio = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  const blob = await withoutMarkers(() => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    renderer.render(scene, camera);
    // toBlob snapshots the canvas synchronously, before the drawing buffer is cleared.
    const p = new Promise<Blob | null>((res) => dom.toBlob(res, 'image/png'));
    renderer.setPixelRatio(prev);
    renderer.setSize(w, h, false);
    return p;
  });
  if (!blob) { toast('Could not capture the view'); return; }
  download(`bto-view-${stamp()}.png`, blob, 'image/png');
  toast(`Saved ${Math.round(w * ratio)}×${Math.round(h * ratio)} image`);
}

/** Export the flat (walls, floors, fixtures, furniture) as a binary glTF (.glb). */
export async function saveModel(): Promise<void> {
  toast('Preparing 3D model…');
  try {
    const data = await withoutMarkers(() => new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true }));
    download(`bto-model-${stamp()}.glb`, data as ArrayBuffer, 'model/gltf-binary');
    toast('3D model (.glb) downloaded');
  } catch (e) {
    console.error(e);
    toast('Could not export the 3D model');
  }
}

export function initExporting(): void {
  $('photo').onclick = () => { void savePhoto(); };
  $('model').onclick = () => { void saveModel(); };
}
