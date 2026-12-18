// Port of prototype/screenshot-test.js.
// Usage: npm run screenshots -- "name::js code" "name2::js code"   (no args = a default set)
// PNGs go to test-output/.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openPlanner, ROOT } from './harness.mjs';

const OUT = path.join(ROOT, 'test-output');
mkdirSync(OUT, { recursive: true });

const steps = process.argv.slice(2).length ? process.argv.slice(2) : [
  'overview::',
  'top::planner.preset("top",true)',
  'living-scandi::planner.preset("living",true)',
  'living-luxe::planner.style("luxe")',
  'bed-industrial::planner.style("industrial");planner.preset("mb",true)',
  'kitchen-bio::planner.style("bio");planner.preset("kitchen",true)',
];

const { page, errors, close } = await openPlanner();
try {
  for (const s of steps) {
    const [name, code] = s.split('::');
    if (code) await page.evaluate(code);
    await page.waitForTimeout(900);
    await page.evaluate('window.planner.render()');
    const file = path.join(OUT, `${name}.png`);
    await page.screenshot({ path: file });
    console.log('wrote', file);
  }
  console.log(errors.length ? errors.join('\n') : 'no console errors');
} finally {
  await close();
}
