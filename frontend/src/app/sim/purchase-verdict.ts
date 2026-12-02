import { ENVIRONMENTS, livesIn, type EnvironmentId } from './environment';
import { plantFieldSource, plantSpecies, type PlantSpeciesId } from './plant-species';
import { SPECIES_LABELS } from './species-catalog';
import { frenchNumber, publicReference, speciesSheet } from './species-sheet';
import { SPECIES, type SpeciesId } from './species';
import {
  canAdd,
  capacityProfile,
  needRule,
  populationLoad,
  populationNeedLiters,
  sourceLabel,
  type CapacityTank,
} from './tank-capacity';
import { verdict } from './verdict';
import { reasonSource, reasonText } from './verdict-matrix';
import type { PopulationEntry } from './world-types';

/**
 * Verdict « avant d'acheter » (issue #981, partie A de #916, ADR 0206,
 * `docs/EDITION-GRAND-PUBLIC.md` § 3) : pour un bac **envisagé** (volume, milieu, animaux et
 * plantes), une ligne par constat — capacité, milieu, groupe, compatibilités, plantes, taille
 * adulte et durée de vie —, chacune avec sa raison et sa source ou « approximation de jeu ».
 *
 * Module pur et déterministe, sans simulation : il ne lit que les règles existantes (capacité
 * `sim/tank-capacity.ts`, règle de groupe #889 des fiches, verdict par paire `sim/verdict.ts`,
 * données des plantes) et n'en ajoute aucune.
 */

/** Niveau d'une ligne ; `information` (taille, durée de vie) ne pèse pas sur le verdict. */
export type PurchaseLevel = 'favorable' | 'precautions' | 'defavorable' | 'information';

/** Sujet d'une ligne. */
export type PurchaseTopic =
  | 'capacite'
  | 'volume-minimal'
  | 'milieu'
  | 'groupe'
  | 'compatibilite'
  | 'plante'
  | 'taille'
  | 'duree-de-vie';

/** Une ligne du verdict. */
export interface PurchaseLine {
  readonly topic: PurchaseTopic;
  readonly level: PurchaseLevel;
  /** De quoi parle la ligne : « Bac », « néon », « néon et crevette », « Anubias nain ». */
  readonly subject: string;
  /** Raison lisible, chiffrée. */
  readonly text: string;
  /** Source lisible, ou « approximation de jeu ». */
  readonly source: string;
}

/** Bac envisagé. */
export interface PurchasePlan {
  /** Volume d'eau, en litres ; non fini ou négatif : 0. */
  readonly liters: number;
  readonly environment: EnvironmentId;
  /** Animaux envisagés ; effectifs non finis ou nuls ignorés, doublons cumulés. */
  readonly animals: readonly PopulationEntry[];
  /** Plantes envisagées ; doublons ignorés. */
  readonly plants: readonly PlantSpeciesId[];
}

/** Verdict d'ensemble : le pire niveau des lignes (hors information), et les lignes. */
export interface PurchaseVerdict {
  readonly level: Exclude<PurchaseLevel, 'information'>;
  readonly lines: readonly PurchaseLine[];
}

/** Mention des données sans source consultable. */
export const GAME_APPROXIMATION_LABEL = 'approximation de jeu';

/** Libellés affichés des niveaux. */
export const PURCHASE_LEVEL_LABELS: Readonly<Record<PurchaseLevel, string>> = {
  favorable: 'Favorable',
  precautions: 'Avec précautions',
  defavorable: 'Défavorable',
  information: 'À savoir',
};

const LEVEL_RANK: Readonly<Record<PurchaseVerdict['level'], number>> = {
  favorable: 0,
  precautions: 1,
  defavorable: 2,
};

function line(
  topic: PurchaseTopic,
  level: PurchaseLevel,
  subject: string,
  text: string,
  source: string,
): PurchaseLine {
  return Object.freeze({ topic, level, subject, text, source });
}

function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function litersText(liters: number): string {
  return `${frenchNumber(Math.round(liters * 10) / 10)} L`;
}

