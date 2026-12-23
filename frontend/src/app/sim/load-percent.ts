/**
 * Pourcentage entier d'occupation d'un bac (#1341) : arrondi au plus proche, mais au-delà de la
 * capacité (`ratio > 1`) jamais moins de 101 %, pour ne pas annoncer « 100 % » sur un bac compté
 * trop plein (#1320, #1331). Seule implémentation de la règle, partagée par le texte d'achat
 * (`purchase-text.ts`) et la ligne de capacité (`tank-capacity-limits.ts`).
 */
export function loadPercent(ratio: number): number {
  const rounded = Math.round(ratio * 100);
  return ratio > 1 ? Math.max(101, rounded) : rounded;
}
