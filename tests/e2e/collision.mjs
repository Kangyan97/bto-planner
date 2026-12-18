// Port of prototype/collision-test.js: runs the real app in headless Chrome and checks wall collision.
import { openPlanner } from './harness.mjs';

const { page, errors, close } = await openPlanner();
let failed = false;
try {
  const r = await page.evaluate(() => {
    const P = window.planner, out = {};
    // Starter items overlapping any wall/column/fixture rect? (footprint shrunk 5 mm)
    function ov(it) {
      const t = (it.rot * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), hw = it.w / 2 - 5, hd = it.d / 2 - 5;
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => [it.x + q[0] * hw * c + q[1] * hd * s, it.y - q[0] * hw * s + q[1] * hd * c]);
      const xs = cs.map((a) => a[0]), ys = cs.map((a) => a[1]);
      let n = 0;
      P.COLS.forEach((r) => { if (Math.min(...xs) < r[2] && Math.max(...xs) > r[0] && Math.min(...ys) < r[3] && Math.max(...ys) > r[1]) n++; });
      return n;
    }
    out.starterBad = P.items.filter((i) => ov(i) > 0).map((i) => i.cat + '@' + Math.round(i.x) + ',' + Math.round(i.y));
    out.starterIssues = P.items.flatMap((i) => P.issues(i).filter((x) => x.level === 'error').map((x) => i.cat + ': ' + x.text));
    const it = P.addItem('beds', 4350, 850, 90); P.moveItem(it, 4350, -1500); out.north = [it.x, it.y];
    const it2 = P.addItem('coffee', 10300, 2300, 0); P.moveItem(it2, 15000, 2300); out.east = [it2.x, it2.y];
    const it3 = P.addItem('sofa3', 6700, 800, 0); P.moveItem(it3, 6700, 5000); out.through = [it3.x, it3.y];
    out.pushedBad = [it, it2, it3].filter((i) => ov(i) > 0).map((i) => i.cat);
    out.count = P.items.length;
    return out;
  });
  console.log(JSON.stringify(r));
  const checks = [
    ['starter layout has no wall overlaps', r.starterBad.length === 0],
    ['starter layout has no placement errors', r.starterIssues.length === 0],
    ['bed stops at the north side (y > 0)', r.north[1] > 0],
    ['coffee table stops inside the east wall (x < 12725)', r.east[0] < 12725],
    ['sofa cannot tunnel south through bedroom wall (y < 3200)', r.through[1] < 3200],
    ['pushed items do not overlap walls', r.pushedBad.length === 0],
    ['no page errors', errors.length === 0],
  ];
  for (const [name, ok] of checks) { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) failed = true; }
  if (errors.length) console.log(errors.join('\n'));
} finally {
  await close();
}
process.exit(failed ? 1 : 0);