/** Animaux retenus : espèces connues, effectifs entiers strictement positifs, cumulés. */
function normalizedAnimals(animals: readonly PopulationEntry[]): PopulationEntry[] {
  const counts = new Map<SpeciesId, number>();
  for (const { species, count } of animals) {
    const n = Math.floor(nonNegative(count));
    if (n > 0 && Object.hasOwn(SPECIES, species)) {
      counts.set(species, (counts.get(species) ?? 0) + n);
    }
  }
  return [...counts].map(([species, count]) => ({ species, count }));
}

/** Volume minimal de chaque espèce (`canAdd`, limite `volume-minimal`). */
function minimalVolumeLines(tank: CapacityTank): PurchaseLine[] {
  const lines: PurchaseLine[] = [];
  for (const { species, count } of tank.population) {
    const others = tank.population.filter((entry) => entry.species !== species);
    const check = canAdd(
      { ...tank, population: [...others, { species, count: count - 1 }] },
      species,
    );
    if (check.limit === 'volume-minimal') {
      const source = sourceLabel(capacityProfile(species).minLiters);
      // La raison de `canAdd` se termine par sa source, affichée à part ici.
      const text = check.reason.replace(` (${source})`, '');
      lines.push(
        line('volume-minimal', 'defavorable', SPECIES_LABELS[species].singular, text, source),
      );
    }
  }
  return lines;
}

/** Sources distinctes jointes par « ; ». */
function joinedSources(sources: readonly string[]): string {
  return [...new Set(sources)].join(' ; ');
}

/**
 * Capacité de la population entière, au plafond comme `canAdd` (le seuil qui refuse un ajout
 * dans le simulateur) : au-delà, défavorable ; sinon favorable. Chaque règle de besoin est citée.
 */
function capacityLine(tank: CapacityTank): PurchaseLine {
  const rules = tank.population.map(({ species }) => needRule(capacityProfile(species), 'plafond'));
  const ratio = populationLoad(tank, tank.population, 'plafond');
  const percent = Number.isFinite(ratio) ? `${Math.round(ratio * 100)} %` : 'plus de 100 %';
  const need = populationNeedLiters(tank.population, 'plafond');
  const head = `${litersText(tank.liters)} : la population demande ${litersText(need)}, soit ${percent} de la capacité`;
  const text = [head, ...rules.map((rule) => rule.text)].join(' ; ');
  const source = joinedSources(rules.map((rule) => sourceLabel(rule.field)));
  return line('capacite', ratio > 1 ? 'defavorable' : 'favorable', 'Bac', text, source);
}

/** Espèces qui ne vivent pas dans le milieu choisi (classement du jeu). */
function habitatLines(plan: PurchasePlan, animals: readonly PopulationEntry[]): PurchaseLine[] {
  const name = ENVIRONMENTS[plan.environment].name.toLowerCase();
  return animals
    .filter(({ species }) => !livesIn(plan.environment, species))
    .map(({ species }) =>
      line(
        'milieu',
        'defavorable',
        SPECIES_LABELS[species].singular,
        `ne vit pas dans ce milieu (${name}) : choisir un autre milieu ou une autre espèce`,
        GAME_APPROXIMATION_LABEL,
      ),
    );
}

/** Règle de groupe (#889) : effectif minimal de la fiche, ou « peut vivre seul ». */
function groupLine({ species, count }: PopulationEntry): PurchaseLine {
  const { singular, plural, feminine } = SPECIES_LABELS[species];
  const field = speciesSheet(species).minGroup;
  const minGroup = field.value;
  const source = sourceLabel(field);
  if (minGroup <= 1) {
    const alone = `peut vivre seul${feminine ? 'e' : ''}`;
    return line('groupe', 'favorable', singular, `${alone} : aucun groupe imposé`, source);
  }
  const counted = `${count} ${count === 1 ? singular : plural}`;
  return count < minGroup
    ? line(
        'groupe',
        'precautions',
        singular,
        `groupe trop petit : ${counted}, ${minGroup} au moins conseillé${feminine ? 'e' : ''}s`,
        source,
      )
    : line(
        'groupe',
        'favorable',
        singular,
        `${counted} : groupe d’au moins ${minGroup} respecté`,
        source,
      );
}

