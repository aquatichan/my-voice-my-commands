# QA log — My Voice, My Commands

Date: 2026-12-27 (America/Chicago). Built and tested locally at `/Users/aaronqin/.config/freebuff-desktop/local-projects/21994f0a-e02c-4fa7-8c3e-cc25939f99f9`.

An independent audit (`freebuff-auditor`) ran once on the complete entry (scores: SPEC 9, DESIGN 7, CORRECTNESS 9, QUALITY 7). Its worthwhile findings were fixed and re-verified — see “Post-audit fixes” in pass 2. The auditor was not run a second time.

## How to reproduce every check

```bash
npm install
npm run dev            # http://127.0.0.1:5173 (leave running in one terminal)
npm run typecheck      # tsc --noEmit
npm test               # vitest run
npm run build          # tsc --noEmit && vite build
npm run qa:checks      # 126 real-browser checks in Chrome; writes docs/QA_CHECKS.txt
npm run capture        # docs/screenshots/*.png from real UI states
npm run thumbnail      # docs/assets/thumbnail-1536x1024.png + text/margin/size checks
npm run gifs           # docs/assets/gif-01…gif, gif-02…gif via Chrome + ffmpeg
```

Final automated results (last run, after all fixes):

| Check | Result |
| --- | --- |
| `tsc --noEmit` | exit 0, no diagnostics |
| `vitest run` | 10 files, **67 tests passed, 0 failed** |
| Real-browser checks (`scripts/qa-checks.mjs`) | **126 passed, 0 failed** (full log in `docs/QA_CHECKS.txt`) |
| Production build | `dist/` built; JS 333.76 kB (gzip 102.08 kB), CSS 48.23 kB (gzip 10.11 kB), fonts bundled as woff2 |
| Thumbnail checks | visible text matches allowed list exactly; 1536×1024; nothing outside safe margins |
| Environment | Chrome 156 (installed, driven headless by playwright-core), ffmpeg 9.0.2, Node 26, macOS |

Manual visual QA was done by reading the captured screenshots (desktop 1440×900 viewport + full-page, tablet 768 full-page, mobile 375 viewport + full-page). Screenshots reviewed are listed in pass 4 and pass 8.

---

## Pass 1 — Cold five-second pass

**Status: PASS** (after one fix).

Fresh load of `/` with cleared localStorage, 1440×900 (`docs/screenshots/desktop-01-try-it-first-load.png`) and 375×812 (`docs/screenshots/mobile-01-try-it-first-screen.png`).

What a first-time judge can say within five seconds, from the first screen only:

- **Who it is for:** kicker "FOR PEOPLE WITH DYSARTHRIA AND THEIR CAREGIVERS" and the header wordmark "My Voice, My Commands".
- **The decision:** the lead says generic recognition was tuned for typical speech, then "The decision: is a small set of your own recordings worth enrolling? Try the three-step demo, then check the evidence."
- **The proven result:** scoreline "152 wrong takes — Whisper + the speaker's own recordings" vs "176 wrong takes — Whisper small.en alone", followed by "**13.6% fewer errors** than Whisper small.en alone (confidence interval 5.3–27.8%), among 461 TORGO takes from 6 speakers with dysarthria", plus "Better or equal for all 6 speakers".
- **What to click next:** "Enroll 3 suggested takes" (primary button) in the panel titled "Try the three-step loop", tagged "Simulated demo".

Issue found in the earlier build: on 375×812 the primary button's bottom edge sat at y=827, below the 812px fold.

Fix: tightened mobile-only hero spacing in `src/styles/app.css` (hero top/bottom padding, h1 to 1.94rem, lead to 0.94rem, scoreline padding, step-body padding).

Retest: measured in Chrome at 375×812 — button top 760, bottom **808** (fold 812); checked by `scripts/qa-checks.mjs` ("mobile cold load (375×812): first demo action is above the fold") and by reading `mobile-01-try-it-first-screen.png`.

---

## Pass 2 — Every-element pass

**Status: PASS** — 126/126 browser checks; details in `docs/QA_CHECKS.txt`.

