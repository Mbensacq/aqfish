import type { PlantSpecies } from './plant-species';
import type { PlantLight } from './plant-species-data';
import { SPECIES } from './species';

/**
 * Ligne de cartel d'une espèce de plante (issue #948, lot 1b de #912) : son besoin de lumière
 * et les animaux du jeu qui la mangent, en une ligne, pour les consignes de l'éditeur de décor
 * en attendant les fiches du wiki (partie C).
 */

const LIGHT_WORDS: Readonly<Record<PlantLight, string>> = {
  faible: 'faible, tolère l’ombre',
  moyen: 'moyen',
  fort: 'fort, pousse mal sous un éclairage court',
};

/** Ligne de cartel de `species`, par exemple « Lumière : moyen · mangée par : koï, poisson rouge. » */
export function plantCartelLine(species: PlantSpecies): string {
  const eaters = species.eatenBy.map((id) => SPECIES[id].name.toLowerCase());
  const eaten = eaters.length === 0 ? 'aucun animal du jeu' : eaters.join(', ');
  return `Lumière : ${LIGHT_WORDS[species.light]} · mangée par : ${eaten}.`;
}
