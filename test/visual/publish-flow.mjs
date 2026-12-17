/**
 * The publish path, end to end, in a real browser.
 *
 * A child shares a game; a stranger cannot play it yet; a moderator approves
 * it from /admin/reports; the stranger plays it. The child then edits the
 * game: the stranger still sees the approved version, the share dialog says
 * so, the child sends the update for review, the moderator publishes the
 * update, and only then does the stranger see the change.
 *
 * Needs a server on the guarded `_test` database (it promotes a moderator by
 * writing profiles.role directly) with TRUSTED_PROXY_HOPS set.
 *
 *   MYSQL_DATABASE=gameengine_test node test/visual/publish-flow.mjs [base-url]
 */

import { chromium } from 'playwright';
import mysql from 'mysql2/promise';

const BASE = process.argv[2] || 'http://localhost:3456';
const DB_NAME = process.env.MYSQL_DATABASE || 'gameengine_test';
if (!DB_NAME.includes('_test')) {
  console.error('publish-flow refuses to run: MYSQL_DATABASE must contain _test');
  process.exit(1);
}
const STAMP = Date.now().toString(36);
const PASSWORD = 'Publish!Flow2345';
const problems = [];
const check = (ok, label) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`); if (!ok) problems.push(label); };

const db = await mysql.createConnection({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: DB_NAME,
});

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

async function signUp(page, label) {
  const email = `${label}${STAMP}@example.com`;
  await page.goto(`${BASE}/auth/signup`, { waitUntil: 'networkidle' });
  const display = await page.$('input[type="text"]');
  if (display) await display.fill(`${label}${STAMP}`.slice(0, 18));
  await page.fill('input[type="email"]', email);
  for (const f of await page.$$('input[type="password"]')) await f.fill(PASSWORD);
  const dob = await page.$('input[type="date"]');
  if (dob) await dob.fill('2012-04-04'); // accounts are for ages 4–18
  for (const c of await page.$$('input[type="checkbox"]')) await c.check().catch(() => {});
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes('/auth/signup'), { timeout: 30000 });
  return email;
}

// --- the child --------------------------------------------------------------
const child = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await child.newPage();
const kidEmail = await signUp(page, 'kid');
// Sharing needs parental consent (COPPA); that state machine has its own
// suite (test/api/consent-flow.mjs). Grant it directly so this test is about
// publishing, not consent.
await db.execute(
  'UPDATE profiles p JOIN users u ON u.id = p.user_id SET p.can_share = 1, p.parental_approval = 1 WHERE u.email = ?',
  [kidEmail],
);
await page.goto(`${BASE}/projects/new`, { waitUntil: 'networkidle' });
const title = await page.$('input[type="text"]');
if (title) await title.fill(`Publish ${STAMP}`);
await (await page.$('button[type="submit"]'))?.click();
await page.waitForURL(/\/editor\/[^/]+/, { timeout: 40000 });
await page.waitForTimeout(3000);
const projectId = page.url().match(/editor\/([^/?#]+)/)[1];

const share = async () => {
  const closeTutorials = page.locator('button[aria-label="Close tutorials"], button[aria-label="关闭教程"]').first();
  if (await closeTutorials.count()) await closeTutorials.click({ timeout: 5000 }).catch(() => {});
  await page.getByRole('button', { name: /^Share$|^Shared$/ }).first().click();
  await page.waitForTimeout(1200);
};
await share();
await page.locator('button', { hasText: /share publicly/i }).first().click();
await page.waitForTimeout(2500);
const dialogText = await page.locator('div.fixed').last().innerText();
check(/submitted for review/i.test(dialogText), 'after Share the dialog says the game is waiting for review');
if (!/submitted for review/i.test(dialogText)) console.log('  dialog said:', dialogText.replace(/\s+/g, ' ').slice(0, 300));
check(!/publication_moved/.test(dialogText), 'no raw error code is shown');
check(!(await page.locator('input[value*="/play/"]').count()), 'no play link is offered before approval');
await page.keyboard.press('Escape').catch(() => {});

// --- a stranger, before approval -----------------------------------------
const stranger = await browser.newContext();
const visitor = await stranger.newPage();
const before = await visitor.goto(`${BASE}/play/${projectId}`, { waitUntil: 'networkidle' });
check(before.status() === 404, `stranger gets 404 before approval (got ${before.status()})`);

// --- the moderator ---------------------------------------------------------
const mod = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const modPage = await mod.newPage();
const modEmail = await signUp(modPage, 'mod');
await db.execute(
  "UPDATE profiles p JOIN users u ON u.id = p.user_id SET p.role = 'admin' WHERE u.email = ?",
  [modEmail],
);
await modPage.goto(`${BASE}/admin/reports`, { waitUntil: 'networkidle' });
const modBody = await modPage.innerText('body');
check(/Awaiting first review/i.test(modBody), 'the promoted account can open the moderation queue');
const queueRow = modPage.locator('li', { hasText: `Publish ${STAMP}` }).first();
check((await queueRow.count()) > 0, 'the game appears in the moderator queue');
if (!(await queueRow.count())) console.log('  queue page said:', modBody.replace(/\s+/g, ' ').slice(0, 300));
await queueRow.getByRole('button', { name: /^Publish$/ }).click();
await modPage.waitForTimeout(2500);
await modPage.goto(`${BASE}/admin/reports`, { waitUntil: 'networkidle' });
check(!(await modPage.locator('li', { hasText: `Publish ${STAMP}` }).count()), 'approved game leaves the queue');

// --- the stranger, after approval ----------------------------------------
const after = await visitor.goto(`${BASE}/play/${projectId}`, { waitUntil: 'networkidle' });
check(after.status() === 200, `stranger can play after approval (got ${after.status()})`);
check(/Publish/.test(await visitor.innerText('body')), 'stranger sees the approved title');

// --- the child edits after approval ----------------------------------------
const renamed = `Renamed ${STAMP}`;
const patch = await page.evaluate(async ({ id, t }) => {
  // Same headers the editor sends: revision precondition + idempotency key.
  const res = await fetch(`/api/projects/${id}`);
  const { project } = await res.json();
  const r = await fetch(`/api/projects/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'If-Match': `"${project.revision}"`,
      'Idempotency-Key': crypto.randomUUID(),
    },
    body: JSON.stringify({ title: t }),
  });
  return r.status;
}, { id: projectId, t: renamed });
check(patch === 200, `child renamed the game after approval (HTTP ${patch})`);

