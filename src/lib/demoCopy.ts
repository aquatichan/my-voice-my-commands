import { commandLabel } from '../data/demo';
import { isSettled, type LogEntry, type Outcome } from './demoEngine';

/** “1 try” / “3 tries” for the session log heading. */
export function triesLabel(count: number): string {
  return count === 1 ? '1 try' : `${count} tries`;
}

/** Lower-case “Matched your Take 01” while keeping the take label capitalized. */
export function matchedPhrase(confidenceLabel: string): string {
  const prefix = 'Matched your ';
  return confidenceLabel.startsWith(prefix)
    ? `matched your ${confidenceLabel.slice(prefix.length)}`
    : confidenceLabel.toLowerCase();
}

/** Headline for an outcome, paired with an icon and never carried by color alone. */
export function outcomeHeadline(outcome: Pick<Outcome, 'kind'>): string {
  switch (outcome.kind) {
    case 'correct':
      return 'Correct';
    case 'wrong-command':
      return 'Wrong command';
    case 'not-a-command':
      return 'Not a command';
  }
}

/** Plain-language explanation of the simulated generic recognizer's result, including its confidence. */
export function genericDetail(outcome: Outcome): string {
  const confidence = `${outcome.confidenceLabel}.`;
  switch (outcome.kind) {
    case 'correct':
      return `${confidence} Already understood without enrollment.`;
    case 'wrong-command':
      return `${confidence} It would run “${outcome.transcript}” instead.`;
    case 'not-a-command':
      return `${confidence} Not one of your commands. No action is taken.`;
  }
}

/** Plain-language explanation of the simulated enrolled recognizer's result. */
export function personalDetail(outcome: Outcome): string {
  if (outcome.kind === 'correct') {
    if (outcome.source === 'enrollment') return `${outcome.confidenceLabel}.`;
    if (outcome.source === 'correction') return 'Matched your saved correction.';
    return 'Already right without a personal take. No enrollment needed for this one.';
  }
  if (outcome.kind === 'wrong-command') {
    return `No take for this command yet, so it falls back to “${outcome.transcript}”.`;
  }
  return 'No take for this command yet, so it still hears nothing usable.';
}

/** Sentence shown after a try in Step 2 when no correction is needed. */
export function settleNote(entry: LogEntry): string {
  const said = commandLabel(entry.commandId);
  if (entry.correctedTo) {
    return `You marked “${commandLabel(entry.correctedTo)}” as the right command. Open Step 3 to say it again with your correction.`;
  }
  if (entry.personal.kind !== 'correct') return '';
  if (entry.personal.source === 'enrollment') {
    return `“${said}” came from your enrollment (${matchedPhrase(entry.personal.confidenceLabel)}).`;
  }
  if (entry.personal.source === 'correction') {
    return `“${said}” came from your saved correction.`;
  }
  return `The generic recognizer already hears “${said}” correctly, so no personal take is needed for this one.`;
}

/** Sentence explaining why an unsettled result needs the user's correction. */
export function problemSentence(entry: LogEntry): string {
  const heard = entry.personal.transcript;
  if (entry.personal.kind === 'wrong-command') {
    return `With your enrollment, the demo heard “${heard}” — a different command. That would be the wrong action, so it needs your correction.`;
  }
  return `With your enrollment, the demo heard “${heard}” — not one of your commands. No action is taken, and it needs your correction.`;
}

/** Summary for the Correct step. The card title already states what the speaker said. */
export function reviewSummary(entry: LogEntry): string {
  const said = commandLabel(entry.commandId);
  if (!isSettled(entry)) {
    return problemSentence(entry);
  }
  if (entry.correctedTo && entry.personal.kind !== 'correct') {
    return `You marked “${commandLabel(entry.correctedTo)}” as the right command. Say it again to see your enrollment recognize it.`;
  }
  if (entry.personal.source === 'enrollment') {
    return `With your enrollment, the demo heard “${said}” — correct (${matchedPhrase(entry.personal.confidenceLabel)}). No correction is needed.`;
  }
  if (entry.personal.source === 'correction') {
    return `With your enrollment and your saved correction, the demo heard “${said}” — correct. No further correction is needed.`;
  }
  return `The generic recognizer already heard “${said}” correctly, and no personal take was enrolled. No correction is needed for this command.`;
}
