# Devpost submission packet — My Voice, My Commands

Prepared 2026-12-27. **Not submitted.** Aaron reviews and approves this packet before anything is uploaded. Sections marked **BLOCKED / AARON'S STEP** are intentionally not done.

## 1. Fields at a glance

| Field | Value |
| --- | --- |
| Project title | **My Voice, My Commands** |
| Tagline | Voice control that learns your voice. |
| One-line pitch | Personalized voice commands for people with dysarthria — with the proof, the demo, and the limits on the same site. |
| Live demo URL | **BLOCKED — not deployed.** Static build and deploy configs are ready (`vercel.json`, `public/_redirects`); deployment needs Aaron's approval and account. Exact commands are in `README.md`. |
| Repository | No remote URL. Local project: `/Users/aaronqin/.config/freebuff-desktop/local-projects/21994f0a-e02c-4fa7-8c3e-cc25939f99f9` (not a git repository; nothing committed or pushed). |
| Test count | **67 automated tests in 10 files** (Vitest + Testing Library), all passing; plus **126 real-browser checks** in Chrome (`docs/QA_CHECKS.txt`, all passing) and 3 thumbnail checks. Production build passes. |
| Thumbnail | `docs/assets/thumbnail-1536x1024.png` (1536×1024) |

### 50-word pitch (51 words)

> My Voice, My Commands helps people with dysarthria decide whether personalizing voice commands is worth it. In a TORGO prototype test, Whisper plus a speaker's own recordings made 152 wrong takes vs 176 for Whisper small.en alone — 13.6% fewer errors across 461 takes, better or equal for all 6 speakers.

## 2. Long description

### Inspiration / the decision

A person with dysarthria, or their caregiver, has a recurring decision to make: **is it worth enrolling a small set of the speaker's own voice recordings if it means commands are recognized more reliably — and which commands still fail if we do?**

Generic voice recognition was trained and tuned for typical speech. A speaker with dysarthria can say "Lights on" and have the recognizer hear "Lights off," or nothing usable at all. Asking the speaker to sound more typical puts the effort on the wrong side of the microphone. Template-only approaches have the opposite weakness: they expect the same word to look the same every time, and the same person saying the same command can produce a different signal on a different day.

The cost of guessing wrong is practical. If the recognizer runs the wrong command, the user stops trusting it. If enrollment is a long chore for little gain, it wastes the time of the speaker and their caregiver. What the decision needs is not a promise. It needs a measured gain, a visible failure case, and a way to see where it stops working.

### What it does

My Voice, My Commands is a four-view web app. Every view is a real route that can be deep-linked:

