import { algaeGrowth, cachedAlgaePatches, hasAlgae, lightingOf, stepAlgaeInPlace } from './algae';
import { algaeCompetitionFactor, strongPlantCapacity } from './algae-competition';
import { speciesBehavior } from './behaviors';
import { catappaActive } from './catappa';
import { stepDecorWaterInPlace } from './decor-water';
import { ichStress, stepIchInPlace } from './disease';
import { stepDropsyInPlace } from './dropsy';
import { environmentWater } from './environment';
import { finRotCauses, stepFinRotInPlace } from './fin-rot';
import { addDecayedFoodInPlace, addEatenFoodInPlace, PELLET_FOOD_MG } from './food-decay';
import { grazeAlgaeInPlace } from './grazing';
import { stepFungusInPlace } from './fungus';
import { deadLoad } from './mortality';
import { grazePlantsInPlace } from './plant-grazing';
import { peckCoarseInPlace, peckInPlace, pecksDuring, touchesRock } from './rock-graze';
import { rockSpotOf } from './rock-graze-holds';
import {
  hasPlantGrowth,
  plantLightFactor,
  stepPlantGrowthInPlace,
  type MutablePlantGrowth,
  type PlantGrowthConditions,
} from './plant-growth';
import {
  absorbNitrogenInPlace,
  nitrogenGrowthFactor,
  phAfterUptake,
  plantUptakeCapacity,
} from './plant-uptake';
import { plantGrowthFactor } from './side-effects';
import { stepPondSeasonInPlace } from './pond-season';
import { SPECIES, type SpeciesDefinition, type SpeciesId } from './species';
import {
  addFoodDirtInPlace,
  DECAYED_FOOD_DIRT_FACTOR,
  stepSpongeDirtInPlace,
} from './sponge-clogging';
import { ichProtected, medicationProtects, stepTreatmentInPlace } from './treatment';
import { stepVelvetInPlace } from './velvet';
import {
  AMMONIA_PER_LOAD_LITER,
  MAX_CONCENTRATIONS,
  RESTING_AMMONIA_PER_LOAD_LITER,
  stepWaterInPlace,
  targetTemperature,
  waterLiters,
  waterLoad,
  type MutableWaterState,
} from './water';
import { freshPh } from './water-ph';
import { waterQuality } from './water-quality';
import { stepWellbeingInPlace } from './wellbeing';
import { stepGlassTapInPlace } from './world-glass-tap';
import { forgetNoveltyInPlace } from './world-novelty';
import { stepBubbleNestInPlace } from './world-bubble-nest';
import type { Entity, Mutable, MutableWorld } from './world-types';

/**
 * Étapes « vivantes » du pas de simulation (`stepInPlace`, `sim/world.ts`, lot 2 du chantier
 * #686) : eau, algues, plantes, maladies et santé, appelées après la nage et les repas, dans
 * l'ordre décrit par `docs/ARCHITECTURE.md` (« Pas de simulation »). Aucune n'alloue par pas ;
 * chacune ne lit que le monde et ce qu'on lui passe. Ces étapes sont en pause en mode décor.
 */

/**
 * Eau (issues #206, #638 et #798) : l'ammoniaque de la nourriture du pas, pourrie (`decayed`)
 * et mangée (`eaten`, masses du pas, `sim/food-decay.ts`), et celle des corps en décomposition
 * entrent dans l'eau avant le pas d'eau, donc ne sont converties qu'au pas suivant, comme
 * celle produite au repos ; puis le pas d'eau, sans hasard, après les poissons (ne change rien
 * à leur nage).
 */
export function stepWaterStageInPlace(
  world: MutableWorld,
  dt: number,
  decayed: number,
  eaten: number,
): void {
  const water = world.water as MutableWaterState;
  const liters = waterLiters(environmentWater(world));
  if (decayed > 0) {
    addDecayedFoodInPlace(water, decayed, liters);
  }
  if (eaten > 0) {
    addEatenFoodInPlace(water, eaten, liters);
  }
  stepLivingWaterInPlace(world, dt, liters);
}

