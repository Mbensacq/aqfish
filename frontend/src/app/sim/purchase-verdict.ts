import { livesIn, type EnvironmentId } from './environment';
import { plannedAnimals } from './planned-tank';
import { careLines } from './purchase-care';
import {
  purchaseLine,
  worstLevel,
  type PurchaseLevel,
  type PurchaseLine,
  type PurchaseOverall,
} from './purchase-line';
import { plantFieldSource, plantSpecies, type PlantSpeciesId } from './plant-species';
import { SPECIES_LABELS } from './species-catalog';
import { frenchNumber, publicReference, speciesSheet } from './species-sheet';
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
import {
  joinPurchaseTexts,
  loadPercentText,
  purchaseText,
  rawText,
  sourceText,
  type PurchaseText,
} from './purchase-text';
import { describedReason, describedReasonSource } from './verdict-matrix';
import type { PopulationEntry } from './world-types';

export {
  GAME_APPROXIMATION_LABEL,
  type PurchaseLevel,
  type PurchaseLine,
  type PurchaseOverall,
  type PurchaseTopic,
} from './purchase-line';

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
  readonly level: PurchaseOverall;
  readonly lines: readonly PurchaseLine[];
}

/** Libellés affichés des niveaux. */
export const PURCHASE_LEVEL_LABELS: Readonly<Record<PurchaseLevel, string>> = {
  favorable: 'Favorable',
  precautions: 'Avec précautions',
  defavorable: 'Défavorable',
  information: 'À savoir',
};

function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function litersText(liters: number): PurchaseText {
  return purchaseText('liters', { value: frenchNumber(Math.round(liters * 10) / 10) });
}

const TANK = purchaseText('subject.tank');
const APPROXIMATION = purchaseText('source.approximation');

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
        purchaseLine(
          'volume-minimal',
          'defavorable',
          rawText(SPECIES_LABELS[species].singular),
          rawText(text),
          sourceText(source),
        ),
      );
    }
  }
  return lines;
}

/** Sources distinctes jointes par « ; ». */
function joinedSources(sources: readonly string[]): PurchaseText {
  return joinPurchaseTexts([...new Set(sources)].map(sourceText), 'join.semicolon');
}

/**
 * Capacité de la population entière, au plafond comme `canAdd` (le seuil qui refuse un ajout
 * dans le simulateur) : au-delà, défavorable ; sinon favorable. Chaque règle de besoin est citée.
 */
function capacityLine(tank: CapacityTank): PurchaseLine {
  const rules = tank.population.map(({ species }) => needRule(capacityProfile(species), 'plafond'));
  const ratio = populationLoad(tank, tank.population, 'plafond');
  const percent = Number.isFinite(ratio) ? loadPercentText(ratio) : purchaseText('percent.over');
  const need = litersText(populationNeedLiters(tank.population, 'plafond'));
  const head = purchaseText('capacity.head', { liters: litersText(tank.liters), need, percent });
  const text = joinPurchaseTexts(
    [head, ...rules.map((rule) => rawText(rule.text))],
    'join.semicolon',
  );
  const source = joinedSources(rules.map((rule) => sourceLabel(rule.field)));
  return purchaseLine('capacite', ratio > 1 ? 'defavorable' : 'favorable', TANK, text, source);
}

/** Espèces qui ne vivent pas dans le milieu choisi (classement du jeu). */
function habitatLines(plan: PurchasePlan, animals: readonly PopulationEntry[]): PurchaseLine[] {
  const text = purchaseText('habitat.wrong', {
    milieu: purchaseText(`milieu.${plan.environment}`),
  });
  return animals
    .filter(({ species }) => !livesIn(plan.environment, species))
    .map(({ species }) =>
      purchaseLine(
        'milieu',
        'defavorable',
        rawText(SPECIES_LABELS[species].singular),
        text,
        APPROXIMATION,
      ),
    );
}

