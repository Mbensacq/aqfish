import { environmentWater } from './environment';
import { DIG_PITCH } from './floor-dig';
import { AXOLOTL, KOI, NEON, SPECIES, validateSpecies, type SpeciesId } from './species';
import { swimBox, validateMargins, verticalMargin } from './swim-margins';
import { swimBounds } from './swimmer';
import { shrinkBox } from './tank';

const WATER = environmentWater('bassin');

describe('marges de nage (#99, ADR 0233)', () => {
  it('sans marge verticale propre, bornes inchangées au bit près', () => {
    const plain = (Object.keys(SPECIES) as SpeciesId[]).filter(
      (id) => SPECIES[id].verticalMargin === undefined,
    );
    expect(plain).toHaveLength(Object.keys(SPECIES).length - 1);
    for (const id of plain) {
      const def = SPECIES[id];
      expect(verticalMargin(def), id).toBe(def.wallMargin);
      expect(swimBox(def, WATER), id).toEqual(shrinkBox(WATER, def.wallMargin));
    }
  });

  it('une marge verticale ne change que le fond et la surface', () => {
    const before = swimBounds(NEON, WATER).hard;
    const after = swimBounds({ ...NEON, verticalMargin: 0.02 }, WATER).hard;
    expect(after).toEqual({ ...before, minY: WATER.minY + 0.02, maxY: WATER.maxY - 0.02 });
  });

  it('marge verticale plus grande que la moitié de l’eau : plan médian, jamais de boîte inversée', () => {
    const { minY, maxY } = swimBox({ wallMargin: 0.05, verticalMargin: 1 }, WATER);
    expect(minY).toBe(maxY);
    expect(minY).toBeCloseTo((WATER.minY + WATER.maxY) / 2, 12);
  });

  it('koï : 17 cm au moins, 16 cm de bande de nage, marge aux parois selon sa longueur', () => {
    expect(KOI.bodyLength).toBeGreaterThanOrEqual(0.17);
    expect(KOI.wallMargin).toBeGreaterThanOrEqual(KOI.bodyLength / 2);
    const { hard } = swimBounds(KOI, WATER);
    expect(hard.maxY - hard.minY).toBeGreaterThanOrEqual(0.16 - 1e-9);
    expect(hard.minX - WATER.minX).toBeCloseTo(KOI.wallMargin, 12);
  });

  it('validation : accepte une marge juste suffisante pour la fouille, refuse en dessous', () => {
    const snout = (KOI.bodyLength / 2) * Math.sin(DIG_PITCH);
    expect(validateMargins({ ...KOI, verticalMargin: snout })).toEqual([]);
    expect(validateMargins({ ...KOI, verticalMargin: snout - 1e-6 })).toEqual([
      'verticalMargin doit couvrir le museau à la plus forte inclinaison',
    ]);
    // Une espèce qui ne fouille pas tête en bas n'a besoin que de son `maxPitch`.
    const flat = (NEON.bodyLength / 2) * Math.sin(NEON.maxPitch);
    expect(validateMargins({ ...NEON, verticalMargin: flat })).toEqual([]);
  });

  it.each([-0.01, 0, Number.NaN, Number.POSITIVE_INFINITY])(
    'validation : refuse la marge verticale %s',
    (margin) => {
      expect(validateSpecies({ ...KOI, verticalMargin: margin }).join(' ')).toContain(
        'verticalMargin',
      );
    },
  );

  it.each([-0.01, 0, Number.NaN, Number.POSITIVE_INFINITY])(
    'validation : refuse la marge aux parois %s',
    (margin) => {
      expect(validateSpecies({ ...NEON, wallMargin: margin })).toContain(
        `wallMargin doit être un réel strictement positif (reçu : ${margin})`,
      );
    },
  );

  it('validation : réservée aux espèces qui nagent', () => {
    expect(validateMargins({ ...AXOLOTL, verticalMargin: 0.07 })).toEqual([
      'verticalMargin est réservé aux espèces qui nagent',
    ]);
  });
});
