/**
 * Renders real starter models in a real browser and measures whether they are
 * actually visible against the viewport background.
 *
 * Everything else in this repo checks source or logic. Nothing could see that
 * the Animation Editor was drawing a character no one could make out — the
 * component mounted, the GLB parsed, all 16 bones enumerated, nothing threw.
 * It took a person opening the editor and asking "why can't I see anything?"
 *
 * This is the one check that looks at pixels.
 *
 * It is deliberately NOT part of `test:all`: it needs Playwright and
 * a working WebGL context. Run it when touching lighting, materials, or
 * the starter generator.
 *
 *   npm run test:visual
 *
 * Caveat worth knowing: CI and this script render through SwiftShader
 * (software GL), which is not pixel-identical to a real GPU. It is reliable
 * for relative comparisons — rig A versus rig B — which is what it is for.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';
import assert from 'node:assert';
import { previewMaterials } from '../../tools/models/preview-materials.mjs';

/**
 * The rig the app actually ships, read from source rather than copied here.
 * A duplicated constant is precisely the failure this probe exists to catch,
 * so duplicating it inside the probe would be self-defeating: someone could
 * dim the app to black and this would still report everything fine.
 */
function shippedRig() {
  const src = readFileSync('lib/constants/game.ts', 'utf8');
  const num = (key) => {
    const m = src.match(new RegExp(`${key}:\\s*([\\d.]+)`));
    assert.ok(m, `${key} missing from LIGHTING — has the rig been renamed?`);
    return parseFloat(m[1]);
  };
  const vec = (key) => {
    const m = src.match(new RegExp(`${key}:\\s*\\[([^\\]]+)\\]`));
    assert.ok(m, `${key} missing from LIGHTING`);
    return m[1].split(',').map((n) => parseFloat(n));
  };
  return {
    ambient: num('AMBIENT_INTENSITY'),
    point: [vec('POINT_LIGHT_POSITION'), num('POINT_LIGHT_INTENSITY')],
    dir1: [vec('DIRECTIONAL_LIGHT_1_POSITION'), num('DIRECTIONAL_LIGHT_1_INTENSITY')],
    dir2: [vec('DIRECTIONAL_LIGHT_2_POSITION'), num('DIRECTIONAL_LIGHT_2_INTENSITY')],
    hemi: num('HEMISPHERE_LIGHT_INTENSITY'),
  };
}

const RIG = shippedRig();
const TOTAL = RIG.ambient + RIG.point[1] + RIG.dir1[1] + RIG.dir2[1] + RIG.hemi;

/**
 * The rig the Animation Editor shipped with when it was reported unviewable:
 * ambient 1.2 was 0.6, and there was no second directional or hemisphere.
 * Used as the control every model is compared against.
 */
const REPORTED_DIM = {
  ambient: 0.6,
  point: [[-5, 5, -5], 0.5],
  dir1: [[5, 10, 5], 0.8],
  dir2: [[0, 0, 0], 0],
  hemi: 0,
};

const MODELS = ['starters', 'props'].flatMap(dir =>
  readdirSync('public/models/' + dir).filter(file => file.endsWith('.glb')).sort().map(file => dir + '/' + file)
);
MODELS.push('red-metal-dragon.glb', 'minion/minion.glb');
let failures = 0;
const browser = await chromium.launch({
  ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  const origin = 'http://probe.localhost';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/repair.js') {
      return route.fulfill({ contentType: 'text/javascript', body: previewMaterials });
    }
    if (url.pathname === '/models/minion/FBX/jeans_texture4807.jpg') {
      return route.fulfill({ path: 'public' + url.pathname });
    }
    const file = url.pathname.slice(1);
    if (!(file === 'test/visual/lighting-probe.html' ||
        file.startsWith('node_modules/three/') || file.startsWith('public/models/'))) {
      return route.abort();
    }
    return route.fulfill({ path: file });
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.split('\n')[0]));

  await page.goto(origin + '/test/visual/lighting-probe.html', {
    waitUntil: 'load',
  });
  await page.waitForFunction('window.__ready === true', { timeout: 30000 });
  assert.deepStrictEqual(errors, [], `probe page errored: ${errors.join('; ')}`);

  // Each model is measured under both rigs. Comparing a model against itself
  // is the honest test here: absolute thresholds punish legitimate art. The
  // first version of this script asserted that 95% of a model's pixels must
  // differ from the background, and failed the astronaut — whose mean
  // luminance is the highest of any starter, and whose "invisible" pixels are
  // a deliberately dark helmet visor. Meanwhile a genuinely too-dim hero
  // scored 78.7% against the astronaut's 84.9%, so the metric barely
  // separated a real fault from a false one.
  //
  // Contrast against the background, model by model, does separate them.
  console.log(`shipped rig total intensity: ${TOTAL.toFixed(2)} (read from lib/constants/game.ts)`);
  console.log(`control rig (as reported):   ${(0.6 + 0.5 + 0.8).toFixed(2)}\n`);
  console.log('model                       dimLum  shippedLum  gain   bg    coverage');

  for (const name of MODELS) {
    const url = `/public/models/${name}`;
    const lit = await page.evaluate(([u, r]) => window.probe(u, r), [url, RIG]);
    const dim = await page.evaluate(([u, r]) => window.probe(u, r), [url, REPORTED_DIM]);

    const gain = dim.meanLuminance ? lit.meanLuminance / dim.meanLuminance : 0;
    const contrast = lit.bgLuminance ? lit.meanLuminance / lit.bgLuminance : 0;

    console.log(
      name.padEnd(27),
      String(dim.meanLuminance).padEnd(7),
      String(lit.meanLuminance).padEnd(11),
      `${gain.toFixed(2)}x`.padEnd(6),
      String(lit.bgLuminance).padEnd(5),
      lit.coverage
    );

    const problems = [];
    // The model must be in frame at all. Catches broken framing or scale even
    // when lighting is fine.
    if (lit.coverage < 0.02)
      problems.push(`only ${(lit.coverage * 100).toFixed(1)}% of the viewport — is it in frame?`);
    // Contrast against the background is the thing that decides whether a
    // child can see the character. A bright character can stay legible even
    // under dim lighting, so keep the same absolute threshold for every asset.
    if (contrast < 2.5)
      problems.push(
        `only ${contrast.toFixed(1)}x the background luminance — a child would struggle to see it`
      );

    if (problems.length) {
      failures++;
      console.log(`  FAIL ${name}: ${problems.join('; ')}`);
    }
  }

  // The metric must be capable of failing, or this script is decoration.
  // The navy ninja under the rig that shipped when the viewport was
  // reported empty should fall below the threshold.
  const control = await page.evaluate(
    ([u, r]) => window.probe(u, r),
    ['/public/models/starters/ninja.glb', REPORTED_DIM]
  );
  const controlContrast = control.meanLuminance / control.bgLuminance;
  console.log(`\ncontrol: ninja under the dim rig -> ${controlContrast.toFixed(1)}x background`);
  assert.ok(
    controlContrast < 2.5,
    `the control scored ${controlContrast.toFixed(1)}x, above the failure threshold — ` +
      'this probe can no longer distinguish a dim rig from a lit one, so it proves nothing'
  );

} finally {
  await browser.close();
}

if (failures) {
  console.log(`\n${failures} model(s) render poorly against the viewport background`);
  process.exit(1);
}
console.log(`\nAll ${MODELS.length} models render clearly under the shipped rig`);
