/**
 * Real-browser QA checks (Chrome via Playwright) for My Voice, My Commands.
 * Run against the dev server (default) or a preview server with BASE_URL.
 * Writes docs/QA_CHECKS.txt and exits non-zero if any check fails.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { BASE, gotoApp, launch } from './lib/browser.mjs';

const lines = [];
let failures = 0;
let passes = 0;

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (ok) passes += 1;
  else failures += 1;
  const line = `${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`;
  lines.push(line);
  console.log(line);
}

async function sayAndWait(page, label) {
  await page.getByRole('button', { name: `Say “${label}” (simulated)` }).click();
  await page.waitForFunction(
    () => {
      const button = document.querySelector('.say-row button');
      return Boolean(button && !button.disabled && /^Say /.test(button.textContent || ''));
    },
    null,
    { timeout: 8000 },
  );
  await page.waitForTimeout(120);
}

async function replayAndWait(page, label) {
  await page.getByRole('button', { name: `Say “${label}” again` }).click();
  await page.locator('.review-listening').first().waitFor({ state: 'visible', timeout: 3000 });
  await page.locator('.review-listening').first().waitFor({ state: 'hidden', timeout: 8000 });
  await page.locator('[data-testid="review-card"]').waitFor({ state: 'visible', timeout: 3000 });
  await page.waitForTimeout(120);
}

async function waitH1(page, text) {
  await page.locator('h1', { hasText: text }).first().waitFor({ state: 'visible', timeout: 5000 });
}

async function selectCommand(page, label) {
  await page.locator('.command-btn', { hasText: label }).first().click();
}

async function readDownload(page, buttonName) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 8000 }),
    page.getByRole('button', { name: buttonName }).click(),
  ]);
  const path = await download.path();
  return { filename: download.suggestedFilename(), text: await readFile(path, 'utf8') };
}

async function tabWalk(page, predicate, options = {}) {
  const { shift = false, max = 70, audit = null } = options;
  for (let i = 0; i < max; i += 1) {
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const label = el.closest('label');
      const ringEl = el.tagName === 'INPUT' && label ? label : el;
      const ring = getComputedStyle(ringEl);
      return {
        tag: el.tagName,
        role: el.getAttribute('role') || '',
        text: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('name') || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 90),
        outlineWidth: parseFloat(ring.outlineWidth || '0'),
        outlineStyle: ring.outlineStyle,
        type: el.getAttribute('type') || '',
        checked: el.checked ?? null,
      };
    });
    if (!info) return null;
    if (audit && ['BUTTON', 'A', 'INPUT'].includes(info.tag)) {
      const visibleRing = info.outlineStyle !== 'none' && info.outlineWidth >= 2;
      if (!visibleRing) audit.push(`${info.tag}:${info.text.slice(0, 40)}`);
    }
    if (predicate(info)) return info;
    await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab');
    await page.waitForTimeout(20);
  }
  return null;
}

async function run() {
  const { browser, page, errors } = await launch({ width: 1440, height: 900 });

  // Track network requests to prove the app loads nothing from third parties.
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));

  // ---------- A. Every route, five widths: title, one h1, no overflow ----------
  const routes = [
    ['/', 'Try it · My Voice, My Commands'],
    ['/speakers', 'Every Speaker · My Voice, My Commands'],
    ['/how-it-works', 'How It Works · My Voice, My Commands'],
    ['/limits', 'Limits & Responsible Use · My Voice, My Commands'],
  ];
  for (const width of [1440, 1024, 768, 375, 320]) {
    const sized = await launch({ width, height: width === 375 ? 812 : 900 });
    for (const [path, title] of routes) {
      await gotoApp(sized.page, path);
      const info = await sized.page.evaluate(() => ({
        title: document.title,
        h1: document.querySelectorAll('h1').length,
        h1Text: document.querySelector('h1')?.textContent?.trim().slice(0, 60) ?? '',
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }));
      check(
        `route ${path} at ${width}px loads with title, one h1, no horizontal overflow`,
        info.title === title && info.h1 === 1 && info.sw <= info.iw,
        `title="${info.title}" h1=${info.h1} scrollWidth=${info.sw} innerWidth=${info.iw}`,
      );
    }
    check(`no console or page errors at ${width}px`, sized.errors.length === 0, sized.errors.join(' | '));
    await sized.browser.close();
  }

  // ---------- B. Cold-load fold checks ----------
  await gotoApp(page, '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  {
    const desktop = await page.evaluate(() => {
      const cta = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Enroll 3 suggested'));
      const rect = cta.getBoundingClientRect();
      const faces = [...document.fonts];
      const loaded = (name) => faces.some((face) => face.family.replace(/"/g, '') === name && face.status === 'loaded');
      return {
        ctaBottom: Math.round(rect.bottom),
        vh: window.innerHeight,
        h1: document.querySelector('h1').textContent,
        proof: document.querySelector('.scoreline').innerText.replace(/\s+/g, ' '),
        fonts: loaded('Fraunces Variable') && loaded('Public Sans Variable') && loaded('IBM Plex Mono'),
        fontFamilies: [...new Set(faces.filter((face) => face.status === 'loaded').map((face) => face.family.replace(/"/g, '')))].join(', '),
      };
    });
    check('desktop cold load: first demo action is above the fold at 1440×900', desktop.ctaBottom <= desktop.vh, `bottom=${desktop.ctaBottom} vh=${desktop.vh}`);
    check('desktop cold load: h1 names the product promise', desktop.h1 === 'Voice control that learns your voice.', desktop.h1);
    check(
      'desktop cold load: proof shows 152 vs 176 with baseline, 461 takes, CI 5.3–27.8%, all 6 speakers',
      /152/.test(desktop.proof) && /176/.test(desktop.proof) && /Whisper small\.en alone/.test(desktop.proof) && /461 TORGO takes/.test(desktop.proof) && /confidence interval 5\.3–27\.8%/.test(desktop.proof) && /Better or equal for all 6 speakers/.test(desktop.proof),
      desktop.proof.slice(0, 180),
    );
    check('self-hosted fonts are loaded (Fraunces, Public Sans, IBM Plex Mono)', desktop.fonts, `loaded families: ${desktop.fontFamilies}`);
  }
  {
    const mobile = await launch({ width: 375, height: 812 });
    await gotoApp(mobile.page, '/');
    await mobile.page.evaluate(() => document.fonts.ready);
    const fold = await mobile.page.evaluate(() => {
      const cta = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Enroll 3 suggested'));
      const rect = cta.getBoundingClientRect();
      const proof = document.querySelector('.scoreline').innerText.replace(/\s+/g, ' ');
      return { ctaBottom: Math.round(rect.bottom), vh: window.innerHeight, proof, navRows: Math.round(document.querySelector('.nav-list').getBoundingClientRect().height) };
    });
    check('mobile cold load (375×812): first demo action is above the fold', fold.ctaBottom <= fold.vh, `bottom=${fold.ctaBottom} vh=${fold.vh}`);
    check('mobile cold load: proof present above the demo', /152/.test(fold.proof) && /176/.test(fold.proof) && /461 TORGO takes/.test(fold.proof), fold.proof.slice(0, 120));
    check('mobile nav fits on one row', fold.navRows <= 46, `height=${fold.navRows}`);
    await mobile.browser.close();
  }

  // ---------- C. Home: every element and state ----------
  const stepTab = (page, title) => page.locator('.step-tab', { hasText: title }).first();
  const panelText = async () => (await page.locator('[data-testid="demo-panel"]').innerText()).replace(/\s+/g, ' ');

  // Step 3 empty state
  await stepTab(page, 'Correct').click();
  check('step 3 empty state teaches the next action', (await page.locator('.step-correct').innerText()).includes('Nothing to review yet.'));
  await page.getByRole('button', { name: 'Go to Step 2: Command' }).click();
  check('empty-state button moves to Step 2', (await page.locator('.step-heading').innerText()).includes('Step 2'));

  // Error state: Say it with no command
  await page.getByRole('button', { name: 'Say it (simulated)' }).click();
  check('error state: Say it without a command shows a recoverable alert', (await page.getByRole('alert').innerText()) === 'Pick a command first, then press Say it.');
  await selectCommand(page, 'Lights on');
  check('error clears after choosing a command', (await page.getByRole('alert').count()) === 0);

  // Individual take toggles
  await stepTab(page, 'Enroll').click();
  await page.getByRole('button', { name: 'Enroll Take 01' }).click();
  check('individual enroll: Take 01 toggle updates to Remove Take 01', (await page.getByRole('button', { name: 'Remove Take 01' }).count()) === 1);
  check('individual enroll: step meta shows 1 of 4 enrolled', (await stepTab(page, 'Enroll').innerText()).includes('1 of 4 enrolled'));
  await page.getByRole('button', { name: 'Remove Take 01' }).click();
  check('individual remove: Take 01 returns to Enroll Take 01', (await page.getByRole('button', { name: 'Enroll Take 01' }).count()) === 1);
  check('individual remove: step meta returns to 0 of 4 enrolled', (await stepTab(page, 'Enroll').innerText()).includes('0 of 4 enrolled'));
  await page.getByRole('button', { name: 'Enroll 3 suggested takes' }).click();
  check('bulk enroll: 3 suggested takes enrolled and Step 2 opens', (await stepTab(page, 'Enroll').innerText()).includes('3 of 4 enrolled') && (await page.locator('.step-heading').innerText()).includes('Step 2'));
  check('bulk enroll: Music off is marked as uncovered', (await page.locator('.command-btn', { hasText: 'Music off' }).innerText()).includes('No take enrolled yet'));

  // Try Lights on
  await selectCommand(page, 'Lights on');
  check('selecting a command shows its aria-pressed state and idle passage', (await page.locator('.command-btn', { hasText: 'Lights on' }).getAttribute('aria-pressed')) === 'true' && (await page.locator('.passage-live').innerText()).includes('Not tried yet'));
  await page.getByRole('button', { name: 'Say “Lights on” (simulated)' }).click();
  check('listening state disables controls and announces progress', (await page.locator('.say-row button').innerText()).includes('Listening') && (await page.locator('.say-row button').isDisabled()));
  await page.waitForFunction(() => {
    const b = document.querySelector('.say-row button');
    return Boolean(b && !b.disabled && /^Say /.test(b.textContent || ''));
  }, null, { timeout: 8000 });
  {
    const passage = (await page.locator('.passage-live').innerText()).replace(/\s+/g, ' ');
    check('Lights on: generic hears “Lights off” as a confident wrong command', passage.includes('“Lights off”') && passage.includes('Wrong command') && passage.includes('Confident, and wrong. It would run “Lights off” instead.'));
    check('Lights on: enrollment hears “Lights on” matched to Take 01', passage.includes('“Lights on”') && passage.includes('Matched your Take 01.'));
    check('Lights on: ring shows 3 of 4 takes enrolled', (await page.getByRole('img', { name: '3 of 4 demo takes enrolled' }).count()) >= 1);
    check('Lights on: result is settled with no correction needed', (await page.locator('.result-next').innerText()).includes('No correction needed.'));
  }
  check('step 3 tab shows 1 reviewed item', (await stepTab(page, 'Correct').innerText()).includes('Reviewed'));

  // Try Lights off, Music on, Music off
  await selectCommand(page, 'Lights off');
  await sayAndWait(page, 'Lights off');
  {
    const passage = (await page.locator('.passage-live').innerText()).replace(/\s+/g, ' ');
    check('Lights off: generic hears “Light soft” but is unsure; enrollment corrects to “Lights off”', passage.includes('“Light soft”') && passage.includes('Not a command') && passage.includes('Unsure. Not one of your commands. No action is taken.') && passage.includes('Matched your Take 02.'));
  }
  await selectCommand(page, 'Music on');
  await sayAndWait(page, 'Music on');
  {
    const passage = (await page.locator('.passage-live').innerText()).replace(/\s+/g, ' ');
    check('Music on: generic already hears it confidently; enrollment matches Take 03', passage.includes('Confident. Already understood without enrollment.') && passage.includes('Matched your Take 03.'));
  }
  await selectCommand(page, 'Music off');
  await sayAndWait(page, 'Music off');
  {
    const passage = (await page.locator('.passage-live').innerText()).replace(/\s+/g, ' ');
    check('Music off (uncovered): honest fallback on both sides', passage.includes('No take for this command yet, so it still hears nothing usable.') && (await page.locator('.passage-live .is-unsure').count()) === 2);
    check('Music off: warning offers correction and enrolling the missing take', (await page.locator('.result-next.is-warn').innerText()).includes('This result needs your correction.') && (await page.getByRole('button', { name: 'Enroll a take for “Music off”' }).count()) === 1);
    check('step 3 tab shows 1 to correct', (await stepTab(page, 'Correct').innerText()).includes('1 to correct'));
  }

  // Correct: keyboard radio + save + replay
  await page.getByRole('button', { name: 'Review and correct' }).click();
  check('correction card opens with the tried command preselected', (await page.locator('input[type="radio"][value="music_off"]').isChecked()) === true);
  await page.locator('input[type="radio"][value="music_off"]').focus();
  await page.keyboard.press('ArrowLeft');
  check('correction radios change with arrow keys', (await page.locator('input[type="radio"][value="music_on"]').isChecked()) === true);
  await page.keyboard.press('ArrowRight');
  check('correction radios return with arrow keys', (await page.locator('input[type="radio"][value="music_off"]').isChecked()) === true);
  await page.getByRole('button', { name: 'Save correction' }).click();
  check('saving a correction shows the replay prompt for the corrected command', (await page.locator('.review-card.is-saved').innerText()).includes('correction take for “Music off”') && (await page.getByRole('button', { name: 'Say “Music off” again' }).count()) === 1);
  await replayAndWait(page, 'Music off');
  {
    const card = (await page.locator('.review-card').innerText()).replace(/\s+/g, ' ');
    check('replay after correction is recognized and reviewed', /Reviewed · Correct/i.test(card) && card.includes('With your enrollment and your saved correction, the demo heard “Music off” — correct.'), card.slice(0, 200));
    const rows = await page.locator('[data-testid="session-log"] tbody tr').count();
    check('session log lists all five tries', rows === 5, `rows=${rows}`);
    check('session log keeps the fallback row and the corrected row', (await page.locator('[data-testid="session-log"]').innerText()).includes('Correction saved · replay next') && (await page.locator('[data-testid="session-log"]').innerText()).includes('Marked as “Music off”'));
  }

  // Every element: Replay reviewed card
  await page.getByRole('button', { name: 'Replay “Music off”' }).click();
  await page.locator('.review-listening').first().waitFor({ state: 'hidden', timeout: 8000 });
  await page.waitForFunction(() => !document.querySelector('.review-card')?.textContent?.includes('Listening'), null, { timeout: 8000 });
  check('replay from reviewed state creates a sixth try', (await page.locator('[data-testid="session-log"] tbody tr').count()) === 6);

  // Download session notes
  {
    const { filename, text } = await readDownload(page, 'Download session notes (.txt)');
    check('session notes download has the expected filename', filename === 'my-voice-my-commands-demo-session.txt', filename);
    check('session notes label the demo as simulated and separate the verified result', text.includes('MY VOICE, MY COMMANDS — SIMULATED DEMO SESSION NOTES') && text.includes('They are not TORGO recordings, and no speech model runs in the browser.') && text.includes('VERIFIED PROTOTYPE RESULT (separate from this demo; not produced by it)'));
    check('session notes contain the six logged tries', text.includes('TRIES (6 tries)') && text.includes('You said “Lights on”') && text.includes('You said “Lights off”') && text.includes('You said “Music on”') && text.includes('You said “Music off”'));
    check('session notes repeat verified facts with denominators', text.includes('152 wrong') && text.includes('176 wrong') && text.includes('461 takes') && text.includes('13.6% fewer errors (confidence interval 5.3–27.8%)') && text.includes('M04: 98 of 201 takes still wrong'));
  }

  // Persistence on reload
  await page.reload({ waitUntil: 'networkidle' });
  check('reload restores enrolled takes (3 of 4)', (await stepTab(page, 'Enroll').innerText()).includes('3 of 4 enrolled'));
  await stepTab(page, 'Correct').click();
  check('reload restores the session log (6 tries)', (await page.locator('[data-testid="session-log"] tbody tr').count()) === 6);
  await stepTab(page, 'Command').click();
  check('reload keeps saved correction coverage for Music off', (await page.locator('.command-btn', { hasText: 'Music off' }).innerText()).includes('Covered by your correction'));
  check('reload keeps the last displayed result passage', (await page.locator('.passage-live').count()) === 1 && (await page.locator('.passage-live').innerText()).includes('Matched your saved correction.'));

  // Enroll missing take from warning (fresh state on a new page)
  {
    const other = await launch({ width: 1440, height: 900 });
    await gotoApp(other.page, '/');
    await other.page.evaluate(() => localStorage.clear());
    await other.page.reload({ waitUntil: 'networkidle' });
    await other.page.getByRole('button', { name: 'Enroll 3 suggested takes' }).click();
    await selectCommand(other.page, 'Music off');
    await sayAndWait(other.page, 'Music off');
    await other.page.getByRole('button', { name: 'Enroll a take for “Music off”' }).click();
    check('warning CTA enrolls Take 04 and highlights it', (await other.page.locator('.step-tab', { hasText: 'Enroll' }).innerText()).includes('4 of 4 enrolled') && (await other.page.locator('.take-card.is-highlighted', { hasText: 'Take 04' }).count()) === 1);
    await other.page.locator('.step-tab', { hasText: 'Command' }).click();
    check('after enrolling Take 04, Music off is covered by Take 04', (await other.page.locator('.command-btn', { hasText: 'Music off' }).innerText()).includes('Covered by Take 04'));
    await sayAndWait(other.page, 'Music off');
    check('after enrolling Take 04, Music off is recognized', (await other.page.locator('.passage-live').innerText()).includes('Matched your Take 04.'));
    await other.browser.close();
  }

  // Reset flow on the main page
  await page.locator('.reset-btn').click();
  check('reset asks for confirmation', (await page.getByRole('group', { name: 'Confirm reset' }).count()) === 1);
  await page.getByRole('button', { name: 'Cancel' }).click();
  check('cancel keeps state intact', (await page.getByRole('group', { name: 'Confirm reset' }).count()) === 0 && (await stepTab(page, 'Enroll').innerText()).includes('3 of 4 enrolled'));
  await page.locator('.reset-btn').click();
  await page.getByRole('button', { name: 'Yes, reset demo' }).click();
  check('confirm reset clears takes, log, and storage', (await stepTab(page, 'Enroll').innerText()).includes('0 of 4 enrolled') && (await page.evaluate(() => localStorage.getItem('mvmc.demo.v1'))) === null);

  // ---------- D. Every Speaker ----------
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Every Speaker' }).click();
  await page.waitForURL('**/speakers');
  await waitH1(page, '152 wrong with enrollment.');
  check('Speakers: ours-first 152 vs 176 headline', (await page.locator('h1').innerText()).replace(/\s+/g, ' ') === '152 wrong with enrollment. 176 wrong without it.', (await page.locator('h1').innerText()).replace(/\s+/g, ' '));
  {
    const order = await page.locator('[data-testid="method-chart"] .bar-row').evaluateAll((rows) => rows.map((row) => ({
      text: row.innerText.replace(/\s+/g, ' '),
      fillRatio: row.querySelector('.bar-fill').getBoundingClientRect().width / row.querySelector('.bar-track').getBoundingClientRect().width,
    })));
    check('Speakers: four ablations shown in best-first order with direct labels', order.length === 4 && /^Whisper \+ speaker's own recordings/.test(order[0].text) && /152 wrong/.test(order[0].text) && /176 wrong/.test(order[1].text) && /278 wrong/.test(order[2].text) && /330 wrong/.test(order[3].text), order.map((o) => o.text.slice(0, 30)).join(' | '));
    check('Speakers: bar lengths are zero-based (152/461 ≈ 33%)', Math.abs(order[0].fillRatio - 152 / 461) < 0.01 && Math.abs(order[3].fillRatio - 330 / 461) < 0.01, order.map((o) => o.fillRatio.toFixed(3)).join(', '));
  }
  await page.getByRole('button', { name: 'Share of takes wrong' }).click();
  {
    const rows = await page.locator('[data-testid="evidence-table"] tbody tr').evaluateAll((trs) => trs.map((tr) => tr.innerText.replace(/\s+/g, ' ')));
    check('Speakers: share toggle updates chart values', (await page.locator('[data-testid="bar-ours"] .bar-value').innerText()) === '33.0%' && (await page.locator('[data-testid="bar-whisper"] .bar-value').innerText()) === '38.2%' && (await page.locator('[data-testid="bar-wavlm"] .bar-value').innerText()) === '60.3%' && (await page.locator('[data-testid="bar-template"] .bar-value').innerText()) === '71.6%');
    check('Speakers: share toggle updates the annotation', (await page.locator('[data-testid="chart-annotation"]').innerText()).includes('33.0% vs 38.2% of the 461 takes wrong') && (await page.locator('[data-testid="chart-annotation"]').innerText()).includes('5.2 percentage points lower'));
    check('Speakers: share toggle updates the table column and cells', (await page.locator('[data-testid="evidence-table"] thead').innerText()).includes('SHARE WRONG (DERIVED)') && rows[0].includes('33.0%') && rows[1].includes('38.2%') && rows[2].includes('60.3%') && rows[3].includes('71.6%') && rows[4].includes('48.8%') && rows[4].includes('201'));
    check('Speakers: M04 row keeps its own denominator (201)', rows[4].includes('M04') && rows[4].includes('201'));
  }
  await page.getByRole('button', { name: 'Wrong takes' }).click();
  check('Speakers: toggling back restores counts', (await page.locator('[data-testid="bar-ours"] .bar-value').innerText()) === '152 wrong');
  {
    const { filename, text } = await readDownload(page, 'Download evidence table (CSV)');
    check('Speakers: CSV download has the expected filename', filename === 'my-voice-my-commands-torgo-evidence.csv', filename);
    const csvLines = text.replace(/^\uFEFF/, '').trimEnd().split('\n');
    check('Speakers: CSV contains the exact verified rows and derived shares', csvLines.length === 6 && csvLines[1] === "Whisper + speaker's own recordings,152,461,33.0,Our approach,Verified fact card (TORGO; 6 speakers; cross-session matching)" && csvLines[5].startsWith("M04 with the speaker's own recordings (hardest speaker),98,201,48.8,Hardest speaker"));
  }
  check('Speakers: M04 hardest-speaker panel is visible', (await page.locator('.m04-panel').innerText()).replace(/\s+/g, ' ').includes('M04: 98 of 201 takes still wrong with enrollment'));
  await page.getByRole('link', { name: 'Limits & Use' }).first().click();
  await page.waitForURL('**/limits');
  await waitH1(page, 'What this result does not prove.');
  check('Speakers: boundary link navigates to Limits & Use', (await page.locator('h1').innerText()).includes('What this result does not prove.'));

  // ---------- E. Limits: storage panel + delete ----------
  await page.getByRole('link', { name: 'Try it' }).first().click();
  await page.waitForURL((url) => url.pathname === '/');
  await waitH1(page, 'Voice control that learns your voice.');
  await page.getByRole('button', { name: 'Enroll Take 02' }).click();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Limits & Use' }).click();
  await page.waitForURL('**/limits');
  await waitH1(page, 'What this result does not prove.');
  await page.getByRole('button', { name: 'Check again' }).click();
  check('Limits: storage panel reports the saved demo profile and log', (await page.getByTestId('storage-readout').innerText()).replace(/\s+/g, ' ').includes('Saved in this browser: 1 of 4 takes enrolled, 0 tries in the session log'));
  await page.getByRole('button', { name: 'Delete saved demo data' }).click();
  check('Limits: delete removes demo data and confirms', (await page.getByTestId('storage-readout').innerText()).includes('Nothing is saved for the demo') && (await page.getByRole('status').innerText()).includes('Saved demo data deleted from this browser.'));
  check('Limits: delete disabled again after deletion', await page.getByRole('button', { name: 'Delete saved demo data' }).isDisabled());
  await page.getByRole('link', { name: 'Try it' }).first().click();
  await page.waitForURL((url) => url.pathname === '/');
  await waitH1(page, 'Voice control that learns your voice.');
  check('home reflects deleted storage (0 of 4 enrolled)', (await stepTab(page, 'Enroll').innerText()).includes('0 of 4 enrolled'));

  // ---------- F. How It Works: tabs by mouse and keyboard ----------
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'How It Works' }).click();
  await page.waitForURL('**/how-it-works');
  await waitH1(page, 'Enrollment teaches a strong recognizer your voice.');
  const tabs = page.getByRole('tab');
  check('How It Works: four method tabs, ours first', (await tabs.count()) === 4 && (await tabs.nth(0).innerText()).replace(/\s+/g, ' ') === 'Whisper + own recordings 152 wrong');
  for (let i = 0; i < 4; i += 1) {
    await tabs.nth(i).click();
    const panelInfo = (await page.locator('[role="tabpanel"]:not([hidden])').innerText()).toLowerCase();
    const expected = ['152', '176', '278', '330'][i];
    check(`How It Works: tab ${i + 1} shows the ${expected} wrong panel`, panelInfo.includes(`${expected} wrong of 461 torgo takes`) && (await tabs.nth(i).getAttribute('aria-selected')) === 'true', panelInfo.slice(0, 80));
  }
  await tabs.nth(0).click();
  await tabs.nth(0).focus();
  await page.keyboard.press('ArrowRight');
  check('How It Works: ArrowRight moves to Whisper alone', (await tabs.nth(1).getAttribute('aria-selected')) === 'true' && (await page.evaluate(() => document.activeElement.id)) === 'tab-whisper');
  await page.keyboard.press('End');
  check('How It Works: End moves to Templates alone (330 wrong)', (await tabs.nth(3).getAttribute('aria-selected')) === 'true' && (await page.locator('[role="tabpanel"]:not([hidden])').innerText()).toLowerCase().includes('330 wrong of 461 torgo takes'));
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowLeft');
  check('How It Works: ArrowLeft wraps to the last tab', (await tabs.nth(3).getAttribute('aria-selected')) === 'true');
  check('How It Works: boundary table states no speech model runs in the browser', (await page.locator('.runs-table').innerText()).includes('No speech model, no microphone, no TORGO audio, no data sent anywhere.'));
  await page.getByRole('link', { name: 'See the evidence: 152 vs 176' }).click();
  await page.waitForURL('**/speakers');
  await waitH1(page, '152 wrong with enrollment.');
  check('How It Works: CTA navigates to Every Speaker', (await page.locator('h1').innerText()).includes('152 wrong with enrollment.'));

  // ---------- G. 404 ----------
  await page.goto(`${BASE}/not-a-real-page`, { waitUntil: 'networkidle' });
  await waitH1(page, 'That page isn’t here.');
  check('unknown route shows the designed not-found page', (await page.locator('h1').innerText()).trim() === 'That page isn’t here.' && (await page.getByRole('link', { name: /Try it — the three-step demo/ }).count()) === 1);
  await page.goto(`${BASE}/speakers`, { waitUntil: 'networkidle' });
  await waitH1(page, '152 wrong with enrollment.');
  check('deep link /speakers loads directly', (await page.locator('h1').innerText()).includes('152 wrong with enrollment.'));

  // ---------- H. Keyboard-only primary flow + focus audit ----------
  await gotoApp(page, '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  const firstFocus = await page.evaluate(() => ({ text: document.activeElement.textContent.trim(), href: document.activeElement.getAttribute('href') }));
  check('keyboard: first Tab lands on the skip link', firstFocus.text === 'Skip to main content' && firstFocus.href === '#main');
  await page.keyboard.press('Enter');
  check('keyboard: Enter on the skip link moves focus to main', (await page.evaluate(() => document.activeElement.id)) === 'main');
  const ringFailures = [];
  let info = await tabWalk(page, (i) => i.tag === 'BUTTON' && i.text.includes('Enroll 3 suggested'), { audit: ringFailures });
  check('keyboard: Tab reaches the Enroll button', Boolean(info), info?.text);
  await page.keyboard.press('Enter');
  check('keyboard: Enter on Enroll opens Step 2', (await page.locator('.step-heading').innerText()).includes('Step 2'));
  info = await tabWalk(page, (i) => i.tag === 'BUTTON' && i.text.startsWith('Lights on'), { audit: ringFailures });
  check('keyboard: Tab reaches the Lights on command button', Boolean(info), info?.text);
  await page.keyboard.press('Enter');
  info = await tabWalk(page, (i) => i.tag === 'BUTTON' && i.text.startsWith('Say “Lights on”'), { audit: ringFailures });
  check('keyboard: Tab reaches the Say button', Boolean(info), info?.text);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const b = document.querySelector('.say-row button');
    return Boolean(b && !b.disabled && /^Say /.test(b.textContent || ''));
  }, null, { timeout: 8000 });
  check('keyboard: Enter on Say produces the enrolled result', (await page.locator('.passage-live').innerText()).includes('Matched your Take 01.'));
  info = await tabWalk(page, (i) => i.tag === 'BUTTON' && i.text === 'Review in Step 3', { audit: ringFailures });
  check('keyboard: Tab reaches Review in Step 3', Boolean(info));
  await page.keyboard.press('Enter');
  check('keyboard: Enter opens the reviewed state', (await page.locator('.review-card.is-reviewed').count()) === 1);
  info = await tabWalk(page, (i) => i.tag === 'BUTTON' && /^\d\s*Command/.test(i.text), { shift: true, audit: ringFailures });
  check('keyboard: Shift+Tab returns to the Command step tab', Boolean(info), info?.text);
  await page.keyboard.press('Enter');
  info = await tabWalk(page, (i) => i.tag === 'BUTTON' && i.text.startsWith('Music off'), { audit: ringFailures });
  await page.keyboard.press('Enter');
  info = await tabWalk(page, (i) => i.tag === 'BUTTON' && i.text.startsWith('Say “Music off”'), { audit: ringFailures });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const b = document.querySelector('.say-row button');
    return Boolean(b && !b.disabled && /^Say /.test(b.textContent || ''));
  }, null, { timeout: 8000 });
  info = await tabWalk(page, (i) => i.tag === 'BUTTON' && i.text === 'Review and correct', { audit: ringFailures });
  await page.keyboard.press('Enter');
  info = await tabWalk(page, (i) => i.tag === 'INPUT' && i.type === 'radio' && i.checked === true, { audit: ringFailures });
  check('keyboard: Tab reaches the checked correction radio with a visible focus ring on its label', Boolean(info), info?.text);
  await page.keyboard.press('ArrowLeft');
  check('keyboard: arrow key changes the radio choice', (await page.locator('input[type="radio"][value="music_on"]').isChecked()) === true);
  await page.keyboard.press('ArrowRight');
  info = await tabWalk(page, (i) => i.tag === 'BUTTON' && i.text === 'Save correction', { audit: ringFailures });
  await page.keyboard.press('Enter');
  check('keyboard: Enter saves the correction', (await page.locator('.review-card.is-saved').count()) === 1);
  check('keyboard: every focused control showed a visible focus ring', ringFailures.length === 0, ringFailures.slice(0, 6).join(' | '));

  // ---------- I. Reduced motion ----------
  {
    const reduced = await launch({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
    await gotoApp(reduced.page, '/');
    await reduced.page.evaluate(() => localStorage.clear());
    await reduced.page.reload({ waitUntil: 'networkidle' });
    await reduced.page.getByRole('button', { name: 'Enroll 3 suggested takes' }).click();
    await selectCommand(reduced.page, 'Lights on');
    await reduced.page.getByRole('button', { name: 'Say “Lights on” (simulated)' }).click();
    const animation = await reduced.page.evaluate(() => {
      const dot = document.querySelector('.listening-dots i');
      return dot ? getComputedStyle(dot).animationName : 'no-dots-found';
    });
    check('reduced motion: listening dots animation is disabled', animation === 'none', `animationName=${animation}`);
    await reduced.page.waitForFunction(() => {
      const b = document.querySelector('.say-row button');
      return Boolean(b && !b.disabled && /^Say /.test(b.textContent || ''));
    }, null, { timeout: 8000 });
    check('reduced motion: the flow still completes with a static final result', (await reduced.page.locator('.passage-live').innerText()).includes('Matched your Take 01.'));
    await reduced.browser.close();
  }

  // ---------- J. Touch target audit at 375px ----------
  {
    const small = await launch({ width: 375, height: 812 });
    for (const path of ['/', '/speakers', '/how-it-works', '/limits']) {
      await gotoApp(small.page, path);
      const tiny = await small.page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('button, a, input, [role="tab"]')) {
          const style = getComputedStyle(el);
          if (style.visibility === 'hidden' || style.display === 'none' || el.closest('[hidden]')) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          // WCAG 2.5.8 exempts inline links that sit inside a sentence.
          if (el.tagName === 'A' && style.display === 'inline' && el.closest('p, li')) continue;
          if (rect.height < 32 || rect.width < 24) out.push(`${el.tagName} "${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 28)}" ${Math.round(rect.width)}x${Math.round(rect.height)}`);
        }
        return out;
      });
      check(`touch targets at 375px on ${path}: all controls at least 32px tall / 24px wide`, tiny.length === 0, tiny.slice(0, 5).join(' | '));
    }
    await small.browser.close();
  }

  // ---------- K. Privacy: no third-party or data requests ----------
  const external = requests.filter((url) => !url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:'));
  check('no third-party or external network requests were made', external.length === 0, external.slice(0, 5).join(' | '));
  check('no console or page errors during the whole interactive pass', errors.length === 0, errors.slice(0, 5).join(' | '));

  await browser.close();
}

try {
  await run();
} catch (error) {
  failures += 1;
  lines.push(`FAIL  QA script crashed — ${error?.stack || error}`);
  console.error(error);
}

await mkdir('docs', { recursive: true });
const summary = `My Voice, My Commands — real-browser QA checks\nRun: ${new Date().toISOString()}\nBase URL: ${BASE}\nResult: ${passes} passed, ${failures} failed\n\n${lines.join('\n')}\n`;
await writeFile('docs/QA_CHECKS.txt', summary);
console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures > 0 ? 1 : 0);
