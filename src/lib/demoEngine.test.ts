import { describe, expect, it } from 'vitest';
import { COMMANDS, GENERIC_FIXTURES, SUGGESTED_TAKE_IDS, TAKES, takeForCommand } from '../data/demo';
import {
  INITIAL_DEMO_STATE,
  classifyTranscript,
  commandIdForTranscript,
  coverageFor,
  demoReducer,
  enrolledCount,
  entryStatus,
  genericOutcome,
  isSettled,
  pendingReviewCount,
  personalizedOutcome,
  plainKind,
  reviewEntry,
  suggestedEnrolledCount,
  type DemoState,
} from './demoEngine';
import {
  genericDetail,
  matchedPhrase,
  outcomeHeadline,
  personalDetail,
  problemSentence,
  reviewSummary,
  settleNote,
} from './demoCopy';

function enrollSuggested(state: DemoState = INITIAL_DEMO_STATE): DemoState {
  return demoReducer(state, { type: 'enrollSuggested' });
}

describe('demo fixture', () => {
  it('has four commands, four takes, and three suggested takes', () => {
    expect(COMMANDS.map((c) => c.id)).toEqual(['lights_on', 'lights_off', 'music_on', 'music_off']);
    expect(TAKES).toHaveLength(4);
    expect(SUGGESTED_TAKE_IDS).toEqual(['take-01', 'take-02', 'take-03']);
    expect(TAKES.map((t) => t.commandId)).toEqual(COMMANDS.map((c) => c.id));
    expect(TAKES.every((t) => t.id === `take-0${t.number}`)).toBe(true);
  });

  it('keeps one generic command already correct, so personalization is not needed everywhere', () => {
    expect(GENERIC_FIXTURES.music_on.transcript).toBe('Music on');
    expect(classifyTranscript('music_on', GENERIC_FIXTURES.music_on.transcript)).toBe('correct');
    expect(classifyTranscript('lights_on', GENERIC_FIXTURES.lights_on.transcript)).toBe('wrong-command');
    expect(classifyTranscript('lights_off', GENERIC_FIXTURES.lights_off.transcript)).toBe('not-a-command');
    expect(classifyTranscript('music_off', GENERIC_FIXTURES.music_off.transcript)).toBe('not-a-command');
  });

  it('resolves transcripts to commands without inventing commands', () => {
    expect(commandIdForTranscript('lights on')).toBe('lights_on');
    expect(commandIdForTranscript('  LIGHTS OFF ')).toBe('lights_off');
    expect(commandIdForTranscript('Lights off')).toBe('lights_off');
    expect(commandIdForTranscript('Light soft')).toBeNull();
    expect(commandIdForTranscript('Move off')).toBeNull();
  });

  it('builds plain-language generic outcomes with exact kinds and labels', () => {
    expect(genericOutcome('lights_on')).toEqual({
      transcript: 'Lights off',
      kind: 'wrong-command',
      source: 'generic',
      confidenceLabel: 'Confident, and wrong',
      matchedTakeId: null,
    });
    expect(genericOutcome('lights_off')).toMatchObject({
      transcript: 'Light soft',
      kind: 'not-a-command',
      confidenceLabel: 'Unsure',
    });
    expect(genericOutcome('music_on')).toMatchObject({
      transcript: 'Music on',
      kind: 'correct',
      confidenceLabel: 'Confident',
    });
    expect(genericOutcome('music_off')).toMatchObject({
      transcript: 'Move off',
      kind: 'not-a-command',
      confidenceLabel: 'Unsure',
    });
    expect(plainKind('wrong-command')).toBe('wrong command');
    expect(plainKind('not-a-command')).toBe('not a command');
    expect(plainKind('correct')).toBe('correct');
  });
});

