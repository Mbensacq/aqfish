import type { ARRIVAL_FR } from './catalog-arrival-fr';

/**
 * Catalogue anglais des avertissements d'ajout et des messages de la quarantaine (#1113) : mêmes
 * clés que `catalog-arrival-fr.ts`. L'anglais n'accorde pas « advised » : les deux genres
 * prennent le même texte.
 */
export const ARRIVAL_EN: Readonly<Record<keyof typeof ARRIVAL_FR, string>> = {
  'addWarning.volume': 'Tank too small for {plural}: {liters} L, {minLiters} L advised',
  'addWarning.group.masculine': 'Group too small: {count} {animals}, at least {minGroup} advised',
  'addWarning.group.feminine': 'Group too small: {count} {animals}, at least {minGroup} advised',
  'addWarning.incompatible.masculine': '{plural} not advised with the {others} ({reason})',
  'addWarning.incompatible.feminine': '{plural} not advised with the {others} ({reason})',
  'quarantineText.unknownTank': 'Tank not found',
  'quarantineText.unknownTreatment': 'Unknown treatment',
  'quarantineText.decor': '“{name}” is in decor mode: no care',
  'quarantineText.tankMessage': '“{name}”: {message}',
  'quarantineText.acclimation':
    'Acclimatisation: slowly mix the two waters rather than pouring it in all at once',
  'quarantineText.duration':
    'Advised duration: 30 days, 4 to 6 weeks for koi (UC Davis; British Columbia; Merck). In the game, time is compressed: the animal comes back when you decide (game approximation).',
};
