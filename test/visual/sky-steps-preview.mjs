/**
 * Verify the no-save Sky Steps preview with actual keyboard input. Fall off
 * the island, restart, land on all three steps and reach the portal.
 *
 *   node test/visual/sky-steps-preview.mjs [baseUrl]
 */
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const baseUrl = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const browser = await chromium.launch({
  ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}),
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(baseUrl + '/worlds/new', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Preview Sky Steps' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();

  // The DOM output mounts before WebGL has loaded the first model. Only
  // issue movement once the physics loop reports an actual landing.
  const runtime = page.getByTestId('game-runtime-state');
  const waitForState = (attribute, value) => page.waitForFunction(({ attribute, value }) => {
    const el = document.querySelector('[data-testid="game-runtime-state"]');
    if (el?.dataset.outcomeState === 'lost' && value !== 'lost') throw Error('Fell off the course');
    return el?.dataset[attribute] === value;
  }, { attribute, value }, { timeout: 12000 });
  await waitForState('groundedPlatformName', 'Starting Island');
  await page.keyboard.down('ArrowUp');
  await waitForState('outcomeState', 'lost');
  await page.keyboard.up('ArrowUp');
  await page.getByRole('button', { name: /play again/i }).click();
  await page.locator('[data-outcome-state="playing"]').waitFor({ state: 'attached' });
  await waitForState('groundedPlatformName', 'Starting Island');
  assert.equal(await runtime.getAttribute('data-collected-star-count'), '0');
  console.log('Recovered from a fall with Play again');

  const steps = ['One', 'Two', 'Three'];
  for (const [index, name] of steps.entries()) {
    await page.keyboard.down('ArrowRight');
    try {
      // The first jump begins at the centre of the island. Later jumps
      // start where the player first touches the previous star.
      await page.waitForTimeout(index === 0 ? 670 : 815);
      await page.keyboard.down('Space');
      await page.waitForTimeout(145);
      await page.keyboard.up('Space');
      await waitForState('groundedPlatformName', 'Sky Step ' + name);
      await waitForState('collectedStarCount', String(index + 1));
    } finally {
      await page.keyboard.up('ArrowRight');
    }
    assert.equal(await runtime.getAttribute('data-on-raised-platform'), 'true');
    assert.ok(!(await runtime.getAttribute('data-visible-star-names')).includes('Sky Star ' + name));
    console.log('Landed on Sky Step ' + name + ' and collected its star');
  }
  await waitForState('outcomeState', 'won');
  await page.getByTestId('sky-steps-win-card').waitFor();
  console.log('Sky Steps preview passed with all three stars');
} finally {
  await browser.close();
}