describe('enrollment coverage and simulated personalization', () => {
  it('enrolling the suggested takes covers exactly three commands', () => {
    const state = enrollSuggested();
    expect(enrolledCount(state)).toBe(3);
    expect(suggestedEnrolledCount(state)).toBe(3);
    expect(coverageFor(state, 'lights_on')).toEqual({
      covered: true,
      via: 'enrollment',
      takeIds: ['take-01'],
    });
    expect(coverageFor(state, 'lights_off')).toEqual({
      covered: true,
      via: 'enrollment',
      takeIds: ['take-02'],
    });
    expect(coverageFor(state, 'music_on')).toEqual({
      covered: true,
      via: 'enrollment',
      takeIds: ['take-03'],
    });
    expect(coverageFor(state, 'music_off')).toEqual({ covered: false, via: null, takeIds: [] });
  });

  it('recognizes covered commands from the speaker take', () => {
    const state = enrollSuggested();
    expect(personalizedOutcome(state, 'lights_on')).toEqual({
      transcript: 'Lights on',
      kind: 'correct',
      source: 'enrollment',
      confidenceLabel: 'Matched your Take 01',
      matchedTakeId: 'take-01',
    });
    expect(personalizedOutcome(state, 'music_on')).toMatchObject({
      transcript: 'Music on',
      kind: 'correct',
      source: 'enrollment',
      confidenceLabel: 'Matched your Take 03',
    });
  });

  it('falls back to the generic result for uncovered commands and says so', () => {
    const state = enrollSuggested();
    expect(personalizedOutcome(state, 'music_off')).toEqual({
      transcript: 'Move off',
      kind: 'not-a-command',
      source: 'fallback',
      confidenceLabel: 'No personal take yet — same as generic',
      matchedTakeId: null,
    });

    const onlyTake4 = demoReducer(INITIAL_DEMO_STATE, { type: 'enrollTake', takeId: 'take-04' });
    expect(personalizedOutcome(onlyTake4, 'lights_on')).toMatchObject({
      transcript: 'Lights off',
      kind: 'wrong-command',
      source: 'fallback',
    });
    expect(personalizedOutcome(onlyTake4, 'music_off')).toEqual({
      transcript: 'Music off',
      kind: 'correct',
      source: 'enrollment',
      confidenceLabel: 'Matched your Take 04',
      matchedTakeId: 'take-04',
    });
  });

  it('accepts an already-correct generic result without requiring a personal take', () => {
    const outcome = personalizedOutcome(INITIAL_DEMO_STATE, 'music_on');
    expect(outcome).toEqual({
      transcript: 'Music on',
      kind: 'correct',
      source: 'fallback',
      confidenceLabel: 'Correct without a personal take',
      matchedTakeId: null,
    });
  });

  it('uses a saved correction as coverage when no take is enrolled', () => {
    const state = demoReducer(INITIAL_DEMO_STATE, { type: 'recordAttempt', commandId: 'music_off' });
    const corrected = demoReducer(state, { type: 'saveCorrection', entryId: 1, meant: 'music_off' });
    expect(coverageFor(corrected, 'music_off')).toEqual({
      covered: true,
      via: 'correction',
      takeIds: [],
    });
    expect(personalizedOutcome(corrected, 'music_off')).toEqual({
      transcript: 'Music off',
      kind: 'correct',
      source: 'correction',
      confidenceLabel: 'Matched your saved correction',
      matchedTakeId: null,
    });
  });

  it('keeps take ids sorted in take order and ignores unknown takes', () => {
    let state = demoReducer(INITIAL_DEMO_STATE, { type: 'toggleTake', takeId: 'take-04' });
    state = demoReducer(state, { type: 'toggleTake', takeId: 'take-02' });
    expect(state.enrolledTakeIds).toEqual(['take-02', 'take-04']);
    const withUnknown = demoReducer(state, { type: 'enrollTake', takeId: 'take-99' });
    expect(withUnknown).toBe(state);
    const idempotent = demoReducer(state, { type: 'enrollTake', takeId: 'take-02' });
    expect(idempotent).toBe(state);
    const removed = demoReducer(state, { type: 'toggleTake', takeId: 'take-02' });
    expect(removed.enrolledTakeIds).toEqual(['take-04']);
    expect(takeForCommand('music_off').id).toBe('take-04');
    expect(takeForCommand('lights_on').id).toBe('take-01');
  });
});

