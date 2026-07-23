import { test, expect } from '@playwright/test';
import { installSpeechStub } from './speech-stub';

// T037a: MVP privacy guarantee (FR-021 / SC-008). Loading and reading a paste
// source must make ZERO network requests carrying content to the app's own origin
// (beyond the static assets fetched at page load).
test('paste source makes no app-origin network calls while reading', async ({ page }) => {
  await installSpeechStub(page);
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  const origin = new URL(page.url()).origin;
  const offending: string[] = [];
  page.on('request', (req) => {
    const url = req.url();
    // Ignore the static document/asset loads that make up the SPA itself.
    if (!url.startsWith(origin)) return;
    if (/\.(js|css|mjs|map|ico|png|svg|woff2?|json|html)(\?|$)/.test(url)) return;
    if (url === page.url()) return;
    offending.push(`${req.method()} ${url}`);
  });

  await page.getByRole('tab', { name: /paste text/i }).click();
  await page.getByLabel(/text to read aloud/i).fill('Private note that must never leave the device.');
  await page.getByRole('button', { name: /load text/i }).click();
  await page.getByRole('button', { name: /^▶ Play/ }).click();
  await page.waitForTimeout(300);

  expect(offending, `Unexpected app-origin requests: ${offending.join(', ')}`).toHaveLength(0);
});
