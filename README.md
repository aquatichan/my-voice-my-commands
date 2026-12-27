# My Voice, My Commands

**Voice control that learns your voice.**

An educational prototype and judge-ready evidence packet about personalized voice commands for people with dysarthria. It helps one user — a person with dysarthria or their caregiver — answer one decision: **is a small set of the speaker's own recordings worth enrolling, and where does it still fail?**

In this TORGO prototype test, Whisper plus a speaker's own recordings made **152 wrong takes vs 176** for Whisper small.en alone (word-list constrained), **13.6% fewer errors** (confidence interval **5.3–27.8%**) among **461 TORGO takes** from **6 speakers**, with better-or-equal results for all 6. The hardest speaker, M04, was still wrong on **98 of 201** takes. The browser demo is **simulated** (rule-based fixtures) — no speech model, no TORGO audio, no microphone.

> **Status:** code, tests, screenshots, GIFs, thumbnail, QA log, and Devpost packet are complete and verified locally. Repository: <https://github.com/aquatichan/my-voice-my-commands>. **Not deployed, not submitted.** Deployment and submission need Aaron's approval and accounts; see [Deploy](#deploy-blocked-on-approval).

## Quick start

Requires Node 20.19+ or 22.12+ (Vite 8's engine range; built and tested on Node 26) and npm.

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm test           # 67 automated tests, 10 files (Vitest + Testing Library)
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ at http://127.0.0.1:4173
```

No environment variables, API keys, backend, or accounts are needed. The app makes no third-party network requests: fonts are bundled and there is no analytics, telemetry, or remote data.

## Routes and what each view is for

| Route | View | Job |
| --- | --- | --- |
| `/` | **Try it — Enroll → Command → Correct** | Interactive three-step simulated loop: enroll demo takes, try a command, see the generic result vs the enrolled result, correct a miss, replay, review, export session notes, reset. |
| `/speakers` | **Every Speaker** | The proof: 152 vs 176 wrong among 461 TORGO takes, zero-based chart with toggle (wrong takes ↔ derived share), confidence-interval plate (5.3–27.8%), six-of-six checks, M04 98/201 plate, accessible table, CSV export, scope box. |
| `/how-it-works` | **How It Works** | Mechanism diagram (where enrollment enters), why templates alone lost (330; WavLM 278), four method tabs, and what runs where (offline test vs browser demo vs not in this project). |
| `/limits` | **Limits & Responsible Use** | Plain-language limits, no clinical/safety role, no novelty claim, TORGO license flag, consent, live browser-storage readout with delete, future validation list, closing decision. |
| any other path | **Not found** | Designed 404 with working links. |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on `127.0.0.1:5173`. |
| `npm run build` | Typechecks and builds the static site into `dist/`. |
| `npm run preview` | Serves the production build on `127.0.0.1:4173`. |
| `npm test` | Vitest run (jsdom + Testing Library), 67 tests. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run qa:checks` | Real-browser QA in installed Chrome via playwright-core: 126 checks (controls, states, downloads, reset, persistence, 404, keyboard flow + focus rings, tab keys, reduced motion, touch targets, overflow at 320/375/768/1024/1440, no external requests). Writes `docs/QA_CHECKS.txt`. Needs the dev server running (or `BASE_URL=http://127.0.0.1:4173` with `npm run preview`). |
| `npm run capture` | Captures the 13 final screenshots into `docs/screenshots/` from real UI states. Needs the dev server. |
| `npm run thumbnail` | Renders `docs/assets/thumbnail-1536x1024.png` and verifies its visible text against the allowed list, safe margins, and dimensions. |
| `npm run gifs` | Records and encodes `docs/assets/gif-01-enroll-command-correct.gif` and `docs/assets/gif-02-correct-and-relearn.gif` (Chrome + ffmpeg). Needs the dev server. |

The capture, GIF, and QA scripts need Chrome installed (channel `chrome`) and `ffmpeg`/`ffprobe` on the PATH.

## Deliverables map

| Artifact | Path |
| --- | --- |
| Locked fact card and claim boundaries | `docs/FACT_CARD.md` |
| Devpost submission packet (all fields, long description, asset list, video script, claim-audit checklist) | `docs/DEVPOST_PACKET.md` |
| QA log — eight passes (cold five-second, every element, state, responsive, keyboard/accessibility, number/claim, adversary, packet) | `docs/QA_LOG.md` |
| Real-browser check output (126 checks) | `docs/QA_CHECKS.txt` |
| Thumbnail (1536×1024) | `docs/assets/thumbnail-1536x1024.png` |
| Looping captioned GIFs | `docs/assets/gif-01-enroll-command-correct.gif`, `docs/assets/gif-02-correct-and-relearn.gif` |
| Desktop screenshots (9) and mobile screenshots (4) | `docs/screenshots/` |

## What is real and what is simulated

- **Verified result (offline prototype test, from the locked fact card):** TORGO, 6 dysarthric speakers, 461 takes, cross-session matching. Whisper small.en (word-list constrained) alone: 176 wrong. Whisper plus the speaker's own recordings: 152 wrong. 13.6% fewer errors, confidence interval 5.3–27.8%. Better or equal for all 6 speakers. WavLM templates: 278 wrong. Template matching alone: 330 wrong. Hardest speaker M04: 98 of 201 wrong with personalization. This build did not rerun, retrain, or rescore that test.
- **Derived arithmetic (always labelled “derived” with its formula in the UI):** 24 fewer wrong takes (176 − 152); shares 33.0% (152 ÷ 461), 38.2% (176 ÷ 461), 60.3% (278 ÷ 461), 71.6% (330 ÷ 461); 5.2-point gap; M04 48.8% wrong (98 ÷ 201) and 51.2% right (103 ÷ 201).
- **Simulated browser demo:** the home-page loop is a rule-based fixture (`src/data/demo.ts`, `src/lib/demoEngine.ts`). The four demo takes, the waveforms, and the generic recognizer outputs (“Lights off”, “Light soft”, “Music on”, “Move off”) are UI fixtures, labelled **Simulated demo** at the point of use and in the session export. No speech model runs, no microphone is requested, no TORGO audio ships, nothing is sent anywhere. An enrolled take or saved correction covers its command; an uncovered command falls back to the generic fixture and says so. The generic result states its confidence in plain words (“Confident, and wrong”, “Confident”, “Unsure”) — never a fabricated numeric probability. “Music on” is a command the generic recognizer already gets right, so the demo also shows when enrollment is not needed.
- **Data and privacy:** demo progress is stored only in this browser's `localStorage` under `mvmc.demo.v1` (takes, tries, saved corrections — no audio). `/limits` can read and delete it; resetting the demo clears it.

## How the code is organized

```text
src/
  data/facts.ts         verified facts (typed source for charts, tables, exports)
  data/demo.ts          simulated demo fixtures, commands, takes, disclosure copy
  lib/evidence.ts       PROOF strings, DERIVED arithmetic, METHOD_ROWS, M04 helpers
  lib/demoEngine.ts     pure reducer for enroll → command → correct → replay → reset
  lib/demoCopy.ts       plain-language outcome, confidence, and summary copy
  lib/sessionStore.ts   validated localStorage persistence (key: mvmc.demo.v1)
  lib/exporters.ts      session notes (.txt) and evidence table (.csv) builders
  lib/download.ts       browser download helper with error handling
  lib/waveform.ts       seeded, deterministic waveform generator
  hooks/useDemo.ts      reducer + persistence + staged simulated listening timers
  components/           Layout, DemoPanel (+ passage, ring, waveform, icons)
  pages/                HomePage, SpeakersPage, HowItWorksPage, LimitsPage, NotFoundPage
  styles/app.css        hand-written design system and responsive rules
  test/setup.ts         Testing Library setup and jsdom stubs
scripts/
  lib/browser.mjs       shared Playwright helper (installed Chrome)
  qa-checks.mjs         126 real-browser checks → docs/QA_CHECKS.txt
  capture.mjs           final screenshots → docs/screenshots/
  thumbnail.mjs         editorial poster → docs/assets/thumbnail-1536x1024.png + text diff
  gifs.mjs              Chrome frame capture + ffmpeg → docs/assets/*.gif
docs/                   fact card, packet, QA log, screenshots, assets, QA check output
public/                 favicon and _redirects (Netlify SPA rewrite)
vercel.json             Vercel SPA rewrite
```

Stack: Vite 8, React 19, React Router 7 (`BrowserRouter`), TypeScript 7, hand-written CSS, self-hosted fonts (Fraunces Variable, Public Sans Variable, IBM Plex Mono via Fontsource). Tests: Vitest 5, jsdom, Testing Library. Assets and QA: playwright-core with installed Chrome, ffmpeg.

## Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per route, ordered headings, skip link to `main`.
- Full keyboard operation: command buttons, step tabs, method tabs (roving tabindex; Arrow keys, Home, End), native radio group with arrow keys, download and reset controls; visible 3px focus outlines on every focused control.
- Meaning never carried by color alone: outcome badges pair an icon shape with a word; chart bars carry direct text labels and an adjacent data table; the enrollment ring exposes an image label with the count.
- Live regions announce listening, reset confirmation, and saved corrections; the visually hidden announcer does not duplicate visible text.
- `prefers-reduced-motion: reduce`: listening dots stop animating, transitions collapse to 0.01ms, simulated stage delays shorten, and the flow reaches the same final state.
- No autoplaying audio, no audio at all, no microphone permission anywhere.

## Deploy (blocked on approval)

**The site is not deployed.** The public repository is <https://github.com/aquatichan/my-voice-my-commands>. The production build and both deploy configs are ready; running a deploy needs Aaron's approval and credentials.

```bash
npm run build                  # outputs static dist/

# Option A — Vercel (vercel.json rewrites all routes to index.html)
npx vercel                     # preview deployment
npx vercel --prod              # production deployment

# Option B — Netlify (public/_redirects is copied into dist/ and rewrites all routes)
npx netlify deploy --dir=dist
npx netlify deploy --dir=dist --prod

# Option C — any static host
# Serve dist/ and route unknown paths to index.html (SPA rewrite).
```

- Environment variables: **none**.
- After deploying, run `BASE_URL=https://<your-domain> npm run qa:checks` to re-run the 126 browser checks against the live URL, click through the four routes and a deep link (for example `/speakers`), and confirm the 404 page.
- Repository: <https://github.com/aquatichan/my-voice-my-commands> (public, branch `main`).

## Limitations and responsible use

- **Small, scripted, quiet-room test:** 6 speakers, 461 scripted words/commands, TORGO quiet-room dataset conditions, cross-session matching. Not tested in homes, clinics, noise, spontaneous speech, or open conversation, and not tested with new speakers. Not field-tested or user-tested.
- **Aggregate evidence:** per-speaker counts are available only for M04 (98 of 201 wrong with enrollment). Counts for the other five speakers are not in the fact card and are neither shown nor estimated. The confidence interval is reported without a stated level. The exact combination of Whisper and the speaker's recordings is not described in the fact card and is not claimed here.
- **Not a medical device; no clinical, diagnostic, or safety role.** Do not use it for emergency calls, medication, mobility, or safety-critical control. Do not generalize the 13.6% gain to unmeasured settings.
- **No novelty claim** over Apple, Google, or other personal-speech products. The claim is the measured gain in this prototype test.
- **TORGO licensing:** TORGO is an academic research dataset used for academic, non-profit research use. Credit the TORGO team; do not imply commercial rights. **Confirm the current TORGO license text with Aaron before redistributing TORGO-derived data or using it commercially.** No TORGO audio is included.
- **Consent:** a real enrollment needs the speaker's informed consent, reviewable and deletable takes, and plain-language storage terms. Caregivers must not enroll someone else's voice on their behalf.
- **Demo boundary:** the browser demo is simulated and makes no claim about how Whisper behaves on real audio.
- **Not verified:** live deployment, manual screen-reader testing (VoiceOver/NVDA), automated axe/Lighthouse audit, Safari/Firefox, recorded video, real user testing.

## Credits and licenses

- **TORGO database** (dysarthric speech; University of Toronto / University of Alberta): 6 speakers, 461 takes in this test, cross-session matching. Credit: the TORGO team. License: academic, non-profit research use (confirm exact terms before redistribution).
- **Whisper small.en** (OpenAI) and **WavLM**: named in the verified fact card as baseline and as the WavLM-templates ablation. Not shipped or bundled.
- **Fonts:** Fraunces Variable, Public Sans Variable, IBM Plex Mono — SIL Open Font License 1.1, self-hosted via Fontsource.
- **Libraries:** React, React Router, Vite, Vitest, Testing Library, jsdom (MIT); TypeScript (Apache-2.0); playwright-core (Apache-2.0); ffmpeg (LGPL/GPL build, used only to encode GIFs).
- **Created for this entry:** all icons, charts, waveforms, ring, thumbnail, screenshots, and GIFs, drawn or rendered from code. No stock images, faces, or medical imagery.
- **AI-use disclosure:** code, tests, copy drafts, QA scripts, assets, and the packet were drafted with Freebuff (an AI coding agent) under Aaron's direction; research numbers come only from the verified fact card. See `docs/DEVPOST_PACKET.md` for the full disclosure.
