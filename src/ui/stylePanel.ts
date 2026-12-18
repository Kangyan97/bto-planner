import { STYLES, STYLE_KEYS, S, styleState, type StyleKey } from '../styles/styles';
import { applyMaterials, setWallColor } from '../render/materials';
import { buildCurtains, buildFeatures } from '../render/building';
import { redraw } from '../render/scene';
import { getSelected, rebuildAll, select } from '../furniture/items';
import { changed, refreshInspector } from './inspector';
import { $ } from './dom';

function paintWalls(hex: string): void {
  setWallColor(hex);
  $<HTMLInputElement>('wallPick').value = hex;
}

/** Switch interior style. Rebuilds feature walls, curtains and all furniture (builders are style-dependent). */
export function applyStyle(key: StyleKey, keepWall?: boolean): void {
  styleState.key = key;
  const s = STYLES[key];
  if (!keepWall) styleState.wallOverride = null;
  applyMaterials();
  paintWalls(styleState.wallOverride || s.wall);
  buildFeatures();
  buildCurtains();
  rebuildAll();
  document.querySelectorAll<HTMLElement>('.sty').forEach((b) => b.classList.toggle('on', b.dataset.k === key));
  $('styNote').textContent = s.name + ' — ' + s.note;
  const sel = getSelected();
  if (sel) select(sel);
  refreshInspector();
  redraw();
}

export function initStylePanel(): void {
  const box = $('styles');
  for (const k of STYLE_KEYS) {
    const s = STYLES[k], b = document.createElement('button');
    b.className = 'sty'; b.dataset.k = k;
    b.innerHTML = '<div class="dots"><i style="background:' + s.floorBed + '"></i><i style="background:' + s.wall + '"></i><i style="background:' + s.fabric + '"></i><i style="background:' + s.accent + '"></i></div><span>' + s.name + '</span>';
    b.onclick = () => { applyStyle(k); changed(); };
    box.appendChild(b);
  }
  $<HTMLInputElement>('wallPick').addEventListener('input', (e) => {
    styleState.wallOverride = (e.target as HTMLInputElement).value;
    paintWalls(styleState.wallOverride);
    redraw(); changed();
  });
  $('wallReset').onclick = () => { styleState.wallOverride = null; paintWalls(S().wall); redraw(); changed(); };
}
