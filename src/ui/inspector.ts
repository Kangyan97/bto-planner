import { CAT } from '../catalog/catalog';
import { normRot } from '../collision/collision';
import { addItem, afterEdit, build, getSelected, items, moveTo, removeItem, resolveItem, restackAll, select } from '../furniture/items';
import { issuesFor } from '../furniture/checks';
import { $ } from './dom';

const num = (id: string) => $<HTMLInputElement>(id);

/** Extra lines for the status area (gaps to walls etc.), provided by other modules. */
export const inspectorExtras: Array<() => string> = [];

/** Refresh the "Selected item" panel. live=true skips overwriting a field the user is typing in. */
export function refreshInspector(live?: boolean): void {
  const it = getSelected();
  $('insEmpty').hidden = !!it;
  $('insBody').hidden = !it;
  if (!it) return;
  $('insName').textContent = CAT[it.cat].name;
  if (!live || document.activeElement?.tagName !== 'INPUT') {
    num('inW').value = String(it.w); num('inD').value = String(it.d); num('inH').value = String(it.h);
    num('inX').value = String(Math.round(it.x)); num('inY').value = String(Math.round(it.y)); num('inR').value = String(it.rot);
  }
  const issues = issuesFor(it, items), s = $('insStatus');
  s.innerHTML = '';
  if (!issues.length) {
    const ok = document.createElement('div');
    ok.textContent = 'Fits inside the flat.';
    s.appendChild(ok);
  }
  for (const i of issues) {
    const d = document.createElement('div');
    d.className = i.level === 'error' ? 'bad' : 'warn';
    d.textContent = (i.level === 'error' ? '✖ ' : '⚠ ') + i.text;
    s.appendChild(d);
  }
  for (const f of inspectorExtras) {
    const t = f();
    if (!t) continue;
    const d = document.createElement('div');
    d.className = 'muted';
    d.textContent = t;
    s.appendChild(d);
  }
  s.className = 'status';
}

/** Called after any layout change. */
export const changeListeners: Array<() => void> = [];
export function changed(): void {
  refreshInspector(true);
  for (const f of changeListeners) f();
}

function applyInputs(): void {
  const it = getSelected();
  if (!it) return;
  const w = +num('inW').value, d = +num('inD').value, h = +num('inH').value;
  it.x = +num('inX').value; it.y = +num('inY').value; it.rot = normRot(+num('inR').value || 0);
  if (w >= 100 && d >= 100 && h >= 10 && (w !== it.w || d !== it.d || h !== it.h)) { it.w = w; it.d = d; it.h = h; resolveItem(it); build(it); restackAll(); }
  else { resolveItem(it); afterEdit(it); }
  refreshInspector();
  changed();
}

export function rotate(deg: number): void {
  const it = getSelected();
  if (!it) return;
  it.rot = normRot(it.rot + deg);
  resolveItem(it); afterEdit(it); refreshInspector(); changed();
}

export function duplicateSelected(): void {
  const it = getSelected();
  if (!it) return;
  const n = addItem(it.cat, it.x + 300, it.y + 300, it.rot, { w: it.w, d: it.d, h: it.h }, { findSpace: true });
  select(n); changed();
}

export function deleteSelected(): void { const it = getSelected(); if (it) removeItem(it); }

export function initInspector(): void {
  for (const id of ['inW', 'inD', 'inH', 'inX', 'inY', 'inR']) num(id).addEventListener('change', applyInputs);
  $('rotL').onclick = () => rotate(-90);
  $('rotR').onclick = () => rotate(90);
  $('dup').onclick = duplicateSelected;
  $('del').onclick = deleteSelected;

  document.addEventListener('keydown', (e) => {
    const t = (e.target as HTMLElement).tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const it = getSelected();
    if (!it) return;
    const k = e.key;
    if (k === 'r' || k === 'R') rotate(e.shiftKey ? -90 : 90);
    else if (k === 'q' || k === 'Q') rotate(-15);
    else if (k === 'e' || k === 'E') rotate(15);
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); removeItem(it); }
    else if (k.startsWith('Arrow')) {
      e.preventDefault();
      const st = e.shiftKey ? 10 : 50;
      let nx = it.x, ny = it.y;
      if (k === 'ArrowLeft') nx -= st;
      if (k === 'ArrowRight') nx += st;
      if (k === 'ArrowUp') ny -= st;
      if (k === 'ArrowDown') ny += st;
      moveTo(it, nx, ny); afterEdit(it); refreshInspector(); changed();
    }
  });
}
