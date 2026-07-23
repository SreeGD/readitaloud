import { test, expect } from '@playwright/test';
import { installSpeechStub } from './speech-stub';

// US3: scripture mode — verse segmentation, verse navigation, repeat, bookmark.
test.beforeEach(async ({ page }) => {
  await installSpeechStub(page);
});

async function loadScripture(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('checkbox', { name: /scripture mode/i }).check();
  await page.getByRole('tab', { name: /paste text/i }).click();
  await page
    .getByLabel(/text to read aloud/i)
    .fill('1 Alpha verse here. 2 Beta verse here. 3 Gamma verse here.');
  await page.getByRole('button', { name: /load text/i }).click();
}

test('segments scripture into verses and navigates by verse', async ({ page }) => {
  await loadScripture(page);

  const reader = page.getByLabel('Reader');
  await expect(reader).toContainText('Alpha verse here.');
  await expect(reader).toContainText('Beta verse here.');

  await page.getByRole('button', { name: /^▶ Play/ }).click();
  await expect(page.locator('.segment--active')).toContainText('Alpha verse here.');

  await page.getByRole('button', { name: /next verse/i }).click();
  await expect(page.locator('.segment--active')).toContainText('Beta verse here.');

  await page.getByRole('button', { name: /previous verse/i }).click();
  await expect(page.locator('.segment--active')).toContainText('Alpha verse here.');
});

test('bookmarks the current verse', async ({ page }) => {
  await loadScripture(page);
  await page.getByRole('button', { name: /^▶ Play/ }).click();
  await page.getByRole('button', { name: /bookmark/i }).click();
  await expect(page.getByRole('status')).toContainText(/bookmarked/i);
});

test('exposes verse-range repeat controls', async ({ page }) => {
  await loadScripture(page);
  await page.getByLabel(/repeat mode/i).selectOption('range');
  await expect(page.getByLabel(/range start verse/i)).toBeVisible();
  await expect(page.getByLabel(/range end verse/i)).toBeVisible();
});
