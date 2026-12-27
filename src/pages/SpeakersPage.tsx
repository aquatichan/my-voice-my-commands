import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FACTS } from '../data/facts';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  DERIVED,
  HARDEST_SPEAKER,
  METHOD_ROWS,
  UNNAMED_SPEAKERS_COUNT,
  barRatio,
  formatSharePct,
  toSharePct,
} from '../lib/evidence';
import { EVIDENCE_CSV_FILENAME, buildEvidenceCsv } from '../lib/exporters';
import { downloadTextFile } from '../lib/download';
import { IconCheck } from '../components/Icons';

type ViewMode = 'count' | 'share';

const SPEAKER_MARKS = Array.from({ length: FACTS.speakers }, (_, index) => index);

const SHARE_SCALE_MAX = 30;
const CI_LOW_POS = (FACTS.confidenceIntervalPct.low / SHARE_SCALE_MAX) * 100;
const CI_HIGH_POS = (FACTS.confidenceIntervalPct.high / SHARE_SCALE_MAX) * 100;
const CI_DOT_POS = (FACTS.relativeReductionPct / SHARE_SCALE_MAX) * 100;
const CI_AXIS_TICKS = [0, 10, 20, 30];

function ConfidencePlate() {
  return (
    <section className="panel ci-plate" aria-labelledby="ci-title">
      <p className="panel-kicker">The estimate</p>
      <h2 id="ci-title" className="ci-title">
        13.6% fewer errors than Whisper small.en alone
      </h2>
      <p className="ci-sub">
        152 vs 176 wrong among {FACTS.takes} TORGO takes. Confidence interval 5.3–27.8%.
      </p>
      <div
        className="ci-chart"
        role="img"
        aria-label="Confidence interval from 5.3% to 27.8% fewer errors than Whisper small.en alone, with a point estimate of 13.6%. Zero percent means no difference."
      >
        <div className="ci-label-point" style={{ left: `${CI_DOT_POS}%` }} aria-hidden="true">
          13.6%
        </div>
        <div className="ci-plot" aria-hidden="true">
          <span className="ci-band" style={{ left: `${CI_LOW_POS}%`, width: `${CI_HIGH_POS - CI_LOW_POS}%` }} />
          <span className="ci-cap ci-cap-low" style={{ left: `${CI_LOW_POS}%` }} />
          <span className="ci-cap ci-cap-high" style={{ left: `${CI_HIGH_POS}%` }} />
          <span className="ci-dot" style={{ left: `${CI_DOT_POS}%` }} />
        </div>
        <div className="ci-axis" aria-hidden="true">
          {CI_AXIS_TICKS.map((tick) => (
            <span key={tick} className="ci-tick" style={{ left: `${(tick / SHARE_SCALE_MAX) * 100}%` }}>
              <span>{tick}%</span>
            </span>
          ))}
        </div>
        <div className="ci-ends" aria-hidden="true">
          <span style={{ left: `${CI_LOW_POS}%` }}>5.3%</span>
          <span style={{ left: `${CI_HIGH_POS}%` }}>27.8%</span>
        </div>
      </div>
      <p className="ci-note">
        The whole interval sits above 0%: even the cautious end is 5.3% fewer errors than Whisper
        small.en alone. The fact card gives the interval without a confidence level, so none is
        shown.
      </p>
    </section>
  );
}

function CohortPanel() {
  return (
    <section className="panel cohort-panel" aria-labelledby="cohort-title">
      <p className="panel-kicker">By speaker</p>
      <h2 id="cohort-title" className="panel-title">
        All 6 speakers: better or equal
      </h2>
      <div
        className="cohort-marks"
        role="img"
        aria-label="Six of six speakers were better or equal with enrollment than with Whisper small.en alone."
      >
        {SPEAKER_MARKS.map((index) => (
          <span key={index} className="cohort-mark" aria-hidden="true">
            <IconCheck />
          </span>
        ))}
      </div>
      <p>
        With enrollment, every speaker was better or equal than with Whisper small.en alone. No
        speaker did worse.
      </p>
      <p className="fine">
        One mark per speaker, direction only. The verified fact card gives the per-speaker number
        for one speaker (M04, below). Counts for the other {UNNAMED_SPEAKERS_COUNT} speakers are not
        in this workspace, so they are not shown or estimated.
      </p>
    </section>
  );
}