/** Raisons du verdict de chaque paire ; une ligne favorable si aucune paire n'en a. */
function compatibilityLines(animals: readonly PopulationEntry[]): PurchaseLine[] {
  const lines: PurchaseLine[] = [];
  for (let i = 0; i < animals.length; i++) {
    for (let j = i + 1; j < animals.length; j++) {
      const a = animals[i].species;
      const b = animals[j].species;
      const subject = `${SPECIES_LABELS[a].singular} et ${SPECIES_LABELS[b].singular}`;
      for (const reason of verdict(a, b).reasons) {
        const level = reason.level === 'incompatible' ? 'defavorable' : 'precautions';
        lines.push(line('compatibilite', level, subject, reasonText(reason), reasonSource(reason)));
      }
    }
  }
  if (lines.length === 0 && animals.length > 1) {
    const text = 'aucune incompatibilité connue (eau, prédation, comportement) entre ces espèces';
    lines.push(line('compatibilite', 'favorable', 'Espèces', text, GAME_APPROXIMATION_LABEL));
  }
  return lines;
}

/** Milieu de chaque plante, et les animaux envisagés qui la mangent. */
function plantLines(plan: PurchasePlan, animals: readonly PopulationEntry[]): PurchaseLine[] {
  const lines: PurchaseLine[] = [];
  for (const id of new Set(plan.plants)) {
    const plant = plantSpecies(id);
    const grows = plant.habitats.includes(plan.environment);
    lines.push(
      line(
        'plante',
        grows ? 'favorable' : 'defavorable',
        plant.name,
        grows ? 'pousse dans ce milieu' : 'ne pousse pas dans ce milieu',
        GAME_APPROXIMATION_LABEL,
      ),
    );
    const eaters = animals.filter(({ species }) => plant.eatenBy.includes(species));
    if (eaters.length > 0) {
      const names = eaters.map(({ species }) => SPECIES_LABELS[species].plural).join(', ');
      const source = publicReference(plantFieldSource(plant, 'eatenBy'));
      lines.push(line('plante', 'precautions', plant.name, `mangée par les ${names}`, source));
    }
  }
  return lines;
}

/** Taille adulte et durée de vie de chaque espèce (à savoir avant d'acheter). */
function lifeLines({ species }: PopulationEntry): PurchaseLine[] {
  const sheet = speciesSheet(species);
  const name = SPECIES_LABELS[species].singular;
  const { min, max } = sheet.lifespan.value;
  const years =
    min === max ? `${frenchNumber(min)} ans` : `${frenchNumber(min)} à ${frenchNumber(max)} ans`;
  return [
    line(
      'taille',
      'information',
      name,
      `taille adulte : ${frenchNumber(sheet.adultSize.value)} cm`,
      sourceLabel(sheet.adultSize),
    ),
    line(
      'duree-de-vie',
      'information',
      name,
      `durée de vie : ${years}`,
      sourceLabel(sheet.lifespan),
    ),
  ];
}

/**
 * Verdict « avant d'acheter » de `plan`, lignes dans l'ordre : volume minimal, capacité, milieu,
 * groupe, compatibilités, plantes, puis taille et durée de vie. Sans animal, pas de ligne de
 * capacité ; sans rien du tout, aucune ligne et verdict favorable.
 *
 * @throws RangeError si une plante n'est pas du catalogue (`plantSpecies`).
 */
export function purchaseVerdict(plan: PurchasePlan): PurchaseVerdict {
  const animals = normalizedAnimals(plan.animals);
  const liters = nonNegative(plan.liters);
  const tank: CapacityTank = { liters, milieuLiters: liters, population: animals };
  const lines = [
    ...minimalVolumeLines(tank),
    ...(animals.length > 0 ? [capacityLine(tank)] : []),
    ...habitatLines(plan, animals),
    ...animals.map(groupLine),
    ...compatibilityLines(animals),
    ...plantLines(plan, animals),
    ...animals.flatMap(lifeLines),
  ];
  let level: PurchaseVerdict['level'] = 'favorable';
  for (const { level: own } of lines) {
    if (own !== 'information' && LEVEL_RANK[own] > LEVEL_RANK[level]) {
      level = own;
    }
  }
  return Object.freeze({ level, lines: Object.freeze(lines) });
}