Every control was exercised in real Chrome against the running app, with state verified after each action:

- **Home, Step 1:** individual "Enroll Take 01" → becomes "Remove Take 01" and step meta "1 of 4 enrolled" → remove returns to "Enroll Take 01" and "0 of 4"; "Enroll 3 suggested takes" enrolls 01–03, marks the tab "3 of 4 enrolled", opens Step 2, and shows "No take enrolled yet" on Music off.
- **Home, Step 2:** clicking "Say it (simulated)" with no command shows an alert ("Pick a command first, then press Say it.") that clears when a command is selected. Selecting a command sets `aria-pressed` and resets the passage to "Not tried yet". During listening the button reads "Listening…" and is disabled.
  - Lights on → generic "Lights off" / Wrong command / "Confident, and wrong. It would run “Lights off” instead."; enrolled "Lights on" / Matched your Take 01; settled, "No correction needed."; ring exposes `img` name "3 of 4 demo takes enrolled".
  - Lights off → generic "Light soft" / Not a command / "Unsure. Not one of your commands. No action is taken."; enrolled "Lights off" / Matched your Take 02.
  - Music on → generic already correct and confident ("Confident. Already understood without enrollment.", no enrollment needed); enrolled "Music on" / Matched your Take 03.
  - Every generic result states its confidence in plain words; no numeric probability is shown.
  - Music off → both sides honest fallback ("Move off", unsure), warning "This result needs your correction.", buttons "Review and correct" and "Enroll a take for “Music off”".
- **Home, Step 3:** empty state "Nothing to review yet." + "Go to Step 2: Command" works. "Review and correct" opens the correction form with the tried command preselected; Save correction → saved card with "Say “Music off” again" (replays the corrected command); replay → "Reviewed · Correct" and a new log row; "Replay “Music off”" from the reviewed card adds another try (log grows 5 → 6). "Try another command" returns to Step 2. "Enroll a take for “Music off”" enrolls Take 04, highlights it, and Music off becomes "Covered by Take 04" and is recognized on the next try.
- **Downloads:** "Download session notes (.txt)" produced `my-voice-my-commands-demo-session.txt` with 6 tries, the simulated-demo boundary, and the separated verified-result block. "Download evidence table (CSV)" produced `my-voice-my-commands-torgo-evidence.csv` with 6 lines, exact counts, denominators, numeric derived shares, and provenance labels. Both checked by reading the downloaded files in Playwright.
- **Reset:** "Reset demo" opens the "Confirm reset" group; Cancel keeps state; "Yes, reset demo" clears takes, log, and `localStorage['mvmc.demo.v1']`.
- **Persistence:** reload restores "3 of 4 enrolled", the 6-row log, "Covered by your correction" for Music off, and the last result passage.
- **Navigation:** all header/footer links, in-page CTAs, deep links (`/speakers`), and an unknown route (designed 404 with working links) were followed.
- **Every Speaker:** view toggle updates chart values, axis, annotation, table header, table cells, and accessible labels together; toggling back restores counts; CSV download verified.
- **How It Works:** all four tabs by click; keyboard ArrowRight, End, Home, ArrowLeft wrap; each panel shows the matching "N wrong of 461 TORGO takes"; CTAs navigate.
- **Limits:** "Check again" reads storage ("Saved in this browser: 1 of 4 takes enrolled, 0 tries…"); "Delete saved demo data" clears it, announces "Saved demo data deleted from this browser.", disables the button, and home shows "0 of 4 enrolled".

Product issues found and fixed during this pass (each retested):

