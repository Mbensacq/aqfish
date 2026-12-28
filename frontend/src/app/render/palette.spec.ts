import { Color } from 'three';

import { lightAt } from '../sim/daylight';
import { REEF, TROPICAL_TANK, type Environment } from '../sim/environment';
import { CHIRURGIEN, CLOWN } from '../sim/species';
import { CORAL_COLORS } from './coral-model';
import { CLOWN_EGG_RIPE_COLOR } from './egg-layer';
import {
  decorTintInto,
  environmentNightPenalty,
  flatBrightness,
  TONE_PENALTY_OFF,
  tonePenaltiesInto,
} from './night-shade';
import {
  ENVIRONMENT_NIGHT_TONE_COLORS,
  ENVIRONMENT_NIGHT_TONE_NAMES,
  ENVIRONMENT_TONE_COLORS,
  ENVIRONMENT_TONE_NAMES,
  ENVIRONMENT_TONES,
  EXTENDED_PALETTE_COLORS,
  INPUT_TONES,
  isEnvironmentToneName,
  NIGHT_TONE_COLORS,
  NIGHT_TONES,
  PALETTE,
  PALETTE_COLORS,
  TWILIGHT_TONE_COLORS,
  TWILIGHT_TONES,
} from './palette';
import {
  colorDistanceSq,
  hexToRgb,
  linearToSrgb,
  nearestPaletteIndex,
  type Rgb,
} from './pixel-art';
import { RAIN_OVERCAST_BRIGHTNESS, RAIN_TONES } from './overcast';

describe('PALETTE', () => {
  const names = Object.keys(PALETTE);

  it('déclare entre 32 et 48 couleurs', () => {
    expect(names.length).toBeGreaterThanOrEqual(32);
    expect(names.length).toBeLessThanOrEqual(48);
    expect(PALETTE_COLORS.length).toBe(names.length);
  });

  it('a des noms uniques en camelCase', () => {
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(name).toMatch(/^[a-z][a-zA-Z]*$/);
    }
  });

  it('ne contient que des couleurs #rrggbb valides', () => {
    for (const hex of PALETTE_COLORS) {
      expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(() => hexToRgb(hex)).not.toThrow();
    }
  });

  it('a des couleurs distinctes, assez éloignées pour être discernées', () => {
    expect(new Set(PALETTE_COLORS).size).toBe(PALETTE_COLORS.length);
    const rgb = PALETTE_COLORS.map(hexToRgb);
    // Distance minimale : environ 8 niveaux sur 255 par composante.
    const minDistanceSq = 3 * (8 / 255) ** 2;
    for (let i = 0; i < rgb.length; i++) {
      for (let j = i + 1; j < rgb.length; j++) {
        expect(colorDistanceSq(rgb[i], rgb[j]), `${names[i]} / ${names[j]}`).toBeGreaterThan(
          minDistanceSq,
        );
      }
    }
  });

  it('reprend la palette de départ de docs/DA.md', () => {
    const fromDa = [
      '#0d3b3f', '#1b5e5a', '#2e8b7a', '#5fbfa3', '#a8e6cf',
      '#e3cf9e', '#c9b38a', '#a8916a', '#6e6a63', '#45423e',
      '#163d22', '#1f4d2b', '#2f6b3a', '#4e9a4a', '#8fd16a',
      '#d94a3a', '#f2ead8', '#1c1c22', '#f08a2c', '#f2c14e',
      '#3fa9f5', '#e63946', '#ffd166', '#f4978e',
      '#f7b2bd', '#7bc950', '#e07a2f',
      '#f06a9b', '#ffb703',
      '#141418', '#e8e6e3',
    ]; // prettier-ignore
    for (const hex of fromDa) {
      expect(PALETTE_COLORS).toContain(hex);
    }
  });

  it('garde les entrées utilisées par la scène', () => {
    expect(PALETTE.fondScene).toBe('#141418');
    expect(PALETTE.eauMoyenne).toBe('#2e8b7a');
    expect(PALETTE.sableClair).toBe('#e3cf9e');
  });
});