/**
 * Eau, algues et plantes du pas fin (`stepLifeInPlace`, `sim/world.ts`), puis éponge du filtre
 * (`stepSpongeStageInPlace`), avec la nourriture du pas, pourrie (`decayed`) et mangée
 * (`eaten`), en masses.
 */
export function stepWaterLifeInPlace(
  world: MutableWorld,
  dt: number,
  decayed: number,
  eaten: number,
): void {
  stepWaterStageInPlace(world, dt, decayed, eaten);
  stepAlgaeStageInPlace(world, dt);
  peckRocksInPlace(world, dt);
  stepPlantsStageInPlace(world, dt);
  stepSpongeStageInPlace(world, dt, PELLET_FOOD_MG * (eaten + DECAYED_FOOD_DIRT_FACTOR * decayed));
}

/**
 * Éponge du filtre (#1163, `sim/sponge-clogging.ts`) : encrassée par `foodMg` mg de nourriture
 * du pas, puis par la charge des habitants (vivants et corps) pendant `dt`, dans `liters` litres
 * (défaut : ceux du bac). Appelée en fin des étapes de l'eau, au pas fin comme à gros pas : la
 * conversion de l'azote du pas suivant lit l'encrassement de fin de pas, et le champ
 * `spongeDirt`, ajouté au premier pas, vient après ceux que les étapes précédentes posent
 * (ordre du texte des sauvegardes, `readWater`).
 */
export function stepSpongeStageInPlace(
  world: MutableWorld,
  dt: number,
  foodMg: number,
  liters?: number,
): void {
  const water = world.water as MutableWaterState;
  const volume = liters ?? waterLiters(environmentWater(world));
  addFoodDirtInPlace(water, foodMg, volume);
  stepSpongeDirtInPlace(water, dt, waterLoad(world.entities) + deadLoad(world.dead), volume);
}

/**
 * Pas d'eau des habitants dans `liters` litres (issue #799) : saison du bassin
 * (`stepPondSeasonInPlace`, #858), corps en décomposition, puis
 * `stepWaterInPlace` (part au repos, filtre, température, pH), puis l'effet du décor sur
 * l'eau (`sim/decor-water.ts`). Partagé par le pas fin
 * (`stepWaterStageInPlace`) et l'avance à gros pas (`sim/ecosystem-step.ts`), qui peut imposer
 * un volume.
 */
export function stepLivingWaterInPlace(world: MutableWorld, dt: number, liters: number): void {
  // Saisons du bassin (#858) : température ambiante du jour, appétit des poissons transis.
  stepPondSeasonInPlace(world, dt);
  const water = world.water as MutableWaterState;
  const bodies = deadLoad(world.dead);
  if (bodies > 0) {
    addBodyDecayInPlace(water, bodies, liters, dt);
  }
  stepWaterInPlace(
    water,
    dt,
    waterLoad(world.entities) + bodies,
    liters,
    targetTemperature(world.water, world.environment),
  );
  // Roches calcaires et bois flotté (issue #733), après le pH du pas d'eau.
  stepDecorWaterInPlace(water, world.decor, world.environment, liters, dt);
}

/**
 * Corps en décomposition (issue #582) : un corps ne mange pas, mais pourrit au rythme d'avant
 * l'issue #798. Sa charge (`deadLoad`) passe par `stepWaterInPlace` pour la part « au repos »
 * (`RESTING_AMMONIA_PER_LOAD_LITER`) et le pH ; le reste de `AMMONIA_PER_LOAD_LITER` est
 * ajouté ici, plafonné à `MAX_CONCENTRATIONS.ammonia`.
 */
function addBodyDecayInPlace(
  water: MutableWaterState,
  bodies: number,
  liters: number,
  dt: number,
): void {
  const rest = AMMONIA_PER_LOAD_LITER - RESTING_AMMONIA_PER_LOAD_LITER;
  water.ammonia = Math.min(
    MAX_CONCENTRATIONS.ammonia,
    water.ammonia + ((rest * bodies) / liters) * dt,
  );
}

