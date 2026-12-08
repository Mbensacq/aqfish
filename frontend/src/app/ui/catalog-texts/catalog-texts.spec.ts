import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import type { MixWarning } from '../../sim/compatibility';
import { ENVIRONMENT_IDS } from '../../sim/environment';
import { PLANT_SPECIES } from '../../sim/plant-species';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { mixWarningText, SPECIES_LABELS, speciesCatalog } from '../../sim/species-catalog';
import { showSpeciesLabel } from '../animal-spot/species-legend';
import { followLabel, followingText } from '../follow/follow-label';
import { speciesCountLabel, speciesStepLabel } from '../control-panel/population-section';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { LABELS_EN } from '../i18n/catalog-labels-en';
import { LABELS_FR } from '../i18n/catalog-labels-fr';
import type { Translate } from '../i18n/i18n';
import { catalogIn } from '../species-texts/species-texts';
import { mixWarningTextIn, plantNameIn, plantNameKey, speciesLabelsIn } from './catalog-texts';

const fr: Translate = (key, params) => formatMessage(FR[key], params);
const en: Translate = (key, params) => formatMessage(EN[key], params);

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
const REASONS: readonly MixWarning['reason'][] = ['predateur', 'territorial', 'temperature'];

/** Tous les mélanges possibles : chaque paire ordonnée d'espèces, pour chaque raison. */
const WARNINGS: readonly MixWarning[] = SPECIES_IDS.flatMap((first) =>
  SPECIES_IDS.filter((second) => second !== first).flatMap((second) =>
    REASONS.map((reason) => ({ first, second, reason })),
  ),
);

/**
 * Textes français de la tranche qui changent en anglais, sans valeur insérée, pluriels de
 * `careText.plural.*` compris (lus par les libellés).
 */
const FRENCH_TEXTS: readonly string[] = [
  ...Object.entries(LABELS_FR).filter(
    ([key, text]) => !text.includes('{') && text !== LABELS_EN[key as keyof typeof LABELS_EN],
  ),
  ...SPECIES_IDS.map((id) => {
    const key: MessageKey = `careText.plural.${id}`;
    return [key, FR[key]] as const;
  }).filter(([key, text]) => text !== EN[key]),
].map(([, text]) => text);

/** Textes français de la tranche trouvés dans `text` : égalité pour un mot, inclusion sinon. */
function frenchIn(text: string, whole = false): string[] {
  return FRENCH_TEXTS.filter((candidate) =>
    whole || candidate.includes(' ') ? text.includes(candidate) : text === candidate,
  );
}

/** Traduction française qui note chaque clé lue. */
function recording(): { readonly t: Translate; readonly keys: Set<MessageKey> } {
  const keys = new Set<MessageKey>();
  const t = (key: MessageKey, params?: MessageParams): string => {
    keys.add(key);
    return fr(key, params);
  };
  return { t, keys };
}

