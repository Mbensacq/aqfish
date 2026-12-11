import type { ARRIVAL_FR } from './catalog-arrival-fr';

/**
 * Catalogue anglais des avertissements d'ajout, des messages de la quarantaine et des animaux
 * inadaptés (#1113, #1123) : mêmes clés que `catalog-arrival-fr.ts`. L'anglais n'accorde pas
 * « advised » : les deux genres prennent le même texte.
 */
export const ARRIVAL_EN: Readonly<Record<keyof typeof ARRIVAL_FR, string>> = {
  'addWarning.volume': 'Tank too small for {plural}: {liters} L, {minLiters} L advised',
  'addWarning.group.masculine': 'Group too small: {count} {animals}, at least {minGroup} advised',
  'addWarning.group.feminine': 'Group too small: {count} {animals}, at least {minGroup} advised',
  'addWarning.incompatible.masculine': '{plural} not advised with the {others} ({reason})',
  'addWarning.incompatible.feminine': '{plural} not advised with the {others} ({reason})',
  'quarantineText.tankName': 'Quarantine',
  'quarantineText.unknownTank': 'Tank not found',
  'quarantineText.unknownTreatment': 'Unknown treatment',
  'quarantineText.decor': '“{name}” is in decor mode: no care',
  'quarantineText.tankMessage': '“{name}”: {message}',
  'quarantineText.acclimation':
    'Acclimatisation: slowly mix the two waters rather than pouring it in all at once',
  'quarantineText.duration':
    'Advised duration: 30 days, 4 to 6 weeks for koi (UC Davis; British Columbia; Merck). In the game, time is compressed: the animal comes back when you decide (game approximation).',
  'unsuitableText.otherHome': 'Other habitat',
  'unsuitableText.livesIn': 'Other habitat: lives in {homes}',
  'unsuitableText.home': '“{name}”',
  'unsuitableText.or': '{first} or {second}',
  'unsuitableText.temperature': 'Water at {temperature} °C: {plural} tolerate {min} to {max} °C',
  'unsuitableText.title': '{name} ({count})',
  'unsuitableText.line': '{title}: {reason}',
};
