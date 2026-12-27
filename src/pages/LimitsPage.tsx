import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEMO_STORAGE_KEY, clearDemoState, getBrowserStorage, readStoredDemoInfo, type StoredDemoInfo } from '../lib/sessionStore';
import { usePageTitle } from '../hooks/usePageTitle';
import { TOTAL_TAKES } from '../data/demo';
import { triesLabel } from '../lib/demoCopy';

function StoragePanel() {
  const [info, setInfo] = useState<StoredDemoInfo>(() => readStoredDemoInfo(getBrowserStorage()));
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    const next = readStoredDemoInfo(getBrowserStorage());
    setInfo(next);
    setMessage(
      next.present
        ? 'Checked this browser’s storage. Saved demo data is listed above.'
        : 'Checked this browser’s storage. Nothing is saved for the demo right now.',
    );
  }

  function remove() {
    const removed = clearDemoState(getBrowserStorage());
    const next = readStoredDemoInfo(getBrowserStorage());
    setInfo(next);
    setMessage(
      removed
        ? 'Saved demo data deleted from this browser.'
        : 'This browser did not let the page delete the data. Clear site data in your browser settings.',
    );
  }

  return (
    <section className="panel storage-panel" aria-labelledby="storage-title">
      <p className="panel-kicker">On this device</p>
      <h3 id="storage-title">What this demo stores on this browser</h3>
      <p className="storage-readout" data-testid="storage-readout">
        {info.present && info.valid && (
          <>
            Saved in this browser: <strong>{info.enrolledCount} of {TOTAL_TAKES} takes enrolled</strong>,{' '}
            <strong>{triesLabel(info.tries ?? 0)}</strong> in the session log (about {info.bytes}{' '}
            characters). Storage key: <code>{DEMO_STORAGE_KEY}</code>.
          </>
        )}
        {info.present && !info.valid && (
          <>
            There is saved data under <code>{DEMO_STORAGE_KEY}</code>, but it could not be read.
            Delete it to start clean.
          </>
        )}
        {!info.present && <>Nothing is saved for the demo in this browser right now.</>}
      </p>
      <p className="fine">
        It contains no audio — only your demo choices and simulated results. The home-page demo
        saves progress so a page reload does not lose your place. Nothing is sent anywhere, and this
        site has no accounts, analytics, ads, or third-party scripts.
      </p>
      <div className="storage-actions">
        <button type="button" className="btn" onClick={refresh}>
          Check again
        </button>
        <button type="button" className="btn btn-danger" onClick={remove} disabled={!info.present}>
          Delete saved demo data
        </button>
      </div>
      {message && (
        <p className="inline-done" role="status">
          {message}
        </p>
      )}
    </section>
  );
}

