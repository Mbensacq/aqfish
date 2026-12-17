import type { ClassroomScenario } from './classroom-scenario';
import { BROOD_PERIOD } from './fry';
import { FRY_SAVED_AGE } from './scenario-fry';

/**
 * Scénario « Les alevins cachés » (#1244, ADR 0214, épopée v1.57 « Classe : l'eau et les soins,
 * suite ») : dans un bac sans plantes, les guppys adultes mangent les alevins qu'ils attrapent
 * (`sim/fry.ts`, ADR 0107) ; des plantes denses leur donnent des cachettes (refuge gradué, ADR
 * 0176). Le scénario apprend que des alevins qui disparaissent dans une eau bonne ne sont pas
 * malades, et à les protéger. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de
 * taille des fichiers ; la liste des scénarios l'y reprend.
 */

/** Animaux de départ : six guppys adultes, dont trois femelles (graine des scénarios). */
export const FRY_POPULATION = [{ species: 'guppy', count: 6 }] as const;

/** Alevins nouveau-nés au départ, de la première femelle (`ScenarioStartTank.fry`). */
export const FRY_START_BROOD = 8;

/**
 * Plantes à poser. **Approximation de jeu** : quatre salvinias flottantes réparties dans le bac
 * sauvent au moins `FRY_TO_SAVE` alevins d'une portée en une vingtaine de minutes de jeu (testé),
 * quand aucun n'atteint le stade juvénile dans le bac nu.
 */
export const FRY_PLANTS_TO_ADD = 4;

/** Alevins sauvés (devenus juvéniles) à atteindre. */
export const FRY_TO_SAVE = 3;

/** Minutes de jeu entre deux portées d'une femelle nourrie (`BROOD_PERIOD`, affichées). */
export const FRY_BROOD_MINUTES = BROOD_PERIOD / 60;

/** Minutes de jeu, arrondies, pour qu'un alevin devienne juvénile (`FRY_SAVED_AGE`, affichées). */
export const FRY_SAVED_MINUTES = Math.round(FRY_SAVED_AGE / 60);

/**
 * « Les alevins cachés » (`docs/ECOSYSTEME.md` § 3.3, refuge des alevins, S13). Bac tropical mûr à l'eau
 * bonne, sans plantes : six guppys et la portée toute récente d'une femelle. On observe les
 * alevins disparaître et on teste l'eau, qui est bonne ; on pose des plantes flottantes ; on
 * nourrit les adultes, pour la portée suivante ; puis au moins trois alevins doivent devenir
 * juvéniles. Sans plantes, nourrir ou changer l'eau n'en sauve aucun (testé à pas fins).
 */
export const FRY_SCENARIO: ClassroomScenario = {
  id: 'alevins',
  title: 'Les alevins cachés',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Comprendre pourquoi les alevins disparaissent dans un bac sans plantes, et leur donner des cachettes pour qu’ils grandissent.',
  start: {
    environment: 'tropical',
    newFilter: false,
    withoutPlants: true,
    population: FRY_POPULATION,
    fry: FRY_START_BROOD,
  },
  steps: [
    {
      id: 'observe',
      title: 'Observer les alevins et tester l’eau',
      action:
        'Repérez les petits alevins pâles près de leur mère et regardez-les quelques minutes : ils disparaissent un à un. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'L’eau est bonne : elle n’y est pour rien. Les guppys adultes, la mère comprise, mangent les alevins qu’ils attrapent, et rien ne les cache dans ce bac sans plantes (comportement connu des éleveurs ; approximation de jeu pour la vitesse).',
      hint: 'Regardez près du fond, à côté des femelles : les alevins sont minuscules et pâles. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'plant',
      title: 'Planter des cachettes',
      action: `Réglages, Décor : « Éditer le décor », puis posez au moins ${FRY_PLANTS_TO_ADD} salvinias flottantes, réparties dans le bac.`,
      why: 'Un alevin nage vers la plante la plus proche et s’y cache : plus la végétation est dense autour de lui, plus il échappe aux adultes. Les guides d’élevage conseillent des massifs denses et des plantes flottantes (approximation de jeu pour l’efficacité).',
      hint: 'Dans l’éditeur de décor, choisissez « Salvinia flottante », puis cliquez dans le bac pour la poser ; recommencez à plusieurs endroits.',
      condition: { kind: 'plants-at-least', count: FRY_PLANTS_TO_ADD },
    },
    {
      id: 'feed',
      title: 'Nourrir les adultes',
      action: 'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
      why: `Une femelle nourrie, dans une eau bonne, met bas une nouvelle portée toutes les ${FRY_BROOD_MINUTES} minutes de jeu (approximation de jeu : la gestation réelle du guppy dure environ quatre semaines).`,
      hint: 'Les femelles ont faim : un clic sur « Nourrir », comme d’habitude.',
      condition: { kind: 'fed' },
    },
    {
      id: 'check',
      title: 'Voir grandir les alevins',
      action: `Laissez tourner (vitesse ×4) : au moins ${FRY_TO_SAVE} alevins doivent devenir juvéniles, plus grands et moins pâles, après ${FRY_SAVED_MINUTES} minutes de jeu environ.`,
      why: 'Cachés dans les plantes, les alevins échappent aux adultes et grandissent ; une fois adultes, ils ne sont plus des proies. Les éleveurs isolent parfois la mère dans un bac de ponte ; ici, les plantes suffisent (approximation de jeu).',
      hint: 'Rien à régler : accélérez le temps et regardez sous les salvinias. Si les alevins disparaissent encore, ajoutez des plantes là où ils nagent.',
      condition: { kind: 'fry-alive-at-least', count: FRY_TO_SAVE },
    },
  ],
  conclusion:
    'Des alevins qui disparaissent dans une eau bonne ne sont pas malades : les adultes les mangent. Des plantes denses, flottantes surtout, leur donnent des cachettes ; à l’abri, ils grandissent jusqu’à ne plus être des proies.',
};
