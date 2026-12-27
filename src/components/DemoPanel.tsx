import { useEffect, useRef, useState } from 'react';
import {
  COMMANDS,
  DEMO_DISCLOSURE,
  TAKES,
  TOTAL_TAKES,
  commandLabel,
  takeNumberLabel,
  type CommandId,
  type DemoTake,
} from '../data/demo';
import { useDemo } from '../hooks/useDemo';
import {
  coverageFor,
  demoTakeById,
  entryStatus,
  isSettled,
  pendingReviewCount,
  plainKind,
  reviewEntry,
  suggestedEnrolledCount,
  type LogEntry,
  type Outcome,
} from '../lib/demoEngine';
import {
  genericDetail,
  outcomeHeadline,
  personalDetail,
  reviewSummary,
  settleNote,
  triesLabel,
} from '../lib/demoCopy';
import { SESSION_NOTES_FILENAME, buildSessionNotes } from '../lib/exporters';
import { downloadTextFile } from '../lib/download';
import { Passage, type PassageResult } from './Passage';
import { IconCheck, IconCross } from './Icons';
import { Waveform } from './Waveform';
import type { WaveTone } from '../lib/waveform';

type StepId = 'enroll' | 'command' | 'correct';

const STEP_ORDER: StepId[] = ['enroll', 'command', 'correct'];

const STEP_TITLES: Record<StepId, string> = {
  enroll: 'Enroll',
  command: 'Command',
  correct: 'Correct',
};

const STEP_HEADINGS: Record<StepId, string> = {
  enroll: 'Step 1 · Choose takes to enroll',
  command: 'Step 2 · Pick a command and say it',
  correct: 'Step 3 · Review the result and correct it',
};

function statusLabel(entry: LogEntry): string {
  switch (entryStatus(entry)) {
    case 'reviewed-correct':
      return 'Reviewed · correct';
    case 'correction-saved':
      return 'Correction saved · replay next';
    case 'needs-correction':
      return 'Needs correction';
  }
}

function StatusIcon({ entry }: { entry: LogEntry }) {
  const status = entryStatus(entry);
  if (status === 'needs-correction') return <IconCross />;
  return <IconCheck />;
}

