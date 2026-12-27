import {
  COMMAND_BY_ID,
  COMMANDS,
  GENERIC_FIXTURES,
  SUGGESTED_TAKE_IDS,
  TAKES,
  commandLabel,
  takeNumberLabel,
  type CommandId,
} from '../data/demo';

export type OutcomeKind = 'correct' | 'wrong-command' | 'not-a-command';
export type OutcomeSource = 'generic' | 'enrollment' | 'correction' | 'fallback';

export type Outcome = {
  transcript: string;
  kind: OutcomeKind;
  source: OutcomeSource;
  /** Plain-language confidence. Never a fabricated numeric probability. */
  confidenceLabel: string;
  matchedTakeId: string | null;
};

export type Coverage = {
  covered: boolean;
  via: 'enrollment' | 'correction' | 'both' | null;
  takeIds: string[];
};

export type LogEntry = {
  id: number;
  commandId: CommandId;
  generic: Outcome;
  personal: Outcome;
  correctedTo: CommandId | null;
  replayedAfterCorrection: boolean;
};

export type DemoState = {
  enrolledTakeIds: string[];
  corrections: CommandId[];
  selectedCommand: CommandId | null;
  /** Result currently shown for the selected command (cleared when the command changes). */
  attempt: LogEntry | null;
  log: LogEntry[];
  nextLogId: number;
  lastCorrection: { entryId: number; commandId: CommandId } | null;
};

export const INITIAL_DEMO_STATE: DemoState = {
  enrolledTakeIds: [],
  corrections: [],
  selectedCommand: null,
  attempt: null,
  log: [],
  nextLogId: 1,
  lastCorrection: null,
};

export type DemoAction =
  | { type: 'toggleTake'; takeId: string }
  | { type: 'enrollTake'; takeId: string }
  | { type: 'enrollSuggested' }
  | { type: 'selectCommand'; commandId: CommandId }
  | { type: 'recordAttempt'; commandId: CommandId; replayedAfterCorrection?: boolean }
  | { type: 'saveCorrection'; entryId: number; meant: CommandId }
  | { type: 'reset' };

export function isCommandId(value: unknown): value is CommandId {
  return typeof value === 'string' && value in COMMAND_BY_ID;
}

export function commandIdForTranscript(transcript: string): CommandId | null {
  const normalized = transcript.trim().toLowerCase();
  const match = COMMANDS.find((c) => c.label.toLowerCase() === normalized);
  return match ? match.id : null;
}

export function classifyTranscript(commandId: CommandId, transcript: string): OutcomeKind {
  const heardCommand = commandIdForTranscript(transcript);
  if (heardCommand === commandId) return 'correct';
  if (heardCommand !== null) return 'wrong-command';
  return 'not-a-command';
}

export function plainKind(kind: OutcomeKind): string {
  switch (kind) {
    case 'correct':
      return 'correct';
    case 'wrong-command':
      return 'wrong command';
    case 'not-a-command':
      return 'not a command';
  }
}

/** The simulated generic recognizer's result for a command. */
export function genericOutcome(commandId: CommandId): Outcome {
  const fixture = GENERIC_FIXTURES[commandId];
  const kind = classifyTranscript(commandId, fixture.transcript);
  let confidenceLabel: string;
  if (fixture.confidence === 'confident') {
    confidenceLabel = kind === 'wrong-command' ? 'Confident, and wrong' : 'Confident';
  } else {
    confidenceLabel = kind === 'correct' ? 'Correct, but unsure' : 'Unsure';
  }
  return {
    transcript: fixture.transcript,
    kind,
    source: 'generic',
    confidenceLabel,
    matchedTakeId: null,
  };
}

export function coverageFor(
  state: Pick<DemoState, 'enrolledTakeIds' | 'corrections'>,
  commandId: CommandId,
): Coverage {
  const takeIds = TAKES.filter(
    (t) => t.commandId === commandId && state.enrolledTakeIds.includes(t.id),
  ).map((t) => t.id);
  const hasTake = takeIds.length > 0;
  const hasCorrection = state.corrections.includes(commandId);
  return {
    covered: hasTake || hasCorrection,
    via: hasTake && hasCorrection ? 'both' : hasTake ? 'enrollment' : hasCorrection ? 'correction' : null,
    takeIds,
  };
}

/**
 * Rule-based simulated personalization:
 * - covered by an enrolled take -> recognized correctly from that take;
 * - covered only by a saved correction -> recognized correctly from the correction;
 * - uncovered -> falls back to the generic result and says so.
 */
