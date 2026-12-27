/**
 * Final screenshots for the Devpost packet. Captures real UI states from the running
 * app (BASE_URL, default http://127.0.0.1:5173) into docs/screenshots/.
 */
import { execFileSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { gotoApp, launch } from './lib/browser.mjs';

const OUT = 'docs/screenshots';
await mkdir(OUT, { recursive: true });

const captured = [];
async function shoot(page, name, { fullPage = false, dir = OUT } = {}) {
  await mkdir(dir, { recursive: true });
  const path = `${dir}/${name}`;
  await page.waitForTimeout(180);
  await page.screenshot({ path, fullPage });
  const dims = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=s=x:p=0', path]).toString().trim();
  captured.push(`${name}  ${dims}`);
  console.log(`captured ${name}  ${dims}`);
}

async function fresh(page, path = '/') {
  await gotoApp(page, path);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

async function enrollThree(page) {
  await page.getByRole('button', { name: 'Enroll 3 suggested takes' }).click();
}

async function say(page, label) {
  await page.getByRole('button', { name: `Say “${label}” (simulated)` }).click();
  await page.waitForFunction(
    () => {
      const b = document.querySelector('.say-row button');
      return Boolean(b && !b.disabled && /^Say /.test(b.textContent || ''));
    },
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(150);
}

// ---------- Desktop 1440×900 (reduced motion keeps stage timing short) ----------
{
  const { browser, page } = await launch({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });

  await fresh(page);
  await shoot(page, 'desktop-01-try-it-first-load.png');

  await enrollThree(page);
  await page.locator('.command-btn', { hasText: 'Lights on' }).click();
  await say(page, 'Lights on');
  await shoot(page, 'desktop-02-try-it-generic-vs-enrolled.png');

  await page.locator('.command-btn', { hasText: 'Music off' }).click();
  await say(page, 'Music off');
  await page.getByRole('button', { name: 'Review and correct' }).click();
  await shoot(page, 'desktop-03-try-it-correction.png');
  await page.getByRole('button', { name: 'Save correction' }).click();
  await page.getByRole('button', { name: 'Say “Music off” again' }).click();
  await page.locator('.review-listening').first().waitFor({ state: 'hidden', timeout: 8000 });
  await page.locator('[data-testid="review-card"]').waitFor({ state: 'visible', timeout: 3000 });
  await shoot(page, 'desktop-04-try-it-reviewed.png');

  // Every Speaker: default "Wrong takes" view, then the derived share view.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Every Speaker' }).click();
  await page.waitForURL('**/speakers');
  await page.locator('h1', { hasText: '152 wrong with enrollment.' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shoot(page, 'desktop-05-every-speaker.png', { fullPage: true });
  await page.getByRole('button', { name: 'Share of takes wrong' }).click();
  await shoot(page, 'desktop-06-every-speaker-share.png', { fullPage: true });

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'How It Works' }).click();
  await page.waitForURL('**/how-it-works');
  await page.locator('h1', { hasText: 'Enrollment teaches a strong recognizer your voice.' }).waitFor();
  await shoot(page, 'desktop-07-how-it-works.png', { fullPage: true });

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Limits & Use' }).click();
  await page.waitForURL('**/limits');
  await page.locator('h1', { hasText: 'What this result does not prove.' }).waitFor();
  await page.getByRole('button', { name: 'Check again' }).click();
  await shoot(page, 'desktop-08-limits.png', { fullPage: true });

  await page.goto(new URL('/not-a-real-page', page.url()).href, { waitUntil: 'networkidle' });
  await page.locator('h1', { hasText: 'That page isn’t here.' }).waitFor();
  await shoot(page, 'desktop-09-not-found.png');

  await browser.close();
}

// ---------- Mobile 375×812 ----------
{
  const { browser, page } = await launch({ width: 375, height: 812 }, { reducedMotion: 'reduce' });
  await fresh(page);
  await shoot(page, 'mobile-01-try-it-first-screen.png');

  await enrollThree(page);
  await page.locator('.command-btn', { hasText: 'Lights on' }).click();
  await say(page, 'Lights on');
  const scrollPanelToTop = () =>
    page.evaluate(() => {
      const panel = document.querySelector('.demo-panel');
      window.scrollTo(0, Math.round(panel.getBoundingClientRect().top + window.scrollY - 12));
    });
  await scrollPanelToTop();
  await shoot(page, 'mobile-02-try-it-proof.png');

  await page.locator('.command-btn', { hasText: 'Music off' }).click();
  await say(page, 'Music off');
  await page.getByRole('button', { name: 'Review and correct' }).click();
  await scrollPanelToTop();
  await shoot(page, 'mobile-03-try-it-correction.png');

  await page.goto(new URL('/speakers', page.url()).href, { waitUntil: 'networkidle' });
  await page.locator('h1', { hasText: '152 wrong with enrollment.' }).waitFor();
  await shoot(page, 'mobile-04-every-speaker.png', { fullPage: true });

  await browser.close();
}

console.log('\n' + captured.join('\n'));
