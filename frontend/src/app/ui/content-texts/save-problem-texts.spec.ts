import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { createRoom } from '../../sim/room-state';
import { parseSave, serializeRoom } from '../../sim/room-save';
import { parseWorld, serializeWorld } from '../../sim/save';
import { SAVE_PROBLEM_TEXTS } from '../../sim/save-problem-text';
import type { SaveRefusal } from '../../sim/save-refusal-text';
import { createWorld } from '../../sim/world';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { SAVE_EN } from '../i18n/catalog-save-en';
import { SAVE_FR } from '../i18n/catalog-save-fr';
import { refusalTextIn } from './content-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/** Parties fixes des textes français des problèmes qui changent en anglais. */
const FRENCH_PARTS = Object.entries(SAVE_FR).flatMap(([key, text]) => {
  const english = SAVE_EN[key as keyof typeof SAVE_FR];
  return text
    .split(/\{\w+\}/)
    .map((part) => part.trim())
    .filter((part) => part.length > 3 && !english.includes(part));
});

/** Mots français des problèmes, qui ne doivent jamais rester dans un refus en anglais. */
const FRENCH_WORDS =
  /\b(doit|doivent|être|hors|bac|meuble|inconnue?|trop|au plus|manquant|absente)\b/;

/** Mots français des problèmes des animaux (#1088). */
const ANIMAL_WORDS = /\b(poisson|corps|granulé|œuf|espèce|vitesse|identifiant|plancher|fond)/;

type Json = Record<string, unknown>;

/** Sauvegarde d'une pièce neuve à un bac, retouchée par `edit` comme on le ferait à la main. */
function editedRoom(edit: (save: Json, tank: Json, world: Json) => void): string {
  const room = createRoom(1);
  const save = JSON.parse(serializeRoom(room, room.tanks[0]!.id)) as Json;
  const tank = (save['tanks'] as Json[])[0]!;
  edit(save, tank, tank['world'] as Json);
  return JSON.stringify(save);
}

/** Sauvegarde du schéma 1 d'un monde tropical neuf, retouchée par `edit`. */
function editedWorld(edit: (save: Json) => void): string {
  const save = JSON.parse(serializeWorld(createWorld(1, [], []))) as Json;
  edit(save);
  return JSON.stringify(save);
}

/** Refus de `result` (le test échoue s'il est accepté). */
function refusalOf(result: { readonly ok: boolean }): SaveRefusal {
  expect(result.ok).toBe(false);
  return result as SaveRefusal;
}

/** Sauvegardes retouchées à la main et leur raison attendue en anglais. */
const EDITED: readonly { readonly text: string; readonly english: string }[] = [
  {
    text: editedRoom((save) => (save['nextTankId'] = -1)),
    english: 'nextTankId must be an unsigned 32-bit integer',
  },
  {
    text: editedRoom((_, tank) => (tank['name'] = '  ')),
    english: 'tank 0: name must be a non-empty text',
  },
  {
    text: editedRoom((save) => ((save['settings'] as Json)['speed'] = 3)),
    english: 'unknown speed (3)',
  },
  {
    text: editedRoom((_, __, world) => (world['careMode'] = 'jardinage')),
    english: 'tank 0: unknown tank mode (“jardinage”)',
  },
  {
    text: editedRoom((_, __, world) => {
      world['seed'] = -1;
      world['tick'] = 1.5;
    }),
    english:
      'tank 0: seed must be an unsigned 32-bit integer; ' +
      'tank 0: tick must be an integer in [0, 2147483648]',
  },
  {
    text: editedRoom((save) => {
      save['furniture'] = [{ id: 0, kind: 'piano', x: 0, z: 0, quarter: 0 }];
    }),
    english:
      'furniture 0: invalid id, kind (commode, etagere-bacs, etagere-animalerie), x, z or quarter',
  },
  {
    text: editedRoom((_, __, world) => {
      world['exuviae'] = [{ species: 'neon', x: 0, y: 0, z: 0, yaw: 0, size: 1, time: 0 }];
      world['bubbleNest'] = 'nid';
    }),
    english:
      'tank 0: bubbleNest must be an object; tank 0: shed shell 0: species that does not ' +
      'moult (“neon”)',
  },
  {
    text: editedWorld((save) => (save['dimensions'] = { width: 'large', height: 1, depth: 1 })),
    english: 'dimensions: width must be a finite number',
  },
  {
    text: editedWorld((save) => (save['schema'] = undefined)),
    english: 'unknown save version (missing, version 1, 2 or 3 expected)',
  },
];

