import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LimitsPage } from './LimitsPage';
import { INITIAL_DEMO_STATE, demoReducer } from '../lib/demoEngine';
import { DEMO_STORAGE_KEY, saveDemoState } from '../lib/sessionStore';

function renderPage() {
  return render(
    <MemoryRouter>
      <LimitsPage />
    </MemoryRouter>,
  );
}

describe('Limits & Responsible Use page', () => {
  it('states the boundary plainly, including M04 and TORGO terms', () => {
    const { container } = renderPage();
    const pageText = container.textContent ?? '';
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('What this result does not prove.');

    expect(screen.getByRole('heading', { level: 2, name: 'A small, scripted test.' })).toBeInTheDocument();
    expect(screen.getByText(/6 speakers and 461 takes: all scripted words or commands, recorded under quiet-room dataset conditions, with cross-session matching\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'The hardest speaker was still wrong on nearly half the takes.' })).toBeInTheDocument();
    expect(pageText).toContain('M04 had 98 wrong of 201 takes with personalization (48.8%, derived).');
    expect(screen.getByText(/This is not a medical device and makes no diagnostic, therapeutic, or health claim\./)).toBeInTheDocument();
    expect(screen.getByText(/We do not claim that personalization is new\. Apple, Google, and others ship personal speech features\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'TORGO and its license.' })).toBeInTheDocument();
    expect(screen.getByText(/released for academic, non-profit research use\. We credit the TORGO team and do not imply commercial rights\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'If you enroll a voice, consent comes first.' })).toBeInTheDocument();
    expect(screen.getByText(/If someone cannot express consent, pause and get appropriate support; do not enroll their voice on their behalf\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Before this could be used for real' })).toBeInTheDocument();
    expect(screen.getByText('Future validation — none of this is done yet.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'What you can do now' })).toBeInTheDocument();
  });

  it('reports what the demo stores, then deletes it on request', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByTestId('storage-readout')).toHaveTextContent(
      'Nothing is saved for the demo in this browser right now.',
    );
    expect(screen.getByRole('button', { name: 'Delete saved demo data' })).toBeDisabled();

    let state = demoReducer(INITIAL_DEMO_STATE, { type: 'enrollSuggested' });
    state = demoReducer(state, { type: 'recordAttempt', commandId: 'lights_on' });
    expect(saveDemoState(window.localStorage, state)).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Check again' }));
    const readout = screen.getByTestId('storage-readout');
    expect(readout).toHaveTextContent('Saved in this browser: 3 of 4 takes enrolled, 1 try in the session log');
    expect(readout).toHaveTextContent(DEMO_STORAGE_KEY);
    expect(screen.getByRole('status')).toHaveTextContent('Checked this browser’s storage. Saved demo data is listed above.');

    const deleteButton = screen.getByRole('button', { name: 'Delete saved demo data' });
    expect(deleteButton).toBeEnabled();
    await user.click(deleteButton);
    expect(readout).toHaveTextContent('Nothing is saved for the demo in this browser right now.');
    expect(window.localStorage.getItem(DEMO_STORAGE_KEY)).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Saved demo data deleted from this browser.');
    expect(screen.getByRole('button', { name: 'Delete saved demo data' })).toBeDisabled();
  });

  it('explains unreadable saved data instead of crashing', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(DEMO_STORAGE_KEY, '{broken');
    renderPage();
    const readout = screen.getByTestId('storage-readout');
    expect(readout).toHaveTextContent('but it could not be read. Delete it to start clean.');
    expect(screen.getByRole('button', { name: 'Delete saved demo data' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Delete saved demo data' }));
    expect(readout).toHaveTextContent('Nothing is saved for the demo in this browser right now.');
  });

  it('links back to the demo and the evidence', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Try the three-step demo' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'See the hardest speaker on Every Speaker' })).toHaveAttribute('href', '/speakers');
  });
});
