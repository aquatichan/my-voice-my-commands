import type { OutcomeKind } from '../lib/demoEngine';
import { EnrollmentRing } from './EnrollmentRing';
import { IconCheck, IconCross, IconQuestion } from './Icons';
import { Waveform } from './Waveform';
import type { WaveTone } from '../lib/waveform';

export type PassageResult = {
  status: 'idle' | 'listening' | 'done';
  kind: OutcomeKind | null;
  transcript: string | null;
  headline: string | null;
  detail: string | null;
  /** Shown when status is "idle". */
  idleText?: string;
  /** Shown while status is "listening". */
  listeningText?: string;
};

type PassageProps = {
  generic: PassageResult;
  personal: PassageResult;
  ringFlags: boolean[];
  ringLabel: string;
  ringCaption: string;
  /** Label for the illustrated example, e.g. “Lights on”. */
  commandText?: string;
  variant?: 'figure' | 'live';
  caption?: string;
};

const GENERIC_SEED = 11;

function KindIcon({ kind }: { kind: OutcomeKind }) {
  if (kind === 'correct') return <IconCheck />;
  if (kind === 'wrong-command') return <IconCross />;
  return <IconQuestion />;
}

function SideText({ result, side }: { result: PassageResult; side: 'generic' | 'personal' }) {
  if (result.status === 'idle') {
    return (
      <>
        <p className="passage-heard passage-idle">{result.idleText ?? 'Not tried yet'}</p>
        <p className="passage-detail">The result will show here.</p>
      </>
    );
  }
  if (result.status === 'listening') {
    return (
      <>
        <p className="passage-heard passage-listening">
          <span className="listening-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Listening…
        </p>
        <p className="passage-detail">
          {result.listeningText ?? (side === 'generic' ? 'Hearing the simulated take.' : 'Checking your enrolled takes.')}
        </p>
      </>
    );
  }
  if (!result.kind || !result.transcript) return null;
  const toneClass = result.kind === 'correct' ? 'is-ok' : result.kind === 'wrong-command' ? 'is-bad' : 'is-unsure';
  return (
    <>
      <p className="passage-heard">
        <span className="sr-only">Heard: </span>
        <strong>“{result.transcript}”</strong>
      </p>
      <p className={`passage-outcome ${toneClass}`}>
        <span className="outcome-badge">
          <KindIcon kind={result.kind} />
          {result.headline}
        </span>
        <span className="outcome-detail">{result.detail}</span>
      </p>
    </>
  );
}

function genericTone(result: PassageResult): WaveTone {
  return result.status === 'done' ? 'raw' : 'unresolved';
}

function personalTone(result: PassageResult): WaveTone {
  if (result.status !== 'done') return 'unresolved';
  return result.kind === 'correct' ? 'resolved' : 'unresolved';
}

/**
 * The voice passage: a jagged signal on the left (what the generic recognizer
 * gets), an enrollment ring in the middle, and a smooth signal on the right
 * when the speaker's own takes resolve the command.
 */
export function Passage({
  generic,
  personal,
  ringFlags,
  ringLabel,
  ringCaption,
  commandText,
  variant = 'figure',
  caption,
}: PassageProps) {
  return (
    <figure className={`passage-figure passage-${variant}`}>
      <div className="passage" role="group" aria-label={`Recognition comparison${commandText ? ` for ${commandText}` : ''}`}>
        <div className="passage-side passage-side-generic">
          <p className="passage-kicker">Generic recognizer</p>
          <Waveform tone={genericTone(generic)} seed={GENERIC_SEED} width={230} height={52} className="passage-wave" />
          <SideText result={generic} side="generic" />
        </div>
        <div className="passage-mid">
          <EnrollmentRing flags={ringFlags} label={ringLabel} size="md" />
          <p className="passage-ring-cap">{ringCaption}</p>
        </div>
        <div className="passage-side passage-side-personal">
          <p className="passage-kicker">With your enrollment</p>
          <Waveform tone={personalTone(personal)} seed={GENERIC_SEED} width={230} height={52} className="passage-wave" />
          <SideText result={personal} side="personal" />
        </div>
      </div>
      {caption && <figcaption className="figure-caption">{caption}</figcaption>}
    </figure>
  );
}
