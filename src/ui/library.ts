import { CAT, CATS, type Category } from '../catalog/catalog';
import { ZONES, pip } from '../plan/zones';
import { addItem, items, select } from '../furniture/items';
import { changed } from './inspector';
import { $, toast } from './dom';

let curCat: Category = CATS[0];

const ROOM_HINT: Record<string, string> = { bath1: ' (near main bed)', bath2: ' (near yard)', b1: ' (middle)', b2: ' (east)' };

export function renderLibrary(): void {
  const tabs = $('catTabs');
  tabs.innerHTML = '';
  for (const c of CATS) {
    const b = document.createElement('button');
    b.className = 'btn' + (c === curCat ? ' on' : '');
    b.textContent = c;
    b.onclick = () => { curCat = c; renderLibrary(); };
    tabs.appendChild(b);
  }
  const list = $('itemList');
  list.innerHTML = '';
  for (const d of Object.values(CAT)) {
    if (d.cat !== curCat) continue;
    const b = document.createElement('button');
    b.className = 'btn item';
    b.innerHTML = '<span>' + d.name + '</span><small>' + d.w + '×' + d.d + '</small>';
    b.onclick = () => spawn(d.id);
    list.appendChild(b);
  }
}

/** Add an item at the chosen room's spawn point, staggered so repeats don't stack exactly. */
export function spawn(id: string): void {
  const z = ZONES[$<HTMLSelectElement>('spawnRoom').value];
  const n = items.filter((i) => pip([i.x, i.y], z.poly)).length, off = (n % 5) * 200;
  const it = addItem(id, z.spawn[0] + off, z.spawn[1] + off, 0, {}, { findSpace: true });
  select(it);
  changed();
  toast('Added ' + CAT[id].name + ' — drag it into place');
}

export function initLibrary(): void {
  const sr = $<HTMLSelectElement>('spawnRoom');
  for (const [k, z] of Object.entries(ZONES)) {
    if (z.noFurniture) continue;
    const o = document.createElement('option');
    o.value = k;
    o.textContent = z.name + (ROOM_HINT[k] || '');
    sr.appendChild(o);
  }
}
