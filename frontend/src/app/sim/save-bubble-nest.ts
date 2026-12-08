import {
  NEST_MAX_BUILD_SECONDS,
  NEST_MIN_BUILD_SECONDS,
  type BubbleNest,
  type BubbleNestPhase,
} from './bubble-nest';
import {
  field,
  finiteNumber,
  firstProblemOf,
  isNumberIn,
  isRecord,
  numberIn,
  own,
  uint32,
  type FieldRule,
} from './save-schema';
import { problemIn, saveProblem, type SaveProblem } from './save-problem-text';

/**
 * Nid de bulles d'une sauvegarde (issue #907, `sim/bubble-nest.ts`) : absent, aucun ; présent,
 * un bâtisseur (entier 32 bits), une position finie, un état connu, une durée de construction
 * dans [`NEST_MIN_BUILD_SECONDS`, `NEST_MAX_BUILD_SECONDS`], un temps passé à construire dans
 * [0, durée] et un temps d'entrée dans l'état positif. Seuls les champs connus sont copiés. Un
 * bâtisseur disparu n'est pas une erreur : le nid est abandonné au pas suivant.
 */
export function readBubbleNest(value: unknown, problems: SaveProblem[]): BubbleNest | null {
  if (!isRecord(value)) {
    problems.push(saveProblem('field.notObject', { field: 'bubbleNest' }));
    return null;
  }
  const problem = firstProblemOf(value, NEST_RULES);
  if (problem !== null) {
    problems.push(problemIn('in.bubbleNest', problem));
    return null;
  }
  return {
    builder: own(value, 'builder') as number,
    x: own(value, 'x') as number,
    z: own(value, 'z') as number,
    phase: own(value, 'phase') as BubbleNestPhase,
    buildSeconds: own(value, 'buildSeconds') as number,
    built: own(value, 'built') as number,
    since: own(value, 'since') as number,
  };
}

const PHASES: readonly string[] = ['construction', 'acheve', 'abandonne'];

const NEST_RULES: readonly FieldRule[] = [
  field('builder', uint32, saveProblem('nest.builder')),
  field('x', finiteNumber, saveProblem('nest.position')),
  field('z', finiteNumber, saveProblem('nest.position')),
  field('phase', (v) => typeof v === 'string' && PHASES.includes(v), saveProblem('nest.phase')),
  field(
    'buildSeconds',
    numberIn(NEST_MIN_BUILD_SECONDS, NEST_MAX_BUILD_SECONDS),
    saveProblem('nest.buildSeconds'),
  ),
  {
    valid: (nest) => isNumberIn(own(nest, 'built'), 0, own(nest, 'buildSeconds') as number),
    message: saveProblem('nest.built'),
  },
  field('since', numberIn(0, Number.MAX_VALUE), saveProblem('nest.since')),
];