const stale = await visitor.goto(`${BASE}/play/${projectId}`, { waitUntil: 'networkidle' });
const staleBody = await visitor.innerText('body');
check(stale.status() === 200 && !staleBody.includes(renamed), 'stranger still plays the approved version, not the edit');

await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
await share();
const dialog2 = await page.locator('div.fixed').last().innerText();
check(/changed the game since|older version/i.test(dialog2), 'share dialog tells the child their edits are not public yet');
await page.locator('button', { hasText: /send the new version/i }).first().click();
await page.waitForTimeout(2500);
check(/sent!|waiting for review/i.test(await page.locator('div.fixed').last().innerText()), 'the update is submitted for review');
await page.keyboard.press('Escape').catch(() => {});

// --- the moderator publishes the update ------------------------------------
await modPage.goto(`${BASE}/admin/reports`, { waitUntil: 'networkidle' });
const updateRow = modPage.locator('li', { hasText: renamed }).first();
check((await updateRow.count()) > 0, 'the update appears in the moderator queue');
await updateRow.getByRole('button', { name: /publish update/i }).click();
await modPage.waitForTimeout(2500);

const fresh = await visitor.goto(`${BASE}/play/${projectId}`, { waitUntil: 'networkidle' });
check(fresh.status() === 200 && (await visitor.innerText('body')).includes(renamed), 'after the update is approved the stranger sees the new title');

// --- cleanup ----------------------------------------------------------------
await page.evaluate((id) => fetch(`/api/projects/${id}`, { method: 'DELETE' }), projectId);
await db.end();
await browser.close();

if (problems.length) {
  console.error(`\npublish-flow: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('\npublish-flow: the reviewed publish path works end to end');
