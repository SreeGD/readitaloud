import { test, expect } from '@playwright/test';
import { installSpeechStub } from './speech-stub';

// US4: URL loading with the paste-the-page fallback. To keep the test hermetic and
// offline, we make direct fetches fail (simulating the common CORS block), then
// verify the fallback extracts main content locally.
test.beforeEach(async ({ page }) => {
  await installSpeechStub(page);
  // Block any outgoing http(s) fetch the page attempts, mimicking a CORS failure.
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith('http') && !url.includes('localhost')) return route.abort();
    return route.continue();
  });
});

const ARTICLE = `<!doctype html><html><head><title>Genesis</title></head><body>
  <nav>Home About Contact</nav>
  <article><h1>In the Beginning</h1>
  <p>In the beginning God created the heavens and the earth. The earth was formless and empty.</p>
  <p>And God said, Let there be light, and there was light.</p></article>
  <footer>Unrelated footer navigation links.</footer></body></html>`;

test('blocked URL shows the fallback, which extracts main text', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: /from url/i }).click();

  await page.getByLabel(/web page address/i).fill('https://example.com/genesis');
  await page.getByRole('button', { name: /load from url/i }).click();

  // The blocked fetch surfaces a message and reveals the paste fallback.
  await expect(page.getByRole('status')).toContainText(/could not be fetched|blocks it/i);

  await page.getByLabel(/pasted page text or html/i).fill(ARTICLE);
  await page.getByRole('button', { name: /load pasted page/i }).click();

  await expect(page.getByLabel('Reader')).toContainText('In the beginning God created');
  // Nav/footer clutter is dropped by Readability.
  await expect(page.getByLabel('Reader')).not.toContainText('Unrelated footer');
});
