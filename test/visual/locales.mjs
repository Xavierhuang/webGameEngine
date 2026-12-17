import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { LOCALES, LOCALE_NAMES, MESSAGES } from '../.build/lib/i18n/messages.js';
import { assertLocalBaseUrl } from '../helpers/local-base-url.mjs';

const base = assertLocalBaseUrl(process.argv[2] || 'http://localhost:3456');
const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ locale: 'en-US', reducedMotion: 'reduce' });
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(10000);
  await page.goto(base, { waitUntil: 'networkidle' });

  let englishTitles;
  for (const locale of LOCALES) {
    const messages = MESSAGES[locale];
    await page.setViewportSize({ width: 390, height: 844 });
    if (locale !== 'en') {
      await page.getByRole('button', { name: 'Change language' }).click();
      await page.getByRole('option', { name: LOCALE_NAMES[locale], exact: true }).click();
    }
    await page.locator(`html[lang="${locale}"][dir="${locale === 'ar' ? 'rtl' : 'ltr'}"]`).waitFor();
    await page.locator('h1').filter({ hasText: messages['home.hero.title.line2'] }).waitFor();
    const lessons = await page.locator('#learn h3').allTextContents();
    assert.equal(lessons.length, 3);
    if (locale !== 'en') assert.ok(lessons.every(title => !englishTitles.includes(title)), locale);
    else englishTitles = lessons;
    await page.getByRole('button', { name: messages['home.menu.open'], exact: true }).click();
    await page.locator('#app-nav-mobile').getByText(messages['worlds.create'], { exact: true }).waitFor();
    await page.getByRole('button', { name: messages['home.menu.close'], exact: true }).click();
    if (locale === 'ar') {
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
      await page.getByRole('button', { name: messages['home.worlds.next'], exact: true }).click();
      await page.waitForFunction(() => document.querySelector('[aria-labelledby="worlds-title"] ul')?.scrollLeft < 0);
    }
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(async () => {
        await document.fonts.ready;
        const result = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) result.push('document');
        for (const el of document.querySelectorAll('nav a, nav button, h1, h1 span, #worlds-title, #safety h2, main a[href="/worlds/new"]')) {
          const rect = el.getBoundingClientRect();
          if (rect.width && (rect.left < -1 || rect.right > innerWidth + 1)) result.push(el.innerText || el.ariaLabel);
        }
        return result;
      });
      if (overflow.length) errors.push(`${locale} at ${width}px: ${overflow.join(', ')}`);
    }
    console.log(`ok  ${locale} navigation and homepage`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
