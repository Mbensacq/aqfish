import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import {
  ADD_WARNING_TEXTS,
  addWarningText,
  type AddWarning,
  type AddWarningKey,
} from '../../sim/add-warnings';
import { setCareModeInPlace } from '../../sim/care-mode';
import { UNSUITABLE_TEXTS } from '../../sim/care-return-text';
import {
  doseTankStarter,
  QUARANTINE_ACCLIMATION_REMINDER,
  QUARANTINE_DURATION_TEXT,
  QUARANTINE_TANK_SIZE,
  treatTank,
} from '../../sim/quarantine';
import {
  frenchQuarantineText,
  QUARANTINE_TEXTS,
  quarantineText,
  type QuarantineKey,
  type TankCareRefusal,
} from '../../sim/quarantine-text';
import { addTank, createRoom, findTank, type RoomState, type RoomTank } from '../../sim/room-state';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { cloneWorld } from '../../sim/world';
import { ARRIVAL_EN } from '../i18n/catalog-arrival-en';
import { ARRIVAL_FR } from '../i18n/catalog-arrival-fr';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import {
  addWarningTextIn,
  quarantineTextIn,
  tankCareRefusalIn,
  tankMessageIn,
} from './arrival-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

/** Chaque avertissement pour chaque espèce : un et plusieurs animaux, volume à virgule. */
const WARNINGS: readonly AddWarning[] = SPECIES_IDS.flatMap((species, index): AddWarning[] => [
  { kind: 'volume', species, liters: 80.6, minLiters: 100 },
  { kind: 'groupe', species, count: 1, minGroup: 6 },
  { kind: 'groupe', species, count: 3, minGroup: 6 },
  { kind: 'incompatible', species, other: SPECIES_IDS[(index + 1) % 5], reason: 'predateur' },
  { kind: 'incompatible', species, other: 'neon', reason: 'territorial' },
  { kind: 'incompatible', species, other: 'koi', reason: 'temperature' },
]);

/** Pièce : bac 0 tropical peuplé, bac 1 petit bac posé nommé « Q1 », vide, filtre neuf. */
function roomWithQuarantine(decor = false): RoomState {
  const added = addTank(createRoom(42, ['tropical']), {
    environment: 'tropical',
    size: QUARANTINE_TANK_SIZE,
    placement: { supportId: null, x: 2.5, z: 2, quarter: 0 },
    name: 'Q1',
  });
  if (!added.ok) {
    throw new Error(`pose refusée : ${added.reason}`);
  }
  if (!decor) {
    return added.room;
  }
  const world = cloneWorld((findTank(added.room, 1) as RoomTank).world);
  setCareModeInPlace(world, 'decor');
  return {
    ...added.room,
    tanks: added.room.tanks.map((tank) => (tank.id === 1 ? { ...tank, world } : tank)),
  };
}

/** Refus des soins et des amorces d'un bac posé : propres à la quarantaine et du geste. */
function refusals(): { readonly message: string; readonly texts: TankCareRefusal }[] {
  const room = roomWithQuarantine();
  const decor = roomWithQuarantine(true);
  const results = [
    treatTank(room, 99, 'sel'),
    treatTank(room, 1, 'vinaigre' as never),
    treatTank(decor, 1, 'sel'),
    treatTank(room, 1, 'medicament'),
    doseTankStarter(room, 99),
    doseTankStarter(decor, 1),
    doseTankStarter(room, 0),
  ];
  return results.flatMap((result) => (result.ok ? [] : [result]));
}

/** Parties françaises du catalogue absentes du texte anglais. */
const FRENCH = Object.entries(ARRIVAL_FR).flatMap(([key, text]) => {
  const english = ARRIVAL_EN[key as keyof typeof ARRIVAL_EN];
  return text
    .split(/\{\w+\}/)
    .map((part) => part.trim())
    .filter((part) => /\p{L}{3}/u.test(part) && !english.includes(part));
});

describe('avertissements d’ajout et quarantaine dans la langue de l’interface (#1113)', () => {
  it('le catalogue français reprend les textes de sim/ mot pour mot', () => {
    const expected = {
      ...Object.fromEntries(
        Object.entries(ADD_WARNING_TEXTS).map(([key, text]) => [`addWarning.${key}`, text]),
      ),
      ...Object.fromEntries(
        Object.entries(QUARANTINE_TEXTS).map(([key, text]) => [`quarantineText.${key}`, text]),
      ),
      ...Object.fromEntries(
        Object.entries(UNSUITABLE_TEXTS).map(([key, text]) => [`unsuitableText.${key}`, text]),
      ),
    };
    expect(ARRIVAL_FR).toEqual(expected);
    expect(QUARANTINE_DURATION_TEXT).toBe(QUARANTINE_TEXTS.duration);
    expect(QUARANTINE_ACCLIMATION_REMINDER).toBe(QUARANTINE_TEXTS.acclimation);
  });

  it('catalogue anglais : mêmes clés, mêmes valeurs à insérer', () => {
    expect(catalogIssues(ARRIVAL_FR, ARRIVAL_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('en français : chaque avertissement, mot pour mot celui de sim/', () => {
    for (const warning of WARNINGS) {
      expect(addWarningTextIn(fr, warning)).toBe(addWarningText(warning));
    }
    expect(addWarningTextIn(fr, { kind: 'groupe', species: 'kuhli', count: 1, minGroup: 5 })).toBe(
      'Groupe trop petit : 1 loche kuhli, 5 au moins conseillées',
    );
  });

  it('en français : refus, rappel et durée, mot pour mot ceux de sim/', () => {
    const all = refusals();
    expect(all).toHaveLength(7);
    for (const refusal of all) {
      expect(tankCareRefusalIn(fr, refusal.texts)).toBe(refusal.message);
    }
    for (const key of Object.keys(QUARANTINE_TEXTS) as QuarantineKey[]) {
      const params = { name: 'Q1', message: 'pH : 6,9.' };
      const text = quarantineText(key, params);
      expect(quarantineTextIn(fr, text)).toBe(frenchQuarantineText(text));
    }
    expect(tankMessageIn(fr, 'Q1', 'pH : 6,9.')).toBe('« Q1 » : pH : 6,9.');
  });

  it('les avertissements couvrent toutes les phrases du recueil', () => {
    const used = new Set<AddWarningKey>();
    for (const warning of WARNINGS) {
      addWarningTextIn((key, params) => {
        used.add(key.slice('addWarning.'.length) as AddWarningKey);
        return fr(key, params);
      }, warning);
    }
    expect(Object.keys(ADD_WARNING_TEXTS).filter((key) => !used.has(key as never))).toEqual([]);
  });

  it('en anglais : aucun texte français du catalogue', () => {
    const english = [
      ...WARNINGS.map((warning) => addWarningTextIn(en, warning)),
      ...refusals().map((refusal) => tankCareRefusalIn(en, refusal.texts)),
      ...(Object.keys(QUARANTINE_TEXTS) as QuarantineKey[]).map((key) =>
        quarantineTextIn(en, quarantineText(key, { name: 'Q1', message: 'pH: 6.9.' })),
      ),
    ];
    expect(english).toContain('Tank too small for neon tetras: 81 L, 100 L advised');
    expect(english).toContain('Group too small: 1 neon tetra, at least 6 advised');
    expect(english).toContain('“Q1” is in decor mode: no care');
    for (const text of english) {
      expect(FRENCH.filter((french) => text.includes(french))).toEqual([]);
      expect(text).not.toMatch(/[éèàùçï«»]/);
    }
  });
});
