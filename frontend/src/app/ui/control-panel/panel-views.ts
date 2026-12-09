import type { CareMode } from '../../sim/care-mode';
import type { EnvironmentId } from '../../sim/environment';
import type { QuarantineView } from '../../sim/quarantine';
import { decorCatalog, speciesCatalog, type CatalogEntry } from '../../sim/species-catalog';
import type { TreatmentKind } from '../../sim/treatment';
import { sideEffectWarningIn } from '../advice-texts/advice-texts';
import type { Translate } from '../i18n/i18n';
import { treatmentSourceLabel } from '../treatment-texts/treatment-texts';

/**
 * Vues partagées par le panneau « Réglages » et ses sections (#697) : fonctions pures, pour
 * que deux sections qui affichent la même chose ne la calculent pas chacune à sa façon.
 */

/**
 * Nom d'un environnement, tel que l'affichent les listes du panneau, dans la langue de `t`
 * (#1101) ; en français, celui de `sim/environment.ts`.
 */
export function environmentName(t: Translate, id: EnvironmentId): string {
  return t(`environment.${id}`);
}

/**
 * Catalogue des espèces de l'environnement affiché (#88, #189), dans l'ordre de
 * `Environment.species` ; en mode décor (#278), le catalogue complet.
 */
export function panelCatalog(
  environment: EnvironmentId,
  careMode: CareMode,
): readonly CatalogEntry[] {
  return careMode === 'decor' ? decorCatalog(environment) : speciesCatalog(environment);
}

/** Groupe « Quarantaine » de la liste des bacs (#547) : dès qu'un bac posé existe. */
export function isQuarantineShown(careMode: CareMode, quarantine: QuarantineView): boolean {
  return careMode !== 'decor' && quarantine.tanks.length > 0;
}

/**
 * Infobulle d'un geste de soin, description accessible du bouton (lue au focus, avant le
 * geste) : sa source, dans la langue de l'interface (#1048), puis les effets secondaires du
 * produit (#549), elles aussi dans la langue de l'interface (#1093).
 */
export function treatmentTitle(t: Translate, kind: TreatmentKind): string {
  const warning = kind === 'chaleur' ? null : sideEffectWarningIn(t, kind);
  const source = treatmentSourceLabel(t, kind);
  return warning === null ? source : `${source} ${warning}`;
}

/**
 * Nombre lu dans une valeur de formulaire (curseur, champ) ; une chaîne vide ou blanche donne
 * `NaN` (et non 0, comme le ferait `Number('')`).
 */
export function formNumber(value: string | number): number {
  return typeof value === 'string' && value.trim() === '' ? Number.NaN : Number(value);
}
