import { describe, expect, it } from 'vitest';
import {
  DEMO_STORAGE_KEY,
  clearDemoState,
  loadDemoState,
  parseDemoState,
  readStoredDemoInfo,
  saveDemoState,
} from './sessionStore';
import { INITIAL_DEMO_STATE, demoReducer, type DemoState } from './demoEngine';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

function sampleState(): DemoState {
  let state = demoReducer(INITIAL_DEMO_STATE, { type: 'enrollSuggested' });
  state = demoReducer(state, { type: 'recordAttempt', commandId: 'music_off' });
  state = demoReducer(state, { type: 'saveCorrection', entryId: 1, meant: 'music_off' });
  return state;
}

describe('demo session storage', () => {
  it('round-trips a demo state through save and load', () => {
    const storage = memoryStorage();
    const state = sampleState();
    expect(saveDemoState(storage, state)).toBe(true);
    expect(storage.getItem(DEMO_STORAGE_KEY)).toBe(JSON.stringify(state));
    expect(loadDemoState(storage)).toEqual(state);
  });

  it('falls back to the initial state for missing, corrupt, or foreign data', () => {
    expect(loadDemoState(null)).toEqual(INITIAL_DEMO_STATE);
    expect(loadDemoState(memoryStorage())).toEqual(INITIAL_DEMO_STATE);
    expect(parseDemoState(null)).toBeNull();
    expect(parseDemoState('not json')).toBeNull();
    expect(parseDemoState('[]')).toBeNull();
    expect(parseDemoState('{}')).toBeNull();
    expect(parseDemoState(JSON.stringify({ enrolledTakeIds: [], corrections: [], log: [], nextLogId: 1, selectedCommand: null, attempt: null, lastCorrection: null }))).toEqual(INITIAL_DEMO_STATE);
    const badLog = sampleState();
    (badLog.log[0] as { commandId: string }).commandId = 'not_a_command';
    expect(parseDemoState(JSON.stringify(badLog))).toBeNull();
  });

  it('drops unknown takes and duplicate or invalid corrections, and repairs the log counter', () => {
    const state = sampleState();
    const raw = JSON.parse(JSON.stringify(state));
    raw.enrolledTakeIds = ['take-01', 'take-99', 'take-01', 'take-03'];
    raw.corrections = ['music_off', 'music_off', 'bogus'];
    raw.nextLogId = 1;
    raw.lastCorrection = { entryId: 'one', commandId: 'music_off' };
    const parsed = parseDemoState(JSON.stringify(raw))!;
    expect(parsed.enrolledTakeIds).toEqual(['take-01', 'take-03']);
    expect(parsed.corrections).toEqual(['music_off']);
    expect(parsed.nextLogId).toBe(2);
    expect(parsed.lastCorrection).toBeNull();
    expect(parsed.log).toHaveLength(1);
  });

  it('reports what is stored for the Limits page', () => {
    const storage = memoryStorage();
    expect(readStoredDemoInfo(storage)).toEqual({
      present: false,
      bytes: 0,
      enrolledCount: null,
      tries: null,
      valid: false,
    });

    const state = sampleState();
    saveDemoState(storage, state);
    const info = readStoredDemoInfo(storage);
    expect(info.present).toBe(true);
    expect(info.valid).toBe(true);
    expect(info.enrolledCount).toBe(3);
    expect(info.tries).toBe(1);
    expect(info.bytes).toBe(storage.getItem(DEMO_STORAGE_KEY)!.length);

    storage.setItem(DEMO_STORAGE_KEY, '{broken');
    expect(readStoredDemoInfo(storage)).toMatchObject({ present: true, valid: false, bytes: 7 });

    expect(clearDemoState(storage)).toBe(true);
    expect(readStoredDemoInfo(storage).present).toBe(false);
  });

  it('survives a storage that refuses to read or write', () => {
    const throwing = {
      get length() {
        return 0;
      },
      clear() {},
      getItem() {
        throw new Error('blocked');
      },
      key() {
        return null;
      },
      removeItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    } as Storage;
    expect(loadDemoState(throwing)).toEqual(INITIAL_DEMO_STATE);
    expect(saveDemoState(throwing, sampleState())).toBe(false);
    expect(clearDemoState(throwing)).toBe(false);
    expect(readStoredDemoInfo(throwing)).toEqual({
      present: false,
      bytes: 0,
      enrolledCount: null,
      tries: null,
      valid: false,
    });
  });
});
