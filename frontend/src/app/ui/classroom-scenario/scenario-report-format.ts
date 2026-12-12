import type { Locale } from '../../core/i18n/i18n';

/**
 * Nombre écrit avec `digits` chiffres après la virgule, selon la langue (non fini : 0). Partagé
 * par le bilan (#1134), sa courbe (#1148) et les textes des consignes.
 */
export function formatReportNumber(value: number, digits: number, locale: Locale): string {
  const finite = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  }).format(finite + 0);
}
