import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { SpeakersPage } from './SpeakersPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <SpeakersPage />
    </MemoryRouter>,
  );
}

describe('Every Speaker page', () => {
  it('leads with ours-first comparison and exact denominators', () => {
    renderPage();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      '152 wrong with enrollment. 176 wrong without it.',
    );
    expect(screen.getByText(/TORGO · 6 speakers · 461 takes · cross-session matching/)).toBeInTheDocument();

    const chart = screen.getByTestId('method-chart');
    const bars = within(chart).getAllByRole('listitem');
    expect(bars).toHaveLength(4);
    expect(bars[0]).toHaveTextContent("Whisper + speaker's own recordings");
    expect(bars[0]).toHaveTextContent('Our approach');
    expect(bars[0]).toHaveTextContent('152 wrong');
    expect(bars[1]).toHaveTextContent('Whisper small.en alone (word-list constrained)');
    expect(bars[1]).toHaveTextContent('Baseline');
    expect(bars[1]).toHaveTextContent('176 wrong');
    expect(bars[2]).toHaveTextContent('WavLM templates');
    expect(bars[2]).toHaveTextContent('278 wrong');
    expect(bars[3]).toHaveTextContent('Template matching alone');
    expect(bars[3]).toHaveTextContent('330 wrong');

    const annotation = screen.getByTestId('chart-annotation');
    expect(annotation).toHaveTextContent('Our approach vs baseline: 152 vs 176 wrong');
    expect(annotation).toHaveTextContent('24 fewer wrong takes');
    expect(annotation).toHaveTextContent('13.6% fewer errors than Whisper small.en alone (confidence interval 5.3–27.8%)');

    // Zero-based scale ending at all 461 takes.
    expect(screen.getByText('461 takes')).toBeInTheDocument();
    expect(screen.getByText('Axis: wrong takes, 0 to 461')).toBeInTheDocument();
    expect(screen.getByText('Wrong takes', { selector: '.toggle-btn' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('toggles every value, label, annotation, and table cell to derived shares together', async () => {
    const user = userEvent.setup();
    renderPage();

    const table = screen.getByTestId('evidence-table');
    expect(within(table).getByRole('columnheader', { name: 'Wrong takes' })).toBeInTheDocument();
    let dataRows = within(table).getAllByRole('row').slice(1);
    expect(dataRows).toHaveLength(5);
    expect(dataRows.map((row) => within(row).getByRole('rowheader').textContent)).toEqual([
      "Whisper + speaker's own recordings",
      'Whisper small.en alone (word-list constrained)',
      'WavLM templates',
      'Template matching alone',
      "M04 with the speaker's own recordings (hardest speaker)",
    ]);
    expect(dataRows.map((row) => row.querySelector('td.num')?.textContent)).toEqual(['152', '176', '278', '330', '98']);
    expect(dataRows.map((row) => within(row).getAllByRole('cell')[1].textContent)).toEqual(['461', '461', '461', '461', '201']);

    await user.click(screen.getByRole('button', { name: 'Share of takes wrong' }));
    expect(screen.getByRole('button', { name: 'Share of takes wrong' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Wrong takes' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('heading', { level: 2, name: /smallest share wrong/ })).toBeInTheDocument();
    expect(screen.getByTestId('bar-ours')).toHaveTextContent('33.0%');
    expect(screen.getByTestId('bar-whisper')).toHaveTextContent('38.2%');
    expect(screen.getByTestId('bar-wavlm')).toHaveTextContent('60.3%');
    expect(screen.getByTestId('bar-template')).toHaveTextContent('71.6%');
    expect(screen.getByTestId('bar-ours')).not.toHaveTextContent('152 wrong');
    expect(screen.getByTestId('chart-annotation')).toHaveTextContent('33.0% vs 38.2% of the 461 takes wrong');
    expect(screen.getByTestId('chart-annotation')).toHaveTextContent('5.2 percentage points lower');
    expect(screen.getByText('Axis: share of the 461 takes wrong, 0% to 100% (derived)')).toBeInTheDocument();

    expect(within(table).getByRole('columnheader', { name: 'Share wrong (derived)' })).toBeInTheDocument();
    expect(within(table).queryByRole('columnheader', { name: 'Wrong takes' })).not.toBeInTheDocument();
    dataRows = within(table).getAllByRole('row').slice(1);
    expect(dataRows.map((row) => row.querySelector('td.num')?.textContent)).toEqual([
      '33.0%',
      '38.2%',
      '60.3%',
      '71.6%',
      '48.8%',
    ]);
    expect(table).toHaveTextContent('showing share of takes wrong, derived');

    await user.click(screen.getByRole('button', { name: 'Wrong takes' }));
    expect(screen.getByTestId('bar-ours')).toHaveTextContent('152 wrong');
    expect(within(table).getByRole('columnheader', { name: 'Wrong takes' })).toBeInTheDocument();
    expect(within(table).getAllByRole('row')[1].querySelector('td.num')?.textContent).toBe('152');
  });

  it('shows the confidence interval 5.3–27.8% without claiming a confidence level', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 2, name: '13.6% fewer errors than Whisper small.en alone' })).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Confidence interval from 5.3% to 27.8% fewer errors than Whisper small.en alone, with a point estimate of 13.6%. Zero percent means no difference.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/The whole interval sits above 0%: even the cautious end is 5.3% fewer errors than Whisper small.en alone\./)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/95\s*%/);
  });

  it('shows all six speakers as better or equal and M04 at 98 of 201 without inventing other values', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 2, name: 'All 6 speakers: better or equal' })).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Six of six speakers were better or equal with enrollment than with Whisper small.en alone.' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Counts for the other 5 speakers are not in this workspace, so they are not shown or estimated\./)).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { level: 2, name: 'M04: 98 of 201 takes still wrong with enrollment' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'M04 with enrollment: 98 of 201 takes wrong, 103 right.' })).toBeInTheDocument();
    expect(screen.getByText(/still wrong on nearly half of these takes/)).toBeInTheDocument();
    expect(screen.getByText(/M04’s before-enrollment count is not in the verified fact card, so it is not shown\./)).toBeInTheDocument();

    // No invented speaker identifiers: only M04 is named.
    const body = document.body.textContent ?? '';
    expect(body).not.toMatch(/\b(M0[1235]|F0\d|S0\d)\b/);
    expect(body).not.toMatch(/Speaker [1-6]/);
  });

  it('exports the evidence CSV and explains a blocked download', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Download evidence table (CSV)' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Your browser blocked the download. The full evidence table is shown above.',
    );

    const create = vi.fn((_blob: Blob) => 'blob:evidence');
    const revoke = vi.fn((_url: string) => undefined);
    Object.defineProperty(URL, 'createObjectURL', { value: create, configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revoke, configurable: true, writable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    try {
      await user.click(screen.getByRole('button', { name: 'Download evidence table (CSV)' }));
      expect(create).toHaveBeenCalledTimes(1);
      const blob = create.mock.calls[0][0];
      expect(blob.type).toBe('text/csv;charset=utf-8');
      const text = await blob.text();
      expect(text).toContain('Whisper + speaker\'s own recordings,152,461,33.0,Our approach');
      expect(text).toContain('Whisper small.en alone (word-list constrained),176,461,38.2,Baseline');
      expect(text).toContain("M04 with the speaker's own recordings (hardest speaker),98,201,48.8,Hardest speaker");
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(await screen.findByText(/Downloaded my-voice-my-commands-torgo-evidence\.csv/)).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    } finally {
      delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
      delete (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL;
    }
  });
});
