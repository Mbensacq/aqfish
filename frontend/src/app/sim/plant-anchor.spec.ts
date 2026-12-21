// @vitest-environment node
import { describe, expect, it } from 'vitest';

import type { DecorItem } from './decor';
import { addDecorItem, DECOR_CHOICE_IDS, isEpiphyteTool } from './decor-edit';
import { anchorRefusalText, canAnchorOn, decorSupport, plantAnchorRefusal } from './plant-anchor';
import { plantSpecies } from './plant-species';

const base = { x: 0, z: 0, rotation: 0, scale: 1 };
const rock: DecorItem = { kind: 'rock', ...base, seed: 11 };
const wood: DecorItem = { kind: 'wood', ...base, seed: 5 };
const anubias = (elevation?: number): DecorItem => ({
  kind: 'plant',
  form: 'tuft',
  species: 'anubias-nana',
  ...base,
  seed: 9,
  ...(elevation === undefined ? {} : { elevation }),
});
const crypt: DecorItem = { kind: 'plant', form: 'tuft', ...base, seed: 9 };

describe('fixation des plantes (#940)', () => {
  it('refuse une épiphyte sur le sable et l’accepte sur un bois et sur une roche', () => {
    const species = plantSpecies('anubias-nana');
    expect(canAnchorOn(species, 'sable')).toBe(false);
    expect(canAnchorOn(species, 'bois')).toBe(true);
    expect(canAnchorOn(species, 'roche')).toBe(true);
    expect(canAnchorOn(species, 'surface')).toBe(false);
  });

  it('accepte une plante de sol dans le sable (et sur un élément, comme avant #940)', () => {
    const species = plantSpecies('cryptocoryne-wendtii');
    expect(canAnchorOn(species, 'sable')).toBe(true);
    expect(canAnchorOn(species, 'roche')).toBe(true);
    expect(canAnchorOn(species, 'surface')).toBe(false);
  });

  it('garde une plante flottante à la surface', () => {
    const species = plantSpecies('salvinia');
    expect(canAnchorOn(species, 'surface')).toBe(true);
    expect(canAnchorOn(species, 'sable')).toBe(false);
  });

  it('lit le support : sable sans élévation, roche ou bois sous la plante, surface', () => {
    expect(decorSupport([rock, anubias()], 1)).toBe('sable');
    expect(decorSupport([rock, anubias(0.05)], 1)).toBe('roche');
    expect(decorSupport([wood, anubias(0.03)], 1)).toBe('bois');
    // Le bois est plus proche que le rocher éloigné.
    expect(decorSupport([{ ...rock, x: 0.3 }, wood, anubias(0.03)], 2)).toBe('bois');
    // Élevée sans rien dessous (décor importé) : comptée sur le sable.
    expect(decorSupport([anubias(0.05)], 0)).toBe('sable');
    const salvinia: DecorItem = { kind: 'plant', form: 'floating', ...base, seed: 3 };
    expect(decorSupport([salvinia], 0)).toBe('surface');
  });

  it('ne compte pas sur un rocher ou un bois trop éloigné pour porter la plante (#942)', () => {
    // Élevée au-dessus du sable, le rocher le plus proche à 30 cm : rien ne la porte.
    expect(decorSupport([{ ...rock, x: 0.3 }, anubias(0.03)], 1)).toBe('sable');
    expect(plantAnchorRefusal([{ ...rock, x: 0.3 }, anubias(0.03)], 1)).toContain('Pose refusée');
    // Le même rocher sous la plante la porte.
    expect(
      decorSupport(
        [
          { ...rock, x: 0.3 },
          { ...anubias(0.05), x: 0.3 },
        ],
        1,
      ),
    ).toBe('roche');
  });

  it('refuse l’indice d’un élément qui n’existe pas', () => {
    expect(() => decorSupport([rock], 1)).toThrow(RangeError);
    expect(() => decorSupport([rock], -1)).toThrow(RangeError);
    expect(() => decorSupport([rock], 0.5)).toThrow(RangeError);
  });

  it('explique le refus d’une épiphyte sur le sable en cartel, avec sa source', () => {
    const refusal = plantAnchorRefusal([rock, anubias()], 1);
    expect(refusal).toContain('Anubias nain · Anubias barteri var. nana');
    expect(refusal).toContain('bois ou une roche');
    expect(refusal).toContain('[P1]');
  });

  it('adapte le texte du refus au mode de fixation de l’espèce (#942)', () => {
    expect(anchorRefusalText(plantSpecies('anubias-nana'))).toContain('épiphyte');
    const soil = anchorRefusalText(plantSpecies('cryptocoryne-wendtii'));
    expect(soil).toContain('Cryptocoryne wendtii');
    expect(soil).toContain('plante de sol');
    expect(soil).not.toContain('épiphyte');
    const floating = anchorRefusalText(plantSpecies('salvinia'));
    expect(floating).toContain('plante flottante');
    expect(floating).toContain('surface de l’eau');
    expect(floating).not.toContain('épiphyte');
  });

  it('n’oppose aucun refus à une épiphyte sur une roche, à une plante de sol, ni à un rocher', () => {
    expect(plantAnchorRefusal([rock, anubias(0.05)], 1)).toBeNull();
    expect(plantAnchorRefusal([crypt], 0)).toBeNull();
    expect(plantAnchorRefusal([rock], 0)).toBeNull();
    expect(plantAnchorRefusal([rock], 4)).toBeNull();
  });

  it('reconnaît les outils de l’éditeur qui posent une épiphyte', () => {
    expect(DECOR_CHOICE_IDS.filter(isEpiphyteTool)).toEqual(['anubias', 'java-fern']);
    expect(isEpiphyteTool('select')).toBe(false);
    expect(isEpiphyteTool('inconnu')).toBe(false);
  });

  it('pose l’espèce de l’outil sur la plante ajoutée, et aucune pour une plante générique', () => {
    expect(addDecorItem([], 'java-fern', { x: 0, z: 0 }, 1, 'tropical')?.[0]).toMatchObject({
      form: 'tuft',
      species: 'fougere-java',
    });
    expect(addDecorItem([], 'tuft', { x: 0, z: 0 }, 1, 'tropical')?.[0]).not.toHaveProperty(
      'species',
    );
  });
});
