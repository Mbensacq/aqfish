import type { ClassroomScenario } from './classroom-scenario';
import type { SpeciesId } from './species';
import { speciesSheet } from './species-sheet';

/**
 * Scénario « Le banc qui se sent seul » (#1302, ADR 0214, épopée v1.61 « Classe : qui vit avec
 * qui ») : un poisson de banc vit en groupe ; deux néons ne sont pas un banc. On lit la ligne
 * « Groupe minimal » de la fiche (`sim/species-sheet.ts`) et on complète le groupe, plutôt que
 * d'ajouter une autre espèce. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de
 * taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1302) : le groupe minimal n'agit ni sur la santé, ni sur l'humeur,
 * ni sur la nage ; seul l'avertissement « Groupe trop petit » à l'ajout le lit
 * (`sim/add-warnings.ts`). La vérification compare donc les effectifs aux fiches
 * (`school-complete`, `sim/scenario-school.ts`) ; elle ne promet pas qu'un néon seul dépérit, et
 * la consigne « relever le bien-être » de l'issue devient « vérifier que chaque banc est complet ».
 * Un néon de plus, ou des poissons d'une autre espèce, ne terminent pas le scénario (testé).
 */

/** Espèce de banc du bac de départ. */
export const LONELY_SCHOOL_SPECIES: SpeciesId = 'neon';

/** Néons au départ : deux, sous le groupe minimal de la fiche. */
export const LONELY_SCHOOL_START = 2;

/** Animaux de départ : deux néons. */
export const LONELY_SCHOOL_POPULATION = [
  { species: LONELY_SCHOOL_SPECIES, count: LONELY_SCHOOL_START },
] as const;

/** Groupe minimal de la fiche du néon (ligne « Groupe minimal » du wiki). */
export const LONELY_SCHOOL_MIN_GROUP = speciesSheet(LONELY_SCHOOL_SPECIES).minGroup.value;

/** Espèces de groupe à compléter : le seul banc du bac. */
export const LONELY_SCHOOL_COUNT = 1;

/** Jours de jeu à laisser le banc s'installer. */
export const LONELY_SCHOOL_DAYS = 1;

/**
 * « Le banc qui se sent seul » (`sim/species-sheet.ts`, ADR 0058). Bac tropical mûr, deux
 * néons. On compte les poissons au repas, on lit la ligne « Groupe minimal » de la fiche du néon
 * et on ajoute des néons jusqu'à ce nombre, on laisse passer un jour de jeu, puis on vérifie que
 * le banc est toujours complet. Un néon de plus, ou une autre espèce, laissent la consigne fausse
 * (testé).
 */
export const LONELY_SCHOOL_SCENARIO: ClassroomScenario = {
  id: 'banc-seul',
  title: 'Le banc qui se sent seul',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Lire sur la fiche combien de poissons forment un banc, et compléter le groupe plutôt que d’ajouter une autre espèce.',
  start: { environment: 'tropical', newFilter: false, population: LONELY_SCHOOL_POPULATION },
  steps: [
    {
      id: 'count',
      title: 'Compter les poissons au repas',
      action: 'Bouton « Nourrir », une fois : quand les poissons montent manger, comptez-les.',
      why: `Au repas, tous les poissons viennent à la surface : c’est le moment le plus simple pour les compter. Ici, ${LONELY_SCHOOL_START} néons seulement.`,
      hint: 'Un seul clic sur « Nourrir » suffit ; comptez les poissons pendant qu’ils mangent.',
      condition: { kind: 'fed' },
    },
    {
      id: 'complete',
      title: 'Lire la fiche et compléter le groupe',
      action:
        'Bouton « Wiki » : lisez la ligne « Groupe minimal » de la fiche du néon, puis ajoutez des néons jusqu’à atteindre ce nombre.',
      why: `Le néon vit en banc : sa fiche conseille ${LONELY_SCHOOL_MIN_GROUP} individus au moins (approximation de jeu). À deux, il n’a pas de groupe où se fondre ; le wiki affiche d’ailleurs « Groupe trop petit » à l’ajout.`,
      hint: 'Dans le wiki, « Ajouter au bac » se trouve sous la fiche ; le panneau Population (Réglages) règle aussi l’effectif.',
      condition: { kind: 'school-complete', count: LONELY_SCHOOL_COUNT },
    },
    {
      id: 'wait',
      title: 'Laisser le banc s’installer',
      action: 'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu.',
      why: 'Les nouveaux venus rejoignent les premiers et nagent avec eux : un banc complet se déplace groupé dans le bac.',
      hint: 'Rien à faire : accélérez le temps et laissez passer une journée de jeu.',
      condition: { kind: 'days-elapsed-at-least', days: LONELY_SCHOOL_DAYS },
    },
    {
      id: 'check',
      title: 'Vérifier que chaque banc est complet',
      action: `La consigne se coche quand chaque espèce de groupe du bac compte au moins le groupe minimal de sa fiche, ${LONELY_SCHOOL_MIN_GROUP} pour le néon.`,
      why: 'Ajouter une autre espèce ne remplace pas les congénères : un poisson de banc cherche les siens, pas des voisins.',
      hint: 'Si la consigne reste fausse, ouvrez dans le wiki la fiche de chaque espèce du bac et comparez son « Groupe minimal » avec l’effectif.',
      condition: { kind: 'school-complete', count: LONELY_SCHOOL_COUNT },
    },
  ],
  conclusion:
    'Un poisson de banc ne vit pas seul : on lit le groupe minimal sur la fiche avant d’acheter, et on complète le banc avec des congénères plutôt qu’avec une autre espèce.',
};
