// @vitest-environment node
import { SIM_DT } from './constants';
import {
  carryClock,
  clampIntensity,
  createDayClock,
  createDayLight,
  dayIntensityAt,
  DAY_PHASE_MIN_INTENSITY,
  dayPhaseAt,
  NIGHT_PHASE_MAX_INTENSITY,
  DAY_ELEVATION,
  DEFAULT_DAY_CLOCK,
  DEFAULT_DAY_LENGTH_SECONDS,
  freezeClock,
  freezeClockAt,
  hourAt,
  lightAt,
  lightAtInto,
  MIDNIGHT_HOUR,
  mix,
  NIGHT_ELEVATION,
  NIGHT_SKY,
  NIGHT_TINT,
  NOON_HOUR,
  normalizeHour,
  resumeClock,
  sunElevation,
  toggleClock,
  twilightWeight,
  type DayLight,
  formatHour,
  HOUR_SLIDER_STEP,
  snapHour,
} from './daylight';
import { advance, createDefaultWorld, createWorld, ticksFor } from './world';

/** Plus grand écart entre deux lumières (toutes composantes confondues). */
function lightDistance(a: DayLight, b: DayLight): number {
  let d = Math.abs(a.intensity - b.intensity);
  for (let i = 0; i < 3; i++) {
    d = Math.max(d, Math.abs(a.tint[i] - b.tint[i]), Math.abs(a.sky[i] - b.sky[i]));
  }
  return d;
}