describe('Tons de nuit et du crépuscule (issue #73, ADR 0021)', () => {
  const extended = EXTENDED_PALETTE_COLORS.map(hexToRgb);
  const day = PALETTE_COLORS.map(hexToRgb);
  const allNames = [
    ...Object.keys(PALETTE),
    ...Object.keys(NIGHT_TONES),
    ...Object.keys(TWILIGHT_TONES),
  ];

  /** Pénalités par couleur de la palette étendue pour l'heure `hour`. */
  function penaltiesAt(hour: number): number[] {
    const p = tonePenaltiesInto(lightAt(hour).intensity, { night: 0, twilight: 0 });
    return [
      ...PALETTE_COLORS.map(() => 0),
      ...NIGHT_TONE_COLORS.map(() => p.night),
      ...TWILIGHT_TONE_COLORS.map(() => p.twilight),
    ];
  }
  const nameAt = (color: Rgb, hour: number) =>
    allNames[nearestPaletteIndex(color, extended, penaltiesAt(hour))];

  it('palette étendue : jour, puis nuit, puis crépuscule ; noms uniques, couleurs valides', () => {
    expect(EXTENDED_PALETTE_COLORS).toEqual([
      ...PALETTE_COLORS,
      ...NIGHT_TONE_COLORS,
      ...TWILIGHT_TONE_COLORS,
    ]);
    expect(new Set(allNames).size).toBe(allNames.length);
    for (const hex of EXTENDED_PALETTE_COLORS) {
      expect(hex).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('toutes les couleurs de la palette étendue sont distinctes et discernables', () => {
    const minDistanceSq = 3 * (8 / 255) ** 2;
    for (let i = 0; i < extended.length; i++) {
      for (let j = i + 1; j < extended.length; j++) {
        expect(
          colorDistanceSq(extended[i], extended[j]),
          `${allNames[i]} / ${allNames[j]}`,
        ).toBeGreaterThan(minDistanceSq);
      }
    }
  });

  it('à midi, aucune couleur ne bascule sur un ton ajouté (balayage de tout l’espace RVB)', () => {
    const noon = penaltiesAt(12);
    const step = 15;
    for (let r = 0; r <= 255; r += step) {
      for (let g = 0; g <= 255; g += step) {
        for (let b = 0; b <= 255; b += step) {
          const c: Rgb = [r / 255, g / 255, b / 255];
          expect(nearestPaletteIndex(c, extended, noon)).toBe(nearestPaletteIndex(c, day));
        }
      }
    }
  });

  it('le sable de minuit n’est plus la roche grise : il devient sableLune', () => {
    // Sable du dessus avant quantification, mesuré au cycle 23 (dessus, puis vu de dessous).
    for (const hex of ['#4a6485', '#4c697d']) {
      const sand = hexToRgb(hex);
      expect(nameAt(sand, 0)).toBe('sableLune');
      expect(nameAt(sand, 2)).toBe('sableLune');
    }
    // Avec la palette de jour seule, le sable de minuit (#486068, ADR 0019) était la roche.
    expect(Object.keys(PALETTE)[nearestPaletteIndex(hexToRgb('#486068'), day)]).toBe('roche');
  });

  it('la nuit, plantes vert-bleu et eau bleue ; au crépuscule, sable chaud', () => {
    // Couleurs mesurées avant quantification (passe court-circuitée), cycle 23.
    expect(nameAt(hexToRgb('#1c4d40'), 0)).toBe('vegetationLune');
    expect(nameAt(hexToRgb('#385471'), 0)).toBe('eauLune');
    // Bleu néon × NIGHT_FLAT_BRIGHTNESS : les néons restent bleu vif.
    expect(nameAt(hexToRgb('#3086c3'), 0)).toBe('neonBleuNuit');
    expect(nameAt(hexToRgb('#9c837a'), 18)).toBe('sableCrepuscule');
    expect(nameAt(hexToRgb('#75717e'), 19)).toBe('sableCrepusculeMauve');
    // En pleine nuit, les tons du crépuscule sont écartés.
    expect(nameAt(hexToRgb('#9c837a'), 0)).not.toBe('sableCrepuscule');
  });

  it('crépuscule de 19 h : sable et rochers mauves ou chauds, pas de gris neutre (#81)', () => {
    // Couleurs mesurées avant quantification (passe court-circuitée), cycle 62, vue
    // trois-quarts à 19 h : dessus et côté du sable, faces de rocher éclairées.
    expect(nameAt(hexToRgb('#756a7c'), 19)).toBe('sableCrepusculeMauve');
    expect(nameAt(hexToRgb('#5e5853'), 19)).toBe('sableCrepusculeOmbre');
    expect(nameAt(hexToRgb('#615062'), 19)).toBe('rocheCrepuscule');
    // À 18 h, faces de rocher éclairées et à l'ombre.
    expect(nameAt(hexToRgb('#6a535d'), 18)).toBe('rocheCrepuscule');
    expect(nameAt(hexToRgb('#42333a'), 18)).toBe('rocheCrepusculeSombre');
    // Côté du sable à 18 h : brun rosé, pas la roche grise.
    expect(nameAt(hexToRgb('#7d6054'), 18)).toBe('sableCrepusculeOmbre');
    // Les tons du sable de 19 h sont saturés : plus d'écart entre canaux que la roche grise.
    const spread = (hex: string) => {
      const [r, g, b] = hexToRgb(hex);
      return Math.max(r, g, b) - Math.min(r, g, b);
    };
    expect(spread(TWILIGHT_TONES.sableCrepusculeMauve)).toBeGreaterThan(2 * spread(PALETTE.roche));
    expect(spread(TWILIGHT_TONES.rocheCrepuscule)).toBeGreaterThan(2 * spread(PALETTE.roche));
  });

  it('chaque ton est capté par lui-même à son heure', () => {
    for (const [name, hex] of Object.entries(NIGHT_TONES)) {
      expect(nameAt(hexToRgb(hex), 0)).toBe(name);
    }
    for (const [name, hex] of Object.entries(TWILIGHT_TONES)) {
      expect(nameAt(hexToRgb(hex), 18)).toBe(name);
    }
  });
});

describe('Tons d’environnement (#148, ADR 0039)', () => {
  const others = [
    ...Object.keys(PALETTE),
    ...Object.keys(NIGHT_TONES),
    ...Object.keys(TWILIGHT_TONES),
  ];

  it('tons du récif (eau, #148 ; coraux violets, #149 ; clown, #150 ; chirurgien, #151), valides, hors de la palette étendue', () => {
    expect(ENVIRONMENT_TONE_NAMES).toEqual([
      'eauRecif',
      'eauRecifClaire',
      'corailViolet',
      'corailVioletClair',
      'clownOrange',
      'chirurgienBleu',
      'eauThe',
      'eauTheClaire',
      'vegetationClaireCouvert',
      'vegetationLumineuseCouvert',
      'rocheCouvert',
      'rocheSombreCouvert',
      'sableOmbreCouvert',
      'clownOrangeNuit',
      'chirurgienBleuNuit',
      'chirurgienJauneNuit',
    ]);
    expect(ENVIRONMENT_TONE_COLORS).toEqual(Object.values(ENVIRONMENT_TONES));
    for (const name of ENVIRONMENT_TONE_NAMES) {
      expect(others).not.toContain(name);
      expect(isEnvironmentToneName(name)).toBe(true);
    }
    for (const hex of ENVIRONMENT_TONE_COLORS) {
      expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(EXTENDED_PALETTE_COLORS).not.toContain(hex);
    }
    for (const bad of ['eauMoyenne', 'constructor', 'toString', '']) {
      expect(isEnvironmentToneName(bad)).toBe(false);
    }
  });

  it('discernables entre eux et de toute couleur de la palette étendue', () => {
    const minDistanceSq = 3 * (8 / 255) ** 2;
    const tones = ENVIRONMENT_TONE_COLORS.map(hexToRgb);
    const all = [...EXTENDED_PALETTE_COLORS.map(hexToRgb), ...tones];
    for (const tone of tones) {
      for (const other of all) {
        if (other !== tone) {
          expect(colorDistanceSq(tone, other)).toBeGreaterThan(minDistanceSq);
        }
      }
    }
  });

  it('bleus : le ton de la surface est plus clair que celui du volume', () => {
    const [body, surface] = [ENVIRONMENT_TONES.eauRecif, ENVIRONMENT_TONES.eauRecifClaire].map(
      hexToRgb,
    );
    for (const [r, g, b] of [body, surface]) {
      expect(b).toBeGreaterThan(g);
      expect(g).toBeGreaterThan(r);
    }
    const sum = (c: Rgb) => c[0] + c[1] + c[2];
    expect(sum(surface)).toBeGreaterThan(sum(body));
  });
});

describe('Tons de l’eau brun-thé (#239)', () => {
  it('bruns : rouge > vert > bleu, surface plus claire que le volume', () => {
    const [body, surface] = [ENVIRONMENT_TONES.eauThe, ENVIRONMENT_TONES.eauTheClaire].map(
      hexToRgb,
    );
    for (const [r, g, b] of [body, surface]) {
      expect(r).toBeGreaterThan(g);
      expect(g).toBeGreaterThan(b);
    }
    const sum = (c: Rgb) => c[0] + c[1] + c[2];
    expect(sum(surface)).toBeGreaterThan(sum(body));
  });
});

describe('Tons du ciel couvert (#123)', () => {
  // Trois niveaux sur 255 au plus : `sableOmbreCouvert` est décalé pour rester discernable des
  // tons du crépuscule (test « discernables » ci-dessus).
  it('chaque ton est sa couleur de jour à RAIN_OVERCAST_BRIGHTNESS, à trois niveaux près', () => {
    const sources: Record<string, string> = {
      vegetationClaireCouvert: PALETTE.vegetationClaire,
      vegetationLumineuseCouvert: PALETTE.vegetationLumineuse,
      rocheCouvert: PALETTE.roche,
      rocheSombreCouvert: PALETTE.rocheSombre,
      sableOmbreCouvert: PALETTE.sableOmbre,
    };
    expect(Object.keys(sources)).toEqual(RAIN_TONES);
    for (const name of RAIN_TONES) {
      const tone = hexToRgb(ENVIRONMENT_TONES[name as keyof typeof ENVIRONMENT_TONES]);
      const day = hexToRgb(sources[name]);
      for (let k = 0; k < 3; k++) {
        expect(Math.abs(tone[k] - day[k] * RAIN_OVERCAST_BRIGHTNESS)).toBeLessThanOrEqual(3 / 255);
      }
    }
  });
});

describe('Nuit des poissons du récif (#164, ADR 0227)', () => {
  const names = [
    ...Object.keys(PALETTE),
    ...Object.keys(NIGHT_TONES),
    ...Object.keys(TWILIGHT_TONES),
    ...ENVIRONMENT_TONE_NAMES,
  ];
  const colors = [...EXTENDED_PALETTE_COLORS, ...ENVIRONMENT_TONE_COLORS].map(hexToRgb);

  /** Couleur `hex` multipliée par `factor` (linéaire, par canal), en sRGB. */
  function shaded(hex: string, factor: readonly number[]): Rgb {
    const linear = new Color(hex);
    return [
      linearToSrgb(Math.min(1, linear.r * factor[0])),
      linearToSrgb(Math.min(1, linear.g * factor[1])),
      linearToSrgb(Math.min(1, linear.b * factor[2])),
    ];
  }

  /** Nom de la couleur affichée pour `color` dans `env` à l'intensité du jour `intensity`. */
  function shown(color: Rgb, env: Environment, intensity: number): string {
    const p = tonePenaltiesInto(intensity, { night: 0, twilight: 0 });
    const penalties = [
      ...PALETTE_COLORS.map(() => 0),
      ...NIGHT_TONE_COLORS.map(() => p.night),
      ...TWILIGHT_TONE_COLORS.map(() => p.twilight),
      ...ENVIRONMENT_TONE_NAMES.map((name) => {
        const declared = env.tones.includes(name) ? 0 : TONE_PENALTY_OFF;
        const nightOnly = ENVIRONMENT_NIGHT_TONE_NAMES.includes(name);
        return nightOnly ? environmentNightPenalty(declared, p.night) : declared;
      }),
    ];
    return names[nearestPaletteIndex(color, colors, penalties)];
  }

  /** Couleur plate `hex` (poisson, œuf) affichée dans `env` à l'heure `hour`. */
  function flatAt(hex: string, hour: number, env: Environment = REEF): string {
    const { intensity } = lightAt(hour);
    const f = flatBrightness(intensity);
    return shown(shaded(hex, [f, f, f]), env, intensity);
  }

  const FISH = [
    { hex: CLOWN.colors.stripe, day: 'clownOrange', night: 'clownOrangeNuit' },
    { hex: CHIRURGIEN.colors.stripe, day: 'chirurgienBleu', night: 'chirurgienBleuNuit' },
    { hex: CHIRURGIEN.colors.fin, day: 'poissonJaune', night: 'chirurgienJauneNuit' },
  ];

  it.each(FISH)('$day : couleur de jour à midi, $night à minuit', ({ hex, day, night }) => {
    expect(flatAt(hex, 12)).toBe(day);
    expect(flatAt(hex, 0)).toBe(night);
  });

  it('chaque ton de nuit est nettement plus sombre que la couleur de jour', () => {
    const sum = (c: Rgb) => c[0] + c[1] + c[2];
    FISH.forEach(({ hex }, i) => {
      const night = hexToRgb(ENVIRONMENT_NIGHT_TONE_COLORS[i]);
      expect(sum(night)).toBeLessThan(0.85 * sum(hexToRgb(hex)));
      // Au moins 40 niveaux sur 255 d'écart.
      expect(colorDistanceSq(night, hexToRgb(hex))).toBeGreaterThan((40 / 255) ** 2);
    });
  });

  it('à minuit, clown et chirurgien se détachent de l’eau et l’un de l’autre', () => {
    const [clown, blue] = ENVIRONMENT_NIGHT_TONE_COLORS.map(hexToRgb);
    const min = (60 / 255) ** 2;
    expect(colorDistanceSq(clown, blue)).toBeGreaterThan(min);
    for (const water of [NIGHT_TONES.eauLune, NIGHT_TONES.eauLuneClaire, NIGHT_TONES.sableLune]) {
      expect(colorDistanceSq(clown, hexToRgb(water))).toBeGreaterThan(min);
      expect(colorDistanceSq(blue, hexToRgb(water))).toBeGreaterThan(min);
    }
  });

  it('ailleurs que dans le récif, aucun ton de nuit de ses poissons, à aucune heure', () => {
    for (const { hex } of FISH) {
      for (const hour of [0, 6, 12, 19, 19.8]) {
        expect(ENVIRONMENT_NIGHT_TONE_NAMES).not.toContain(flatAt(hex, hour, TROPICAL_TANK));
      }
    }
  });

  it('ne captent aucun corail, de l’aube à la nuit', () => {
    const tint: [number, number, number] = [1, 1, 1];
    for (let step = 0; step <= 200; step++) {
      const intensity = step / 200;
      decorTintInto(intensity, tint);
      for (const { side, top } of Object.values(CORAL_COLORS)) {
        for (const hex of [side, top]) {
          expect(ENVIRONMENT_NIGHT_TONE_NAMES, `${hex} à ${intensity}`).not.toContain(
            shown(shaded(hex, tint), REEF, intensity),
          );
        }
      }
    }
  });

  it('à minuit, les œufs mûrs restent distincts de la robe du clown', () => {
    expect(flatAt(CLOWN_EGG_RIPE_COLOR, 0)).toBe('koiRouge');
  });
});

describe('Tons d’entrée (#81)', () => {
  it('sont des couleurs valides, absentes de la passe palette (jamais affichées telles quelles)', () => {
    for (const hex of Object.values(INPUT_TONES)) {
      expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(EXTENDED_PALETTE_COLORS).not.toContain(hex);
      expect(ENVIRONMENT_TONE_COLORS).not.toContain(hex);
    }
  });
});