| # | Issue found | Fix | Retest |
| --- | --- | --- | --- |
| 1 | Saved-correction replay used the originally tried command instead of the command the user chose in Step 3 | `DemoPanel.tsx` now replays `savedCorrection.correctedTo` | Browser check "saving a correction shows the replay prompt for the corrected command" + unit/component tests |
| 2 | Primary button inside the warning box was dark text on a dark fill (unreadable) | Removed the `.result-next .btn` override in `app.css` | Re-read screenshots `desktop-03`, `mobile-03`; contrast visible |
| 3 | Session-log table clipped its Result column (colgroup did not match the 5-column fixed layout) | Corrected the colgroup to five columns | Log shows all five columns in screenshots and QA checks |
| 4 | Demo panel used `<header>`/`<footer>`, creating extra `banner`/`contentinfo` landmarks | Changed them to `<div>` | Component + App landmark tests pass |
| 5 | CSV share column was text with a "%" sign (not numeric) | Exporters now write one-decimal numeric values (`33.0`) | `exporters.test.ts` exact CSV string + real download check |
| 6 | On 375px the evidence table hid "Of takes" and "Wrong takes / Share" behind horizontal scroll | At ≤560px the Role column is hidden (roles stay as chips in the chart and panels) and table padding/type is compacted; table now fits its container at 337px | Measured `scrollW 337 = clientW 337` at 375px; re-captured `mobile-04-every-speaker.png`; SpeakersPage tests pass |
| 7 | Mobile first-screen CTA fell below the fold (see pass 1) | Mobile hero spacing tightened | Measured bottom 808 ≤ 812 |

Post-audit fixes (from the single independent audit, each re-verified):

| # | Finding | Fix | Retest |
| --- | --- | --- | --- |
| 8 | The demo computed a plain-language confidence label for each generic result (“Confident, and wrong”, “Confident”, “Unsure”) but never displayed it, although the brief asks the demo to show confidence/uncertainty in plain language | `genericDetail` in `src/lib/demoCopy.ts` now leads with the confidence label; the static hero figure caption uses the same wording | Unit + component tests updated to the exact new sentences; 126 browser checks pass (including new confidence assertions); `desktop-01`, `desktop-02`, `mobile-02`, and both GIFs re-captured and read |
| 9 | Limits said “Do not generalize the 13.6% gain to those settings” without naming the baseline in the same sentence | “Do not generalize the 13.6% gain over Whisper small.en alone to those settings.” | LimitsPage tests pass; number/claim grep re-run |
| 10 | QA log misquoted the two download-blocked messages; README said “Node 20+” (Vite 8 needs 20.19+ or 22.12+); packet said “held-out”, “replay of the same take”, “One source for every number”, and “the Start of” | Corrected quotes, engine range, and wording (see pass 3, pass 8, README, packet) | Docs re-read; claim sweep re-run |
| 11 | Dead code: unused exports `takeIdFor` (only used in one test), `formatCount`, `describeCommand`, `IconArrowRight`, `DEMO_LABEL`, `DEMO_SPEAKER`; duplicate `triesLabel` helper in `DemoPanel.tsx` and `LimitsPage.tsx`; unused `.evidence-side` CSS rule | Removed dead code; `triesLabel` now exported once from `src/lib/demoCopy.ts` | `tsc --noEmit` clean, 67/67 tests, 126/126 browser checks |

Not changed (auditor nitpicks, judged not worth the late risk): Escape does not dismiss the inline reset confirmation (Cancel and the confirm buttons work); junk `localStorage` content is rejected on read but only cleared on the next demo action or Delete; result literals in prose are pinned by tests rather than generated from `facts.ts`; `DemoPanel.tsx` remains one large component.

Test-harness corrections (assertions were made stricter/more precise, not weaker): jsdom concatenates inline text without spaces, so accessible-name queries use regex boundaries; hidden tabpanels are asserted with `not.toBeVisible()` on the retained element; mixed-`<strong>` paragraphs are asserted via `textContent`; the `reviewEntry` expectation was corrected to the actual latest settled entry (id 2); a demoCopy test was rebuilt from `INITIAL_DEMO_STATE` so the generic-already-correct case is tested; the saved-correction case is built from a real attempt state.

---

## Pass 3 — State pass

**Status: PASS.** Every required state is designed, labeled, and recoverable.