describe('Libellés d’espèces, mélanges et noms de plantes traduits (#1071)', () => {
  it.each(SPECIES_IDS)('%s : en français, libellés identiques mot pour mot à sim/', (id) => {
    expect(speciesLabelsIn(fr, id)).toEqual(SPECIES_LABELS[id]);
  });

  it('pluriels en minuscules, portés par le catalogue (repris de speciesPlural, #1079)', () => {
    expect(speciesLabelsIn(fr, 'neon').plural).toBe('néons');
    expect(speciesLabelsIn(fr, 'guppy').plural).toBe('guppys');
    expect(speciesLabelsIn(fr, 'corydora').plural).toBe('corydoras');
    expect(speciesLabelsIn(fr, 'axolotl').plural).toBe('axolotls');
    expect(speciesLabelsIn(fr, 'clown').plural).toBe('poissons-clowns');
    expect(speciesLabelsIn(fr, 'chirurgien').plural).toBe('chirurgiens bleus');
  });

  it('en français : chaque mélange déconseillé identique mot pour mot à sim/', () => {
    for (const warning of WARNINGS) {
      expect(mixWarningTextIn(fr, warning)).toBe(mixWarningText(warning));
    }
  });

  it('en français : chaque nom de plante identique mot pour mot à sim/', () => {
    for (const plant of PLANT_SPECIES) {
      expect(plantNameKey(plant.id) in FR, plant.id).toBe(true);
      expect(plantNameIn(fr, plant.id)).toBe(plant.name);
    }
  });

  it('clé de plante : identifiant en camelCase, sans tiret', () => {
    expect(plantNameKey('anubias-nana')).toBe('catalogText.plant.anubiasNana');
    expect(plantNameKey('lentille-eau')).toBe('catalogText.plant.lentilleEau');
    expect(plantNameKey('cabomba')).toBe('catalogText.plant.cabomba');
  });

  it('catalogue en français : entrées identiques à sim/ dans chaque milieu', () => {
    for (const env of ENVIRONMENT_IDS) {
      expect(catalogIn(fr, speciesCatalog(env))).toEqual(speciesCatalog(env));
    }
  });

  it('chaque clé de la tranche est lue par un texte affiché', () => {
    const { t, keys } = recording();
    for (const id of SPECIES_IDS) {
      speciesLabelsIn(t, id);
    }
    for (const warning of WARNINGS) {
      mixWarningTextIn(t, warning);
    }
    for (const plant of PLANT_SPECIES) {
      plantNameIn(t, plant.id);
    }
    const unread = Object.keys(LABELS_FR).filter((key) => !keys.has(key as MessageKey));
    expect(unread).toEqual([]);
    expect(Object.keys(LABELS_FR)).toHaveLength(
      SPECIES_IDS.length + 1 + REASONS.length + PLANT_SPECIES.length,
    );
  });

  it('mêmes clés en anglais : catalogIssues vide', () => {
    expect(catalogIssues(LABELS_FR, LABELS_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
    expect(catalogIssues(FR, EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
  });

  it('en anglais : aucun libellé français de la tranche', () => {
    for (const id of SPECIES_IDS) {
      const { singular, plural, feminine } = speciesLabelsIn(en, id);
      expect(frenchIn(singular), `${id} : ${singular}`).toEqual([]);
      expect(frenchIn(plural), `${id} : ${plural}`).toEqual([]);
      expect(feminine).toBe(SPECIES_LABELS[id].feminine);
    }
    for (const warning of WARNINGS) {
      const text = mixWarningTextIn(en, warning);
      expect(frenchIn(text, true), text).toEqual([]);
      expect(text).toMatch(/^Not recommended together: /);
    }
    for (const plant of PLANT_SPECIES) {
      const name = plantNameIn(en, plant.id);
      expect(frenchIn(name, true), `${plant.id} : ${name}`).toEqual([]);
      expect(name).not.toBe(plant.name);
    }
  });

  it('en anglais : exemples lus par un aquariophile anglophone', () => {
    expect(speciesLabelsIn(en, 'neon')).toEqual({
      singular: 'neon tetra',
      plural: 'neon tetras',
      feminine: false,
    });
    expect(mixWarningTextIn(en, { first: 'axolotl', second: 'triton', reason: 'predateur' })).toBe(
      'Not recommended together: axolotls and Chinese fire-bellied newts (predator)',
    );
    expect(plantNameIn(en, 'fougere-java')).toBe('Java fern');
  });

  it('consommateurs en anglais : légende, suivi, panneau et catalogue', () => {
    expect(showSpeciesLabel('neon', 12, en)).toBe('Show the 12 neon tetras');
    expect(showSpeciesLabel('kuhli', 1, en)).toBe('Show the kuhli loach');
    expect(followLabel('rouge', en)).toBe('Follow a goldfish');
    expect(followingText('cerise', en)).toContain('cherry shrimp');
    expect(speciesCountLabel('clown', en)).toBe('Number of clownfish');
    expect(speciesStepLabel('neon', 1, en)).toBe('Add one neon tetra');
    const labels = catalogIn(en, speciesCatalog('tropical')).map((entry) => entry.labels.plural);
    expect(labels).toContain('neon tetras');
    expect(labels.filter((plural) => frenchIn(plural).length > 0)).toEqual([]);
  });

  it('consommateurs en français : textes inchangés', () => {
    expect(showSpeciesLabel('neon', 12, fr)).toBe(
      formatMessage(FR['legend.show.many'], {
        count: 12,
        name: 'néons',
      }),
    );
    expect(followLabel('kuhli', fr)).toBe(
      formatMessage(FR['follow.label.feminine'], { species: 'loche kuhli' }),
    );
    expect(speciesStepLabel('neon', -1, fr)).toBe(
      formatMessage(FR['population.remove'], { name: 'néon' }),
    );
  });
});