export function personalizedOutcome(
  state: Pick<DemoState, 'enrolledTakeIds' | 'corrections'>,
  commandId: CommandId,
): Outcome {
  const coverage = coverageFor(state, commandId);
  const label = commandLabel(commandId);
  if (coverage.via === 'enrollment' || coverage.via === 'both') {
    const take = TAKES.find((t) => t.id === coverage.takeIds[0]);
    const takeLabel = take ? takeNumberLabel(take) : 'enrolled take';
    return {
      transcript: label,
      kind: 'correct',
      source: 'enrollment',
      confidenceLabel: `Matched your ${takeLabel}`,
      matchedTakeId: coverage.takeIds[0],
    };
  }
  if (coverage.via === 'correction') {
    return {
      transcript: label,
      kind: 'correct',
      source: 'correction',
      confidenceLabel: 'Matched your saved correction',
      matchedTakeId: null,
    };
  }
  const generic = genericOutcome(commandId);
  return {
    ...generic,
    source: 'fallback',
    confidenceLabel:
      generic.kind === 'correct'
        ? 'Correct without a personal take'
        : 'No personal take yet — same as generic',
  };
}

export function isSettled(entry: LogEntry): boolean {
  return entry.personal.kind === 'correct' || entry.correctedTo !== null;
}

export type EntryStatus = 'reviewed-correct' | 'correction-saved' | 'needs-correction';

export function entryStatus(entry: LogEntry): EntryStatus {
  if (!isSettled(entry)) return 'needs-correction';
  if (entry.personal.kind === 'correct') return 'reviewed-correct';
  return 'correction-saved';
}

export function pendingReviewCount(state: DemoState): number {
  return state.log.filter((entry) => !isSettled(entry)).length;
}

/** The entry the Correct step should show: the latest unsettled one, else the latest. */
export function reviewEntry(state: DemoState): LogEntry | null {
  if (state.log.length === 0) return null;
  const unsettled = [...state.log].reverse().find((entry) => !isSettled(entry));
  return unsettled ?? state.log[state.log.length - 1];
}

export function suggestedEnrolledCount(state: Pick<DemoState, 'enrolledTakeIds'>): number {
  return SUGGESTED_TAKE_IDS.filter((id) => state.enrolledTakeIds.includes(id)).length;
}

export function enrolledCount(state: Pick<DemoState, 'enrolledTakeIds'>): number {
  return state.enrolledTakeIds.length;
}

export function demoTakeById(takeId: string) {
  return TAKES.find((t) => t.id === takeId) ?? null;
}

function sortTakeIds(ids: string[]): string[] {
  return TAKES.filter((t) => ids.includes(t.id)).map((t) => t.id);
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case 'toggleTake': {
      if (!TAKES.some((t) => t.id === action.takeId)) return state;
      const next = state.enrolledTakeIds.includes(action.takeId)
        ? state.enrolledTakeIds.filter((id) => id !== action.takeId)
        : [...state.enrolledTakeIds, action.takeId];
      return { ...state, enrolledTakeIds: sortTakeIds(next) };
    }
    case 'enrollTake': {
      if (!TAKES.some((t) => t.id === action.takeId)) return state;
      if (state.enrolledTakeIds.includes(action.takeId)) return state;
      return { ...state, enrolledTakeIds: sortTakeIds([...state.enrolledTakeIds, action.takeId]) };
    }
    case 'enrollSuggested': {
      return {
        ...state,
        enrolledTakeIds: sortTakeIds([...state.enrolledTakeIds, ...SUGGESTED_TAKE_IDS]),
      };
    }
    case 'selectCommand': {
      if (!isCommandId(action.commandId)) return state;
      if (state.selectedCommand === action.commandId && state.attempt === null) return state;
      return { ...state, selectedCommand: action.commandId, attempt: null };
    }
    case 'recordAttempt': {
      if (!isCommandId(action.commandId)) return state;
      const entry: LogEntry = {
        id: state.nextLogId,
        commandId: action.commandId,
        generic: genericOutcome(action.commandId),
        personal: personalizedOutcome(state, action.commandId),
        correctedTo: null,
        replayedAfterCorrection: Boolean(action.replayedAfterCorrection),
      };
      return {
        ...state,
        selectedCommand: action.commandId,
        attempt: entry,
        log: [...state.log, entry],
        nextLogId: state.nextLogId + 1,
        lastCorrection: null,
      };
    }
    case 'saveCorrection': {
      const target = state.log.find((entry) => entry.id === action.entryId);
      if (!target) return state;
      if (isSettled(target)) return state;
      if (!isCommandId(action.meant)) return state;
      const corrections = state.corrections.includes(action.meant)
        ? state.corrections
        : [...state.corrections, action.meant];
      const patch = (entry: LogEntry): LogEntry =>
        entry.id === target.id ? { ...entry, correctedTo: action.meant } : entry;
      return {
        ...state,
        corrections,
        log: state.log.map(patch),
        attempt: state.attempt ? patch(state.attempt) : state.attempt,
        lastCorrection: { entryId: target.id, commandId: action.meant },
      };
    }
    case 'reset':
      return INITIAL_DEMO_STATE;
    default:
      return state;
  }
}

/** The demo take that covers a command (used by "enroll a take for this command"). */