1. **Try it — Enroll → Command → Correct** (`/`). A three-step loop that runs in the browser with no microphone and no account. In Step 1, the user enrolls demo takes: individually, or with "Enroll 3 suggested takes" (Take 01 "Lights on", Take 02 "Lights off", Take 03 "Music on"; Take 04 "Music off" is left out on purpose). In Step 2, the user picks a command and presses **Say it (simulated)**. The same simulated take then runs through two recognizers side by side: a generic recognizer and the recognizer "with your enrollment." For "Lights on," the generic side hears "Lights off" and reports it plainly: confident, and wrong. The enrolled side hears "Lights on," matched to Take 01. For "Lights off," the generic side hears "Light soft" and reports that it is unsure. For "Music off," which has no enrolled take, both sides fall back honestly and the panel says the result needs the user's correction. In Step 3, the user can mark what they actually meant, save it, replay the same take, and see it recognized. A session log records every try, the session can be downloaded as a text file, and the whole demo can be reset with a confirmation step. Progress survives a reload through `localStorage`.
2. **Every Speaker** (`/speakers`). The evidence view. Headline: "152 wrong with enrollment. 176 wrong without it." A zero-based four-bar chart compares Whisper + the speaker's own recordings (152), Whisper small.en alone, word-list constrained (176), WavLM templates (278), and template matching alone (330), out of 461 TORGO takes. A toggle switches every value, label, axis, annotation, and table cell between **Wrong takes** and **Share of takes wrong (derived)**. A "13.6% fewer errors" estimate plate shows the confidence interval 5.3–27.8% on a 0–30% scale. A "By speaker" plate shows all six speakers as six checks (better or equal; no speaker did worse) and says plainly that counts for five of the six speakers are not available and are not estimated. A "Hardest speaker" plate shows M04: 98 of 201 takes still wrong (48.8%, derived), 103 right (51.2%, derived). Below, an accessible table repeats every verified number with denominators, and a button downloads the table as CSV. A boundary box says what the test does and does not show.
3. **How It Works** (`/how-it-works`). A four-step mechanism diagram shows where enrollment enters: say a command → Whisper small.en listens → **your recordings guide the pick** (three enrolled takes, a few examples of this speaker's commands) → recognized command or wrong take. A section explains why template matching alone made 330 wrong takes and WavLM templates 278, using labeled tabs (keyboard-operable, ours first) for all four methods. A "What runs where" table separates the offline prototype test from the browser demo and from what is not in this project.
4. **Limits & Responsible Use** (`/limits`). States the boundary in plain sections: a small scripted test; the hardest speaker was still wrong on nearly half the takes; the evidence is aggregate with one speaker shown; no clinical, diagnostic, or safety role; no novelty claim; TORGO and its license; consent comes first if you enroll a voice. A live panel reads what the demo currently stores in this browser and can delete it. A future-validation list says what real use would require. It closes with what the user can do now.
5. An unknown URL shows a designed not-found page with working links.

The home page first screen carries the product name, the promise, the decision, the proven result with its baseline, the confidence interval and denominator, and the first demo action above the fold at 1440×900 and 375×812.

### How we built it / mechanism

**One typed source for the verified facts.** The verified facts live in `src/data/facts.ts`. Derived values (24 fewer wrong takes, shares 33.0 / 38.2 / 60.3 / 71.6%, the 5.2-point gap, M04's 48.8% wrong and 51.2% right) are computed in `src/lib/evidence.ts` and labeled "derived" with their formulas wherever they appear. Charts, tables, CSV, session notes, and the demo's result footer read from these modules; prose sentences quote the same numbers and are pinned by exact-value tests, so copy cannot drift without a failing test.

**The demo engine.** The three-step loop is a pure reducer (`src/lib/demoEngine.ts`) driven by typed actions: toggle a take, enroll the suggested takes, select a command, record an attempt, save a correction, reset. Recording an attempt computes two outcomes from the profile at that moment:

- the **generic** outcome comes from a fixed fixture per command ("Lights off" — confident, and wrong; "Light soft" — unsure, not a command; "Music on" — confident, correct; "Move off" — unsure, not a command). The passage states that confidence in plain words, never as a fabricated numeric probability;
- the **enrolled** outcome comes from a coverage rule: an enrolled take or a saved correction covers its command. A covered command is recognized correctly from the speaker's profile; an uncovered command falls back to the generic result and says so.

Because outcomes are computed at try time, enrolling Take 04 later changes what the next try shows. The fixture deliberately includes a command the generic recognizer already gets right ("Music on") so the demo shows when enrollment is not needed, and an uncovered command ("Music off") so it shows an honest failure and a correction path. Saving a correction settles the try, adds coverage for the corrected command, and offers a replay that is then recognized as the corrected command (the replay prompts for the corrected command, not the one first tried).

**State and privacy.** Progress is saved to `localStorage` under `mvmc.demo.v1`; stored data is validated before use, reset and "Delete saved demo data" clear it, and if storage is blocked the demo still runs without saving. No audio is recorded, no microphone permission is requested, and no request leaves the app origin — fonts are bundled and there are no analytics, ads, or third-party scripts.

**Interface and visual system.** React 19 with React Router 7 (browser routes) and hand-written CSS, bundled by Vite 8. Type is Fraunces (display), Public Sans (body), and IBM Plex Mono (labels and statistics), self-hosted through Fontsource. The design direction is an editorial "listening room": warm paper, ink rules, hairline borders, no gradients or glass effects. Color has fixed roles — green for the personalized approach, slate for the baseline, rust for wrong, ochre for unsure, gold for accents — and color never carries meaning alone: outcomes also have an icon shape and a word.

**The voice passage.** The hero figure and the live result panel use one visual idea: a jagged waveform passes through an enrollment ring and comes out smooth. Waveforms are drawn from a seeded generator (`src/lib/waveform.ts`) so they are identical on every render and screenshot. The ring's arc and its four ticks follow the count of enrolled takes. In the live result it is labeled: the generic result shows the jagged, broken passage; the enrolled result shows the smooth one.

**Accessibility.** Semantic landmarks, one `h1` per route, a skip link, visible 3px focus outlines, full keyboard operation (roving-tabindex method tabs with Arrow/Home/End, native radio arrow keys, buttons and tabs in logical order), `aria-pressed` on command choices, live regions for stage and reset announcements, text alternatives and adjacent tables for charts, and `prefers-reduced-motion` support that removes the listening animation and shortens stage delays while keeping the same final state.

**What is real and what is simulated.** The browser demo is a **rule-based simulated fixture** — labeled "Simulated demo" in the panel header, footer note, hero figure caption, and session export. No speech model runs in the browser. No TORGO audio is shipped. The verified result on Every Speaker and How It Works comes from the offline prototype test recorded in the verified fact card (TORGO, 461 takes, 6 speakers, cross-session matching; Whisper small.en, word-list constrained, as baseline; Whisper plus the speaker's own recordings as the personalized approach; WavLM templates and template matching alone as ablations). This build did not rerun, retrain, or rescore that test. The fact card does not describe the exact way Whisper and the speaker's recordings are combined, so the site does not claim a specific fusion method.

**Build and test tooling.** Vitest 5 with jsdom and Testing Library for unit and component tests with exact assertions; playwright-core driving installed Chrome for the 126 real-browser checks, screenshots, and GIF frames; ffmpeg for palette-optimized GIFs; ffprobe for dimension checks. The thumbnail is rendered from HTML using the same font files and waveform generator, then its visible text is extracted and diffed against the allowed list.

### The proof

All figures below are from the verified fact card. The only derived numbers are restatements of these counts, labeled derived and shown with their arithmetic.

| Result | Value | Notes |
| --- | --- | --- |
| Dataset | TORGO | 6 dysarthric speakers, 461 takes, cross-session matching |
| Baseline: Whisper small.en, word-list constrained, alone | **176 wrong** | Same 461 takes |
| Personalized: Whisper plus the speaker's own recordings | **152 wrong** | Same 461 takes |
| Improvement | **13.6% fewer errors** | Confidence interval **5.3–27.8%** (the fact card gives no confidence level, so none is claimed) |
| Per speaker | **Better or equal for all 6 speakers** | Direction only; no speaker did worse |
| Ablation: WavLM templates | **278 wrong** | Far behind Whisper alone |
| Ablation: template matching alone | **330 wrong** | Worst of the four methods |
| Hardest speaker | **M04: 98 of 201 wrong** with personalization | 48.8% wrong / 103 right (51.2%), derived |

Transparent arithmetic shown in the product: 176 − 152 = 24 fewer wrong takes; 152 ÷ 461 = 33.0%, 176 ÷ 461 = 38.2%, 278 ÷ 461 = 60.3%, 330 ÷ 461 = 71.6%; the baseline-to-ours share gap is 5.2 percentage points; M04 98 ÷ 201 = 48.8% wrong and 103 ÷ 201 = 51.2% right.

**What the test establishes.** Four methods were scored on the same 461 TORGO takes from six speakers with dysarthria, using cross-session matching: the speaker's enrollment recordings do not come from the same session as the test takes. Adding a small set of a speaker's own recordings to a strong recognizer (Whisper small.en) reduced wrong takes from 176 to 152, a 13.6% relative reduction with a confidence interval of 5.3–27.8%. Every speaker was better or equal. Template-only approaches were far worse: 278 wrong with WavLM features and 330 with raw template matching.

**What the test does not establish.** The test covers six speakers and 461 scripted words or commands recorded under quiet-room dataset conditions. It does not cover homes, clinics, background noise, spontaneous speech, open conversation, new speakers, or safety-critical control. The evidence is aggregate: per-speaker counts are available for one speaker, M04. M04 was still wrong on 98 of 201 takes with enrollment. "Better" does not mean "reliable," and none of this is a clinical, diagnostic, or safety result.

**What to look at:** the chart and table on Every Speaker (toggle both views), the confidence-interval plate, the six-speaker plate, the M04 plate, the How It Works tabs and "What runs where" table, and the CSV export (every row carries its role and provenance label).

### Features

Only features that exist and were checked in Chrome are listed.

- **Three-step simulated loop (`/`).** Enroll takes one at a time or all three suggested; remove a take; pick one of four commands; press Say it (simulated) and watch the generic result appear first with its plain-language confidence ("Confident, and wrong", "Confident", or "Unsure"), then the enrolled result. What the user does → what changes: every button changes the passage, command coverage labels, step meta, and log.
- **Honest fallback and correction.** "Music on" shows a command the generic recognizer already gets right (no personal take needed). "Music off" (uncovered) falls back with "Not a command" on both sides, a warning, and two ways forward: "Review and correct" or "Enroll a take for 'Music off'."
- **Correction, replay, review.** Choose what you meant from four radios, save it, replay the same take, and see it recognized ("Reviewed · Correct") with a one-sentence explanation of where the result came from.
- **Session log, persistence, reset, export.** Every try is logged with what was said, what the generic recognizer heard, what the enrolled recognizer heard, and its result. Progress survives reload. Reset asks for confirmation, then clears state and storage. "Download session notes (.txt)" produces a real text file that labels the demo as simulated and repeats the verified result in a separate block.
- **Evidence view (`/speakers`).** Zero-based bar chart with direct labels and role tags; a toggle that changes every value, axis, annotation, chart title, table header, and table cell together; the 13.6% estimate plate with interval 5.3–27.8%; six-of-six cohort plate; M04 plate (98 of 201); an accessible table with denominators; "Download evidence table (CSV)" with numeric shares, a byte-order mark for Excel, and provenance labels; a "What this test does and does not show" box.
- **Mechanism view (`/how-it-works`).** Four-step diagram of where enrollment changes recognition; plain-language explanation of why templates alone struggled; four keyboard-operable method tabs with each method's count, derived share, role, and meaning; "What runs where" table.
- **Boundary and data controls (`/limits`).** Plain-language limits; explicit "No novelty claim" and "No clinical, diagnostic, or safety role" sections; TORGO credit and license flag; consent and caregiver guidance; a live browser-storage readout with "Check again" and "Delete saved demo data"; a future-validation list; and a closing "What you can do now" block.
- **Accessibility and reliability.** Skip link, keyboard-complete primary flow, visible focus, reduced-motion support, text alternatives with adjacent tables, live announcements, designed loading/empty/error/uncertain/completed states, designed 404, deep links, no accounts, no microphone, no external network requests, no API keys.

### Challenges

- **Keeping one sentence true everywhere.** The same result appears on four pages, two exports, five charts, the thumbnail, the GIF captions, and this packet. Storing the verified facts and derived arithmetic in one data module and one evidence module, then testing exact strings and values, was the only practical way to stop the number from drifting into a more flattering version of itself.
- **Building a demo that is honest by construction.** A demo that always improves after enrollment would misrepresent the evidence. The reducer computes the enrolled outcome from coverage at the moment of the try, so an uncovered command really falls back, a command the generic recognizer already gets right needs no enrollment, and a corrected command only covers what the user said. Reviewing the flow caught a real bug: the replay prompt after saving a correction replayed the originally tried command instead of the corrected one. The fix now replays the corrected command, and a component test pins it.
- **Making the hero visual carry meaning.** The wave figure had to show enrollment rather than decorate the page. A seeded generator draws the jagged pre-enrollment passage, the enrollment ring with ticks for enrolled takes, and the smooth post-enrollment passage; labels and captions do the explaining, so nothing depends on color or animation.
- **Not inventing what the fact card does not contain.** Per-speaker counts exist for only one speaker (M04), and the confidence interval comes without a level. Both are stated as missing instead of being estimated, and the evidence page says so next to the six checks.
- **A table that hid its proof on phones.** At 375px the evidence table pushed the takes and error columns behind horizontal scroll. The Role column is now hidden at narrow widths (roles remain as chips in the chart and panels), and the table fits its container with every number visible.
- **Accessibility across dynamic states.** Announcing listening, reset confirmation, and saved corrections without duplicating visible text, keeping focus order stable when the correction form replaces a button, and making the focus ring visible on visually hidden radios took explicit ARIA wiring and a keyboard-driven browser walk.

### Accomplishments

- **A single proven sentence carried consistently, with baseline and denominators in every artifact.** The site, CSV, session notes, thumbnail, GIF captions, and packet all put 152 / the speaker's own recordings first, name Whisper small.en alone as the baseline, and show 461 takes. The thumbnail's visible words were diffed automatically against the allowed list; the CSV and session notes are asserted character-for-character in tests.
- **A decision demo with success, “already right,” failure, and recovery.** 67 automated tests and 126 real-browser checks pass, covering every control, both downloads, persistence, reset, keyboard order, focus rings, reduced motion, and five viewport widths, with no console errors.
- **The boundary is part of the product, not an appendix.** The hardest speaker (98 of 201) sits in the main evidence grid, the six checks state that five speakers' counts are unknown, the “What runs where” table separates the offline test from the browser demo, and the limits page states what validation would be required before real use.
- **Small, self-contained, and reproducible.** No backend, no database, no API keys, no microphone, no external network requests; 102 kB gzipped JavaScript and 10 kB gzipped CSS with self-hosted fonts; the build is a static folder that can be hosted anywhere. Screenshots, thumbnail, GIFs, and the browser QA log are generated by scripts in the repository from the real app.
- **An evidence page built for checking, not skimming.** Zero-based bars, direct labels, ablations always visible, a view toggle that moves every value and label together, a confidence-interval plate, and a table with denominators that matches the chart.

### What we learned

- **Personalizing a strong recognizer helped; template-only methods did not.** Whisper plus the speaker's own recordings made 152 wrong takes against 176 for Whisper small.en alone. WavLM templates (278) and template matching alone (330) were far behind Whisper alone (176). Better template features improved on raw templates but did not close the gap.
- **A small enrollment set helped every speaker, and that still is not reliability.** Better-or-equal for all six speakers, yet M04 was still wrong on 98 of 201 takes. A user deciding on enrollment needs both halves of that sentence.
- **A correction path is part of the evidence.** Showing where enrollment has not been given, and letting the user correct and replay, makes the demo more trustworthy than a version where every command succeeds after three clicks.
- **Design constraint as a feature.** Refusing to show per-speaker numbers for five speakers, and refusing to name a confidence level the fact card does not give, forced clearer explanations of what the test actually supports.

### What's next (future work — none of this is done or claimed)

- Validate outside scripted, quiet-room TORGO takes: more speakers, spontaneous speech, noisy rooms, open conversation, and months of use, across phones and laptops.
- Report results for every speaker once those numbers are available and approved for release.
- Confirm the current TORGO license terms before publishing or redistributing any TORGO-derived data, and credit the TORGO team.
- If the offline personalization prototype is packaged for real use: on-device processing, informed consent from the speaker, review and delete controls for every take, and a safety review with confirmation steps and fallbacks for any connected device.
- Usability testing with people with dysarthria and caregivers on whether enrollment is worth the effort for their own commands.

### Limitations and responsible use

- **Sample and setting.** 6 speakers, 461 scripted words or commands, quiet-room dataset conditions, cross-session matching. The evidence is aggregate, with M04 shown individually and the other five speakers' counts not available. The confidence interval is reported without a stated level. The exact fusion of Whisper and the speaker's recordings is not described in the fact card and is not claimed here.
- **Not validated for real-world use.** Not tested in homes, clinics, background noise, spontaneous speech, or open conversation. Not tested with new speakers. Not field-tested, not user-tested, not deployed.
- **No clinical, diagnostic, or safety role.** This is an educational prototype, not a medical device. Do not use it for emergency calls, medication, mobility, or any safety-critical control; a real command system that can act on the physical environment needs its own safety review, confirmation step, and fallback.
- **No novelty claim.** Personalization of speech tools is not new; Apple, Google, and others ship personal-speech features. The claim here is measured and narrow: in this prototype test, a small enrollment set reduced errors against Whisper small.en alone.
- **Browser demo is simulated.** The takes, waveform drawings, and recognizer outputs in the browser demo are rule-based fixtures for the interface. They are not TORGO recordings and make no claim about how Whisper behaves on real audio. No speech model, no TORGO audio, and no microphone are in the browser demo.
- **Data and privacy.** The demo stores only demo state (enrolled demo takes, tries, saved corrections) in this browser's `localStorage` under `mvmc.demo.v1`; there is no audio and nothing is sent anywhere. The Limits page can read and delete that data. For any real enrollment, the speaker's informed consent comes first: takes should be viewable, reviewable, and deletable one by one, and a caregiver must not enroll someone else's voice on their behalf.
- **TORGO licensing.** TORGO is an academic research dataset used here for academic, non-profit research use. Credit the TORGO team; do not imply commercial rights. Confirm the current TORGO license text before redistributing data derived from it or using it commercially.

### Sources and licenses

- **TORGO database** (dysarthric speech, University of Toronto / University of Alberta): 6 speakers, 461 takes in this test, cross-session matching. Credit: the TORGO team. License: academic, non-profit research use per the verified fact card — **confirm exact license text before redistribution** (open item for Aaron). No TORGO audio is included in this repository.
- **Whisper small.en** (OpenAI): the baseline recognizer named in the fact card, used with a word list constraint. Not shipped in this project.
- **WavLM**: feature extractor for the WavLM-templates ablation as named in the fact card. Not shipped in this project.
- **Fonts (self-hosted via Fontsource):** Fraunces Variable, Public Sans Variable, IBM Plex Mono — SIL Open Font License 1.1.
- **Open-source libraries:** React 19 and React Router 7 (MIT), Vite 8 (MIT), TypeScript 7 (Apache-2.0), Vitest 5, Testing Library, jsdom (MIT), playwright-core (Apache-2.0), ffmpeg (LGPL/GPL build, used only to encode GIFs). No code was copied from the TORGO project.
- **Assets created for this entry:** all icons, charts, waveforms, the enrollment ring, the thumbnail poster, screenshots, and GIFs were drawn or rendered in code from the app; no stock photography, faces, or medical imagery is used.

### AI-use disclosure

Freebuff, an AI coding agent running inside Visual Studio Code, wrote the application code, tests, QA scripts, copy drafts, screenshot/GIF/thumbnail scripts, and this packet under Aaron's direction, and contributed to the design direction. Aaron is the builder and decision-maker; he directs, reviews, and approves the work before anything is submitted. No research result was produced by AI in this build: every number comes from the verified fact card supplied for the entry. The browser demo's “recognizer” outputs are rule-based fixtures written by hand, not AI model output.

### Closing decision line

For a person with dysarthria or their caregiver, the next step is concrete: try the three-step loop, check 152 vs 176 wrong among 461 TORGO takes and M04's 98 of 201, then decide whether a small enrollment set is worth trying for the commands that fail — with open eyes about where it still fails. **Your voice, your commands.**

## 3. Built With

- **Languages:** TypeScript 7, HTML5, CSS3, JavaScript (Node ESM for scripts), Markdown.
- **Frontend:** React 19, React Router 7 (`BrowserRouter`), Vite 8.
- **Data and charts:** hand-built SVG and CSS charts, deterministic seeded waveform SVG generator, accessible HTML tables.
- **Fonts:** Fraunces Variable, Public Sans Variable, IBM Plex Mono, self-hosted with Fontsource.
- **Storage:** browser `localStorage` (demo state only).
- **Testing and QA:** Vitest 5, jsdom, Testing Library (`@testing-library/react`, `jest-dom`, `user-event`), playwright-core driving installed Chrome, ffmpeg/ffprobe.
- **Assets:** Playwright screenshots of real UI states, HTML/font poster rendered to PNG (thumbnail), palette-optimized GIFs assembled with ffmpeg, inline SVG icons.
- **Deploy target (prepared, not deployed):** Vercel (`vercel.json` SPA rewrite) or Netlify (`public/_redirects`), static build in `dist/`.
- **AI tools used:** Freebuff coding agent (build) and Freebuff auditor (review of the finished work).
- **Referenced but not integrated:** TORGO dataset, Whisper small.en, WavLM. No backend, database, auth, analytics, API, speech model, microphone, or TORGO audio is used by the app.

## 4. Screenshots

All screenshots were captured from the running app in Chrome at 1440×900 (desktop; full-page where noted) and 375×812 (mobile). Paths are relative to `docs/`. Suggested upload order is the numbering below.

### Desktop

**`screenshots/desktop-01-try-it-first-load.png` — 1440×900**
Caption: *The cold first screen at 1440×900: product name, promise, the decision, 152 vs 176 with baseline and confidence interval, all-six result, and the first demo action, all above the fold.*
Alt: Home page first screen with the headline “Voice control that learns your voice,” the comparison 152 wrong takes with enrollment vs 176 wrong takes with Whisper small.en alone, 13.6% fewer errors with confidence interval 5.3–27.8% among 461 TORGO takes, and the start of the “Try the three-step loop” panel with an “Enroll 3 suggested takes” button.

![Home first screen](screenshots/desktop-01-try-it-first-load.png)

**`screenshots/desktop-02-try-it-generic-vs-enrolled.png` — 1440×900**
Caption: *The proof interaction in one frame: after enrolling the three suggested simulated takes, the same simulated take “Lights on” is heard as “Lights off” by the generic recognizer (“Confident, and wrong”) and as “Lights on” with enrollment (matched to Take 01). Left, the illustrative voice passage; the “Simulated demo” tag stays visible.*
Alt: Home page with the hero figure on the left and Step 2 of the demo on the right. The live passage shows “Lights off” with a cross and “Wrong command — confident, and wrong; it would run Lights off instead” under Generic recognizer, and “Lights on” with a check and “Correct — matched your Take 01” under With your enrollment.

![Generic vs enrolled result](screenshots/desktop-02-try-it-generic-vs-enrolled.png)

**`screenshots/desktop-03-try-it-correction.png` — 1440×900**
Caption: *When a command has no enrolled take, the demo says so and offers a correction and an enrollment button instead of hiding the failure (Step 3 correction form for “Music off”).*
Alt: Home page Step 3 with a card titled “You said Music off” marked “Needs your correction,” explaining that the demo heard “Move off,” plus four radio buttons (Lights on, Lights off, Music on, Music off selected) and a “Save correction” button.

![Correction form](screenshots/desktop-03-try-it-correction.png)

**`screenshots/desktop-04-try-it-reviewed.png` — 1440×900**
Caption: *After saving the correction, replaying “Music off” is recognized from the saved correction and marked “Reviewed · Correct”; the session log keeps the earlier fallback row and the corrected row.*
Alt: Home page Step 3 showing “Reviewed · Correct — You said Music off,” the sentence “With your enrollment and your saved correction, the demo heard Music off — correct,” and a session log with three tries and their statuses.

![Reviewed after replay](screenshots/desktop-04-try-it-reviewed.png)

**`screenshots/desktop-05-every-speaker.png` — 1440×2396 (full page)**
Caption: *Every Speaker: “152 wrong with enrollment. 176 wrong without it.” Zero-based bars put the personalized approach first, then the Whisper small.en baseline, then the two ablations (278 and 330 wrong). The confidence interval 5.3–27.8% sits on a 0–30% scale, the six checks show better-or-equal for all six speakers, and M04 is shown honestly at 98 of 201 takes still wrong.*
Alt: Every Speaker page with the four-method chart, the dark “The estimate” plate showing 13.6% and the interval 5.3% to 27.8%, a “By speaker” plate with six green checks, a “Hardest speaker” plate reading “M04: 98 of 201 takes still wrong with enrollment,” the evidence table, and a boundary box.

![Every Speaker page](screenshots/desktop-05-every-speaker.png)

**`screenshots/desktop-06-every-speaker-share.png` — 1440×2417 (full page)**
Caption: *The same evidence with the “Share of takes wrong” toggle on: values (33.0%, 38.2%, 60.3%, 71.6%; M04 48.8%), axis labels, annotation (5.2 percentage points lower), table header, and table cells all change together, and the derived shares keep their formulas.*
Alt: Every Speaker page in the share view, with bars labeled 33.0%, 38.2%, 60.3%, and 71.6% and a table column headed “Share wrong (derived).”

![Every Speaker share view](screenshots/desktop-06-every-speaker-share.png)

**`screenshots/desktop-07-how-it-works.png` — 1440×2290 (full page)**
Caption: *How It Works: the four-step mechanism shows where enrollment enters; a plain-language section explains why template-only methods lost (330 and 278 wrong vs 176 for Whisper alone); tabs compare all four methods; a “What runs where” table keeps the offline evaluation and the simulated browser demo separate.*
Alt: How It Works page with the four-step enrollment diagram, the method tabs with 152, 176, 278, and 330 wrong, and the “What runs where” table.

![How It Works page](screenshots/desktop-07-how-it-works.png)

**`screenshots/desktop-08-limits.png` — 1440×2323 (full page)**
Caption: *Limits & Responsible Use: scripted six-speaker test, M04 still 98 of 201 wrong, no clinical or safety role, no novelty claim, TORGO license flag, consent and caregiver guidance, a live readout of what the demo stores in this browser, and a “What you can do now” close. The readout shows state from the capture session (3 of 4 takes enrolled, 3 tries).*
Alt: Limits page with sections on the small scripted test, the hardest speaker, aggregate evidence, no clinical role, no novelty claim, TORGO license, consent, a storage panel showing “3 of 4 takes enrolled, 3 tries,” and future validation items.

![Limits page](screenshots/desktop-08-limits.png)

**`screenshots/desktop-09-not-found.png` — 1440×900**
Caption: *A designed 404 for unknown routes, with working links back to the demo and the evidence.*
Alt: Not-found page reading “That page isn’t here.” with links to Try it, Every Speaker, How It Works, and Limits & Use.

![Not-found page](screenshots/desktop-09-not-found.png)

### Mobile (375×812)

**`screenshots/mobile-01-try-it-first-screen.png` — 375×812**
Caption: *The mobile first screen: the same promise, proof, and primary action fit above the 812px fold (button bottom at 808px).*
Alt: Mobile home page with the headline, 152 vs 176 proof, and the “Enroll 3 suggested takes” button visible on the first screen.

![Mobile first screen](screenshots/mobile-01-try-it-first-screen.png)

**`screenshots/mobile-02-try-it-proof.png` — 375×812**
Caption: *The proof interaction on mobile, after scrolling to the demo: generic “Lights off — wrong command — confident, and wrong” beside “With your enrollment: Lights on — correct, matched your Take 01.”*
Alt: Mobile demo panel at Step 2 showing the four command buttons, the live passage with the generic wrong result and the enrolled correct result, and a “No correction needed” message.

![Mobile proof state](screenshots/mobile-02-try-it-proof.png)

**`screenshots/mobile-03-try-it-correction.png` — 375×812**
Caption: *Mobile correction path: an uncovered “Music off” falls back, and Step 3 offers the four correction choices with “Save correction.”*
Alt: Mobile demo panel at Step 3 with the “Needs your correction” card, a radio list of four commands with “Music off” selected, and a Save correction button.

![Mobile correction form](screenshots/mobile-03-try-it-correction.png)

**`screenshots/mobile-04-every-speaker.png` — 375×4098 (full page)**
Caption: *Every Speaker on mobile: chart, interval plate, six checks, M04 panel, and an evidence table that fits the screen with every number visible (the Role column is omitted at narrow widths).*
Alt: Full mobile Every Speaker page with the four bars, the interval plate, six checks, the M04 panel, and a table listing 152, 176, 278, 330, and 98 against 461 and 201 takes.

![Mobile Every Speaker page](screenshots/mobile-04-every-speaker.png)

## 5. Thumbnail

**File:** `docs/assets/thumbnail-1536x1024.png` — 1536×1024 (3:2), 123 KB.

A flat editorial poster in the site's design language: paper background, the brand mark and wordmark, the headline, the voice passage (jagged → enrollment ring → smooth), the statistic, six check marks, and the honesty label. No faces, no medical imagery, no extra numbers.

Visible text (transcribed and diffed automatically against the allowed list by `scripts/thumbnail.mjs`; exact match):

1. `My Voice, My Commands`
2. `Voice control that learns your voice`
3. `152 vs 176`
4. `errors — 13.6% fewer`
5. `All 6 speakers improved · TORGO prototype`

![Thumbnail](assets/thumbnail-1536x1024.png)

## 6. GIFs (looping, captioned)

Both GIFs were recorded from the real demo in Chrome, scaled to 960px wide, and carry a caption bar that states each beat. They loop back to the starting state after holding on the result.

| File | Size / length | Caption beats |
| --- | --- | --- |
| `docs/assets/gif-01-enroll-command-correct.gif` | 960×720, 10.1 s, 0.53 MB | “Simulated demo · 3 suggested takes, no microphone, no TORGO audio” → “Step 1 · Enroll the 3 suggested demo takes” → “Step 2 · Pick ‘Lights on’ and press Say it” → “Say ‘Lights on’ · the simulated take runs through both recognizers” → “Generic is confident, and wrong: ‘Lights off’ · with enrollment: ‘Lights on’ — correct” |
| `docs/assets/gif-02-correct-and-relearn.gif` | 960×720, 15.3 s, 0.67 MB | “Simulated demo · ‘Music off’ has no enrolled take” → “Say ‘Music off’ · the simulated take runs through both recognizers” → “Generic is unsure: ‘Move off’ is not a command · no take yet, so enrollment falls back too” → “Step 3 · ‘Music off’ is what you meant → Save correction” → “Saved · Say ‘Music off’ again to replay the same take” → “Replay recognized: matched your saved correction — Reviewed · Correct” |

![Enroll, command, correct GIF](assets/gif-01-enroll-command-correct.gif)

![Correct and relearn GIF](assets/gif-02-correct-and-relearn.gif)

## 7. Video — not recorded (Aaron's step), script ready

**Status:** No video file exists. Recording and upload are Aaron's steps; nothing was uploaded or published. If the event requires a video, record a screen capture of the live site at 1080p following the shot list below (or reuse the two GIFs with the same narration). Target length: 90 seconds.

| Time | Screen state | Cursor action | Narration | On-screen text |
| --- | --- | --- | --- | --- |
| 0:00–0:08 | Home (`/`), Step 2, “Lights on” selected, fresh load with 0 takes enrolled; then show “Lights off — wrong command” from an earlier try | Point at “Lights off — wrong command” | “You want the lights on. Generic voice recognition was not built for your voice — it hears ‘Lights off.’” | Generic hears: “Lights off” |
| 0:08–0:20 | Home, Step 1 (Simulated demo tag visible) | Click “Enroll 3 suggested takes” | “My Voice, My Commands asks one question: is a few of your own recordings worth enrolling? Enroll three simulated takes.” | Simulated demo · no microphone |
| 0:20–0:33 | Home, Step 2; pick “Lights on” | Click “Say “Lights on” (simulated)”; wait for both results | “Same simulated take. Generic still hears ‘Lights off.’ With your enrollment, it hears ‘Lights on’ — correct, matched to Take 01.” | **152 vs 176 wrong takes · 13.6% fewer errors · 461 TORGO takes** (appears by 0:30) |
| 0:33–0:52 | Home, Step 2 with “Music off” (uncovered) → fallback → Step 3 correction → saved → replay | Click “Say “Music off””, “Review and correct”, “Save correction”, “Say “Music off” again” | “It does not pretend. A command with no enrolled take falls back honestly, asks what you meant, and learns from the replay.” | No take yet → correction → Reviewed · Correct |
| 0:52–1:06 | `/speakers` | Toggle “Share of takes wrong” and back; point at the interval plate, six checks, and M04 plate | “The evidence: 461 TORGO takes, six speakers. Whisper small.en alone got 176 wrong. Whisper plus the speaker's own recordings got 152 — 13.6% fewer errors, confidence interval 5.3 to 27.8%. Better or equal for all six speakers. Templates alone were far worse: 330 wrong.” | 152 vs 176 · CI 5.3–27.8% · 330 wrong (templates alone) · 278 wrong (WavLM) |
| 1:06–1:16 | `/limits`, M04 section, then “A small scripted test” | Scroll; no clicks | “One honest boundary. The hardest speaker, M04, was still wrong on 98 of 201 takes. Six speakers, scripted commands, quiet rooms — not homes, noise, or clinical use.” | M04: 98 of 201 still wrong |
| 1:16–1:30 | `/limits` closing block, then home first screen | Click “Try the three-step demo” | “So the decision is concrete: try a small enrollment set, see which commands still fail, and keep your voice. Your voice, your commands.” | Your voice, your commands. · Try it at `/` |

## 8. Live demo URL, deploy status, and local path

**Deploy status: BLOCKED — nothing was deployed or published.** The build is complete and the deploy configuration is ready, but deployment needs Aaron's approval and account credentials, which are not in this workspace. Nothing was uploaded to Vercel, Netlify, GitHub, or Devpost.

- Local project path: `/Users/aaronqin/.config/freebuff-desktop/local-projects/21994f0a-e02c-4fa7-8c3e-cc25939f99f9`
- Local URL while the dev server runs: `http://127.0.0.1:5173/`
- Repository URL: none. The folder is not a git repository; no commits, pushes, or remotes exist.
- Production build: `npm run build` → `dist/` (passes; static files, no environment variables, no server code).
- Deploy options (Aaron runs one of these after approval; both rewrite all routes to `index.html` so deep links work):
  - Vercel: `npm run build`, then `npx vercel` (or `npx vercel --prod`); `vercel.json` already contains the SPA rewrite.
  - Netlify: `npm run build`, then `npx netlify deploy --dir=dist` (add `--prod` when ready); `public/_redirects` is copied into `dist/` and contains the SPA rewrite.
  - Any static host: serve `dist/` and route unknown paths to `index.html`.
- Environment variables: none.

## 9. Test count and verification summary

- **67 automated tests in 10 files**, all passing (`npm test`): fact data and derived arithmetic, demo state machine and copy, session storage parsing and failure handling, CSV and session-note content, waveform determinism, DemoPanel interactions, Every Speaker toggle and CSV, How It Works tabs and semantics, Limits content and storage controls, app routing and landmarks.
- **126 real-browser checks**, all passing (`npm run qa:checks`; output in `docs/QA_CHECKS.txt`): every control, state, download, reset, persistence, 404, deep link, keyboard-only flow with focus-ring audit, radio arrow keys, tab arrow/Home/End keys, reduced-motion run, touch targets at 375px, overflow at 320/375/768/1024/1440, and zero external network requests.
- **Thumbnail checks** (`npm run thumbnail`): visible text equals the allowed list exactly; all content inside safe margins; file is 1536×1024.
- **Production build:** passes; JavaScript 333.76 kB (gzip 102.08 kB), CSS 48.23 kB (gzip 10.11 kB), fonts bundled.
- **QA log:** `docs/QA_LOG.md` documents all eight passes (cold five-second, every element, state, responsive, keyboard/accessibility, number/claim, adversary, packet) with issues found, fixes, and retests.
- **Independent audit:** one auditor pass on the complete entry scored SPEC 9/10, DESIGN 7/10, CORRECTNESS 9/10, QUALITY 7/10. Its worthwhile findings — surfacing the demo's plain-language confidence label, naming the baseline in one Limits sentence, correcting doc wording, and removing dead code — were fixed and re-verified, and the affected screenshots and GIFs were re-captured. The auditor was not run a second time.
- **Not verified:** live deployment URL, real screen-reader run (VoiceOver/NVDA), automated axe/Lighthouse audit, Safari/Firefox, recorded video, real user testing.

## 10. Claim-audit checklist

- [x] Central sentence matches the verified fact card: TORGO, 6 speakers, 461 takes, cross-session matching; Whisper small.en alone (word-list constrained) 176 wrong; Whisper + speaker's own recordings 152 wrong; 13.6% fewer errors; confidence interval 5.3–27.8%; better-or-equal for all 6 speakers.
- [x] No result number outside the fact card or transparent derived arithmetic appears anywhere; derived values are labeled derived and shown with formulas (24 fewer, 33.0 / 38.2 / 60.3 / 71.6 / 48.8 / 51.2%, 5.2-point gap, 103 right of 201).
- [x] Every percentage names Whisper small.en alone as baseline in the same sentence or visual label; every comparison shows its denominator (461, or 201 for M04).
- [x] Confidence interval bounds are not rounded (5.3–27.8%) and the level is not invented; “95%” appears nowhere.
- [x] Ours-first ordering (152 before 176) in bars, tabs, chips, proof line, CSV, session notes, thumbnail, GIF captions, and packet.
- [x] Ablations are always shown with the main comparison: WavLM templates 278 wrong, template matching alone 330 wrong.
- [x] Hardest speaker M04 is shown honestly: 98 of 201 takes still wrong with enrollment, visible without hunting on Every Speaker and repeated on Limits. No other speaker is named or given a value; the site states that counts for the other five speakers are not available.
- [x] The rule-based browser demo is labeled “Simulated demo” at the point of use (panel header, footer note, hero figure caption, GIF captions, session export); no TORGO audio, no microphone, no speech model, no data sent anywhere; the demo is never called AI.
- [x] The demo shows confidence and uncertainty in plain language (“Confident, and wrong”, “Confident”, “Unsure”) for the generic recognizer, with no fabricated numeric probability.
- [x] No clinical, diagnostic, therapeutic, medical-device, safety, or emergency-call claim; “emergency” appears only in the Limits prohibition. No home, clinic, noise, spontaneous-speech, or open-conversation validation claim. No field, user, or customer testing claim.
- [x] No novelty claim over Apple, Google, or other personal-speech products; Limits states this explicitly.
- [x] No disability-as-decoration imagery or helpless-user framing; the user is treated as a decision-maker.
- [x] TORGO credited as an academic, non-profit research dataset; exact license text flagged for Aaron to confirm before redistribution or commercial use.
- [x] Thumbnail is 3:2 at 1536×1024 with only the five allowed text items, verified by automated text diff; no faces, medical imagery, extra numbers, or novelty claim.
- [x] Screenshots show real UI states from the running app; captions state what to notice; alt text provided; file names and dimensions listed above.
- [x] Both GIFs are recorded from the real app, loop, are legible at 960px, include captions that state what changed, and are under 1 MB each.
- [x] 67 automated tests and 126 real-browser checks pass; production build passes; 8-pass QA log written; number/claim audit recorded.
- [x] AI-use disclosure written (code, tests, copy drafts, assets, and packet drafted with Freebuff under Aaron's direction; research numbers come only from the verified fact card).
- [ ] **BLOCKED — live demo URL:** not deployed (needs Aaron's approval and account).
- [ ] **Repository URL:** no git repository or remote (needs Aaron's decision; nothing committed or pushed).
- [ ] **Video:** not recorded; timed script and shot list above (Aaron's step if required).
- [ ] **Devpost submission:** Aaron reviews this packet, uploads the assets, and submits; nothing was submitted by the agent.
- [ ] **Open item for Aaron:** confirm the current TORGO license text and terms before publishing derived data or using it commercially.

## 11. Open items for Aaron before submitting

1. Read `docs/FACT_CARD.md`, `docs/QA_LOG.md`, and this packet end to end; approve the wording of the claim and the limits.
2. Look at the thumbnail (`docs/assets/thumbnail-1536x1024.png`) and the two GIFs; approve them as uploaded.
3. Confirm the TORGO license wording for the description and footer; the current wording is “academic, non-profit research use” per the brief.
4. Decide on deployment (Vercel or Netlify commands above) and on whether to initialize a repository and publish it. Both are blocked on your approval and credentials.
5. If the event requires a video, record it from the deployed or local site using section 7; no video exists yet.
6. Upload the packet fields, `docs/assets/thumbnail-1536x1024.png`, the 13 screenshots, and the two GIFs to Devpost, then submit.

