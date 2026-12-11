import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import {
  unsuitableLine,
  unsuitableReasonText,
  unsuitableTitle,
  type UnsuitableAnimal,
} from '../../sim/care-return';
import { UNSUITABLE_TEXTS, type UnsuitableKey } from '../../sim/care-return-text';
import { ENVIRONMENT_IDS, environmentById } from '../../sim/environment';
import { QUARANTINE_TANK_NAME } from '../../sim/quarantine';
import { defaultTankName } from '../../sim/room-state';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import {
  tankMessageIn,
  tankNameIn,
  unsuitableLineIn,
  unsuitableReasonTextIn,
  unsuitableTitleIn,
} from './arrival-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

/**
 * Animaux inadaptés de chaque espèce et de chaque sorte de raison : milieu (aucun, un, deux
 * milieux), température entière, à virgule et négative, avertissements d'ajout.
 */
const ANIMALS: readonly UnsuitableAnimal[] = SPECIES_IDS.flatMap((species): UnsuitableAnimal[] => [
  { species, count: 1, reason: { kind: 'milieu', homes: [] } },
  { species, count: 8, reason: { kind: 'milieu', homes: ['tropical'] } },
  { species, count: 2, reason: { kind: 'milieu', homes: ['paludarium', 'eaufroide', 'recif'] } },
  {
    species,
    count: 3,
    reason: { kind: 'temperature', temperature: 30, tolerated: { min: 20, max: 28 } },
  },
  {
    species,
    count: 3,
    reason: { kind: 'temperature', temperature: 28.16, tolerated: { min: 20, max: 28 } },
  },
  {
    species,
    count: 3,
    reason: { kind: 'temperature', temperature: -0.4, tolerated: { min: 4, max: 24 } },
  },
  { species, count: 4, reason: { kind: 'volume', species, liters: 80.6, minLiters: 100 } },
  { species, count: 1, reason: { kind: 'groupe', species, count: 1, minGroup: 6 } },
  {
    species,
    count: 2,
    reason: { kind: 'incompatible', species, other: 'koi', reason: 'temperature' },
  },
]);

describe('animaux inadaptés et noms par défaut des bacs dans la langue de l’interface (#1123)', () => {
  it('en français : raison, titre et ligne mot pour mot ceux de sim/', () => {
    for (const animal of ANIMALS) {
      expect(unsuitableReasonTextIn(fr, animal)).toBe(unsuitableReasonText(animal));
      expect(unsuitableTitleIn(fr, animal)).toBe(unsuitableTitle(animal));
      expect(unsuitableLineIn(fr, animal)).toBe(unsuitableLine(animal));
    }
  });

  it('les animaux couvrent toutes les phrases du recueil', () => {
    const used = new Set<string>();
    for (const animal of ANIMALS) {
      unsuitableLineIn((key, params) => {
        used.add(key);
        return fr(key, params);
      }, animal);
    }
    const keys = Object.keys(UNSUITABLE_TEXTS) as UnsuitableKey[];
    expect(keys.filter((key) => !used.has(`unsuitableText.${key}`))).toEqual([]);
  });

  it('en anglais : milieux, température et avertissements traduits', () => {
    const neon = (reason: UnsuitableAnimal['reason']): string =>
      unsuitableLineIn(en, { species: 'neon', count: 8, reason });
    expect(neon({ kind: 'milieu', homes: [] })).toBe('Neon tetra (8): Other habitat');
    expect(neon({ kind: 'milieu', homes: ['paludarium', 'eaufroide'] })).toBe(
      'Neon tetra (8): Other habitat: lives in “Paludarium” or “Coldwater tank”',
    );
    expect(neon({ kind: 'temperature', temperature: 28.16, tolerated: { min: 20, max: 28 } })).toBe(
      'Neon tetra (8): Water at 28.2 °C: neon tetras tolerate 20 to 28 °C',
    );
    expect(neon({ kind: 'volume', species: 'neon', liters: 80.6, minLiters: 100 })).toBe(
      'Neon tetra (8): Tank too small for neon tetras: 81 L, 100 L advised',
    );
    for (const animal of ANIMALS) {
      expect(unsuitableLineIn(en, animal)).not.toMatch(/[éèàùçï«»]| ou | à |Autre|Eau /);
    }
  });

  it('noms par défaut des bacs : traduits ; nom choisi par le joueur : tel quel', () => {
    expect(tankNameIn(en, QUARANTINE_TANK_NAME)).toBe('Quarantine');
    expect(tankNameIn(fr, QUARANTINE_TANK_NAME)).toBe('Quarantaine');
    for (const id of ENVIRONMENT_IDS) {
      expect(tankNameIn(fr, defaultTankName(id))).toBe(environmentById(id).name);
      expect(tankNameIn(en, defaultTankName(id))).toBe(EN[`environment.${id}`]);
    }
    expect(tankNameIn(en, 'Bac du salon')).toBe('Bac du salon');
    expect(tankNameIn(en, 'quarantaine')).toBe('quarantaine');
    expect(tankNameIn(en, '')).toBe('');
    expect(tankMessageIn(en, QUARANTINE_TANK_NAME, 'Done.')).toBe('“Quarantine”: Done.');
    expect(tankMessageIn(fr, QUARANTINE_TANK_NAME, 'Fait.')).toBe('« Quarantaine » : Fait.');
  });

  it('message d’installation de la quarantaine : guillemets typographiques en anglais', () => {
    const installed = en('tankRoom.quarantineInstalled', { name: en('quarantineText.tankName') });
    expect(installed).toBe(
      '“Quarantine” tank set up: let its filter mature before adding an animal',
    );
    expect(fr('tankRoom.quarantineInstalled', { name: fr('quarantineText.tankName') })).toBe(
      'Bac « Quarantaine » installé : laissez mûrir son filtre avant d’y mettre un animal',
    );
  });
});