| State | Where | What the user sees | Recoverable by |
| --- | --- | --- | --- |
| Empty (no takes) | Step 1, Step 2 | "0 of 4 enrolled"; step 2 intro and "Your results will appear here." | Enroll takes |
| Empty (nothing to review) | Step 3 | "Nothing to review yet." + explanation + "Go to Step 2: Command" | Button or tabs |
| Error (validation) | Step 2 | `role="alert"`: "Pick a command first, then press Say it." | Pick a command |
| Error (download blocked) | Export buttons | Inline alert (demo): "Your browser blocked the download. You can still read the session log below." Evidence page: "Your browser blocked the download. The full evidence table is shown above." (unit/component test only — Chrome allowed downloads) | Retry |
| Loading / listening | Step 2, Step 3 | Disabled "Listening…" button, static 3-dot indicator, live-region text "Listening to the simulated take…", then generic result first, then enrolled result | Automatic (~1.2 s; 0.34 s under reduced motion) |
| Uncertain / abstain | Step 2 | "Not a command" with ? icon + text ("Unsure. Not one of your commands. No action is taken." — for "Light soft" and "Move off"); no action is taken | Review and correct, or enroll a take |
| Uncovered fallback | Step 2 | Both sides say there is no take yet; warning box "This result needs your correction." | Review and correct / Enroll a take / choose another command |
| Needs correction | Step 3 | Form with four radios, Save correction; step meta "1 to correct" | Save correction |
| Saved, awaiting replay | Step 3 | "Correction saved" card with "Say “Music off” again" and "Try another command" | Replay or try another |
| Completed / reviewed | Step 3, log | "Reviewed · Correct" (or Reviewed · still wrong in other paths) + one-sentence summary; log row status | Replay, try another, reset |
| Storage unavailable | Demo footer | "This browser did not let the demo save progress. The demo still works, but a page reload will start over." (unit/component test with mocked throwing storage) | Demo still works |
| Storage panel empty / populated / deleted | Limits | "Nothing is saved for the demo yet." → "Saved in this browser: N of 4 takes enrolled, M tries…" → deleted confirmation | Check again / use the demo / delete |
| Reset confirmation | Demo footer | "Reset this demo? …" with "Yes, reset demo" and "Cancel" | Either button |
| 404 | Unknown route | "That page isn't here." + three labeled links | Any link |

Corrupt or foreign `localStorage` content is rejected by `parseDemoState` (covered in `sessionStore.test.ts`).

---

## Pass 4 — Responsive pass

**Status: PASS.** Checked at 1440, 1024, 768, 375, and 320px wide.

- Automated: all four routes at all five widths — `document.title` correct, exactly one `h1`, `scrollWidth <= innerWidth`, zero console/page errors (20 checks). Touch-target audit at 375px on all four routes: every button, tab, input, radio label, and non-inline link is at least 32px tall and 24px wide (inline sentence links are exempt under WCAG 2.5.8; the two found were inline prose links). Nav fits one 44px row at 375px.
- Home: desktop 1440×900 first screen and proof state reviewed (`desktop-01`, `desktop-02`); the entire demo panel sits above the fold at 1440×900 in steps 1–2 and the correction form fits in the viewport in step 3 (`desktop-03`, `desktop-04`). Mobile first screen reviewed (`mobile-01`); proof passage, fallback, and correction form reviewed (`mobile-02`, `mobile-03`); full mobile page reviewed earlier in QA (`qa-tmp`, not shipped).
- Evidence: 1440 full page in both count and share views (`desktop-05`, `desktop-06`), 768 full page, 375 full page (`mobile-04`). Chart bars, CI scale, six cohort checks, M04 bar, table, and boundary box do not collide at any width. The evidence table fits 375px with all numeric columns visible after fix #6.
- How It Works: 1440 full page (`desktop-07`), 768 full page, 375 full page reviewed. Mechanism steps go 4 → 2 → 1 columns without overlap; tabs fit one row at 375px.
- Limits: 1440 full page (`desktop-08`), 768, 375 full page reviewed. Storage panel, consent checklist, future list, and dark closing block stack cleanly.
- 404: 1440 viewport reviewed (`desktop-09`).

Known minor limitation: the Step 3 session-log table and the How It Works "What runs where" table scroll horizontally inside their labeled, focusable regions on 375px. The evidence table (the primary proof table) does not. The status of the current try is always visible above the session log in the review card.

