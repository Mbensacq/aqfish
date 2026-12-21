import type { ClassroomScenario } from './classroom-scenario';
import type { SpeciesId } from './species';
import { speciesSheet } from './species-sheet';

/**
 * Scénario « Les poissons rouges à l'étroit » (#1306, ADR 0214, épopée v1.61 « Classe : qui vit
 * avec qui ») : trois poissons rouges dans le bac d'eau froide par défaut, qui semblait assez
 * grand. On lit sur la fiche la taille adulte et le volume conseillé, on constate que le bac est
 * surpeuplé (section Population), puis on l'agrandit dans l'éditeur de décor (« Dimensions du
 * bac ») et on vérifie l'eau. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de
 * taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Règles de la simulation, inchangées (`sim/tank-capacity.ts`, `sim/species-ecology.ts`) : chaque
 * animal compte à sa taille adulte, quel que soit son âge ; un poisson rouge demande 100 L pour le
 * premier et 50 L par adulte en plus (OATA). Le scénario ne fait donc jouer aucune croissance
 * (#1306, recadrage du cycle 507). Mesuré le 2026-12-21 : 200 L demandés pour environ 154 L d'eau
 * réelle au départ (130 %), 185 L à 1,2 × 0,5 × 0,4 m (108 %), 231 L à 1,5 × 0,45 × 0,45 m
 * (87 %, testé).
 *
 * Retirer des poissons ferait baisser l'occupation, mais la condition
 * `capacity-respected-with-animals` demande de garder les trois : ici, la réponse est d'agrandir
 * (« Trop de poissons », #1118, traite déjà le cas où l'on retire des animaux).
 */

/** Espèce du scénario : le poisson rouge. */
export const CRAMPED_SPECIES: SpeciesId = 'rouge';

/** Poissons rouges au départ, à garder jusqu'au bout. */
export const CRAMPED_COUNT = 3;

/** Taille adulte du poisson rouge d'après sa fiche, en centimètres (textes). */
export const CRAMPED_ADULT_CM = speciesSheet(CRAMPED_SPECIES).adultSize.value;

/** Volume conseillé pour le premier poisson rouge, en litres (fiche, OATA). */
export const CRAMPED_FIRST_LITERS = speciesSheet(CRAMPED_SPECIES).minLiters.value;

/** Litres en plus pour chaque poisson rouge adulte après le premier (OATA, textes). */
export const CRAMPED_EXTRA_LITERS = 50;

/** Litres demandés par les poissons rouges du départ (textes). */
export const CRAMPED_NEED_LITERS =
  CRAMPED_FIRST_LITERS + (CRAMPED_COUNT - 1) * CRAMPED_EXTRA_LITERS;

/** Litres d'eau réelle du bac de départ, décor déduit, arrondis (mesuré, testé ; textes). */
export const CRAMPED_START_LITERS = 154;

/** Longueur conseillée par le scénario, en centimètres : 231 L d'eau réelle à 45 cm de profondeur. */
export const CRAMPED_ADVISED_WIDTH_CM = 150;

/**
 * « Les poissons rouges à l'étroit » (`sim/scenario-capacity.ts`). Bac d'eau froide par défaut,
 * filtre mûr, trois poissons rouges : 200 L demandés pour environ 154 L d'eau. On nourrit en lisant
 * la fiche, on agrandit le bac jusqu'à respecter sa capacité en gardant les trois, on teste l'eau,
 * puis on relève la capacité. Retirer un poisson la laisse fausse (testé).
 */
export const CRAMPED_GOLDFISH_SCENARIO: ClassroomScenario = {
  id: 'poissons-rouges-etroit',
  title: 'Les poissons rouges à l’étroit',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Lire sur la fiche la taille adulte et le volume conseillé d’un poisson, constater qu’un bac est surpeuplé, et l’agrandir plutôt que d’entasser les poissons.',
  start: {
    environment: 'eaufroide',
    newFilter: false,
    population: [{ species: CRAMPED_SPECIES, count: CRAMPED_COUNT }],
  },
  steps: [
    {
      id: 'read',
      title: 'Nourrir et lire la fiche',
      action:
        'Bouton « Nourrir », une fois. Puis bouton « Wiki » : sur la fiche du poisson rouge, lisez les lignes « Taille adulte » et « Volume conseillé ». Dans Réglages, partie Population, lisez la ligne de capacité.',
      why: `Un poisson rouge adulte mesure jusqu’à ${CRAMPED_ADULT_CM} cm en aquarium. Il lui faut ${CRAMPED_FIRST_LITERS} litres, puis ${CRAMPED_EXTRA_LITERS} litres par adulte en plus (OATA) : ${CRAMPED_NEED_LITERS} litres pour ${CRAMPED_COUNT}. Ce bac n’en offre qu’environ ${CRAMPED_START_LITERS} : il est surpeuplé.`,
      hint: 'La ligne de capacité indique le pourcentage occupé : au-delà de 100 %, le bac est trop petit pour ses habitants adultes.',
      condition: { kind: 'fed' },
    },
    {
      id: 'resize',
      title: 'Agrandir le bac',
      action: `Réglages, partie Décor : « Éditer le décor », puis « Dimensions du bac ». Allongez le bac, par exemple à ${CRAMPED_ADVISED_WIDTH_CM} cm, et gardez les ${CRAMPED_COUNT} poissons rouges. La consigne se coche quand la capacité est à 100 % au plus.`,
      why: 'Le calcul compte chaque poisson à sa taille adulte, même jeune : un poisson rouge acheté petit grandit. On choisit le bac pour les adultes, pas pour les poissons achetés petits.',
      hint: 'Retirer des poissons ne coche pas la consigne : il faut un bac plus grand. Une longueur de 120 cm ne suffit pas encore : le décor prend aussi de la place.',
      condition: {
        kind: 'capacity-respected-with-animals',
        species: CRAMPED_SPECIES,
        count: CRAMPED_COUNT,
      },
    },
    {
      id: 'test',
      title: 'Vérifier l’eau',
      action: '« Entretien » en bas : « Fait » sur la ligne « Test de l’eau ».',
      why: 'Un bac plus grand dilue mieux les déchets : l’ammoniaque et les nitrites montent moins vite qu’avec la même population dans peu d’eau (approximation de jeu).',
      hint: 'Cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'check',
      title: 'Relever la capacité',
      action: `La consigne se coche quand le bac respecte sa capacité, ${CRAMPED_NEED_LITERS} litres demandés au plus pour son eau réelle, avec ses ${CRAMPED_COUNT} poissons rouges.`,
      why: 'Un bac juste assez grand le reste tant que la population ne change pas : chaque poisson ajouté plus tard demande encore de la place.',
      hint: 'Si la consigne reste fausse, rouvrez « Dimensions du bac » et allongez encore, ou remettez les poissons rouges retirés.',
      condition: {
        kind: 'capacity-respected-with-animals',
        species: CRAMPED_SPECIES,
        count: CRAMPED_COUNT,
      },
    },
  ],
  conclusion:
    'Un poisson se compte à sa taille adulte : on lit la fiche avant d’acheter et on choisit un bac assez grand pour les adultes. Quand le bac est trop petit, on l’agrandit plutôt que d’entasser les poissons.',
};