export function LimitsPage() {
  usePageTitle('Limits & Responsible Use · My Voice, My Commands');

  return (
    <div className="page page-limits">
      <header className="page-head">
        <p className="kicker">The boundary · read before you rely on it</p>
        <h1>What this result does not prove.</h1>
        <p className="lead">
          Personalization beat Whisper small.en alone on 461 scripted TORGO takes from 6 speakers in
          quiet-room recordings. That is a real, measured gain — and a narrow one. This is an
          educational prototype, not a medical device, and it is not validated in homes or clinics.
        </p>
      </header>

      <div className="limits-grid">
        <section className="limit-block" aria-labelledby="limit-small">
          <h2 id="limit-small">A small, scripted test.</h2>
          <p>
            The test had 6 speakers and 461 takes: all scripted words or commands, recorded under
            quiet-room dataset conditions, with cross-session matching. It does not cover
            spontaneous speech, open conversation, background noise, new speakers, or real rooms.
            Do not generalize the 13.6% gain over Whisper small.en alone to those settings.
          </p>
        </section>

        <section className="limit-block" aria-labelledby="limit-m04">
          <h2 id="limit-m04">The hardest speaker was still wrong on nearly half the takes.</h2>
          <p>
            M04 had <strong>98 wrong of 201 takes</strong> with personalization (48.8%, derived).
            Every speaker was better or equal with enrollment, but “better” is not “reliable”. Any
            real use has to plan for commands that still fail.
          </p>
        </section>

        <section className="limit-block" aria-labelledby="limit-aggregate">
          <h2 id="limit-aggregate">The evidence is aggregate, with one speaker shown.</h2>
          <p>
            The verified fact card reports the overall 152 vs 176 wrong and the direction for all 6
            speakers. It includes the count for one speaker, M04. It does not include per-speaker
            counts for the other five, so this site does not show or estimate them. A group result
            does not tell one person whether enrollment will help them.
          </p>
        </section>

        <section className="limit-block" aria-labelledby="limit-clinical">
          <h2 id="limit-clinical">No clinical, diagnostic, or safety role.</h2>
          <p>
            This is not a medical device and makes no diagnostic, therapeutic, or health claim. Do
            not use it for emergency calls, medication you depend on, mobility, or any
            safety-critical control. A command system that can act on the physical environment needs
            its own safety review, confirmation step, and fallback.
          </p>
        </section>

        <section className="limit-block" aria-labelledby="limit-novelty">
          <h2 id="limit-novelty">No novelty claim.</h2>
          <p>
            We do not claim that personalization is new. Apple, Google, and others ship personal
            speech features. The claim here is measured and narrow: in this prototype test, adding a
            small enrollment set to a strong recognizer reduced errors against Whisper small.en
            alone.
          </p>
        </section>

        <section className="limit-block" aria-labelledby="limit-torgo">
          <h2 id="limit-torgo">TORGO and its license.</h2>
          <p>
            TORGO is an academic research dataset, released for academic, non-profit research use.
            We credit the TORGO team and do not imply commercial rights. No TORGO audio is included
            in this site. Confirm the current TORGO license text before redistributing data derived
            from it or using it commercially.
          </p>
        </section>

        <section className="limit-block is-wide" aria-labelledby="limit-consent">
          <h2 id="limit-consent">If you enroll a voice, consent comes first.</h2>
          <div className="consent-cols">
            <p>
              In this demo, nothing is recorded and no microphone is requested. In a real
              enrollment: the speaker whose voice it is gives informed consent, not only the
              caregiver; takes can be heard, reviewed, and deleted one by one; the tool states in
              plain words where voice data is processed and stored; and withdrawing deletes the
              takes. If someone cannot express consent, pause and get appropriate support; do not
              enroll their voice on their behalf.
            </p>
            <p>
              If you are helping someone else, their voice is theirs. Ask first, let them lead the
              correction step, and keep the delete option visible.
            </p>
          </div>
        </section>

        <StoragePanel />

        <section className="limit-block is-wide" aria-labelledby="limit-next">
          <h2 id="limit-next">Before this could be used for real</h2>
          <p className="fine">Future validation — none of this is done yet.</p>
          <ul className="check-list">
            <li>A larger and more varied group of speakers, including people outside this dataset.</li>
            <li>Spontaneous speech, noisy rooms, and open conversation — not only scripted commands.</li>
            <li>Phones, laptops, and different microphones, tested across days and sessions.</li>
            <li>Comparison with other personalization methods, published with the same denominators.</li>
            <li>Clinician and researcher oversight, with results reported per speaker, including the hardest ones.</li>
            <li>Safety review, confirmation steps, and fallbacks for any connected device.</li>
            <li>On-device processing, clear retention rules, and one-tap deletion of every take.</li>
            <li>A way for each speaker to test their own commands and see where recognition still fails.</li>
          </ul>
        </section>
      </div>

      <section className="closing-block" aria-labelledby="closing-title">
        <h2 id="closing-title">What you can do now</h2>
        <p>
          Use the three-step demo and the evidence to ask a better question:{' '}
          <strong>does a small enrollment set help with the commands I actually need, and which
          ones still fail?</strong> If the commands that fail are ones you must rely on, this
          prototype is not ready for that use — and that is exactly what the numbers should tell
          you.
        </p>
        <div className="closing-actions">
          <Link to="/" className="btn btn-primary btn-lg">
            Try the three-step demo
          </Link>
          <Link to="/speakers" className="btn btn-lg">
            See the hardest speaker on Every Speaker
          </Link>
        </div>
      </section>
    </div>
  );
}