/** Règle de groupe (#889) : effectif minimal de la fiche, ou « peut vivre seul ». */
function groupLine({ species, count }: PopulationEntry): PurchaseLine {
  const { singular, plural, feminine } = SPECIES_LABELS[species];
  const field = speciesSheet(species).minGroup;
  const min = field.value;
  const source = sourceText(sourceLabel(field));
  const subject = rawText(singular);
  const gender = feminine ? 'feminine' : 'masculine';
  if (min <= 1) {
    return purchaseLine(
      'groupe',
      'favorable',
      subject,
      purchaseText(`group.alone.${gender}`),
      source,
    );
  }
  const counted = purchaseText('group.counted', { count, name: count === 1 ? singular : plural });
  return count < min
    ? purchaseLine(
        'groupe',
        'precautions',
        subject,
        purchaseText(`group.small.${gender}`, { counted, min }),
        source,
      )
    : purchaseLine(
        'groupe',
        'favorable',
        subject,
        purchaseText('group.ok', { counted, min }),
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
      const subject = purchaseText('subject.pair', {
        first: SPECIES_LABELS[a].singular,
        second: SPECIES_LABELS[b].singular,
      });
      for (const reason of verdict(a, b).reasons) {
        const level = reason.level === 'incompatible' ? 'defavorable' : 'precautions';
        const text = describedReason(reason);
        lines.push(
          purchaseLine('compatibilite', level, subject, text, describedReasonSource(reason)),
        );
      }
    }
  }
  if (lines.length === 0 && animals.length > 1) {
    const text = purchaseText('compatibility.none');
    const subject = purchaseText('subject.species');
    lines.push(purchaseLine('compatibilite', 'favorable', subject, text, APPROXIMATION));
  }
  return lines;
}

/** Milieu de chaque plante, et les animaux envisagés qui la mangent. */
function plantLines(plan: PurchasePlan, animals: readonly PopulationEntry[]): PurchaseLine[] {
  const lines: PurchaseLine[] = [];
  for (const id of new Set(plan.plants)) {
    const plant = plantSpecies(id);
    const grows = plant.habitats.includes(plan.environment);
    const name = rawText(plant.name);
    lines.push(
      purchaseLine(
        'plante',
        grows ? 'favorable' : 'defavorable',
        name,
        purchaseText(grows ? 'plant.grows' : 'plant.wrongMilieu'),
        APPROXIMATION,
      ),
    );
    const eaters = animals.filter(({ species }) => plant.eatenBy.includes(species));
    if (eaters.length > 0) {
      const names = eaters.map(({ species }) => SPECIES_LABELS[species].plural).join(', ');
      const source = sourceText(publicReference(plantFieldSource(plant, 'eatenBy')));
      const text = purchaseText('plant.eaten', { names });
      lines.push(purchaseLine('plante', 'precautions', name, text, source));
    }
  }
  return lines;
}

/** Taille adulte et durée de vie de chaque espèce (à savoir avant d'acheter). */
function lifeLines({ species }: PopulationEntry): PurchaseLine[] {
  const sheet = speciesSheet(species);
  const name = rawText(SPECIES_LABELS[species].singular);
  const { min, max } = sheet.lifespan.value;
  const years =
    min === max
      ? purchaseText('life.years.one', { value: frenchNumber(min) })
      : purchaseText('life.years.range', { min: frenchNumber(min), max: frenchNumber(max) });
  const size = frenchNumber(sheet.adultSize.value);
  return [
    purchaseLine(
      'taille',
      'information',
      name,
      purchaseText('life.size', { size }),
      sourceText(sourceLabel(sheet.adultSize)),
    ),
    purchaseLine(
      'duree-de-vie',
      'information',
      name,
      purchaseText('life.span', { years }),
      sourceText(sourceLabel(sheet.lifespan)),
    ),
  ];
}

/**
 * Verdict « avant d'acheter » de `plan`, lignes dans l'ordre : volume minimal, capacité, milieu,
 * groupe, compatibilités, plantes, difficulté, entretien et matériel (#996), puis taille et
 * durée de vie. Sans animal, pas de ligne de
 * capacité ; sans rien du tout, aucune ligne et verdict favorable.
 *
 * @throws RangeError si une plante n'est pas du catalogue (`plantSpecies`).
 */
export function purchaseVerdict(plan: PurchasePlan): PurchaseVerdict {
  const animals = plannedAnimals(plan.animals);
  const liters = nonNegative(plan.liters);
  const tank: CapacityTank = { liters, milieuLiters: liters, population: animals };
  const lines = [
    ...minimalVolumeLines(tank),
    ...(animals.length > 0 ? [capacityLine(tank)] : []),
    ...habitatLines(plan, animals),
    ...animals.map(groupLine),
    ...compatibilityLines(animals),
    ...plantLines(plan, animals),
    ...(animals.length > 0 || plan.plants.length > 0
      ? careLines({ liters, environment: plan.environment, hasPlants: plan.plants.length > 0 })
      : []),
    ...animals.flatMap(lifeLines),
  ];
  return Object.freeze({ level: worstLevel(lines), lines: Object.freeze(lines) });
}