describe('problèmes d’une sauvegarde refusée traduits (#1081)', () => {
  it('le français du catalogue est mot pour mot celui de sim/, sans clé de trop', () => {
    expect(SAVE_FR).toEqual(
      Object.fromEntries(
        Object.entries(SAVE_PROBLEM_TEXTS).map(([key, text]) => [`refusalText.${key}`, text]),
      ),
    );
  });

  it('mêmes clés en anglais : catalogIssues vide', () => {
    expect(catalogIssues(SAVE_FR, SAVE_EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
  });

  it('en français, chaque refus se compose mot pour mot comme sim/', () => {
    for (const { text } of EDITED) {
      const refusal = refusalOf(parseSave(text));
      expect(refusal.texts).toBeDefined();
      expect(refusalTextIn(fr, refusal)).toBe(refusal.error);
    }
  });

  it('en anglais, une sauvegarde retouchée refusée n’a plus un mot de français', () => {
    for (const { text, english } of EDITED) {
      const shown = refusalTextIn(en, refusalOf(parseSave(text)));
      expect(shown).toBe(english);
      expect(FRENCH_PARTS.filter((part) => shown.includes(part))).toEqual([]);
      expect(shown).not.toMatch(FRENCH_WORDS);
    }
  });

  it('au-delà de cinq problèmes, « … » dans les deux langues', () => {
    const text = editedRoom((save) => {
      save['seed'] = -1;
      save['tick'] = -1;
      save['nextTankId'] = 'x';
      save['selectedTankId'] = 'y';
      save['settings'] = 'z';
      save['tanks'] = 'w';
    });
    const refusal = refusalOf(parseSave(text));
    expect(refusal.error.endsWith(' ; …')).toBe(true);
    expect(refusalTextIn(fr, refusal)).toBe(refusal.error);
    expect(refusalTextIn(en, refusal)).toBe(
      'seed must be an unsigned 32-bit integer; tick must be an integer in [0, 2147483648]; ' +
        'nextTankId must be an unsigned 32-bit integer; ' +
        'selectedTankId must be an unsigned 32-bit integer; settings must be an object; …',
    );
  });

  it('schéma 1 seul (parseWorld) : version et environnement décrits', () => {
    const version = refusalOf(parseWorld(editedWorld((save) => (save['schema'] = 2))));
    expect(version.error).toBe('version de sauvegarde inconnue (2, version 1 attendue)');
    expect(refusalTextIn(en, version)).toBe('unknown save version (2, version 1 expected)');
    const place = refusalOf(parseWorld(editedWorld((save) => (save['environment'] = 'lune'))));
    expect(refusalTextIn(fr, place)).toBe('environnement inconnu (« lune »)');
    expect(refusalTextIn(en, place)).toBe('unknown environment (“lune”)');
  });

  it('un problème pas encore décrit (distributeur) reste inséré tel quel', () => {
    const text = editedRoom((_, __, world) => (world['feeder'] = 42));
    const refusal = refusalOf(parseSave(text));
    expect(refusal.error).toBe('bac 0 : feeder doit être un objet');
    expect(refusalTextIn(en, refusal)).toBe('tank 0: feeder doit être un objet');
  });
});

/** Premier poisson d'un monde neuf, retouché par `edit`. */
function editedFish(edit: (fish: Json, world: Json) => void): string {
  return editedRoom((_, __, world) => edit((world['fish'] as Json[])[0]!, world));
}

/** Granulé valide d'un monde neuf (posé au fond du bac tropical). */
function pellet(fields: Json = {}): Json {
  return {
    id: 0,
    x: 0,
    y: 0.1,
    z: 0,
    vy: 0,
    age: 0,
    floatY: 0.2,
    floatTime: 5,
    restY: 0.05,
    ...fields,
  };
}

/** Problèmes des animaux d'une sauvegarde retouchée et leur raison attendue (#1088). */
const ANIMALS: readonly {
  readonly text: string;
  readonly french: string;
  readonly english: string;
}[] = [
  {
    text: editedRoom((_, __, world) => {
      world['fish'] = [42];
      world['food'] = [7];
      world['eggs'] = ['œuf'];
    }),
    french:
      'bac 0 : poisson 0 : doit être un objet ; bac 0 : granulé 0 : doit être un objet ; ' +
      'bac 0 : œuf 0 : doit être un objet',
    english:
      'tank 0: fish 0: must be an object; tank 0: pellet 0: must be an object; ' +
      'tank 0: egg 0: must be an object',
  },
  {
    text: editedFish((fish) => {
      fish['yaw'] = 4;
    }),
    french: 'bac 0 : poisson 0 : yaw hors de [-π, π]',
    english: 'tank 0: fish 0: yaw outside [-π, π]',
  },
  {
    text: editedFish((fish) => (fish['species'] = 'requin')),
    french: 'bac 0 : poisson 0 : espèce inconnue (« requin »)',
    english: 'tank 0: fish 0: unknown species (“requin”)',
  },
  {
    text: editedFish((fish) => (fish['speed'] = 100)),
    french: 'bac 0 : poisson 0 : vitesse hors bornes',
    english: 'tank 0: fish 0: speed out of bounds',
  },
  {
    text: editedFish((fish) => (fish['health'] = -5)),
    french: 'bac 0 : poisson 0 : health hors de [plancher, 1]',
    english: 'tank 0: fish 0: health outside [floor, 1]',
  },
  {
    text: editedFish((fish, world) => {
      world['fish'] = [];
      world['dead'] = [{ ...fish, deadFor: 1, cause: 'noyade' }];
    }),
    french: 'bac 0 : corps 0 : cause inconnue (« noyade »)',
    english: 'tank 0: body 0: unknown cause (“noyade”)',
  },
  {
    text: editedRoom((_, __, world) => (world['food'] = [pellet({ kind: 'steak' })])),
    french: 'bac 0 : granulé 0 : kind inconnu',
    english: 'tank 0: pellet 0: unknown kind',
  },
  {
    text: editedRoom((_, __, world) => {
      world['eggs'] = [{ species: 'requin', x: 0, y: 0.1, z: 0, age: 0, surface: 'sol' }];
    }),
    french: 'bac 0 : œuf 0 : espèce sans œufs (« requin »)',
    english: 'tank 0: egg 0: species without eggs (“requin”)',
  },
];

describe('problèmes des animaux d’une sauvegarde traduits (#1088)', () => {
  it('français mot pour mot, anglais sans un mot de français', () => {
    for (const { text, french, english } of ANIMALS) {
      const refusal = refusalOf(parseSave(text));
      expect(refusal.error).toBe(french);
      expect(refusalTextIn(fr, refusal)).toBe(french);
      const shown = refusalTextIn(en, refusal);
      expect(shown).toBe(english);
      expect(FRENCH_PARTS.filter((part) => shown.includes(part))).toEqual([]);
      expect(shown).not.toMatch(FRENCH_WORDS);
      expect(shown).not.toMatch(ANIMAL_WORDS);
    }
  });
});
