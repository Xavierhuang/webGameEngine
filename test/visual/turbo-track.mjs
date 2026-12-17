import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = (process.argv[2] || 'http://localhost:3462').replace(/\/$/, '');
const browser = await chromium.launch({
  ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: {width: 1200, height: 900} });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const hud = page.getByTestId('race-hud');
  const state = page.getByTestId('game-runtime-state');
  const wait = async (name, value) => {
    try {
      await page.locator('[data-' + name + '="' + value + '"]').waitFor({ state: 'attached', timeout: 25000 });
    } catch (e) {
      console.log(await state.evaluate(el => ({ ...el.dataset })), await hud.evaluate(el => ({ ...el.dataset })), errors);
      throw e;
    }
  };
  const button = name => page.getByRole('button', { name, exact: true });
  await page.goto(base + '/worlds/new', { waitUntil: 'networkidle' });
  await button('Preview Turbo Track').click();
  await button('Start game').click();
  await wait('grounded-platform-name', 'Starting Grid');
  await page.waitForTimeout(700);
  assert.match(await hud.innerText(), /00:00.0/);
  if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS + '/track.png'});
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => Number(document.querySelector('[data-testid=race-hud]')?.dataset.z) <= -1.65);
  await page.keyboard.up('ArrowUp');
  console.log('Turning at', await hud.getAttribute('data-z'));
  await page.keyboard.down('ArrowRight');
  await wait('collected-star-count', '1');
  await wait('boosted', 'true');
  console.log('Turbo active', await hud.innerText());
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowUp');
  await wait('outcome-state', 'lost');
  await page.keyboard.up('ArrowUp');
  await button('Retry from star').click();
  await wait('grounded-platform-name', 'Turbo Straight');
  assert.equal(await state.getAttribute('data-collected-star-count'), '1');
  console.log('Restarted at first star');
  await page.keyboard.down('ArrowRight');
  await wait('collected-star-count', '2');
  await wait('outcome-state', 'won');
  await page.keyboard.up('ArrowRight');
  if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS + '/winner.png'});
  console.log('Finished', await hud.innerText());
  await button('Play again').click();
  await wait('grounded-platform-name', 'Starting Grid');
  await wait('collected-star-count', '0');
  assert.match(await hud.innerText(), /00:00.0/);
  assert.deepEqual(errors, []);
  console.log('Turbo Track passed');
} finally {
  await browser.close();
}
