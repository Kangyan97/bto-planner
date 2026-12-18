import { CAT } from '../catalog/catalog';
import { isStyleKey, styleState, type StyleKey } from '../styles/styles';
import { addItem, clearItems, items, loadStarter } from '../furniture/items';
import { applyStyle } from './stylePanel';
import { setMirror, setWalls } from './view';
import { changed } from './inspector';
import { ui, type WallMode } from './state';
import { $, toast } from './dom';
import { el, openModal } from './modal';

/** Saved layout format (v2, same as the prototype so old saves still load). */
export interface LayoutV2 {
  v: 2;
  style: StyleKey;
  wall: string | null;
  mirror: boolean;
  walls: WallMode;
  items: { c: string; x: number; y: number; r: number; w: number; d: number; h: number }[];
}

export function serialize(): LayoutV2 {
  return {
    v: 2, style: styleState.key, wall: styleState.wallOverride, mirror: ui.mirrored, walls: ui.wallMode,
    items: items.map((i) => ({ c: i.cat, x: i.x, y: i.y, r: i.rot, w: i.w, d: i.d, h: i.h })),
  };
}

/** Basic shape check so a random JSON file can't break the app. */
function isLayout(s: unknown): s is LayoutV2 {
  if (!s || typeof s !== 'object') return false;
  const l = s as LayoutV2;
  return Array.isArray(l.items) && l.items.every((r) => r && typeof r.c === 'string' && Number.isFinite(r.x) && Number.isFinite(r.y));
}

export function restore(s: unknown): boolean {
  if (!isLayout(s)) return false;
  clearItems();
  for (const r of s.items) if (CAT[r.c]) addItem(r.c, r.x, r.y, +r.r || 0, { w: r.w, d: r.d, h: r.h });
  styleState.wallOverride = typeof s.wall === 'string' ? s.wall : null;
  applyStyle(isStyleKey(s.style) ? s.style : 'scandi', true);
  setMirror(!!s.mirror);
  if (s.walls === 'full' || s.walls === 'half' || s.walls === 'none') setWalls(s.walls);
  return true;
}

/* ---------- Share links: layout JSON, deflated, base64url, in the URL hash ---------- */
function toB64url(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(t: string): Uint8Array {
  const s = atob(t.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}
export async function packLayout(l: LayoutV2): Promise<string> {
  return toB64url(await pipe(new TextEncoder().encode(JSON.stringify(l)), new CompressionStream('deflate-raw')));
}
export async function unpackLayout(t: string): Promise<unknown> {
  return JSON.parse(new TextDecoder().decode(await pipe(fromB64url(t), new DecompressionStream('deflate-raw'))));
}

export async function shareLink(): Promise<string> {
  const u = new URL(location.href);
  u.hash = 'l=' + (await packLayout(serialize()));
  return u.toString();
}

/** If the page was opened from a share link, load that layout. */
export async function loadFromHash(): Promise<boolean> {
  const m = /[#&]l=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!m) return false;
  try {
    const ok = restore(await unpackLayout(m[1]));
    if (ok) { toast('Opened shared layout'); changed(); }
    else toast('That share link is not a valid layout');
    return ok;
  } catch {
    toast('Could not read that share link');
    return false;
  }
}

/* ---------- Files ---------- */
function download(name: string, data: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export { download };

export const stamp = (): string => new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');

const slotKey = () => 'bto-planner.slot' + $<HTMLSelectElement>('slot').value;
const slotName = () => $<HTMLSelectElement>('slot').value;

/** Move save slots stored under the old key prefix ("bto<digits>.slot…") to the current one. */
function migrateSlots(): void {
  try {
    for (const k of Object.keys(localStorage)) {
      const m = /^bto\d+\.slot(.+)$/.exec(k);
      if (!m) continue;
      const nk = 'bto-planner.slot' + m[1];
      if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k)!);
      localStorage.removeItem(k);
    }
  } catch { /* storage unavailable */ }
}

export function initPersistence(): void {
  migrateSlots();
  $('save').onclick = () => {
    try { localStorage.setItem(slotKey(), JSON.stringify(serialize())); toast('Saved to slot ' + slotName() + ' (this browser only)'); }
    catch { toast('Could not save in this view'); }
  };
  $('load').onclick = () => {
    try {
      const s = JSON.parse(localStorage.getItem(slotKey()) || 'null');
      if (s && restore(s)) { toast('Loaded slot ' + slotName()); changed(); }
      else toast('Slot ' + slotName() + ' is empty');
    } catch { toast('Could not load'); }
  };
  $('reset').onclick = () => { loadStarter(); toast('Starter layout restored'); changed(); };
  $('clear').onclick = () => { clearItems(); toast('All furniture removed — Ctrl+Z to undo'); changed(); };

  $('exportJson').onclick = () => {
    download(`bto-layout-${stamp()}.json`, JSON.stringify(serialize(), null, 1), 'application/json');
    toast('Layout file downloaded');
  };
  const file = $<HTMLInputElement>('importFile');
  $('importJson').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    try {
      if (restore(JSON.parse(await f.text()))) { toast('Opened ' + f.name); changed(); }
      else toast('That file is not a layout');
    } catch { toast('Could not read that file'); }
  };
  $('shareLink').onclick = async () => {
    const url = await shareLink();
    history.replaceState(null, '', url);
    const copied = await Promise.race([
      navigator.clipboard?.writeText(url).then(() => true, () => false) ?? Promise.resolve(false),
      new Promise<boolean>((r) => setTimeout(() => r(false), 1500)),
    ]);
    if (copied) { toast('Share link copied'); return; }
    const input = el('input', { type: 'text', readOnly: true, value: url, className: 'linkbox' });
    const body = el('div', {}, el('p', { className: 'muted', textContent: 'Copy this link (Ctrl+C). It opens this exact layout. It only works on other devices once the app is hosted online.' }), input);
    openModal('Share link', body, [{ label: 'Done', primary: true }]);
    input.focus(); input.select();
  };
}
