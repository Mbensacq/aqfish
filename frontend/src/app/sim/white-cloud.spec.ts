// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { compatibility, eaterOf, mixWarnings, TEMPERAMENTS, WATER_CLASSES } from './compatibility';
import { SIM_DT } from './constants';
import { DIURNAL } from './day-rhythm';
import { COLD_TANK, ENVIRONMENTS, environmentWater, livesIn } from './environment';
import { populationCounts, setPopulation } from './population';
import { parseWorld, serializeWorld } from './save';
import { feedingGuide } from './species-care';
import { SPECIES_LABELS } from './species-catalog';
import { SPECIES_ECOLOGY } from './species-ecology';
import { legalStatus } from './species-legal';
import { sheetRows, speciesSheet } from './species-sheet';
import { NUAGE, SILHOUETTE_IDS, SPECIES, validateSpecies, type SpeciesId } from './species';
import { tankCapacity } from './tank-capacity-limits';
import { WATER_TEMPERATURES } from './water';
import { freshPh, SPECIES_PH } from './water-ph';
import { advanceInPlace, createDefaultWorld, createWorld } from './world';
import type { MutableWorld } from './world-types';

/**
 * Issue #1084 : white cloud (Tanichthys albonubes) au bac d'eau froide. Graines fixes, temps
 * simulé uniquement.
 */

/** Fiches consultées pour l'espèce : Seriously Fish, FishBase, FishKeeper. */
const SOURCE =
  /^https:\/\/(www\.)?(seriouslyfish\.com\/species\/tanichthys-albonubes|fishbase\.se\/summary\/4758|fishkeeper\.co\.uk\/fish\/freshwater\/cyprinids\/white-cloud-mountain-minnow-)/;

/** Bac d'eau froide par défaut, sans axolotl, avec `count` white clouds. */
function whiteCloudTank(seed: number, count: number): MutableWorld {
  return createWorld(seed, [{ species: 'nuage', count }], [], [], 'eaufroide') as MutableWorld;
}

