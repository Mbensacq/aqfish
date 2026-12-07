import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { CAPACITY_TEXTS } from '../../sim/capacity-text';
import {
  CARE_SESSION_STEPS,
  CARE_SESSION_TEXT,
  describedGlassHint,
  describedPruneHint,
  glassStepHint,
  pruneStepHint,
} from '../../sim/care-session';
import { CARE_TEXTS } from '../../sim/care-session-text';
import { DISEASES } from '../../sim/diseases';
import {
  JOURNAL_ALERT_LABELS,
  JOURNAL_DISEASE_LABELS,
  JOURNAL_EMPTY_TEXT,
  JOURNAL_FILTER_LABELS,
  JOURNAL_FILTERS,
  JOURNAL_KINDS,
  journalText,
  type JournalEntry,
} from '../../sim/journal';
import {
  journalDayHeading,
  JOURNAL_VIEW_LABELS,
  JOURNAL_VIEWS,
  type JournalDay,
} from '../../sim/journal-days';
import { describedJournalEntry, JOURNAL_TEXTS } from '../../sim/journal-text';
import { SEASON_LABELS, type PondSeason } from '../../sim/pond-season';
import {
  describedFreshWaterHint,
  describedFreshWaterWarnings,
  describedSiphonHint,
  freshWaterStepHint,
  freshWaterWarnings,
  freshWaterWarningTexts,
  siphonStepHint,
} from '../../sim/siphon';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { canAdd, type CapacityTank } from '../../sim/tank-capacity';
import {
  capacityAlert,
  capacityLine,
  describedCapacityAlert,
  describedCapacityLine,
  type TankCapacityReadout,
} from '../../sim/tank-capacity-limits';
import { TREATMENT_KINDS, TREATMENTS } from '../../sim/treatment';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { TANK_EN } from '../i18n/catalog-tank-en';
import { TANK_FR } from '../i18n/catalog-tank-fr';
import {
  capacityTextIn,
  careStepTitle,
  careStepWhy,
  careTextIn,
  journalDayHeadingIn,
  journalEmptyText,
  journalFilterLabel,
  journalTextIn,
  journalViewLabel,
} from './tank-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/** Textes français du catalogue qui changent en anglais. */
const FRENCH = Object.entries(TANK_FR)
  .filter(([key, text]) => text !== TANK_EN[key as keyof typeof TANK_EN])
  .map(([, text]) => text);

/** Parties fixes (hors valeurs insérées) d'un texte français du catalogue présentes dans `text`. */
function frenchIn(text: string): string[] {
  return FRENCH.flatMap((french) => french.split(/\{\w+\}/))
    .map((part) => part.trim())
    .filter((part) => part.length > 4 && text.includes(part));
}

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[]; // clés de `SPECIES` = `SpeciesId`

/** Entrées du journal : chaque sorte, effectifs et précisions variés (inconnues comprises). */
const ENTRIES: readonly JournalEntry[] = JOURNAL_KINDS.flatMap((kind, k) =>
  [1, 3].flatMap((count) =>
    [
      SPECIES_IDS[k % SPECIES_IDS.length],
      DISEASES[k % DISEASES.length]!.field,
      TREATMENT_KINDS[k % TREATMENT_KINDS.length],
      Object.keys(JOURNAL_ALERT_LABELS)[k % 11],
      'inconnu',
    ].flatMap((detail) =>
      (['attention', 'critique'] as const).map((severity) => ({
        time: k * 100,
        kind,
        detail,
        count,
        years: count,
        severity,
      })),
    ),
  ),
);

/** Bacs variés : chaque espèce dans des bacs vides ou peuplés, de 0 à 400 L, soins ou décor. */
const VERDICTS = SPECIES_IDS.flatMap((species, i) =>
  [0, 12, 60, 400].flatMap((liters) =>
    (['soins', 'decor'] as const).map((mode) => {
      const tank: CapacityTank = {
        liters,
        milieuLiters: liters * 1.5,
        mode,
        population: [{ species: SPECIES_IDS[(i * 5) % SPECIES_IDS.length]!, count: i % 40 }],
      };
      return canAdd(tank, species);
    }),
  ),
);

