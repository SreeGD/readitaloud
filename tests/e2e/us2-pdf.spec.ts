import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { installSpeechStub } from './speech-stub';

const SAMPLE_PDF = fileURLToPath(new URL('./fixtures/sample.pdf', import.meta.url));

// US2: PDF handling, including the real pdf.js worker path in a real browser.
test.beforeEach(async ({ page }) => {
  await installSpeechStub(page);
});

test('loads a real text PDF and shows its extracted text (worker path)', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: /open pdf/i }).click();
  await page.getByLabel(/choose a pdf file/i).setInputFiles(SAMPLE_PDF);

  // The reader should show text extracted by the pdf.js worker.
  await expect(page.getByLabel('Reader')).toContainText('In the beginning God created', {
    timeout: 15_000,
  });
});

test('rejects a non-PDF file with a clear message', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: /open pdf/i }).click();
  await page.getByLabel(/choose a pdf file/i).setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('this is not a pdf'),
  });

  await expect(page.getByRole('status')).toContainText(/could not be opened as a PDF|no readable text/i);
  // App stays usable — the reader and controls are still present.
  await expect(page.getByLabel('Reader')).toBeVisible();
});
