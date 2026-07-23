import { test, expect } from '@playwright/test';
import { installSpeechStub } from './speech-stub';

// The playback controls should stay reachable while reading a long document —
// no scrolling back up to pause or change speed.
test('play controls stay in view after scrolling down a long document', async ({ page }) => {
  await installSpeechStub(page);
  await page.goto('/');

  // Load a document tall enough to require scrolling.
  const longText = Array.from({ length: 120 }, (_, i) => `This is sentence number ${i + 1}.`).join(
    ' ',
  );
  await page.getByRole('tab', { name: /paste text/i }).click();
  await page.getByLabel(/text to read aloud/i).fill(longText);
  await page.getByRole('button', { name: /load text/i }).click();

  const play = page.getByRole('button', { name: /^▶ Play/ });
  await expect(play).toBeInViewport();

  // Scroll far down into the reader text.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(150);

  // The sticky dock keeps the transport control visible without scrolling up.
  await expect(play).toBeInViewport();
});