/** Relevés de capacité : décor, eau seule, milieu seul, les deux, trop plein, sans eau. */
const READOUTS: readonly TankCapacityReadout[] = [false, true].flatMap((decor) =>
  [
    [40, 0, 0.5],
    [0, 37.8, 0.36],
    [179.3, 37.8, 0.63],
    [300.25, 12, 1.4],
    [12, 0, Infinity],
  ].map(([needLiters, milieuNeedLiters, occupation]) => ({
    grossLiters: 288,
    liters: 283.84,
    decor,
    status: {
      needLiters: needLiters!,
      milieuNeedLiters: milieuNeedLiters!,
      occupation: occupation!,
      over: occupation! > 1,
    },
  })),
);

const SEASONS = Object.keys(SEASON_LABELS) as PondSeason[]; // clés de `SEASON_LABELS`

describe('séance, journal et capacité traduits (#1054)', () => {
  it('le français du catalogue est mot pour mot celui de sim/, sans clé de trop', () => {
    const expected = {
      ...Object.fromEntries(Object.entries(CARE_TEXTS).map(([k, v]) => [`careText.${k}`, v])),
      ...Object.fromEntries(Object.entries(JOURNAL_TEXTS).map(([k, v]) => [`journalText.${k}`, v])),
      ...Object.fromEntries(
        Object.entries(CAPACITY_TEXTS).map(([k, v]) => [`capacityText.${k}`, v]),
      ),
    };
    expect(TANK_FR).toEqual(expected);
  });

  it('les libellés de sim/ viennent de ses recueils', () => {
    for (const step of CARE_SESSION_STEPS) {
      expect(careStepTitle(fr, step)).toBe(CARE_SESSION_TEXT[step].title);
      expect(careStepWhy(fr, step)).toBe(CARE_SESSION_TEXT[step].why);
    }
    for (const filter of JOURNAL_FILTERS) {
      expect(journalFilterLabel(fr, filter)).toBe(JOURNAL_FILTER_LABELS[filter]);
    }
    for (const view of JOURNAL_VIEWS) {
      expect(journalViewLabel(fr, view)).toBe(JOURNAL_VIEW_LABELS[view]);
    }
    expect(journalEmptyText(fr)).toBe(JOURNAL_EMPTY_TEXT);
    for (const season of SEASONS) {
      expect(JOURNAL_TEXTS[`season.${season}`]).toBe(SEASON_LABELS[season]);
    }
    for (const kind of TREATMENT_KINDS) {
      expect(JOURNAL_TEXTS[`treatment.${kind}`]).toBe(TREATMENTS[kind].label);
    }
    for (const disease of DISEASES) {
      expect(JOURNAL_TEXTS[`disease.${disease.field}`]).toBe(JOURNAL_DISEASE_LABELS[disease.field]);
    }
  });

  it('mêmes clés en anglais : catalogIssues vide', () => {
    expect(catalogIssues(TANK_FR, TANK_EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
  });

  it('séance : consignes composées en français mot pour mot', () => {
    for (const remaining of [0, 1, 2, 7, Number.NaN]) {
      expect(careTextIn(fr, describedGlassHint(remaining))).toBe(glassStepHint(remaining));
    }
    for (const [cuts, cuttable] of [
      [0, true],
      [0, false],
      [1, true],
      [4, false],
    ] as const) {
      expect(careTextIn(fr, describedPruneHint(cuts, cuttable))).toBe(
        pruneStepHint(cuts, cuttable),
      );
    }
    for (const share of [0, 0.004, 0.3, 0.5, 0.62, 0.8]) {
      expect(careTextIn(fr, describedSiphonHint(share))).toBe(siphonStepHint(share));
      for (const poured of [0, share / 2, share]) {
        expect(careTextIn(fr, describedFreshWaterHint(poured, share))).toBe(
          freshWaterStepHint(poured, share),
        );
      }
    }
    for (const conditioner of [true, false]) {
      for (const bucket of [-6, -2.5, 0, 2.5, 6]) {
        const warnings = freshWaterWarnings(conditioner, bucket, 0);
        expect(describedFreshWaterWarnings(warnings).map((t) => careTextIn(fr, t))).toEqual(
          freshWaterWarningTexts(warnings),
        );
      }
    }
    expect(freshWaterWarningTexts(freshWaterWarnings(true, 6, 0))).toEqual([
      'Eau plus chaude que le bac de 6 °C : un choc pour les poissons.',
    ]);
  });

  it('journal : entrées et en-têtes composés en français mot pour mot', () => {
    expect(ENTRIES.length).toBeGreaterThan(200);
    for (const entry of ENTRIES) {
      expect(journalTextIn(fr, describedJournalEntry(entry))).toBe(journalText(entry));
    }
    for (const season of SEASONS) {
      for (const count of [1, 2, 9]) {
        const group: JournalDay = {
          day: 3,
          season,
          heading: journalDayHeading(3, season, count),
          lines: Array.from({ length: count }, () => ({
            kind: 'seance',
            group: 'entretien',
            day: 3,
            text: '',
            texts: describedJournalEntry({ time: 0, kind: 'seance' }),
          })),
        };
        expect(journalDayHeadingIn(fr, group)).toBe(group.heading);
      }
    }
  });

  it('capacité : raisons, lignes et alertes composées en français mot pour mot', () => {
    const limits = new Set(VERDICTS.map((verdict) => verdict.limit));
    expect([...limits].sort()).toEqual(['aucune', 'capacite', 'mode-decor', 'volume-minimal']);
    for (const verdict of VERDICTS) {
      expect(capacityTextIn(fr, verdict.texts)).toBe(verdict.reason);
    }
    for (const readout of READOUTS) {
      expect(capacityTextIn(fr, describedCapacityLine(readout))).toBe(capacityLine(readout));
      expect(capacityTextIn(fr, describedCapacityAlert(readout))).toBe(capacityAlert(readout));
    }
  });

  it('en anglais : aucune partie fixe d’un texte français du catalogue', () => {
    const shown = [
      ...CARE_SESSION_STEPS.flatMap((step) => [careStepTitle(en, step), careStepWhy(en, step)]),
      ...[0, 1, 5].map((n) => careTextIn(en, describedGlassHint(n))),
      ...[0, 1, 5].map((n) => careTextIn(en, describedPruneHint(n, n > 0))),
      careTextIn(en, describedPruneHint(0, false)),
      ...[0, 0.3, 0.6].map((share) => careTextIn(en, describedSiphonHint(share))),
      ...[
        [0, 0],
        [0.1, 0.3],
        [0.3, 0.3],
      ].map(([poured, siphoned]) => careTextIn(en, describedFreshWaterHint(poured!, siphoned!))),
      ...[-6, 6].flatMap((bucket) =>
        describedFreshWaterWarnings(freshWaterWarnings(false, bucket, 0)).map((t) =>
          careTextIn(en, t),
        ),
      ),
      ...JOURNAL_FILTERS.map((filter) => journalFilterLabel(en, filter)),
      ...JOURNAL_VIEWS.map((view) => journalViewLabel(en, view)),
      journalEmptyText(en),
      ...ENTRIES.map((entry) => journalTextIn(en, describedJournalEntry(entry))),
      ...VERDICTS.map((verdict) => capacityTextIn(en, verdict.texts)),
      ...READOUTS.flatMap((readout) => [
        capacityTextIn(en, describedCapacityLine(readout)),
        capacityTextIn(en, describedCapacityAlert(readout)) ?? '',
      ]),
    ];
    expect(shown.flatMap(frenchIn)).toEqual([]);
    expect(careTextIn(en, describedGlassHint(5))).toBe(
      'Run the scraper over the glass: 5 green patches.',
    );
    expect(journalTextIn(en, describedJournalEntry({ time: 0, kind: 'taille', count: 2 }))).toBe(
      'Plants pruned (2 cuts)',
    );
  });
});
