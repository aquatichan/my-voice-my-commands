import { describe, expect, it } from 'vitest';
import { FACTS } from './facts';
import {
  DERIVED,
  HARDEST_SPEAKER,
  METHOD_ROWS,
  PROOF,
  UNNAMED_SPEAKERS_COUNT,
  formatSharePct,
  toSharePct,
} from '../lib/evidence';

describe('verified fact card', () => {
  it('locks the exact verified numbers from the brief', () => {
    expect(FACTS.dataset).toBe('TORGO');
    expect(FACTS.speakers).toBe(6);
    expect(FACTS.takes).toBe(461);
    expect(FACTS.matching).toBe('cross-session matching');
    expect(FACTS.baseline.wrong).toBe(176);
    expect(FACTS.baseline.of).toBe(461);
    expect(FACTS.ours.wrong).toBe(152);
    expect(FACTS.ours.of).toBe(461);
    expect(FACTS.relativeReductionPct).toBe(13.6);
    expect(FACTS.confidenceIntervalPct).toEqual({ low: 5.3, high: 27.8 });
    expect(FACTS.speakersBetterOrEqual).toBe(6);
    expect(FACTS.templateMatchingAlone.wrong).toBe(330);
    expect(FACTS.wavlmTemplates.wrong).toBe(278);
    expect(FACTS.hardestSpeaker).toEqual({ id: 'M04', wrong: 98, of: 201 });
  });

  it('derives only transparent arithmetic restatements', () => {
    expect(DERIVED.fewerWrong).toBe(24);
    expect(FACTS.baseline.wrong - FACTS.ours.wrong).toBe(24);
    expect(DERIVED.relativeReductionPct).toBe(13.6);
    expect(((24 / 176) * 100).toFixed(1)).toBe(FACTS.relativeReductionPct.toFixed(1));
    expect(DERIVED.m04Right).toBe(103);
    expect(103 + 98).toBe(201);
    expect(DERIVED.m04SharePct).toBe(48.8);
    expect(DERIVED.m04RightSharePct).toBe(51.2);
    expect(DERIVED.shareGapPoints).toBe(5.2);
    expect(UNNAMED_SPEAKERS_COUNT).toBe(5);

    expect(formatSharePct(toSharePct(152, 461))).toBe('33.0%');
    expect(formatSharePct(toSharePct(176, 461))).toBe('38.2%');
    expect(formatSharePct(toSharePct(278, 461))).toBe('60.3%');
    expect(formatSharePct(toSharePct(330, 461))).toBe('71.6%');
  });

  it('orders methods best-first with ours first and the baseline second', () => {
    expect(METHOD_ROWS.map((row) => row.id)).toEqual(['ours', 'whisper', 'wavlm', 'template']);
    expect(METHOD_ROWS.map((row) => row.wrong)).toEqual([152, 176, 278, 330]);
    expect(METHOD_ROWS[0].role).toBe('ours');
    expect(METHOD_ROWS[1].role).toBe('baseline');
    expect(METHOD_ROWS.slice(2).every((row) => row.role === 'ablation')).toBe(true);
    expect(METHOD_ROWS.every((row) => row.of === 461)).toBe(true);
    expect(METHOD_ROWS[1].name).toBe('Whisper small.en alone (word-list constrained)');
  });

  it('keeps proof copy aligned with the fact card and never invents a confidence level', () => {
    expect(PROOF.comparisonShort).toBe('152 vs 176 wrong');
    expect(PROOF.relativeReduction).toBe(
      '13.6% fewer errors than Whisper small.en alone (confidence interval 5.3–27.8%)',
    );
    expect(PROOF.relativeReduction).not.toMatch(/95\s*%/);
    expect(PROOF.allSpeakers).toBe('Better or equal for all 6 speakers');
    expect(PROOF.hardest).toBe('M04: 98 of 201 takes still wrong with enrollment');
    expect(HARDEST_SPEAKER).toMatchObject({
      id: 'M04',
      wrong: 98,
      of: 201,
      sharePct: 48.8,
      right: 103,
      rightSharePct: 51.2,
    });
  });
});
