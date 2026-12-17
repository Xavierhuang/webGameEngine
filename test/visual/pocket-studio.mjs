import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { assertLocalBaseUrl } from '../helpers/local-base-url.mjs';

const base = assertLocalBaseUrl(process.argv[2] || 'http://localhost:3462');
if (process.env.MYSQL_DATABASE !== 'gameengine_test') throw Error('Pocket Studio requires a local test database');
const browser = process.argv[3] === 'webkit' ? await webkit.launch() : await chromium.launch({
  ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', res => { if (res.status() >= 400) console.log(res.status(), new URL(res.url()).pathname); });
  const button = name => page.getByRole('button', { name, exact: true });
  const studio = page.getByTestId('pocket-studio');
  const save = async name => {
    await button(name).tap();
    await page.waitForFunction(() => ['saved','error'].includes(document.querySelector('[data-save]')?.dataset.save));
    assert.equal(await studio.locator('[data-save]').getAttribute('data-save'), 'saved', name);
    console.log('Saved', name);
  };
  await page.goto(base + '/worlds/new', { waitUntil: 'networkidle' });
  await button('Choose Turbo Track').tap();
  await page.locator('input').fill('Pocket Test ' + Date.now());
  await page.locator('button[type=submit]').tap();
  await page.waitForURL(/\/editor\//);
  await studio.locator('canvas').waitFor();
  const id = new URL(page.url()).pathname.split('/').at(-1);
  // Secure loopback cookies are held by the browser in production mode.
  const read = () => page.evaluate(async projectId => {
    const response = await fetch('/api/projects/' + projectId, { cache: 'no-store' });
    if (!response.ok) throw Error('Editor project read failed: ' + response.status);
    return (await response.json()).project.scenes[0];
  }, id);
  const carX = async () => Number((await read()).game_objects.find(o => o.name === 'Speedy Car').position_x);
  const start = await carX();
  if (process.env.SHOTS) {
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1600);
    await page.screenshot({path:process.env.SHOTS + '/pocket.png'});
  }
  await save('Move +X');
  assert.equal(await carX(), start + .5);
  await save('Undo');
  assert.equal(await carX(), start);
  await save('Redo');
  assert.equal(await carX(), start + .5);
  await page.reload({waitUntil:'networkidle'});
  await studio.getByText(/X 0\.5/).waitFor();
  await save('Scale +');
  await save('Rotate');
  await button('Add').tap();
  await button('Collectible').tap();
  await save('Coin');
  assert.ok((await read()).game_objects.some(o => o.name === 'Coin'));
  await button('Change backdrop').tap();
  await save('Sunset');
  assert.equal((await read()).background_image_url, '/backdrops/sunset.svg');
  await page.setViewportSize({ width: 844, height: 390 });
  await studio.locator('canvas').waitFor();
  await page.setViewportSize({ width: 360, height: 740 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.getByRole('link', { name: 'Play', exact: true }).tap();
  const started = page.waitForResponse(res => res.url().endsWith('/world-missions/session'));
  await button('Start game').tap();
  assert.ok((await started).ok());
  await page.locator('[data-grounded-platform-name="Starting Grid"]').waitFor({state:'attached'});
  assert.deepEqual(errors, []);
  console.log('Touch creation, movement, undo, redo, reload, scale, rotate, add, backdrop, orientation and play passed');
} finally {
  await browser.close();
}
