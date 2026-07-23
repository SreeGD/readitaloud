import { test, expect, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { installSpeechStub } from './speech-stub';

const SAMPLE_PDF = fileURLToPath(new URL('./fixtures/sample.pdf', import.meta.url));

// FR-021 / SC-008: no document content is sent to an app-operated origin. We record
// every request to the app's own origin and ignore the static assets that make up
// the SPA; anything else would be an exfiltration path.
function watchAppOriginRequests(page: Page): string[] {
  const origin = new URL(page.url()).origin;
  const offending: string[] = [];
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith(origin)) return;
    if (/\.(js|css|mjs|map|ico|png|svg|woff2?|json|html)(\?|$)/.test(url)) return;
    if (url === page.url()) return;
    offending.push(`${req.method()} ${url}`);
  });
  return offending;
}

test.beforeEach(async ({ page }) => {
  await installSpeechStub(page);
});

test('paste source makes no app-origin network calls while reading', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const offending = watchAppOriginRequests(page);

  await page.getByRole('tab', { name: /paste text/i }).click();
  await page.getByLabel(/text to read aloud/i).fill('Private note that must never leave the device.');
  await page.getByRole('button', { name: /load text/i }).click();
  await page.getByRole('button', { name: /^▶ Play/ }).click();
  await page.waitForTimeout(300);

  expect(offending, `Unexpected app-origin requests: ${offending.join(', ')}`).toHaveLength(0);
});

test('PDF source makes no app-origin content calls', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const offending = watchAppOriginRequests(page);

  await page.getByRole('tab', { name: /open pdf/i }).click();
  await page.getByLabel(/choose a pdf file/i).setInputFiles(SAMPLE_PDF);
  await expect(page.getByLabel('Reader')).toContainText('In the beginning God created', {
    timeout: 15_000,
  });

  // The pdf.js worker asset is a static asset (filtered out); no content upload.
  expect(offending, `Unexpected app-origin requests: ${offending.join(', ')}`).toHaveLength(0);
});

test('URL paste-fallback extracts locally with no app-origin content calls', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const offending = watchAppOriginRequests(page);

  await page.getByRole('tab', { name: /from url/i }).click();
  await page.getByText(/or paste the page/i).click(); // expand the fallback
  await page
    .getByLabel(/pasted page text or html/i)
    .fill('<article><h1>Note</h1><p>In the beginning God created the heavens.</p></article>');
  await page.getByRole('button', { name: /load pasted page/i }).click();

  await expect(page.getByLabel('Reader')).toContainText('In the beginning God created');
  expect(offending, `Unexpected app-origin requests: ${offending.join(', ')}`).toHaveLength(0);
});