function CorrectionForm({
  entry,
  disabled,
  onSave,
}: {
  entry: LogEntry;
  disabled: boolean;
  onSave: (meant: CommandId) => void;
}) {
  const [meant, setMeant] = useState<CommandId>(entry.commandId);
  return (
    <form
      className="correction-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(meant);
      }}
    >
      <fieldset disabled={disabled}>
        <legend>Which command did you mean?</legend>
        <div className="radio-grid">
          {COMMANDS.map((cmd) => (
            <label key={cmd.id} className={`radio-option${meant === cmd.id ? ' is-checked' : ''}`}>
              <input
                type="radio"
                name="meant-command"
                value={cmd.id}
                checked={meant === cmd.id}
                onChange={() => setMeant(cmd.id)}
              />
              <span className="radio-mark" aria-hidden="true" />
              <span>{cmd.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="correction-actions">
        <button type="submit" className="btn btn-primary" disabled={disabled}>
          Save correction
        </button>
      </div>
      <p className="fine">
        We start with the command you picked in Step 2. Change it if that was not what you meant.
      </p>
    </form>
  );
}

export function DemoPanel() {
  const { state, dispatch, run, previewGeneric, storageNote, startRun, reset } = useDemo();
  const [step, setStep] = useState<StepId>('enroll');
  const [formError, setFormError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState(
    'Step 1 of 3: Enroll. Enroll the 3 suggested takes or pick takes one at a time.',
  );
  const [highlightTakeId, setHighlightTakeId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const announcedAttempt = useRef<LogEntry | null>(null);

  const enrolledIds = state.enrolledTakeIds;
  const enrolledTotal = enrolledIds.length;
  const ringFlags = TAKES.map((take) => enrolledIds.includes(take.id));
  const suggestedDone = suggestedEnrolledCount(state) === 3;
  const pendingCount = pendingReviewCount(state);
  const review = reviewEntry(state);
  const savedCorrection = state.lastCorrection
    ? state.log.find((entry) => entry.id === state.lastCorrection!.entryId && entry.correctedTo) ?? null
    : null;
  const savedTarget = savedCorrection?.correctedTo ?? null;
  const busy = run !== null;

  // Announce recognition stages for screen readers.
  useEffect(() => {
    if (!run) return;
    if (run.stage === 'generic') {
      setAnnouncement(
        `Listening with the generic recognizer to the simulated take for “${commandLabel(run.commandId)}”.`,
      );
    } else if (previewGeneric) {
      setAnnouncement(
        `Generic recognizer: ${outcomeHeadline(previewGeneric)}, heard “${previewGeneric.transcript}”. Now listening with your enrollment.`,
      );
    }
  }, [run, previewGeneric]);

  // Announce the finished result once per new attempt.
  useEffect(() => {
    const attempt = state.attempt;
    if (!attempt || announcedAttempt.current === attempt) return;
    announcedAttempt.current = attempt;
    const personal = attempt.personal;
    if (personal.kind === 'correct') {
      setAnnouncement(
        `With your enrollment: correct, heard “${personal.transcript}”. ${
          isSettled(attempt) ? 'No correction needed.' : ''
        }`,
      );
    } else {
      setAnnouncement(
        `With your enrollment: ${outcomeHeadline(personal)}, heard “${personal.transcript}”. Open Step 3 to correct it.`,
      );
    }
  }, [state.attempt]);

  function goToStep(next: StepId) {
    setStep(next);
    setFormError(null);
    setConfirmReset(false);
    setAnnouncement(`Step ${STEP_ORDER.indexOf(next) + 1} of 3: ${STEP_TITLES[next]}.`);
  }

  function handleEnrollSuggested() {
    if (busy) return;
    dispatch({ type: 'enrollSuggested' });
    setHighlightTakeId(null);
    setStep('command');
    setFormError(null);
    setAnnouncement('Step 2 of 3: Command. The 3 suggested takes are enrolled. Pick a command, then press Say it.');
  }

  function handleToggleTake(take: DemoTake) {
    if (busy) return;
    const wasEnrolled = enrolledIds.includes(take.id);
    dispatch({ type: 'toggleTake', takeId: take.id });
    if (!wasEnrolled && highlightTakeId === take.id) setHighlightTakeId(null);
    setAnnouncement(
      `${takeNumberLabel(take)} (“${commandLabel(take.commandId)}”) ${wasEnrolled ? 'removed from' : 'enrolled in'} your demo profile.`,
    );
  }

  function handleSelectCommand(commandId: CommandId) {
    if (busy) return;
    setFormError(null);
    dispatch({ type: 'selectCommand', commandId });
    const covered = coverageFor(state, commandId).covered;
    setAnnouncement(
      `Selected “${commandLabel(commandId)}”. ${
        covered ? 'Covered by your enrollment.' : 'No take enrolled for this command yet.'
      } Press Say it to test it.`,
    );
  }

  function handleSayIt() {
    if (busy) return;
    if (!state.selectedCommand) {
      const message = 'Pick a command first, then press Say it.';
      setFormError(message);
      setAnnouncement(message);
      return;
    }
    setFormError(null);
    startRun(state.selectedCommand, { origin: 'step2' });
  }

  function handleEnrollForCommand(commandId: CommandId) {
    const take = TAKES.find((t) => t.commandId === commandId);
    if (!take) return;
    dispatch({ type: 'enrollTake', takeId: take.id });
    setHighlightTakeId(take.id);
    setStep('enroll');
    setFormError(null);
    setConfirmReset(false);
    setAnnouncement(
      `${takeNumberLabel(take)} for “${commandLabel(commandId)}” is enrolled. Step 1 of 3: Enroll. Open Step 2 to say “${commandLabel(commandId)}” again.`,
    );
  }

  function handleSaveCorrection(entry: LogEntry, meant: CommandId) {
    dispatch({ type: 'saveCorrection', entryId: entry.id, meant });
    setAnnouncement(
      `Correction saved: “${commandLabel(meant)}”. Say it again to test your enrollment.`,
    );
  }

  function handleConfirmReset() {
    reset();
    setStep('enroll');
    setHighlightTakeId(null);
    setConfirmReset(false);
    setDownloadError(null);
    setFormError(null);
    setAnnouncement('Demo reset. Step 1 of 3: Enroll.');
  }

  function handleDownload() {
    try {
      downloadTextFile(SESSION_NOTES_FILENAME, buildSessionNotes(state), 'text/plain;charset=utf-8');
      setDownloadError(null);
      setAnnouncement('Session notes downloaded.');
    } catch {
      setDownloadError('Your browser blocked the download. You can still read the session log below.');
    }
  }

  const meta: Record<StepId, string> = {
    enroll: `${enrolledTotal} of ${TOTAL_TAKES} enrolled`,
    command: state.selectedCommand ? commandLabel(state.selectedCommand) : 'Not tried',
    correct: pendingCount > 0 ? `${pendingCount} to correct` : state.log.length > 0 ? 'Reviewed' : 'Nothing yet',
  };

  const activeCommandId = run?.commandId ?? state.attempt?.commandId ?? state.selectedCommand;
  const activeCommandLabel = activeCommandId ? commandLabel(activeCommandId) : null;

  let liveGeneric: PassageResult;
  let livePersonal: PassageResult;
  if (run) {
    if (run.stage === 'generic') {
      liveGeneric = { status: 'listening', kind: null, transcript: null, headline: null, detail: null };
      livePersonal = {
        status: 'idle',
        kind: null,
        transcript: null,
        headline: null,
        detail: null,
        idleText: 'Next, with your enrollment',
      };
    } else {
      const preview: Outcome | null = previewGeneric;
      liveGeneric = preview
        ? {
            status: 'done',
            kind: preview.kind,
            transcript: preview.transcript,
            headline: outcomeHeadline(preview),
            detail: genericDetail(preview),
          }
        : { status: 'listening', kind: null, transcript: null, headline: null, detail: null };
      livePersonal = {
        status: 'listening',
        kind: null,
        transcript: null,
        headline: null,
        detail: null,
        listeningText: 'Checking your enrolled takes.',
      };
    }
  } else if (state.attempt) {
    const attempt = state.attempt;
    liveGeneric = {
      status: 'done',
      kind: attempt.generic.kind,
      transcript: attempt.generic.transcript,
      headline: outcomeHeadline(attempt.generic),
      detail: genericDetail(attempt.generic),
    };
    livePersonal = {
      status: 'done',
      kind: attempt.personal.kind,
      transcript: attempt.personal.transcript,
      headline: outcomeHeadline(attempt.personal),
      detail: personalDetail(attempt.personal),
    };
  } else {
    liveGeneric = { status: 'idle', kind: null, transcript: null, headline: null, detail: null };
    livePersonal = { status: 'idle', kind: null, transcript: null, headline: null, detail: null };
  }

  return (
    <section className="demo-panel" id="demo" aria-labelledby="demo-title" data-testid="demo-panel">
      <div className="demo-head">
        <h2 id="demo-title" className="demo-title">
          Try the three-step loop
        </h2>
        <p className="demo-tag">
          <span className="tag-swatch" aria-hidden="true" />
          Simulated demo
        </p>
      </div>

      <nav className="stepper" aria-label="Demo steps">
        <ol>
          {STEP_ORDER.map((id, index) => (
            <li key={id}>
              <button
                type="button"
                className={`step-tab${step === id ? ' is-current' : ''}`}
                aria-current={step === id ? 'step' : undefined}
                onClick={() => goToStep(id)}
              >
                <span className="step-num" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="step-text">
                  <span className="step-name">{STEP_TITLES[id]}</span>
                  <span className="step-meta">{meta[id]}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      <div className="step-body" data-testid={`step-${step}`}>
        <h3 className="step-heading">{STEP_HEADINGS[step]}</h3>

        {step === 'enroll' && (
          <div className="step-enroll">
            <p className="step-intro">
              Each take teaches the demo one command. The 3 suggested takes cover 3 of the 4
              commands; the fourth stays uncovered.
            </p>
            {suggestedDone ? (
              <p className="inline-done">
                <IconCheck /> The 3 suggested takes are enrolled. You can add Take 04 below.
              </p>
            ) : (
              <button type="button" className="btn btn-primary btn-lg" onClick={handleEnrollSuggested} disabled={busy}>
                Enroll 3 suggested takes
              </button>
            )}
            <ul className="take-grid" aria-label="Simulated demo takes">
              {TAKES.map((take) => {
                const enrolled = enrolledIds.includes(take.id);
                const highlighted = highlightTakeId === take.id;
                return (
                  <li
                    key={take.id}
                    className={`take-card${enrolled ? ' is-enrolled' : ''}${highlighted ? ' is-highlighted' : ''}`}
                  >
                    <div className="take-head">
                      <span className="take-name">{takeNumberLabel(take)}</span>
                      <span className={`take-status${enrolled ? ' is-on' : ''}`}>
                        {enrolled ? (
                          <>
                            <IconCheck /> Enrolled
                          </>
                        ) : (
                          'Not enrolled'
                        )}
                      </span>
                    </div>
                    <div className="take-wave-wrap">
                      <WaveWrap tone={enrolled ? 'resolved' : 'raw'} seed={take.seed} />
                    </div>
                    <p className="take-phrase">“{commandLabel(take.commandId)}”</p>
                    <p className="take-meta">
                      Simulated · {take.durationSec.toFixed(1)} s · silent
                    </p>
                    {highlighted && !enrolled && (
                      <p className="take-hint">Needed for “{commandLabel(take.commandId)}”.</p>
                    )}
                    <button
                      type="button"
                      className="btn btn-small"
                      onClick={() => handleToggleTake(take)}
                      disabled={busy}
                    >
                      {enrolled ? `Remove ${takeNumberLabel(take)}` : `Enroll ${takeNumberLabel(take)}`}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {step === 'command' && (
          <div className="step-command">
            <p className="step-intro">
              Pick the command you want to say. You will see what a generic recognizer hears first,
              then what changes with your enrollment.
            </p>
            <div className="command-grid" role="group" aria-label="Choose a command">
              {COMMANDS.map((cmd) => {
                const coverage = coverageFor(state, cmd.id);
                const selected = state.selectedCommand === cmd.id;
                let coverageText = 'No take enrolled yet';
                if (coverage.covered) {
                  if (coverage.via === 'correction') coverageText = 'Covered by your correction';
                  else {
                    const take = demoTakeById(coverage.takeIds[0]);
                    coverageText = take ? `Covered by ${takeNumberLabel(take)}` : 'Covered by your enrollment';
                  }
                }
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    className={`command-btn${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => handleSelectCommand(cmd.id)}
                    disabled={busy}
                  >
                    <span className="command-name">{cmd.label}</span>
                    <span className={`command-cov${coverage.covered ? ' is-covered' : ''}`}>
                      {coverage.covered ? <IconCheck /> : null}
                      {coverageText}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="say-row">
              <button type="button" className="btn btn-primary btn-lg" onClick={handleSayIt} disabled={busy}>
                {busy
                  ? 'Listening…'
                  : state.selectedCommand
                    ? `Say “${commandLabel(state.selectedCommand)}” (simulated)`
                    : 'Say it (simulated)'}
              </button>
              <span className="fine say-hint">No microphone. Nothing is recorded.</span>
            </div>
            {formError && (
              <p className="inline-error" role="alert">
                {formError}
              </p>
            )}

            <div className="result-zone">
              {!activeCommandId && !busy ? (
                <div className="result-empty">
                  <p className="empty-title">Your results will appear here.</p>
                  <p>
                    Pick a command above, then press <strong>Say it</strong>. You will see the generic
                    result first, then the result with your enrollment.
                  </p>
                  {enrolledTotal === 0 && (
                    <p className="fine">
                      No takes enrolled yet: until you enroll a take or save a correction, the enrolled
                      result matches the generic result.
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <Passage
                    variant="live"
                    generic={liveGeneric}
                    personal={livePersonal}
                    ringFlags={ringFlags}
                    ringLabel={`${enrolledTotal} of ${TOTAL_TAKES} demo takes enrolled`}
                    ringCaption={`${enrolledTotal} of ${TOTAL_TAKES} takes`}
                    commandText={activeCommandLabel ? `“${activeCommandLabel}”` : undefined}
                  />
                  <p className="passage-caption">
                    {activeCommandLabel ? `Simulated try: you said “${activeCommandLabel}”. ` : ''}
                    Wave drawings are illustrative; the text labels carry the result.
                  </p>
                </>
              )}

              {state.attempt && !busy && isSettled(state.attempt) && (
                <div className="result-next is-ok">
                  <p>
                    <IconCheck /> <strong>No correction needed.</strong> {settleNote(state.attempt)}
                  </p>
                  <button type="button" className="btn" onClick={() => goToStep('correct')}>
                    Review in Step 3
                  </button>
                </div>
              )}

              {state.attempt && !busy && !isSettled(state.attempt) && activeCommandId && activeCommandLabel && (
                <div className="result-next is-warn">
                  <p>
                    <IconCross /> <strong>This result needs your correction.</strong> The wrong result
                    would act on the wrong command.
                  </p>
                  <div className="result-next-actions">
                    <button type="button" className="btn btn-primary" onClick={() => goToStep('correct')}>
                      Review and correct
                    </button>
                    <button
                      type="button"
                      className="btn btn-quiet"
                      onClick={() => handleEnrollForCommand(activeCommandId)}
                    >
                      Enroll a take for “{activeCommandLabel}”
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'correct' && (
          <div className="step-correct">
            {!review ? (
              <div className="result-empty">
                <p className="empty-title">Nothing to review yet.</p>
                <p>
                  Try a command in Step 2. Results that need a correction wait for you here, with the
                  session log.
                </p>
                <button type="button" className="btn btn-primary" onClick={() => goToStep('command')}>
                  Go to Step 2: Command
                </button>
              </div>
            ) : savedCorrection && savedTarget ? (
              <div className="review-card is-saved">
                <p className="review-kicker">
                  <IconCheck /> Correction saved
                </p>
                <h4 className="review-title">
                  Your profile now has a correction take for “{commandLabel(savedTarget)}”.
                </h4>
                <p className="review-summary">
                  In this simulated demo, that take covers the command. Say it again to see the difference.
                </p>
                {busy ? (
                  <p className="review-listening" role="status">
                    Listening to the simulated take for “{commandLabel(savedTarget)}”…
                  </p>
                ) : (
                  <div className="review-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => startRun(savedTarget, { origin: 'step3', replayedAfterCorrection: true })}
                    >
                      Say “{commandLabel(savedTarget)}” again
                    </button>
                    <button type="button" className="btn btn-quiet" onClick={() => goToStep('command')}>
                      Try another command
                    </button>
                  </div>
                )}
              </div>
            ) : !isSettled(review) ? (
              <div className="review-card is-needs" data-testid="review-card">
                <p className="review-kicker">
                  <IconCross /> Needs your correction
                </p>
                <h4 className="review-title">You said “{commandLabel(review.commandId)}”.</h4>
                <p className="review-summary">{reviewSummary(review)}</p>
                <CorrectionForm
                  key={review.id}
                  entry={review}
                  disabled={busy}
                  onSave={(meant) => handleSaveCorrection(review, meant)}
                />
              </div>
            ) : (
              <div className="review-card is-reviewed" data-testid="review-card">
                <p className="review-kicker">
                  {review.personal.kind === 'correct' ? (
                    <>
                      <IconCheck /> Reviewed · Correct
                    </>
                  ) : (
                    <>
                      <IconCheck /> Correction saved
                    </>
                  )}
                </p>
                <h4 className="review-title">You said “{commandLabel(review.commandId)}”.</h4>
                <p className="review-summary">{reviewSummary(review)}</p>
                <div className="review-actions">
                  {review.correctedTo && review.personal.kind !== 'correct' ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy}
                      onClick={() =>
                        startRun(review.correctedTo!, { origin: 'step3', replayedAfterCorrection: true })
                      }
                    >
                      Say “{commandLabel(review.correctedTo)}” again
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn"
                      disabled={busy}
                      onClick={() =>
                        startRun(review.commandId, {
                          origin: 'step3',
                          replayedAfterCorrection: review.replayedAfterCorrection,
                        })
                      }
                    >
                      Replay “{commandLabel(review.commandId)}”
                    </button>
                  )}
                  <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => goToStep('command')}>
                    Try another command
                  </button>
                </div>
                {busy && (
                  <p className="review-listening" role="status">
                    Listening to the simulated take for “{commandLabel(run!.commandId)}”…
                  </p>
                )}
              </div>
            )}

            {state.log.length > 0 && (
              <div className="session">
                <div className="session-head">
                  <h4 className="session-title">Session log</h4>
                  <span className="session-count">
                    {triesLabel(state.log.length)} · simulated
                  </span>
                </div>
                <div
                  className="table-scroll"
                  role="region"
                  aria-label="Session log, scrolls sideways"
                  tabIndex={0}
                >
                  <table className="session-table" data-testid="session-log">
                    <caption className="sr-only">
                      Session log of simulated tries: command, generic result, enrolled result, and
                      result including any correction
                    </caption>
                    <colgroup>
                      <col className="col-num" />
                      <col className="col-said" />
                      <col className="col-generic" />
                      <col className="col-personal" />
                      <col className="col-result" />
                    </colgroup>
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">You said</th>
                        <th scope="col">Generic heard</th>
                        <th scope="col">With enrollment</th>
                        <th scope="col">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.log.map((entry) => (
                        <tr key={entry.id}>
                          <td>{entry.id}</td>
                          <td>“{commandLabel(entry.commandId)}”</td>
                          <td>
                            “{entry.generic.transcript}”<span className="cell-note"> · {plainKind(entry.generic.kind)}</span>
                          </td>
                          <td>
                            “{entry.personal.transcript}”
                            <span className="cell-note">
                              {' '}
                              · {plainKind(entry.personal.kind)}
                              {entry.personal.source === 'fallback' ? ' (no personal take)' : ''}
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill is-${entryStatus(entry)}`}>
                              <StatusIcon entry={entry} /> {statusLabel(entry)}
                            </span>
                            {entry.correctedTo && (
                              <span className="cell-block">Marked as “{commandLabel(entry.correctedTo)}”</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="session-actions">
                  <button type="button" className="btn" onClick={handleDownload}>
                    Download session notes (.txt)
                  </button>
                </div>
                {downloadError && (
                  <p className="inline-error" role="alert">
                    {downloadError}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {storageNote && (
        <p className="storage-note" role="status">
          {storageNote}
        </p>
      )}

      {confirmReset && (
        <div className="confirm-box" role="group" aria-label="Confirm reset">
          <p>Reset the simulated demo? Enrolled takes, corrections, and the session log will be cleared.</p>
          <div className="confirm-actions">
            <button type="button" className="btn btn-danger" onClick={handleConfirmReset}>
              Yes, reset demo
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="demo-foot">
        <p className="demo-disclosure">{DEMO_DISCLOSURE}</p>
        <button
          type="button"
          className="btn btn-quiet btn-small reset-btn"
          onClick={() => setConfirmReset(true)}
          disabled={busy || confirmReset}
        >
          Reset demo
        </button>
      </div>
    </section>
  );
}

function WaveWrap({ tone, seed }: { tone: WaveTone; seed: number }) {
  return <Waveform tone={tone} seed={seed} width={260} height={40} syllables={2} />;
}
