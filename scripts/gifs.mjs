/**
 * Records two looping, captioned GIFs of the real demo interaction in Chrome.
 *   docs/assets/gif-01-enroll-command-correct.gif   (enroll → command → generic miss → enrolled hit)
 *   docs/assets/gif-02-correct-and-relearn.gif      (uncovered fallback → correct → replay recognized)
 * Frames come from the running app (BASE_URL, default http://127.0.0.1:5173).
 */
import { execFileSync } from 'node:child_process';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gotoApp, launch } from './lib/browser.mjs';

const FPS_MIN_GAP = 45;
const LAST_HOLD_MS = 2300;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function injectCaptionBar(page) {
  await page.evaluate(() => {
    if (document.getElementById('gif-caption')) return;
    const style = document.createElement('style');
    style.textContent = `
      #gif-caption {
        position: fixed; left: 0; right: 0; bottom: 0; height: 66px; z-index: 99999;
        background: #16212a; color: #f7f2e6; border-top: 3px solid #f2b84b;
        font-family: "IBM Plex Mono", ui-monospace, monospace; font-weight: 600;
        font-size: 20px; letter-spacing: 0.005em; line-height: 1.25;
        display: flex; align-items: center; gap: 14px; padding: 0 26px;
        box-shadow: 0 -1px 0 rgba(0,0,0,.2);
      }
      #gif-caption .cap-dot { width: 11px; height: 11px; background: #f2b84b; flex: none; transform: rotate(45deg); }
      #gif-caption .cap-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    `;
    document.head.appendChild(style);
    const bar = document.createElement('div');
    bar.id = 'gif-caption';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<span class="cap-dot"></span><span class="cap-text"></span>';
    document.body.appendChild(bar);
  });
}

async function setCaption(page, text) {
  await page.evaluate((value) => {
    const el = document.querySelector('#gif-caption .cap-text');
    if (el) el.textContent = value;
  }, text);
}

function startRecording(page) {
  const frames = [];
  let stopped = false;
  const loop = (async () => {
    while (!stopped) {
      const t = Date.now();
      let buffer;
      try {
        buffer = await page.screenshot({ type: 'jpeg', quality: 88 });
      } catch {
        break;
      }
      frames.push({ buffer, t });
      await sleep(FPS_MIN_GAP);
    }
  })();
  return {
    frames,
    async stop() {
      stopped = true;
      await loop;
      return frames;
    },
  };
}