---

## Pass 5 — Keyboard/accessibility pass

**Status: PASS for the tested items; not tested with a manual screen reader.**

Verified in real Chrome (scripted keyboard only, `scripts/qa-checks.mjs`):

- First Tab lands on "Skip to main content"; Enter moves focus to `<main id="main" tabindex="-1">`.
- Keyboard-only primary flow: Tab to "Enroll 3 suggested takes" → Enter opens Step 2 → Tab to "Lights on" → Enter → Tab to "Say “Lights on” (simulated)" → Enter → enrolled result appears → Tab to "Review in Step 3" → Enter opens the reviewed state → Shift+Tab returns to the step tabs → Enter on "Command" → Music off → Say → "Review and correct" → Tab reaches the checked radio → ArrowLeft/ArrowRight change the choice → Tab to "Save correction" → Enter saves.
- Visible focus: every focused control in that walk had a computed outline of at least 2px (`outline-style` not `none`). The visually hidden radio's focus ring is drawn on its `label:focus-within`.
- How It Works tabs: ArrowRight, ArrowLeft (wraps), Home, End move selection and focus; panels are linked with `aria-controls` / `aria-labelledby`; only the active panel is exposed.
- Reduced motion (`prefers-reduced-motion: reduce` context): listening dots have `animation-name: none`, transitions are 0.01ms, and the flow completes with the static final result. The site has no autoplaying audio, no audio at all, and no microphone request.
- Semantics: header/nav/main/footer landmarks, one `h1` per route, labelled sections, `aria-pressed` on command buttons, live regions for stage and reset announcements, outcome badges pair icon shape (✓ / ✕ / ?) with words, charts have text labels plus adjacent data tables, decorative SVGs are `aria-hidden`, the ring is `role="img"` with a count label, and the CSV/session exports exist as text alternatives.
- No third-party network requests occur (all requests stay on the app origin except `data:`/`blob:`), so no fonts, analytics, or data leave the page.

Not performed (honest gaps): manual VoiceOver/NVDA testing, automated axe/Lighthouse audit, Safari/Firefox rendering and keyboard checks, zoom/reflow at 200% and 400% (the 320px pass is a proxy), and contrast measurement by tool. Colors were chosen for contrast and reviewed visually, but no computed contrast ratios were measured.

---

## Pass 6 — Number/claim pass

**Status: PASS.** Every result number traces to `src/data/facts.ts` (the locked fact card values) or to `DERIVED` arithmetic in `src/lib/evidence.ts`, and is displayed with baseline and denominator.

What was checked:

1. `grep` for all percent signs and all result tokens in `src/` (excluding tests): 152, 176, 461, 330, 278, 98, 201, 103, 24, 13.6%, 5.3–27.8%, 33.0%, 38.2%, 60.3%, 71.6%, 48.8%, 51.2%, 5.2 points. Each occurrence was read in context. Percentages name Whisper small.en alone as baseline in the same sentence or visual label; derived shares are labelled derived and show their formula (for example "33.0% of the 461 takes were wrong (derived: 152 ÷ 461)"; "98 wrong (48.8% of 201)").
2. "95%" appears nowhere. The interval is always "confidence interval 5.3–27.8%"; the evidence plate explains "The fact card gives the interval without a confidence level, so none is shown."
3. Ablations 330 and 278 are shown with the main comparison on Every Speaker (chart and table) and How It Works (tabs and prose), never hidden.
4. M04 (98 of 201; 98 wrong / 103 right; 48.8% / 51.2%) is visible in the Evidence grid without scrolling past the table and repeated on Limits. No other speaker is named or given a number. The cohort plate says explicitly that counts for the other 5 speakers are not in the workspace and are not shown or estimated.
5. Ours-first ordering: bars, tabs, the method chips, the proof line, the CSV, the session notes, and the thumbnail all put 152 / "Whisper + own recordings" before 176 / "Whisper small.en alone".
6. Forbidden-word grep over `src/` for AI, 95%, revolutionary, game-changing, seamless, robust, leverage, delve, novel, cutting-edge, state-of-the-art, smart-home, emergency, chatbot, inspir…, miracle, empower, suffer, victim, wheelchair, patient(s): the only match is the Limits prohibition "Do not use it for emergency calls, medication you depend on, mobility, or any safety-critical control." The rule-based demo is never called AI.
7. Demo boundary: "Simulated demo" is visible in the panel header, footer note, hero figure caption, session notes export, and gallery; no TORGO audio ships; no microphone is requested.
8. Thumbnail: `scripts/thumbnail.mjs` extracts `innerText` from the rendered poster and compares it to the allowed list. Result: exact match — "My Voice, My Commands Voice control that learns your voice 152 vs 176 errors — 13.6% fewer All 6 speakers improved · TORGO prototype". No other text or numbers appear; the ring has ticks only (no count); no faces or medical imagery.
9. `src/data/facts.test.ts` pins the fact values and derived arithmetic; `exporters.test.ts` pins exact CSV and session-note content; `SpeakersPage.test.tsx` pins chart/table values in both views; `DemoPanel.test.tsx` pins that the "Simulated demo" label and boundary copy stay visible.
10. Plain-language confidence: every simulated generic outcome states confidence in words ("Confident, and wrong", "Confident", "Unsure") and never shows a numeric probability; pinned in `demoEngine.test.ts` and `DemoPanel.test.tsx` and asserted in the browser checks.
11. README, `docs/DEVPOST_PACKET.md`, and this log were grepped after writing for the same token and forbidden-word lists, and every numeric token was listed and reviewed; see pass 8.

---

## Pass 7 — Adversary pass

**Status: PASS** (objections answered in product/copy or disclosed as limits).

| Skeptical judge question | Where the entry answers it |
| --- | --- |
| "Is this just a dashboard or a landing page?" | Four distinct routes with different jobs: an interactive three-step loop with state, a persistent log, correction/replay, and real exports (`/`); an evidence page with a toggling zero-based chart, CI plate, M04 plate, accessible table, and CSV (`/speakers`); a mechanism + ablation page (`/how-it-works`); a boundary, consent, and browser-storage page (`/limits`). Deep links work; a designed 404 exists. |
| "Why trust 152 vs 176?" | One typed source (`src/data/facts.ts`); baseline named everywhere; denominators 461 (and 201 for M04); best-first ablations; unrounded CI bounds; CI level not invented; derived arithmetic labelled and test-pinned. |
| "What baseline is hidden?" | None. The losing method (templates alone, 330) and the intermediate (WavLM, 278) are always beside 152 and 176, including in the thumbnail's 152 vs 176 claim context and in the CSV. |
| "Is the demo real?" | It is a rule-based simulated fixture, labelled "Simulated demo" at the point of use. No speech model, no microphone, no TORGO audio, no TORGO-derived outputs. How It Works has a "What runs where" table that separates offline evaluation from the browser demo. |
| "The demo might overstate personalization." | The fixture includes a command the generic recognizer already gets right (Music on, no personal take needed) and an uncovered command that falls back honestly (Music off) with correction and replay — so the demo shows when enrollment is not needed and when it has not been given. |
| "Does it claim to help patients, or replace clinical judgment?" | No. Limits: "No clinical, diagnostic, or safety role", not for emergency calls/medication/mobility, 6 speakers, scripted commands, quiet rooms, cross-session matching, aggregate-only evidence, M04 still 98/201 wrong. |
| "Is this novel over Apple/Google?" | Limits has an explicit "No novelty claim" section; the claim is the measured 13.6% gain in this prototype test. |
| "What happens on a real phone, slow Wi-Fi, or without JavaScript?" | Static build, self-hosted fonts, 102 kB gzipped JS, no API keys, no external requests, works from any deep link. Without JavaScript the app does not render; this is a React SPA and that limit is accepted for this prototype (not tested without JS). |
| "Which artifact proves the claim?" | Packet maps each claim to screenshots/GIFs: generic-vs-enrolled and correction in `desktop-02`/`desktop-03`, the proof and ablations in `desktop-05`/`desktop-06`, mechanism in `desktop-07`, boundary in `desktop-08`, motion in the two GIFs. |
| "Is the design AI slop?" | One editorial system (warm paper, Fraunces/Public Sans/IBM Plex Mono, hairline rules, no gradients/glass/pills), semantic color roles (green ours, slate baseline, rust bad, ochre unsure, gold accent), and a hero visual that encodes enrollment (jagged → ring → smooth) rather than decorating. |

