import { NEST_BUILDER_SPECIES, type BubbleNest } from './bubble-nest';
import type { JournalEntry } from './journal';

/**
 * Nid de bulles au journal du bac (issue #907, `sim/bubble-nest.ts`) : un nid qui vient d'être
 * achevé entre au journal, une seule fois (sorte `nid`, famille « Reproduction »). La veille
 * retient le temps d'achèvement (`BubbleNest.since`) du dernier nid noté ; au premier regard
 * (chargement), un nid déjà achevé est retenu sans rien écrire.
 */

/** Temps d'achèvement du nid `nest` s'il est achevé, sinon `null`. */
export function nestWatch(nest: BubbleNest | undefined): number | null {
  return nest?.phase === 'acheve' ? nest.since : null;
}

/**
 * Ajoute à `events` l'entrée d'un nid achevé depuis la dernière observation (`seen`) ; renvoie
 * la nouvelle veille.
 */
export function pushNestEvents(
  events: JournalEntry[],
  time: number,
  seen: number | null,
  nest: BubbleNest | undefined,
): number | null {
  const done = nestWatch(nest);
  if (done !== null && done !== seen) {
    events.push({ time, kind: 'nid', detail: NEST_BUILDER_SPECIES });
  }
  return done ?? seen;
}
