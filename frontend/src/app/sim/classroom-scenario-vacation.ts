import { FEEDER_CAPACITY, FEEDER_DEFAULT_HOURS } from './auto-feeder';
import type { ClassroomScenario } from './classroom-scenario';
import { formatHour } from './daylight';
import { frenchNumber } from './species-sheet';
import { COMPOUND_THRESHOLDS } from './water-quality';

/**
 * Scénario « Partir en vacances » (#1176, ADR 0214, lot 18) : le distributeur automatique
 * (`sim/auto-feeder.ts`, #583) posé avant une absence d'une semaine. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Animaux de départ : un bac tropical peuplé, néons et guppys. */
export const VACATION_POPULATION = [
  { species: 'neon', count: 8 },
  { species: 'guppy', count: 4 },
] as const;

/** Durée de l'absence, en jours de jeu. */
export const VACATION_DAYS = 7;

/** Heure de la ration conseillée (réglage proposé par le distributeur pour une ration par jour). */
export const VACATION_FEEDER_HOUR = FEEDER_DEFAULT_HOURS[1][0];

/**
 * Seuil d'observation de la faim moyenne des poissons, dans [0, 1]. **Approximation de jeu** : le
 * dernier jour de l'absence, sans distributeur, la faim moyenne du bac atteint le maximum (1) ;
 * avec une ration par jour, elle culmine vers 0,64 juste avant la ration (testé à gros pas).
 */
export const VACATION_HUNGER_OBSERVATION = 0.8;

/** Seuil d'observation de la faim, en pour cent (texte des consignes). */
export const VACATION_HUNGER_PERCENT = Math.round(VACATION_HUNGER_OBSERVATION * 100);

/**
 * « Partir en vacances » (`docs/SOINS.md` § 12 ; ADR 0203, jeûne des poissons tropicaux). Bac
 * tropical mûr, huit néons et quatre guppys. On change l'eau, on pose le distributeur (plein à la pose), on règle
 * une ration par jour, on laisse passer une semaine de jeu sans nourrir à la main, puis on teste
 * l'eau au retour. Sans distributeur, la faim moyenne dépasse le seuil d'observation le dernier
 * jour ; avec, elle reste en dessous et l'ammoniaque sous le seuil « à surveiller » (testé à gros
 * pas).
 */
export const VACATION_SCENARIO: ClassroomScenario = {
  id: 'partir-en-vacances',
  title: 'Partir en vacances',
  level: 'decouverte',
  durationMinutes: 40,
  goal: 'Préparer le bac à une semaine d’absence : un distributeur automatique, une petite ration par jour, et l’eau reste saine sans surnourrir.',
  start: { environment: 'tropical', newFilter: false, population: VACATION_POPULATION },
  steps: [
    {
      id: 'change',
      title: 'Changer l’eau avant de partir',
      action: 'Réglages, Eau et matériel : « Changer l’eau ».',
      why: 'Partir avec une eau propre laisse de la marge pendant l’absence : les déchets de la semaine s’ajoutent à une eau peu chargée (approximation de jeu).',
      hint: 'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel.',
      condition: { kind: 'maintenance-done', task: 'waterChange' },
    },
    {
      id: 'feeder',
      title: 'Poser le distributeur',
      action: `« Entretien » en bas, puis « Poser un distributeur » : il est posé plein, réglé sur une ration par jour à ${formatHour(VACATION_FEEDER_HOUR)}.`,
      why: `Un poisson tropical adulte en bonne santé supporte quelques jours sans manger (Aquarium Co-Op, Petco) ; pour une semaine, le distributeur lui évite de jeûner. Le distributeur contient ${FEEDER_CAPACITY} rations, deux semaines à une ration par jour (approximation de jeu).`,
      hint: 'Ouvrez le panneau Entretien, en bas de l’écran : le bouton « Poser un distributeur » s’y trouve.',
      condition: { kind: 'feeder-installed-and-filled' },
    },
    {
      id: 'away',
      title: 'Partir une semaine',
      action: `Laissez tourner le bac (vitesse ×4) sans nourrir à la main : la consigne se coche après ${VACATION_DAYS} jours de jeu.`,
      why: `Une seule ration par jour suffit : mieux vaut un peu moins de nourriture que trop (Aquarium Co-Op, Petco), les restes polluent l’eau. Sans distributeur, la faim moyenne des poissons dépasserait ${VACATION_HUNGER_PERCENT} % le dernier jour (approximation de jeu).`,
      hint: 'Ne nourrissez pas à la main : accélérez le temps et laissez le distributeur travailler.',
      condition: { kind: 'days-elapsed-at-least', days: VACATION_DAYS },
    },
    {
      id: 'test',
      title: 'Tester l’eau au retour',
      action:
        'Lisez la jauge NH₃/NH₄⁺, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Avec une ration par jour, l’ammoniaque reste sous ${frenchNumber(COMPOUND_THRESHOLDS.ammonia.watch)} mg/L, le seuil « à surveiller » de la jauge, et les poissons n’ont pas jeûné (approximation de jeu).`,
      hint: 'Lisez la jauge d’ammoniaque, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
  ],
  conclusion:
    'Le distributeur a nourri les poissons pendant votre absence, une petite ration par jour. Au retour, on teste l’eau, on remplit le distributeur et on reprend l’entretien habituel.',
};