/**
 * Algues (issue #476) : sans hasard, sur les nitrates de fin de pas ; sans pousse (éclairage
 * normal, eau propre), rien n'est calculé ni écrit. Les plantes rapides et flottantes dans
 * `liters` litres (défaut : ceux du bac) freinent leur pousse (#948,
 * `sim/algae-competition.ts`). Puis les brouteurs les mangent (#833, `sim/grazing.ts`) ; sans
 * algues, rien n'est calculé.
 */
export function stepAlgaeStageInPlace(world: MutableWorld, dt: number, liters?: number): void {
  if (!hasAlgae(world.environment)) {
    return;
  }
  const water = world.water as MutableWaterState;
  if (algaeGrowth(lightingOf(water), water.nitrate) > 0) {
    // Boîte d'eau calculée une seule fois par pas (#950), aussi pour les litres par défaut.
    const box = environmentWater(world);
    const competition = algaeCompetitionFactor(
      strongPlantCapacity(world.decor, water.plantGrowth, box.maxY, liters ?? waterLiters(box)),
    );
    stepAlgaeInPlace(water, dt, cachedAlgaePatches(world.seed, box), competition);
  }
  if (water.algae !== undefined) {
    grazeAlgaeInPlace(water, world.entities as Mutable<Entity>[], dt);
  }
}

/**
 * Coups de bec du pas (#1394) : chaque animal posé contre une roche (`rockSpotOf`, noté par la
 * nage du même pas), museau au contact, mange une bouchée d'algues à chaque coup de bec.
 */
function peckRocksInPlace(world: MutableWorld, dt: number): void {
  if (world.water.algae === undefined) {
    return;
  }
  const water = world.water as MutableWaterState;
  for (const animal of world.entities as Mutable<Entity>[]) {
    const spot = rockSpotOf(animal);
    if (spot !== null && pecksDuring(world.time, dt, animal.id) && touchesRock(animal, spot)) {
      peckInPlace(water, animal);
    }
  }
}

/**
 * Picorage des roches à gros pas (#1394, `sim/ecosystem-step.ts`), sans nage : les espèces qui
 * picorent mangent à leur rythme moyen, si le décor a une roche.
 */
export function grazeRocksCoarseInPlace(world: MutableWorld, dt: number): void {
  if (world.water.algae === undefined || !world.decor.some((item) => item.kind === 'rock')) {
    return;
  }
  const water = world.water as MutableWaterState;
  for (const animal of world.entities as Mutable<Entity>[]) {
    if (speciesBehavior(animal.species)?.kind === 'picorage') {
      peckCoarseInPlace(water, animal, dt);
    }
  }
}

/**
 * Plantes (issues #477 et #821) : elles absorbent l'azote dans `liters` litres (défaut : ceux
 * du bac), l'ammonium d'abord, selon leur masse et la lumière (`sim/plant-uptake.ts`), sur
 * l'eau de fin de pas, avant les algues du pas suivant ; puis les plantes à tige poussent sans
 * hasard, jusqu'à la surface, ralenties par le sel (effet secondaire, #549), un éclairage
 * court (lampe, #584) et le manque d'azote (#821), chaque espèce selon son besoin de lumière
 * (#948, `sim/plant-light.ts`) ; enfin les animaux qui les mangent les grignotent (#948).
 */
