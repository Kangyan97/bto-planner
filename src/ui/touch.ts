import { CAT } from '../catalog/catalog';
import { getSelected, select } from '../furniture/items';
import { deleteSelected, duplicateSelected, rotate } from './inspector';
import { $ } from './dom';

/* Touch-friendly bits: a floating action bar for the selected item and touch-specific hints. */

export const coarse = matchMedia('(pointer: coarse)');

export function refreshSelBar(): void {
  const it = getSelected(), bar = $('selbar');
  bar.hidden = !it;
  if (it) $('selName').textContent = CAT[it.cat].name;
}

function setHint(): void {
  $('hint').firstElementChild!.textContent = coarse.matches
    ? 'Tap furniture to select · drag it to move · one finger to orbit · two fingers to zoom and pan'
    : 'Drag furniture to move · drag empty space to orbit · right-drag to pan · scroll to zoom · R rotate · Del remove';
}

export function initTouch(): void {
  $('selbar').addEventListener('click', (e) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'ccw') rotate(-90);
    else if (act === 'cw') rotate(90);
    else if (act === 'dup') duplicateSelected();
    else if (act === 'del') deleteSelected();
    else if (act === 'done') select(null);
  });
  setHint();
  coarse.addEventListener('change', setHint);
}