describe('white cloud (#1084) : espèce et fiche', () => {
  it('dans SPECIES, définition valide, silhouette propre, libellés', () => {
    expect(SPECIES.nuage).toBe(NUAGE);
    expect(validateSpecies(NUAGE)).toEqual([]);
    expect(NUAGE.scientificName).toBe('Tanichthys albonubes');
    expect(SILHOUETTE_IDS).toContain('nuage');
    const others = Object.values(SPECIES).filter((def) => def.id !== 'nuage');
    expect(others.map((def) => def.silhouette)).not.toContain('nuage');
    expect(SPECIES_LABELS.nuage).toEqual({
      singular: 'white cloud',
      plural: 'white clouds',
      feminine: false,
    });
    // Plus petit poisson du jeu, mais pas sous 5 cm (`docs/PIEGES.md`, passage entre branches).
    expect(NUAGE.bodyLength).toBeGreaterThanOrEqual(0.05);
    expect(NUAGE.bodyLength).toBeLessThan(SPECIES.rouge.bodyLength);
    expect(NUAGE.defaultPopulation).toBeLessThanOrEqual(NUAGE.maxPopulation);
  });

  it('fiche complète : chaque champ sourcé (Seriously Fish, FishBase, FishKeeper) ou approximation', () => {
    const sheet = speciesSheet('nuage');
    const fields = {
      adultSize: sheet.adultSize,
      temperaturePreferred: sheet.temperaturePreferred,
      temperatureTolerated: sheet.temperatureTolerated,
      diet: sheet.diet,
      minGroup: sheet.minGroup,
      minLiters: sheet.minLiters,
      hardness: sheet.hardness,
    };
    // Champs propres à l'espèce : tous sourcés par les trois fiches.
    for (const [name, field] of Object.entries(fields)) {
      expect(field.status.kind, name).toBe('source');
      if (field.status.kind === 'source') {
        expect(field.status.reference, name).toMatch(SOURCE);
      }
    }
    // Durée de vie : aucune des trois fiches ne la donne, donc approximation de jeu.
    expect(sheet.lifespan.status.kind).toBe('approximation');
    // Valeurs chiffrées des sources.
    expect(sheet.adultSize.value).toBe(4);
    expect(sheet.temperaturePreferred.value).toEqual({ min: 14, max: 22 });
    expect(sheet.temperatureTolerated.value).toEqual({ min: 10, max: 24 });
    expect(sheet.minGroup.value).toBe(10);
    expect(sheet.minLiters.value).toBe(54);
    expect(sheet.hardness.value).toEqual({ kind: 'gh', min: 5, max: 20 });
    expect(sheet.diet.value).toBe('omnivore');
    // Désaccords écrits dans la référence, jamais arbitrés en silence.
    const preferred = sheet.temperaturePreferred.status;
    expect(preferred.kind === 'source' && preferred.reference).toContain('désaccord');
    const hardness = sheet.hardness.status;
    expect(hardness.kind === 'source' && hardness.reference).toContain('désaccord');
    for (const row of sheetRows('nuage')) {
      expect(row.value.trim(), row.field).not.toBe('');
      expect(row.status.trim(), row.field).not.toBe('');
    }
    expect(sheet.notes.length).toBe(3);
    for (const note of sheet.notes) {
      expect(note.status.kind).toBe('source');
    }
  });

  it('plages cohérentes : la tolérée contient la préférée ; eau froide oui, tropicale non', () => {
    const sheet = speciesSheet('nuage');
    const tp = sheet.temperaturePreferred.value;
    const tt = sheet.temperatureTolerated.value;
    expect(tt.min).toBeLessThanOrEqual(tp.min);
    expect(tt.max).toBeGreaterThanOrEqual(tp.max);
    const ph = SPECIES_PH.nuage;
    expect(ph.tolerated.min).toBeLessThanOrEqual(ph.ideal.min);
    expect(ph.tolerated.max).toBeGreaterThanOrEqual(ph.ideal.max);
    const cold = WATER_TEMPERATURES.eaufroide;
    expect(cold).toBeGreaterThanOrEqual(tp.min);
    expect(cold).toBeLessThanOrEqual(tp.max);
    expect(freshPh('eaufroide')).toBeGreaterThanOrEqual(ph.ideal.min);
    expect(freshPh('eaufroide')).toBeLessThanOrEqual(ph.ideal.max);
    for (const env of ['tropical', 'recif'] as const) {
      expect(WATER_TEMPERATURES[env], env).toBeGreaterThan(tp.max);
    }
  });

  it('statut légal à vérifier, jamais confirmé ; élevage et « ne jamais relâcher » affichés', () => {
    const legal = legalStatus('nuage');
    expect(legal.regime).toBe('a-verifier');
    expect(legal.confirmed).toBe(false);
    expect(legal.confidence).toBe('non-verifie');
    expect(legal.reference.trim()).not.toBe('');
    expect(legal.note).toContain('ne jamais relâcher');
    expect(legal.note).toContain('élevages');
    expect(legal.note).toContain('CITES');
    expect(speciesSheet('nuage').legal.value).toBe(legal);
    const wildNote = speciesSheet('nuage').notes[2];
    expect(wildNote.text).toContain('ne jamais relâcher');
  });

  it('alimentation et écologie sourcées ; prédateur connu : le poisson rouge, dans les deux sens', () => {
    expect(feedingGuide('nuage').foods.status.kind).toBe('source');
    const ecology = SPECIES_ECOLOGY.nuage;
    expect(ecology.predators.value).toEqual(['rouge']);
    expect(ecology.predators.status.kind).toBe('source');
    expect(SPECIES_ECOLOGY.rouge.prey.value.map((prey) => prey.species)).toContain('nuage');
    expect(ecology.hardnessTolerated.value).toEqual({ kind: 'gh', min: 5, max: 20 });
    // Une seule plage de dureté (#1097) : la fiche et l'écologie ne se contredisent plus.
    expect(ecology.hardnessTolerated.value).toEqual(speciesSheet('nuage').hardness.value);
    // Classe des petits poissons (approximation) : 10 adultes de 4 cm, 60 L au plafond.
    expect(ecology.densityClass).toMatchObject({
      value: 'tropical',
      status: { kind: 'approximation' },
    });
    expect(DIURNAL.nuage).toBe(true);
  });
});