export function stepPlantsStageInPlace(world: MutableWorld, dt: number, liters?: number): void {
  if (!hasPlantGrowth(world.environment)) {
    return;
  }
  const water = world.water as MutableWaterState;
  const box = environmentWater(world);
  const surface = box.maxY;
  const light = plantLightFactor(lightingOf(water));
  const absorbed = absorbNitrogenInPlace(
    water,
    plantUptakeCapacity(world.decor, water.plantGrowth, surface, light),
    liters ?? waterLiters(box),
    dt,
  );
  water.ph = phAfterUptake(water.ph, absorbed, freshPh(world.environment));
  const growth = stepPlantGrowthInPlace(
    water.plantGrowth as MutablePlantGrowth | undefined,
    world.decor,
    dt,
    surface,
    growthConditions(plantGrowthFactor(water) * light * nitrogenGrowthFactor(water), light),
  );
  if (growth !== undefined && water.plantGrowth === undefined) {
    water.plantGrowth = growth;
  }
  // Plantes mangées (#948) : après la pousse du pas ; une pousse rongée à zéro est retirée.
  grazePlantsInPlace(growth, world.decor, world.entities, dt, surface);
}

/** Conditions de pousse réutilisées d'un pas à l'autre (#950) : aucune allocation par pas. */
const GROWTH_CONDITIONS = { factor: 1, light: 1 };

/** `GROWTH_CONDITIONS` remplies de `factor` et `light` (objet partagé, lu aussitôt). */
function growthConditions(factor: number, light: number): PlantGrowthConditions {
  GROWTH_CONDITIONS.factor = factor;
  GROWTH_CONDITIONS.light = light;
  return GROWTH_CONDITIONS;
}

/**
 * Maladies, sur l'eau de fin de pas, dans cet ordre (chacune tire sur `seed` et `tick`, sans
 * toucher aux générateurs des poissons ; aucun tirage pour un bac sain) :
 * 1. points blancs (#360) : un traitement efficace (#361) empêche toute nouvelle infection ;
 * 2. velours (#532) : même stress, contagion lente, reculé par le médicament ;
 * 3. champignons (#548) : seulement sur un animal blessé ou affaibli, jamais spontanés ;
 * 4. dégradation du traitement dans l'eau ;
 * 5. pourriture des nageoires (#485) : tirage d'apparition seulement en eau chargée ;
 * 6. hydropisie (#565) : tirage seulement pour un animal affaibli en eau chargée.
 * Le médicament est lu sur l'eau du début de l'étape, avant sa dégradation.
 */
export function stepDiseasesInPlace(world: MutableWorld, dt: number): void {
  const fishes = world.entities as Mutable<Entity>[];
  const { environment, seed, tick } = world;
  const stress = ichStress(world.water, environment);
  stepIchInPlace(fishes, dt, stress, environment, seed, tick, ichProtected(world.water));
  stepVelvetInPlace(fishes, dt, stress, environment, seed, tick, medicationProtects(world.water));
  stepFungusInPlace(
    fishes,
    dt,
    environment,
    seed,
    tick,
    medicationProtects(world.water),
    finRotCauses(world.water) === 0,
  );
  stepTreatmentInPlace(world.water as MutableWaterState, fishes, dt);
  stepFinRotInPlace(fishes, dt, finRotCauses(world.water), world);
  stepDropsyInPlace(fishes, dt, finRotCauses(world.water), world);
}

/**
 * Santé (issue #208) : sur la faim de fin de pas (après les repas) et l'eau du pas (pH
 * compris, issue #236), sans hasard, puis stress des tapotements sur la vitre (#905) ; à
 * santé pleine, la nage reste exactement celle d’avant.
 */
export function stepHealthStageInPlace(world: MutableWorld, dt: number): void {
  stepWellbeingInPlace(
    world.entities as Mutable<Entity>[],
    dt,
    waterQuality(world.water, world.environment) === 'mauvaise',
    speciesById,
    world.water.ph,
    catappaActive(world.water.catappa),
  );
  // Tapotements répétés sur la vitre (issue #905) : sans tapotement, aucun effet.
  stepGlassTapInPlace(world, dt);
  // Curiosité d'une pose (issue #908) : retirée quand elle n'agit plus.
  forgetNoveltyInPlace(world);
  // Nid de bulles du gourami (issue #907), sur la faim et la santé de fin de pas.
  stepBubbleNestInPlace(world, dt);
}

function speciesById(species: SpeciesId): SpeciesDefinition {
  return SPECIES[species];
}
