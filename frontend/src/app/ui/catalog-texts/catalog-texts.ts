import type { MixWarning } from '../../sim/compatibility';
import type { PlantSpeciesId } from '../../sim/plant-species';
import type { SpeciesId } from '../../sim/species';
import { SPECIES_LABELS, type SpeciesLabels } from '../../sim/species-catalog';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Libellés d'espèces, mélanges déconseillés et noms de plantes dans la langue de l'interface
 * (#1071, ADR 0212) : `SPECIES_LABELS` et `mixWarningText` de `sim/species-catalog.ts`, noms de
 * `sim/plant-species-data.ts`, recomposés avec les clés `catalogText.*` (pluriels :
 * `careText.plural.*`). La simulation garde ses textes français, identiques à ceux composés ici
 * en français (un test le vérifie). Module sans Angular.
 */

/**
 * Libellés de l'espèce `id` dans la langue de `t` (« néon » / « néons », « neon tetra » /
 * « neon tetras »). Le genre reste celui de `sim/` : il ne sert qu'à choisir une clé, que
 * chaque langue accorde à sa façon.
 */
export function speciesLabelsIn(t: Translate, id: SpeciesId): SpeciesLabels {
  return {
    singular: t(`catalogText.singular.${id}`),
    plural: t(`careText.plural.${id}`),
    feminine: SPECIES_LABELS[id].feminine,
  };
}

/**
 * Libellé d'un mélange déconseillé (`mixWarningText`) dans la langue de `t` : « Mélange
 * déconseillé : axolotls et tritons à ventre de feu (prédateur) ».
 */
export function mixWarningTextIn(t: Translate, warning: MixWarning): string {
  return t('catalogText.mix.warning', {
    first: speciesLabelsIn(t, warning.first).plural,
    second: speciesLabelsIn(t, warning.second).plural,
    reason: t(`catalogText.mix.reason.${warning.reason}`),
  });
}

/** Clé du nom de la plante `id` : identifiant en camelCase (« anubias-nana » → « anubiasNana »). */
export function plantNameKey(id: PlantSpeciesId): MessageKey {
  const camel = id.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
  return `catalogText.plant.${camel}` as MessageKey;
}

/** Nom courant de la plante `id` dans la langue de `t` (« Fougère de Java », « Java fern »). */
export function plantNameIn(t: Translate, id: PlantSpeciesId): string {
  return t(plantNameKey(id));
}
