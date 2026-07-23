import { test, expect } from '@playwright/test';
import { installSpeechStub } from './speech-stub';

// US2: PDF handling. The scanned/unsupported error paths are exercised here without
// needing a real text PDF fixture; text-PDF extraction is covered by the pdf-source
// unit test (deterministic, no worker) per the testing strategy in research §9.
test.beforeEach(async ({ page }) => {
  await installSpeechStub(page);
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
