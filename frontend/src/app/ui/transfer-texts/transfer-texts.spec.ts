import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { ENVIRONMENT_IDS, environmentById } from '../../sim/environment';
import { createRoom, findTank, type RoomState, type RoomTank } from '../../sim/room-state';
import {
  describedTransferMessage,
  transferFish,
  transferMessage,
  type TransferRefusal,
} from '../../sim/tank-transfer';
import { TRANSFER_TEXTS, type TransferText } from '../../sim/transfer-text';
import type { World } from '../../sim/world-types';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { TRANSFER_EN } from '../i18n/catalog-transfer-en';
import { TRANSFER_FR } from '../i18n/catalog-transfer-fr';
import { transferTextIn } from './transfer-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

const REASONS: readonly TransferRefusal[] = [
  'bac-inconnu',
  'meme-bac',
  'animal-inconnu',
  'milieu',
  'temperature',
  'bac-plein',
];

/**
 * Bac `id` de `room`, l'eau à `temperature` °C, nommé `Q<id>` : le nom d'un bac est celui du
 * joueur, inséré tel quel (les noms par défaut, en français, ne relèvent pas de ce message).
 */
function tankAt(room: RoomState, id: number, temperature: number): RoomTank {
  const tank = findTank(room, id) as RoomTank;
  const world: World = { ...tank.world, water: { ...tank.world.water, temperature } };
  return { ...tank, name: `Q${id}`, world };
}

const ROOM = createRoom(42, ['tropical', 'recif', 'eaufroide']);

/** Chaque refus, avec et sans animal ni bac connus, températures entière et à virgule. */
const MESSAGES: readonly TransferText[] = REASONS.flatMap((reason) => [
  describedTransferMessage(reason, undefined, undefined),
  describedTransferMessage(reason, { species: 'neon' }, tankAt(ROOM, 1, 26)),
  describedTransferMessage(reason, { species: 'koi' }, tankAt(ROOM, 2, 30.46)),
]);

/** Arguments français des messages : parties du catalogue absentes du texte anglais. */
const FRENCH = Object.entries(TRANSFER_FR).flatMap(([key, text]) => {
  const english = TRANSFER_EN[key as keyof typeof TRANSFER_EN];
  return text
    .split(/\{\w+\}/)
    .map((part) => part.trim())
    .filter((part) => /\p{L}{3}/u.test(part) && !english.includes(part));
});

describe('messages d’un transfert refusé dans la langue de l’interface (#1102)', () => {
  it('le catalogue français reprend les textes de sim/ mot pour mot', () => {
    const expected = Object.fromEntries(
      Object.entries(TRANSFER_TEXTS).map(([key, text]) => [`transferText.${key}`, text]),
    );
    expect(TRANSFER_FR).toEqual(expected);
  });

  it('catalogue anglais : mêmes clés, mêmes valeurs à insérer', () => {
    expect(catalogIssues(TRANSFER_FR, TRANSFER_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('les noms des milieux du catalogue sont ceux de sim/', () => {
    for (const id of ENVIRONMENT_IDS) {
      expect(fr(`environment.${id}`)).toBe(environmentById(id).name);
    }
  });

  it('en français : chaque message, mot pour mot celui de sim/', () => {
    for (const reason of REASONS) {
      for (const [fish, to] of [
        [undefined, undefined],
        [{ species: 'neon' as const }, tankAt(ROOM, 1, 26)],
        [{ species: 'koi' as const }, tankAt(ROOM, 2, 30.46)],
      ] as const) {
        expect(transferTextIn(fr, describedTransferMessage(reason, fish, to))).toBe(
          transferMessage(reason, fish, to),
        );
      }
    }
    expect(transferTextIn(fr, MESSAGES[14])).toMatch(
      /^Eau de « Q2 » à 30,5 °C : les koïs tolèrent \d+ à \d+ °C$/,
    );
  });

  it('un transfert refusé porte sa description', () => {
    const room = {
      ...ROOM,
      tanks: ROOM.tanks.map((tank) => (tank.id === 1 ? { ...tank, name: 'Q1' } : tank)),
    };
    const neon = findTank(room, 0)?.world.entities.find((entity) => entity.species === 'neon');
    const result = transferFish(room, 0, 1, neon?.id ?? -1);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(transferTextIn(fr, result.texts)).toBe(result.message);
    expect(transferTextIn(en, result.texts)).toBe(
      `The neon tetras do not live in “Q1” (${en('environment.recif')})`,
    );
  });

  it('les messages couvrent toutes les phrases du recueil', () => {
    const used = new Set<string>();
    const visit = (text: TransferText): void => {
      used.add(text.key);
      for (const value of Object.values(text.params ?? {})) {
        if (typeof value === 'object') {
          visit(value);
        }
      }
    };
    MESSAGES.forEach(visit);
    expect(Object.keys(TRANSFER_TEXTS).filter((key) => !used.has(key))).toEqual([]);
  });

  it('en anglais : aucun texte français du catalogue, séparateur décimal anglais', () => {
    const english = MESSAGES.map((text) => transferTextIn(en, text));
    expect(english).toContain('Water of “this tank” at ? °C: the animals tolerate ? °C');
    expect(english.join('\n')).toContain('at 30.5 °C');
    for (const text of english) {
      expect(FRENCH.filter((french) => text.includes(french))).toEqual([]);
      expect(text).not.toMatch(/[éèàùç«»]/);
    }
  });
});