describe('lightAt : courbe de lumière', () => {
  it('midi : plein jour, lumière et ciel exactement blancs', () => {
    expect(lightAt(12)).toEqual({ intensity: 1, tint: [1, 1, 1], sky: [1, 1, 1], moon: 1 });
  });

  it('minuit : intensité nulle, teintes de nuit exactes', () => {
    expect(lightAt(0)).toEqual({ intensity: 0, tint: NIGHT_TINT, sky: NIGHT_SKY, moon: 1 });
  });

  it('bornes : 0 h et 24 h donnent la même lumière ; périodique de 24 h', () => {
    expect(lightAt(24)).toEqual(lightAt(0));
    for (const h of [0.5, 3, 6.25, 12, 17.9, 23.99]) {
      const a = lightAt(h);
      for (const b of [lightAt(h + 24), lightAt(h - 24), lightAt(h + 48)]) {
        expect(lightDistance(a, b)).toBeLessThan(1e-12);
      }
    }
  });

  it('plein jour de 8 h à 16 h, pleine nuit avant 4 h et après 20 h (#73)', () => {
    for (const h of [8, 9, 10, 14, 16]) {
      expect(lightAt(h).intensity).toBe(1);
      expect(lightAt(h).tint).toEqual([1, 1, 1]);
    }
    // 19 h n'est plus la pleine nuit : le crépuscule dure jusque vers 19 h 30 (#73).
    expect(lightAt(19).intensity).toBeGreaterThan(0.1);
    for (const h of [0, 2, 4, 20, 21, 23.5]) {
      expect(lightAt(h).intensity).toBe(0);
      expect(lightAt(h).tint).toEqual(NIGHT_TINT);
    }
  });

  it('6 h : valeur exacte de l’aube (smoothstep de l’élévation nulle)', () => {
    const x = (0 - NIGHT_ELEVATION) / (DAY_ELEVATION - NIGHT_ELEVATION);
    expect(lightAt(6).intensity).toBeCloseTo(x * x * (3 - 2 * x), 12);
    // Élévation nulle au milieu de [−0,5 ; 0,5] : smoothstep(1/2) = 1/2.
    expect(lightAt(6).intensity).toBeCloseTo(1 / 2, 12);
  });

  it('aube et crépuscule : lumière orangée (rouge > bleu), symétriques autour de midi', () => {
    for (const h of [6, 6.5, 7]) {
      const dawn = lightAt(h);
      expect(dawn.tint[0]).toBeGreaterThan(dawn.tint[2]);
      expect(lightDistance(dawn, lightAt(24 - h))).toBeLessThan(1e-12);
    }
  });

  it('nuit : lumière bleutée (bleu > rouge)', () => {
    const night = lightAt(2);
    expect(night.tint[2]).toBeGreaterThan(night.tint[0]);
    expect(night.sky[2]).toBeGreaterThan(night.sky[0]);
  });

  it('continue : deux heures voisines (pas d’une minute) donnent des lumières voisines', () => {
    const minute = 1 / 60;
    let previous = lightAt(0);
    for (let h = minute; h <= 24 + 1e-9; h += minute) {
      const current = lightAt(h);
      expect(lightDistance(previous, current)).toBeLessThan(0.01);
      previous = current;
    }
  });

  it('valeurs toujours dans [0, 1]', () => {
    for (let h = 0; h < 24; h += 0.1) {
      const light = lightAt(h);
      for (const v of [light.intensity, ...light.tint, ...light.sky]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('heure non finie : RangeError', () => {
    for (const h of [Number.NaN, Infinity, -Infinity]) {
      expect(() => lightAt(h)).toThrow(RangeError);
    }
  });
});

describe('sunElevation et normalizeHour', () => {
  it('élévation : −1 à minuit, 1 à midi, ≈ 0 à 6 h et 18 h', () => {
    expect(sunElevation(0)).toBe(-1);
    expect(sunElevation(12)).toBe(1);
    expect(Math.abs(sunElevation(6))).toBeLessThan(1e-12);
    expect(Math.abs(sunElevation(18))).toBeLessThan(1e-12);
  });

  it('normalise dans [0, 24), sans −0', () => {
    expect(normalizeHour(24)).toBe(0);
    expect(normalizeHour(-1)).toBe(23);
    expect(normalizeHour(49.5)).toBe(1.5);
    expect(Object.is(normalizeHour(-0), 0)).toBe(true);
    expect(Object.is(normalizeHour(-24), 0)).toBe(true);
    // Reste négatif infime : arrondi à 24, ramené à 0.
    expect(normalizeHour(-1e-17)).toBe(0);
  });

  it('mix est exact aux bornes', () => {
    expect(mix(0.55, 1, 1)).toBe(1);
    expect(mix(0.55, 1, 0)).toBe(0.55);
  });
});

describe('horloge de journée', () => {
  it('par défaut : départ à midi, journée de 1 200 s (20 min, #75), en marche', () => {
    expect(DEFAULT_DAY_CLOCK).toEqual({ startHour: 12, dayLengthSeconds: 1200, frozen: false });
    expect(createDayClock()).toEqual(DEFAULT_DAY_CLOCK);
    expect(DEFAULT_DAY_LENGTH_SECONDS).toBe(1200);
  });

  it('une journée entière dure dayLengthSeconds : minuit à mi-journée, midi au bout', () => {
    const clock = createDayClock(12, 180);
    expect(hourAt(clock, 0)).toBe(12);
    expect(hourAt(clock, 45)).toBe(18);
    expect(hourAt(clock, 90)).toBe(0);
    expect(hourAt(clock, 135)).toBe(6);
    expect(hourAt(clock, 180)).toBe(12);
    expect(hourAt(createDayClock(0, 60), 30)).toBe(12);
  });

  it('figée : l’heure ne dépend plus du temps', () => {
    const clock = createDayClock(21.5, 180, true);
    for (const t of [0, 1, 90, 3600]) {
      expect(hourAt(clock, t)).toBe(21.5);
    }
  });

  it('figer puis reprendre : aucun saut, puis l’heure avance de nouveau', () => {
    const running = createDayClock(12, 180);
    const frozen = freezeClock(running, 30);
    expect(frozen.frozen).toBe(true);
    expect(hourAt(frozen, 30)).toBe(16);
    expect(hourAt(frozen, 100)).toBe(16);
    const resumed = resumeClock(frozen, 100);
    expect(resumed.frozen).toBe(false);
    expect(hourAt(resumed, 100)).toBeCloseTo(16, 12);
    expect(hourAt(resumed, 115)).toBeCloseTo(18, 12);
    // Idempotence.
    expect(freezeClock(frozen, 50)).toBe(frozen);
    expect(resumeClock(running, 50)).toBe(running);
    // Bascule.
    expect(toggleClock(running, 30)).toEqual(frozen);
    expect(toggleClock(frozen, 100)).toEqual(resumed);
  });

  it('reprise loin dans le temps : heure de départ ramenée dans [0, 24)', () => {
    const resumed = resumeClock(createDayClock(3, 180, true), 1000);
    expect(resumed.startHour).toBeGreaterThanOrEqual(0);
    expect(resumed.startHour).toBeLessThan(24);
    expect(hourAt(resumed, 1000)).toBeCloseTo(3, 9);
  });

  it('valeurs invalides : RangeError', () => {
    for (const len of [0, -1, Number.NaN, Infinity]) {
      expect(() => createDayClock(12, len)).toThrow(RangeError);
    }
    expect(() => createDayClock(Number.NaN)).toThrow(RangeError);
    for (const t of [-1, Number.NaN, Infinity]) {
      expect(() => hourAt(DEFAULT_DAY_CLOCK, t)).toThrow(RangeError);
      expect(() => resumeClock(createDayClock(1, 180, true), t)).toThrow(RangeError);
    }
    expect(createDayClock(25).startHour).toBe(1);
  });

  it('l’heure suit le pas fixe du monde (world.time), pas l’horloge murale', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1e9);
    const dateNow = vi.spyOn(Date, 'now').mockReturnValue(1e12);
    try {
      const world = createWorld(42);
      // Journée explicite de 180 s : 45 s simulées suffisent à couvrir 6 h (test rapide).
      const clock = createDayClock(12, 180);
      expect(hourAt(clock, world.time)).toBe(12);
      // 45 s simulées = 6 h, atteintes par pas fixes de SIM_DT.
      const later = advance(world, ticksFor(45));
      expect(later.time).toBeCloseTo(45, 9);
      expect(hourAt(clock, later.time)).toBeCloseTo(18, 9);
      // Un pas de plus avance l’heure de exactement 24 · SIM_DT / 180.
      const next = advance(later, 1);
      expect(hourAt(clock, next.time) - hourAt(clock, later.time)).toBeCloseTo(
        (24 * SIM_DT) / 180,
        12,
      );
      // L’horloge murale n’est jamais lue.
      expect(now).not.toHaveBeenCalled();
      expect(dateNow).not.toHaveBeenCalled();
      // Même monde, même heure (déterminisme), quel que soit le moment du calcul.
      expect(hourAt(clock, advance(createDefaultWorld(7), 120).time)).toBe(
        hourAt(clock, advance(createDefaultWorld(7), 120).time),
      );
    } finally {
      now.mockRestore();
      dateNow.mockRestore();
    }
  });
});

describe('journée de 20 min et heure figée à midi ou minuit (#75)', () => {
  it('par défaut, une journée dure 1 200 s : minuit à 600 s, midi au bout, périodique', () => {
    expect(DEFAULT_DAY_LENGTH_SECONDS).toBe(1200);
    const clock = DEFAULT_DAY_CLOCK;
    expect(hourAt(clock, 0)).toBe(12);
    expect(hourAt(clock, 300)).toBe(18);
    expect(hourAt(clock, 600)).toBe(0);
    expect(hourAt(clock, 900)).toBe(6);
    expect(hourAt(clock, 1200)).toBe(12);
    for (const t of [0, 1, 37.5, 599.9, 600, 1000]) {
      expect(hourAt(clock, t + 1200)).toBeCloseTo(hourAt(clock, t), 9);
      expect(hourAt(clock, t + 5 * 1200)).toBeCloseTo(hourAt(clock, t), 9);
    }
    // Un pas fixe avance l'heure de 24 · SIM_DT / 1200 = 1/3000 h.
    expect(hourAt(clock, SIM_DT) - hourAt(clock, 0)).toBeCloseTo(1 / 3000, 12);
  });

  it('plein jour et nuit : midi et minuit', () => {
    expect(NOON_HOUR).toBe(12);
    expect(MIDNIGHT_HOUR).toBe(0);
    expect(lightAt(NOON_HOUR).intensity).toBe(1);
    expect(lightAt(MIDNIGHT_HOUR).intensity).toBe(0);
  });

  it('freezeClockAt fige à l’heure demandée, que l’horloge tourne ou non', () => {
    const running = createDayClock(12, 1200);
    const day = freezeClockAt(running, NOON_HOUR);
    expect(day).toEqual({ startHour: 12, dayLengthSeconds: 1200, frozen: true });
    for (const t of [0, 1, 600, 1e6]) {
      expect(hourAt(day, t)).toBe(12);
    }
    const night = freezeClockAt(day, MIDNIGHT_HOUR);
    expect(night).toEqual({ startHour: 0, dayLengthSeconds: 1200, frozen: true });
    // Durée conservée, heure ramenée dans [0, 24), pas de −0.
    expect(freezeClockAt(createDayClock(3, 60), 36)).toEqual({
      startHour: 12,
      dayLengthSeconds: 60,
      frozen: true,
    });
    expect(Object.is(freezeClockAt(running, -0).startHour, 0)).toBe(true);
    expect(freezeClockAt(running, -1).startHour).toBe(23);
    // Pur : l'horloge d'origine n'est pas modifiée.
    expect(running).toEqual({ startHour: 12, dayLengthSeconds: 1200, frozen: false });
  });

  it('reprise depuis l’heure figée sans saut, à tout instant', () => {
    for (const [hour, t] of [
      [NOON_HOUR, 0],
      [NOON_HOUR, 437.25],
      [MIDNIGHT_HOUR, 1e5 + SIM_DT],
      [MIDNIGHT_HOUR, 1199.99],
    ]) {
      const frozen = freezeClockAt(DEFAULT_DAY_CLOCK, hour);
      const resumed = resumeClock(frozen, t);
      expect(resumed.frozen).toBe(false);
      expect(resumed.startHour).toBeGreaterThanOrEqual(0);
      expect(resumed.startHour).toBeLessThan(24);
      // Juste après la reprise : l'heure figée, à la précision du pas près.
      const delta = hourAt(resumed, t) - hour;
      expect(Math.abs(delta - 24 * Math.round(delta / 24))).toBeLessThan(1e-9);
      const afterStep = hourAt(resumed, t + SIM_DT) - hour;
      expect(afterStep - 24 * Math.round(afterStep / 24)).toBeCloseTo(1 / 3000, 9);
      // 300 s plus tard : 6 h plus tard.
      expect(hourAt(resumed, t + 300)).toBeCloseTo(normalizeHour(hour + 6), 6);
    }
  });

  it('freezeClockAt : heure non finie ⇒ RangeError', () => {
    for (const h of [Number.NaN, Infinity, -Infinity]) {
      expect(() => freezeClockAt(DEFAULT_DAY_CLOCK, h)).toThrow(RangeError);
    }
  });
});

describe('lightAtInto : variante sans allocation', () => {
  const HOURS = [
    0, 0.5, 4.99, 5.02, 6, 6.5, 7.3, 8, 12, 15.99, 18, 18.97, 19, 23.999, 24, -3, 37.5,
  ];

  it('identique à lightAt, composante par composante (égalité exacte)', () => {
    const out = createDayLight();
    for (const h of HOURS) {
      expect(lightAtInto(h, out)).toEqual(lightAt(h));
    }
  });

  it('renvoie et réutilise le même tampon (mêmes tableaux de teinte et de ciel)', () => {
    const out = createDayLight();
    const { tint, sky } = out;
    expect(lightAtInto(0, out)).toBe(out);
    expect(out.tint).toBe(tint);
    expect(out.sky).toBe(sky);
    expect(out).toEqual({ intensity: 0, tint: NIGHT_TINT, sky: NIGHT_SKY, moon: 1 });
    // Retour à midi après la nuit : aucune valeur résiduelle (lune comprise, #856).
    out.moon = 0.72;
    lightAtInto(12, out);
    expect(out).toEqual({ intensity: 1, tint: [1, 1, 1], sky: [1, 1, 1], moon: 1 });
    expect(out.tint).toBe(tint);
  });

  it('createDayLight : lumière de midi, tampons indépendants', () => {
    const a = createDayLight();
    const b = createDayLight();
    expect(a).toEqual(lightAt(12));
    lightAtInto(0, a);
    expect(b).toEqual(lightAt(12));
    expect(a.tint).not.toBe(b.tint);
  });

  it('heure invalide : RangeError, tampon inchangé', () => {
    const out = lightAtInto(18, createDayLight());
    const before = structuredClone(out);
    for (const h of [Number.NaN, Infinity, -Infinity]) {
      expect(() => lightAtInto(h, out)).toThrow(RangeError);
      expect(out).toEqual(before);
    }
  });
});

describe('dayPhaseAt : moment de la journée de l’indicateur (#73)', () => {
  it('jour à midi, nuit à minuit, aube le matin, crépuscule le soir', () => {
    expect(dayPhaseAt(12)).toBe('jour');
    expect(dayPhaseAt(0)).toBe('nuit');
    expect(dayPhaseAt(6)).toBe('aube');
    expect(dayPhaseAt(18)).toBe('crepuscule');
    expect(dayPhaseAt(19)).toBe('crepuscule');
    expect(dayPhaseAt(21)).toBe('nuit');
  });

  it('suit les seuils d’intensité, pour toute heure de la journée', () => {
    for (let h = 0; h < 24; h += 0.05) {
      const i = lightAt(h).intensity;
      const phase = dayPhaseAt(h);
      if (i >= DAY_PHASE_MIN_INTENSITY) {
        expect(phase).toBe('jour');
      } else if (i <= NIGHT_PHASE_MAX_INTENSITY) {
        expect(phase).toBe('nuit');
      } else {
        expect(phase).toBe(h < 12 ? 'aube' : 'crepuscule');
      }
    }
  });

  it('ramène l’heure modulo 24 et refuse une heure non finie', () => {
    expect(dayPhaseAt(24)).toBe('nuit');
    expect(dayPhaseAt(-6)).toBe('crepuscule');
    expect(dayPhaseAt(36)).toBe('jour');
    expect(() => dayPhaseAt(Number.NaN)).toThrow(RangeError);
    expect(() => dayPhaseAt(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('seuils cohérents : la nuit en dessous du jour', () => {
    expect(NIGHT_PHASE_MAX_INTENSITY).toBeLessThan(DAY_PHASE_MIN_INTENSITY);
    expect(NIGHT_PHASE_MAX_INTENSITY).toBeGreaterThan(0);
    expect(DAY_PHASE_MIN_INTENSITY).toBeLessThan(1);
  });
});

describe('curseur d’heure (#52)', () => {
  it('snapHour arrondit au quart d’heure, dans [0, 24)', () => {
    expect(HOUR_SLIDER_STEP).toBe(0.25);
    expect(snapHour(14.5)).toBe(14.5);
    expect(snapHour(14.12)).toBe(14);
    expect(snapHour(14.13)).toBe(14.25);
    expect(snapHour(0)).toBe(0);
    expect(snapHour(23.9)).toBe(0);
    expect(snapHour(23.8)).toBe(23.75);
    expect(snapHour(-0.5)).toBe(23.5);
    expect(snapHour(36.25)).toBe(12.25);
    expect(snapHour(7.4, 1)).toBe(7);
    expect(Object.is(snapHour(-0.01), 0)).toBe(true);
  });

  it('snapHour : heure ou pas invalides, RangeError', () => {
    expect(() => snapHour(Number.NaN)).toThrow(RangeError);
    expect(() => snapHour(12, 0)).toThrow(RangeError);
    expect(() => snapHour(12, -1)).toThrow(RangeError);
    expect(() => snapHour(12, Infinity)).toThrow(RangeError);
  });

  it('formatHour : « HH:MM » sur 24 h, à la minute près', () => {
    expect(formatHour(14.5)).toBe('14:30');
    expect(formatHour(9.25)).toBe('09:15');
    expect(formatHour(0)).toBe('00:00');
    expect(formatHour(12)).toBe('12:00');
    expect(formatHour(23.75)).toBe('23:45');
    expect(formatHour(23.999)).toBe('00:00');
    expect(formatHour(24)).toBe('00:00');
    expect(formatHour(-1)).toBe('23:00');
    expect(formatHour(6 + 59.6 / 60)).toBe('07:00');
    expect(() => formatHour(Infinity)).toThrow(RangeError);
  });

  it('formatHour : chaque cran du curseur a un libellé distinct', () => {
    const labels = new Set<string>();
    for (let h = 0; h < 24; h += HOUR_SLIDER_STEP) {
      labels.add(formatHour(h));
    }
    expect(labels.size).toBe(96);
  });
});

describe('dayIntensityAt, clampIntensity, twilightWeight (factorisation, #81)', () => {
  it('dayIntensityAt donne l’intensité de lightAt, au bit près, heure par heure', () => {
    for (let h = -24; h <= 48; h += 0.25) {
      expect(dayIntensityAt(h)).toBe(lightAt(h).intensity);
    }
    expect(dayIntensityAt(NOON_HOUR)).toBe(1);
    expect(dayIntensityAt(MIDNIGHT_HOUR)).toBe(0);
    expect(() => dayIntensityAt(Number.NaN)).toThrow(RangeError);
  });

  it('clampIntensity borne à [0, 1] ; une valeur non finie compte comme le plein jour', () => {
    expect(clampIntensity(0.3)).toBe(0.3);
    expect(clampIntensity(-2)).toBe(0);
    expect(clampIntensity(5)).toBe(1);
    expect(clampIntensity(Number.NaN)).toBe(1);
    expect(clampIntensity(Number.NEGATIVE_INFINITY)).toBe(1);
  });

  it('twilightWeight : nul en plein jour et en pleine nuit, 1 à mi-transition, symétrique', () => {
    expect(twilightWeight(0)).toBe(0);
    expect(twilightWeight(1)).toBe(0);
    expect(twilightWeight(0.5)).toBe(1);
    expect(twilightWeight(0.2)).toBeCloseTo(twilightWeight(0.8), 12);
    expect(twilightWeight(-1)).toBe(0);
    expect(twilightWeight(Number.NaN)).toBe(0);
  });
});

describe('carryClock : heure commune aux environnements (#277)', () => {
  it('l’heure au temps d’arrivée est celle du temps de départ', () => {
    const clock = createDayClock(7.5, 1200);
    for (const [from, to] of [
      [0, 0],
      [600, 0],
      [0, 600],
      [1234.5, 87.25],
      [86_400, 3],
    ]) {
      const carried = carryClock(clock, from, to);
      expect(hourAt(carried, to)).toBeCloseTo(hourAt(clock, from), 9);
      expect(carried.dayLengthSeconds).toBe(1200);
      expect(carried.frozen).toBe(false);
      // L'horloge reportée tourne ensuite au même rythme.
      expect(hourAt(carried, to + 300)).toBeCloseTo(hourAt(clock, from + 300), 9);
    }
  });

  it('horloge figée : renvoyée telle quelle', () => {
    const clock = createDayClock(18, 1200, true);
    expect(carryClock(clock, 500, 3)).toBe(clock);
  });

  it('heure dans [0, 24) même quand le temps d’arrivée dépasse une journée', () => {
    const carried = carryClock(createDayClock(23.9, 60), 0, 60 * 1000 + 1);
    expect(carried.startHour).toBeGreaterThanOrEqual(0);
    expect(carried.startHour).toBeLessThan(24);
  });

  it('refuse un temps négatif ou non fini', () => {
    const clock = createDayClock(12, 1200);
    expect(() => carryClock(clock, -1, 0)).toThrow(RangeError);
    expect(() => carryClock(clock, 0, -1)).toThrow(RangeError);
    expect(() => carryClock(clock, 0, Number.NaN)).toThrow(RangeError);
    expect(() => carryClock(clock, Number.POSITIVE_INFINITY, 0)).toThrow(RangeError);
    // Figée : les temps sont tout de même vérifiés.
    expect(() => carryClock(createDayClock(12, 1200, true), 0, -1)).toThrow(RangeError);
  });
});
