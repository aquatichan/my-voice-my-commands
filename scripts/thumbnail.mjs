/**
 * Renders the 3:2 Devpost thumbnail (1536×1024) as a flat editorial poster in the
 * site's design language, then verifies every visible word against the allowed list.
 *
 * Allowed text only:
 *   "My Voice, My Commands"
 *   "Voice control that learns your voice"
 *   "152 vs 176"
 *   "errors — 13.6% fewer"
 *   "All 6 speakers improved · TORGO prototype"
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { buildWavePath } from '../src/lib/waveform.ts';

const ALLOWED = [
  'My Voice, My Commands',
  'Voice control that learns your voice',
  '152 vs 176',
  'errors — 13.6% fewer',
  'All 6 speakers improved · TORGO prototype',
];
const EXPECTED_TEXT = ALLOWED.join(' ');

const fontData = async (path) => `data:font/woff2;base64,${(await readFile(path)).toString('base64')}`;
const fraunces = await fontData('node_modules/@fontsource-variable/fraunces/files/fraunces-latin-opsz-normal.woff2');
const publicSans = await fontData('node_modules/@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2');
const mono = await fontData('node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2');

const rawPath = buildWavePath({ seed: 47, width: 560, height: 190, tone: 'raw', syllables: 3 });
const smoothPath = buildWavePath({ seed: 12, width: 560, height: 190, tone: 'resolved', syllables: 3 });

const checkSquare = `<span class="check"><svg viewBox="0 0 16 16" width="23" height="23" aria-hidden="true"><path d="M2.6 8.6l3.4 3.4 7.4-8" fill="none" stroke="#fffcf5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: "Fraunces Variable"; font-weight: 100 900; font-style: normal; src: url(${fraunces}) format("woff2-variations"); }
  @font-face { font-family: "Public Sans Variable"; font-weight: 100 900; font-style: normal; src: url(${publicSans}) format("woff2-variations"); }
  @font-face { font-family: "IBM Plex Mono"; font-weight: 600; font-style: normal; src: url(${mono}) format("woff2"); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1536px; height: 1024px; }
  body {
    background: #f4f0e6; color: #16212a;
    font-family: "Public Sans Variable", sans-serif;
    padding: 54px 72px 56px; display: flex; flex-direction: column; overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  .strip { display: flex; align-items: center; gap: 14px; height: 50px; }
  .strip svg { display: block; }
  .wordmark { font-family: "Fraunces Variable", serif; font-weight: 700; font-size: 38px; letter-spacing: -0.012em; line-height: 1; padding-bottom: 3px; }
  .rule { height: 3px; background: #16212a; }
  .rule-top { margin-top: 20px; }
  h1 { margin-top: 40px; font-family: "Fraunces Variable", serif; font-weight: 660; font-size: 144px; line-height: 0.95; letter-spacing: -0.03em; font-variation-settings: "opsz" 144; }
  .passage { margin-top: 30px; display: grid; grid-template-columns: 1fr 172px 1fr; align-items: center; column-gap: 44px; height: 200px; }
  .wave { width: 100%; height: 190px; display: block; }
  .ring { width: 172px; height: 172px; display: block; }
  .rule-mid { margin-top: 26px; }
  .stats { margin-top: 40px; display: flex; align-items: flex-end; justify-content: space-between; gap: 36px; }
  .big { font-family: "Fraunces Variable", serif; font-weight: 820; font-size: 184px; line-height: 0.82; letter-spacing: -0.035em; white-space: nowrap; }
  .big .ours { color: #0b6b57; }
  .big .vs { font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 36px; letter-spacing: 0; color: #16212a; margin: 0 17px 0 13px; position: relative; top: -24px; }
  .big .base { color: #34556b; }
  .side { width: 620px; flex: none; padding-bottom: 4px; }
  .delta { font-weight: 780; font-size: 60px; line-height: 1.04; letter-spacing: -0.022em; white-space: nowrap; }
  .delta .fewer { color: #0b6b57; }
  .cohort { margin-top: 24px; display: flex; align-items: center; gap: 10px; }
  .check { width: 36px; height: 36px; border-radius: 6px; background: #0b6b57; display: inline-flex; align-items: center; justify-content: center; flex: none; }
  .honesty { margin-top: 16px; font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 24px; letter-spacing: 0.002em; color: #16212a; white-space: nowrap; }
</style>
</head>
<body>
  <div class="strip">
    <svg viewBox="0 0 40 24" width="57" height="34" aria-hidden="true">
      <path d="M1 12h2.6l1.8-6.4 2 11.6 2.2-9.2 2.2 8.2 2-4.2h2" fill="none" stroke="#16212a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="20" cy="12" r="5.4" fill="none" stroke="#16212a" stroke-width="1.8"/>
      <circle cx="20" cy="12" r="1.7" fill="#0b6b57"/>
      <path d="M27 12h2.2c1.3 0 1.5-5.2 3-5.2s1.6 10.4 3.1 10.4c1.2 0 1.4-6.2 2.6-6.2h1.1" fill="none" stroke="#0b6b57" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <span class="wordmark">My Voice, My Commands</span>
  </div>
  <div class="rule rule-top"></div>
  <h1>Voice control that<br>learns your voice</h1>
  <div class="passage" aria-hidden="true">
    <svg class="wave" viewBox="0 0 560 190" preserveAspectRatio="xMidYMid meet">
      <line x1="0" y1="95" x2="560" y2="95" stroke="#d6cfbd" stroke-width="1.6"/>
      <path d="${rawPath}" fill="none" stroke="#16212a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <svg class="ring" viewBox="0 0 132 132">
      <circle cx="66" cy="66" r="48" fill="none" stroke="#d9d2c0" stroke-width="9.5"/>
      <circle cx="66" cy="66" r="48" fill="none" stroke="#0b6b57" stroke-width="9.5" stroke-linecap="round" stroke-dasharray="226.19 301.59" transform="rotate(-90 66 66)"/>
      <circle cx="66" cy="66" r="7" fill="#0b6b57"/>
      <circle cx="99.94" cy="32.06" r="6.6" fill="#0b6b57"/>
      <circle cx="99.94" cy="99.94" r="6.6" fill="#0b6b57"/>
      <circle cx="32.06" cy="99.94" r="6.6" fill="#0b6b57"/>
      <circle cx="32.06" cy="32.06" r="6.6" fill="#cfc7b4"/>
    </svg>
    <svg class="wave" viewBox="0 0 560 190" preserveAspectRatio="xMidYMid meet">
      <line x1="0" y1="95" x2="560" y2="95" stroke="#cfe0d6" stroke-width="1.6"/>
      <path d="${smoothPath}" fill="none" stroke="#0b6b57" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  </div>
  <div class="rule rule-mid"></div>
  <div class="stats">
    <div class="big"><span class="ours">152</span> <span class="vs">vs</span> <span class="base">176</span></div>
    <div class="side">
      <div class="delta">errors — <span class="fewer">13.6% fewer</span></div>
      <div class="cohort" aria-hidden="true">${checkSquare.repeat(6)}</div>
      <div class="honesty">All 6 speakers improved · TORGO prototype</div>
    </div>
  </div>
</body>
</html>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 1024 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(150);

const visibleText = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').trim();
const ok = visibleText === EXPECTED_TEXT;
console.log(ok ? 'PASS  thumbnail visible text matches the allowed list exactly' : 'FAIL  thumbnail text mismatch');
console.log('  visible:', JSON.stringify(visibleText));
if (!ok) {
  console.log('  allowed:', JSON.stringify(EXPECTED_TEXT));
}

// Overflow guard: no element may spill outside the 1536×1024 canvas.
const overflow = await page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.left < 40 || r.right > 1496 || r.top < 24 || r.bottom > 1000) out.push(`${el.tagName}.${el.className?.baseVal ?? el.className ?? ''} ${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)}`);
  }
  return out;
});
console.log(overflow.length === 0 ? 'PASS  all thumbnail content sits inside safe margins (40px sides, 24px top/bottom)' : `FAIL  thumbnail overflow: ${overflow.slice(0, 6).join(' | ')}`);

await mkdir('docs/assets', { recursive: true });
await mkdir('qa-tmp', { recursive: true });
await page.screenshot({ path: 'docs/assets/thumbnail-1536x1024.png', type: 'png' });
await page.setViewportSize({ width: 320, height: 214 });
await page.evaluate(() => {
  document.documentElement.style.transformOrigin = '0 0';
  document.documentElement.style.transform = 'scale(0.2083333)';
  document.documentElement.style.width = '1536px';
  document.documentElement.style.height = '1024px';
});
await page.screenshot({ path: 'qa-tmp/thumbnail-320.png', type: 'png' });

// Confirm the file on disk is exactly 1536×1024.
const { execFileSync } = await import('node:child_process');
const dims = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=s=x:p=0', 'docs/assets/thumbnail-1536x1024.png']).toString().trim();
console.log(dims === '1536x1024' ? 'PASS  thumbnail file is 1536x1024' : `FAIL  thumbnail file is ${dims}`);
await browser.close();
process.exit(ok && overflow.length === 0 && dims === '1536x1024' ? 0 : 1);
