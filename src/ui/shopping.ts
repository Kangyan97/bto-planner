import { CAT } from '../catalog/catalog';
import { ZONES, pip } from '../plan/zones';
import { items } from '../furniture/items';
import { download, stamp } from './persistence';
import { $ } from './dom';
import { el, openModal } from './modal';

export interface ShoppingRow { room: string; name: string; w: number; d: number; h: number; qty: number }

/** Group placed furniture by room, then by identical item + size. */
export function shoppingList(): ShoppingRow[] {
  const rows = new Map<string, ShoppingRow>();
  for (const it of items) {
    const z = Object.values(ZONES).find((zn) => pip([it.x, it.y], zn.poly));
    const room = z ? (z.key === 'bath1' ? 'Bath / WC (main bed side)' : z.key === 'bath2' ? 'Bath / WC (yard side)' : z.name) : 'Other';
    const name = CAT[it.cat].name, key = [room, name, it.w, it.d, it.h].join('|');
    const r = rows.get(key);
    if (r) r.qty++;
    else rows.set(key, { room, name, w: it.w, d: it.d, h: it.h, qty: 1 });
  }
  const order = Object.values(ZONES).map((z) => z.name);
  return [...rows.values()].sort((a, b) => (order.indexOf(a.room) - order.indexOf(b.room)) || a.room.localeCompare(b.room) || a.name.localeCompare(b.name));
}

const csvCell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
export function shoppingCsv(rows = shoppingList()): string {
  return [['Room', 'Item', 'Qty', 'Width mm', 'Depth mm', 'Height mm'], ...rows.map((r) => [r.room, r.name, r.qty, r.w, r.d, r.h])]
    .map((r) => r.map(csvCell).join(',')).join('\r\n');
}

function showList(): void {
  const rows = shoppingList();
  const body = el('div');
  if (!rows.length) body.append(el('p', { className: 'muted', textContent: 'No furniture placed yet.' }));
  else {
    const table = el('table', { className: 'shop' });
    table.append(el('thead', {}, el('tr', {}, ...['Item', 'Qty', 'W × D × H (mm)'].map((t) => el('th', { textContent: t })))));
    const tb = el('tbody');
    let room = '';
    for (const r of rows) {
      if (r.room !== room) {
        room = r.room;
        tb.append(el('tr', { className: 'room' }, el('td', { colSpan: 3, textContent: room })));
      }
      tb.append(el('tr', {}, el('td', { textContent: r.name }), el('td', { textContent: String(r.qty) }), el('td', { textContent: `${r.w} × ${r.d} × ${r.h}` })));
    }
    table.append(tb);
    const total = rows.reduce((s, r) => s + r.qty, 0);
    body.append(table, el('p', { className: 'muted', textContent: `${total} pieces. Sizes are the planned footprint; leave some margin (and check door and lift sizes) when buying.` }));
  }
  openModal('Shopping list', body, [
    { label: 'Download CSV', onClick: () => download(`bto-shopping-${stamp()}.csv`, '\uFEFF' + shoppingCsv(rows), 'text/csv') },
    { label: 'Print', onClick: () => window.print() },
    { label: 'Close', primary: true },
  ]);
}

export function initShopping(): void {
  $('shopList').onclick = showList;
}
