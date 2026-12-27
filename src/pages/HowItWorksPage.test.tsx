import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { HowItWorksPage } from './HowItWorksPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <HowItWorksPage />
    </MemoryRouter>,
  );
}

describe('How It Works page', () => {
  it('explains the mechanism, the ablations, and the evidence-to-demo boundary', () => {
    const { container } = renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Enrollment teaches a strong recognizer your voice. Templates alone were not enough.',
    );

    const mechanism = screen.getByRole('figure', { name: 'How enrollment changes one command' });
    expect(within(mechanism).getByRole('heading', { level: 3, name: 'Say a command' })).toBeInTheDocument();
    expect(within(mechanism).getByRole('heading', { level: 3, name: 'Whisper small.en listens' })).toBeInTheDocument();
    expect(within(mechanism).getByRole('heading', { level: 3, name: 'Your recordings guide the pick' })).toBeInTheDocument();
    expect(within(mechanism).getByRole('heading', { level: 3, name: 'Recognized command or wrong take' })).toBeInTheDocument();
    expect(within(mechanism).getByRole('img', { name: 'Example profile: 3 of 4 takes enrolled' })).toBeInTheDocument();
    expect(within(mechanism).getByText(/does not claim a specific fusion method/)).toBeInTheDocument();

    const pageText = container.textContent ?? '';
    expect(pageText).toContain('Whisper + the speaker’s own recordings made 152 wrong among 461 TORGO takes. Whisper small.en alone made 176. Template matching alone made 330, and WavLM templates made 278.');
    expect(pageText).toContain('both template methods stayed far behind Whisper small.en alone (176 wrong)');

    const runsTable = screen.getByRole('table', { name: /Offline evaluation, browser demo, and what is not in this project/ });
    expect(within(runsTable).getByRole('rowheader', { name: 'Offline prototype test (before this build)' })).toBeInTheDocument();
    expect(within(runsTable).getByRole('rowheader', { name: 'This browser demo (home page)' })).toBeInTheDocument();
    expect(within(runsTable).getByRole('rowheader', { name: 'Not in this project' })).toBeInTheDocument();
    expect(runsTable).toHaveTextContent('No speech model, no microphone, no TORGO audio, no data sent anywhere.');
    expect(runsTable).toHaveTextContent('Not rerun, retrained, or rescored by this site.');
  });

  it('switches method panels by click and by keyboard, putting ours first', async () => {
    const user = userEvent.setup();
    renderPage();

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Whisper + own recordings152 wrong',
      'Whisper alone176 wrong',
      'WavLM templates278 wrong',
      'Templates alone330 wrong',
    ]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');

    const oursPanel = screen.getByRole('tabpanel', { name: /Whisper \+ own recordings/ });
    expect(oursPanel).toHaveTextContent("Whisper + the speaker's own recordings");
    expect(oursPanel).toHaveTextContent('33.0% of the 461 takes were wrong (derived: 152 ÷ 461).');
    expect(oursPanel).toHaveTextContent('13.6% fewer errors, confidence interval 5.3–27.8%');
    expect(oursPanel).toHaveTextContent('M04, still had 98 wrong of 201 takes');

    await user.click(tabs[2]);
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tabpanel', { name: /WavLM templates/ })).toHaveTextContent(
      '60.3% of the 461 takes were wrong (derived: 278 ÷ 461).',
    );
    expect(screen.getByRole('tabpanel', { name: /WavLM templates/ })).toHaveTextContent(
      'Better than raw templates (278 wrong instead of 330)',
    );
    expect(oursPanel).not.toBeVisible();

    // Keyboard: arrow keys move and activate, Home/End jump.
    tabs[2].focus();
    await user.keyboard('{ArrowRight}');
    expect(tabs[3]).toHaveFocus();
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: /Templates alone/ })).toHaveTextContent('330 wrong of 461');
    await user.keyboard('{ArrowRight}');
    expect(tabs[0]).toHaveFocus();
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(tabs[3]).toHaveFocus();
    await user.keyboard('{Home}');
    expect(tabs[0]).toHaveFocus();
    await user.keyboard('{End}');
    expect(tabs[3]).toHaveFocus();
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');
  });

  it('links to the demo and the evidence', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Try the three-step demo' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'See the evidence: 152 vs 176' })).toHaveAttribute('href', '/speakers');
  });
});
