import { ALGAE_LIGHT_LIMIT_HOURS, ALGAE_WATCH_COVERAGE } from './algae';
import type { ClassroomScenario } from './classroom-scenario';
import { LAMP_ADVISED_MIN_HOURS, LAMP_MAX_HOURS, LAMP_MIN_HOURS } from './lamp';

/**
 * Scénario « La lampe et les algues » (#1288, ADR 0214, épopée v1.60 « Classe : les machines et
 * le rythme du bac ») : trouver une durée d'éclairage qui calme les algues sans coucher une plante
 * exigeante. La lampe s'allume chaque jour pendant la durée réglée (`WaterState.lighting`,
 * `sim/lamp.ts`) : au-delà de 10 h, les algues poussent (`sim/algae.ts`) ; une plante à fort besoin
 * de lumière ne pousse plus à 4 h et dépérit en dessous (`sim/plant-light.ts`). « Trop de
 * lumière, trop d'algues » (#1145) baisse la lampe sans plante à ménager, « Le brouteur et la plante
 * fragile » (#1278) laisse la lampe et ajoute un brouteur : ici, la lampe est le geste, et sa borne
 * basse le piège. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des
 * fichiers ; la liste des scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1288) : les algues posées ne reculent pas d'elles-mêmes quand la
 * lampe baisse, elles cessent seulement de pousser ; seuls la raclette et les brouteurs les
 * retirent. Le scénario fait donc racler les vitres une fois la lampe réglée, puis vérifie qu'elles
 * restent propres. La santé de la plante se lit à sa pousse (`ScenarioFacts.fragileGrowth`) : le
 * jeu ne lui donne pas d'autre mesure. Éteindre la lampe, ou la mettre au minimum, laisse la
 * consigne fausse (testé).
 */

/** Animaux de départ : huit néons, aucun brouteur d'algues. */
export const LAMP_ALGAE_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** Plante fragile de départ : la ludwigia rampante, plante à tige à fort besoin de lumière. */
export const LAMP_ALGAE_FRAGILE_PLANT = 'ludwigia';

/** Durée d'éclairage au départ, en heures par jour : le maximum du réglage (14 h). */
export const LAMP_ALGAE_START_HOURS = LAMP_MAX_HOURS;

/**
 * Couverture des vitres au départ : chaque plaque à 40 %, au-dessus de l'alerte « prolifération »
 * (`ALGAE_WATCH_COVERAGE`, 25 %) ; quelques jours de trop de lumière, résumés au départ.
 */
export const LAMP_ALGAE_START_COVER = 0.4;

/**
 * Nitrates au départ, en mg/L : sous le seuil de pousse des algues (`ALGAE_NITRATE_LIMIT`,
 * 20 mg/L). La lumière est seule en cause : sous 10 h, les algues ne poussent plus.
 */
export const LAMP_ALGAE_START_NITRATE = 10;

/**
 * Durée d'éclairage la plus courte admise : 8 h, le bas de la plage conseillée
 * (`LAMP_ADVISED_MIN_HOURS`) et la durée à laquelle les plantes poussent à plein
 * (`PLANT_FULL_LIGHT_HOURS`, testé).
 */
export const LAMP_ALGAE_MIN_HOURS = LAMP_ADVISED_MIN_HOURS;

/** Durée d'éclairage la plus longue admise : 10 h, au-delà les algues poussent. */
export const LAMP_ALGAE_MAX_HOURS = ALGAE_LIGHT_LIMIT_HOURS;

/** Couverture à atteindre puis à garder : 15 %, sous l'alerte « prolifération ». */
export const LAMP_ALGAE_TARGET_COVER = 0.15;

/**
 * Pousse de la ludwigia à atteindre, en voxels : un peu plus d'un jour de jeu de pousse à pleine
 * lumière (approximation de jeu, testé) ; lampe éteinte ou au minimum, jamais.
 */
export const LAMP_ALGAE_FRAGILE_GROWTH = 5;

/** Jours de jeu à laisser passer avant de vérifier. */
export const LAMP_ALGAE_WAIT_DAYS = 1;

/** Éclairage minimal du réglage, en heures par jour (affiché : le mauvais geste). */
export const LAMP_ALGAE_LAMP_MIN_HOURS = LAMP_MIN_HOURS;

/** Couvertures en pour cent (affichées). */
export const LAMP_ALGAE_START_PERCENT = Math.round(LAMP_ALGAE_START_COVER * 100);
export const LAMP_ALGAE_TARGET_PERCENT = Math.round(LAMP_ALGAE_TARGET_COVER * 100);
export const LAMP_ALGAE_WATCH_PERCENT = Math.round(ALGAE_WATCH_COVERAGE * 100);

/**
 * « La lampe et les algues » (`docs/SOINS.md` § 12 ; ADR 0135, ADR 0197). Bac tropical mûr, huit
 * néons, la lampe allumée 14 h par jour, les vitres couvertes d'algues, une ludwigia parmi les
 * plantes. On relève les algues, on règle la lampe entre 8 et 10 h, on racle les vitres, on laisse
 * passer un jour de jeu, puis on vérifie que les algues n'ont pas repoussé et que la ludwigia a
 * poussé. Éteindre la lampe, ou la mettre au minimum, laisse la consigne fausse (testé).
 */
