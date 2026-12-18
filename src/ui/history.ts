import { restore, serialize, type LayoutV2 } from './persistence';
import { changeListeners } from './inspector';
import { $, toast } from './dom';

/*
 * Undo/redo as whole-layout snapshots. Any change() schedules a snapshot (debounced so a colour-picker
 * drag or a burst of arrow-key nudges becomes one step). Undo/redo restore a snapshot without recording.
 */
const LIMIT = 100;
const stack: string[] = [];
let idx = -1;
let applying = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function snapshotNow(): void {
  clearTimeout(timer);
  timer = undefined;
  if (applying) return;
  const s = JSON.stringify(serialize());
  if (stack[idx] === s) return;
  stack.splice(idx + 1);
  stack.push(s);
  if (stack.length > LIMIT) stack.shift();
  idx = stack.length - 1;
  refreshButtons();
}

/** Schedule a snapshot of the current layout. */
export function record(): void {
  if (applying) return;
  clearTimeout(timer);
  timer = setTimeout(snapshotNow, 300);
}

function go(to: number): void {
  if (timer) snapshotNow(); // don't lose a pending change
  if (to < 0 || to >= stack.length || to === idx) return;
  idx = to;
  applying = true;
  try { restore(JSON.parse(stack[idx]) as LayoutV2); }
  finally { applying = false; clearTimeout(timer); timer = undefined; }
  stack[idx] = JSON.stringify(serialize()); // keep the stored copy identical to what's on screen
  refreshButtons();
}

export const undo = (): void => { if (idx > 0) { go(idx - 1); toast('Undone'); } };
export const redo = (): void => { if (idx < stack.length - 1) { go(idx + 1); toast('Redone'); } };

function refreshButtons(): void {
  ($('undo') as HTMLButtonElement).disabled = idx <= 0;
  ($('redo') as HTMLButtonElement).disabled = idx >= stack.length - 1;
}

export function initHistory(): void {
  changeListeners.push(record);
  $('undo').onclick = undo;
  $('redo').onclick = redo;
  document.addEventListener('keydown', (e) => {
    const t = (e.target as HTMLElement).tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  });
  snapshotNow(); // the starting state
}
