import { FEEDER_CAPACITY, FEEDER_MAX_RATIONS_PER_DAY } from './auto-feeder';
import type { ClassroomScenario } from './classroom-scenario';
import { frenchNumber } from './species-sheet';

/**
 * Scénario « Le distributeur qui part en week-end » (#1289, ADR 0214, épopée v1.60 « Classe : les
 * machines et le rythme du bac ») : régler le distributeur automatique (`sim/auto-feeder.ts`) pour
 * trois jours d'absence sans surdoser. « Partir en vacances » (#1176) pose le distributeur pour une
 * semaine et teste l'eau au retour ; ici, le geste est le nombre de rations par jour, et le piège
 * le réglage à quatre rations. À part de `sim/classroom-scenarios.ts`, qui approche de la limite
 * de taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1289) : le jeu ne mesure pas la faim d'un poisson pour une
 * consigne, et les rations lâchées au coin du bac tropical ne sont pas toujours trouvées par les
 * poissons (constaté au pas fin, #1296). La dernière consigne lit donc ce que le
 * distributeur garde : son réglage et sa réserve (`feeder-rations-at-most`). Quatre rations par
 * jour vident la réserve en trois jours et demi et font pourrir au fond les granulés en trop
 * (`sim/food-decay.ts`) ; elles ne terminent pas le scénario (testé).
 */

/** Animaux de départ : huit néons et quatre platys. */
export const WEEKEND_FEEDER_POPULATION = [
  { species: 'neon', count: 8 },
  { species: 'platy', count: 4 },
] as const;

/** Durée de l'absence, en jours de jeu : un long week-end. */
export const WEEKEND_FEEDER_DAYS = 3;

/** Rations par jour au plus : une ou deux petites rations. */
export const WEEKEND_FEEDER_MAX_RATIONS = 2;

/** Rations par jour du mauvais geste : le maximum du réglage (4). */
export const WEEKEND_FEEDER_OVERDOSE_RATIONS = FEEDER_MAX_RATIONS_PER_DAY;

/**
 * Réserve à garder au retour, en rations : de quoi tenir encore autant de jours au réglage
 * conseillé (3 × 2). Deux rations par jour en laissent 7 ou 8 après trois jours, quatre en
 * laissent 1 ou 2 (testé).
 */
export const WEEKEND_FEEDER_RESERVE = WEEKEND_FEEDER_DAYS * WEEKEND_FEEDER_MAX_RATIONS;

/** Jours que dure une réserve pleine au réglage du mauvais geste (affiché, arrondi au dixième). */
export const WEEKEND_FEEDER_OVERDOSE_DAYS =
  Math.round((FEEDER_CAPACITY / WEEKEND_FEEDER_OVERDOSE_RATIONS) * 10) / 10;

/**
 * « Le distributeur qui part en week-end » (`docs/SOINS.md` § 12 ; ADR 0136, ADR 0203). Bac
 * tropical mûr, huit néons et quatre platys, aucun distributeur. On pose le distributeur, on le
 * règle sur une ou deux rations par jour, on laisse passer trois jours de jeu sans nourrir à la
 * main, puis on vérifie qu'il garde son réglage et au moins six rations en réserve. Quatre rations
 * par jour laissent la consigne fausse (testé).
 */
export const WEEKEND_FEEDER_SCENARIO: ClassroomScenario = {
  id: 'distributeur-week-end',
  title: 'Le distributeur qui part en week-end',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Régler le distributeur automatique pour trois jours d’absence : une ou deux petites rations par jour, pas plus.',
  start: { environment: 'tropical', newFilter: false, population: WEEKEND_FEEDER_POPULATION },
  steps: [
    {
      id: 'feeder',
      title: 'Poser le distributeur',
      action:
        '« Entretien » en bas, puis « Poser un distributeur » : il est posé plein, sur le bord du bac.',
      why: `Trois jours d’absence : un long week-end. Un poisson tropical adulte en bonne santé supporte quelques jours sans manger (Aquarium Co-Op, Petco) ; le distributeur lui donne tout de même de petites rations. Plein, il contient ${FEEDER_CAPACITY} rations (approximation de jeu).`,
      hint: 'Ouvrez le panneau Entretien, en bas de l’écran : le bouton « Poser un distributeur » s’y trouve.',
      condition: { kind: 'feeder-installed-and-filled' },
    },
    {
      id: 'rations',
      title: 'Régler une ou deux rations par jour',
      action: `Dans le distributeur, « Par jour » : 1 ou ${WEEKEND_FEEDER_MAX_RATIONS} rations. Pas ${WEEKEND_FEEDER_OVERDOSE_RATIONS}.`,
      why: `Chaque ration lâche une pincée de granulés. À ${WEEKEND_FEEDER_OVERDOSE_RATIONS} rations par jour, la réserve se vide en ${frenchNumber(WEEKEND_FEEDER_OVERDOSE_DAYS)} jours, et les granulés que personne ne mange tombent au fond et pourrissent en ammoniaque (approximation de jeu).`,
      hint: 'Le réglage « Par jour » est dans le panneau Entretien, à la ligne du distributeur : choisissez une petite valeur.',
      condition: {
        kind: 'feeder-rations-at-most',
        rations: WEEKEND_FEEDER_MAX_RATIONS,
        stock: 1,
      },
    },
    {
      id: 'away',
      title: 'Partir trois jours',
      action: `Laissez tourner le bac (vitesse ×4) sans nourrir à la main : la consigne se coche après ${WEEKEND_FEEDER_DAYS} jours de jeu.`,
      why: 'Le distributeur lâche ses rations aux heures réglées, sans personne pour appuyer sur « Nourrir » : sa réserve baisse d’une ration à chaque fois.',
      hint: 'Ne nourrissez pas à la main : accélérez le temps et regardez la réserve du distributeur dans le panneau Entretien.',
      condition: { kind: 'days-elapsed-at-least', days: WEEKEND_FEEDER_DAYS },
    },
    {
      id: 'check',
      title: 'Vérifier le distributeur au retour',
      action: `La consigne se coche quand le distributeur est réglé sur ${WEEKEND_FEEDER_MAX_RATIONS} rations par jour au plus et garde au moins ${WEEKEND_FEEDER_RESERVE} rations en réserve (« Entretien »).`,
      why: `Deux rations par jour pendant ${WEEKEND_FEEDER_DAYS} jours laissent au moins la moitié de la réserve : de quoi tenir si le retour est retardé. À ${WEEKEND_FEEDER_OVERDOSE_RATIONS} rations par jour, il n’en resterait presque plus, et les restes auraient pourri au fond.`,
      hint: 'Si la consigne reste fausse, vérifiez le réglage « Par jour » du distributeur : trop de rations ont vidé la réserve.',
      condition: {
        kind: 'feeder-rations-at-most',
        rations: WEEKEND_FEEDER_MAX_RATIONS,
        stock: WEEKEND_FEEDER_RESERVE,
      },
    },
  ],
  conclusion:
    'Une ou deux petites rations par jour suffisent pour un week-end : la réserve tient, et l’eau ne reçoit pas de restes à faire pourrir. Au retour, on remplit le distributeur et on teste l’eau.',
};
