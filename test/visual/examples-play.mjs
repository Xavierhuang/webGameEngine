/**
 * Do the public example projects actually play?
 *
 * The examples exist to show a child what is possible, so a broken one is worse
 * than a missing one. Counting them proves nothing: every silent failure in
 * this project so far (platforms never running scripts, invisible particles, a
 * banner on the wrong clock) rendered a perfectly normal-looking page.
 *
 * So this loads each published example, starts it, and looks for the specific
 * thing that game is supposed to put on screen — a variable monitor, a question
 * box — plus any uncaught error. Screenshots are full-page: an element-level
 * screenshot of a WebGL canvas returns a stale buffer.
 *
 *   node test/visual/examples-play.mjs [base-url]
 */

import { chromium } from 'playwright';

const BASE = process.argv[2] || 'http://localhost:3456';

/**
 * What each example must show once it is running. Keyed by title so a reseed
 * with fresh ids does not break the check.
 */
const EXPECTED = {
  'Coin Rush': { text: 'score', why: 'show variable score' },
  'Asteroid Dodge': { text: 'time survived', why: 'show variable time survived' },
  'Magic Painter': { text: null, why: 'draws with the pen — checked for errors only' },
  'Talking Robot': { text: 'What nickname should I call you?', why: 'ask and wait' },
  'Star Racer': { text: 'rings', why: 'show variable rings' },
  'Maze Escape': { text: 'keys', why: 'show variable keys' },
  'Quiz Master': { text: 'What is 2 + 2?', why: 'ask and wait' },
  // Not the opening message: it is set with a duration and expires, so it is
  // gone by the time a slow page is checked. The beat counter persists.
  'Drum Machine': { text: 'beats played', why: 'the note loop counting' },
  'Bounce Lab': { text: 'speed', why: 'object-scoped variable monitor' },
  'Star Tapper': { text: 'taps', why: 'show variable taps' },
  'Space Defender': { text: 'shot down', why: 'show variable shot down' },
  "The Dragon's Riddle": { text: 'What has keys but opens no locks?', why: 'broadcast then ask' },
};

// These games previously loaded with the expected UI even when scoring,
// answers or movement were broken. Test the visible result of player input.
async function exercise(page, title) {
  const outcome = state => page.locator(`[data-outcome-state="${state}"]`).waitFor({ state: 'attached', timeout: 10000 });
  const respond = async (question, answer) => {
    const box = page.getByRole('textbox', { name: question });
    await box.fill(answer, { timeout: 10000 });
    await box.press('Enter');
  };
  switch (title) {
    case 'Coin Rush':
    case 'Star Racer': {
      const counter = title === 'Coin Rush' ? 'score' : 'rings';
      const zero = page.getByText(counter + ': 0', { exact: true });
      await zero.waitFor({ timeout: 6000 });
      const key = title === 'Coin Rush' ? 'ArrowRight' : 'd';
      await page.keyboard.down(key);
      try {
        await page.getByText(counter + ': 1', { exact: true }).waitFor({ timeout: 5000 });
      } finally {
        await page.keyboard.up(key);
      }
      // Stay over the pickup for several frames. A failed despawn used
      // to give the player a point on every frame until they won.
      await page.waitForTimeout(450);
      if (!await page.getByText(counter + ': 1', { exact: true }).isVisible()) {
        throw new Error('One pickup must score exactly one point');
      }
      await page.getByRole('button', { name: 'Restart', exact: true }).click();
      await zero.waitFor({ timeout: 6000 });
      break;
    }
    case 'Quiz Master': {
      for (const [answers, state] of [[['4', 'blue', '7'], 'won'], [['3', 'red', '9'], 'lost']]) {
        if (state === 'lost') await page.getByRole('button', { name: /play again/i }).click();
        await respond(/2 \+ 2/, answers[0]);
        await respond(/colour is the sky/, answers[1]);
        await respond(/days are in a week/, answers[2]);
        await outcome(state);
      }
      break;
    }
    case "The Dragon's Riddle":
      await respond(/keys but opens no locks/, 'book');
      await page.getByText(/Think about music/).waitFor({ timeout: 6000 });
      await respond(/keys but opens no locks/, 'piano');
      await outcome('won');
      break;
    case 'Talking Robot':
      // No credentials or external requests. Exercise the unavailable-AI path.
      await page.route('**/api/ai/ask', route => route.fulfill({ json: { answer: '' } }));
      await respond(/nickname/, 'Ace');
      await respond(/Ask me a question/, 'How do I say hello?');
      await page.getByText(/That means hello/).waitFor({ timeout: 10000 });
      break;
    case 'Drum Machine':
      await page.getByText(/beats played: [1-9]/).first().waitFor({ timeout: 8000 });
      break;
  }
}

