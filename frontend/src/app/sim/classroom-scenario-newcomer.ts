import type { ClassroomScenario } from './classroom-scenario';
import { ICH_VISIBLE_AT } from './disease';
import { QUARANTINE_ACCLIMATION_REMINDER } from './quarantine';
import { ICH_CURE_CYCLES } from './treatment';

/**
 * Scénario « Un nouvel arrivant » (#1177, ADR 0214, lot 19) : la quarantaine (`sim/quarantine.ts`,
 * #547) d'un poisson qui vient d'être acheté. À part de `sim/classroom-scenarios.ts`, qui approche
 * de la limite de taille des fichiers ; la liste des scénarios l'y reprend.
 */

/** Espèce du nouvel arrivant, seule de son espèce dans le bac : l'épuisette la trouve sans erreur. */
export const NEWCOMER_SPECIES = 'guppy';

/**
 * Animaux de départ : le nouvel arrivant d'abord (les porteurs des points blancs sont les premiers
 * poissons du bac, `scenarioStartWorld`), puis le banc de néons du bac principal.
 */
export const NEWCOMER_POPULATION = [
  { species: NEWCOMER_SPECIES, count: 1 },
  { species: 'neon', count: 8 },
] as const;

/** Porteurs des points blancs au départ : le nouvel arrivant seul, encore sans signe. */
export const NEWCOMER_CARRIERS = 1;

/**
 * Durée de l'observation, en jours de jeu depuis le début du scénario : les cinq jours de la cure
 * au-dessus de 24 °C (`ICH_CURE_CYCLES` cycles d'une journée), puis deux jours sans signe. Le temps
 * est compressé : dans la réalité, une quarantaine dure 30 jours (`QUARANTINE_DURATION_TEXT`).
 */
export const NEWCOMER_OBSERVATION_DAYS = ICH_CURE_CYCLES + 2;

/** Délai avant les premiers points visibles, en minutes de jeu (incubation, `ICH_VISIBLE_AT`). */
export const NEWCOMER_INCUBATION_MINUTES = ICH_VISIBLE_AT / 60;

/** Rappel d'acclimatation, en phrase complète (texte de la quarantaine, `sim/quarantine-text.ts`). */
const ACCLIMATION = `${QUARANTINE_ACCLIMATION_REMINDER}.`;

/**
 * « Un nouvel arrivant » (`docs/SOINS.md` § 1, ligne « Bac de quarantaine / hôpital » ; § 5.1).
 * Bac tropical mûr, huit néons et un guppy qui vient d'être acheté : il porte les points blancs
 * sans signe encore. On l'isole dans un bac de quarantaine avant que ses points n'apparaissent,
 * on le soigne là, on le garde en observation, puis on vérifie que le bac principal est resté
 * sain avant de l'y ramener. Sans quarantaine, la maladie gagne les néons avant la fin de la
 * séance ; avec, elle reste dans la quarantaine (testé à gros pas).
 */
export const NEWCOMER_SCENARIO: ClassroomScenario = {
  id: 'nouvel-arrivant',
  title: 'Un nouvel arrivant',
  level: 'intermediaire',
  durationMinutes: 45,
  goal: 'Apprendre à mettre en quarantaine un poisson qui vient d’être acheté : l’isoler, le soigner à part et l’observer, pour protéger le bac principal.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: NEWCOMER_POPULATION,
    ichInfected: NEWCOMER_CARRIERS,
  },
  steps: [
    {
      id: 'isolate',
      title: 'Isoler le nouvel arrivant',
      action: `Tout de suite : Réglages, Bac et milieu, « Isoler en quarantaine », puis « Transférer à l’épuisette » le guppy vers « Quarantaine ». Ses points blancs apparaissent après ${NEWCOMER_INCUBATION_MINUTES} minutes de jeu.`,
      why: 'Un poisson acheté peut porter une maladie sans signe : on le garde à part avant de le mêler au bac (UC Davis, Merck). Les points blancs passent d’un poisson à l’autre dès qu’ils sont visibles.',
      hint: 'Créez d’abord le bac de quarantaine dans Réglages, Bac et milieu, puis transférez le guppy à l’épuisette.',
      condition: { kind: 'animal-in-quarantine', species: NEWCOMER_SPECIES },
    },
    {
      id: 'treat',
      title: 'Le soigner à part',
      action:
        'Réglages, Bac et milieu, groupe « Quarantaine » : « Médicament », une dose ; puis une autre tous les deux jours de jeu.',
      why: 'Le médicament ne va que dans l’eau de la quarantaine : les néons du bac principal n’en reçoivent pas. Notice du produit : une dose les jours 1 et 3 (Sera).',
      hint: 'Le médicament se donne dans le groupe « Quarantaine » de Réglages, Bac et milieu, pas dans Soins et produits.',
      condition: { kind: 'quarantine-treatment-active' },
    },
    {
      id: 'observe',
      title: 'Le garder en observation',
      action: `Laissez tourner le bac (vitesse ×4), en redosant le médicament : la consigne se coche après ${NEWCOMER_OBSERVATION_DAYS} jours de jeu.`,
      why: `Au-dessus de 24 °C, il faut traiter au moins ${ICH_CURE_CYCLES} cycles du parasite, un par jour (aquariumscience.org, source secondaire ; Texas A&M), puis vérifier que les points ne reviennent pas. Dans la réalité, une quarantaine dure 30 jours (UC Davis) ; ici, le temps est compressé.`,
      hint: 'Accélérez le temps et redonnez une dose de médicament quand la cure s’arrête.',
      condition: { kind: 'days-elapsed-at-least', days: NEWCOMER_OBSERVATION_DAYS },
    },
    {
      id: 'healthy',
      title: 'Vérifier le bac principal, puis ramener le guppy',
      action:
        'Regardez les néons de près : aucun point blanc. Puis groupe « Quarantaine » : « Ramener au bac affiché ».',
      why: `La maladie est restée dans la quarantaine. ${ACCLIMATION}`,
      hint: 'Approchez la caméra des néons ; s’ils sont sains, ramenez le guppy depuis le groupe « Quarantaine ».',
      condition: { kind: 'ich-infected-at-most', count: 0 },
    },
  ],
  conclusion: `Le nouvel arrivant a passé sa quarantaine : isolé dès son arrivée, soigné à part, observé, il retrouve un bac resté sain. ${ACCLIMATION}`,
};
