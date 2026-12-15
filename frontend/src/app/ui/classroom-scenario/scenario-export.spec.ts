import { formatMessage } from '../../core/i18n/i18n';
import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { CLASSROOM_SCENARIOS } from '../../sim/classroom-scenarios';
import { exportScenario, parseScenario, scenarioFileName } from '../../sim/scenario-import';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { downloadScenario, localizedScenario } from './scenario-export';
import { SCENARIO_KEYS } from './scenario-texts';

const fr: Translate = (key, params) => formatMessage(FR[key], params);
const en: Translate = (key: MessageKey, params) => formatMessage(EN[key] ?? FR[key], params);

/** Champs d'un scénario, et rien d'autre. */
const SCENARIO_FIELDS = [
  'id',
  'title',
  'level',
  'durationMinutes',
  'goal',
  'start',
  'steps',
  'conclusion',
];

/** Document jsdom dont la fenêtre crée de faux liens de fichier et note les clics. */
function fakeDocument() {
  const blobs: Blob[] = [];
  const clicked: { href: string; download: string }[] = [];
  const revoked: string[] = [];
  const doc = document.implementation.createHTMLDocument('export');
  const win = {
    URL: {
      createObjectURL: (blob: Blob) => {
        blobs.push(blob);
        return `blob:scenario-${blobs.length}`;
      },
      revokeObjectURL: (url: string) => revoked.push(url),
    },
    setTimeout: (run: () => void) => run(),
  };
  Object.defineProperty(doc, 'defaultView', { value: win });
  const createElement = doc.createElement.bind(doc);
  doc.createElement = ((tag: string) => {
    const element = createElement(tag);
    if (element instanceof HTMLAnchorElement) {
      element.click = () => clicked.push({ href: element.href, download: element.download });
    }
    return element;
  }) as typeof doc.createElement;
  return { doc, blobs, clicked, revoked };
}

const CASES = CLASSROOM_SCENARIOS.map((scenario) => [scenario.id, scenario] as const);

describe('exporter un scénario proposé (#1209) : aller-retour', () => {
  it.each(CASES)('« %s » en français : relu identique', (_id, scenario) => {
    const localized = localizedScenario(scenario, fr);
    expect(parseScenario(exportScenario(localized))).toEqual({ ok: true, scenario: localized });
  });

  it.each(CASES)('« %s » en anglais : relu identique', (_id, scenario) => {
    const localized = localizedScenario(scenario, en);
    expect(parseScenario(exportScenario(localized))).toEqual({ ok: true, scenario: localized });
  });
});

describe('exporter un scénario proposé (#1209) : textes', () => {
  it('en français, les textes sont ceux de la simulation', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(localizedScenario(scenario, fr)).toEqual(scenario);
    }
  });

  it('en anglais, les textes viennent du catalogue, en texte brut, le reste est inchangé', () => {
    const scenario = CLASSROOM_SCENARIOS[0]!;
    const keys = SCENARIO_KEYS[scenario.id]!;
    const localized = localizedScenario(scenario, en);
    expect(localized.title).toBe(EN[keys.title]);
    expect(localized.goal).toBe(EN[keys.goal]);
    expect(localized.conclusion).toBe(EN[keys.conclusion]);
    const step = scenario.steps[0]!;
    expect(localized.steps[0]).toEqual({
      ...step,
      title: EN[keys.steps[step.id]!.title],
      action: EN[keys.steps[step.id]!.action],
      why: EN[keys.steps[step.id]!.why],
      hint: EN[keys.steps[step.id]!.hint],
    });
    expect(localized.start).toBe(scenario.start);
    expect(localized.level).toBe(scenario.level);
    expect(localized.durationMinutes).toBe(scenario.durationMinutes);
    expect(localized.title).not.toBe(scenario.title);
  });
});

describe('exporter un scénario proposé (#1209) : fichier', () => {
  it('JSON indenté de deux espaces, terminé par un saut de ligne', () => {
    const text = exportScenario(CLASSROOM_SCENARIOS[0]!);
    expect(text.split('\n')[1]).toMatch(/^ {2}"id": /);
    expect(text.endsWith('}\n')).toBe(true);
  });

  it('nommé scenario-<id>.json', () => {
    expect(scenarioFileName('cycle-azote')).toBe('scenario-cycle-azote.json');
  });

  it('sans donnée du bac enregistré : seuls les champs du scénario', () => {
    const scenario = CLASSROOM_SCENARIOS[0]!;
    // Objet portant, en plus du scénario, un bac enregistré : rien n'en passe dans le fichier.
    const withTank = { ...scenario, save: { name: 'Bac du CM2', fish: 12 }, tankName: 'Bac' };
    const text = exportScenario(withTank as ClassroomScenario);
    expect(Object.keys(JSON.parse(text) as object)).toEqual(SCENARIO_FIELDS);
    expect(text).not.toContain('Bac du CM2');
    expect(text).toBe(exportScenario(scenario));
  });

  it('télécharge le JSON en UTF-8, dans la langue choisie, puis libère le lien', async () => {
    const { doc, blobs, clicked, revoked } = fakeDocument();
    const scenario = CLASSROOM_SCENARIOS[0]!;
    expect(downloadScenario(doc, scenario, en)).toBe(true);
    expect(clicked).toEqual([
      { href: 'blob:scenario-1', download: `scenario-${scenario.id}.json` },
    ]);
    expect(revoked).toEqual(['blob:scenario-1']);
    expect(blobs[0]!.type).toBe('application/json;charset=utf-8');
    const text = await blobs[0]!.text();
    expect(text).toBe(exportScenario(localizedScenario(scenario, en)));
    expect(parseScenario(text).ok).toBe(true);
  });

  it('sans fenêtre ou si la création échoue : `false`, rien de téléchargé', () => {
    const orphan = document.implementation.createHTMLDocument('sans fenêtre');
    Object.defineProperty(orphan, 'defaultView', { value: null });
    expect(downloadScenario(orphan, CLASSROOM_SCENARIOS[0]!, fr)).toBe(false);
    const { doc, clicked } = fakeDocument();
    (doc.defaultView as unknown as { URL: { createObjectURL: () => never } }).URL.createObjectURL =
      () => {
        throw new Error('refus');
      };
    expect(downloadScenario(doc, CLASSROOM_SCENARIOS[0]!, fr)).toBe(false);
    expect(clicked).toEqual([]);
  });
});
