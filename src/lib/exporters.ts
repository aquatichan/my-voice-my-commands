import { FACTS } from '../data/facts';
import { TAKES, commandLabel, takeNumberLabel } from '../data/demo';
import {
  entryStatus,
  plainKind,
  type DemoState,
  type LogEntry,
} from './demoEngine';
import { DERIVED, HARDEST_SPEAKER, METHOD_ROWS, toSharePct } from './evidence';
import { matchedPhrase } from './demoCopy';

export const SESSION_NOTES_FILENAME = 'my-voice-my-commands-demo-session.txt';
export const EVIDENCE_CSV_FILENAME = 'my-voice-my-commands-torgo-evidence.csv';

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

function genericNote(entry: LogEntry): string {
  if (entry.generic.kind === 'wrong-command') {
    return `${plainKind(entry.generic.kind)} — would run “${entry.generic.transcript}” instead`;
  }
  return plainKind(entry.generic.kind);
}

function personalNote(entry: LogEntry): string {
  if (entry.personal.kind === 'correct') {
    if (entry.personal.source === 'enrollment') {
      return `correct (${matchedPhrase(entry.personal.confidenceLabel)})`;
    }
    if (entry.personal.source === 'correction') return 'correct (matched your saved correction)';
    return 'correct (generic result; no personal take was enrolled)';
  }
  return `${plainKind(entry.personal.kind)} (no personal take yet; same as generic)`;
}

function statusNote(entry: LogEntry): string {
  switch (entryStatus(entry)) {
    case 'reviewed-correct':
      return 'Reviewed — correct';
    case 'correction-saved':
      return `Correction saved — say “${commandLabel(entry.correctedTo!)}” again`;
    case 'needs-correction':
      return 'Needs correction';
  }
}

/**
 * Session notes for the simulated demo. Clearly separates the demo (simulated
 * fixture) from the verified TORGO prototype result.
 */
export function buildSessionNotes(state: DemoState): string {
  const lines: string[] = [];
  lines.push('MY VOICE, MY COMMANDS — SIMULATED DEMO SESSION NOTES');
  lines.push('=====================================================');
  lines.push('');
  lines.push('WHAT THIS FILE IS');
  lines.push('Notes from the in-browser three-step demo. The takes, waveforms, and');
  lines.push('recognizer outputs in the demo are simulated, rule-based fixtures.');
  lines.push('They are not TORGO recordings, and no speech model runs in the browser.');
  lines.push('This educational prototype is not a medical device.');
  lines.push('');
  lines.push('YOUR DEMO PROFILE');
  const enrolled = TAKES.filter((t) => state.enrolledTakeIds.includes(t.id));
  lines.push(
    `Enrolled takes: ${
      enrolled.length
        ? enrolled.map((t) => `${takeNumberLabel(t)} (“${commandLabel(t.commandId)}”)`).join(', ')
        : 'none'
    }`,
  );
  lines.push(
    `Saved corrections: ${
      state.corrections.length ? state.corrections.map((id) => `“${commandLabel(id)}”`).join(', ') : 'none'
    }`,
  );
  lines.push('');
  lines.push(`TRIES (${state.log.length} ${plural(state.log.length, 'try', 'tries')})`);
  if (state.log.length === 0) {
    lines.push('No commands tried yet.');
  } else {
    for (const entry of state.log) {
      lines.push(`#${entry.id} — You said “${commandLabel(entry.commandId)}”`);
      lines.push(`   Generic recognizer: heard “${entry.generic.transcript}” — ${genericNote(entry)}`);
      const fallbackNote = entry.personal.source === 'fallback' ? ' [fallback]' : '';
      lines.push(
        `   With enrollment${fallbackNote}: heard “${entry.personal.transcript}” — ${personalNote(entry)}`,
      );
      if (entry.correctedTo) {
        lines.push(`   Correction: you marked “${commandLabel(entry.correctedTo)}” as the right command`);
      }
      lines.push(`   Status: ${statusNote(entry)}`);
    }
  }
  lines.push('');
  lines.push('VERIFIED PROTOTYPE RESULT (separate from this demo; not produced by it)');
  lines.push(`Dataset: ${FACTS.dataset}; ${FACTS.speakers} dysarthric speakers; ${FACTS.takes} takes; ${FACTS.matching}.`);
  lines.push(
    `Whisper + the speaker's own recordings: ${FACTS.ours.wrong} wrong. Whisper small.en alone (${FACTS.baseline.detail}): ${FACTS.baseline.wrong} wrong.`,
  );
  lines.push(
    `That is ${DERIVED.fewerWrong} fewer wrong takes, or ${FACTS.relativeReductionPct}% fewer errors (confidence interval ${FACTS.confidenceIntervalPct.low}–${FACTS.confidenceIntervalPct.high}%).`,
  );
  lines.push(`Template matching alone: ${FACTS.templateMatchingAlone.wrong} wrong. WavLM templates: ${FACTS.wavlmTemplates.wrong} wrong.`);
  lines.push(`Better or equal for all ${FACTS.speakers} speakers. Hardest speaker ${HARDEST_SPEAKER.id}: ${HARDEST_SPEAKER.wrong} of ${HARDEST_SPEAKER.of} takes still wrong.`);
  lines.push('');
  lines.push('Credit: TORGO research dataset, used for academic, non-profit research. No commercial rights are implied.');
  return `${lines.join('\n')}\n`;
}

/** Evidence table as CSV. Includes a UTF-8 BOM so spreadsheet apps read it cleanly. */
export function buildEvidenceCsv(): string {
  const source = `Verified fact card (TORGO; ${FACTS.speakers} speakers; ${FACTS.matching})`;
  const rows: string[] = [];
  rows.push('method,wrong_takes,of_takes,share_wrong_pct_derived,role,source');
  for (const row of METHOD_ROWS) {
    rows.push(
      [row.name, row.wrong, row.of, toSharePct(row.wrong, row.of).toFixed(1), row.roleLabel, source].join(','),
    );
  }
  const m04 = `M04 with the speaker's own recordings (hardest speaker)`;
  rows.push(
    [m04, HARDEST_SPEAKER.wrong, HARDEST_SPEAKER.of, HARDEST_SPEAKER.sharePct.toFixed(1), 'Hardest speaker', 'Verified fact card (TORGO; M04 has 201 takes in this test)'].join(','),
  );
  return `\uFEFF${rows.join('\n')}\n`;
}
