import { TAKES, type CommandId } from '../data/demo';
import { INITIAL_DEMO_STATE, isCommandId, type DemoState, type LogEntry, type Outcome } from './demoEngine';

export const DEMO_STORAGE_KEY = 'mvmc.demo.v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const KINDS = new Set(['correct', 'wrong-command', 'not-a-command']);
const SOURCES = new Set(['generic', 'enrollment', 'correction', 'fallback']);
const KNOWN_TAKE_IDS = new Set(TAKES.map((t) => t.id));

function isOutcome(value: unknown): value is Outcome {
  if (!isRecord(value)) return false;
  return (
    typeof value.transcript === 'string' &&
    typeof value.kind === 'string' &&
    KINDS.has(value.kind) &&
    typeof value.source === 'string' &&
    SOURCES.has(value.source) &&
    typeof value.confidenceLabel === 'string' &&
    (value.matchedTakeId === null || typeof value.matchedTakeId === 'string')
  );
}

function isLogEntry(value: unknown): value is LogEntry {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'number' &&
    Number.isFinite(value.id) &&
    isCommandId(value.commandId) &&
    isOutcome(value.generic) &&
    isOutcome(value.personal) &&
    (value.correctedTo === null || isCommandId(value.correctedTo)) &&
    typeof value.replayedAfterCorrection === 'boolean'
  );
}

/** Parse stored JSON defensively. Returns null when the shape is not usable. */
export function parseDemoState(raw: string | null): DemoState | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  if (!Array.isArray(data.enrolledTakeIds) || !Array.isArray(data.corrections) || !Array.isArray(data.log)) {
    return null;
  }
  if (typeof data.nextLogId !== 'number' || !Number.isFinite(data.nextLogId)) return null;

  const enrolledTakeIds = data.enrolledTakeIds.filter(
    (id): id is string => typeof id === 'string' && KNOWN_TAKE_IDS.has(id),
  );
  const corrections = Array.from(
    new Set(data.corrections.filter((id): id is CommandId => isCommandId(id))),
  );
  if (!data.log.every(isLogEntry)) return null;
  const log = data.log as LogEntry[];
  const selectedCommand =
    data.selectedCommand === null || isCommandId(data.selectedCommand) ? data.selectedCommand : null;
  const attempt = data.attempt === null || isLogEntry(data.attempt) ? (data.attempt as LogEntry | null) : null;
  let lastCorrection: DemoState['lastCorrection'] = null;
  if (isRecord(data.lastCorrection)) {
    const { entryId, commandId } = data.lastCorrection;
    if (typeof entryId === 'number' && isCommandId(commandId)) {
      lastCorrection = { entryId, commandId };
    }
  }
  const maxLogId = log.reduce((max, entry) => Math.max(max, entry.id), 0);
  return {
    enrolledTakeIds: TAKES.filter((t) => enrolledTakeIds.includes(t.id)).map((t) => t.id),
    corrections,
    selectedCommand,
    attempt,
    log,
    nextLogId: Math.max(data.nextLogId, maxLogId + 1),
    lastCorrection,
  };
}

export function loadDemoState(storage: Storage | null | undefined): DemoState {
  if (!storage) return INITIAL_DEMO_STATE;
  try {
    return parseDemoState(storage.getItem(DEMO_STORAGE_KEY)) ?? INITIAL_DEMO_STATE;
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

/** Returns false when the browser refuses to save (for example private mode or a full store). */
export function saveDemoState(storage: Storage | null | undefined, state: DemoState): boolean {
  if (!storage) return false;
  try {
    storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearDemoState(storage: Storage | null | undefined): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(DEMO_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export type StoredDemoInfo = {
  present: boolean;
  bytes: number;
  enrolledCount: number | null;
  tries: number | null;
  valid: boolean;
};

/** Read-only summary for the Limits page ("what this demo stores on this device"). */
export function readStoredDemoInfo(storage: Storage | null | undefined): StoredDemoInfo {
  if (!storage) return { present: false, bytes: 0, enrolledCount: null, tries: null, valid: false };
  let raw: string | null = null;
  try {
    raw = storage.getItem(DEMO_STORAGE_KEY);
  } catch {
    return { present: false, bytes: 0, enrolledCount: null, tries: null, valid: false };
  }
  if (raw === null) return { present: false, bytes: 0, enrolledCount: null, tries: null, valid: false };
  const parsed = parseDemoState(raw);
  if (!parsed) {
    return { present: true, bytes: raw.length, enrolledCount: null, tries: null, valid: false };
  }
  return {
    present: true,
    bytes: raw.length,
    enrolledCount: parsed.enrolledTakeIds.length,
    tries: parsed.log.length,
    valid: true,
  };
}


export function getBrowserStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}