async function encodeGif(frames, workDir, outPath, width = 960) {
  outPath = resolve(outPath);
  await rm(workDir, { recursive: true, force: true });
  await mkdir(workDir, { recursive: true });
  let list = '';
  for (let i = 0; i < frames.length; i += 1) {
    const name = `f${String(i).padStart(4, '0')}.jpg`;
    await writeFile(`${workDir}/${name}`, frames[i].buffer);
    const next = frames[i + 1]?.t ?? frames[i].t + LAST_HOLD_MS;
    const duration = Math.max(0.05, Math.min(1.5, (next - frames[i].t) / 1000));
    list += `file '${name}'\nduration ${duration.toFixed(3)}\n`;
  }
  // The concat demuxer needs the last frame listed again for its duration to count.
  list += `file 'f${String(frames.length - 1).padStart(4, '0')}.jpg'\n`;
  await writeFile(`${workDir}/list.txt`, list);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-f', 'concat',
      '-safe', '0',
      '-i', 'list.txt',
      '-vf',
      `scale=${width}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
      '-loop', '0',
      outPath,
    ],
    { cwd: workDir, stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const info = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,nb_frames:format=duration,size', '-of', 'default=noprint_wrappers=1', outPath],
  ).toString().trim().replace(/\n/g, ' ');
  const size = (await stat(outPath)).size;
  console.log(`wrote ${outPath} — ${(size / 1024 / 1024).toFixed(2)} MB | ${info}`);
  return { size, info };
}

const APP_URL = (await import('./lib/browser.mjs')).BASE;
const outDir = 'docs/assets';
await mkdir(outDir, { recursive: true });

async function prepare(page) {
  await gotoApp(page, '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

async function scrollPanelToTop(page) {
  await page.evaluate(() => {
    const panel = document.querySelector('.demo-panel');
    window.scrollTo(0, Math.round(panel.getBoundingClientRect().top + window.scrollY - 12));
  });
  await page.waitForTimeout(120);
}

async function sayAndWait(page, label) {
  await page.getByRole('button', { name: `Say “${label}” (simulated)` }).click();
  await page.waitForFunction(
    () => {
      const b = document.querySelector('.say-row button');
      return Boolean(b && !b.disabled && /^Say /.test(b.textContent || ''));
    },
    null,
    { timeout: 9000 },
  );
}

// ---------------- GIF 1: enroll → command → generic miss → enrolled hit ----------------
{
  const { browser, page, errors } = await launch({ width: 1280, height: 960 });
  await prepare(page);
  await scrollPanelToTop(page);
  await injectCaptionBar(page);

  const rec = startRecording(page);
  await setCaption(page, 'Simulated demo · 3 suggested takes, no microphone, no TORGO audio');
  await sleep(1350);
  await setCaption(page, 'Step 1 · Enroll the 3 suggested demo takes');
  await sleep(650);
  await page.getByRole('button', { name: 'Enroll 3 suggested takes' }).click();
  await sleep(450);
  await setCaption(page, 'Step 2 · Pick “Lights on” and press Say it');
  await sleep(1050);
  await page.locator('.command-btn', { hasText: 'Lights on' }).click();
  await sleep(950);
  await setCaption(page, 'Say “Lights on” · the simulated take runs through both recognizers');
  await sleep(600);
  const waitDone = page.waitForFunction(
    () => {
      const b = document.querySelector('.say-row button');
      return Boolean(b && !b.disabled && /^Say /.test(b.textContent || ''));
    },
    null,
    { timeout: 9000 },
  );
  await page.getByRole('button', { name: 'Say “Lights on” (simulated)' }).click();
  await waitDone;
  await setCaption(page, 'Generic is confident, and wrong: “Lights off” · with enrollment: “Lights on” — correct');
  await sleep(3400);
  const frames = await rec.stop();
  console.log('gif 1 frames:', frames.length, 'errors:', errors.length);
  await encodeGif(frames, 'qa-tmp/gif1-frames', `${outDir}/gif-01-enroll-command-correct.gif`);
  await browser.close();
}

// ---------------- GIF 2: uncovered fallback → correct → replay recognized ----------------
{
  const { browser, page, errors } = await launch({ width: 1280, height: 960 });
  await prepare(page);
  await page.getByRole('button', { name: 'Enroll 3 suggested takes' }).click();
  await page.locator('.command-btn', { hasText: 'Music off' }).click();
  await scrollPanelToTop(page);
  await injectCaptionBar(page);

  const rec = startRecording(page);
  await setCaption(page, 'Simulated demo · “Music off” has no enrolled take');
  await sleep(1500);
  await setCaption(page, 'Say “Music off” · the simulated take runs through both recognizers');
  await sleep(650);
  const waitDone = page.waitForFunction(
    () => {
      const b = document.querySelector('.say-row button');
      return Boolean(b && !b.disabled && /^Say /.test(b.textContent || ''));
    },
    null,
    { timeout: 9000 },
  );
  await page.getByRole('button', { name: 'Say “Music off” (simulated)' }).click();
  await waitDone;
  await setCaption(page, 'Generic is unsure: “Move off” is not a command · no take yet, so enrollment falls back too');
  await sleep(2700);
  await setCaption(page, 'Step 3 · “Music off” is what you meant → Save correction');
  await sleep(650);
  await page.getByRole('button', { name: 'Review and correct' }).click();
  await sleep(1200);
  await page.getByRole('button', { name: 'Save correction' }).click();
  await sleep(900);
  await setCaption(page, 'Saved · Say “Music off” again to replay the same take');
  await sleep(1100);
  await page.getByRole('button', { name: 'Say “Music off” again' }).click();
  await page.locator('.review-listening').first().waitFor({ state: 'hidden', timeout: 9000 });
  await page.locator('[data-testid="review-card"]').waitFor({ state: 'visible', timeout: 3000 });
  await setCaption(page, 'Replay recognized: matched your saved correction — Reviewed · Correct');
  await sleep(3600);
  const frames = await rec.stop();
  console.log('gif 2 frames:', frames.length, 'errors:', errors.length);
  await encodeGif(frames, 'qa-tmp/gif2-frames', `${outDir}/gif-02-correct-and-relearn.gif`);
  await browser.close();
}
console.log('base:', APP_URL);