describe('demo state machine: try, correct, replay, reset', () => {
  it('records a try with generic and enrolled results computed from the profile at that moment', () => {
    let state = enrollSuggested();
    state = demoReducer(state, { type: 'selectCommand', commandId: 'lights_on' });
    expect(state.selectedCommand).toBe('lights_on');
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'lights_on' });
    const entry = state.attempt!;
    expect(entry.id).toBe(1);
    expect(entry.commandId).toBe('lights_on');
    expect(entry.generic).toMatchObject({ transcript: 'Lights off', kind: 'wrong-command' });
    expect(entry.personal).toMatchObject({
      transcript: 'Lights on',
      kind: 'correct',
      source: 'enrollment',
    });
    expect(entry.correctedTo).toBeNull();
    expect(entry.replayedAfterCorrection).toBe(false);
    expect(state.log).toHaveLength(1);
    expect(state.nextLogId).toBe(2);
    expect(isSettled(entry)).toBe(true);
    expect(entryStatus(entry)).toBe('reviewed-correct');
    expect(pendingReviewCount(state)).toBe(0);
    expect(reviewEntry(state)?.id).toBe(1);
  });

  it('marks a wrong fallback as needing correction, saves the correction, and replays it', () => {
    let state = enrollSuggested();
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'music_off' });
    const first = state.attempt!;
    expect(first.personal).toMatchObject({ transcript: 'Move off', kind: 'not-a-command', source: 'fallback' });
    expect(isSettled(first)).toBe(false);
    expect(entryStatus(first)).toBe('needs-correction');
    expect(pendingReviewCount(state)).toBe(1);
    expect(reviewEntry(state)?.id).toBe(1);

    state = demoReducer(state, { type: 'saveCorrection', entryId: 1, meant: 'music_off' });
    expect(state.corrections).toEqual(['music_off']);
    expect(state.log[0].correctedTo).toBe('music_off');
    expect(state.attempt?.correctedTo).toBe('music_off');
    expect(state.lastCorrection).toEqual({ entryId: 1, commandId: 'music_off' });
    expect(isSettled(state.log[0])).toBe(true);
    expect(entryStatus(state.log[0])).toBe('correction-saved');
    expect(pendingReviewCount(state)).toBe(0);

    state = demoReducer(state, {
      type: 'recordAttempt',
      commandId: 'music_off',
      replayedAfterCorrection: true,
    });
    expect(state.lastCorrection).toBeNull();
    expect(state.attempt?.id).toBe(2);
    expect(state.attempt?.personal).toEqual({
      transcript: 'Music off',
      kind: 'correct',
      source: 'correction',
      confidenceLabel: 'Matched your saved correction',
      matchedTakeId: null,
    });
    expect(state.attempt?.replayedAfterCorrection).toBe(true);
    expect(state.log.map((entry) => entry.id)).toEqual([1, 2]);
    expect(entryStatus(state.log[0])).toBe('correction-saved');
    expect(entryStatus(state.log[1])).toBe('reviewed-correct');
    expect(reviewEntry(state)?.id).toBe(2);
    expect(state.nextLogId).toBe(3);
  });

  it('refuses to save a correction for a settled entry or an unknown entry', () => {
    let state = enrollSuggested();
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'lights_on' });
    const settled = state;
    expect(demoReducer(settled, { type: 'saveCorrection', entryId: 1, meant: 'lights_on' })).toBe(settled);
    const unsettled = demoReducer(settled, { type: 'recordAttempt', commandId: 'music_off' });
    expect(demoReducer(unsettled, { type: 'saveCorrection', entryId: 99, meant: 'music_off' })).toBe(unsettled);
    // The settled entry 1 is protected, but entry 2 (unsettled) can be corrected.
    const fixed = demoReducer(unsettled, { type: 'saveCorrection', entryId: 2, meant: 'music_off' });
    expect(fixed.log[0].correctedTo).toBeNull();
    expect(fixed.log[1].correctedTo).toBe('music_off');
  });

  it('review targets the latest unsettled try, then falls back to the latest try', () => {
    let state = INITIAL_DEMO_STATE;
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'lights_off' }); // #1 unsettled
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'music_off' }); // #2 unsettled
    expect(pendingReviewCount(state)).toBe(2);
    expect(reviewEntry(state)?.id).toBe(2);
    state = demoReducer(state, { type: 'saveCorrection', entryId: 2, meant: 'music_off' });
    expect(reviewEntry(state)?.id).toBe(1);
    state = demoReducer(state, { type: 'saveCorrection', entryId: 1, meant: 'lights_off' });
    expect(pendingReviewCount(state)).toBe(0);
    expect(reviewEntry(state)?.id).toBe(2);
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'music_on' }); // #3 settled
    expect(reviewEntry(state)?.id).toBe(3);
  });

  it('selecting another command clears the displayed result but keeps the log', () => {
    let state = enrollSuggested();
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'lights_on' });
    const next = demoReducer(state, { type: 'selectCommand', commandId: 'music_on' });
    expect(next.selectedCommand).toBe('music_on');
    expect(next.attempt).toBeNull();
    expect(next.log).toHaveLength(1);
    expect(next.log[0].commandId).toBe('lights_on');
    // Selecting the same command while an attempt is displayed also clears it; with no attempt it is a no-op.
    const selectedAgain = demoReducer(next, { type: 'selectCommand', commandId: 'music_on' });
    expect(selectedAgain).toBe(next);
    const cleared = demoReducer(state, { type: 'selectCommand', commandId: 'lights_on' });
    expect(cleared.attempt).toBeNull();
  });

  it('reset returns the exact initial state', () => {
    let state = enrollSuggested();
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'music_off' });
    state = demoReducer(state, { type: 'saveCorrection', entryId: 1, meant: 'music_off' });
    expect(demoReducer(state, { type: 'reset' })).toEqual(INITIAL_DEMO_STATE);
    expect(INITIAL_DEMO_STATE.enrolledTakeIds).toEqual([]);
    expect(INITIAL_DEMO_STATE.log).toEqual([]);
  });
});

