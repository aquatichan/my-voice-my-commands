# Locked fact card and claim boundaries

Locked: 2026-12-27. Source: the verified fact card in the build brief. Experiments were already run before this build. Nothing in this workspace reruns, retrains, or rescores them.

This file is the contract for every number, chart, sentence, screenshot, thumbnail, GIF, README, and Devpost field in this entry. The code reads the same values from `src/data/facts.ts`.

## 1. Verified facts (the only result numbers allowed)

| Fact | Value |
| --- | --- |
| Dataset | TORGO |
| Speakers in the test | 6 dysarthric speakers |
| Takes in the test | 461 takes |
| Matching | cross-session matching |
| Baseline | Whisper small.en, word-list constrained: **176 wrong** |
| Personalized approach | Whisper plus the speaker's own recordings: **152 wrong** |
| Improvement | **13.6% fewer errors**, confidence interval **5.3–27.8%** (relative to Whisper small.en alone) |
| Per-speaker result | **better or equal for all 6 speakers** |
| Template matching alone (ablation) | **330 wrong** |
| WavLM templates (ablation) | **278 wrong** |
| Hardest speaker | **M04: 98 wrong of 201 takes** with personalization |
| Interpretation | Personalizing a strong recognizer helped in this prototype test. Template-only approaches performed much worse. |

## 2. Derived arithmetic (transparent restatements only)

Every derived value below is computed in `src/lib/evidence.ts` and shown with its formula in the UI where it appears.

| Derived value | Formula | Value |
| --- | --- | --- |
| Fewer wrong takes than baseline | 176 − 152 | 24 |
| Relative reduction (check) | 24 ÷ 176 × 100 = 13.636…% | 13.6% |
| Share of 461 takes wrong, ours | 152 ÷ 461 × 100 | 33.0% |
| Share of 461 takes wrong, baseline | 176 ÷ 461 × 100 | 38.2% |
| Share of 461 takes wrong, WavLM templates | 278 ÷ 461 × 100 | 60.3% |
| Share of 461 takes wrong, template matching alone | 330 ÷ 461 × 100 | 71.6% |
| Difference in share wrong, baseline minus ours | 38.1779% − 32.9718% | 5.2 percentage points |
| M04 share wrong | 98 ÷ 201 × 100 | 48.8% |
| M04 right takes | 201 − 98 | 103 (51.2%) |
| Unnamed speakers | 6 − 1 | 5 |

Rules for using derived values:

- Call shares "derived". Never present them as separately measured results.
- Never call the confidence interval "95%". The brief does not state the level, so the UI says "confidence interval 5.3–27.8%".
- Do not round the interval bounds. Keep 5.3% and 27.8% exactly.

## 3. Display rules

- Percentages name their baseline in the same sentence or visual label.
- Comparisons show denominators (461 for the aggregate, 201 for M04).
- Versus statistics put ours first when lower is better: "152 vs 176 wrong", "Whisper + own recordings 152 vs Whisper small.en alone 176".
- Every chart is zero-based, has a plain-language title with the takeaway, axis units, direct labels, and an adjacent data table.
- Ablations are always shown with the main comparison (330 and 278 are never hidden).
- M04 (98/201) is visible on the evidence page without hunting and appears in the limits page.

## 4. Simulated demo boundary (home page)

The home-page three-step loop is a **rule-based simulated fixture** defined in `src/data/demo.ts`. It is labeled "Simulated demo" at the point of use, in the session export, and in the footer note of the demo panel.

- No TORGO audio is shipped. No microphone is requested. No speech model runs in the browser.
- Demo command phrases ("Lights on", "Lights off", "Music on", "Music off"), four simulated takes, and the generic recognizer's outputs are UI fixtures. They are not TORGO evidence and not claims about real Whisper errors.
- The fixture includes one command ("Music on") that the simulated generic recognizer already gets right. This is deliberate: personalization is not needed where generic recognition already works.
- Demo logic: an enrolled take or a saved correction covers its command. A covered command is recognized correctly from the speaker's profile. An uncovered command falls back to the generic result and says so.
- The verified TORGO result (152 vs 176) is separate from the demo and is presented on the Every Speaker page. Demo exports repeat the verified result in a clearly separated, labeled block.

## 5. Allowed claims

- In this prototype test, Whisper plus a speaker's own recordings made 13.6% fewer errors than Whisper small.en (word-list constrained) alone: 152 vs 176 wrong among 461 TORGO takes, with better or equal results for all 6 speakers.
- Template matching alone (330 wrong) and WavLM templates (278 wrong) performed much worse than Whisper alone (176 wrong).
- M04 was the hardest speaker and still had 98 wrong of 201 takes with personalization.
- The browser demo is simulated. The site is an educational prototype.
- TORGO is an academic research dataset; credit the TORGO team and do not imply commercial rights.

## 6. Forbidden claims and framings

- No clinical, diagnostic, therapeutic, medical-device, safety, or emergency-call claim.
- No claim of validation with patients in homes or clinics, in noise, with spontaneous speech, or with open-vocabulary conversation.
- No claim of field testing, user testing, deployment, partnerships, or customer use.
- No novelty claim over Apple, Google, or other personal-speech products.
- No invented speaker names, biographies, transcripts, or per-speaker values for the five speakers whose values are not in the fact card. M04 is the only speaker ID used.
- No TORGO audio or derived recordings in the repo; no commercial rights implied.
- No disability-as-decoration, inspiration-porn, or helpless-user framing. The user is a decision-maker.
- Do not call the rule-based demo "AI". Do not call a static chart "live".
- No generic chatbot, smart-home control claims, emergency-call claims, or medical advice.

## 7. Open items for Aaron (not invented here)

- Exact TORGO license text: the brief says academic/non-profit license; confirm the current license name and terms before redistributing any TORGO-derived data or publishing. The site and packet say "academic, non-profit research use" and flag this for confirmation.
- Per-speaker error counts for the five speakers other than M04: not in the fact card, so no numbers are shown for them.
- Exact fusion detail of the personalized approach: not in the fact card, so the site describes only what the fact card states (Whisper plus the speaker's own recordings) and says so.
- Public hosting URL: not created in this build; deployment is Aaron's step. Repository URL: https://github.com/aquatichan/my-voice-my-commands (public, pushed 2026-12-27).
