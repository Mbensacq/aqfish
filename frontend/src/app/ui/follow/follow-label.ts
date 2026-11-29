import type { SpeciesId } from '../../sim/species';
import { SPECIES_LABELS } from '../../sim/species-catalog';

/** Nom accessible du bouton « Suivre » (#893) : « Suivre un néon », genre du catalogue (#95). */
export function followLabel(species: SpeciesId): string {
  const { singular, feminine } = SPECIES_LABELS[species];
  return `Suivre ${feminine ? 'une' : 'un'} ${singular}`;
}

/** Texte de l'indicateur de suivi (#893) : « Caméra : suit un néon ». */
export function followingText(species: SpeciesId): string {
  const { singular, feminine } = SPECIES_LABELS[species];
  return `Caméra : suit ${feminine ? 'une' : 'un'} ${singular}`;
}
