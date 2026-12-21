// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  NITROGEN_CYCLE_SCENARIO,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioStartTank,
} from './classroom-scenario';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { MAX_FOOD } from './food';
import { SLUDGE_START_DEPOSITS } from './classroom-scenario-sludge';
import { MAX_SCENARIO_DAYS } from './scenario-bounds';
import { MAX_EXUVIAE } from './shrimp-molt';
import { MAX_CATAPPA_LEAVES } from './catappa';
import { MAX_CONCENTRATIONS } from './water-units';
import { GROUP_SPECIES } from './scenario-school';
import { SPECIES_IDS } from './population';
import {
  CONDITION_KINDS,
  MAX_IMPORTED_STEPS,
  MAX_SCENARIO_FILE_CHARS,
  MAX_TEXT_LENGTHS,
  exportScenario,
  parseScenario,
  type ScenarioImportCode,
  type ScenarioImportDetail,
} from './scenario-import';

/** Copie modifiable du scénario de référence, en JSON brut. */
type Raw = Record<string, unknown> & {
  start: Record<string, unknown>;
  steps: (Record<string, unknown> & { condition: Record<string, unknown> })[];
};

function raw(scenario: ClassroomScenario = NITROGEN_CYCLE_SCENARIO): Raw {
  return JSON.parse(exportScenario(scenario)) as Raw;
}

/** Analyse le scénario de référence modifié par `patch`. */
function parsePatched(patch: (scenario: Raw) => void) {
  const scenario = raw();
  patch(scenario);
  return parseScenario(JSON.stringify(scenario));
}

function errorOf(result: ReturnType<typeof parseScenario>) {
  if (result.ok) {
    throw new Error('refus attendu');
  }
  return result.error;
}

function expectRefused(
  patch: (scenario: Raw) => void,
  code: ScenarioImportCode,
  path?: string,
): void {
  const error = errorOf(parsePatched(patch));
  expect(error.code).toBe(code);
  if (path !== undefined) {
    expect(error.path).toBe(path);
  }
  expect(DETAIL_KINDS[code]).toContain(error.detail.kind);
}

/** Précisions possibles de chaque code de refus (#1204). */
const DETAIL_KINDS: Readonly<Record<ScenarioImportCode, readonly ScenarioImportDetail['kind'][]>> =
  {
    'too-large': ['max-chars'],
    'invalid-json': ['none'],
    'wrong-type': ['expected', 'integer'],
    'missing-field': ['none'],
    'unknown-field': ['none'],
    'empty-text': ['none'],
    'text-too-long': ['max-chars'],
    'invalid-id': ['none'],
    'unknown-value': ['unknown', 'foreign-species'],
    'unknown-condition': ['unknown-condition'],
    'too-many-items': ['max-items'],
    'invalid-scenario': ['scenario'],
  };

describe('parseScenario (#1194)', () => {
  it('accepte le scénario de référence', () => {
    const result = parseScenario(exportScenario(NITROGEN_CYCLE_SCENARIO));
    expect(result.ok).toBe(true);
  });

  it.each(CLASSROOM_SCENARIOS.map((scenario) => [scenario.id, scenario] as const))(
    'aller-retour : « %s » exporté puis réimporté est identique',
    (_id, scenario) => {
      const result = parseScenario(exportScenario(scenario));
      expect(result).toEqual({ ok: true, scenario });
      expect(exportScenario(result.ok ? result.scenario : scenario)).toBe(exportScenario(scenario));
    },
  );

  it('refus : fichier trop grand, sans le lire', () => {
    const text = ' '.repeat(MAX_SCENARIO_FILE_CHARS + 1);
    expect(errorOf(parseScenario(text)).code).toBe('too-large');
  });

  it('refus : JSON illisible', () => {
    expect(errorOf(parseScenario('{"id": ')).code).toBe('invalid-json');
    expect(errorOf(parseScenario('')).code).toBe('invalid-json');
  });

  it('refus : le fichier n’est pas un objet', () => {
    for (const text of ['[]', 'null', '"scénario"', '42']) {
      expect(errorOf(parseScenario(text))).toMatchObject({ code: 'wrong-type', path: '' });
    }
  });

  it('refus : champ de type faux', () => {
    expectRefused((s) => (s['title'] = 3), 'wrong-type', 'title');
    expectRefused((s) => (s['durationMinutes'] = '20'), 'wrong-type', 'durationMinutes');
    expectRefused((s) => (s.start['newFilter'] = 'oui'), 'wrong-type', 'start.newFilter');
    expectRefused((s) => (s.start['heater'] = Number.NaN), 'wrong-type', 'start.heater');
    expectRefused((s) => Object.assign(s, { steps: {} }), 'wrong-type', 'steps');
    expectRefused(
      (s) => Object.assign(s.steps[0], { condition: 'fed' }),
      'wrong-type',
      'steps[0].condition',
    );
    expectRefused(
      (s) => (s.start['population'] = [{ species: 'neon', count: 2.5 }]),
      'wrong-type',
      'start.population[0].count',
    );
  });

  it('refus : champ obligatoire manquant', () => {
    expectRefused((s) => delete s['goal'], 'missing-field', 'goal');
    expectRefused((s) => delete s.start['environment'], 'missing-field', 'start.environment');
    expectRefused((s) => delete s.steps[1]['hint'], 'missing-field', 'steps[1].hint');
    expectRefused(
      (s) => delete s.steps[2].condition['mgPerLiter'],
      'missing-field',
      'steps[2].condition.mgPerLiter',
    );
  });

  it('refus : champ inconnu, à chaque niveau', () => {
    expectRefused((s) => (s['script'] = 'alert(1)'), 'unknown-field', 'script');
    expectRefused((s) => (s.start['seed'] = 3), 'unknown-field', 'start.seed');
    expectRefused((s) => (s.steps[0]['html'] = '<b>'), 'unknown-field', 'steps[0].html');
    expectRefused((s) => (s.steps[1].condition['count'] = 1), 'unknown-field');
  });

  it('refus : clé « __proto__ » traitée comme un champ inconnu', () => {
    const text = exportScenario(NITROGEN_CYCLE_SCENARIO).replace(
      '"id":',
      '"__proto__": {"ok": true}, "id":',
    );
    expect(errorOf(parseScenario(text))).toMatchObject({
      code: 'unknown-field',
      path: '__proto__',
    });
  });

  it('refus : texte vide ou fait d’espaces', () => {
    expectRefused((s) => (s['conclusion'] = '   '), 'empty-text', 'conclusion');
    expectRefused((s) => (s.steps[3]['why'] = ''), 'empty-text', 'steps[3].why');
  });

  it('refus : texte trop long, à chaque texte', () => {
    expectRefused(
      (s) => (s['title'] = 'a'.repeat(MAX_TEXT_LENGTHS.title + 1)),
      'text-too-long',
      'title',
    );
    expectRefused(
      (s) => (s['goal'] = 'a'.repeat(MAX_TEXT_LENGTHS.goal + 1)),
      'text-too-long',
      'goal',
    );
    expectRefused(
      (s) => (s.steps[0]['action'] = 'a'.repeat(MAX_TEXT_LENGTHS.action + 1)),
      'text-too-long',
      'steps[0].action',
    );
    expectRefused(
      (s) => (s.steps[0]['hint'] = 'a'.repeat(MAX_TEXT_LENGTHS.hint + 1)),
      'text-too-long',
      'steps[0].hint',
    );
  });

  it('textes à la longueur maximale acceptés', () => {
    const result = parsePatched((s) => (s['title'] = 'a'.repeat(MAX_TEXT_LENGTHS.title)));
    expect(result.ok).toBe(true);
  });

  it('refus : identifiant mal formé', () => {
    expectRefused((s) => (s['id'] = 'Mon Scénario'), 'invalid-id', 'id');
    expectRefused((s) => (s.steps[0]['id'] = 'a--b'), 'invalid-id', 'steps[0].id');
    expectRefused((s) => (s['id'] = 'a'.repeat(MAX_TEXT_LENGTHS.id + 1)), 'text-too-long', 'id');
  });

  it('refus : valeur hors des listes connues', () => {
    expectRefused((s) => (s['level'] = 'expert'), 'unknown-value', 'level');
    expectRefused((s) => (s.start['environment'] = 'lune'), 'unknown-value', 'start.environment');
    expectRefused(
      (s) => (s.start['population'] = [{ species: 'requin', count: 1 }]),
      'unknown-value',
      'start.population[0].species',
    );
    expectRefused(
      (s) => (s.steps[4].condition['task'] = 'repeindre'),
      'unknown-value',
      'steps[4].condition.task',
    );
    expectRefused(
      (s) => (s.steps[2].condition['compound'] = 'oxygen'),
      'unknown-value',
      'steps[2].condition.compound',
    );
    expectRefused(
      (s) => (s.steps[0]['condition'] = { kind: 'current-at-least', level: 'tempête' }),
      'unknown-value',
      'steps[0].condition.level',
    );
  });

  it('refus : espèce qui ne vit pas dans l’environnement du bac', () => {
    expectRefused(
      (s) => (s.start['population'] = [{ species: 'koi', count: 1 }]),
      'unknown-value',
      'start.population[0].species',
    );
  });

  it('refus : condition inconnue', () => {
    expectRefused(
      (s) => (s.steps[0]['condition'] = { kind: 'oxygen-at-least', mg: 6 }),
      'unknown-condition',
      'steps[0].condition.kind',
    );
    expectRefused(
      (s) => (s.steps[0]['condition'] = { count: 3 }),
      'unknown-condition',
      'steps[0].condition.kind',
    );
  });

  it('refus : trop de consignes', () => {
    expectRefused(
      (s) => {
        s.steps = Array.from({ length: MAX_IMPORTED_STEPS + 1 }, (_, i) => ({
          ...s.steps[0],
          id: `etape-${i}`,
        }));
      },
      'too-many-items',
      'steps',
    );
  });

  it('refus : condition jamais atteignable (validateScenario)', () => {
    const error = errorOf(
      parsePatched((s) => (s.steps[0]['condition'] = { kind: 'animals-at-least', count: 9999 })),
    );
    expect(error).toEqual({
      code: 'invalid-scenario',
      path: '',
      detail: {
        kind: 'scenario',
        problem: { kind: 'unreachable', step: 'add-fish', condition: 'animals-at-least' },
      },
    });
  });

  it('détails structurés, sans texte (#1204)', () => {
    expect(errorOf(parseScenario('x'.repeat(MAX_SCENARIO_FILE_CHARS + 1))).detail).toEqual({
      kind: 'max-chars',
      max: MAX_SCENARIO_FILE_CHARS,
      received: MAX_SCENARIO_FILE_CHARS + 1,
    });
    expect(errorOf(parsePatched((s) => (s['title'] = 3))).detail).toEqual({
      kind: 'expected',
      expected: 'text',
    });
    expect(errorOf(parsePatched((s) => (s['level'] = 'expert'))).detail).toEqual({
      kind: 'unknown',
      list: 'level',
      received: 'expert',
    });
    const kind = 'oxygen-at-least';
    expect(errorOf(parsePatched((s) => (s.steps[0].condition['kind'] = kind))).detail).toEqual({
      kind: 'unknown-condition',
      received: kind,
    });
    const duration = errorOf(parsePatched((s) => (s['durationMinutes'] = 500)));
    expect(duration.detail).toEqual({
      kind: 'scenario',
      problem: { kind: 'duration', min: 5, max: 60, received: 500 },
    });
    const empty = errorOf(parsePatched((s) => (s.steps = [])));
    expect(empty.detail).toEqual({ kind: 'scenario', problem: { kind: 'no-step' } });
  });

  it('refus : condition déjà vraie au départ, aucune consigne, identifiants en double', () => {
    expectRefused(
      (s) => (s.steps[0]['condition'] = { kind: 'animals-at-most', count: 10 }),
      'invalid-scenario',
    );
    expectRefused((s) => (s.steps = []), 'invalid-scenario');
    expectRefused((s) => (s.steps[1]['id'] = s.steps[0]['id']), 'invalid-scenario');
    expectRefused((s) => (s['durationMinutes'] = 600), 'invalid-scenario');
    expectRefused((s) => (s.start['ph'] = 14), 'invalid-scenario');
  });

  it('textes gardés tels quels : du HTML reste du texte, rien n’est décodé', () => {
    const title = '<img src=x onerror="alert(1)"> &amp; <script>';
    const result = parsePatched((s) => (s['title'] = title));
    expect(result.ok && result.scenario.title).toBe(title);
  });

  it('ne lève jamais, quelle que soit l’entrée', () => {
    const inputs = ['{', '{"steps": [null]}', '{"start": []}', 'true', '[[[]]]', '\u0000'];
    for (const text of inputs) {
      expect(() => parseScenario(text)).not.toThrow();
      expect(parseScenario(text).ok).toBe(false);
    }
  });
});