describe('plain-language demo copy', () => {
  it('names each outcome with a word, not only a color', () => {
    expect(outcomeHeadline({ kind: 'correct' })).toBe('Correct');
    expect(outcomeHeadline({ kind: 'wrong-command' })).toBe('Wrong command');
    expect(outcomeHeadline({ kind: 'not-a-command' })).toBe('Not a command');
  });

  it('explains generic and enrolled outcomes accurately', () => {
    expect(genericDetail(genericOutcome('lights_on'))).toBe(
      'Confident, and wrong. It would run “Lights off” instead.',
    );
    expect(genericDetail(genericOutcome('lights_off'))).toBe(
      'Unsure. Not one of your commands. No action is taken.',
    );
    expect(genericDetail(genericOutcome('music_on'))).toBe(
      'Confident. Already understood without enrollment.',
    );

    const enrolled = enrollSuggested();
    expect(personalDetail(personalizedOutcome(enrolled, 'lights_on'))).toBe('Matched your Take 01.');
    expect(personalDetail(personalizedOutcome(enrolled, 'music_off'))).toBe(
      'No take for this command yet, so it still hears nothing usable.',
    );
    expect(personalDetail(personalizedOutcome(enrolled, 'music_on'))).toBe('Matched your Take 03.');
    expect(personalDetail(personalizedOutcome(INITIAL_DEMO_STATE, 'music_on'))).toBe(
      'Already right without a personal take. No enrollment needed for this one.',
    );
    expect(
      personalDetail(personalizedOutcome(INITIAL_DEMO_STATE, 'lights_on')),
    ).toBe('No take for this command yet, so it falls back to “Lights off”.');
  });

  it('writes the Step 2 and Step 3 summaries without repeating the command title', () => {
    const enrolled = enrollSuggested();
    const good = demoReducer(enrolled, { type: 'recordAttempt', commandId: 'lights_on' }).attempt!;
    expect(settleNote(good)).toBe(
      '“Lights on” came from your enrollment (matched your Take 01).',
    );
    expect(reviewSummary(good)).toBe(
      'With your enrollment, the demo heard “Lights on” — correct (matched your Take 01). No correction is needed.',
    );

    const alreadyRight = demoReducer(INITIAL_DEMO_STATE, { type: 'recordAttempt', commandId: 'music_on' }).attempt!;
    expect(settleNote(alreadyRight)).toBe(
      'The generic recognizer already hears “Music on” correctly, so no personal take is needed for this one.',
    );
    expect(reviewSummary(alreadyRight)).toBe(
      'The generic recognizer already heard “Music on” correctly, and no personal take was enrolled. No correction is needed for this command.',
    );

    const needsState = demoReducer(enrolled, { type: 'recordAttempt', commandId: 'music_off' });
    const needs = needsState.attempt!;
    expect(problemSentence(needs)).toBe(
      'With your enrollment, the demo heard “Move off” — not one of your commands. No action is taken, and it needs your correction.',
    );
    expect(reviewSummary(needs)).toBe(problemSentence(needs));
    expect(settleNote(needs)).toBe('');

    const corrected = demoReducer(needsState, { type: 'saveCorrection', entryId: 1, meant: 'music_off' });
    expect(reviewSummary(corrected.log[0])).toBe(
      'You marked “Music off” as the right command. Say it again to see your enrollment recognize it.',
    );
    const replayed = demoReducer(corrected, {
      type: 'recordAttempt',
      commandId: 'music_off',
      replayedAfterCorrection: true,
    });
    expect(reviewSummary(replayed.log[1])).toBe(
      'With your enrollment and your saved correction, the demo heard “Music off” — correct. No further correction is needed.',
    );
    expect(matchedPhrase('Matched your Take 01')).toBe('matched your Take 01');
    expect(matchedPhrase('Confident, and wrong')).toBe('confident, and wrong');
  });
});
