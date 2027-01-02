import { steepestDive } from './floor-dig';
import type { SpeciesDefinition } from './species';
import { shrinkBox, type Box3 } from './tank';

/**
 * Marges de nage d'une espèce (issue #99, ADR 0233) : distance du centre du poisson aux parois
 * (`wallMargin`) et, séparément si l'espèce le demande, au fond et à la surface
 * (`verticalMargin`). Un corps long nage presque à l'horizontale : il lui faut sa demi-longueur
 * devant une paroi, mais bien moins au-dessus du fond.
 */

/** Distance minimale du centre au fond et à la surface, en mètres (`wallMargin` par défaut). */
export function verticalMargin(
  def: Pick<SpeciesDefinition, 'wallMargin' | 'verticalMargin'>,
): number {
  return def.verticalMargin ?? def.wallMargin;
}

/**
 * Volume d'eau `water` où peut se trouver le centre d'un nageur : `wallMargin` en moins sur
 * chaque paroi, `verticalMargin` au fond et à la surface. Sans marge verticale propre, c'est
 * `shrinkBox(water, wallMargin)`, au bit près.
 */
export function swimBox(
  def: Pick<SpeciesDefinition, 'wallMargin' | 'verticalMargin'>,
  water: Box3,
): Box3 {
  const walls = shrinkBox(water, def.wallMargin);
  const { minY, maxY } = shrinkBox(water, verticalMargin(def));
  return { ...walls, minY, maxY };
}

/**
 * Problèmes des marges de `def` (liste vide si elles sont valides) : les parois demandent la
 * demi-longueur du corps ; le fond et la surface, la hauteur du museau sous le centre à la plus
 * forte inclinaison de l'espèce (`steepestDive`, fouille tête en bas comprise).
 */
export function validateMargins(def: SpeciesDefinition): string[] {
  const problems: string[] = [];
  const half = def.bodyLength / 2;
  if (!(def.wallMargin > 0) || !Number.isFinite(def.wallMargin)) {
    problems.push(`wallMargin doit être un réel strictement positif (reçu : ${def.wallMargin})`);
  }
  if (!(def.wallMargin >= half)) {
    problems.push('wallMargin doit couvrir au moins la demi-longueur du corps');
  }
  if (def.verticalMargin === undefined) {
    return problems;
  }
  if (!Number.isFinite(def.verticalMargin)) {
    problems.push(`verticalMargin doit être un réel fini (reçu : ${def.verticalMargin})`);
  }
  if (!(def.verticalMargin >= half * Math.sin(steepestDive(def)))) {
    problems.push('verticalMargin doit couvrir le museau à la plus forte inclinaison');
  }
  if (def.walker !== undefined || def.amphibian !== undefined) {
    problems.push('verticalMargin est réservé aux espèces qui nagent');
  }
  return problems;
}