describe('parseScenario : chaque champ du type est accepté ou refusé explicitement (#1194)', () => {
  /** Une valeur pour chaque champ du bac de départ (`Required` : un champ oublié ne compile pas). */
  const FULL_START: Required<ScenarioStartTank> = {
    environment: 'tropical',
    newFilter: true,
    population: [{ species: 'neon', count: 2 }],
    heater: 25,
    temperature: 24,
    withoutPlants: true,
    fragilePlant: 'ludwigia',
    nitrate: 10,
    ammonia: 0,
    nitrite: 0,
    ph: 7,
    ichInfected: 0,
    finRotVisible: 1,
    velvetVisible: 1,
    fungusVisible: 1,
    lighting: 8,
    algae: 0.2,
    spongeDirt: 0.5,
    leftoverFood: 3,
    dayOfYear: 30,
    chlorine: 0.15,
    untreatedTap: true,
    dropsyVisible: 1,
    fry: 4,
    carbon: true,
    startHour: 17,
    gh: 18,
    kh: 10,
    herbivoreDeficiency: 0.6,
  };

  /** Une condition de chaque genre (`Record` : un genre oublié ne compile pas). */
  const ONE_OF_EACH: Readonly<Record<ScenarioCondition['kind'], ScenarioCondition>> = {
    'animals-at-least': { kind: 'animals-at-least', count: 5 },
    fed: { kind: 'fed' },
    'compound-at-least': { kind: 'compound-at-least', compound: 'nitrite', mgPerLiter: 0.5 },
    'maintenance-done': { kind: 'maintenance-done', task: 'waterTest' },
    'animals-at-most': { kind: 'animals-at-most', count: 0 },
    'temperature-at-most': { kind: 'temperature-at-most', celsius: 18 },
    'temperature-at-least': { kind: 'temperature-at-least', celsius: 28 },
    'heater-at-least': { kind: 'heater-at-least', celsius: 28 },
    'ich-visible-at-least': { kind: 'ich-visible-at-least', count: 1 },
    'plants-at-least': { kind: 'plants-at-least', count: 30 },
    'compound-at-most': { kind: 'compound-at-most', compound: 'nitrate', mgPerLiter: 1 },
    'ph-at-least': { kind: 'ph-at-least', ph: 8 },
    'ph-at-most': { kind: 'ph-at-most', ph: 6 },
    'kh-at-least': { kind: 'kh-at-least', kh: 15 },
    'ich-treatment-active': { kind: 'ich-treatment-active' },
    'ich-infected-at-most': { kind: 'ich-infected-at-most', count: 0 },
    'lighting-at-most': { kind: 'lighting-at-most', hours: 6 },
    'algae-visible-at-most': { kind: 'algae-visible-at-most', count: 0 },
    'algae-coverage-at-most': { kind: 'algae-coverage-at-most', coverage: 0.1 },
    'sponge-dirt-at-most': { kind: 'sponge-dirt-at-most', dirt: 0.1 },
    'filter-maturity-at-least': { kind: 'filter-maturity-at-least', maturity: 0.9 },
    'bacteria-starter-active': { kind: 'bacteria-starter-active' },
    'feeder-installed-and-filled': { kind: 'feeder-installed-and-filled' },
    'days-elapsed-at-least': { kind: 'days-elapsed-at-least', days: 2 },
    'eggs-at-least': { kind: 'eggs-at-least', count: 2 },
    'fin-rot-visible-at-most': { kind: 'fin-rot-visible-at-most', count: 0 },
    'velvet-visible-at-most': { kind: 'velvet-visible-at-most', count: 0 },
    'fungus-visible-at-most': { kind: 'fungus-visible-at-most', count: 0 },
    'exuviae-at-least': { kind: 'exuviae-at-least', count: 1 },
    'bubble-nest-at-least': { kind: 'bubble-nest-at-least', phase: 'acheve' },
    'chlorine-at-most': { kind: 'chlorine-at-most', mgPerLiter: 0 },
    'dropsy-visible-at-most': { kind: 'dropsy-visible-at-most', count: 0 },
    'fry-alive-at-least': { kind: 'fry-alive-at-least', count: 3 },
    'quarantine-days-at-least': { kind: 'quarantine-days-at-least', species: 'platy', days: 3 },
    'tannins-at-least': { kind: 'tannins-at-least', strength: 1.5 },
    'carbon-absent': { kind: 'carbon-absent' },
    'ph-regulator-doses-at-most': { kind: 'ph-regulator-doses-at-most', doses: 2 },
    'glass-tap-stress-at-most': { kind: 'glass-tap-stress-at-most', count: 3 },
    'shrimp-count-at-least': { kind: 'shrimp-count-at-least', count: 12 },
    'sludge-at-most': { kind: 'sludge-at-most', count: 3 },
    'scavengers-at-least': { kind: 'scavengers-at-least', count: 2 },
    'anemone-guests-at-least': { kind: 'anemone-guests-at-least', count: 2 },
    'night-rest-observed': { kind: 'night-rest-observed', rest: 1, health: 0.8 },
    'transfer-acclimated': {
      kind: 'transfer-acclimated',
      species: 'platy',
      temperature: 1,
      ph: 0.2,
    },
    'grazer-balance': { kind: 'grazer-balance', grazers: 1, coverage: 0.15, growth: 5 },
    'sponge-clean-bacteria-kept': { kind: 'sponge-clean-bacteria-kept', dirt: 0.1, maturity: 0.9 },
    'lighting-balance': { kind: 'lighting-balance', min: 8, max: 10, coverage: 0.15, growth: 5 },
    'feeder-rations-at-most': { kind: 'feeder-rations-at-most', rations: 2, stock: 6 },
    'hardness-compatible-species': { kind: 'hardness-compatible-species', count: 3 },
    'nitrate-algae-at-most': { kind: 'nitrate-algae-at-most', nitrate: 20, coverage: 0.2 },
    'school-complete': { kind: 'school-complete', count: 1 },
    'neighbours-compatible': { kind: 'neighbours-compatible', count: 3 },
    'deficiency-at-most': { kind: 'deficiency-at-most', deficiency: 0.3 },
    'capacity-respected-with-animals': {
      kind: 'capacity-respected-with-animals',
      species: 'rouge',
      count: 3,
    },
    'egg-hatched': { kind: 'egg-hatched' },
    'animal-in-quarantine': { kind: 'animal-in-quarantine', species: 'neon' },
    'quarantine-treatment-active': { kind: 'quarantine-treatment-active' },
    'leftover-food-at-most': { kind: 'leftover-food-at-most', count: 0 },
    'ration-at-most': { kind: 'ration-at-most', pellets: 3 },
    'ration-kept-days': { kind: 'ration-kept-days', pellets: 3, days: 2 },
    'current-at-least': { kind: 'current-at-least', level: 'fort' },
  };

  /** Codes qui disent que la forme est fausse (champ ou genre non prévu). */
  const SHAPE_CODES: readonly ScenarioImportCode[] = [
    'unknown-field',
    'missing-field',
    'unknown-condition',
    'wrong-type',
  ];

  it.each(Object.keys(FULL_START))('champ « start.%s » reconnu', (key) => {
    const result = parsePatched((s) => {
      s.start = { environment: 'tropical', newFilter: true };
      s.start[key] = FULL_START[key as keyof ScenarioStartTank];
    });
    // Reconnu : accepté, ou refusé sur sa valeur (bornes, saison au bassin), jamais sur sa forme.
    expect(result.ok || !SHAPE_CODES.includes(result.error.code)).toBe(true);
  });

  it('les genres de conditions du module couvrent exactement le type', () => {
    expect([...CONDITION_KINDS].sort()).toEqual(Object.keys(ONE_OF_EACH).sort());
  });

  it.each(Object.values(ONE_OF_EACH).map((condition) => [condition.kind, condition] as const))(
    'condition « %s » reconnue avec tous ses champs',
    (_kind, condition) => {
      const result = parsePatched((s) => (s.steps[0]['condition'] = { ...condition }));
      expect(result.ok || !SHAPE_CODES.includes(result.error.code)).toBe(true);
    },
  );

  it('chaque champ d’une consigne et du scénario est obligatoire', () => {
    const scenario = raw();
    for (const key of Object.keys(scenario)) {
      expectRefused((s) => delete s[key], 'missing-field', key);
    }
    for (const key of Object.keys(scenario.steps[0])) {
      expectRefused((s) => delete s.steps[0][key], 'missing-field', `steps[0].${key}`);
    }
  });
});

