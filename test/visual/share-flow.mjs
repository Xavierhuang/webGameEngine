/**
 * A new account without sharing permission must see the explanation and
 * retain a private game. publish-flow covers accounts allowed to submit.
 *
 *   node test/visual/share-flow.mjs [base-url]
 */

import assert from 'node:assert/strict';
import { assertLocalBaseUrl } from '../helpers/local-base-url.mjs';
import { chromium } from 'playwright';

const BASE = assertLocalBaseUrl(process.argv[2] || 'http://localhost:3456');
const STAMP = Date.now().toString(36);
const EMAIL = `share${STAMP}@example.com`;
const PASSWORD = 'ShareFlow!2345';

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const notes = [];
const note = (s) => { notes.push(s); console.log(`  ${s}`); };

// --- sign up and make something -----------------------------------------
await page.goto(`${BASE}/auth/signup`, { waitUntil: 'networkidle' });
const display = await page.$('input[type="text"]');
if (display) await display.fill(`share${STAMP}`.slice(0, 18));
await page.fill('input[type="email"]', EMAIL);
for (const f of await page.$$('input[type="password"]')) await f.fill(PASSWORD);
const dob = await page.$('input[type="date"]');
if (dob) await dob.fill('2013-04-04');
for (const c of await page.$$('input[type="checkbox"]')) await c.check().catch(() => {});
await page.click('button[type="submit"]');
await page.waitForURL((u) => !u.pathname.includes('/auth/signup'), { timeout: 30000 });

await page.goto(`${BASE}/projects/new`, { waitUntil: 'networkidle' });
const title = await page.$('input[type="text"]');
if (title) await title.fill(`Shared ${STAMP}`);
await (await page.$('button[type="submit"]'))?.click();
await page.waitForURL(/\/editor\/[^/]+/, { timeout: 40000 });
await page.waitForTimeout(4000);
const projectId = page.url().match(/editor\/([^/?#]+)/)[1];

// The first-run tutorial panel opens over the editor and swallows clicks, so
// a first-time child has to close it before they can reach Share at all.
const closeTutorials = page
  .locator('button[aria-label="Close tutorials"], button:has-text("Close")')
  .first();
const hadTutorial = (await closeTutorials.count()) > 0;
if (hadTutorial) await closeTutorials.click({ timeout: 5000 }).catch(() => {});
await page.waitForTimeout(1200);
note(`first-run tutorial had to be closed before Share was reachable: ${hadTutorial}`);

// --- how many clicks to share? ------------------------------------------
await page.getByRole('button', { name: /^Share$/ }).first().click();
await page.waitForTimeout(1500);
await page.screenshot({ path: '/tmp/share-1-dialog.png' });

const publish = page.locator('button', { hasText: /share publicly|publish|make public/i }).first();
if (!(await publish.count())) throw new Error('no publish control in the share dialog');
await publish.click();
await page.getByText(/Public sharing is disabled for this account/).waitFor();
assert.equal(await page.locator('input[value*="/play/"]').count(), 0);
assert.equal(await page.getByRole('button', { name: /copy link/i }).count(), 0);
await page.screenshot({ path: '/tmp/share-2-private.png' });

// --- the friend's side, with no account ----------------------------------
const anon = await browser.newContext();
const visitor = await anon.newPage();

const play = await visitor.goto(`${BASE}/play/${projectId}`, { waitUntil: 'networkidle' });
note(`signed-out /play returns ${play.status()}`);
assert.equal(play.status(), 404);
await visitor.screenshot({ path: '/tmp/share-3-private-play.png' });

const landing = await visitor.goto(`${BASE}/projects/${projectId}`, { waitUntil: 'networkidle' });
note(`signed-out project page returns ${landing.status()}`);
assert.equal(landing.status(), 404);
const remixBtn = visitor.locator('button, a').filter({ hasText: /remix/i });
assert.equal(await remixBtn.count(), 0);
await visitor.screenshot({ path: '/tmp/share-4-project-page.png' });

// --- and can they find it without the link? ------------------------------
await visitor.goto(`${BASE}/explore`, { waitUntil: 'networkidle' });
const listed = await visitor.getByText(`Shared ${STAMP}`).count();
assert.equal(listed, 0);
await visitor.screenshot({ path: '/tmp/share-5-explore.png' });

await anon.close();
const status = await page.evaluate(async id => (await fetch(`/api/projects/${id}`, { method: 'DELETE' })).status, projectId);
assert.equal(status, 200);
await browser.close();
console.log('\nscreenshots: /tmp/share-1-dialog.png … share-5-explore.png');
