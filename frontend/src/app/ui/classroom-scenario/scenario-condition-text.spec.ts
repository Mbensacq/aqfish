import { describe, expect, it } from 'vitest';

import { formatMessage } from '../../core/i18n/i18n';
import type { ScenarioCondition } from '../../sim/classroom-scenario';
import { CLASSROOM_SCENARIOS } from '../../sim/classroom-scenarios';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { expectedValueText, formatExpectedNumber } from './scenario-condition-text';

/** Traduction de référence d'un catalogue, sans service. */
function translator(catalog: Readonly<Record<MessageKey, string>>): Translate {
  return (key, params) => formatMessage(catalog[key], params);
}

const fr = translator(FR);
const en = translator(EN);

/** Lettres accentuées du français : absentes d'un texte anglais (`e2e/outils-francais.ts`). */
const FRENCH_LETTERS = /[éèêàùç]/iu;

describe('valeur attendue d’une consigne (#1146)', () => {
  it('chaque consigne de chaque scénario a sa valeur attendue, en français et en anglais', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      for (const step of scenario.steps) {
        const where = `${scenario.id}, ${step.id}`;
        const french = expectedValueText(fr, step.condition, 'fr');
        const english = expectedValueText(en, step.condition, 'en');
        expect(french.length, where).toBeGreaterThan(0);
        expect(english.length, where).toBeGreaterThan(0);
        expect(french, where).not.toMatch(/[{}]/);
        expect(english, where).not.toMatch(/[{}]/);
        expect(english, where).not.toMatch(FRENCH_LETTERS);
        expect(english, where).not.toBe(french);
      }
    }
  });

  it('les seuils viennent de la condition, écrits selon la langue', () => {
    const cases: readonly [ScenarioCondition, string, string][] = [
      [
        { kind: 'compound-at-least', compound: 'ammonia', mgPerLiter: 0.05 },
        'Ammoniaque : au moins 0,05 mg/L',
        'Ammonia: at least 0.05 mg/L',
      ],
      [
        { kind: 'compound-at-most', compound: 'nitrate', mgPerLiter: 20 },
        'Nitrates : au plus 20 mg/L',
        'Nitrate: at most 20 mg/L',
      ],
      [
        { kind: 'maintenance-done', task: 'waterTest' },
        '« Test de l’eau » noté au journal d’entretien',
        '“Water test” recorded in the care log',
      ],
      [
        { kind: 'temperature-at-most', celsius: 22.5 },
        'Eau à 22,5 °C au plus',
        'Water at 22.5 °C at most',
      ],
      [{ kind: 'ph-at-least', ph: 6.8 }, 'pH : au moins 6,8', 'pH: at least 6.8'],
      [{ kind: 'kh-at-least', kh: 7 }, 'KH : au moins 7 °dKH', 'KH: at least 7 °dKH'],
      [
        { kind: 'eggs-at-least', count: 1 },
        'Œufs dans le bac : au moins 1',
        'Eggs in the tank: at least 1',
      ],
      [
        { kind: 'fin-rot-visible-at-most', count: 0 },
        'Poissons aux nageoires effilochées : au plus 0',
        'Fish with frayed fins: at most 0',
      ],
      [
        { kind: 'velvet-visible-at-most', count: 0 },
        'Poissons au voile doré du velours : au plus 0',
        'Fish with the golden veil of velvet: at most 0',
      ],
      [
        { kind: 'fungus-visible-at-most', count: 0 },
        'Poissons au coton blanc des champignons : au plus 0',
        'Fish with the white cotton of fungus: at most 0',
      ],
      [
        { kind: 'exuviae-at-least', count: 3 },
        'Exuvies au sol : au moins 3',
        'Molted shells on the ground: at least 3',
      ],
      [
        { kind: 'bubble-nest-at-least', phase: 'acheve' },
        'Nid de bulles du gourami : au moins achevé',
        'Gourami bubble nest: at least finished',
      ],
      [
        { kind: 'bubble-nest-at-least', phase: 'construction' },
        'Nid de bulles du gourami : au moins en construction',
        'Gourami bubble nest: at least under construction',
      ],
      [
        { kind: 'chlorine-at-most', mgPerLiter: 0 },
        'Chlore : au plus 0 mg/L',
        'Chlorine: at most 0 mg/L',
      ],
      [
        { kind: 'chlorine-at-most', mgPerLiter: 0.015 },
        'Chlore : au plus 0,02 mg/L',
        'Chlorine: at most 0.02 mg/L',
      ],
      [
        { kind: 'dropsy-visible-at-most', count: 0 },
        'Poissons au ventre gonflé (hydropisie), quarantaine comprise : au plus 0',
        'Fish with a swollen belly (dropsy), quarantine included: at most 0',
      ],
      [
        { kind: 'fry-alive-at-least', count: 3 },
        'Alevins sauvés, devenus juvéniles : au moins 3',
        'Fry saved, grown into juveniles: at least 3',
      ],
      [
        { kind: 'carbon-absent' },
        'Charbon actif : retiré du filtre',
        'Activated carbon: removed from the filter',
      ],
      [
        { kind: 'ph-regulator-doses-at-most', doses: 2 },
        'Régulateur de pH : au moins une dose versée, au plus 2',
        'pH regulator: at least one dose given, at most 2',
      ],
      [
        { kind: 'glass-tap-stress-at-most', count: 5 },
        'Vitre : au moins un tapotement, jamais plus de 5 en 10 secondes',
        'Glass: at least one tap, never more than 5 in 10 seconds',
      ],
      [
        { kind: 'shrimp-count-at-least', count: 18 },
        'Crevettes de la colonie : au moins 18',
        'Colony shrimp: at least 18',
      ],
      [
        { kind: 'sludge-at-most', count: 0 },
        'Granulés déposés au fond : au plus 0',
        'Pellets settled on the bottom: at most 0',
      ],
      [
        { kind: 'scavengers-at-least', count: 1 },
        'Nettoyeurs du fond (crevettes cerises, néritines) : au moins 1',
        'Bottom cleaners (cherry shrimp, nerite snails): at least 1',
      ],
      [
        { kind: 'anemone-guests-at-least', count: 2 },
        'Hôtes des anémones (poissons-clowns) : au moins 2',
        'Anemone guests (clownfish): at least 2',
      ],
      [
        { kind: 'night-rest-observed', rest: 1, health: 0.8 },
        'Repos de nuit des poissons de jour : au moins 100 %, santé d’au moins 80 %',
        'Night rest of day fish: at least 100 %, health at least 80 %',
      ],
      [
        { kind: 'transfer-acclimated', species: 'platy', temperature: 1, ph: 0.2 },
        'platy encore au départ, eau à moins de 1 °C et 0,2 de pH d’un bac de transfert',
        'platy still in the starting tank, water within 1 °C and 0.2 pH of a transfer tank',
      ],
      [
        { kind: 'grazer-balance', grazers: 1, coverage: 0.15, growth: 5 },
        'Au moins 1 brouteur d’algues, vitres couvertes à 15 % au plus, plante fragile poussée d’au moins 5 voxels',
        'At least 1 algae grazer, glass covered at most 15%, fragile plant grown by at least 5 voxels',
      ],
      [
        { kind: 'sponge-clean-bacteria-kept', dirt: 0.1, maturity: 0.9 },
        'Éponge encrassée à 10 % au plus, bactéries du filtre à 90 % au moins',
        'Sponge clogged at most 10%, filter bacteria at least 90%',
      ],
      [
        { kind: 'lighting-balance', min: 8, max: 10, coverage: 0.15, growth: 5 },
        'Éclairage entre 8 et 10 h par jour, vitres couvertes à 15 % au plus, plante fragile poussée d’au moins 5 voxels',
        'Lighting between 8 and 10 h a day, glass covered at most 15%, fragile plant grown by at least 5 voxels',
      ],
      [
        { kind: 'feeder-rations-at-most', rations: 2, stock: 6 },
        'Distributeur posé, 2 rations par jour au plus, au moins 6 rations en réserve',
        'Feeder in place, at most 2 rations a day, at least 6 rations in store',
      ],
      [
        { kind: 'hardness-compatible-species', count: 3 },
        'Au moins 3 animaux, tous dans la plage de dureté de leur fiche',
        'At least 3 animals, all within the hardness range of their sheet',
      ],
      [
        { kind: 'nitrate-algae-at-most', nitrate: 20, coverage: 0.2 },
        'Nitrates à 20 mg/L au plus et vitres couvertes d’algues à 20 % au plus, en même temps',
        'Nitrates at most 20 mg/L and glass covered with algae at most 20%, at the same time',
      ],
      [
        { kind: 'school-complete', count: 2 },
        'Espèces de groupe : chacune à son groupe minimal de fiche, au moins 2 dans le bac',
        'Group species: each at the minimum group of its sheet, at least 2 in the tank',
      ],
      [
        { kind: 'neighbours-compatible', count: 3 },
        'Voisins : au moins 3 espèces dans le bac, sans paire déconseillée',
        'Neighbours: at least 3 species in the tank, with no pair not advised together',
      ],
      [
        { kind: 'deficiency-at-most', deficiency: 0.3 },
        'Carence la plus forte des herbivores : au plus 30 %, au moins un herbivore dans le bac',
        'Worst deficiency among herbivores: at most 30%, with at least one herbivore in the tank',
      ],
      [
        { kind: 'capacity-respected-with-animals', species: 'rouge', count: 3 },
        'Capacité du bac : 100 % au plus, en gardant au moins 3 poissons rouges',
        'Tank capacity: 100% at most, keeping at least 3 goldfish',
      ],
      [
        { kind: 'deficiency-at-most', deficiency: 0.45 },
        'Carence la plus forte des herbivores : au plus 45 %, au moins un herbivore dans le bac',
        'Worst deficiency among herbivores: at most 45%, with at least one herbivore in the tank',
      ],
      [
        { kind: 'tannins-at-least', strength: 1.5 },
        'Tanins des feuilles de catappa : réserve d’au moins 1,5 (1 par feuille neuve)',
        'Catappa leaf tannins: a reserve of at least 1.5 (1 per fresh leaf)',
      ],
      [
        { kind: 'quarantine-days-at-least', species: 'platy', days: 3 },
        'En quarantaine sans interruption : platy, au moins 3 jour(s) de jeu',
        'In quarantine without a break: platy, at least 3 game day(s)',
      ],
      [
        { kind: 'egg-hatched' },
        'Œuf éclos : plus aucun œuf dans le bac après la ponte',
        'Egg hatched: no egg left in the tank after laying',
      ],
      [
        { kind: 'ration-at-most', pellets: 5 },
        'Ration : au plus 5 granulés par jour de jeu, en moyenne',
        'Ration: at most 5 pellets per game day, on average',
      ],
      [
        { kind: 'ration-kept-days', pellets: 5, days: 4 },
        'Jours de jeu écoulés : au moins 4, ration d’au plus 5 granulés par jour en moyenne',
        'Game days elapsed: at least 4, ration of at most 5 pellets per day on average',
      ],
      [{ kind: 'kh-at-least', kh: 6.5 }, 'KH : au moins 6,5 °dKH', 'KH: at least 6.5 °dKH'],
      [
        { kind: 'current-at-least', level: 'doux' },
        'Courant : au moins doux',
        'Current: at least gentle',
      ],
      [
        { kind: 'current-at-least', level: 'fort' },
        'Courant : au moins fort',
        'Current: at least strong',
      ],
      [
        { kind: 'algae-coverage-at-most', coverage: 0.15 },
        'Vitres couvertes d’algues : au plus 15 %',
        'Glass covered in algae: at most 15%',
      ],
      [
        { kind: 'sponge-dirt-at-most', dirt: 0.1 },
        'Éponge du filtre encrassée : au plus 10 %',
        'Filter sponge clogged: at most 10%',
      ],
      [
        { kind: 'filter-maturity-at-least', maturity: 0.3 },
        'Bactéries du filtre : au moins 30 %',
        'Filter bacteria: at least 30%',
      ],
      [
        { kind: 'bacteria-starter-active' },
        'Amorce de bactéries versée et active',
        'Bacteria starter added and active',
      ],
      [
        { kind: 'feeder-installed-and-filled' },
        'Distributeur automatique posé et rempli',
        'Automatic feeder installed and filled',
      ],
      [
        { kind: 'days-elapsed-at-least', days: 7 },
        'Jours de jeu écoulés : au moins 7',
        'Game days elapsed: at least 7',
      ],
      [
        { kind: 'animal-in-quarantine', species: 'guppy' },
        'En quarantaine : guppy',
        'In quarantine: guppy',
      ],
      [
        { kind: 'quarantine-treatment-active' },
        'Traitement contre les points blancs en cours dans la quarantaine',
        'White spot treatment under way in quarantine',
      ],
      [
        { kind: 'leftover-food-at-most', count: 0 },
        'Granulés non mangés dans le bac : au plus 0',
        'Uneaten pellets in the tank: at most 0',
      ],
      [
        { kind: 'lighting-at-most', hours: 8 },
        'Éclairage : au plus 8 h par jour',
        'Lighting: at most 8 h a day',
      ],
      [
        { kind: 'animals-at-least', count: 3 },
        'Animaux dans le bac : au moins 3',
        'Animals in the tank: at least 3',
      ],
      [
        { kind: 'ich-infected-at-most', count: 0 },
        'Poissons atteints de points blancs, incubation comprise : au plus 0',
        'Fish with white spot, incubation included: at most 0',
      ],
    ];
    for (const [condition, french, english] of cases) {
      expect(expectedValueText(fr, condition, 'fr')).toBe(french);
      expect(expectedValueText(en, condition, 'en')).toBe(english);
    }
  });
});

describe('formatExpectedNumber', () => {
  it('sans zéro inutile, au plus le nombre de chiffres demandé', () => {
    expect(formatExpectedNumber(27, 1, 'fr')).toBe('27');
    expect(formatExpectedNumber(0.05, 2, 'fr')).toBe('0,05');
    expect(formatExpectedNumber(0.05 * 100, 1, 'en')).toBe('5');
    expect(formatExpectedNumber(6.5, 2, 'en')).toBe('6.5');
    expect(formatExpectedNumber(1 / 3, 2, 'fr')).toBe('0,33');
  });

  it('non fini ou négatif nul : 0', () => {
    expect(formatExpectedNumber(Number.NaN, 2, 'fr')).toBe('0');
    expect(formatExpectedNumber(Number.POSITIVE_INFINITY, 1, 'en')).toBe('0');
    expect(formatExpectedNumber(-0, 1, 'fr')).toBe('0');
  });
});
