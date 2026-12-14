import type { ClassroomScenario } from './classroom-scenario';
import { LIMESTONE_INACTIVE_PH, LIMESTONE_KH_CEILING, LIMESTONE_PH_TARGET } from './decor-water';
import { frenchNumber } from './species-sheet';
import { TAP_HARDNESS } from './water-hardness';

/**
 * Scénario « Une roche qui change l'eau » (#1190, ADR 0214, épopée v1.54) : la roche calcaire
 * (`sim/decor-water.ts`, #733, ADR 0181) relève la dureté carbonatée et le pH, un rocher inerte
 * n'y change rien. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des
 * fichiers ; la liste des scénarios l'y reprend.
 */

/** Dureté carbonatée du bac de départ, en °dKH : celle de l'eau du robinet du bac tropical (6). */
export const ROCK_START_KH = TAP_HARDNESS.tropical.kh;

/**
 * Dureté carbonatée à atteindre, en °dKH : un demi-degré de plus qu'au départ (le kit de dureté,
 * qui compte en gouttes entières, en compte une de plus). **Approximation de jeu** : une roche
 * calcaire agrandie trois fois (échelle 1,75) l'apporte en moins de trois jours de jeu ; à la
 * taille de pose, il lui faut plus d'une semaine de jeu (testé à gros pas).
 */
export const ROCK_KH = ROCK_START_KH + 0.5;

/**
 * pH à atteindre ensuite, un palier de la carte du kit pH. **Approximation de jeu** : le quart du
 * chemin entre le pH de départ (7) et la cible de la roche (`LIMESTONE_PH_TARGET`, 7,8) ; la roche
 * relève le pH et le KH au même rythme, et le KH n'a alors fait que le huitième du sien vers
 * `LIMESTONE_KH_CEILING` : le pH vient après le KH, en moins de six jours de jeu après la pose
 * d'une roche agrandie trois fois (testé à gros pas).
 */
export const ROCK_PH = 7.2;

/**
 * « Une roche qui change l'eau » (`docs/ECOSYSTEME.md` § 2, roches et bois). Bac tropical encore
 * sans poissons, filtre en marche : on choisit le décor avant de les installer. Le filtre est mûr
 * (`newFilter: false`) : la vitesse de dissolution suit `WaterState.filter`, qu'un filtre neuf
 * réduit au quart (`limestoneRate`, `docs/PIEGES.md`). On mesure le pH et la dureté, on laisse
 * passer un jour avec les seuls rochers inertes du décor (rien ne bouge), on pose une roche
 * calcaire agrandie autant que la place le permet, puis on regarde le KH, puis le pH, monter. Sans
 * roche calcaire, ni le KH ni le pH n'atteignent les seuils (testé à gros pas).
 */
export const ROCK_SCENARIO: ClassroomScenario = {
  id: 'roche-calcaire',
  title: 'Une roche qui change l’eau',
  level: 'intermediaire',
  durationMinutes: 40,
  goal: 'Voir qu’une roche n’est pas toujours inerte : une roche calcaire se dissout lentement et rend l’eau plus dure et moins acide.',
  start: { environment: 'tropical', newFilter: false },
  steps: [
    {
      id: 'test',
      title: 'Mesurer l’eau de départ',
      action:
        '« Pharmacie », Tests de l’eau : kits « pH » et « Dureté » ; puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `L’eau du robinet de ce bac a un KH de ${ROCK_START_KH} °dKH et un pH de 7 (approximation de jeu). Le KH, ou dureté carbonatée, mesure les carbonates dissous dans l’eau : le kit le compte en gouttes.`,
      hint: 'La pharmacie s’ouvre par son bouton à l’écran ; une fois les kits lus, cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'inert',
      title: 'Regarder les rochers du décor',
      action:
        'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu. Le KH et le pH ne bougent pas.',
      why: 'Les rochers du décor sont inertes : ils ne se dissolvent pas et n’agissent ni sur la dureté ni sur le pH. Aucune roche n’acidifie l’eau (aquariumscience.org).',
      hint: 'Rien à faire : accélérez le temps et laissez passer une journée de jeu.',
      condition: { kind: 'days-elapsed-at-least', days: 1 },
    },
    {
      id: 'limestone',
      title: 'Poser une roche calcaire',
      action: `Réglages, Décor : « Éditer le décor », outil « Roche calcaire », cliquez sur le sable, puis « Agrandir » plusieurs fois, tant que la place le permet, et « Terminer ». Laissez tourner le bac jusqu’à un KH de ${frenchNumber(ROCK_KH)} °dKH.`,
      why: `Le calcaire (carbonate de calcium) se dissout lentement : il relève le KH et le GH d’autant, vers ${LIMESTONE_KH_CEILING} °dKH dans le jeu, plus vite avec beaucoup de surface et du courant (aquariumscience.org ; plafond : approximation de jeu).`,
      hint: 'L’éditeur de décor est dans Réglages, partie Décor ; plus la roche est grande, plus l’eau change vite.',
      condition: { kind: 'kh-at-least', kh: ROCK_KH },
    },
    {
      id: 'ph',
      title: 'Voir le pH monter',
      action: `Laissez tourner le bac et suivez la jauge pH jusqu’à ${frenchNumber(ROCK_PH)}.`,
      why: `Les carbonates dissous tirent le pH vers ${frenchNumber(LIMESTONE_PH_TARGET)}, jamais au-delà ; au-dessus de ${frenchNumber(LIMESTONE_INACTIVE_PH)}, la roche ne se dissout plus (aquariumscience.org). Seuil d’observation : approximation de jeu.`,
      hint: 'Le pH monte avec la dureté, un peu chaque jour : accélérez le temps.',
      condition: { kind: 'ph-at-least', ph: ROCK_PH },
    },
  ],
  conclusion:
    'Une roche calcaire rend l’eau plus dure et le pH plus haut : elle convient aux poissons d’eau dure, comme les guppys, pas aux néons, qui préfèrent une eau douce (FishBase, Seriously Fish). Avant de poser une roche, on vérifie de quoi elle est faite.',
};
