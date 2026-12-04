/**
 * Préparation des tests unitaires (#1010, ADR 0212). L'interface se lit dans la langue du
 * navigateur ; celui des tests (jsdom) est réglé en anglais. Les tests de composants vérifient
 * les textes de référence, en français : le navigateur des tests est donc mis en français, comme
 * celui des tests de bout en bout (`playwright.config.ts`). Un test de l'anglais choisit sa
 * langue explicitement (`BROWSER_LANGUAGES`, `I18n.setLocale`).
 */
Object.defineProperty(globalThis.navigator, 'languages', {
  value: ['fr-FR'],
  configurable: true,
});
Object.defineProperty(globalThis.navigator, 'language', { value: 'fr-FR', configurable: true });
