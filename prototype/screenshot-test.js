const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const NM = path.join(__dirname, 'node_modules');
(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '')));
  await page.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(NM + '/three/build/three.min.js'), contentType: 'application/javascript' }));
  await page.route('**/OrbitControls.js', r => r.fulfill({ body: fs.readFileSync(NM + '/three/examples/js/controls/OrbitControls.js'), contentType: 'application/javascript' }));
  await page.route('**/RoomEnvironment.js', r => r.fulfill({ body: fs.readFileSync(NM + '/three/examples/js/environments/RoomEnvironment.js'), contentType: 'application/javascript' }));
  await page.goto('file:///home/claude/bto_planner/index.html');
  await page.waitForTimeout(1500);
  const steps = process.argv.slice(2);
  for (const s of steps) {
    const [name, code] = s.split('::');
    if (code) await page.evaluate(code);
    await page.waitForTimeout(900);
    await page.evaluate('window.planner.render()');
    await page.screenshot({ path: `/home/claude/testenv/${name}.png` });
  }
  console.log(errs.length ? errs.join('\n') : 'no console errors');
  await browser.close();
})();
