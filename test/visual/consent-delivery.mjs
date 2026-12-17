import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { assertLocalBaseUrl } from '../helpers/local-base-url.mjs';

// Only exercise the browser. No real accounts or outgoing mail.
const base = assertLocalBaseUrl(process.argv[2] || 'http://localhost:3456');
const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {});
try {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 390, height: 844 } });
  let resends = 0;
  await page.route('**/api/auth/signup', route => route.fulfill({
    json: { success: true, consentState: 'pending', parentEmailSent: false },
  }));
  await page.route('**/api/auth/consent/resend', route => route.fulfill({
    json: { success: true, emailSent: ++resends === 2 },
  }));
  await page.goto(base + '/auth/signup', { waitUntil: 'load' });
  const date = page.locator('form input[type=date]');
  // A pre-rendered form can accept a date before React starts listening.
  for (let attempt = 0; attempt < 5; attempt++) {
    await date.fill('2017-01-01');
    if (await page.locator('form input[type=email]').nth(1).waitFor({timeout: 1500}).then(() => true, () => false)) break;
    await date.clear();
  }
  await page.locator('form input[type=text]').fill('sample');
  await page.locator('form input[type=email]').first().fill('player@example.test');
  await page.locator('form input[type=email]').last().fill('parent@example.test');
  await page.locator('form input[type=password]').fill('test-only-value');
  await page.locator('form button[type=submit]').click();
  const warning = page.getByRole('alert').filter({ hasText: /send the permission email/ });
  await warning.waitFor();
  assert.equal(new URL(page.url()).search, '?mail=failed');
  const resend = page.getByRole('button', { name: 'Resend permission email' });
  await resend.click();
  await page.getByRole('alert').filter({ hasText: 'Please try again later' }).waitFor();
  await resend.click();
  await page.getByRole('status').filter({ hasText: 'is on its way' }).waitFor();
  await page.waitForURL('**/auth/pending-approval');
  assert.equal(await warning.count(), 0);
  assert.equal(resends, 2);
  console.log('Permission email failure, retry and recovery passed.');
} finally {
  await browser.close();
}
