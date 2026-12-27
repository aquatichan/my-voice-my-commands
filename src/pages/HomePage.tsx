import { Link } from 'react-router-dom';
import { DemoPanel } from '../components/DemoPanel';
import { Passage, type PassageResult } from '../components/Passage';
import { usePageTitle } from '../hooks/usePageTitle';

const FIGURE_GENERIC: PassageResult = {
  status: 'done',
  kind: 'wrong-command',
  transcript: 'Lights off',
  headline: 'Wrong command',
  detail: 'Confident, and wrong. It would run “Lights off” instead.',
};

const FIGURE_PERSONAL: PassageResult = {
  status: 'done',
  kind: 'correct',
  transcript: 'Lights on',
  headline: 'Correct',
  detail: 'Matched your Take 01.',
};

function Scoreline() {
  return (
    <div className="scoreline" role="group" aria-label="Proven result from the TORGO prototype test">
      <div className="score-pair">
        <p className="score score-ours">
          <span className="score-num">152</span>
          <span className="score-label">
            wrong takes
            <span className="score-who">Whisper + the speaker’s own recordings</span>
          </span>
        </p>
        <span className="score-vs" aria-hidden="true">
          vs
        </span>
        <p className="score score-base">
          <span className="score-num">176</span>
          <span className="score-label">
            wrong takes
            <span className="score-who">Whisper small.en alone</span>
          </span>
        </p>
      </div>
      <p className="score-note">
        <strong>13.6% fewer errors</strong> than Whisper small.en alone (confidence interval
        5.3–27.8%), among 461 TORGO takes from 6 speakers with dysarthria.
      </p>
      <p className="score-note is-secondary">
        Better or equal for all 6 speakers. <Link to="/speakers">See every speaker</Link>
      </p>
    </div>
  );
}

export function HomePage() {
  usePageTitle('Try it · My Voice, My Commands');

  return (
    <div className="page page-home">
      <section className="hero" aria-labelledby="home-title">
        <div className="hero-copy">
          <p className="kicker">For people with dysarthria and their caregivers</p>
          <h1 id="home-title">Voice control that learns your voice.</h1>
          <p className="lead">
            Generic voice recognition was tuned for typical speech. The decision:{' '}
            <strong>is a small set of your own recordings worth enrolling?</strong> Try the
            three-step demo, then check the evidence.
          </p>
          <Scoreline />
          <div className="hero-figure">
            <p className="hero-figure-label">One command, before and after enrollment</p>
            <Passage
              generic={FIGURE_GENERIC}
              personal={FIGURE_PERSONAL}
              ringFlags={[true, true, true, false]}
              ringLabel="Illustrative example: 3 of 4 demo takes enrolled"
              ringCaption="3 of 4 takes"
              commandText="“Lights on”"
              caption="Illustrative example from the simulated demo — not a TORGO result."
            />
          </div>
        </div>
        <div className="hero-demo">
          <DemoPanel />
        </div>
      </section>

      <section className="next-index" aria-labelledby="next-title">
        <h2 id="next-title" className="index-title">
          After the demo, check the proof.
        </h2>
        <ol className="index-list">
          <li>
            <Link to="/speakers" className="index-link">
              <span className="index-num" aria-hidden="true">
                01
              </span>
              <span className="index-text">
                <span className="index-name">Every Speaker</span>
                <span className="index-desc">
                  152 vs 176 wrong among 461 TORGO takes, the confidence interval 5.3–27.8%, and
                  M04’s 98 wrong of 201 — shown, not hidden.
                </span>
              </span>
            </Link>
          </li>
          <li>
            <Link to="/how-it-works" className="index-link">
              <span className="index-num" aria-hidden="true">
                02
              </span>
              <span className="index-text">
                <span className="index-name">How It Works</span>
                <span className="index-desc">
                  Why templates alone made 330 wrong and WavLM templates 278, while Whisper alone
                  made 176 and Whisper plus your own takes made 152.
                </span>
              </span>
            </Link>
          </li>
          <li>
            <Link to="/limits" className="index-link">
              <span className="index-num" aria-hidden="true">
                03
              </span>
              <span className="index-text">
                <span className="index-name">Limits &amp; Use</span>
                <span className="index-desc">
                  Six speakers, scripted words, quiet rooms, voice privacy and consent, and what
                  must be true before anyone relies on it.
                </span>
              </span>
            </Link>
          </li>
        </ol>
      </section>
    </div>
  );
}
