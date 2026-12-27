import { useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { EnrollmentRing } from '../components/EnrollmentRing';
import { Waveform } from '../components/Waveform';
import { usePageTitle } from '../hooks/usePageTitle';
import { FACTS } from '../data/facts';
import { formatSharePct, toSharePct } from '../lib/evidence';

type MethodTab = {
  id: string;
  tabName: string;
  name: string;
  wrong: number;
  of: number;
  role: string;
  what: string;
  tells: string;
};

const METHOD_TABS: MethodTab[] = [
  {
    id: 'ours',
    tabName: 'Whisper + own recordings',
    name: "Whisper + the speaker's own recordings",
    wrong: FACTS.ours.wrong,
    of: FACTS.ours.of,
    role: 'Our approach',
    what: "The personalized approach under test: Whisper small.en plus a small set of the speaker's own recordings.",
    tells:
      'It made 152 wrong takes — 24 fewer than Whisper small.en alone (13.6% fewer errors, confidence interval 5.3–27.8%). Every speaker was better or equal. The hardest speaker, M04, still had 98 wrong of 201 takes.',
  },
  {
    id: 'whisper',
    tabName: 'Whisper alone',
    name: 'Whisper small.en alone',
    wrong: FACTS.baseline.wrong,
    of: FACTS.baseline.of,
    role: 'Baseline',
    what: 'A strong pretrained speech recognizer, limited to the command word list, with no speaker-specific recordings.',
    tells:
      'The comparison point. It made 176 wrong takes. Adding the speaker’s own recordings reduced that to 152. On its own, a strong recognizer was better than both template methods.',
  },
  {
    id: 'wavlm',
    tabName: 'WavLM templates',
    name: 'WavLM templates',
    wrong: FACTS.wavlmTemplates.wrong,
    of: FACTS.wavlmTemplates.of,
    role: 'Template method',
    what: 'Template matching on WavLM speech features: a speech model turns each take into feature vectors, and the take is compared with reference recordings.',
    tells:
      'Better than raw templates (278 wrong instead of 330), but still far above Whisper alone (176) and our approach (152). Better features did not remove the weakness of matching-only.',
  },
  {
    id: 'template',
    tabName: 'Templates alone',
    name: 'Template matching alone',
    wrong: FACTS.templateMatchingAlone.wrong,
    of: FACTS.templateMatchingAlone.of,
    role: 'Template method',
    what: 'The simplest approach: compare the shape of each take directly with reference recordings (templates) and pick the closest one.',
    tells:
      'The weakest method in the test: 330 wrong of 461. Template matching alone was not enough for these speakers.',
  },
];

function MechanismDiagram() {
  return (
    <figure className="mechanism" aria-labelledby="mechanism-title">
      <figcaption>
        <h2 id="mechanism-title">How enrollment changes one command</h2>
        <p className="mechanism-sub">
          A strong recognizer does the listening; the speaker’s own recordings guide the choice
          between the fixed set of commands.
        </p>
      </figcaption>
      <ol className="mech-steps">
        <li className="mech-step">
          <span className="mech-num" aria-hidden="true">
            1
          </span>
          <h3>Say a command</h3>
          <Waveform tone="raw" seed={11} width={180} height={46} />
          <p>A take of one command from the fixed list, in the speaker’s own voice.</p>
        </li>
        <li className="mech-step">
          <span className="mech-num" aria-hidden="true">
            2
          </span>
          <h3>Whisper small.en listens</h3>
          <div className="mech-block">
            <span className="mech-block-name">Whisper small.en</span>
            <span className="mech-block-note">strong speech recognizer</span>
          </div>
          <p>The recognizer turns the take into candidate words.</p>
        </li>
        <li className="mech-step mech-step-enroll">
          <span className="mech-num" aria-hidden="true">
            3
          </span>
          <h3>Your recordings guide the pick</h3>
          <div className="mech-ring">
            <EnrollmentRing
              flags={[true, true, true, false]}
              label="Example profile: 3 of 4 takes enrolled"
              size="md"
            />
            <div className="mech-block">
              <span className="mech-block-name">Your enrolled takes</span>
              <span className="mech-block-note">a few recordings of your own commands</span>
            </div>
          </div>
          <p>
            Enrolled takes — and saved corrections — give the recognizer examples of what this
            speaker’s commands look like.
          </p>
        </li>
        <li className="mech-step">
          <span className="mech-num" aria-hidden="true">
            4
          </span>
          <h3>Recognized command or wrong take</h3>
          <div className="mech-outcomes">
            <span className="mech-chip is-ok">Command from the list</span>
            <span className="mech-chip is-bad">Anything else is scored wrong</span>
          </div>
          <p>Each of the 461 takes was scored by whether the result matched the word that was spoken.</p>
        </li>
      </ol>
      <p className="fine">
        The fact card does not describe the exact way Whisper and the speaker’s recordings are
        combined, so this diagram does not claim a specific fusion method.
      </p>
    </figure>
  );
}

export function HowItWorksPage() {
  usePageTitle('How It Works · My Voice, My Commands');
  const [active, setActive] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function activate(index: number) {
    const next = (index + METHOD_TABS.length) % METHOD_TABS.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      activate(index + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      activate(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      activate(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      activate(METHOD_TABS.length - 1);
    }
  }

  return (
    <div className="page page-how">
      <header className="page-head">
        <p className="kicker">How it works · the mechanism and the ablations</p>
        <h1>Enrollment teaches a strong recognizer your voice. Templates alone were not enough.</h1>
        <p className="lead">
          Whisper + the speaker’s own recordings made <strong>152 wrong</strong> among 461 TORGO
          takes. Whisper small.en alone made <strong>176</strong>. Template matching alone made{' '}
          <strong>330</strong>, and WavLM templates made <strong>278</strong>.
        </p>
      </header>

      <MechanismDiagram />

      <section className="ablations" aria-labelledby="ablations-title">
        <div className="section-head">
          <h2 id="ablations-title">Why templates alone struggled</h2>
          <p className="lead-sm">
            Template matching has a simple weakness: it expects the same word to look alike every
            time. The same person saying the same command can produce a different signal on a
            different day — common with dysarthria — and a nearest-template rule has no broader
            model of speech or language to fall back on. WavLM features improved the comparison
            (278 wrong instead of 330), but both template methods stayed far behind Whisper
            small.en alone (176 wrong).
          </p>
          <p className="lead-sm">
            <strong>Our reading of the result:</strong> the strong recognizer supplied general
            speech and word knowledge, and the speaker’s own recordings told it what this speaker’s
            version of the command looks like. That combination made 152 wrong takes. The next
            numbers are the comparison that supports this reading.
          </p>
        </div>

        <div className="tabs">
          <div className="tablist" role="tablist" aria-label="Compare the four methods">
            {METHOD_TABS.map((tab, index) => (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={active === index}
                aria-controls={`panel-${tab.id}`}
                tabIndex={active === index ? 0 : -1}
                className={`tab${active === index ? ' is-active' : ''}`}
                onClick={() => setActive(index)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
              >
                <span className="tab-name">{tab.tabName}</span>
                <span className="tab-result">{tab.wrong} wrong</span>
              </button>
            ))}
          </div>

          {METHOD_TABS.map((tab, index) => (
            <div
              key={tab.id}
              id={`panel-${tab.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${tab.id}`}
              hidden={active !== index}
              tabIndex={0}
              className="tabpanel"
            >
              <p className="panel-kicker">
                {tab.role} · {tab.wrong} wrong of {tab.of} TORGO takes
              </p>
              <h3 className="tabpanel-title">{tab.name}</h3>
              <p className="tabpanel-share">
                <strong>{formatSharePct(toSharePct(tab.wrong, tab.of))}</strong> of the {tab.of}{' '}
                takes were wrong (derived: {tab.wrong} ÷ {tab.of}).
              </p>
              <div className="tabpanel-cols">
                <div>
                  <h4>What it is</h4>
                  <p>{tab.what}</p>
                </div>
                <div>
                  <h4>What it tells us</h4>
                  <p>{tab.tells}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="runs-where" aria-labelledby="runs-title">
        <h2 id="runs-title">What runs where</h2>
        <p className="lead-sm">
          The evidence and the browser demo are different things. This table keeps the boundary
          visible.
        </p>
        <div className="table-scroll" role="region" aria-label="What runs where, scrolls sideways" tabIndex={0}>
          <table className="data-table runs-table">
            <caption>Offline evaluation, browser demo, and what is not in this project</caption>
            <thead>
              <tr>
                <th scope="col">Where</th>
                <th scope="col">What it is</th>
                <th scope="col">What it is not</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Offline prototype test (before this build)</th>
                <td>
                  TORGO: 461 takes, 6 dysarthric speakers, cross-session matching. Four methods
                  compared. The numbers on this site come from the verified fact card.
                </td>
                <td>Not rerun, retrained, or rescored by this site.</td>
              </tr>
              <tr>
                <th scope="row">This browser demo (home page)</th>
                <td>
                  Rule-based simulated fixture: 4 simulated takes, a generic result per command, and
                  an enrollment rule. Covered commands are recognized correctly; uncovered commands
                  fall back to the generic result.
                </td>
                <td>No speech model, no microphone, no TORGO audio, no data sent anywhere.</td>
              </tr>
              <tr>
                <th scope="row">Not in this project</th>
                <td>—</td>
                <td>
                  Model training code, the exact fusion step between Whisper and the speaker’s
                  recordings, live audio, clinical or field validation, and user testing.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <nav className="cta-row" aria-label="Next pages">
        <Link to="/" className="btn btn-primary btn-lg">
          Try the three-step demo
        </Link>
        <Link to="/speakers" className="btn btn-lg">
          See the evidence: 152 vs 176
        </Link>
      </nav>
    </div>
  );
}
