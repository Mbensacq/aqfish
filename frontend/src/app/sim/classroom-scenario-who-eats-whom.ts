import type { ClassroomScenario } from './classroom-scenario';
import type { SpeciesId } from './species';
import { speciesSheet } from './species-sheet';

/**
 * Scénario « Qui mange qui » (#1303, ADR 0214, épopée v1.61 « Classe : qui vit avec qui ») : avant
 * d'ajouter un poisson, on lit l'avertissement d'ajout et la ligne « À éviter avec » de sa fiche ;
 * un grand nageur prend les petites crevettes pour un en-cas. On renonce au prédateur et on choisit
 * des voisins compatibles. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de
 * taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1303) : le bac tropical, seul à porter le panneau de population de
 * ces espèces, n'a aucune espèce de tempérament `predateur` (koï et axolotl vivent en eau froide,
 * `sim/environment.ts`). Ses seules paires prédateur et proie viennent de `EXTRA_PREDATORS`
 * (`sim/compatibility.ts`) : le xipho et le molly mangent la crevette cerise. Le bac de départ
 * porte donc des néons et une colonie de crevettes cerises, et le prédateur proposé est le xipho.
 * Aucune proie n'est mangée par la simulation : la vérification lit les règles de compatibilité
 * (`neighbours-compatible`, `sim/scenario-neighbours.ts`), elle n'exige aucune perte. Ajouter des
 * xiphos, seuls ou avec des voisins compatibles, ne termine pas le scénario (testé).
 */

/** Petits poissons paisibles du bac de départ. */
export const WHO_EATS_FISH: SpeciesId = 'neon';

/** Proie du bac de départ : la crevette cerise. */
export const WHO_EATS_PREY: SpeciesId = 'cerise';

/** Prédateur proposé : le xipho, qui mange la crevette cerise (`EXTRA_PREDATORS`). */
export const WHO_EATS_PREDATOR: SpeciesId = 'xipho';

/** Voisin compatible donné en exemple : le platy, ni prédateur, ni territorial, eau tropicale. */
export const WHO_EATS_NEIGHBOUR: SpeciesId = 'platy';

/** Néons au départ : le groupe minimal de leur fiche. */
export const WHO_EATS_FISH_START = speciesSheet(WHO_EATS_FISH).minGroup.value;

/** Crevettes cerises au départ : le groupe minimal de leur fiche. */
export const WHO_EATS_PREY_START = speciesSheet(WHO_EATS_PREY).minGroup.value;

/** Animaux de départ : un banc de néons et une colonie de crevettes cerises. */
export const WHO_EATS_POPULATION = [
  { species: WHO_EATS_FISH, count: WHO_EATS_FISH_START },
  { species: WHO_EATS_PREY, count: WHO_EATS_PREY_START },
] as const;

/** Espèces visées : les deux du départ et une troisième, compatible avec elles. */
export const WHO_EATS_SPECIES = WHO_EATS_POPULATION.length + 1;

/** Jours de jeu à laisser les nouveaux venus s'installer. */
export const WHO_EATS_DAYS = 1;

/**
 * « Qui mange qui » (`sim/compatibility.ts`, ADR 0055 et 0104). Bac tropical mûr, six néons et
 * six crevettes cerises. On observe qui vit où au repas, on lit l'avertissement et la ligne « À
 * éviter avec » de la fiche du xipho, on y renonce et on ajoute des voisins compatibles, on laisse
 * passer un jour de jeu, puis on vérifie qu'aucune paire du bac n'est déconseillée. Des xiphos ou
 * des mollys laissent la consigne fausse (testé). La condition compte les espèces, pas les individus :
 * le texte ne promet donc aucun effectif, et un bac sans crevettes mais compatible convient (#1312).
 */
export const WHO_EATS_SCENARIO: ClassroomScenario = {
  id: 'qui-mange-qui',
  title: 'Qui mange qui',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Lire l’avertissement d’ajout avant d’acheter un poisson, comprendre qui mange qui, et choisir des voisins compatibles avec les habitants du bac.',
  start: { environment: 'tropical', newFilter: false, population: WHO_EATS_POPULATION },
  steps: [
    {
      id: 'observe',
      title: 'Observer qui vit où',
      action:
        'Bouton « Nourrir », une fois : regardez qui monte manger en pleine eau et qui reste au fond.',
      why: `Les ${WHO_EATS_FISH_START} néons mangent en pleine eau ; les ${WHO_EATS_PREY_START} crevettes cerises, petites, fouillent le fond. Tout nouveau venu devra vivre avec les deux.`,
      hint: 'Un seul clic sur « Nourrir » suffit ; regardez le fond du bac pendant le repas.',
      condition: { kind: 'fed' },
    },
    {
      id: 'choose',
      title: 'Lire l’avertissement et choisir les voisins',
      action:
        'Bouton « Wiki » : sur la fiche du xipho, lisez la ligne « À éviter avec ». Renoncez-y, et ajoutez plutôt une espèce dont la ligne ne cite ni les néons, ni les crevettes cerises. La consigne se coche dès le premier animal compatible ; complétez ensuite le groupe conseillé par sa fiche.',
      why: 'Le xipho, grand nageur, prend la crevette cerise pour un en-cas (FishKeeper) : le wiki l’avertit à l’ajout, « déconseillés avec les crevettes cerises (prédateur) ». Un voisin se choisit d’après ceux qui sont déjà dans le bac.',
      hint: 'Dans le wiki, « Ajouter au bac » se trouve sous la fiche ; le platy convient, le xipho et le molly mangent les crevettes.',
      condition: { kind: 'neighbours-compatible', count: WHO_EATS_SPECIES },
    },
    {
      id: 'wait',
      title: 'Laisser les nouveaux venus s’installer',
      action:
        'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu. N’ajoutez pas d’autres espèces.',
      why: 'Des voisins compatibles partagent le bac sans se chasser : chacun garde sa place, en pleine eau ou au fond.',
      hint: 'Rien à faire : accélérez le temps et laissez passer une journée de jeu.',
      condition: { kind: 'days-elapsed-at-least', days: WHO_EATS_DAYS },
    },
    {
      id: 'check',
      title: 'Vérifier qu’aucun voisin n’en mange un autre',
      action: `La consigne se coche quand le bac compte au moins ${WHO_EATS_SPECIES} espèces et qu’aucune paire n’est déconseillée : ni prédateur avec sa proie, ni deux territoriaux, ni eau froide avec eau tropicale.`,
      why: 'Un seul mauvais voisin suffit : on relit la fiche de chaque espèce du bac, pas seulement celle du dernier acheté.',
      hint: 'Si la consigne reste fausse, ouvrez la fiche de chaque espèce du bac dans le wiki et retirez celle qui en mange une autre (Réglages, Population).',
      condition: { kind: 'neighbours-compatible', count: WHO_EATS_SPECIES },
    },
  ],
  conclusion:
    'Avant d’acheter, on lit qui mange qui : un grand poisson prend les petites crevettes pour un en-cas. On choisit des voisins compatibles avec tous les habitants du bac, plutôt que de compter sur la chance.',
};