const browser = await chromium.launch({
  ...(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const listed = await (await fetch(`${BASE}/api/projects/explore`)).json();
const projects = listed.projects || [];
console.log(`\n${projects.length} published projects on ${BASE}\n`);

// An empty gallery used to report "all 0 examples play" and exit 0. A check
// that passes when there is nothing to check is worse than no check: it reads
// as proof the examples work while never loading one. Seed first
// (`npm run seed:examples`) or point this at a server whose database has them.
if (projects.length === 0) {
  await browser.close();
  console.error(
    '\nFAIL: no published projects to play. Expected the seeded example gallery;\n'
    + 'run `npm run seed:examples` against this server\'s database first.',
  );
  process.exit(1);
}

const missing = Object.keys(EXPECTED).filter(title => !projects.some(p => p.title === title));
if (missing.length) console.error('Missing gallery examples:', missing);
let failures = missing.length;

for (const project of projects) {
  const expect = EXPECTED[project.title] ?? { text: null, why: 'unrecognised example' };
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`uncaught: ${e.message.split('\n')[0]}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon|DevTools|404/i.test(m.text())) {
      errors.push(m.text().slice(0, 160));
    }
  });

  const problems = [];
  try {
    await page.goto(`${BASE}/play/${project.id}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('canvas', { timeout: 30000 });

    // Click through the start splash, which exists to unlock audio. By its
    // aria-label, not its text: a getByText match lands on an inner <span>,
    // the click does not reach the button's handler, and every game then
    // "fails" while the splash is quietly still up.
    //
    // Clicked in a retry loop: a single click races hydration, and the same
    // game passed one run and failed the next depending on which won. Retrying
    // makes the result about the game rather than about the machine.
    const start = page.getByRole('button', { name: 'Start game' });
    let started = false;
    for (let attempt = 0; attempt < 6 && !started; attempt++) {
      await start.click({ timeout: 10000 }).catch(() => {});
      started = await start
        .waitFor({ state: 'detached', timeout: 3000 })
        .then(() => true)
        .catch(() => false);
    }
    if (!started) problems.push('the start splash never dismissed after 6 clicks');

    // Poll rather than sample once at a fixed moment.
    //
    // A game reaches its first visible moment whenever it gets there — after a
    // broadcast, a wait, two characters' worth of dialogue — and a single
    // sample made the *same* example pass one run and fail the next. That read
    // as flaky games; it was a flaky check.
    if (expect.text) {
      let found = 0;
      for (let i = 0; i < 44 && !found; i++) {
        found = await page.getByText(expect.text, { exact: false }).count();
        if (!found) await page.waitForTimeout(500);
      }
      if (!found) problems.push(`nothing on screen for "${expect.text}" (${expect.why})`);
    } else {
      await page.waitForTimeout(10000);
    }
    if (!problems.length) await exercise(page, project.title);
    if (await page.getByText(/blocks? had a problem/i).count()) problems.push('runtime reported a block failure');
    if (errors.length) problems.push(`${errors.length} error(s): ${errors[0]}`);

    const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await page.screenshot({ path: `/tmp/example-${slug}.png` });
  } catch (e) {
    problems.push(e.message.split('\n')[0]);
  }
  await page.close();

  if (problems.length) {
    failures++;
    console.log(`FAIL ${project.title}`);
    for (const p of problems) console.log(`       ${p}`);
  } else {
    console.log(`ok   ${project.title}  (${expect.why})`);
  }
}

await browser.close();
console.log(
  failures ? `\n${failures} of ${projects.length} examples are broken` : `\nall ${projects.length} examples play`
);
process.exit(failures ? 1 : 0);
