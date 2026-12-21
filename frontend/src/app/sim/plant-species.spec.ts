// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { DEFAULT_DECOR, parseDecorItems, validateDecorItem, type DecorItem } from './decor';
import { addDecorItem, withDecor } from './decor-edit';
import { ENVIRONMENT_IDS } from './environment';
import { PLANT_FORMS } from './plant';
import {
  DEFAULT_SPECIES_BY_FORM,
  GAME_APPROXIMATION,
  isPlantSpeciesId,
  PLANT_SPECIES,
  PLANT_SPECIES_IDS,
  plantFieldSource,
  plantSpecies,
  plantSpeciesOf,
  type PlantSpeciesId,
} from './plant-species';
import { PLANT_SOURCED_FIELDS } from './plant-species-data';
import {
  PLANT_FORM_KIND,
  PLANT_UPTAKE_MG_N_PER_M2_DAY,
  plantMass,
  plantUptakeCapacity,
} from './plant-uptake';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { parseWorld, serializeWorld } from './save';
import { SPECIES } from './species';
import { createDefaultWorld } from './world';

const plant = (extra: Partial<DecorItem> = {}): DecorItem => ({
  kind: 'plant',
  form: 'tall',
  x: 0,
  z: 0,
  rotation: 0,
  scale: 1,
  seed: 7,
  ...extra,
});

describe('catalogue des espèces de plantes (#940)', () => {
  it('compte entre 14 et 18 espèces aux identifiants uniques', () => {
    expect(PLANT_SPECIES.length).toBeGreaterThanOrEqual(14);
    expect(PLANT_SPECIES.length).toBeLessThanOrEqual(18);
    expect(new Set(PLANT_SPECIES_IDS).size).toBe(PLANT_SPECIES.length);
  });

  it('donne à chaque donnée de chaque espèce une source ou la mention « approximation de jeu »', () => {
    for (const species of PLANT_SPECIES) {
      for (const field of PLANT_SOURCED_FIELDS) {
        expect(plantFieldSource(species, field).trim().length).toBeGreaterThan(0);
      }
    }
    expect(plantFieldSource(plantSpecies('fougere-java'), 'light')).toBe(GAME_APPROXIMATION);
    expect(plantFieldSource(plantSpecies('anubias-nana'), 'anchor')).toContain('[P1]');
  });

  it('a des noms, des milieux du jeu et des mangeurs qui existent', () => {
    for (const species of PLANT_SPECIES) {
      expect(species.name.length).toBeGreaterThan(0);
      expect(species.scientificName.length).toBeGreaterThan(0);
      expect(PLANT_FORMS).toContain(species.form);
      expect(species.habitats.length).toBeGreaterThan(0);
      for (const habitat of species.habitats) {
        expect(ENVIRONMENT_IDS).toContain(habitat);
      }
      for (const eater of species.eatenBy) {
        expect(Object.keys(SPECIES)).toContain(eater);
      }
    }
  });

  it('range les plantes flottantes à la surface, et elles seules', () => {
    for (const species of PLANT_SPECIES) {
      expect(species.anchor === 'surface').toBe(species.form === 'floating');
      expect(species.kind === 'flottante').toBe(species.form === 'floating');
    }
  });

  it('compte au moins deux épiphytes et deux plantes de sol', () => {
    expect(PLANT_SPECIES.filter((s) => s.anchor === 'epiphyte').length).toBeGreaterThanOrEqual(2);
    expect(PLANT_SPECIES.filter((s) => s.anchor === 'sol').length).toBeGreaterThanOrEqual(2);
  });

  it('donne à chaque forme une espèce par défaut de cette forme et du type d’avant #940', () => {
    for (const form of PLANT_FORMS) {
      const species = plantSpecies(DEFAULT_SPECIES_BY_FORM[form]);
      expect(species.form).toBe(form);
      expect(species.anchor).not.toBe('epiphyte');
    }
    expect(PLANT_FORM_KIND).toEqual({ tall: 'rapide', tuft: 'lente', floating: 'flottante' });
  });

  it('reconnaît les identifiants du catalogue et refuse les autres', () => {
    expect(isPlantSpeciesId('anubias-nana')).toBe(true);
    expect(isPlantSpeciesId('anubias')).toBe(false);
    expect(isPlantSpeciesId(undefined)).toBe(false);
    expect(isPlantSpeciesId(3)).toBe(false);
    expect(() => plantSpecies('inconnue' as PlantSpeciesId)).toThrow(RangeError);
  });

  it('lit l’espèce écrite d’une plante, sinon celle par défaut de sa forme', () => {
    expect(plantSpeciesOf({ form: 'tuft', species: 'anubias-nana' }).id).toBe('anubias-nana');
    expect(plantSpeciesOf({ form: 'tuft' }).id).toBe('cryptocoryne-wendtii');
    expect(plantSpeciesOf({ form: 'floating' }).id).toBe('salvinia');
  });
});

