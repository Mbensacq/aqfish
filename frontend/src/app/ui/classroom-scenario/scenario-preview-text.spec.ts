import { catalogIssues, formatMessage, type Locale } from '../../core/i18n/i18n';
import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { NITROGEN_CYCLE_SCENARIO } from '../../sim/classroom-scenario';
import { WINTER_SCENARIO } from '../../sim/classroom-scenario-winter';
import { CLASSROOM_SCENARIOS } from '../../sim/classroom-scenarios';
import { DAYS_PER_YEAR } from '../../sim/pond-season';
import { exportScenario, parseScenario } from '../../sim/scenario-import';
import { scenarioPreview } from '../../sim/scenario-preview';
import { CLASSROOM_EN } from '../i18n/catalog-classroom-en';
import { CLASSROOM_FR } from '../i18n/catalog-classroom-fr';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { localizedScenario } from './scenario-export';
import { dayOfYearDate, scenarioPreviewText } from './scenario-preview-text';

const fr: Translate = (key, params) => formatMessage(FR[key], params);
const en: Translate = (key: MessageKey, params) => formatMessage(EN[key] ?? FR[key], params);
const LANGUAGES: readonly (readonly [Locale, Translate])[] = [
  ['fr', fr],
  ['en', en],
];

/** Lignes de l'aperçu de `scenario` : « libellé valeur » par identifiant. */
function linesOf(scenario: ClassroomScenario, locale: Locale, imported = false) {
  const t = locale === 'fr' ? fr : en;
  const text = scenarioPreviewText(scenario, { imported, t, locale });
  return Object.fromEntries(text.lines.map((line) => [line.id, `${line.label} ${line.value}`]));
}

describe('Textes de l’aperçu d’un scénario (#1213)', () => {
  it('français et anglais : mêmes clés, mêmes valeurs à insérer', () => {
    const pick = (catalog: Readonly<Record<string, string>>) =>
      Object.fromEntries(
        Object.entries(catalog).filter(([key]) => key.startsWith('scenario.preview.')),
      );
    const frKeys = pick(CLASSROOM_FR);
    expect(Object.keys(frKeys).length).toBeGreaterThanOrEqual(8);
    expect(catalogIssues(frKeys, pick(CLASSROOM_EN))).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it.each(LANGUAGES)('en %s : chaque scénario proposé a un aperçu complet', (locale, t) => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      const text = scenarioPreviewText(scenario, { imported: false, t, locale });
      const preview = scenarioPreview(scenario);
      const ids = text.lines.map((line) => line.id);
      expect(ids, scenario.id).toEqual(
        preview.startDay
          ? ['environment', 'animals', 'steps', 'start-day']
          : ['environment', 'animals', 'steps'],
      );
      for (const line of text.lines) {
        expect(line.label, `${scenario.id} ${line.id}`).not.toBe('');
        expect(line.value, `${scenario.id} ${line.id}`).not.toBe('');
        expect(line.value, `${scenario.id} ${line.id}`).not.toMatch(/[{}]|undefined|NaN/);
      }
      const steps = text.lines.find((line) => line.id === 'steps');
      expect(steps?.value).toBe(String(scenario.steps.length));
    }
  });

  it('« Le cycle de l’azote » : bac tropical vide, nombre de consignes', () => {
    const count = NITROGEN_CYCLE_SCENARIO.steps.length;
    expect(linesOf(NITROGEN_CYCLE_SCENARIO, 'fr')).toEqual({
      environment: 'Milieu : Bac tropical',
      animals: 'Animaux : aucun',
      steps: `Consignes : ${count}`,
    });
    expect(linesOf(NITROGEN_CYCLE_SCENARIO, 'en')).toEqual({
      environment: 'Setting: Tropical tank',
      animals: 'Animals: none',
      steps: `Steps: ${count}`,
    });
  });

  it('« L’hiver au bassin » : koïs de départ et jour fixé avec sa saison', () => {
    expect(linesOf(WINTER_SCENARIO, 'fr')).toMatchObject({
      environment: 'Milieu : Bassin',
      animals: 'Animaux : Koï (3)',
      'start-day': 'Départ : le 27 novembre (automne)',
    });
    expect(linesOf(WINTER_SCENARIO, 'en')).toMatchObject({
      environment: 'Setting: Garden pond',
      animals: 'Animals: Koi (3)',
      'start-day': 'Start: November 27 (autumn)',
    });
  });

  it('nom de l’aperçu : titre du catalogue dans la langue choisie', () => {
    expect(
      scenarioPreviewText(NITROGEN_CYCLE_SCENARIO, { imported: false, t: fr, locale: 'fr' }).label,
    ).toBe('Aperçu de « Le cycle de l’azote »');
    expect(
      scenarioPreviewText(NITROGEN_CYCLE_SCENARIO, { imported: false, t: en, locale: 'en' }).label,
    ).toBe('Preview of “The nitrogen cycle”');
  });

  it.each(LANGUAGES)(
    'en %s : scénario importé, même aperçu que le proposé exporté dans cette langue',
    (locale, t) => {
      for (const scenario of CLASSROOM_SCENARIOS) {
        const parsed = parseScenario(exportScenario(localizedScenario(scenario, t)));
        expect(parsed.ok, scenario.id).toBe(true);
        if (parsed.ok) {
          expect(scenarioPreviewText(parsed.scenario, { imported: true, t, locale })).toEqual(
            scenarioPreviewText(scenario, { imported: false, t, locale }),
          );
        }
      }
    },
  );

  it('scénario importé : titre non fiable repris tel quel, en texte brut', () => {
    const title = '<img src=x onerror="alert(1)"> {title}';
    const hostile: ClassroomScenario = { ...NITROGEN_CYCLE_SCENARIO, title };
    const text = scenarioPreviewText(hostile, { imported: true, t: fr, locale: 'fr' });
    expect(text.label).toBe(`Aperçu de « ${title} »`);
    expect(text.lines).toEqual(
      scenarioPreviewText(NITROGEN_CYCLE_SCENARIO, { imported: false, t: fr, locale: 'fr' }).lines,
    );
  });

  it('date du jour de l’année : bords de l’année, sans l’année ni décalage horaire', () => {
    expect(dayOfYearDate(0, 'fr')).toBe('1 janvier');
    expect(dayOfYearDate(0, 'en')).toBe('January 1');
    expect(dayOfYearDate(DAYS_PER_YEAR - 1, 'fr')).toBe('31 décembre');
    expect(dayOfYearDate(58, 'en')).toBe('February 28');
    expect(dayOfYearDate(59, 'en')).toBe('March 1');
    expect(dayOfYearDate(330.7, 'fr')).toBe('27 novembre');
  });
});
