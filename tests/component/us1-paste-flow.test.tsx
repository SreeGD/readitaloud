import { describe, it, expect, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/app/App';
import { FakeSpeechEngine } from '../../src/engine/speech/fake-speech-engine';

// US1 acceptance flow (contracts/ui-contracts.md) with a deterministic engine.
describe('US1 — paste text and read aloud', () => {
  beforeEach(() => localStorage.clear());

  async function loadText(user: ReturnType<typeof userEvent.setup>, text: string) {
    await user.click(screen.getByRole('tab', { name: /paste text/i }));
    await user.type(screen.getByLabelText(/text to read aloud/i), text);
    await user.click(screen.getByRole('button', { name: /load text/i }));
  }

  it('loads pasted text into the reader as segments', async () => {
    const user = userEvent.setup();
    render(<App engineOverride={new FakeSpeechEngine()} />);
    await loadText(user, 'First sentence. Second sentence.');

    const reader = screen.getByLabelText('Reader');
    expect(within(reader).getByText(/First sentence\./)).toBeInTheDocument();
    expect(within(reader).getByText(/Second sentence\./)).toBeInTheDocument();
  });

  it('plays, highlights the active segment, and hands text to the engine', async () => {
    const engine = new FakeSpeechEngine();
    const user = userEvent.setup();
    render(<App engineOverride={engine} />);
    await loadText(user, 'Alpha one. Beta two.');

    await user.click(screen.getByRole('button', { name: /^▶ Play/i }));

    await waitFor(() => expect(engine.spoken.at(-1)?.text).toBe('Alpha one.'));
    const active = document.querySelector('.segment--active');
    expect(active?.textContent).toContain('Alpha one.');
  });

  it('changes speed live and passes the new rate to the engine', async () => {
    const engine = new FakeSpeechEngine();
    const user = userEvent.setup();
    render(<App engineOverride={engine} />);
    await loadText(user, 'Alpha one. Beta two.');
    await user.click(screen.getByRole('button', { name: /^▶ Play/i }));

    fireEvent.change(screen.getByLabelText('Reading speed'), { target: { value: '1.5' } });

    await waitFor(() => expect(engine.spoken.at(-1)?.rate).toBeCloseTo(1.5));
  });

  it('shows the no-voices notice and disables Play when audio is unavailable', async () => {
    const user = userEvent.setup();
    render(<App engineOverride={new FakeSpeechEngine([])} />);
    await loadText(user, 'Some text.');

    expect(screen.getByRole('note')).toHaveTextContent(/reading aloud is unavailable/i);
    expect(screen.getByRole('button', { name: /^▶ Play/i })).toBeDisabled();
  });
});