describe('espèce des plantes du décor (#940)', () => {
  it('accepte une espèce de la forme de la plante et la garde au décodage', () => {
    const item = plant({ form: 'tuft', species: 'anubias-nana' });
    expect(validateDecorItem(item)).toEqual([]);
    expect(parseDecorItems([item])[0].species).toBe('anubias-nana');
  });

  it('refuse une espèce inconnue, d’une autre forme, ou donnée à autre chose qu’une plante', () => {
    expect(validateDecorItem(plant({ species: 'x' as PlantSpeciesId }))).toEqual([
      'espèce de plante inconnue : x',
    ]);
    expect(validateDecorItem(plant({ form: 'tall', species: 'salvinia' }))[0]).toContain(
      'forme floating',
    );
    const rock = { kind: 'rock', x: 0, z: 0, rotation: 0, scale: 1, seed: 7, species: 'salvinia' };
    expect(validateDecorItem(rock)).toEqual(['species est réservée aux plantes']);
  });

  it('n’écrit aucune espèce pour une plante qui n’en a pas (décor d’avant #940 inchangé)', () => {
    const items = parseDecorItems([plant()]);
    expect(items[0]).not.toHaveProperty('species');
  });

  it('relit une sauvegarde d’avant #940 : même nombre de plantes, chacune d’une espèce proche', () => {
    const world = createDefaultWorld(42);
    const plantsBefore = world.decor.filter((i) => i.kind === 'plant');
    expect(plantsBefore.length).toBeGreaterThan(0);
    expect(plantsBefore.every((i) => i.species === undefined)).toBe(true);
    const text = serializeWorld(world);
    expect(JSON.stringify((JSON.parse(text) as { decor: unknown }).decor)).not.toContain(
      '"species"',
    );
    const result = parseWorld(text);
    expect(result.ok).toBe(true);
    const plants = result.ok ? result.world.decor.filter((i) => i.kind === 'plant') : [];
    expect(plants.length).toBe(plantsBefore.length);
    for (const item of plants) {
      const species = plantSpeciesOf({ form: item.form!, species: item.species });
      expect(species.form).toBe(item.form);
      expect(PLANT_SPECIES_IDS).toContain(species.id);
    }
  });

  it('restitue l’espèce d’une plante ajoutée à l’éditeur après sauvegarde', () => {
    const decor = addDecorItem(DEFAULT_DECOR, 'anubias', { x: -0.25, z: -0.05 }, 42, 'tropical')!;
    const world = withDecor(createDefaultWorld(42), decor);
    const result = parseWorld(serializeWorld(world));
    expect(result.ok && result.world.decor.at(-1)?.species).toBe('anubias-nana');
  });

  it('fait absorber chaque plante selon le type de son espèce', () => {
    for (const species of PLANT_SPECIES) {
      const item = plant({ form: species.form, species: species.id });
      const bare = plant({ form: species.form });
      const capacity = plantUptakeCapacity([item], undefined, 0.3, 1);
      const expected =
        (plantMass(item, undefined, 0.3) * PLANT_UPTAKE_MG_N_PER_M2_DAY[species.kind]) /
        DEFAULT_DAY_LENGTH_SECONDS;
      expect(capacity).toBeCloseTo(expected, 15);
      expect(capacity).toBe(plantUptakeCapacity([bare], undefined, 0.3, 1));
    }
  });
});
