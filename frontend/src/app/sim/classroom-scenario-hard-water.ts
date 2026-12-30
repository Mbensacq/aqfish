import type { ClassroomScenario } from './classroom-scenario';
import type { SpeciesId } from './species';
import { frenchNumber, speciesSheet } from './species-sheet';
import { TAP_HARDNESS } from './water-hardness';

/**
 * Scénario « L'eau dure et les poissons d'eau douce » (#1290, ADR 0214, épopée v1.60 « Classe : les
 * machines et le rythme du bac ») : lire la dureté de l'eau avant d'acheter, et choisir l'espèce
 * dont la plage de dureté (fiche du wiki, `sim/species-sheet.ts`) couvre l'eau mesurée, plutôt que
 * de corriger l'eau. « Une roche qui change l'eau » (#1190) montre une eau qui durcit ; ici l'eau
 * est dure dès le départ et le geste est le choix de l'espèce. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1290) : l'eau du robinet du bac tropical (GH 10, `TAP_HARDNESS`)
 * est dans la plage du néon (1 à 12 °dGH) : elle ne départage pas les espèces. Le bac de départ
 * porte donc une eau dure choisie (`ScenarioStartTank.gh`, `kh`), écrite dans les champs de dureté
 * existants de l'eau. La dureté n'agit pas sur la santé dans la simulation (ADR 0113) : la
 * vérification lit les plages des fiches (`hardness-compatible-species`), elle ne promet pas
 * qu'un néon dépérit. Ajouter des néons ou des corydoras ne termine pas le scénario (testé).
 */

/** Dureté générale du bac de départ, en °dGH : une eau dure (approximation de jeu). */
export const HARD_WATER_GH = 18;

/** Dureté carbonatée du bac de départ, en °dKH (approximation de jeu). */
export const HARD_WATER_KH = 10;

/** Dureté générale de l'eau du robinet du bac tropical, en °dGH (`TAP_HARDNESS`), pour comparer. */
export const HARD_WATER_TAP_GH = TAP_HARDNESS.tropical.gh;

/** Espèce qui convient : sa plage de dureté couvre l'eau du bac (testé). */
export const HARD_WATER_SPECIES: SpeciesId = 'platy';

/** Espèces d'eau douce proposées en même temps, hors de leur plage dans ce bac (testé). */
export const HARD_WATER_SOFT_SPECIES: readonly SpeciesId[] = ['neon', 'corydora'];

/** Animaux à ajouter : un petit groupe de platys (groupe minimal de la fiche). */
export const HARD_WATER_COUNT = speciesSheet(HARD_WATER_SPECIES).minGroup.value;

/** Plages de dureté (°dGH) des fiches des trois espèces proposées, lues sur `speciesSheet`. */
export const HARD_WATER_RANGES = {
  platy: speciesSheet('platy').hardness.value,
  neon: speciesSheet('neon').hardness.value,
  corydora: speciesSheet('corydora').hardness.value,
} as const;

/** Plage de dureté de `id`, « min à max » en français. */
export function hardWaterRangeFr(id: keyof typeof HARD_WATER_RANGES): string {
  const { min, max } = HARD_WATER_RANGES[id];
  return `${frenchNumber(min)} à ${frenchNumber(max)}`;
}

/**
 * « L'eau dure et les poissons d'eau douce » (`docs/SOINS.md` § 3 et § 11 ; ADR 0113). Bac
 * tropical sans poissons, filtre mûr, eau à 18 °dGH et 10 °dKH. On mesure la dureté avec le kit,
 * on lit la ligne « Dureté (GH) » des fiches du néon, du corydoras et du platy, on ajoute trois
 * platys, on laisse passer un jour de jeu, puis on vérifie que tous les animaux du bac sont
 * toujours dans leur plage. Des néons ou des corydoras laissent la consigne fausse (testé).
 */
export const HARD_WATER_SCENARIO: ClassroomScenario = {
  id: 'eau-dure',
  title: 'L’eau dure et les poissons d’eau douce',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Lire la dureté de l’eau avant d’acheter, et choisir des poissons qui vivent bien dans cette eau plutôt que de la corriger.',
  start: { environment: 'tropical', newFilter: false, gh: HARD_WATER_GH, kh: HARD_WATER_KH },
  steps: [
    {
      id: 'test',
      title: 'Mesurer la dureté',
      action:
        '« Pharmacie », Tests de l’eau : kit « Dureté » (GH et KH) ; puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Cette eau vient d’un robinet calcaire : GH ${HARD_WATER_GH} °dGH, KH ${HARD_WATER_KH} °dKH, bien plus dure que l’eau du robinet habituelle du jeu, à GH ${HARD_WATER_TAP_GH} (approximation de jeu). La GH compte le calcium et le magnésium dissous, la KH les carbonates ; 1 degré vaut 17,8 mg/L de carbonate de calcium.`,
      hint: 'La pharmacie s’ouvre par son bouton à l’écran ; une fois le kit lu, cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'choose',
      title: 'Lire les fiches et choisir l’espèce',
      action: `Bouton « Wiki » : comparez la ligne « Dureté (GH) » du néon, du corydoras et du platy avec la mesure, puis ajoutez ${HARD_WATER_COUNT} poissons de l’espèce dont la plage couvre ${HARD_WATER_GH} °dGH.`,
      why: `Le néon (${hardWaterRangeFr('neon')} °dGH) et le corydoras (${hardWaterRangeFr('corydora')} °dGH) viennent d’eaux douces (Seriously Fish) ; le platy (${hardWaterRangeFr('platy')} °dGH, approximation de jeu) vit bien en eau dure. Adoucir l’eau du bac demanderait de l’eau osmosée à chaque changement d’eau.`,
      hint: 'Dans le wiki, la fiche de chaque espèce compare sa plage de dureté avec le bac ; « Ajouter au bac » se trouve sous la fiche.',
      condition: { kind: 'hardness-compatible-species', count: HARD_WATER_COUNT },
    },
    {
      id: 'wait',
      title: 'Laisser les poissons s’installer',
      action:
        'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu. N’ajoutez pas d’autres espèces.',
      why: 'Un poisson choisi selon l’eau n’a pas besoin qu’on la change : la dureté de ce bac reste stable d’un jour à l’autre.',
      hint: 'Rien à faire : accélérez le temps et laissez passer une journée de jeu.',
      condition: { kind: 'days-elapsed-at-least', days: 1 },
    },
    {
      id: 'check',
      title: 'Vérifier que tout le bac convient',
      action: `La consigne se coche quand le bac compte au moins ${HARD_WATER_COUNT} animaux et qu’aucun n’est hors de sa plage de dureté.`,
      why: 'Un seul poisson d’eau douce dans une eau dure suffit à rendre le bac mal choisi : on vérifie chaque espèce, pas seulement la dernière achetée.',
      hint: 'Si la consigne reste fausse, ouvrez la fiche de chaque espèce du bac dans le wiki : retirez celles dont la plage ne couvre pas la mesure (Réglages, Population).',
      condition: { kind: 'hardness-compatible-species', count: HARD_WATER_COUNT },
    },
  ],
  conclusion:
    'On lit l’eau avant d’acheter : dans une eau dure, on choisit des poissons d’eau dure, comme les platys, plutôt que de corriger l’eau. Les néons et les corydoras resteront pour un bac d’eau douce.',
};