Objections that changed the product: the covered/uncovered demo design, the saved-correction replay bug, numeric CSV shares, the mobile evidence table fix, and explicit statements that per-speaker values for five speakers and the CI level are unknown.

Remaining honest gaps (not fixable in this workspace): no live deployment yet; no recorded video; TORGO license text not confirmed; exact fusion detail of the personalized method unknown and not invented; no real-user testing; no manual screen-reader or cross-browser run; no row-level TORGO data or audio present.

---

## Pass 8 — Packet pass

**Status: PASS** (all items present and checked; deployment and video are marked as Aaron's blocked/optional steps).

- Files exist with the names referenced in `docs/DEVPOST_PACKET.md` and `README.md`; dimensions checked with `ffprobe`:
  - `docs/screenshots/desktop-01-try-it-first-load.png` 1440×900
  - `docs/screenshots/desktop-02-try-it-generic-vs-enrolled.png` 1440×900
  - `docs/screenshots/desktop-03-try-it-correction.png` 1440×900
  - `docs/screenshots/desktop-04-try-it-reviewed.png` 1440×900
  - `docs/screenshots/desktop-05-every-speaker.png` 1440×2396
  - `docs/screenshots/desktop-06-every-speaker-share.png` 1440×2417
  - `docs/screenshots/desktop-07-how-it-works.png` 1440×2290
  - `docs/screenshots/desktop-08-limits.png` 1440×2323
  - `docs/screenshots/desktop-09-not-found.png` 1440×900
  - `docs/screenshots/mobile-01-try-it-first-screen.png` 375×812
  - `docs/screenshots/mobile-02-try-it-proof.png` 375×812
  - `docs/screenshots/mobile-03-try-it-correction.png` 375×812
  - `docs/screenshots/mobile-04-every-speaker.png` 375×4098
  - `docs/assets/thumbnail-1536x1024.png` 1536×1024 (123 KB)
  - `docs/assets/gif-01-enroll-command-correct.gif` 960×720, 10.1 s, 0.53 MB
  - `docs/assets/gif-02-correct-and-relearn.gif` 960×720, 15.3 s, 0.67 MB
- Every screenshot and the thumbnail was opened and read visually; contact sheets of four key frames from each GIF were opened and read (captions, legibility, before/after state, and the final frame of each flow were checked). After the post-audit confidence-text change, screenshots and GIFs were re-captured and the regenerated result frames (including both new GIF captions) were opened and read again. The 320px-wide thumbnail preview was opened and read.
- Thumbnail text was transcribed and diffed automatically against the allowed list (exact match, pass 6 item 8).
- Spelling and numbers in captions were checked against the screenshots (for example caption "152 wrong with enrollment. 176 wrong without it." matches `desktop-05`).
- Packet sections present: title, tagline, ~50-word pitch, long description with all required sections, Built With, data/sources/licenses, AI-use disclosure, screenshot list with captions and alt text, thumbnail filename, GIF plan and timed video script/shot list, blocked-deploy note, local path, test count, claim-audit checklist.
- Word/claim sweep of `README.md` and `docs/DEVPOST_PACKET.md` (same regex as pass 6): numbers restricted to the fact card, derived arithmetic, or counts of created features/tests/files; no forbidden framings; deployment and video explicitly marked not done.
- Not verifiable here: live URL (not deployed — approval/credentials are Aaron's step), video file (not recorded; script provided), Devpost upload itself (Aaron's step). The GitHub repository URL (https://github.com/aquatichan/my-voice-my-commands) was added after these QA passes, when Aaron asked for the repo to be pushed.
