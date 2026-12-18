import './style.css';
import { camera, dom, redraw, renderer, renderState, root, scene, viewport } from './render/scene';
import { applyMaterials } from './render/materials';
import { buildCurtains, buildFeatures, buildFixtures, buildFloors, buildWalls } from './render/building';
import { COLS } from './collision/collision';
import { addItem, afterEdit, hooks, items, loadStarter, moveTo, resolveItem, select, type Item } from './furniture/items';
import { issuesFor } from './furniture/checks';
import { controls } from './ui/interaction';
import { changed, initInspector, refreshInspector } from './ui/inspector';
import { goPreset, initLabels, initToolbar, setWalls, stepTween, updateLabels } from './ui/view';
import { applyStyle, initStylePanel } from './ui/stylePanel';
import { initLibrary, renderLibrary } from './ui/library';
import { initPersistence, loadFromHash, serialize } from './ui/persistence';
import { initHistory, redo, undo } from './ui/history';
import { initExporting } from './ui/exporting';
import { initOverlays, refreshDynamic, updateOverlayLabels } from './ui/overlays';
import { initShopping, shoppingList } from './ui/shopping';
import { initTouch, refreshSelBar } from './ui/touch';

hooks.selection = () => { refreshInspector(); refreshDynamic(); refreshSelBar(); };
hooks.changed = changed;

// Static geometry.
buildFloors();
buildWalls();
buildFixtures();

// UI.
initLabels();
initToolbar();
initLibrary();
initStylePanel();
initInspector();
initPersistence();
initExporting();
initOverlays();
initShopping();
initTouch();

function resize(): void {
  const w = viewport.clientWidth, h = viewport.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  dom.style.width = '100%';
  dom.style.height = '100%';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  redraw();
}
new ResizeObserver(resize).observe(viewport);
window.addEventListener('resize', resize);

function frame(now: number): void {
  requestAnimationFrame(frame);
  if (stepTween(now)) renderState.dirty = true;
  if (controls.update()) renderState.dirty = true;
  if (renderState.dirty) {
    renderState.dirty = false;
    updateLabels();
    updateOverlayLabels();
    renderer.render(scene, camera);
  }
}

// Boot.
renderLibrary();
resize();
setWalls('half');
applyMaterials();
buildFeatures();
buildCurtains();
loadStarter();
applyStyle('scandi');
goPreset('overview', true);
requestAnimationFrame(frame);
// A share link (#l=...) replaces the starter layout; then history starts from whatever is showing.
loadFromHash().finally(initHistory);

/** Test/debug handle (used by tests/e2e). */
declare global { interface Window { planner: unknown } }
window.planner = {
  render: () => { updateLabels(); renderer.render(scene, camera); },
  preset: goPreset, style: applyStyle, walls: setWalls, state: serialize,
  items, select, addItem, camera, controls, root, COLS,
  resolve: resolveItem,
  moveItem: (it: Item, x: number, y: number) => { moveTo(it, x, y); afterEdit(it); },
  place: afterEdit,
  issues: (it: Item) => issuesFor(it, items),
  undo, redo, shoppingList,
};
