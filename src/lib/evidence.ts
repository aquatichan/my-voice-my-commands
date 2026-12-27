import { FACTS } from '../data/facts';

/**
 * The verified result, with denominators, baseline names, and the comparison
 * direction already fixed: ours first, fewer wrong takes is better.
 */
export const PROOF = {
  comparisonShort: '152 vs 176 wrong',
  comparisonLong:
    "152 wrong with Whisper + the speaker's own recordings vs 176 wrong with Whisper small.en alone",
  scope: 'among 461 TORGO takes from 6 dysarthric speakers',
  relativeReduction:
    '13.6% fewer errors than Whisper small.en alone (confidence interval 5.3–27.8%)',
  allSpeakers: 'Better or equal for all 6 speakers',
  hardest: 'M04: 98 of 201 takes still wrong with enrollment',
} as const;

export type MethodId = 'ours' | 'whisper' | 'wavlm' | 'template';
export type MethodRole = 'ours' | 'baseline' | 'ablation';

export type MethodRow = {
  id: MethodId;
  name: string;
  chartName: string;
  wrong: number;
  of: number;
  role: MethodRole;
  roleLabel: string;
};

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function toSharePct(wrong: number, of: number): number {
  return (wrong / of) * 100;
}

export function formatSharePct(pct: number): string {
  return `${pct.toFixed(1)}%`;
}


/** Transparent arithmetic restatements of verified counts. Always labeled derived in the UI. */
export const DERIVED = {
  fewerWrong: FACTS.baseline.wrong - FACTS.ours.wrong,
  relativeReductionPct: round1(
    ((FACTS.baseline.wrong - FACTS.ours.wrong) / FACTS.baseline.wrong) * 100,
  ),
  m04Right: FACTS.hardestSpeaker.of - FACTS.hardestSpeaker.wrong,
  m04SharePct: round1(toSharePct(FACTS.hardestSpeaker.wrong, FACTS.hardestSpeaker.of)),
  m04RightSharePct: round1(toSharePct(201 - 98, FACTS.hardestSpeaker.of)),
  shareGapPoints: round1(
    toSharePct(FACTS.baseline.wrong, FACTS.baseline.of) -
      toSharePct(FACTS.ours.wrong, FACTS.ours.of),
  ),
} as const;

/** Ordered best-to-worst (fewest wrong takes first): ours is always first. */
export const METHOD_ROWS: readonly MethodRow[] = [
  {
    id: 'ours',
    name: FACTS.ours.name,
    chartName: FACTS.ours.chartName,
    wrong: FACTS.ours.wrong,
    of: FACTS.ours.of,
    role: 'ours',
    roleLabel: 'Our approach',
  },
  {
    id: 'whisper',
    name: FACTS.baseline.fullName,
    chartName: FACTS.baseline.name,
    wrong: FACTS.baseline.wrong,
    of: FACTS.baseline.of,
    role: 'baseline',
    roleLabel: 'Baseline',
  },
  {
    id: 'wavlm',
    name: FACTS.wavlmTemplates.name,
    chartName: FACTS.wavlmTemplates.name,
    wrong: FACTS.wavlmTemplates.wrong,
    of: FACTS.wavlmTemplates.of,
    role: 'ablation',
    roleLabel: 'Template method',
  },
  {
    id: 'template',
    name: FACTS.templateMatchingAlone.name,
    chartName: FACTS.templateMatchingAlone.name,
    wrong: FACTS.templateMatchingAlone.wrong,
    of: FACTS.templateMatchingAlone.of,
    role: 'ablation',
    roleLabel: 'Template method',
  },
];

export const HARDEST_SPEAKER = {
  id: FACTS.hardestSpeaker.id,
  wrong: FACTS.hardestSpeaker.wrong,
  of: FACTS.hardestSpeaker.of,
  sharePct: DERIVED.m04SharePct,
  right: DERIVED.m04Right,
  rightSharePct: DERIVED.m04RightSharePct,
} as const;

/** The number of speakers whose per-speaker values are not in the fact card. */
export const UNNAMED_SPEAKERS_COUNT = FACTS.speakers - 1;

/** Ratio for a bar on the shared 0..max scale. */
export function barRatio(wrong: number, of: number): number {
  return wrong / of;
}
