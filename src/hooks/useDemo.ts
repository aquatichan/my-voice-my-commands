import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { CommandId } from '../data/demo';
import {
  demoReducer,
  genericOutcome,
  type DemoState,
  type Outcome,
} from '../lib/demoEngine';
import {
  clearDemoState,
  getBrowserStorage,
  loadDemoState,
  saveDemoState,
} from '../lib/sessionStore';

export type RunStage = 'generic' | 'enroll';

export type ActiveRun = {
  commandId: CommandId;
  stage: RunStage;
  replayedAfterCorrection: boolean;
  origin: 'step2' | 'step3';
};

const STORAGE_NOTE =
  'This browser did not let the demo save progress. The demo still works, but a page reload will start over.';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function isEmptyState(state: DemoState): boolean {
  return (
    state.log.length === 0 &&
    state.enrolledTakeIds.length === 0 &&
    state.corrections.length === 0 &&
    state.selectedCommand === null
  );
}

/**
 * State + persistence + staged simulated recognition for the three-step demo.
 * Stage 1 reveals the generic result; stage 2 records the attempt with the
 * enrolled result. Timers are cleaned up on unmount and on reset.
 */
export function useDemo() {
  const storage = useMemo(() => getBrowserStorage(), []);
  const [state, dispatch] = useReducer(demoReducer, storage, (store) => loadDemoState(store));
  const [storageNote, setStorageNote] = useState<string | null>(null);
  const [run, setRun] = useState<ActiveRun | null>(null);
  const [previewGeneric, setPreviewGeneric] = useState<Outcome | null>(null);
  const timers = useRef<number[]>([]);
  const firstSave = useRef(true);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    if (!storage) {
      setStorageNote(STORAGE_NOTE);
      return;
    }
    if (isEmptyState(state)) {
      clearDemoState(storage);
      setStorageNote(null);
      return;
    }
    const saved = saveDemoState(storage, state);
    setStorageNote(saved ? null : STORAGE_NOTE);
  }, [state, storage]);

  useEffect(() => clearTimers, [clearTimers]);

  const startRun = useCallback(
    (
      commandId: CommandId,
      options?: { replayedAfterCorrection?: boolean; origin?: 'step2' | 'step3' },
    ) => {
      if (run) return;
      clearTimers();
      setPreviewGeneric(null);
      const reduced = prefersReducedMotion();
      const genericDelay = reduced ? 160 : 520;
      const enrollDelay = reduced ? 180 : 700;
      const replayedAfterCorrection = Boolean(options?.replayedAfterCorrection);
      const origin = options?.origin ?? 'step2';

      setRun({ commandId, stage: 'generic', replayedAfterCorrection, origin });

      const t1 = window.setTimeout(() => {
        setPreviewGeneric(genericOutcome(commandId));
        setRun((current) => (current ? { ...current, stage: 'enroll' } : current));
        const t2 = window.setTimeout(() => {
          dispatch({ type: 'recordAttempt', commandId, replayedAfterCorrection });
          setRun(null);
          setPreviewGeneric(null);
          timers.current = [];
        }, enrollDelay);
        timers.current.push(t2);
      }, genericDelay);
      timers.current.push(t1);
    },
    [clearTimers, run],
  );

  const cancelRun = useCallback(() => {
    clearTimers();
    setRun(null);
    setPreviewGeneric(null);
  }, [clearTimers]);

  const reset = useCallback(() => {
    cancelRun();
    dispatch({ type: 'reset' });
  }, [cancelRun]);

  return { state, dispatch, run, previewGeneric, storageNote, startRun, reset };
}
