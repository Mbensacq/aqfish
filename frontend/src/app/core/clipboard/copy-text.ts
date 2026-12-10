/** Délai au-delà duquel la copie dans le presse-papiers est tenue pour refusée (#426). */
export const CLIPBOARD_TIMEOUT_MS = 1500;

/**
 * Copie `text` dans le presse-papiers de `win` ; `false` si refusé, absent ou sans réponse
 * avant `CLIPBOARD_TIMEOUT_MS`. Ne lève jamais. Partagé par le lien de partage (#426) et le
 * lien d'un scénario (#1119).
 */
export async function copyText(win: Window, text: string): Promise<boolean> {
  const clipboard = win.navigator.clipboard as Clipboard | undefined;
  if (!clipboard || typeof clipboard.writeText !== 'function') {
    return false;
  }
  let timer = 0;
  const timeout = new Promise<boolean>((resolve) => {
    timer = win.setTimeout(() => resolve(false), CLIPBOARD_TIMEOUT_MS);
  });
  try {
    return await Promise.race([clipboard.writeText(text).then(() => true), timeout]);
  } catch {
    return false;
  } finally {
    win.clearTimeout(timer);
  }
}
