import { test, expect } from '@playwright/test';
import { installSpeechStub } from './speech-stub';

// US1: paste -> play -> highlight -> pause/resume -> speed/voice change.
test.beforeEach(async ({ page }) => {
  await installSpeechStub(page);
});

test('pastes text, plays, and highlights the active segment', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: /paste text/i }).click();
  await page.getByLabel(/text to read aloud/i).fill('First sentence. Second sentence.');
  await page.getByRole('button', { name: /load text/i }).click();

  await expect(page.getByLabel('Reader')).toContainText('First sentence.');

  await page.getByRole('button', { name: /^▶ Play/ }).click();
  await expect(page.locator('.segment--active')).toContainText('First sentence.');
});

test('pause then resume keeps the reader in place', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: /paste text/i }).click();
  await page.getByLabel(/text to read aloud/i).fill('Alpha one. Beta two. Gamma three.');
  await page.getByRole('button', { name: /load text/i }).click();
  await page.getByRole('button', { name: /^▶ Play/ }).click();

  await page.getByRole('button', { name: /pause/i }).click();
  await expect(page.getByRole('button', { name: /resume/i })).toBeVisible();
  await page.getByRole('button', { name: /resume/i }).click();
  await expect(page.locator('.segment--active')).toBeVisible();
});
