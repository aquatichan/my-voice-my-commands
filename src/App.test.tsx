import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from './App';

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('App shell and routing', () => {
  it('renders the home decision page with one h1, the proof, and the three-step demo above the fold', () => {
    renderApp('/');
    expect(document.title).toBe('Try it · My Voice, My Commands');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Voice control that learns your voice.');
    expect(screen.getByText(/For people with dysarthria and their caregivers/)).toBeInTheDocument();

    const proof = screen.getByRole('group', { name: 'Proven result from the TORGO prototype test' });
    expect(proof).toHaveTextContent('152');
    expect(proof).toHaveTextContent("Whisper + the speaker’s own recordings");
    expect(proof).toHaveTextContent('176');
    expect(proof).toHaveTextContent('Whisper small.en alone');
    expect(proof).toHaveTextContent('13.6% fewer errors than Whisper small.en alone (confidence interval 5.3–27.8%)');
    expect(proof).toHaveTextContent('among 461 TORGO takes from 6 speakers with dysarthria');
    expect(proof).toHaveTextContent('Better or equal for all 6 speakers.');

    expect(screen.getByTestId('demo-panel')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enroll 3 suggested takes' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('exposes landmarks, a skip link, and current-page navigation', () => {
    const { container } = renderApp('/');
    expect(container.querySelector('.skip-link')).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Main' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Try it', 'Every Speaker', 'How It Works', 'Limits & Use']);
    expect(within(nav).getByRole('link', { name: 'Try it' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Every Speaker' })).not.toHaveAttribute('aria-current');
  });

  it('navigates between the four views and keeps exactly one h1 per view', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const nav = screen.getByRole('navigation', { name: 'Main' });

    await user.click(within(nav).getByRole('link', { name: 'Every Speaker' }));
    expect(document.title).toBe('Every Speaker · My Voice, My Commands');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('152 wrong with enrollment. 176 wrong without it.');
    expect(within(nav).getByRole('link', { name: 'Every Speaker' })).toHaveAttribute('aria-current', 'page');

    await user.click(within(nav).getByRole('link', { name: 'How It Works' }));
    expect(document.title).toBe('How It Works · My Voice, My Commands');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Templates alone were not enough/);

    await user.click(within(nav).getByRole('link', { name: 'Limits & Use' }));
    expect(document.title).toBe('Limits & Responsible Use · My Voice, My Commands');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('What this result does not prove.');

    await user.click(within(nav).getByRole('link', { name: 'Try it' }));
    expect(document.title).toBe('Try it · My Voice, My Commands');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('shows a designed not-found page with a way back for unknown routes', () => {
    renderApp('/not-a-page');
    expect(document.title).toBe('Page not found · My Voice, My Commands');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('That page isn’t here.');
    expect(screen.getAllByRole('link', { name: /Try it — the three-step demo/ })).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Try it — the three-step demo/ })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /Every Speaker — the evidence/ })).toHaveAttribute('href', '/speakers');
  });

  it.each([
    ['/speakers', 'Every Speaker · My Voice, My Commands'],
    ['/how-it-works', 'How It Works · My Voice, My Commands'],
    ['/limits', 'Limits & Responsible Use · My Voice, My Commands'],
  ])('deep-links directly to %s', (path, title) => {
    renderApp(path);
    expect(document.title).toBe(title);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});
