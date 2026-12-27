import { describe, expect, it } from 'vitest';
import {
  EVIDENCE_CSV_FILENAME,
  SESSION_NOTES_FILENAME,
  buildEvidenceCsv,
  buildSessionNotes,
} from './exporters';
import { INITIAL_DEMO_STATE, demoReducer, type DemoState } from './demoEngine';

function demoState(): DemoState {
  let state = demoReducer(INITIAL_DEMO_STATE, { type: 'enrollSuggested' });
  state = demoReducer(state, { type: 'recordAttempt', commandId: 'lights_on' });
  state = demoReducer(state, { type: 'recordAttempt', commandId: 'music_off' });
  state = demoReducer(state, { type: 'saveCorrection', entryId: 2, meant: 'music_off' });
  state = demoReducer(state, { type: 'recordAttempt', commandId: 'music_off', replayedAfterCorrection: true });
  return state;
}

describe('evidence CSV export', () => {
  it('exports the exact verified rows with denominators and derived shares', () => {
    const csv = buildEvidenceCsv();
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).trimEnd().split('\n');
    expect(lines).toEqual([
      'method,wrong_takes,of_takes,share_wrong_pct_derived,role,source',
      "Whisper + speaker's own recordings,152,461,33.0,Our approach,Verified fact card (TORGO; 6 speakers; cross-session matching)",
      'Whisper small.en alone (word-list constrained),176,461,38.2,Baseline,Verified fact card (TORGO; 6 speakers; cross-session matching)',
      'WavLM templates,278,461,60.3,Template method,Verified fact card (TORGO; 6 speakers; cross-session matching)',
      'Template matching alone,330,461,71.6,Template method,Verified fact card (TORGO; 6 speakers; cross-session matching)',
      "M04 with the speaker's own recordings (hardest speaker),98,201,48.8,Hardest speaker,Verified fact card (TORGO; M04 has 201 takes in this test)",
    ]);
    expect(lines).toHaveLength(6);
    expect(lines[1].split(',')[1]).toBe('152');
    expect(lines[2].split(',')[1]).toBe('176');
    expect(lines[1].split(',')[2]).toBe('461');
    expect(lines[5].split(',')[2]).toBe('201');
  });

  it('names the files clearly', () => {
    expect(EVIDENCE_CSV_FILENAME).toBe('my-voice-my-commands-torgo-evidence.csv');
    expect(SESSION_NOTES_FILENAME).toBe('my-voice-my-commands-demo-session.txt');
  });
});

describe('session notes export', () => {
  it('describes the simulated demo without mixing it with the verified result', () => {
    const notes = buildSessionNotes(demoState());
    const lines = notes.split('\n');

    expect(lines[0]).toBe('MY VOICE, MY COMMANDS — SIMULATED DEMO SESSION NOTES');
    expect(notes).toContain('They are not TORGO recordings, and no speech model runs in the browser.');
    expect(notes).toContain('Enrolled takes: Take 01 (“Lights on”), Take 02 (“Lights off”), Take 03 (“Music on”)');
    expect(notes).toContain('Saved corrections: “Music off”');
    expect(notes).toContain('TRIES (3 tries)');

    expect(notes).toContain('#1 — You said “Lights on”');
    expect(notes).toContain('   Generic recognizer: heard “Lights off” — wrong command — would run “Lights off” instead');
    expect(notes).toContain('   With enrollment: heard “Lights on” — correct (matched your Take 01)');
    expect(notes).toContain('   Status: Reviewed — correct');

    expect(notes).toContain('#2 — You said “Music off”');
    expect(notes).toContain('   Generic recognizer: heard “Move off” — not a command');
    expect(notes).toContain('   With enrollment [fallback]: heard “Move off” — not a command (no personal take yet; same as generic)');
    expect(notes).toContain('   Correction: you marked “Music off” as the right command');
    expect(notes).toContain('   Status: Correction saved — say “Music off” again');

    expect(notes).toContain('#3 — You said “Music off”');
    expect(notes).toContain('   With enrollment: heard “Music off” — correct (matched your saved correction)');

    // Verified result block is separate and labeled as not produced by the demo.
    const verifiedIndex = lines.indexOf('VERIFIED PROTOTYPE RESULT (separate from this demo; not produced by it)');
    expect(verifiedIndex).toBeGreaterThan(lines.indexOf('TRIES (3 tries)'));
    const verifiedBlock = lines.slice(verifiedIndex).join('\n');
    expect(verifiedBlock).toContain("Whisper + the speaker's own recordings: 152 wrong. Whisper small.en alone (word-list constrained): 176 wrong.");
    expect(verifiedBlock).toContain('That is 24 fewer wrong takes, or 13.6% fewer errors (confidence interval 5.3–27.8%).');
    expect(verifiedBlock).toContain('Template matching alone: 330 wrong. WavLM templates: 278 wrong.');
    expect(verifiedBlock).toContain('Better or equal for all 6 speakers. Hardest speaker M04: 98 of 201 takes still wrong.');
    expect(verifiedBlock).not.toMatch(/95\s*%/);
    expect(notes.endsWith('\n')).toBe(true);
  });

  it('handles an empty session without pretending a try happened', () => {
    const notes = buildSessionNotes(INITIAL_DEMO_STATE);
    expect(notes).toContain('Enrolled takes: none');
    expect(notes).toContain('Saved corrections: none');
    expect(notes).toContain('TRIES (0 tries)');
    expect(notes).toContain('No commands tried yet.');
    expect(notes).not.toContain('#1 —');
    expect(notes).toContain('VERIFIED PROTOTYPE RESULT (separate from this demo; not produced by it)');
  });
});
