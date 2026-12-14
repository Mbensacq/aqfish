import type { ClassroomScenario } from './classroom-scenario';
import { FOOD_PER_DROP, MAX_FOOD } from './food';
import { frenchNumber } from './species-sheet';
import { COMPOUND_THRESHOLDS } from './water-quality';

/**
 * Scénario « Trop à manger » (#1178, ADR 0214, lot 20) : les restes de nourriture d'un bac
 * suralimenté, le siphon du sol (`sim/siphon.ts`, #605) et une ration réduite. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Animaux de départ : un bac tropical peuplé raisonnablement, néons et guppys. */
export const OVERFEEDING_POPULATION = [
  { species: 'neon', count: 8 },
  { species: 'guppy', count: 4 },
] as const;

/** Restes de nourriture posés sur le sol au départ, en granulés (huit dépôts). */
export const OVERFEEDING_LEFTOVERS = 8 * FOOD_PER_DROP;

/**
 * Ammoniaque au départ, en mg/L : celle laissée par les repas trop copieux des jours précédents,
 * au-dessus du seuil « à surveiller » de la jauge (`COMPOUND_THRESHOLDS`). Approximation de jeu.
 */
export const OVERFEEDING_START_AMMONIA = 1.5;

/**
 * Seuil d'observation de l'ammoniaque, en mg/L. **Approximation de jeu** : avec une ration par
 * jour toute mangée et les restes siphonnés, l'ammoniaque passe dessous avant la fin du deuxième
 * jour de jeu ; avec une ration trop grosse (`OVERFED_DROPS` dépôts par jour), le filtre mûr ne
 * la ramène jamais aussi bas (testé à gros pas).
 */
export const OVERFEEDING_AMMONIA = 0.3;

/** Ration trop grosse, en dépôts par repas (clics sur « Nourrir ») : le bac plein de granulés. */
export const OVERFED_DROPS = MAX_FOOD / FOOD_PER_DROP;

/** Seuil « à surveiller » de la jauge d'ammoniaque, en texte (mg/L). */
const AMMONIA_WATCH = frenchNumber(COMPOUND_THRESHOLDS.ammonia.watch);

/**
 * « Trop à manger » (`docs/ECOSYSTEME.md`, nourriture non mangée ; `docs/SOINS.md` § 12).
 * Bac tropical mûr, douze poissons, le sol couvert de restes après plusieurs repas trop copieux
 * et une eau déjà chargée d'ammoniaque. On siphonne le sol, on donne une petite ration que les
 * poissons mangent en entier, puis on regarde l'ammoniaque retomber. Sans siphon ni ration
 * réduite, elle ne passe jamais sous le seuil d'observation ; avec, elle y passe (testé à gros
 * pas).
 */
export const OVERFEEDING_SCENARIO: ClassroomScenario = {
  id: 'trop-a-manger',
  title: 'Trop à manger',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Voir que la nourriture non mangée pollue l’eau : retirer les restes au siphon, donner une ration que les poissons mangent en entier, et regarder l’ammoniaque retomber.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: OVERFEEDING_POPULATION,
    ammonia: OVERFEEDING_START_AMMONIA,
    leftoverFood: OVERFEEDING_LEFTOVERS,
  },
  steps: [
    {
      id: 'siphon',
      title: 'Siphonner',
      action:
        '« Entretien » en bas, puis « Entretenir le bac » ; à l’étape « Le siphon », promenez le tuyau sur le sol, puis « Étape terminée ».',
      why: `Un granulé que personne ne mange pourrit au fond : tout son azote passe dans l’eau en ammoniaque, deux fois plus que s’il avait été mangé (approximation de jeu, d’après Global Seafood Alliance). Ici, l’eau dépasse déjà ${AMMONIA_WATCH} mg/L, le seuil « à surveiller » de la jauge.`,
      hint: 'Dans « Entretenir le bac », à l’étape du siphon, passez le tuyau sur les granulés du sol, puis « Étape terminée ».',
      condition: { kind: 'maintenance-done', task: 'siphon' },
    },
    {
      id: 'ration',
      title: 'Réduire la ration',
      action:
        'Bouton « Nourrir » ou touche G, une seule fois : une petite ration, pas une poignée.',
      why: `Les fiches conseillent ce qui est mangé en deux minutes ; mieux vaut un peu moins de nourriture que trop (Aquarium Co-Op, Petco). Les repas d’avant comptaient ${OVERFED_DROPS} clics.`,
      hint: 'Un seul clic sur « Nourrir » : cliquer plusieurs fois donne une poignée.',
      condition: { kind: 'fed' },
    },
    {
      id: 'eaten',
      title: 'Vérifier qu’il ne reste rien',
      action:
        'Regardez le sol : la consigne se coche quand plus aucun granulé ne traîne dans le bac.',
      why: 'Une ration bien dosée est mangée en entier : rien ne tombe au fond, rien ne pourrit. Un granulé oublié pourrit en une demi-minute de jeu (approximation de jeu).',
      hint: 'Attendez que les poissons mangent ; s’il reste des granulés au sol, repassez le siphon.',
      condition: { kind: 'leftover-food-at-most', count: 0 },
    },
    {
      id: 'ammonia',
      title: 'Regarder l’ammoniaque retomber',
      action: `Laissez tourner le bac (vitesse ×4), une petite ration par jour de jeu ; suivez la courbe NH₃/NH₄⁺ jusqu’à ${frenchNumber(OVERFEEDING_AMMONIA)} mg/L.`,
      why: 'Sans restes qui pourrissent, le filtre mûr élimine l’ammoniaque plus vite qu’elle n’arrive. Avec la ration d’avant, elle ne descendrait jamais aussi bas. Seuil d’observation : approximation de jeu.',
      hint: 'Accélérez le temps et ne donnez qu’une petite ration par jour : l’ammoniaque baisse peu à peu.',
      condition: { kind: 'compound-at-most', compound: 'ammonia', mgPerLiter: OVERFEEDING_AMMONIA },
    },
  ],
  conclusion:
    'La nourriture non mangée pourrit et devient de l’ammoniaque. Une petite ration, mangée en entier, et un coup de siphon sur le sol quand des restes traînent gardent l’eau saine.',
};