describe('white cloud (#1084) : milieux et compatibilité', () => {
  it('proposé au seul bac d’eau froide, sans y être peuplé d’office', () => {
    expect(livesIn('eaufroide', 'nuage')).toBe(true);
    for (const id of ['tropical', 'bassin', 'paludarium', 'recif'] as const) {
      expect(livesIn(id, 'nuage'), id).toBe(false);
    }
    expect(Object.keys(ENVIRONMENTS)).toHaveLength(5);
    expect(COLD_TANK.population.map((p) => p.species)).toEqual(['axolotl']);
    expect(populationCounts(createDefaultWorld(42, 'eaufroide')).nuage).toBe(0);
  });

  it('eau froide, paisible ; compatible avec ses congénères', () => {
    expect(WATER_CLASSES.nuage).toBe('froide');
    expect(TEMPERAMENTS.nuage).toBe('paisible');
    expect(compatibility('nuage', 'nuage')).toBe('compatible');
  });

  it('mangé par le poisson rouge (sources), l’axolotl et la koï (règle de taille)', () => {
    expect(compatibility('nuage', 'rouge')).toBe('predateur');
    expect(compatibility('rouge', 'nuage')).toBe('predateur');
    expect(eaterOf('nuage', 'rouge')).toBe('rouge');
    expect(eaterOf('axolotl', 'nuage')).toBe('axolotl');
    expect(eaterOf('nuage', 'koi')).toBe('koi');
  });

  it('déconseillé avec chaque espèce tropicale (température)', () => {
    const tropical = (Object.keys(SPECIES) as SpeciesId[]).filter(
      (id) => WATER_CLASSES[id] === 'tropicale',
    );
    expect(tropical.length).toBeGreaterThan(0);
    for (const id of tropical) {
      expect(compatibility('nuage', id), id).not.toBe('compatible');
    }
  });

  it('mélange du bac d’eau froide : avertissement avec l’axolotl, aucun seul', () => {
    const order = COLD_TANK.species;
    expect(mixWarnings(order, { nuage: 10 })).toEqual([]);
    expect(mixWarnings(order, { axolotl: 2, nuage: 10 })).toEqual([
      { first: 'axolotl', second: 'nuage', reason: 'predateur' },
    ]);
  });

  it('dix white clouds tiennent dans le bac d’eau froide par défaut', () => {
    const world = setPopulation(
      setPopulation(createDefaultWorld(42, 'eaufroide'), 'axolotl', 0),
      'nuage',
      NUAGE.defaultPopulation,
    );
    expect(populationCounts(world).nuage).toBe(NUAGE.defaultPopulation);
    expect(tankCapacity(world).status.over).toBe(false);
  });
});

describe('white cloud (#1084) : simulation', () => {
  it('population à zéro ou au plafond : dans l’eau, déterministe', () => {
    expect(whiteCloudTank(42, 0).entities.length).toBe(0);
    const full = whiteCloudTank(3, NUAGE.maxPopulation);
    expect(full.entities.filter((e) => e.species === 'nuage').length).toBe(NUAGE.maxPopulation);
    advanceInPlace(full, Math.round(30 / SIM_DT));
    const water = environmentWater('eaufroide');
    for (const fish of full.entities) {
      expect(Number.isFinite(fish.x) && Number.isFinite(fish.y) && Number.isFinite(fish.z)).toBe(
        true,
      );
      expect(fish.y).toBeGreaterThanOrEqual(water.minY);
      expect(fish.y).toBeLessThanOrEqual(water.maxY);
    }
    const capped = setPopulation(createDefaultWorld(5, 'eaufroide'), 'nuage', 99);
    expect(populationCounts(capped).nuage).toBe(NUAGE.maxPopulation);
  });

  it('même graine, même trajectoire ; autre graine, autre trajectoire', () => {
    const [a, b, c] = [7, 7, 8].map((seed) => whiteCloudTank(seed, 10));
    for (const w of [a, b, c]) {
      advanceInPlace(w, Math.round(20 / SIM_DT));
    }
    expect(a.entities).toEqual(b.entities);
    expect(a.entities.map((e) => e.x)).not.toEqual(c.entities.map((e) => e.x));
  });

  it('sauvegarde : white clouds relus à l’identique', () => {
    const world = whiteCloudTank(11, 10);
    const parsed = parseWorld(serializeWorld(world));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(populationCounts(parsed.world).nuage).toBe(10);
    expect(parsed.world.entities).toEqual(world.entities);
  });
});
