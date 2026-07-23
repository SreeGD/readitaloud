import { test, expect } from '@playwright/test';
import { installSpeechStub } from './speech-stub';

// US5: language & voice selection. The stub exposes English + Spanish voices.
test.beforeEach(async ({ page }) => {
  await installSpeechStub(page);
});

test('English is the default reading language', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel(/reading language/i)).toHaveValue('en');
});

test('selecting Spanish switches the active voice to a Spanish voice', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(/reading language/i).selectOption('es');

  const voice = page.getByLabel('Voice', { exact: true });
  await expect(voice).toHaveValue('stub-es');
  // The voice list is filtered to the selected language.
  await expect(voice.locator('option')).toHaveText([/Voz Española/]);
});

test('a language with no installed voice shows a fallback notice', async ({ page }) => {
  // Pre-seed a preference for French, which the stub has no voice for.
  await page.addInitScript(() => {
    localStorage.setItem(
      'readitaloud.preferences.v1',
      JSON.stringify({
        voiceId: '',
        rate: 1,
        pitch: 1,
        volume: 1,
        language: 'fr',
        betweenVersePauseMs: 0,
        scriptureMode: false,
      }),
    );
  });
  await page.goto('/');

  await expect(page.getByRole('status')).toContainText(/no voice is installed for french/i);
  // Reading still works via a fallback voice.
  await page.getByRole('tab', { name: /paste text/i }).click();
  await page.getByLabel(/text to read aloud/i).fill('Bonjour le monde.');
  await page.getByRole('button', { name: /load text/i }).click();
  await expect(page.getByRole('button', { name: /^▶ Play/ })).toBeEnabled();
});
