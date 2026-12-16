import {
  FIN_ROT_AFTER_ONE_CHANGE,
  FIN_ROT_CHANGE_PERCENT,
  FIN_ROT_START_NITRITE,
  FIN_ROT_TARGET_NITRITE,
} from '../../sim/classroom-scenario-fin-rot';
import { FIN_ROT_NITRITE } from '../../sim/fin-rot';
import { frenchNumber } from '../../sim/species-sheet';

/**
 * Catalogue français des scénarios guidés de l'épopée « Classe : les maladies et leurs erreurs »
 * (v1.56, #1225, ADR 0214) : textes mot pour mot ceux de la simulation (vérifié par
 * `scenario-texts.spec.ts`), valeurs tirées des constantes du scénario. À part de
 * `catalog-classroom-fr.ts`, qui atteint la limite de taille des fichiers.
 */
export const SCENARIO_DISEASES_FR = {
  'scenario.nageoiresEffilochees.title': 'La nageoire qui s’effiloche',
  'scenario.nageoiresEffilochees.goal':
    'Comprendre qu’une maladie peut venir de l’eau, et qu’on la soigne en corrigeant sa cause plutôt qu’avec un médicament.',
  'scenario.nageoiresEffilochees.conclusion':
    'La pourriture des nageoires vient de l’eau : on ne la soigne pas avec un médicament au hasard, on corrige sa cause. Un bac neuf se peuple petit à petit, on teste l’eau et on la change quand les nitrites montent ; les nageoires repoussent toutes seules.',
  'scenario.nageoiresEffilochees.observe.title': 'Observer les nageoires et tester l’eau',
  'scenario.nageoiresEffilochees.observe.action':
    'Approchez la caméra des néons : certains ont le bord des nageoires déchiré, effiloché. Lisez la jauge NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.nageoiresEffilochees.observe.why': `C’est la pourriture des nageoires, une infection bactérienne (Aeromonas, Merck) : le jeu considère ces bactéries présentes dans tout bac, c’est l’eau chargée qui rend malade (approximation de jeu). Ici, le filtre est neuf et les néons sont arrivés trop tôt : ses bactéries ne transforment pas encore les nitrites, à ${frenchNumber(FIN_ROT_START_NITRITE)} mg/L, au-dessus du seuil « mauvaise » (${frenchNumber(FIN_ROT_NITRITE)} mg/L).`,
  'scenario.nageoiresEffilochees.change.title': 'Changer une partie de l’eau',
  'scenario.nageoiresEffilochees.change.action': 'Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.nageoiresEffilochees.change.why': `Le « Médicament » du jeu ne vise que les parasites et les champignons : ici, il est refusé, et aucun produit ne corrige la cause, l’eau. Un changement d’eau retire tout de suite ${FIN_ROT_CHANGE_PERCENT} % des nitrites. Dans la réalité, le choix d’un antibiotique demande un vétérinaire et un test de laboratoire (Merck).`,
  'scenario.nageoiresEffilochees.nitrite.title': `Faire passer les nitrites sous ${frenchNumber(FIN_ROT_TARGET_NITRITE)} mg/L`,
  'scenario.nageoiresEffilochees.nitrite.action': `Suivez la jauge NO₂⁻ et changez l’eau encore une fois si elle reste au-dessus de ${frenchNumber(FIN_ROT_TARGET_NITRITE)} mg/L.`,
  'scenario.nageoiresEffilochees.nitrite.why': `Un seul changement ne suffit pas : ${frenchNumber(FIN_ROT_START_NITRITE)} mg/L moins ${FIN_ROT_CHANGE_PERCENT} %, il en reste ${frenchNumber(FIN_ROT_AFTER_ONE_CHANGE)} mg/L, encore au-dessus du seuil « mauvaise ». Dans un vrai bac, un filtre neuf met 6 à 8 semaines à s’en charger seul : en attendant, on change l’eau.`,
  'scenario.nageoiresEffilochees.heal.title': 'Voir les nageoires repousser',
  'scenario.nageoiresEffilochees.heal.action':
    'Laissez tourner le bac (vitesse ×4) et regardez les néons de près, jusqu’à ce qu’aucun n’ait plus les nageoires effilochées.',
  'scenario.nageoiresEffilochees.heal.why':
    'L’eau corrigée, la maladie recule toute seule : les nageoires repoussent à peu près en autant de temps que la maladie a duré (approximation de jeu). Plus on corrige l’eau tôt, plus la guérison est rapide.',
} as const;
