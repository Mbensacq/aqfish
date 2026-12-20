import { describe, expect, it } from 'vitest';

import { HARD_WATER_SCENARIO } from '../../sim/classroom-scenario-hard-water';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { EN } from '../i18n/catalog-en';
import { FR } from '../i18n/catalog-fr';
import type { MessageKey } from '../i18n/catalog-fr';
import { SCENARIO_KEYS } from './scenario-texts';

/**
 * « L'eau dure et les poissons d'eau douce » (#1299) : les titres des consignes sont visibles dès
 * le départ ; aucun ne doit nommer l'espèce à choisir, ni en français ni en anglais.
 */
const IDS = Object.keys(SPECIES) as SpeciesId[];

/** Mots génériques qui ne désignent aucune espèce : « poisson » (« Poisson rouge »), « fish ». */
const GENERIC = new Set(['poisson', 'fish']);

/**
 * Noms à refuser dans un titre, en minuscules : identifiant, son pluriel anglais en « -ies »
 * (`platy` → « platies »), nom complet et chacun de ses mots de plus de trois lettres, hors mots
 * génériques.
 */
function speciesNames(locale: Readonly<Record<MessageKey, string>>): string[] {
  return IDS.flatMap((id) => {
    const name = locale[`speciesText.name.${id}` as MessageKey].toLowerCase();
    const words = name.split(' ').filter((word) => word.length > 3 && !GENERIC.has(word));
    return [id, id.replace(/y$/, 'i'), name, ...words];
  });
}

describe('scénario « L’eau dure » : titres des consignes neutres (#1299)', () => {
  const keys = SCENARIO_KEYS[HARD_WATER_SCENARIO.id];

  it('aucun titre ne nomme une espèce, en français ni en anglais', () => {
    for (const [label, locale] of [
      ['fr', FR],
      ['en', EN],
    ] as const) {
      const names = speciesNames(locale);
      for (const step of HARD_WATER_SCENARIO.steps) {
        const title = locale[keys.steps[step.id].title].toLowerCase();
        for (const name of names) {
          expect(
            title.includes(name),
            `${label}/${step.id} : « ${title} » contient « ${name} »`,
          ).toBe(false);
        }
      }
    }
  });

  it('titres de la consigne d’attente : poissons sans espèce, action inchangée', () => {
    expect(FR[keys.steps['wait'].title]).toBe('Laisser les poissons s’installer');
    expect(EN[keys.steps['wait'].title]).toBe('Let the fish settle in');
    expect(FR[keys.steps['wait'].action]).toBe(
      'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu. N’ajoutez pas d’autres espèces.',
    );
  });
});
