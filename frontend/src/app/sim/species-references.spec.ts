import { describe, expect, it } from 'vitest';

import { addWarnings } from './add-warnings';
import { ENVIRONMENT_IDS, environmentById, environmentWater } from './environment';
import type { SpeciesId } from './species';
import { tankComparison } from './species-care';
import { sheetRows, type SheetFieldName } from './species-sheet';
import { wikiSheet } from './species-wiki';
import { capacityAlert, tankCapacity } from './tank-capacity-limits';
import { profileVerdict, verdictProfile } from './verdict';
import { WATER_TEMPERATURES, waterLiters } from './water';
import { FRESH_PH } from './water-ph';
import { createDefaultWorld } from './world';

/**
 * Tailles adultes et plages préférées face aux références de `docs/ESPECES.md` (#995,
 * ADR 0224) : valeurs alignées affichées avec leur source, écarts gardés en approximation, et
 * populations par défaut sans alerte nouvelle.
 */

/** Valeurs alignées sur `docs/ESPECES.md` : espèce, champ, valeur affichée, source affichée. */
const ALIGNED: readonly (readonly [SpeciesId, SheetFieldName, string, string])[] = [
  ['neon', 'temperaturePreferred', '21 – 25 °C', '(Seriously Fish)'],
  ['corydora', 'adultSize', '7 cm', '(Seriously Fish, longueur standard)'],
  ['clown', 'adultSize', '11 cm', '(FishBase, longueur totale)'],
];

/** Écarts gardés par l'ADR 0224 : jamais présentés comme sourcés. */
const KEPT: readonly (readonly [SpeciesId, SheetFieldName, string])[] = [
  ['neon', 'adultSize', '4 cm'],
  ['guppy', 'adultSize', '5 cm'],
  ['guppy', 'temperaturePreferred', '23 – 27 °C'],
  ['corydora', 'temperaturePreferred', '22 – 24 °C'],
  ['koi', 'adultSize', '60 cm'],
  ['koi', 'temperaturePreferred', '18 – 25 °C'],
  ['axolotl', 'adultSize', '25 cm'],
  ['clown', 'temperaturePreferred', '25 – 27 °C'],
  ['rouge', 'temperaturePreferred', '15 – 22 °C'],
];

describe('valeurs de jeu face aux références (#995, ADR 0224)', () => {
  it.each(ALIGNED)('%s, %s : %s, avec sa source dans la fiche et le wiki', (id, field, ...text) => {
    const [value, note] = text;
    const expected = { value, status: `Source : documentation du projet ${note}` };

    expect(sheetRows(id).find((row) => row.field === field)).toMatchObject(expected);
    expect(wikiSheet(id).rows.find((row) => row.field === field)).toMatchObject(expected);
  });

  it.each(KEPT)('%s, %s : %s gardé, en approximation de jeu', (id, field, value) => {
    expect(sheetRows(id).find((row) => row.field === field)).toMatchObject({
      value,
      status: 'Approximation de jeu',
    });
  });

  it.each(ENVIRONMENT_IDS)('%s : la population par défaut ne déclenche aucune alerte', (env) => {
    const { population, species } = environmentById(env);
    const liters = waterLiters(environmentWater(env));
    const counts = Object.fromEntries(population.map((entry) => [entry.species, entry.count]));

    for (const { species: id, count } of population) {
      const water = tankComparison(id, WATER_TEMPERATURES[env], FRESH_PH[env]);
      expect(
        water.map((row) => row.fit),
        id,
      ).toEqual(['dans-la-plage', 'dans-la-plage']);
      expect(addWarnings(id, count, liters, counts, species), id).toEqual([]);
      for (const { species: other } of population) {
        const { level } = profileVerdict(verdictProfile(id), verdictProfile(other));
        expect(level, `${id} et ${other}`).not.toBe('incompatible');
      }
    }
    expect(capacityAlert(tankCapacity(createDefaultWorld(1, env)))).toBeNull();
  });

  it('récif : la taille sourcée du clown laisse la population par défaut sous la capacité', () => {
    const { status } = tankCapacity(createDefaultWorld(1, 'recif'));

    // 3 clowns de 11 cm et 4 chirurgiens de 31 cm, à 2 L/cm (66 % avec des clowns de 9 cm).
    expect(status.needLiters).toBeCloseTo(314, 6);
    expect(Math.round(status.occupation * 100)).toBe(69);
  });
});
