/**
 * Verified fact card — the single source of truth for every result number.
 * Locked 2026-12-27. See docs/FACT_CARD.md.
 * Do not edit a value here without editing the fact card and re-running the tests.
 */
export const FACTS = {
  dataset: 'TORGO',
  speakers: 6,
  takes: 461,
  matching: 'cross-session matching',
  baseline: {
    name: 'Whisper small.en alone',
    fullName: 'Whisper small.en alone (word-list constrained)',
    detail: 'word-list constrained',
    wrong: 176,
    of: 461,
  },
  ours: {
    name: "Whisper + speaker's own recordings",
    chartName: 'Whisper + own recordings',
    wrong: 152,
    of: 461,
  },
  relativeReductionPct: 13.6,
  confidenceIntervalPct: { low: 5.3, high: 27.8 },
  speakersBetterOrEqual: 6,
  templateMatchingAlone: { name: 'Template matching alone', wrong: 330, of: 461 },
  wavlmTemplates: { name: 'WavLM templates', wrong: 278, of: 461 },
  hardestSpeaker: { id: 'M04', wrong: 98, of: 201 },
} as const;
