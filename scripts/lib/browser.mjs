import { chromium } from 'playwright-core';

export const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173';

export async function launch(viewport = { width: 1440, height: 900 }, options = {}) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: options.deviceScaleFactor ?? 1,
    reducedMotion: options.reducedMotion ?? 'no-preference',
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${String(err)}`));
  return { browser, context, page, errors };
}

export async function gotoApp(page, path = '/') {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

export async function resetDemoStorage(page) {
  await page.evaluate(() => {
    try {
      window.localStorage.clear();
    } catch {
      /* ignore */
    }
  });
}

/** Wait for the simulated recognition run to finish and record the attempt. */
export async function waitForAttempt(page, previousCount) {
  await page.waitForFunction(
    (count) => {
      const rows = document.querySelectorAll('[data-testid="session-log"] tbody tr').length;
      const listening = Array.from(document.querySelectorAll('.say-row button')).some((b) =>
        /Listening/.test(b.textContent || ''),
      );
      return !listening && count !== null;
    },
    previousCount ?? null,
    { timeout: 8000 },
  );
}

export function assert(condition, message) {
  if (!condition) throw new Error(`ASSERT FAILED: ${message}`);
}