export const LAMP_ALGAE_SCENARIO: ClassroomScenario = {
  id: 'lampe-algues',
  title: 'La lampe et les algues',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Trouver une durée d’éclairage qui calme les algues sans affamer une plante qui a besoin de beaucoup de lumière.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: LAMP_ALGAE_POPULATION,
    lighting: LAMP_ALGAE_START_HOURS,
    algae: LAMP_ALGAE_START_COVER,
    nitrate: LAMP_ALGAE_START_NITRATE,
    fragilePlant: LAMP_ALGAE_FRAGILE_PLANT,
  },
  steps: [
    {
      id: 'measure',
      title: 'Relever les algues',
      action:
        'Tournez autour du bac : comptez les taches vertes sur les vitres et repérez la ludwigia. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `La lampe reste allumée ${LAMP_ALGAE_START_HOURS} h par jour et les vitres sont couvertes d’algues à ${LAMP_ALGAE_START_PERCENT} %, au-dessus de l’alerte « prolifération » (${LAMP_ALGAE_WATCH_PERCENT} %). Les nitrates sont bas (${LAMP_ALGAE_START_NITRATE} mg/L) : la lumière est la cause (approximation de jeu).`,
      hint: 'Faites tourner la vue pour voir toutes les vitres, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'light',
      title: 'Régler la durée d’éclairage',
      action: `Réglages, Eau et matériel : « Éclairage » entre ${LAMP_ALGAE_MIN_HOURS} et ${LAMP_ALGAE_MAX_HOURS} h par jour. N’éteignez pas la lampe.`,
      why: `Au-delà de ${LAMP_ALGAE_MAX_HOURS} h, les algues profitent du surplus de lumière. Mais la ludwigia a besoin de beaucoup de lumière : sous ${LAMP_ALGAE_MIN_HOURS} h, elle pousse moins, et à ${LAMP_ALGAE_LAMP_MIN_HOURS} h elle ne pousse plus du tout (approximation de jeu).`,
      hint: 'Le réglage « Éclairage » est dans Réglages, partie Eau et matériel : baissez la durée jusque dans la plage de la consigne, sans aller au minimum.',
      condition: {
        kind: 'lighting-balance',
        min: LAMP_ALGAE_MIN_HOURS,
        max: LAMP_ALGAE_MAX_HOURS,
        coverage: 1,
        growth: 0,
      },
    },
    {
      id: 'scrape',
      title: 'Racler les vitres',
      action: `Barre du bas : « Raclette », puis cliquez sur les taches d’algues jusqu’à ${LAMP_ALGAE_TARGET_PERCENT} % de vitres couvertes au plus.`,
      why: 'Moins de lumière arrête la pousse des algues, mais ne retire pas celles qui sont déjà posées : la raclette s’en charge.',
      hint: 'Prenez la raclette dans la barre du bas, puis cliquez sur chaque tache ; tournez autour du bac pour voir toutes les vitres.',
      condition: { kind: 'algae-coverage-at-most', coverage: LAMP_ALGAE_TARGET_COVER },
    },
    {
      id: 'wait',
      title: 'Laisser passer un jour',
      action: `Laissez tourner le bac (vitesse ×4) pendant ${LAMP_ALGAE_WAIT_DAYS} jour de jeu, une petite ration par jour ; regardez la lampe s’allumer et s’éteindre.`,
      why: 'La lampe s’allume chaque jour à la même heure, pendant la durée réglée. Avec moins d’heures de lumière, les vitres restent propres ; les plantes, elles, ont encore assez de lumière pour pousser.',
      hint: 'Accélérez le temps et nourrissez les néons une fois par jour de jeu.',
      condition: { kind: 'days-elapsed-at-least', days: LAMP_ALGAE_WAIT_DAYS },
    },
    {
      id: 'check',
      title: 'Vérifier les algues et la plante',
      action: `La consigne se coche quand l’éclairage est entre ${LAMP_ALGAE_MIN_HOURS} et ${LAMP_ALGAE_MAX_HOURS} h, les vitres couvertes à ${LAMP_ALGAE_TARGET_PERCENT} % au plus et la ludwigia poussée de ${LAMP_ALGAE_FRAGILE_GROWTH} voxels.`,
      why: 'Les algues n’ont pas repoussé et la ludwigia a continué de grandir : la durée d’éclairage convient aux deux. Lampe éteinte, les algues auraient aussi cessé de pousser, mais la plante se serait arrêtée.',
      hint: 'Si la consigne reste fausse, vérifiez l’éclairage dans Réglages et raclez les taches qui restent ; laissez encore tourner le bac.',
      condition: {
        kind: 'lighting-balance',
        min: LAMP_ALGAE_MIN_HOURS,
        max: LAMP_ALGAE_MAX_HOURS,
        coverage: LAMP_ALGAE_TARGET_COVER,
        growth: LAMP_ALGAE_FRAGILE_GROWTH,
      },
    },
  ],
  conclusion: `Entre ${LAMP_ALGAE_MIN_HOURS} et ${LAMP_ALGAE_MAX_HOURS} h de lumière par jour, les algues ne poussent plus et la plante exigeante continue de grandir. On cherche la durée qui convient au bac entier : éteindre la lampe calme les algues, mais affame les plantes.`,
};