function HardestPanel() {
  const wrongPct = (HARDEST_SPEAKER.wrong / HARDEST_SPEAKER.of) * 100;
  return (
    <section className="panel m04-panel" aria-labelledby="m04-title">
      <p className="panel-kicker">Hardest speaker</p>
      <h2 id="m04-title" className="panel-title">
        M04: <span className="m04-num">98</span> of 201 takes still wrong with enrollment
      </h2>
      <div
        className="m04-bar"
        role="img"
        aria-label="M04 with enrollment: 98 of 201 takes wrong, 103 right."
      >
        <span className="m04-wrong" style={{ width: `${wrongPct}%` }} aria-hidden="true" />
        <span className="m04-right" aria-hidden="true" />
      </div>
      <ul className="m04-legend">
        <li>
          <span className="swatch swatch-wrong" aria-hidden="true" />
          <strong>98 wrong</strong> (48.8% of 201)
        </li>
        <li>
          <span className="swatch swatch-right" aria-hidden="true" />
          <strong>103 right</strong> (51.2% of 201)
        </li>
      </ul>
      <p>
        M04 was better or equal with enrollment, like all six speakers — and still wrong on nearly
        half of these takes. “Better” does not mean “reliable”.
      </p>
      <p className="fine">
        Shares are derived: 98 ÷ 201 and 103 ÷ 201. M04’s before-enrollment count is not in the
        verified fact card, so it is not shown.
      </p>
    </section>
  );
}

