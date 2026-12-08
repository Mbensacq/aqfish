import type { SpeciesId } from '../../sim/species';
import { speciesLabelsIn } from '../catalog-texts/catalog-texts';
import type { Translate } from '../i18n/i18n';

/**
 * Nom accessible du bouton « Suivre » (#893) : « Suivre un néon », genre du catalogue (#95),
 * dans la langue de `t` (#1038), nom de l'espèce compris (#1071).
 */
export function followLabel(species: SpeciesId, t: Translate): string {
  const { singular, feminine } = speciesLabelsIn(t, species);
  return t(feminine ? 'follow.label.feminine' : 'follow.label', { species: singular });
}

/** Texte de l'indicateur de suivi (#893) : « Caméra : suit un néon », dans la langue de `t`. */
export function followingText(species: SpeciesId, t: Translate): string {
  const { singular, feminine } = speciesLabelsIn(t, species);
  return t(feminine ? 'follow.following.feminine' : 'follow.following', { species: singular });
}
