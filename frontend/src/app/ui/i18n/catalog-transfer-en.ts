import type { TRANSFER_FR } from './catalog-transfer-fr';

/**
 * Catalogue anglais des messages d'un transfert refusé à l'épuisette (#1102) : mêmes clés que
 * `catalog-transfer-fr.ts`. Le nombre à virgule prend le point décimal (`decimal`).
 */
export const TRANSFER_EN: Readonly<Record<keyof typeof TRANSFER_FR, string>> = {
  'transferText.unknownTank': 'Tank not found',
  'transferText.sameTank': 'Choose a tank other than the starting one',
  'transferText.unknownAnimal': 'Animal not found in this tank',
  'transferText.environment': 'The {plural} do not live in “{destination}” ({environment})',
  'transferText.temperature':
    'Water of “{destination}” at {temperature} °C: the {plural} tolerate {range} °C',
  'transferText.full': '“{destination}” is full for the {plural}',
  'transferText.range': '{min} to {max}',
  'transferText.decimal': '{units}.{tenths}',
  'transferText.thisTank': 'this tank',
  'transferText.otherEnvironment': 'another environment',
  'transferText.animals': 'animals',
};