export function SpeakersPage() {
  usePageTitle('Every Speaker · My Voice, My Commands');
  const [mode, setMode] = useState<ViewMode>('count');
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const max = mode === 'count' ? FACTS.takes : 100;
  const ticks = mode === 'count' ? [0, 100, 200, 300, FACTS.takes] : [0, 25, 50, 75, 100];
  const tickLabel = (tick: number) =>
    mode === 'count' ? (tick === FACTS.takes ? `${tick} takes` : String(tick)) : `${tick}%`;

  const rows = METHOD_ROWS.map((row) => ({
    ...row,
    ratio: barRatio(row.wrong, row.of),
    sharePct: toSharePct(row.wrong, row.of),
  }));

  const chartTitle =
    mode === 'count'
      ? 'Four methods, same 461 TORGO takes: ours made the fewest errors.'
      : 'Four methods, same 461 TORGO takes: ours has the smallest share wrong.';

  const announcement =
    mode === 'count'
      ? `Showing wrong takes out of 461. ${rows
          .map((row) => `${row.chartName}: ${row.wrong} wrong`)
          .join('; ')}.`
      : `Showing share of the 461 takes that were wrong, derived from the counts. ${rows
          .map((row) => `${row.chartName}: ${formatSharePct(row.sharePct)}`)
          .join('; ')}.`;

  const tableRows = [
    ...METHOD_ROWS.map((row) => ({
      key: row.id,
      name: row.name,
      role: row.roleLabel,
      of: row.of,
      count: row.wrong,
      share: toSharePct(row.wrong, row.of),
    })),
    {
      key: 'm04',
      name: "M04 with the speaker's own recordings (hardest speaker)",
      role: 'Hardest speaker',
      of: HARDEST_SPEAKER.of,
      count: HARDEST_SPEAKER.wrong,
      share: HARDEST_SPEAKER.sharePct,
    },
  ];

  function handleDownload() {
    try {
      downloadTextFile(EVIDENCE_CSV_FILENAME, buildEvidenceCsv(), 'text/csv;charset=utf-8');
      setDownloadError(null);
      setDownloaded(true);
    } catch {
      setDownloaded(false);
      setDownloadError('Your browser blocked the download. The full evidence table is shown above.');
    }
  }

  return (
    <div className="page page-speakers">
      <header className="page-head">
        <p className="kicker">
          The evidence · {FACTS.dataset} · {FACTS.speakers} speakers · {FACTS.takes} takes ·{' '}
          {FACTS.matching}
        </p>
        <h1>152 wrong with enrollment. 176 wrong without it.</h1>
        <p className="lead">
          <strong>Whisper + the speaker’s own recordings</strong> made <strong>13.6% fewer errors</strong>{' '}
          than <strong>Whisper small.en alone</strong> (confidence interval 5.3–27.8%): 152 vs 176
          wrong among 461 TORGO takes. All 6 speakers were better or equal.
        </p>
      </header>

      <div className="evidence-top">
        <figure className="method-chart" aria-labelledby="chart-title">
          <figcaption>
            <h2 id="chart-title">{chartTitle}</h2>
            <p className="chart-sub">
              Fewer wrong takes is better. Zero-based scale; all four methods were scored on the same
              461 TORGO takes.
            </p>
          </figcaption>

          <div className="view-toggle" role="group" aria-label="How to show the results">
            <span className="view-toggle-label" aria-hidden="true">
              Show as
            </span>
            <button
              type="button"
              className={`toggle-btn${mode === 'count' ? ' is-on' : ''}`}
              aria-pressed={mode === 'count'}
              onClick={() => setMode('count')}
            >
              Wrong takes
            </button>
            <button
              type="button"
              className={`toggle-btn${mode === 'share' ? ' is-on' : ''}`}
              aria-pressed={mode === 'share'}
              onClick={() => setMode('share')}
            >
              Share of takes wrong
            </button>
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {announcement}
          </p>

          <ol className="bars" data-testid="method-chart">
            {rows.map((row) => (
              <li key={row.id} className={`bar-row role-${row.role}`} data-testid={`bar-${row.id}`}>
                <div className="bar-head">
                  <span className="bar-name">{row.name}</span>
                  <span className={`bar-role role-tag-${row.role}`}>{row.roleLabel}</span>
                </div>
                <div className="bar-track">
                  <span
                    className="bar-fill"
                    style={{ width: `${(row.ratio * 100).toFixed(2)}%` }}
                    aria-hidden="true"
                  />
                  <span
                    className="bar-value"
                    style={{ left: `calc(${(row.ratio * 100).toFixed(2)}% + 8px)` }}
                  >
                    {mode === 'count' ? `${row.wrong} wrong` : formatSharePct(row.sharePct)}
                  </span>
                </div>
              </li>
            ))}
          </ol>

          <div className="ruler" aria-hidden="true">
            {ticks.map((tick, index) => (
              <span
                key={tick}
                className={`ruler-tick${index === 0 ? ' is-first' : ''}${index === ticks.length - 1 ? ' is-last' : ''}`}
                style={{ left: `${(tick / max) * 100}%` }}
              >
                <span>{tickLabel(tick)}</span>
              </span>
            ))}
          </div>
          <p className="chart-unit">
            Axis: {mode === 'count' ? 'wrong takes, 0 to 461' : 'share of the 461 takes wrong, 0% to 100% (derived)'}
          </p>

          <p className="chart-annotation" data-testid="chart-annotation">
            {mode === 'count' ? (
              <>
                Our approach vs baseline: <strong>152 vs 176 wrong</strong> —{' '}
                <strong>{DERIVED.fewerWrong} fewer wrong takes</strong>, 13.6% fewer errors than
                Whisper small.en alone (confidence interval 5.3–27.8%).
              </>
            ) : (
              <>
                Our approach vs baseline: <strong>33.0% vs 38.2% of the 461 takes wrong</strong> —{' '}
                <strong>{DERIVED.shareGapPoints.toFixed(1)} percentage points lower</strong> than
                Whisper small.en alone. Shares are derived from the verified counts (152 ÷ 461 and
                176 ÷ 461).
              </>
            )}
          </p>
        </figure>

        <ConfidencePlate />
        <CohortPanel />
        <HardestPanel />
      </div>

      <section className="table-section" aria-labelledby="table-title">
        <div className="table-head">
          <h2 id="table-title">Every verified number, with denominators</h2>
          <p className="fine">
            This table changes with the view above. Showing:{' '}
            <strong>{mode === 'count' ? 'wrong takes' : 'share of takes wrong (derived)'}</strong>.
          </p>
        </div>
        <div className="table-scroll" role="region" aria-label="Evidence table, scrolls sideways" tabIndex={0}>
          <table className="data-table" data-testid="evidence-table">
            <caption>
              Verified TORGO results ({FACTS.speakers} speakers, {FACTS.matching}) — showing{' '}
              {mode === 'count' ? 'wrong takes' : 'share of takes wrong, derived'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Method or speaker</th>
                <th scope="col" className="col-role">Role</th>
                <th scope="col">Of takes</th>
                <th scope="col">{mode === 'count' ? 'Wrong takes' : 'Share wrong (derived)'}</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.name}</th>
                  <td className="col-role">{row.role}</td>
                  <td>{row.of}</td>
                  <td className="num">{mode === 'count' ? row.count : formatSharePct(row.share)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="fine table-note">
          Shares are derived as wrong takes ÷ takes × 100 (for example, 152 ÷ 461 = 33.0%). M04’s
          before-enrollment count is not part of the verified fact card, so it is not shown.
        </p>
        <div className="table-actions">
          <button type="button" className="btn" onClick={handleDownload}>
            Download evidence table (CSV)
          </button>
          <span className="fine">Includes counts, denominators, and derived shares.</span>
        </div>
        {downloaded && !downloadError && (
          <p className="inline-done" role="status">
            <IconCheck /> Downloaded {EVIDENCE_CSV_FILENAME}.
          </p>
        )}
        {downloadError && (
          <p className="inline-error" role="alert">
            {downloadError}
          </p>
        )}
      </section>

      <section className="boundary-box" aria-labelledby="scope-title">
        <h2 id="scope-title">What this test does and does not show</h2>
        <div className="boundary-cols">
          <div>
            <h3>It shows</h3>
            <ul>
              <li>Four methods scored on the same 461 TORGO takes from 6 speakers, cross-session matching.</li>
              <li>Fewer wrong takes with enrollment: 152 vs 176, 13.6% fewer errors (confidence interval 5.3–27.8%).</li>
              <li>Better or equal direction for all 6 speakers, and M04’s count with enrollment: 98 of 201 wrong.</li>
            </ul>
          </div>
          <div>
            <h3>It does not show</h3>
            <ul>
              <li>Per-speaker counts for the five speakers other than M04, or M04’s before-enrollment count.</li>
              <li>Homes, clinics, background noise, spontaneous speech, open conversation, or new speakers.</li>
              <li>Any clinical, diagnostic, or safety outcome.</li>
            </ul>
          </div>
        </div>
        <p>
          Read the full boundaries on <Link to="/limits">Limits &amp; Use</Link>, or see how the four
          methods differ on <Link to="/how-it-works">How It Works</Link>.
        </p>
      </section>
    </div>
  );
}
