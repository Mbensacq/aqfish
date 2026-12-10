import { afterEach, describe, expect, it, vi } from 'vitest';

import { CLIPBOARD_TIMEOUT_MS, copyText } from './copy-text';

/** Fenêtre minimale : presse-papiers donné, minuteries réelles (ou simulées par vitest). */
function fakeWindow(clipboard: unknown): Window {
  return {
    navigator: { clipboard },
    setTimeout: (handler: () => void, ms: number) => setTimeout(handler, ms),
    clearTimeout: (id: number) => clearTimeout(id),
  } as unknown as Window;
}

describe('copyText', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('copie le texte et renvoie vrai', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    await expect(copyText(fakeWindow({ writeText }), 'abc')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('abc');
  });

  it('sans presse-papiers : faux', async () => {
    await expect(copyText(fakeWindow(undefined), 'abc')).resolves.toBe(false);
    await expect(copyText(fakeWindow({}), 'abc')).resolves.toBe(false);
  });

  it('copie refusée : faux, sans lever', async () => {
    const writeText = () => Promise.reject(new Error('refusé'));
    await expect(copyText(fakeWindow({ writeText }), 'abc')).resolves.toBe(false);
  });

  it('sans réponse : faux après le délai', async () => {
    vi.useFakeTimers();
    const writeText = () => new Promise<void>(() => undefined);
    const copied = copyText(fakeWindow({ writeText }), 'abc');
    await vi.advanceTimersByTimeAsync(CLIPBOARD_TIMEOUT_MS);
    await expect(copied).resolves.toBe(false);
  });
});
