// Headless checks for undo/redo, share links, and PNG/GLB export.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { openPlanner, ROOT } from './harness.mjs';

const OUT = path.join(ROOT, 'test-output');
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, info = '') => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); };

const { page, errors, close } = await openPlanner();
try {
  // --- undo / redo ---
  const u = await page.evaluate(async () => {
    const P = window.planner, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const key = (k, o = {}) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...o }));
    const s = P.items.find((i) => i.cat === 'sofa3');
    P.select(s);
    const x0 = s.x;
    key('ArrowLeft'); key('ArrowLeft');
    await wait(450);
    const moved = P.state().items.find((i) => i.c === 'sofa3').x;
    key('z', { ctrlKey: true }); await wait(50);
    const undone = P.state().items.find((i) => i.c === 'sofa3').x;
    key('y', { ctrlKey: true }); await wait(50);
    const redone = P.state().items.find((i) => i.c === 'sofa3').x;
    return { x0, moved, undone, redone };
  });
  check('arrow keys move the sofa 100 mm', u.moved === u.x0 - 100, JSON.stringify(u));
  check('Ctrl+Z undoes the move', u.undone === u.x0);
  check('Ctrl+Y redoes the move', u.redone === u.moved);

  // --- share link round trip ---
  await page.evaluate(() => { window.planner.style('luxe'); });
  const before = await page.evaluate(() => JSON.stringify(window.planner.state()));
  const link = await page.evaluate(async () => {
    const { shareLink } = await import('/src/ui/persistence.ts');
    return shareLink();
  });
  await page.goto('about:blank');
  await page.goto(link);
  await page.waitForFunction(() => window.planner && window.planner.items.length > 0);
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => JSON.stringify(window.planner.state()));
  check('share link restores the exact layout', before === after, `link length ${link.length}`);

  // --- PNG photo ---
  const [png] = await Promise.all([page.waitForEvent('download'), page.click('#photo')]);
  const pngPath = path.join(OUT, 'export-photo.png');
  await png.saveAs(pngPath);
  const pb = readFileSync(pngPath);
  check('Photo downloads a PNG', pb.subarray(1, 4).toString() === 'PNG' && pb.length > 50000, `${Math.round(pb.length / 1024)} KB`);

  // --- GLB model ---
  const [glb] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#model')]);
  const glbPath = path.join(OUT, 'export-model.glb');
  await glb.saveAs(glbPath);
  const gb = readFileSync(glbPath);
  check('3D model downloads a GLB', gb.subarray(0, 4).toString() === 'glTF' && gb.length > 100000, `${Math.round(gb.length / 1024)} KB`);

  // --- planning aids ---
  const aids = await page.evaluate(async () => {
    const P = window.planner, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const starterWarnings = P.items.flatMap((i) => P.issues(i).map((x) => i.cat + ': ' + x.text));
    const sofa = P.items.find((i) => i.cat === 'sofa3');
    P.select(sofa); await wait(50);
    const gapTags = document.querySelectorAll('.tag.gap').length;
    const chair = P.addItem('dch', 5650, 2800, 0); // in Bedroom 2's door swing
    P.place(chair);
    const doorWarn = P.issues(chair).some((x) => x.level === 'warn' && /Bedroom 2 door/.test(x.text));
    const list = P.shoppingList();
    return { starterWarnings, gapTags, doorWarn, chairs: list.filter((r) => r.name === 'Dining chair').reduce((s, r) => s + r.qty, 0) };
  });
  check('starter layout has no warnings', aids.starterWarnings.length === 0, aids.starterWarnings.join(' | '));
  check('selected sofa shows gap dimensions', aids.gapTags >= 2, `${aids.gapTags} labels`);
  check('chair in a door swing is warned about', aids.doorWarn);
  check('shopping list counts all dining chairs', aids.chairs === 7, `${aids.chairs}`);

  // --- phone-sized screen ---
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(300);
  const mob = await page.evaluate(async () => {
    const P = window.planner, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const s = P.items.find((i) => i.cat === 'sofa3');
    P.select(s); await wait(50);
    const bar = document.getElementById('selbar');
    const r0 = s.rot;
    bar.querySelector('[data-act=cw]').click(); await wait(50);
    const r1 = s.rot;
    bar.querySelector('[data-act=done]').click(); await wait(50);
    return { pageScrollsSideways: document.documentElement.scrollWidth > innerWidth, rotated: r1 !== r0, hiddenAfter: bar.hidden };
  });
  check('phone layout has no sideways page scroll', !mob.pageScrollsSideways);
  check('selection bar rotates and deselects', mob.rotated && mob.hiddenAfter, JSON.stringify(mob));

  check('no page errors', errors.length === 0, errors.join(' | '));
} finally {
  await close();
}
process.exit(results.every(Boolean) ? 0 : 1);
