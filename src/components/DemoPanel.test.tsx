import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DemoPanel } from './DemoPanel';
import { DEMO_STORAGE_KEY } from '../lib/sessionStore';

type User = ReturnType<typeof userEvent.setup>;

const stepTab = (title: 'Enroll' | 'Command' | 'Correct') =>
  title === 'Enroll'
    ? screen.getByRole('button', { name: /^Enroll\s*\d of 4 enrolled$/ })
    : title === 'Command'
      ? screen.getByRole('button', { name: /^Command/ })
      : screen.getByRole('button', { name: /^Correct/ });

async function say(user: User, label: string) {
  await user.click(screen.getByRole('button', { name: `Say “${label}” (simulated)` }));
  await waitFor(
    () => {
      expect(screen.queryByRole('button', { name: 'Listening…' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: `Say “${label}” (simulated)` })).toBeEnabled();
    },
    { timeout: 5000 },
  );
}

describe('DemoPanel: Enroll → Command → Correct (simulated)', () => {
  it('starts at step 1 with four simulated takes and a visible "Simulated demo" label', () => {
    render(<DemoPanel />);
    expect(screen.getByRole('heading', { level: 2, name: 'Try the three-step loop' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Step 1 · Choose takes to enroll' })).toBeInTheDocument();
    expect(stepTab('Enroll')).toHaveAttribute('aria-current', 'step');
    expect(stepTab('Enroll')).toHaveAccessibleName(/^Enroll\s*0 of 4 enrolled$/);
    expect(stepTab('Command')).toHaveAccessibleName(/^Command\s*Not tried$/);
    expect(stepTab('Correct')).toHaveAccessibleName(/^Correct\s*Nothing yet$/);
    expect(screen.getByText('Simulated demo')).toBeInTheDocument();

    const takes = screen.getByRole('list', { name: 'Simulated demo takes' });
    expect(within(takes).getAllByRole('listitem')).toHaveLength(4);
    expect(within(takes).getByText('“Lights on”')).toBeInTheDocument();
    expect(within(takes).getByText('“Lights off”')).toBeInTheDocument();
    expect(within(takes).getByText('“Music on”')).toBeInTheDocument();
    expect(within(takes).getByText('“Music off”')).toBeInTheDocument();
    expect(within(takes).getAllByText('Not enrolled')).toHaveLength(4);
    expect(within(takes).getByText('Simulated · 1.1 s · silent')).toBeInTheDocument();
    expect(screen.queryAllByRole('img', { name: /takes enrolled/i })).toHaveLength(0);
    expect(
      screen.getByText(
        /Simulated demo: the takes, waveforms, and recognizer outputs are rule-based fixtures/,
      ),
    ).toBeInTheDocument();
  });

  it('enrolls the 3 suggested takes in one click and moves to Step 2 with coverage labels', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));

    expect(screen.getByRole('heading', { level: 3, name: /Step 2 · Pick a command and say it/ })).toBeInTheDocument();
    expect(stepTab('Enroll')).toHaveAccessibleName(/^Enroll\s*3 of 4 enrolled$/);
    expect(stepTab('Command')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: /^Lights on\s*Covered by Take 01$/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: /^Lights off\s*Covered by Take 02$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Music on\s*Covered by Take 03$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Music off\s*No take enrolled yet$/ })).toBeInTheDocument();
    expect(screen.getByText('Your results will appear here.')).toBeInTheDocument();
    expect(screen.getByText('No microphone. Nothing is recorded.')).toBeInTheDocument();
    expect(window.localStorage.getItem(DEMO_STORAGE_KEY)).toBeTruthy();
  });

  it('shows a recoverable error when Say it is pressed before choosing a command', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));
    await user.click(screen.getByRole('button', { name: 'Say it (simulated)' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Pick a command first, then press Say it.');
    expect(screen.getByText('Your results will appear here.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Music on\s*Covered by Take 03$/ }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Say “Music on” (simulated)' })).toBeEnabled();
    expect(screen.getAllByText('Not tried yet')).toHaveLength(2);
  });

  it('reveals the generic miss first, then the enrolled correction, and marks the try reviewed', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));
    await user.click(screen.getByRole('button', { name: /^Lights on\s*Covered by Take 01$/ }));
    expect(screen.getByRole('button', { name: /^Lights on\s*Covered by Take 01$/ })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Say “Lights on” (simulated)' }));
    // Listening state is announced and the controls are busy (not dead).
    expect(screen.getByRole('button', { name: 'Listening…' })).toBeDisabled();
    expect(screen.getAllByText('Listening…').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /^Lights on\s*Covered by Take 01$/ })).toBeDisabled();

    await waitFor(
      () => expect(screen.getByRole('button', { name: 'Say “Lights on” (simulated)' })).toBeEnabled(),
      { timeout: 5000 },
    );

    const passage = screen.getByRole('group', { name: 'Recognition comparison for “Lights on”' });
    expect(within(passage).getByText('Wrong command')).toBeInTheDocument();
    expect(
      within(passage).getByText('Confident, and wrong. It would run “Lights off” instead.'),
    ).toBeInTheDocument();
    expect(within(passage).getByText('“Lights on”')).toBeInTheDocument();
    expect(within(passage).getByText('Matched your Take 01.')).toBeInTheDocument();
    expect(within(passage).getByRole('img', { name: '3 of 4 demo takes enrolled' })).toBeInTheDocument();

    expect(screen.getByText('No correction needed.')).toBeInTheDocument();
    expect(screen.getByText(/came from your enrollment \(matched your Take 01\)/)).toBeInTheDocument();
    expect(stepTab('Command')).toHaveAccessibleName(/^Command\s*Lights on$/);
    expect(stepTab('Correct')).toHaveAccessibleName(/^Correct\s*Reviewed$/);

    await user.click(screen.getByRole('button', { name: 'Review in Step 3' }));
    expect(screen.getByText('Reviewed · Correct')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'You said “Lights on”.' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'With your enrollment, the demo heard “Lights on” — correct (matched your Take 01). No correction is needed.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId('session-log')).toHaveTextContent('“Lights off” · wrong command');
    expect(screen.getByTestId('session-log')).toHaveTextContent('“Lights on” · correct');
  });

  it('falls back honestly for an uncovered command, then corrects it and recognizes the replay', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));
    await user.click(screen.getByRole('button', { name: /^Music off\s*No take enrolled yet$/ }));
    await say(user, 'Music off');

    const passage = screen.getByRole('group', { name: 'Recognition comparison for “Music off”' });
    expect(within(passage).getAllByText('Not a command')).toHaveLength(2);
    expect(within(passage).getAllByText('“Move off”')).toHaveLength(2);
    expect(
      within(passage).getByText('Unsure. Not one of your commands. No action is taken.'),
    ).toBeInTheDocument();
    expect(
      within(passage).getByText('No take for this command yet, so it still hears nothing usable.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/This result needs your correction\./)).toBeInTheDocument();
    expect(stepTab('Correct')).toHaveAccessibleName(/^Correct\s*1 to correct$/);

    await user.click(screen.getByRole('button', { name: 'Review and correct' }));
    expect(screen.getByRole('heading', { level: 3, name: /Step 3 · Review the result and correct it/ })).toBeInTheDocument();
    expect(screen.getByText('Needs your correction')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'You said “Music off”.' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'With your enrollment, the demo heard “Move off” — not one of your commands. No action is taken, and it needs your correction.',
      ),
    ).toBeInTheDocument();

    // The radio group starts on the command tried in Step 2.
    expect(screen.getByRole('group', { name: 'Which command did you mean?' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Music off' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Lights on' })).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Save correction' }));
    expect(screen.getByText('Correction saved')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 4, name: /correction take for “Music off”/ }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Say “Music off” again' }));
    await waitFor(() => expect(screen.getByText('Reviewed · Correct')).toBeInTheDocument(), {
      timeout: 5000,
    });
    expect(
      screen.getByText(
        'With your enrollment and your saved correction, the demo heard “Music off” — correct. No further correction is needed.',
      ),
    ).toBeInTheDocument();

    const log = screen.getByTestId('session-log');
    expect(within(log).getAllByRole('row')).toHaveLength(3); // header + 2 tries (fallback, then replay)
    expect(within(log).getByText('Correction saved · replay next')).toBeInTheDocument();
    expect(within(log).getByText('Marked as “Music off”')).toBeInTheDocument();
    expect(within(log).getAllByText('Reviewed · correct')).toHaveLength(1);
    const logRows = within(log).getAllByRole('row');
    expect(logRows[1]).toHaveTextContent('“Music off”');
    expect(logRows[1]).toHaveTextContent('“Move off” · not a command (no personal take)');
    expect(logRows[2]).toHaveTextContent('“Music off” · correct');
    expect(logRows[2]).toHaveTextContent('Reviewed · correct');
  });

  it('lets the user mark a different command as what they meant', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));
    await user.click(screen.getByRole('button', { name: /^Music off\s*No take enrolled yet$/ }));
    await say(user, 'Music off');
    await user.click(screen.getByRole('button', { name: 'Review and correct' }));

    await user.click(screen.getByRole('radio', { name: 'Lights off' }));
    expect(screen.getByRole('radio', { name: 'Lights off' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Music off' })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Save correction' }));

    expect(screen.getByRole('button', { name: 'Say “Lights off” again' })).toBeInTheDocument();
    expect(screen.getByTestId('session-log')).toHaveTextContent('Marked as “Lights off”');

    await user.click(screen.getByRole('button', { name: 'Say “Lights off” again' }));
    await waitFor(() => expect(screen.getByText('Reviewed · Correct')).toBeInTheDocument(), {
      timeout: 5000,
    });
    expect(
      screen.getByText(
        'With your enrollment, the demo heard “Lights off” — correct (matched your Take 02). No correction is needed.',
      ),
    ).toBeInTheDocument();
  });

  it('says when the generic recognizer already gets a command right, without enrolling a take', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    // Enroll only Take 04 (Music off) with the individual button.
    await user.click(screen.getByRole('button', { name: 'Enroll Take 04' }));
    expect(stepTab('Enroll')).toHaveAccessibleName(/^Enroll\s*1 of 4 enrolled$/);
    expect(screen.getByText('Enrolled')).toBeInTheDocument();

    await user.click(stepTab('Command'));
    expect(screen.getByRole('button', { name: /^Music off\s*Covered by Take 04$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Music on\s*No take enrolled yet$/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Music on\s*No take enrolled yet$/ }));
    await say(user, 'Music on');

    const passage = screen.getByRole('group', { name: 'Recognition comparison for “Music on”' });
    expect(
      within(passage).getByText('Confident. Already understood without enrollment.'),
    ).toBeInTheDocument();
    expect(
      within(passage).getByText('Already right without a personal take. No enrollment needed for this one.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'The generic recognizer already hears “Music on” correctly, so no personal take is needed for this one.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('No correction needed.')).toBeInTheDocument();
    expect(stepTab('Correct')).toHaveAccessibleName(/^Correct\s*Reviewed$/);

    await user.click(stepTab('Correct'));
    expect(
      screen.getByText(
        'The generic recognizer already heard “Music on” correctly, and no personal take was enrolled. No correction is needed for this command.',
      ),
    ).toBeInTheDocument();
  });

  it('teaches the next action when Step 3 has nothing to review, and offers to enroll a missing take', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    await user.click(stepTab('Correct'));
    expect(screen.getByText('Nothing to review yet.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to Step 2: Command' }));
    expect(screen.getByRole('heading', { level: 3, name: /Step 2/ })).toBeInTheDocument();

    await user.click(stepTab('Enroll'));
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));
    await user.click(screen.getByRole('button', { name: /^Music off\s*No take enrolled yet$/ }));
    await say(user, 'Music off');
    await user.click(screen.getByRole('button', { name: 'Enroll a take for “Music off”' }));

    expect(screen.getByRole('heading', { level: 3, name: /Step 1/ })).toBeInTheDocument();
    expect(stepTab('Enroll')).toHaveAccessibleName(/^Enroll\s*4 of 4 enrolled$/);
    const take4Card = screen.getByText('Take 04').closest('li')!;
    expect(within(take4Card).getByText('Enrolled')).toBeInTheDocument();
    expect(within(take4Card).getByRole('button', { name: 'Remove Take 04' })).toBeInTheDocument();

    await user.click(stepTab('Command'));
    expect(screen.getByRole('button', { name: /^Music off\s*Covered by Take 04$/ })).toBeInTheDocument();
  });

  it('restores enrolled takes, the current result, and the log after a remount', async () => {
    const user = userEvent.setup();
    const first = render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));
    await user.click(screen.getByRole('button', { name: /^Lights on\s*Covered by Take 01$/ }));
    await say(user, 'Lights on');
    first.unmount();

    render(<DemoPanel />);
    expect(stepTab('Enroll')).toHaveAccessibleName(/^Enroll\s*3 of 4 enrolled$/);
    await user.click(stepTab('Correct'));
    expect(screen.getByText('Reviewed · Correct')).toBeInTheDocument();
    expect(screen.getByTestId('session-log')).toHaveTextContent('“Lights on”');

    await user.click(stepTab('Command'));
    expect(screen.getByRole('button', { name: /^Lights on\s*Covered by Take 01$/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Matched your Take 01.')).toBeInTheDocument();
  });

  it('asks before resetting, keeps state on cancel, and clears everything on confirm', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));
    await user.click(screen.getByRole('button', { name: /^Music on\s*Covered by Take 03$/ }));
    await say(user, 'Music on');

    await user.click(screen.getByRole('button', { name: 'Reset demo' }));
    expect(screen.getByRole('group', { name: 'Confirm reset' })).toHaveTextContent(
      'Reset the simulated demo? Enrolled takes, corrections, and the session log will be cleared.',
    );
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('group', { name: 'Confirm reset' })).not.toBeInTheDocument();
    expect(stepTab('Enroll')).toHaveAccessibleName(/^Enroll\s*3 of 4 enrolled$/);

    await user.click(screen.getByRole('button', { name: 'Reset demo' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset demo' }));
    expect(screen.getByRole('heading', { level: 3, name: /Step 1/ })).toBeInTheDocument();
    expect(stepTab('Enroll')).toHaveAccessibleName(/^Enroll\s*0 of 4 enrolled$/);
    expect(stepTab('Command')).toHaveAccessibleName(/^Command\s*Not tried$/);
    expect(stepTab('Correct')).toHaveAccessibleName(/^Correct\s*Nothing yet$/);
    expect(window.localStorage.getItem(DEMO_STORAGE_KEY)).toBeNull();
  });

  it('reports a blocked download, then downloads real session notes when the browser allows it', async () => {
    const user = userEvent.setup();
    render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));
    await user.click(screen.getByRole('button', { name: /^Lights on\s*Covered by Take 01$/ }));
    await say(user, 'Lights on');
    await user.click(stepTab('Correct'));

    // jsdom has no URL.createObjectURL: the UI must explain the failure and keep the log visible.
    await user.click(screen.getByRole('button', { name: 'Download session notes (.txt)' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Your browser blocked the download. You can still read the session log below.',
    );
    expect(screen.getByTestId('session-log')).toBeInTheDocument();

    const create = vi.fn((_blob: Blob) => 'blob:session-notes');
    const revoke = vi.fn((_url: string) => undefined);
    Object.defineProperty(URL, 'createObjectURL', { value: create, configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revoke, configurable: true, writable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    try {
      await user.click(screen.getByRole('button', { name: 'Download session notes (.txt)' }));
      expect(create).toHaveBeenCalledTimes(1);
      const blob = create.mock.calls[0][0];
      expect(blob.type).toBe('text/plain;charset=utf-8');
      const text = await blob.text();
      expect(text).toContain('MY VOICE, MY COMMANDS — SIMULATED DEMO SESSION NOTES');
      expect(text).toContain('#1 — You said “Lights on”');
      expect(text).toContain('VERIFIED PROTOTYPE RESULT (separate from this demo; not produced by it)');
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    } finally {
      delete (URL as unknown as { createObjectURL?: unknown }).createObjectURL;
      delete (URL as unknown as { revokeObjectURL?: unknown }).revokeObjectURL;
    }
  });

  it('tells the user when the browser refuses to save progress, and the demo still works', async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    render(<DemoPanel />);
    await user.click(screen.getByRole('button', { name: 'Enroll 3 suggested takes' }));

    expect(screen.getByText(/did not let the demo save progress/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: /Step 2/ })).toBeInTheDocument();
    expect(stepTab('Enroll')).toHaveAccessibleName(/^Enroll\s*3 of 4 enrolled$/);
    setItem.mockRestore();
  });
});