describe('parseScenario : nageoires effilochées (#1225)', () => {
  const finRot = classroomScenarioById('nageoires-effilochees') as ClassroomScenario;

  /** Analyse « La nageoire qui s'effiloche » modifiée par `patch` (trois malades au départ). */
  function parseFinRot(patch: (scenario: Raw) => void) {
    const scenario = raw(finRot);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne : `fin-rot-visible-at-most` avec `count`. */
  const at = (count: unknown) => (s: Raw) =>
    (s.steps[3]['condition'] = { kind: 'fin-rot-visible-at-most', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(finRot).toBeDefined();
    expect(parseScenario(exportScenario(finRot))).toEqual({ ok: true, scenario: finRot });
  });

  it('condition « fin-rot-visible-at-most » : acceptée dans ses bornes, refusée au-dehors', () => {
    expect(parseFinRot(at(0)).ok).toBe(true);
    expect(parseFinRot(at(2)).ok).toBe(true);
    // Trois malades au départ : « au plus 3 » serait déjà remplie.
    expect(errorOf(parseFinRot(at(3))).code).toBe('invalid-scenario');
    for (const count of [-1, 0.5, MAX_TOTAL_FISH]) {
      expect(errorOf(parseFinRot(at(count))).code, String(count)).toBe('invalid-scenario');
    }
    for (const count of ['0', null, true]) {
      const error = errorOf(parseFinRot(at(count)));
      expect(error.code, String(count)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.count');
    }
    const missing = errorOf(
      parseFinRot((s) => (s.steps[3]['condition'] = { kind: 'fin-rot-visible-at-most' })),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[3].condition.count']);
    const extra = errorOf(
      parseFinRot(
        (s) => (s.steps[3]['condition'] = { kind: 'fin-rot-visible-at-most', count: 0, x: 1 }),
      ),
    );
    expect([extra.code, extra.path]).toEqual(['unknown-field', 'steps[3].condition.x']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const condition = raw(finRot);
    at(MARK)(condition);
    const text = JSON.stringify(condition).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
    const start = raw(finRot);
    start.start['finRotVisible'] = MARK;
    const startText = JSON.stringify(start).replace(String(MARK), '-1e999');
    expect(errorOf(parseScenario(startText)).code).toBe('wrong-type');
  });

  it('champ « start.finRotVisible » : entier dans [0, MAX_TOTAL_FISH], sinon refusé', () => {
    const sick = (count: unknown) => (s: Raw) => (s.start['finRotVisible'] = count);
    expect(parsePatched(sick(0)).ok).toBe(true);
    expect(parsePatched(sick(3)).ok).toBe(true);
    expect(parsePatched(sick(MAX_TOTAL_FISH)).ok).toBe(true);
    for (const count of [-1, 2.5, MAX_TOTAL_FISH + 1]) {
      expectRefused(sick(count), 'invalid-scenario');
    }
    expectRefused(sick('3'), 'wrong-type', 'start.finRotVisible');
  });
});

describe('parseScenario : voile du velours (#1226)', () => {
  const velvet = classroomScenarioById('velours-dore') as ClassroomScenario;

  /** Analyse « Le velours n'est pas des points blancs » modifiée par `patch` (trois malades). */
  function parseVelvet(patch: (scenario: Raw) => void) {
    const scenario = raw(velvet);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Deuxième consigne : `velvet-visible-at-most` avec `count`. */
  const at = (count: unknown) => (s: Raw) =>
    (s.steps[1]['condition'] = { kind: 'velvet-visible-at-most', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(velvet).toBeDefined();
    expect(parseScenario(exportScenario(velvet))).toEqual({ ok: true, scenario: velvet });
  });

  it('condition « velvet-visible-at-most » : acceptée dans ses bornes, refusée au-dehors', () => {
    expect(parseVelvet(at(0)).ok).toBe(true);
    expect(parseVelvet(at(2)).ok).toBe(true);
    // Trois malades au départ : « au plus 3 » serait déjà remplie.
    expect(errorOf(parseVelvet(at(3))).code).toBe('invalid-scenario');
    for (const count of [-1, 0.5, MAX_TOTAL_FISH]) {
      expect(errorOf(parseVelvet(at(count))).code, String(count)).toBe('invalid-scenario');
    }
    for (const count of ['0', null, true]) {
      const error = errorOf(parseVelvet(at(count)));
      expect(error.code, String(count)).toBe('wrong-type');
      expect(error.path).toBe('steps[1].condition.count');
    }
    const missing = errorOf(
      parseVelvet((s) => (s.steps[1]['condition'] = { kind: 'velvet-visible-at-most' })),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[1].condition.count']);
    const extra = errorOf(
      parseVelvet(
        (s) => (s.steps[1]['condition'] = { kind: 'velvet-visible-at-most', count: 0, x: 1 }),
      ),
    );
    expect([extra.code, extra.path]).toEqual(['unknown-field', 'steps[1].condition.x']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const condition = raw(velvet);
    at(MARK)(condition);
    const text = JSON.stringify(condition).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
    const start = raw(velvet);
    start.start['velvetVisible'] = MARK;
    const startText = JSON.stringify(start).replace(String(MARK), '-1e999');
    expect(errorOf(parseScenario(startText)).code).toBe('wrong-type');
  });

  it('champ « start.velvetVisible » : entier dans [0, MAX_TOTAL_FISH], sinon refusé', () => {
    const sick = (count: unknown) => (s: Raw) => (s.start['velvetVisible'] = count);
    expect(parsePatched(sick(0)).ok).toBe(true);
    expect(parsePatched(sick(3)).ok).toBe(true);
    expect(parsePatched(sick(MAX_TOTAL_FISH)).ok).toBe(true);
    for (const count of [-1, 2.5, MAX_TOTAL_FISH + 1]) {
      expectRefused(sick(count), 'invalid-scenario');
    }
    expectRefused(sick('3'), 'wrong-type', 'start.velvetVisible');
  });
});

describe('parseScenario : coton des champignons (#1227)', () => {
  const fungus = classroomScenarioById('coton-blanc') as ClassroomScenario;

  /** Analyse « Le coton blanc » modifiée par `patch` (trois malades). */
  function parseFungus(patch: (scenario: Raw) => void) {
    const scenario = raw(fungus);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Quatrième consigne : `fungus-visible-at-most` avec `count`. */
  const at = (count: unknown) => (s: Raw) =>
    (s.steps[3]['condition'] = { kind: 'fungus-visible-at-most', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(fungus).toBeDefined();
    expect(parseScenario(exportScenario(fungus))).toEqual({ ok: true, scenario: fungus });
  });

  it('condition « fungus-visible-at-most » : acceptée dans ses bornes, refusée au-dehors', () => {
    expect(parseFungus(at(0)).ok).toBe(true);
    expect(parseFungus(at(2)).ok).toBe(true);
    // Trois malades au départ : « au plus 3 » serait déjà remplie.
    expect(errorOf(parseFungus(at(3))).code).toBe('invalid-scenario');
    for (const count of [-1, 0.5, MAX_TOTAL_FISH]) {
      expect(errorOf(parseFungus(at(count))).code, String(count)).toBe('invalid-scenario');
    }
    for (const count of ['0', null, true]) {
      const error = errorOf(parseFungus(at(count)));
      expect(error.code, String(count)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.count');
    }
    const missing = errorOf(
      parseFungus((s) => (s.steps[3]['condition'] = { kind: 'fungus-visible-at-most' })),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[3].condition.count']);
    const extra = errorOf(
      parseFungus(
        (s) => (s.steps[3]['condition'] = { kind: 'fungus-visible-at-most', count: 0, x: 1 }),
      ),
    );
    expect([extra.code, extra.path]).toEqual(['unknown-field', 'steps[3].condition.x']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const condition = raw(fungus);
    at(MARK)(condition);
    const text = JSON.stringify(condition).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
    const start = raw(fungus);
    start.start['fungusVisible'] = MARK;
    const startText = JSON.stringify(start).replace(String(MARK), '-1e999');
    expect(errorOf(parseScenario(startText)).code).toBe('wrong-type');
  });

  it('champ « start.fungusVisible » : entier dans [0, MAX_TOTAL_FISH], sinon refusé', () => {
    const sick = (count: unknown) => (s: Raw) => (s.start['fungusVisible'] = count);
    expect(parsePatched(sick(0)).ok).toBe(true);
    expect(parsePatched(sick(3)).ok).toBe(true);
    expect(parsePatched(sick(MAX_TOTAL_FISH)).ok).toBe(true);
    for (const count of [-1, 2.5, MAX_TOTAL_FISH + 1]) {
      expectRefused(sick(count), 'invalid-scenario');
    }
    expectRefused(sick('3'), 'wrong-type', 'start.fungusVisible');
  });
});

describe('parseScenario : exuvies des crevettes (#1228)', () => {
  const molt = classroomScenarioById('mue-des-crevettes') as ClassroomScenario;

  /** Analyse « La mue des crevettes » modifiée par `patch`. */
  function parseMolt(patch: (scenario: Raw) => void) {
    const scenario = raw(molt);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Troisième consigne : `exuviae-at-least` avec `count`. */
  const at = (count: unknown) => (s: Raw) =>
    (s.steps[2]['condition'] = { kind: 'exuviae-at-least', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(molt).toBeDefined();
    expect(parseScenario(exportScenario(molt))).toEqual({ ok: true, scenario: molt });
  });

  it('condition « exuviae-at-least » : acceptée dans ses bornes, refusée au-dehors', () => {
    expect(parseMolt(at(1)).ok).toBe(true);
    expect(parseMolt(at(MAX_EXUVIAE)).ok).toBe(true);
    // Aucune exuvie au départ : « au moins 0 » serait déjà remplie.
    for (const count of [0, -1, 2.5, MAX_EXUVIAE + 1]) {
      expect(errorOf(parseMolt(at(count))).code, String(count)).toBe('invalid-scenario');
    }
    for (const count of ['1', null, true]) {
      const error = errorOf(parseMolt(at(count)));
      expect(error.code, String(count)).toBe('wrong-type');
      expect(error.path).toBe('steps[2].condition.count');
    }
    const missing = errorOf(
      parseMolt((s) => (s.steps[2]['condition'] = { kind: 'exuviae-at-least' })),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[2].condition.count']);
    const extra = errorOf(
      parseMolt((s) => (s.steps[2]['condition'] = { kind: 'exuviae-at-least', count: 1, x: 1 })),
    );
    expect([extra.code, extra.path]).toEqual(['unknown-field', 'steps[2].condition.x']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(molt);
    at(MARK)(scenario);
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
    const negative = JSON.stringify(scenario).replace(String(MARK), '-1e999');
    expect(errorOf(parseScenario(negative)).code).toBe('wrong-type');
  });
});

describe('parseScenario : nid de bulles du gourami (#1229)', () => {
  const nest = classroomScenarioById('nid-de-bulles') as ClassroomScenario;

  /** Analyse « Le nid de bulles » modifiée par `patch`. */
  function parseNest(patch: (scenario: Raw) => void) {
    const scenario = raw(nest);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Quatrième consigne : `bubble-nest-at-least` avec `phase`. */
  const at = (phase: unknown) => (s: Raw) =>
    (s.steps[3]['condition'] = { kind: 'bubble-nest-at-least', phase });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(nest).toBeDefined();
    expect(parseScenario(exportScenario(nest))).toEqual({ ok: true, scenario: nest });
  });

  it('condition « bubble-nest-at-least » : états visés acceptés, autres refusés', () => {
    expect(parseNest(at('construction')).ok).toBe(true);
    expect(parseNest(at('acheve')).ok).toBe(true);
    for (const phase of ['abandonne', 'absent', 'achevé', '']) {
      const error = errorOf(parseNest(at(phase)));
      expect(error.code, phase).toBe('unknown-value');
      expect(error.path).toBe('steps[3].condition.phase');
      expect(error.detail).toEqual({ kind: 'unknown', list: 'nest-phase', received: phase });
    }
    for (const phase of [1, null, true, ['acheve']]) {
      const error = errorOf(parseNest(at(phase)));
      expect(error.code, String(phase)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.phase');
    }
    const missing = errorOf(
      parseNest((s) => (s.steps[3]['condition'] = { kind: 'bubble-nest-at-least' })),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[3].condition.phase']);
    const extra = errorOf(
      parseNest(
        (s) => (s.steps[3]['condition'] = { kind: 'bubble-nest-at-least', phase: 'acheve', x: 1 }),
      ),
    );
    expect([extra.code, extra.path]).toEqual(['unknown-field', 'steps[3].condition.x']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(nest);
    at(MARK)(scenario);
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : chlore de l’eau du robinet (#1242)', () => {
  const tap = classroomScenarioById('eau-du-robinet') as ClassroomScenario;

  /** Analyse « L'eau du robinet » modifiée par `patch`. */
  function parseTap(patch: (scenario: Raw) => void) {
    const scenario = raw(tap);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Deuxième consigne : `chlorine-at-most` avec `mgPerLiter`. */
  const atMost = (mgPerLiter: unknown) => (s: Raw) =>
    (s.steps[1]['condition'] = { kind: 'chlorine-at-most', mgPerLiter });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(tap).toBeDefined();
    expect(parseScenario(exportScenario(tap))).toEqual({ ok: true, scenario: tap });
  });

  it('condition « chlorine-at-most » : seuils sous le chlore de départ acceptés, autres refusés', () => {
    for (const value of [0, 0.019, 0.1]) {
      expect(parseTap(atMost(value)).ok, String(value)).toBe(true);
    }
    // 0,15 et 1,99 : déjà vraies sur le bac de départ (0,15 mg/L) ; 2 et plus : toujours vraies.
    for (const value of [-0.01, 0.15, 1.99, 2, 3]) {
      expect(parseTap(atMost(value)).ok, String(value)).toBe(false);
    }
    for (const value of ['0', null, true, [0]]) {
      const error = errorOf(parseTap(atMost(value)));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[1].condition.mgPerLiter');
    }
    const missing = errorOf(
      parseTap((s) => (s.steps[1]['condition'] = { kind: 'chlorine-at-most' })),
    );
    expect([missing.code, missing.path]).toEqual([
      'missing-field',
      'steps[1].condition.mgPerLiter',
    ]);
  });

  it('départ : chlore dans [0, 2] et eau non traitée booléenne, sinon refusés', () => {
    for (const chlorine of [0.05, 2]) {
      expect(parseTap((s) => (s.start['chlorine'] = chlorine)).ok, String(chlorine)).toBe(true);
    }
    for (const chlorine of [-1, 2.5]) {
      expect(parseTap((s) => (s.start['chlorine'] = chlorine)).ok, String(chlorine)).toBe(false);
    }
    expect(errorOf(parseTap((s) => (s.start['chlorine'] = '0.15'))).code).toBe('wrong-type');
    expect(parseTap((s) => (s.start['untreatedTap'] = false)).ok).toBe(true);
    const flag = errorOf(parseTap((s) => (s.start['untreatedTap'] = 'oui')));
    expect([flag.code, flag.path]).toEqual(['wrong-type', 'start.untreatedTap']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(tap);
    atMost(MARK)(scenario);
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : ventre gonflé de l’hydropisie (#1243)', () => {
  const dropsy = classroomScenarioById('hydropisie') as ClassroomScenario;

  /** Analyse « Le ventre gonflé » modifiée par `patch` (un malade au départ). */
  function parseDropsy(patch: (scenario: Raw) => void) {
    const scenario = raw(dropsy);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Quatrième consigne : `dropsy-visible-at-most` avec `count`. */
  const at = (count: unknown) => (s: Raw) =>
    (s.steps[3]['condition'] = { kind: 'dropsy-visible-at-most', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(dropsy).toBeDefined();
    expect(parseScenario(exportScenario(dropsy))).toEqual({ ok: true, scenario: dropsy });
  });

  it('condition « dropsy-visible-at-most » : acceptée dans ses bornes, refusée au-dehors', () => {
    expect(parseDropsy(at(0)).ok).toBe(true);
    // Un malade au départ : « au plus 1 » serait déjà remplie.
    expect(errorOf(parseDropsy(at(1))).code).toBe('invalid-scenario');
    for (const count of [-1, 0.5, MAX_TOTAL_FISH]) {
      expect(errorOf(parseDropsy(at(count))).code, String(count)).toBe('invalid-scenario');
    }
    for (const count of ['0', null, true, [0]]) {
      const error = errorOf(parseDropsy(at(count)));
      expect(error.code, JSON.stringify(count)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.count');
    }
    const missing = errorOf(
      parseDropsy((s) => (s.steps[3]['condition'] = { kind: 'dropsy-visible-at-most' })),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[3].condition.count']);
    const extra = errorOf(
      parseDropsy(
        (s) => (s.steps[3]['condition'] = { kind: 'dropsy-visible-at-most', count: 0, x: 1 }),
      ),
    );
    expect([extra.code, extra.path]).toEqual(['unknown-field', 'steps[3].condition.x']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const condition = raw(dropsy);
    at(MARK)(condition);
    const text = JSON.stringify(condition).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
    const start = raw(dropsy);
    start.start['dropsyVisible'] = MARK;
    const startText = JSON.stringify(start).replace(String(MARK), '-1e999');
    expect(errorOf(parseScenario(startText)).code).toBe('wrong-type');
  });

  it('champ « start.dropsyVisible » : entier dans [0, MAX_TOTAL_FISH], sinon refusé', () => {
    const sick = (count: unknown) => (s: Raw) => (s.start['dropsyVisible'] = count);
    expect(parsePatched(sick(0)).ok).toBe(true);
    expect(parsePatched(sick(1)).ok).toBe(true);
    expect(parsePatched(sick(MAX_TOTAL_FISH)).ok).toBe(true);
    for (const count of [-1, 2.5, MAX_TOTAL_FISH + 1]) {
      expectRefused(sick(count), 'invalid-scenario');
    }
    expectRefused(sick('1'), 'wrong-type', 'start.dropsyVisible');
  });
});

describe('parseScenario : alevins cachés (#1244)', () => {
  const fry = classroomScenarioById('alevins') as ClassroomScenario;

  /** Analyse « Les alevins cachés » modifiée par `patch`. */
  function parseFry(patch: (scenario: Raw) => void) {
    const scenario = raw(fry);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Quatrième consigne : `fry-alive-at-least` avec `count`. */
  const at = (count: unknown) => (s: Raw) =>
    (s.steps[3]['condition'] = { kind: 'fry-alive-at-least', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(fry).toBeDefined();
    expect(parseScenario(exportScenario(fry))).toEqual({ ok: true, scenario: fry });
  });

  it('condition « fry-alive-at-least » : acceptée dans ses bornes, refusée au-dehors', () => {
    for (const count of [1, 3, MAX_TOTAL_FISH]) {
      expect(parseFry(at(count)).ok, String(count)).toBe(true);
    }
    for (const count of [0, -1, 0.5, MAX_TOTAL_FISH + 1]) {
      expect(errorOf(parseFry(at(count))).code, String(count)).toBe('invalid-scenario');
    }
    for (const count of ['3', null, true, [3]]) {
      const error = errorOf(parseFry(at(count)));
      expect(error.code, JSON.stringify(count)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.count');
    }
    const missing = errorOf(
      parseFry((s) => (s.steps[3]['condition'] = { kind: 'fry-alive-at-least' })),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[3].condition.count']);
    const extra = errorOf(
      parseFry((s) => (s.steps[3]['condition'] = { kind: 'fry-alive-at-least', count: 3, x: 1 })),
    );
    expect([extra.code, extra.path]).toEqual(['unknown-field', 'steps[3].condition.x']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const condition = raw(fry);
    at(MARK)(condition);
    const text = JSON.stringify(condition).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
    const start = raw(fry);
    start.start['fry'] = MARK;
    const startText = JSON.stringify(start).replace(String(MARK), '-1e999');
    expect(errorOf(parseScenario(startText)).code).toBe('wrong-type');
  });

  it('champ « start.fry » : entier dans [0, MAX_TOTAL_FISH], sinon refusé', () => {
    const brood = (count: unknown) => (s: Raw) => (s.start['fry'] = count);
    expect(parsePatched(brood(0)).ok).toBe(true);
    expect(parsePatched(brood(1)).ok).toBe(true);
    expect(parsePatched(brood(MAX_TOTAL_FISH)).ok).toBe(true);
    for (const count of [-1, 2.5, MAX_TOTAL_FISH + 1]) {
      expectRefused(brood(count), 'invalid-scenario');
    }
    expectRefused(brood('1'), 'wrong-type', 'start.fry');
  });
});

describe('parseScenario : la quarantaine du nouveau (#1245)', () => {
  const quarantine = classroomScenarioById('quarantaine') as ClassroomScenario;

  /** Analyse « La quarantaine du nouveau » modifiée par `patch`. */
  function parseQuarantine(patch: (scenario: Raw) => void) {
    const scenario = raw(quarantine);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Troisième consigne : `quarantine-days-at-least` avec `species` et `days`. */
  const at =
    (days: unknown, species: unknown = 'platy') =>
    (s: Raw) =>
      (s.steps[2]['condition'] = { kind: 'quarantine-days-at-least', species, days });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(quarantine).toBeDefined();
    expect(parseScenario(exportScenario(quarantine))).toEqual({ ok: true, scenario: quarantine });
  });

  it('condition « quarantine-days-at-least » : acceptée dans ses bornes, refusée au-dehors', () => {
    for (const days of [1, 3, MAX_SCENARIO_DAYS]) {
      expect(parseQuarantine(at(days)).ok, String(days)).toBe(true);
    }
    for (const days of [0, -1, 1.5, MAX_SCENARIO_DAYS + 1]) {
      expect(errorOf(parseQuarantine(at(days))).code, String(days)).toBe('invalid-scenario');
    }
    for (const days of ['3', null, true, [3]]) {
      const error = errorOf(parseQuarantine(at(days)));
      expect(error.code, JSON.stringify(days)).toBe('wrong-type');
      expect(error.path).toBe('steps[2].condition.days');
    }
    const missing = errorOf(
      parseQuarantine(
        (s) => (s.steps[2]['condition'] = { kind: 'quarantine-days-at-least', species: 'platy' }),
      ),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[2].condition.days']);
  });

  it('espèce hors du catalogue ou mal typée refusée', () => {
    const unknown = errorOf(parseQuarantine(at(3, 'requin')));
    expect(unknown.path).toBe('steps[2].condition.species');
    const typed = errorOf(parseQuarantine(at(3, 4)));
    expect(typed.path).toBe('steps[2].condition.species');
    const missing = errorOf(
      parseQuarantine(
        (s) => (s.steps[2]['condition'] = { kind: 'quarantine-days-at-least', days: 3 }),
      ),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[2].condition.species']);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(quarantine);
    at(MARK)(scenario);
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : la feuille de catappa (#1246)', () => {
  const catappa = classroomScenarioById('catappa') as ClassroomScenario;

  /** Analyse « La feuille de catappa » modifiée par `patch`. */
  function parseCatappa(patch: (scenario: Raw) => void) {
    const scenario = raw(catappa);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Deuxième consigne : `tannins-at-least` avec `strength`. */
  const at = (strength: unknown) => (s: Raw) =>
    (s.steps[1]['condition'] = { kind: 'tannins-at-least', strength });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(catappa).toBeDefined();
    expect(parseScenario(exportScenario(catappa))).toEqual({ ok: true, scenario: catappa });
  });

  it('condition « tannins-at-least » : acceptée dans ]0, MAX_CATAPPA_LEAVES], refusée au-dehors', () => {
    for (const strength of [0.01, 1.5, MAX_CATAPPA_LEAVES]) {
      expect(parseCatappa(at(strength)).ok, String(strength)).toBe(true);
    }
    for (const strength of [0, -1, MAX_CATAPPA_LEAVES + 0.5]) {
      expect(errorOf(parseCatappa(at(strength))).code, String(strength)).toBe('invalid-scenario');
    }
    for (const strength of ['1.5', null, true, [1.5]]) {
      const error = errorOf(parseCatappa(at(strength)));
      expect(error.code, JSON.stringify(strength)).toBe('wrong-type');
      expect(error.path).toBe('steps[1].condition.strength');
    }
    const missing = errorOf(
      parseCatappa((s) => (s.steps[1]['condition'] = { kind: 'tannins-at-least' })),
    );
    expect([missing.code, missing.path]).toEqual(['missing-field', 'steps[1].condition.strength']);
  });

  it('champ en trop refusé', () => {
    const error = errorOf(
      parseCatappa(
        (s) => (s.steps[1]['condition'] = { kind: 'tannins-at-least', strength: 1.5, leaves: 2 }),
      ),
    );
    expect(error.path).toBe('steps[1].condition.leaves');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(catappa);
    at(MARK)(scenario);
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : le charbon qui avale le médicament (#1259)', () => {
  const carbon = classroomScenarioById('charbon-medicament') as ClassroomScenario;

  /** Analyse « Le charbon qui avale le médicament » modifiée par `patch`. */
  function parseCarbon(patch: (scenario: Raw) => void) {
    const scenario = raw(carbon);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Troisième consigne remplacée par `condition`. */
  const third = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[2]['condition'] = condition);

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(carbon).toBeDefined();
    expect(parseScenario(exportScenario(carbon))).toEqual({ ok: true, scenario: carbon });
  });

  it('condition « carbon-absent » : acceptée sans champ, refusée avec un champ en trop', () => {
    expect(parseCarbon(third({ kind: 'carbon-absent' })).ok).toBe(true);
    for (const extra of [{ present: false }, { count: 0 }, { carbon: null }]) {
      const error = errorOf(parseCarbon(third({ kind: 'carbon-absent', ...extra })));
      expect(error.path, JSON.stringify(extra)).toBe(`steps[2].condition.${Object.keys(extra)[0]}`);
    }
  });

  it('champ de départ `carbon` : booléen accepté, tout autre type refusé', () => {
    expect(parseCarbon((s) => (s.start['carbon'] = true)).ok).toBe(true);
    // Sans charbon au départ, « carbon-absent » serait déjà vraie : scénario refusé.
    for (const patch of [
      (s: Raw) => (s.start['carbon'] = false),
      (s: Raw) => delete s.start['carbon'],
    ]) {
      expect(errorOf(parseCarbon(patch)).code).toBe('invalid-scenario');
    }
    const withoutCarbonStep = parseCarbon((s) => {
      s.start['carbon'] = false;
      s.steps[2]['condition'] = { kind: 'fed' };
    });
    expect(withoutCarbonStep.ok && withoutCarbonStep.scenario.start.carbon).toBe(false);
    for (const value of ['true', 1, 0, null, [true], {}]) {
      const error = errorOf(parseCarbon((s) => (s.start['carbon'] = value)));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('start.carbon');
    }
  });

  it('valeur non finie (1e999 en JSON) pour le champ de départ refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(carbon);
    scenario.start['carbon'] = MARK;
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : le pH, une dose à la fois (#1260)', () => {
  const phDoses = classroomScenarioById('ph-une-dose') as ClassroomScenario;

  /** Analyse « Le pH, une dose à la fois » modifiée par `patch`. */
  function parsePhDoses(patch: (scenario: Raw) => void) {
    const scenario = raw(phDoses);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Deuxième consigne remplacée par `condition`. */
  const second = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[1]['condition'] = condition);

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(phDoses).toBeDefined();
    expect(parseScenario(exportScenario(phDoses))).toEqual({ ok: true, scenario: phDoses });
  });

  it('condition « ph-regulator-doses-at-most » : entier dans [1, 90] accepté', () => {
    for (const doses of [1, 2, 3, 90]) {
      const parsed = parsePhDoses(second({ kind: 'ph-regulator-doses-at-most', doses }));
      expect(parsed.ok, String(doses)).toBe(true);
    }
  });

  it('nombre de doses hors bornes ou non entier : scénario refusé', () => {
    for (const doses of [0, -1, 1.5, 91]) {
      const error = errorOf(parsePhDoses(second({ kind: 'ph-regulator-doses-at-most', doses })));
      expect(error.code, String(doses)).toBe('invalid-scenario');
    }
  });

  it('nombre de doses absent, d’un mauvais type ou champ en trop : refusé à son chemin', () => {
    const missing = errorOf(parsePhDoses(second({ kind: 'ph-regulator-doses-at-most' })));
    expect(missing.path).toBe('steps[1].condition.doses');
    for (const value of ['2', null, true, [2], {}]) {
      const error = errorOf(
        parsePhDoses(second({ kind: 'ph-regulator-doses-at-most', doses: value })),
      );
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[1].condition.doses');
    }
    const extra = errorOf(
      parsePhDoses(second({ kind: 'ph-regulator-doses-at-most', doses: 2, count: 1 })),
    );
    expect(extra.path).toBe('steps[1].condition.count');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(phDoses);
    scenario.steps[1]['condition'] = { kind: 'ph-regulator-doses-at-most', doses: MARK };
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : ne tapez pas sur la vitre (#1261)', () => {
  const glassTap = classroomScenarioById('vitre-tapotee') as ClassroomScenario;

  /** Analyse « Ne tapez pas sur la vitre » modifiée par `patch`. */
  function parseGlassTap(patch: (scenario: Raw) => void) {
    const scenario = raw(glassTap);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Deuxième consigne remplacée par `condition`. */
  const second = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[1]['condition'] = condition);

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(glassTap).toBeDefined();
    expect(parseScenario(exportScenario(glassTap))).toEqual({ ok: true, scenario: glassTap });
  });

  it('condition « glass-tap-stress-at-most » : entier dans [1, 5] accepté', () => {
    for (const count of [1, 2, 5]) {
      const parsed = parseGlassTap(second({ kind: 'glass-tap-stress-at-most', count }));
      expect(parsed.ok, String(count)).toBe(true);
    }
  });

  it('nombre de tapotements hors bornes ou non entier : scénario refusé', () => {
    for (const count of [0, -1, 1.5, 6]) {
      const error = errorOf(parseGlassTap(second({ kind: 'glass-tap-stress-at-most', count })));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('nombre absent, d’un mauvais type ou champ en trop : refusé à son chemin', () => {
    const missing = errorOf(parseGlassTap(second({ kind: 'glass-tap-stress-at-most' })));
    expect(missing.path).toBe('steps[1].condition.count');
    for (const value of ['2', null, true, [2], {}]) {
      const error = errorOf(
        parseGlassTap(second({ kind: 'glass-tap-stress-at-most', count: value })),
      );
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[1].condition.count');
    }
    const extra = errorOf(
      parseGlassTap(second({ kind: 'glass-tap-stress-at-most', count: 1, doses: 1 })),
    );
    expect(extra.path).toBe('steps[1].condition.doses');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(glassTap);
    scenario.steps[1]['condition'] = { kind: 'glass-tap-stress-at-most', count: MARK };
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : la colonie de crevettes cerises (#1262)', () => {
  const colony = classroomScenarioById('colonie-crevettes') as ClassroomScenario;

  /** Crevettes du bac de départ : un seuil plus bas serait vrai dès le départ (refusé). */
  const SHRIMP_START = 6;

  /** Analyse « La colonie de crevettes cerises » modifiée par `patch`. */
  function parseColony(patch: (scenario: Raw) => void) {
    const scenario = raw(colony);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Troisième consigne remplacée par `condition`. */
  const third = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[2]['condition'] = condition);

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(colony).toBeDefined();
    expect(parseScenario(exportScenario(colony))).toEqual({ ok: true, scenario: colony });
  });

  it('condition « shrimp-count-at-least » : entier au-dessus du départ, jusqu’à MAX_TOTAL_FISH, accepté', () => {
    for (const count of [SHRIMP_START + 1, 12, MAX_TOTAL_FISH]) {
      const parsed = parseColony(third({ kind: 'shrimp-count-at-least', count }));
      expect(parsed.ok, String(count)).toBe(true);
    }
  });

  it('effectif hors bornes ou non entier : scénario refusé', () => {
    for (const count of [0, -1, 2.5, MAX_TOTAL_FISH + 1]) {
      const error = errorOf(parseColony(third({ kind: 'shrimp-count-at-least', count })));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('effectif absent, d’un mauvais type ou champ en trop : refusé à son chemin', () => {
    const missing = errorOf(parseColony(third({ kind: 'shrimp-count-at-least' })));
    expect(missing.path).toBe('steps[2].condition.count');
    for (const value of ['7', null, true, [7], {}]) {
      const error = errorOf(parseColony(third({ kind: 'shrimp-count-at-least', count: value })));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[2].condition.count');
    }
    const extra = errorOf(
      parseColony(third({ kind: 'shrimp-count-at-least', count: 7, species: 'cerise' })),
    );
    expect(extra.path).toBe('steps[2].condition.species');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(colony);
    scenario.steps[2]['condition'] = { kind: 'shrimp-count-at-least', count: MARK };
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : le bac qui se bouche (#1263)', () => {
  const sludge = classroomScenarioById('bac-bouche') as ClassroomScenario;

  /** Analyse « Le bac qui se bouche, le siphon qui sauve » modifiée par `patch`. */
  function parseSludge(patch: (scenario: Raw) => void) {
    const scenario = raw(sludge);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Deuxième consigne (le siphon) remplacée par `condition`. */
  const second = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[1]['condition'] = condition);

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(sludge).toBeDefined();
    expect(parseScenario(exportScenario(sludge))).toEqual({ ok: true, scenario: sludge });
  });

  it('condition « sludge-at-most » : entier de 0 à sous les dépôts du départ, accepté', () => {
    for (const count of [0, 1, SLUDGE_START_DEPOSITS - 1]) {
      const parsed = parseSludge(second({ kind: 'sludge-at-most', count }));
      expect(parsed.ok, String(count)).toBe(true);
    }
  });

  it('seuil déjà atteint au départ, hors bornes ou non entier : scénario refusé', () => {
    for (const count of [SLUDGE_START_DEPOSITS, MAX_FOOD - 1, MAX_FOOD, -1, 2.5]) {
      const error = errorOf(parseSludge(second({ kind: 'sludge-at-most', count })));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('seuil absent, d’un mauvais type ou champ en trop : refusé à son chemin', () => {
    const missing = errorOf(parseSludge(second({ kind: 'sludge-at-most' })));
    expect(missing.path).toBe('steps[1].condition.count');
    for (const value of ['0', null, true, [0], {}]) {
      const error = errorOf(parseSludge(second({ kind: 'sludge-at-most', count: value })));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[1].condition.count');
    }
    const extra = errorOf(parseSludge(second({ kind: 'sludge-at-most', count: 0, pellets: 0 })));
    expect(extra.path).toBe('steps[1].condition.pellets');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(sludge);
    scenario.steps[1]['condition'] = { kind: 'sludge-at-most', count: MARK };
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : les nettoyeurs du fond (#1274)', () => {
  const scavengers = classroomScenarioById('nettoyeurs-fond') as ClassroomScenario;

  /** Analyse « Les nettoyeurs du fond » modifiée par `patch`. */
  function parseScavengers(patch: (scenario: Raw) => void) {
    const scenario = raw(scavengers);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Deuxième consigne (l'ajout d'un nettoyeur) remplacée par `condition`. */
  const second = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[1]['condition'] = condition);

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(scavengers).toBeDefined();
    expect(parseScenario(exportScenario(scavengers))).toEqual({ ok: true, scenario: scavengers });
  });

  it('condition « scavengers-at-least » : entier de 1 à MAX_TOTAL_FISH, accepté', () => {
    for (const count of [1, 2, MAX_TOTAL_FISH]) {
      const parsed = parseScavengers(second({ kind: 'scavengers-at-least', count }));
      expect(parsed.ok, String(count)).toBe(true);
    }
  });

  it('seuil nul, hors bornes ou non entier : scénario refusé', () => {
    for (const count of [0, -1, 1.5, MAX_TOTAL_FISH + 1]) {
      const error = errorOf(parseScavengers(second({ kind: 'scavengers-at-least', count })));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('seuil absent, d’un mauvais type ou champ en trop : refusé à son chemin', () => {
    const missing = errorOf(parseScavengers(second({ kind: 'scavengers-at-least' })));
    expect(missing.path).toBe('steps[1].condition.count');
    for (const value of ['1', null, true, [1], {}]) {
      const error = errorOf(parseScavengers(second({ kind: 'scavengers-at-least', count: value })));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[1].condition.count');
    }
    const extra = errorOf(
      parseScavengers(second({ kind: 'scavengers-at-least', count: 1, species: 'cerise' })),
    );
    expect(extra.path).toBe('steps[1].condition.species');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(scavengers);
    scenario.steps[1]['condition'] = { kind: 'scavengers-at-least', count: MARK };
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : le récif et ses anémones (#1275)', () => {
  const reef = classroomScenarioById('recif-anemones') as ClassroomScenario;

  /** Analyse « Le récif et ses anémones » modifiée par `patch`. */
  function parseReef(patch: (scenario: Raw) => void) {
    const scenario = raw(reef);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Troisième consigne (l'installation des poissons-clowns) remplacée par `condition`. */
  const third = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[2]['condition'] = condition);

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(reef).toBeDefined();
    expect(parseScenario(exportScenario(reef))).toEqual({ ok: true, scenario: reef });
  });

  it('condition « anemone-guests-at-least » : entier de 1 à MAX_TOTAL_FISH, accepté', () => {
    for (const count of [1, 2, MAX_TOTAL_FISH]) {
      const parsed = parseReef(third({ kind: 'anemone-guests-at-least', count }));
      expect(parsed.ok, String(count)).toBe(true);
    }
  });

  it('seuil nul, hors bornes ou non entier : scénario refusé', () => {
    for (const count of [0, -1, 1.5, MAX_TOTAL_FISH + 1]) {
      const error = errorOf(parseReef(third({ kind: 'anemone-guests-at-least', count })));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('seuil absent, d’un mauvais type ou champ en trop : refusé à son chemin', () => {
    const missing = errorOf(parseReef(third({ kind: 'anemone-guests-at-least' })));
    expect(missing.path).toBe('steps[2].condition.count');
    for (const value of ['1', null, true, [1], {}]) {
      const error = errorOf(parseReef(third({ kind: 'anemone-guests-at-least', count: value })));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[2].condition.count');
    }
    const extra = errorOf(
      parseReef(third({ kind: 'anemone-guests-at-least', count: 2, species: 'clown' })),
    );
    expect(extra.path).toBe('steps[2].condition.species');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(reef);
    scenario.steps[2]['condition'] = { kind: 'anemone-guests-at-least', count: MARK };
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : la nuit, le bac dort (#1276)', () => {
  const night = classroomScenarioById('nuit-repos') as ClassroomScenario;

  /** Analyse « La nuit, le bac dort » modifiée par `patch`. */
  function parseNight(patch: (scenario: Raw) => void) {
    const scenario = raw(night);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Troisième consigne (le soir) remplacée par `condition`. */
  const third = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[2]['condition'] = condition);

  it('accepte le scénario proposé, exporté puis relu à l’identique, heure de départ comprise', () => {
    expect(night).toBeDefined();
    expect(night.start.startHour).toBe(17);
    expect(parseScenario(exportScenario(night))).toEqual({ ok: true, scenario: night });
  });

  it('condition « night-rest-observed » : repos dans ]0, 1], santé dans [0, 1], accepté', () => {
    for (const [rest, health] of [
      [0.01, 0],
      [0.5, 0.8],
      [1, 1],
    ]) {
      const parsed = parseNight(third({ kind: 'night-rest-observed', rest, health }));
      expect(parsed.ok, `${rest} ${health}`).toBe(true);
    }
  });

  it('repos nul, hors bornes ou santé hors bornes : scénario refusé', () => {
    for (const [rest, health] of [
      [0, 0.8],
      [1.5, 0.8],
      [-1, 0.8],
      [1, -0.1],
      [1, 2],
    ]) {
      const error = errorOf(parseNight(third({ kind: 'night-rest-observed', rest, health })));
      expect(error.code, `${rest} ${health}`).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(parseNight(third({ kind: 'night-rest-observed', rest: 1 })));
    expect(missing.path).toBe('steps[2].condition.health');
    for (const value of ['1', null, true, [1], {}]) {
      const error = errorOf(
        parseNight(third({ kind: 'night-rest-observed', rest: value, health: 0.8 })),
      );
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[2].condition.rest');
    }
    const extra = errorOf(
      parseNight(third({ kind: 'night-rest-observed', rest: 1, health: 0.8, species: 'neon' })),
    );
    expect(extra.path).toBe('steps[2].condition.species');
  });

  it('heure de départ : dans [0, 24] acceptée ; hors bornes refusée ; mauvais type refusé', () => {
    for (const hour of [0, 6.5, 24]) {
      expect(parseNight((s) => (s.start['startHour'] = hour)).ok, String(hour)).toBe(true);
    }
    for (const hour of [-1, 24.5]) {
      const error = errorOf(parseNight((s) => (s.start['startHour'] = hour)));
      expect(error.code, String(hour)).toBe('invalid-scenario');
    }
    const error = errorOf(parseNight((s) => (s.start['startHour'] = '17')));
    expect(error.code).toBe('wrong-type');
    expect(error.path).toBe('start.startHour');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(night);
    scenario.steps[2]['condition'] = { kind: 'night-rest-observed', rest: MARK, health: 0.8 };
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : un bac de transfert pour l’achat (#1277)', () => {
  const transfer = classroomScenarioById('bac-transfert') as ClassroomScenario;

  /** Analyse « Un bac de transfert pour l'achat » modifiée par `patch`. */
  function parseTransfer(patch: (scenario: Raw) => void) {
    const scenario = raw(transfer);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Deuxième consigne (rapprocher l'eau) remplacée par `condition`. */
  const second = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[1]['condition'] = condition);

  /** Condition d'acclimatation de la consigne, modifiée par `change`. */
  const acclimated = (change: Record<string, unknown>) => ({
    kind: 'transfer-acclimated',
    species: 'platy',
    temperature: 1,
    ph: 0.2,
    ...change,
  });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(transfer).toBeDefined();
    expect(parseScenario(exportScenario(transfer))).toEqual({ ok: true, scenario: transfer });
  });

  it('condition « transfer-acclimated » : écarts dans ]0, max], espèce du catalogue, acceptée', () => {
    for (const change of [
      { temperature: 0.1, ph: 0.01 },
      { temperature: 10, ph: 2 },
      { species: 'neon' },
    ]) {
      const parsed = parseTransfer(second(acclimated(change)));
      expect(parsed.ok, JSON.stringify(change)).toBe(true);
    }
  });

  it('écart nul, négatif ou trop grand : scénario refusé', () => {
    for (const change of [
      { temperature: 0 },
      { temperature: -1 },
      { temperature: 10.5 },
      { ph: 0 },
      { ph: 2.5 },
    ]) {
      const error = errorOf(parseTransfer(second(acclimated(change))));
      expect(error.code, JSON.stringify(change)).toBe('invalid-scenario');
    }
  });

  it('espèce inconnue, champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const unknown = errorOf(parseTransfer(second(acclimated({ species: 'licorne' }))));
    expect(unknown.path).toBe('steps[1].condition.species');
    const missing = errorOf(
      parseTransfer(second({ kind: 'transfer-acclimated', species: 'platy', temperature: 1 })),
    );
    expect(missing.path).toBe('steps[1].condition.ph');
    for (const value of ['1', null, true, [1], {}]) {
      const error = errorOf(parseTransfer(second(acclimated({ temperature: value }))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[1].condition.temperature');
    }
    const extra = errorOf(parseTransfer(second(acclimated({ rest: 1 }))));
    expect(extra.path).toBe('steps[1].condition.rest');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(transfer);
    scenario.steps[1]['condition'] = acclimated({ ph: MARK });
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : le brouteur et la plante fragile (#1278)', () => {
  const grazer = classroomScenarioById('brouteur-plante') as ClassroomScenario;

  /** Analyse « Le brouteur et la plante fragile » modifiée par `patch`. */
  function parseGrazer(patch: (scenario: Raw) => void) {
    const scenario = raw(grazer);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (vérifier) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition d'équilibre de la consigne, modifiée par `change`. */
  const balance = (change: Record<string, unknown>) => ({
    kind: 'grazer-balance',
    grazers: 1,
    coverage: 0.15,
    growth: 5,
    ...change,
  });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(grazer).toBeDefined();
    expect(parseScenario(exportScenario(grazer))).toEqual({ ok: true, scenario: grazer });
  });

  it('condition « grazer-balance » : bornes comprises, acceptée', () => {
    for (const change of [
      { grazers: MAX_TOTAL_FISH },
      { coverage: 0 },
      { coverage: 1 },
      { growth: 0 },
      { growth: 13 },
    ]) {
      expect(parseGrazer(last(balance(change))).ok, JSON.stringify(change)).toBe(true);
    }
  });

  it('brouteurs nuls ou fractionnaires, couverture ou pousse hors bornes : scénario refusé', () => {
    for (const change of [
      { grazers: 0 },
      { grazers: 1.5 },
      { grazers: MAX_TOTAL_FISH + 1 },
      { coverage: -0.1 },
      { coverage: 1.1 },
      { growth: -1 },
      { growth: 1001 },
    ]) {
      const error = errorOf(parseGrazer(last(balance(change))));
      expect(error.code, JSON.stringify(change)).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(
      parseGrazer(last({ kind: 'grazer-balance', grazers: 1, coverage: 0.1 })),
    );
    expect(missing.path).toBe('steps[3].condition.growth');
    for (const value of ['1', null, true, [1], {}]) {
      const error = errorOf(parseGrazer(last(balance({ coverage: value }))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.coverage');
    }
    const extra = errorOf(parseGrazer(last(balance({ species: 'neritine' }))));
    expect(extra.path).toBe('steps[3].condition.species');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(grazer);
    scenario.steps[3]['condition'] = balance({ growth: MARK });
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });

  it('plante fragile de départ : espèce inconnue refusée à son chemin, plante non à tige refusée', () => {
    const unknown = errorOf(parseGrazer((s) => (s.start['fragilePlant'] = 'licorne')));
    expect(unknown.code).toBe('unknown-value');
    expect(unknown.path).toBe('start.fragilePlant');
    expect(unknown.detail).toEqual({ kind: 'unknown', list: 'plant-species', received: 'licorne' });
    const wrong = errorOf(parseGrazer((s) => (s.start['fragilePlant'] = 3)));
    expect(wrong.code).toBe('wrong-type');
    const floating = errorOf(parseGrazer((s) => (s.start['fragilePlant'] = 'salvinia')));
    expect(floating.code).toBe('invalid-scenario');
    expect(parseGrazer((s) => (s.start['fragilePlant'] = 'cabomba')).ok).toBe(true);
  });
});

describe('parseScenario : le filtre qu’on ne rince pas au robinet (#1287)', () => {
  const tapRinse = classroomScenarioById('filtre-robinet') as ClassroomScenario;

  /** Analyse « Le filtre qu'on ne rince pas au robinet » modifiée par `patch`. */
  function parseTapRinse(patch: (scenario: Raw) => void) {
    const scenario = raw(tapRinse);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (vérifier) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition de la consigne, modifiée par `change`. */
  const gentle = (change: Record<string, unknown>) => ({
    kind: 'sponge-clean-bacteria-kept',
    dirt: 0.1,
    maturity: 0.9,
    ...change,
  });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(tapRinse).toBeDefined();
    expect(parseScenario(exportScenario(tapRinse))).toEqual({ ok: true, scenario: tapRinse });
  });

  it('condition « sponge-clean-bacteria-kept » : bornes comprises, acceptée', () => {
    // Sous l'encrassement de départ (80 %) : une consigne déjà vraie au départ serait refusée.
    for (const change of [{ dirt: 0 }, { dirt: 0.79 }, { maturity: 0.01 }, { maturity: 1 }]) {
      expect(parseTapRinse(last(gentle(change))).ok, JSON.stringify(change)).toBe(true);
    }
  });

  it('encrassement ou maturité hors bornes : scénario refusé', () => {
    for (const change of [
      { dirt: -0.1 },
      { dirt: 1 },
      { dirt: 1.5 },
      { maturity: 0 },
      { maturity: -0.5 },
      { maturity: 1.1 },
    ]) {
      const error = errorOf(parseTapRinse(last(gentle(change))));
      expect(error.code, JSON.stringify(change)).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(parseTapRinse(last({ kind: 'sponge-clean-bacteria-kept', dirt: 0.1 })));
    expect(missing.path).toBe('steps[3].condition.maturity');
    for (const value of ['0.1', null, true, [0.1], {}]) {
      const error = errorOf(parseTapRinse(last(gentle({ dirt: value }))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.dirt');
    }
    const extra = errorOf(parseTapRinse(last(gentle({ rinse: 'bac' }))));
    expect(extra.path).toBe('steps[3].condition.rinse');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(tapRinse);
    scenario.steps[3]['condition'] = gentle({ maturity: MARK });
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : la lampe et les algues (#1288)', () => {
  const lampAlgae = classroomScenarioById('lampe-algues') as ClassroomScenario;

  /** Analyse « La lampe et les algues » modifiée par `patch`. */
  function parseLampAlgae(patch: (scenario: Raw) => void) {
    const scenario = raw(lampAlgae);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (vérifier) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[4]['condition'] = condition);

  /** Condition de la consigne, modifiée par `change`. */
  const balance = (change: Record<string, unknown>) => ({
    kind: 'lighting-balance',
    min: 8,
    max: 10,
    coverage: 0.15,
    growth: 5,
    ...change,
  });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(lampAlgae).toBeDefined();
    expect(parseScenario(exportScenario(lampAlgae))).toEqual({ ok: true, scenario: lampAlgae });
  });

  it('condition « lighting-balance » : bornes comprises, acceptée', () => {
    // Aucune variante n'est vraie au départ (lampe à 14 h, algues à 40 %, pousse nulle).
    for (const change of [
      { min: 0 },
      { max: 24 },
      { min: 10, max: 10 },
      { coverage: 0 },
      { coverage: 1 },
      { growth: 0.5 },
    ]) {
      expect(parseLampAlgae(last(balance(change))).ok, JSON.stringify(change)).toBe(true);
    }
  });

  it('durées, couverture ou pousse hors bornes, durées inversées : scénario refusé', () => {
    for (const change of [
      { min: -1 },
      { max: 25 },
      { min: 11, max: 10 },
      { coverage: -0.1 },
      { coverage: 1.5 },
      { growth: -1 },
    ]) {
      const error = errorOf(parseLampAlgae(last(balance(change))));
      expect(error.code, JSON.stringify(change)).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(
      parseLampAlgae(last({ kind: 'lighting-balance', min: 8, max: 10, coverage: 0.15 })),
    );
    expect(missing.path).toBe('steps[4].condition.growth');
    for (const value of ['8', null, true, [8], {}]) {
      const error = errorOf(parseLampAlgae(last(balance({ min: value }))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[4].condition.min');
    }
    const extra = errorOf(parseLampAlgae(last(balance({ hours: 9 }))));
    expect(extra.path).toBe('steps[4].condition.hours');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(lampAlgae);
    scenario.steps[4]['condition'] = balance({ max: MARK });
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : le distributeur qui part en week-end (#1289)', () => {
  const weekend = classroomScenarioById('distributeur-week-end') as ClassroomScenario;

  /** Analyse « Le distributeur qui part en week-end » modifiée par `patch`. */
  function parseWeekend(patch: (scenario: Raw) => void) {
    const scenario = raw(weekend);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (vérifier) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition de la consigne, modifiée par `change`. */
  const rations = (change: Record<string, unknown>) => ({
    kind: 'feeder-rations-at-most',
    rations: 2,
    stock: 6,
    ...change,
  });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(weekend).toBeDefined();
    expect(parseScenario(exportScenario(weekend))).toEqual({ ok: true, scenario: weekend });
  });

  it('condition « feeder-rations-at-most » : bornes comprises, acceptée', () => {
    // Aucune variante n'est vraie au départ : le bac n'a pas de distributeur.
    for (const change of [{ rations: 1 }, { rations: 3 }, { stock: 1 }, { stock: 14 }]) {
      expect(parseWeekend(last(rations(change))).ok, JSON.stringify(change)).toBe(true);
    }
  });

  it('rations ou réserve hors bornes ou non entières : scénario refusé', () => {
    for (const change of [
      { rations: 0 },
      { rations: 4 },
      { rations: 1.5 },
      { stock: 0 },
      { stock: 15 },
      { stock: 2.5 },
      { stock: -1 },
    ]) {
      const error = errorOf(parseWeekend(last(rations(change))));
      expect(error.code, JSON.stringify(change)).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(parseWeekend(last({ kind: 'feeder-rations-at-most', rations: 2 })));
    expect(missing.path).toBe('steps[3].condition.stock');
    for (const value of ['2', null, true, [2], {}]) {
      const error = errorOf(parseWeekend(last(rations({ rations: value }))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.rations');
    }
    const extra = errorOf(parseWeekend(last(rations({ hours: 9 }))));
    expect(extra.path).toBe('steps[3].condition.hours');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(weekend);
    scenario.steps[3]['condition'] = rations({ stock: MARK });
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : l’eau dure et les poissons d’eau douce (#1290)', () => {
  const hard = classroomScenarioById('eau-dure') as ClassroomScenario;

  /** Analyse « L'eau dure et les poissons d'eau douce » modifiée par `patch`. */
  function parseHard(patch: (scenario: Raw) => void) {
    const scenario = raw(hard);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (vérifier) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition de la consigne, nombre d'animaux `count`. */
  const compatible = (count: unknown) => ({ kind: 'hardness-compatible-species', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(hard).toBeDefined();
    expect(hard.start.gh).toBe(18);
    expect(hard.start.kh).toBe(10);
    expect(parseScenario(exportScenario(hard))).toEqual({ ok: true, scenario: hard });
  });

  it('condition « hardness-compatible-species » : bornes comprises, acceptée', () => {
    // Aucune variante n'est vraie au départ : le bac n'a pas d'animaux.
    for (const count of [1, 3, MAX_TOTAL_FISH]) {
      expect(parseHard(last(compatible(count))).ok, String(count)).toBe(true);
    }
  });

  it('nombre hors bornes ou non entier : scénario refusé', () => {
    for (const count of [0, -1, 1.5, MAX_TOTAL_FISH + 1]) {
      const error = errorOf(parseHard(last(compatible(count))));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(parseHard(last({ kind: 'hardness-compatible-species' })));
    expect(missing.path).toBe('steps[3].condition.count');
    for (const value of ['3', null, true, [3], {}]) {
      const error = errorOf(parseHard(last(compatible(value))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.count');
    }
    const extra = errorOf(parseHard(last({ ...compatible(3), species: 'platy' })));
    expect(extra.path).toBe('steps[3].condition.species');
  });

  it('dureté de départ : bornes comprises acceptées, hors bornes refusée', () => {
    for (const [gh, kh] of [
      [0, 0],
      [400, 400],
      [12, 6],
    ]) {
      const parsed = parseHard((s) => {
        s.start['gh'] = gh;
        s.start['kh'] = kh;
      });
      expect(parsed.ok, `${gh}, ${kh}`).toBe(true);
    }
    for (const field of ['gh', 'kh']) {
      for (const value of [-1, 401]) {
        const error = errorOf(parseHard((s) => (s.start[field] = value)));
        expect(error.code, `${field} ${value}`).toBe('invalid-scenario');
      }
      const wrong = errorOf(parseHard((s) => (s.start[field] = '18')));
      expect(wrong.code).toBe('wrong-type');
      expect(wrong.path).toBe(`start.${field}`);
    }
  });

  it('dureté absente : celle de l’eau du robinet, scénario accepté', () => {
    const parsed = parseHard((s) => {
      delete s.start['gh'];
      delete s.start['kh'];
    });
    expect(parsed.ok).toBe(true);
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(hard);
    scenario.start['gh'] = MARK;
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : les plantes qui boivent les nitrates (#1291)', () => {
  const plants = classroomScenarioById('plantes-boivent-nitrates') as ClassroomScenario;

  /** Analyse « Les plantes qui boivent les nitrates » modifiée par `patch`. */
  function parsePlants(patch: (scenario: Raw) => void) {
    const scenario = raw(plants);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (vérifier) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition de la consigne, champs remplacés par `fields`. */
  const both = (fields: Record<string, unknown> = {}) => ({
    kind: 'nitrate-algae-at-most',
    nitrate: 20,
    coverage: 0.2,
    ...fields,
  });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(plants).toBeDefined();
    expect(plants.start.nitrate).toBe(24);
    expect(plants.start.withoutPlants).toBe(true);
    expect(parseScenario(exportScenario(plants))).toEqual({ ok: true, scenario: plants });
  });

  it('condition « nitrate-algae-at-most » : bornes comprises, acceptée', () => {
    // Aucune variante n'est vraie au départ : nitrates à 24 mg/L, algues à 10 %.
    for (const fields of [
      { nitrate: 0, coverage: 0 },
      { nitrate: 20, coverage: 1 },
      { nitrate: MAX_CONCENTRATIONS.nitrate - 1, coverage: 0 },
    ]) {
      expect(parsePlants(last(both(fields))).ok, JSON.stringify(fields)).toBe(true);
    }
  });

  it('nitrates ou couverture hors bornes : scénario refusé', () => {
    for (const fields of [
      { nitrate: -1 },
      { nitrate: MAX_CONCENTRATIONS.nitrate },
      { nitrate: MAX_CONCENTRATIONS.nitrate + 1 },
      { coverage: -0.01 },
      { coverage: 1.01 },
    ]) {
      const error = errorOf(parsePlants(last(both(fields))));
      expect(error.code, JSON.stringify(fields)).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    for (const field of ['nitrate', 'coverage']) {
      const condition: Record<string, unknown> = both();
      delete condition[field];
      const missing = errorOf(parsePlants(last(condition)));
      expect(missing.path, field).toBe(`steps[3].condition.${field}`);
      for (const value of ['20', null, true, [20], {}]) {
        const error = errorOf(parsePlants(last(both({ [field]: value }))));
        expect(error.code, `${field} ${JSON.stringify(value)}`).toBe('wrong-type');
        expect(error.path).toBe(`steps[3].condition.${field}`);
      }
    }
    const extra = errorOf(parsePlants(last(both({ compound: 'nitrate' }))));
    expect(extra.path).toBe('steps[3].condition.compound');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(plants);
    scenario.steps[3]['condition'] = both({ coverage: MARK });
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : le banc qui se sent seul (#1302)', () => {
  const lonely = classroomScenarioById('banc-seul') as ClassroomScenario;

  /** Analyse « Le banc qui se sent seul » modifiée par `patch`. */
  function parseLonely(patch: (scenario: Raw) => void) {
    const scenario = raw(lonely);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (vérifier) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition de la consigne, nombre d'espèces de groupe `count`. */
  const school = (count: unknown) => ({ kind: 'school-complete', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(lonely).toBeDefined();
    expect(lonely.start.population).toEqual([{ species: 'neon', count: 2 }]);
    expect(parseScenario(exportScenario(lonely))).toEqual({ ok: true, scenario: lonely });
  });

  it('condition « school-complete » : bornes comprises, acceptée', () => {
    // Aucune variante n'est vraie au départ : le banc de néons est trop petit.
    for (const count of [1, 2, GROUP_SPECIES.length]) {
      expect(parseLonely(last(school(count))).ok, String(count)).toBe(true);
    }
  });

  it('nombre hors bornes ou non entier : scénario refusé', () => {
    for (const count of [0, -1, 1.5, GROUP_SPECIES.length + 1]) {
      const error = errorOf(parseLonely(last(school(count))));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(parseLonely(last({ kind: 'school-complete' })));
    expect(missing.path).toBe('steps[3].condition.count');
    for (const value of ['1', null, true, [1], {}]) {
      const error = errorOf(parseLonely(last(school(value))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.count');
    }
    const extra = errorOf(parseLonely(last({ ...school(1), species: 'neon' })));
    expect(extra.path).toBe('steps[3].condition.species');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(lonely);
    scenario.steps[3]['condition'] = school(MARK);
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : qui mange qui (#1303)', () => {
  const whoEats = classroomScenarioById('qui-mange-qui') as ClassroomScenario;

  /** Analyse « Qui mange qui » modifiée par `patch`. */
  function parseWhoEats(patch: (scenario: Raw) => void) {
    const scenario = raw(whoEats);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (vérifier) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition de la consigne, nombre d'espèces `count`. */
  const neighbours = (count: unknown) => ({ kind: 'neighbours-compatible', count });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(whoEats).toBeDefined();
    expect(whoEats.start.population).toEqual([
      { species: 'neon', count: 6 },
      { species: 'cerise', count: 6 },
    ]);
    expect(parseScenario(exportScenario(whoEats))).toEqual({ ok: true, scenario: whoEats });
  });

  it('condition « neighbours-compatible » : bornes comprises, acceptée', () => {
    for (const count of [3, 4, SPECIES_IDS.length]) {
      expect(parseWhoEats(last(neighbours(count))).ok, String(count)).toBe(true);
    }
  });

  it('une ou deux espèces : déjà vraie sur le bac de départ (néons et crevettes), refusée', () => {
    for (const count of [1, 2]) {
      const error = errorOf(parseWhoEats(last(neighbours(count))));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('nombre hors bornes ou non entier : scénario refusé', () => {
    for (const count of [0, -1, 2.5, SPECIES_IDS.length + 1]) {
      const error = errorOf(parseWhoEats(last(neighbours(count))));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(parseWhoEats(last({ kind: 'neighbours-compatible' })));
    expect(missing.path).toBe('steps[3].condition.count');
    for (const value of ['3', null, true, [3], {}]) {
      const error = errorOf(parseWhoEats(last(neighbours(value))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.count');
    }
    const extra = errorOf(parseWhoEats(last({ ...neighbours(3), species: 'xipho' })));
    expect(extra.path).toBe('steps[3].condition.species');
  });

  it('valeur non finie (1e999 en JSON) refusée comme un mauvais type', () => {
    const MARK = 987654321;
    const scenario = raw(whoEats);
    scenario.steps[3]['condition'] = neighbours(MARK);
    const text = JSON.stringify(scenario).replace(String(MARK), '1e999');
    expect(errorOf(parseScenario(text)).code).toBe('wrong-type');
  });
});

describe('parseScenario : chacun son régime (#1304)', () => {
  const diet = classroomScenarioById('chacun-son-regime') as ClassroomScenario;

  /** Analyse « Chacun son régime » modifiée par `patch`. */
  function parseDiet(patch: (scenario: Raw) => void) {
    const scenario = raw(diet);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (relever la carence) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition de la consigne, carence `deficiency`. */
  const atMost = (deficiency: unknown) => ({ kind: 'deficiency-at-most', deficiency });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(diet).toBeDefined();
    expect(diet.start.population).toEqual([{ species: 'otocinclus', count: 6 }]);
    expect(diet.start.herbivoreDeficiency).toBeGreaterThan(0.5);
    expect(parseScenario(exportScenario(diet))).toEqual({ ok: true, scenario: diet });
  });

  it('condition « deficiency-at-most » : bornes comprises, acceptée', () => {
    for (const deficiency of [0, 0.3, 0.5]) {
      expect(parseDiet(last(atMost(deficiency))).ok, String(deficiency)).toBe(true);
    }
  });

  it('seuil au-dessus de la carence de départ : déjà vraie, refusée', () => {
    for (const deficiency of [0.61, 0.9, 0.999]) {
      const error = errorOf(parseDiet(last(atMost(deficiency))));
      expect(error.code, String(deficiency)).toBe('invalid-scenario');
    }
  });

  it('seuil hors de [0, 1[ : scénario refusé', () => {
    for (const deficiency of [-0.1, 1, 1.5]) {
      const error = errorOf(parseDiet(last(atMost(deficiency))));
      expect(error.code, String(deficiency)).toBe('invalid-scenario');
    }
  });

  it('valeur non finie : refusée (1e999 se lit Infinity)', () => {
    const text = JSON.stringify(raw(diet)).replace(/"deficiency":0\.[0-9]+/, '"deficiency":1e999');
    expect(text).toContain('1e999');
    expect(parseScenario(text).ok).toBe(false);
  });

  it('champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const missing = errorOf(parseDiet(last({ kind: 'deficiency-at-most' })));
    expect(missing.path).toBe('steps[3].condition.deficiency');
    for (const value of ['0.3', null, true, [0.3], {}]) {
      const error = errorOf(parseDiet(last(atMost(value))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.deficiency');
    }
    const extra = errorOf(parseDiet(last({ ...atMost(0.3), species: 'otocinclus' })));
    expect(extra.path).toBe('steps[3].condition.species');
  });

  it('carence de départ : dans [0, 1], sinon refusée ; d’un mauvais type, refusée à son chemin', () => {
    for (const value of [0.51, 1]) {
      const ok = parseDiet((s) => (s.start['herbivoreDeficiency'] = value));
      expect(ok.ok, String(value)).toBe(true);
    }
    for (const value of [-0.1, 1.2]) {
      const error = errorOf(parseDiet((s) => (s.start['herbivoreDeficiency'] = value)));
      expect(error.code, String(value)).toBe('invalid-scenario');
    }
    const wrong = errorOf(parseDiet((s) => (s.start['herbivoreDeficiency'] = '0.6')));
    expect(wrong.code).toBe('wrong-type');
    expect(wrong.path).toBe('start.herbivoreDeficiency');
  });

  it('sans carence de départ : la consigne de relevé est déjà vraie, refusée', () => {
    for (const value of [0, 0.2]) {
      const error = errorOf(parseDiet((s) => (s.start['herbivoreDeficiency'] = value)));
      expect(error.code, String(value)).toBe('invalid-scenario');
    }
    const absent = errorOf(parseDiet((s) => delete s.start['herbivoreDeficiency']));
    expect(absent.code).toBe('invalid-scenario');
  });
});

describe('parseScenario : les poissons rouges à l’étroit (#1306)', () => {
  const cramped = classroomScenarioById('poissons-rouges-etroit') as ClassroomScenario;

  /** Analyse « Les poissons rouges à l’étroit » modifiée par `patch`. */
  function parseCramped(patch: (scenario: Raw) => void) {
    const scenario = raw(cramped);
    patch(scenario);
    return parseScenario(JSON.stringify(scenario));
  }

  /** Dernière consigne (relever la capacité) remplacée par `condition`. */
  const last = (condition: Record<string, unknown>) => (s: Raw) =>
    (s.steps[3]['condition'] = condition);

  /** Condition de la consigne, `count` animaux de `species`. */
  const respected = (species: unknown, count: unknown) => ({
    kind: 'capacity-respected-with-animals',
    species,
    count,
  });

  it('accepte le scénario proposé, exporté puis relu à l’identique', () => {
    expect(cramped).toBeDefined();
    expect(cramped.start.population).toEqual([{ species: 'rouge', count: 3 }]);
    expect(parseScenario(exportScenario(cramped))).toEqual({ ok: true, scenario: cramped });
  });

  it('condition acceptée : bornes comprises, autre espèce du bac d’eau froide', () => {
    for (const count of [1, 3, MAX_TOTAL_FISH]) {
      expect(parseCramped(last(respected('rouge', count))).ok, String(count)).toBe(true);
    }
    expect(parseCramped(last(respected('axolotl', 1))).ok).toBe(true);
  });

  it('nombre hors de [1, MAX_TOTAL_FISH] ou non entier : scénario refusé', () => {
    for (const count of [0, -1, 1.5, MAX_TOTAL_FISH + 1]) {
      const error = errorOf(parseCramped(last(respected('rouge', count))));
      expect(error.code, String(count)).toBe('invalid-scenario');
    }
  });

  it('valeur non finie : refusée (1e999 se lit Infinity)', () => {
    const text = JSON.stringify(raw(cramped)).replace(/"count":3}}]/, '"count":1e999}}]');
    expect(text).toContain('1e999');
    expect(parseScenario(text).ok).toBe(false);
  });

  it('espèce inconnue, champ absent, d’un mauvais type ou en trop : refusé à son chemin', () => {
    const unknown = errorOf(parseCramped(last(respected('licorne', 3))));
    expect(unknown.path).toBe('steps[3].condition.species');
    const missing = errorOf(
      parseCramped(last({ kind: 'capacity-respected-with-animals', species: 'rouge' })),
    );
    expect(missing.path).toBe('steps[3].condition.count');
    for (const value of ['3', null, true, [3], {}]) {
      const error = errorOf(parseCramped(last(respected('rouge', value))));
      expect(error.code, JSON.stringify(value)).toBe('wrong-type');
      expect(error.path).toBe('steps[3].condition.count');
    }
    const extra = errorOf(parseCramped(last({ ...respected('rouge', 3), deficiency: 0.3 })));
    expect(extra.path).toBe('steps[3].condition.deficiency');
  });

  it('un seul poisson rouge à garder dans un bac assez grand pour lui : déjà vraie, refusée', () => {
    expect(parseCramped((s) => (s.start['population'] = [{ species: 'rouge', count: 1 }])).ok).toBe(
      true,
    );
    const error = errorOf(
      parseCramped((s) => {
        s.start['population'] = [{ species: 'rouge', count: 1 }];
        last(respected('rouge', 1))(s);
      }),
    );
    expect(error.code).toBe('invalid-scenario');
  });
});
