import { createAquariumScene, paletteColor, type AquariumScene } from './aquarium-scene';
import { SPECIES, speciesVariants } from '../sim/species';
import { bubbleSourceFor } from '../sim/bubbles';
import { environmentDataWater, type Environment } from '../sim/environment';
import { BubbleLayer } from './bubble-layer';
import { AlertHighlightLayer } from './alert-highlight-layer';
import { AlgaeLayer } from './algae-layer';
import { FoulingLayer } from './fouling-layer';
import { CatappaLayer } from './catappa-layer';
import { FeederLayer } from './feeder-layer';
import { DecorLayer } from './decor-layer';
import type { EffectLayer, SceneLayer } from './effect-layer';
import { CurrentIndicatorLayer } from './current-indicator-layer';
import { GlassTapLayer } from './glass-tap-layer';
import { FloatingLeafLayer } from './floating-leaf-layer';
import { FishLayer, MAX_FISH_PER_SPECIES } from './fish-layer';
import { EggLayer } from './egg-layer';
import { ExuviaLayer } from './exuvia-layer';
import { BubbleNestLayer } from './bubble-nest-layer';
import type { BubbleNest } from '../sim/bubble-nest';
import type { Egg } from '../sim/eggs';
import type { FoodPellet } from '../sim/food';
import type { Exuvia } from '../sim/shrimp-molt';
import type { GlassTapState } from '../sim/glass-tap';
import type { SurfaceRipple } from '../sim/surface-ripples';
import { sandPuffTone } from '../sim/sand-puffs';
import type { Fish } from '../sim/swimmer';
import { FoodLayer } from './food-layer';
import { LilyPadLayer } from './lily-pad-layer';
import { plantOutlineColor } from './plant-outline';
import { RainLayer } from './rain-layer';
import { RoomLayer } from './room-layer';
import { SurfaceRippleLayer } from './surface-ripple-layer';
import { SurfaceGapeLayer } from './surface-gape-layer';
import { AxolotlGulpLayer } from './axolotl-gulp-layer';
import { FrogOutlineLayer } from './frog-outline-layer';
import { FrogThroatLayer } from './frog-throat-layer';
import { SandPuffLayer } from './sand-puff-layer';
import { ShrimpGrazeLayer } from './shrimp-graze-layer';
import { writeBehaviorFrame, type BehaviorFrame, type WritableBehaviorFrame } from './fish-pose';
import { WaterLightLayer } from './water-light';
import { LightRaysLayer, LIGHT_RAY_ENVIRONMENTS } from './light-rays-layer';

/** Aucun animal (pattes du broutage sans temps des gestes). */
const NO_FISH: readonly Fish[] = [];
/** Ce que pose `AquariumView.updateGround` : granulés, œufs et exuvies du monde au temps `time`. */
export interface GroundFrame {
  readonly food: readonly FoodPellet[];
  readonly eggs: readonly Egg[] | undefined;
  /** Durée d'incubation des œufs (teinte des œufs mûrs). */
  readonly hatchTime: number;
  readonly exuviae: readonly Exuvia[] | undefined;
  readonly time: number;
  /** Dernier tapotement sur la vitre (#905) ; absent : aucune onde. */
  readonly glassTap?: GlassTapState;
  /** Nid de bulles du gourami (#907) ; absent : aucun. */
  readonly bubbleNest?: BubbleNest;
  /** Ronds à la surface (#1326) ; absents : aucun. */
  readonly surfaceRipples?: readonly SurfaceRipple[];
}

/**
 * Scène statique d'un environnement et toutes les couches de `AquariumView` (#698), créées
 * dans un ordre fixe : décor, pièce, nourriture, œufs, algues, voile et repères d'alerte
 * d'abord, puis la scène, les poissons et les effets. Les identifiants de Three.js suivent
 * cet ordre et départagent le tri des objets opaques : le changer peut changer le rendu.
 */
export class ViewLayers {
  /** Décor du monde (rochers), fixé par `setDecor`. */
  readonly decor = new DecorLayer();
  /** Pièce autour du bac (#187), masquée par défaut. */
  readonly room = new RoomLayer();
  /** Granulés de nourriture (issue #67), posés par `updateGround`. */
  readonly food = new FoodLayer();
  /** Œufs des corydoras (issue #478) : masqués tant qu'il n'y en a aucun. */
  readonly eggs = new EggLayer();
  /** Plaques d'algues sur les vitres (issue #476). */
  readonly algae = new AlgaeLayer();
  readonly fouling = new FoulingLayer();
  /** Repères des animaux désignés par une alerte (#483), masqués par défaut. */
  readonly alertHighlight = new AlertHighlightLayer();
  readonly world: AquariumScene;
  /**
   * Une couche par apparence de chaque espèce de `SPECIES` (`speciesVariants`), dans l'ordre
   * de déclaration (aucun champ par espèce).
   */
  readonly fish: readonly FishLayer[];
  /** Bulles du diffuseur (ADR 0017), selon la graine fixée par `setDecor`. */
  readonly bubbles: BubbleLayer;
  /** Caustiques sur le sable et reflet de surface (ADR 0017). */
  readonly waterLight: WaterLightLayer;
  /** Rayons de lumière dans l'eau (issue #567, ADR 0134). */
  readonly lightRays: LightRaysLayer;
  /** Nénuphars (issue #103), tirés de la graine fixée par `setDecor`. */
  readonly lilyPads: LilyPadLayer;
  /** Pluie (issue #106), possible dans un environnement qui en a (`Environment.rain`). */
  readonly rain: RainLayer;
  /** Feuilles mortes flottantes (issue #107), dans un environnement qui en a. */
  readonly floatingLeaves: FloatingLeafLayer;
  /** Repère du sens du courant (issue #460), masqué courant coupé. */
  readonly current: CurrentIndicatorLayer;
  /** Feuilles de catappa sur le sol (issue #239). */
  readonly catappa: CatappaLayer;
  /** Distributeur de nourriture automatique, sur le bord du bac (issue #583). */
  readonly feeder: FeederLayer;
  /**
   * Effets animés au contrat commun `EffectLayer` (issue #125) : bulles, pluie, feuilles
   * mortes, puis repère du courant.
   */
  readonly effects: readonly EffectLayer[];
  /**
   * Exuvies des crevettes (#859) : créées en dernier, ajoutées en dernier à la scène, pour que les
   * identifiants des couches antérieures, et donc le tri des objets opaques, ne changent pas.
   */
  readonly exuviae: ExuviaLayer;
  /** Onde du tapotement sur la vitre (#905) : créée et ajoutée après les exuvies, même raison. */
  readonly glassTap: GlassTapLayer;
  /** Nid de bulles du gourami (#907) : créé et ajouté après l'onde, même raison. */
  readonly bubbleNest: BubbleNestLayer;
  /** Ronds à la surface (#1326) : créés et ajoutés après le nid, même raison. */
  readonly surfaceRipples: SurfaceRippleLayer;
  /** Nuages de sable des corydoras qui fouillent (#1364) : créés et ajoutés en dernier. */
  readonly sandPuffs: SandPuffLayer;
  /** Pattes des crevettes cerises qui broutent (#1365) : créées et ajoutées en dernier. */
  readonly shrimpGraze: ShrimpGrazeLayer;
  /** Bouches des koïs et poissons rouges qui gobent en surface (#1366) : ajoutées en dernier. */
  readonly surfaceGape: SurfaceGapeLayer;
  /** Bouffées d'air des axolotls (bouche ouverte, bulles des branchies, #1378) et pastilles aspirées (#1395) : en dernier. */
  readonly axolotlGulp: AxolotlGulpLayer;
  /** Gorges des grenouilles qui battent au repos (#1379) : ajoutées en dernier. */
  readonly frogThroat: FrogThroatLayer;
  /** Contour sombre des sonneurs (#144) : créé et ajouté en dernier. */
  readonly frogOutline: FrogOutlineLayer;
  /** Contexte des gestes complété de la surface de l'eau (#1366), réécrit par `updateFish`. */
  private readonly fishFrame: WritableBehaviorFrame;
  /** Toutes les couches, dans l'ordre d'ajout à la scène (et de libération). */
  readonly all: readonly SceneLayer[];

  constructor(environment: Environment | undefined) {
    this.world = createAquariumScene(environment);
    const { dimensions, environment: env } = this.world;
    this.decor.setPlantOutline(plantOutlineColor(env));
    const water = environmentDataWater(env);
    this.fish = Object.values(SPECIES).flatMap((species) =>
      speciesVariants(species).map(
        (_, index) => new FishLayer(species, MAX_FISH_PER_SPECIES, index),
      ),
    );
    // Bulles et diffuseur : seulement dans un environnement qui en a (bac tropical). Masquées,
    // elles ne sont pas posées (`updateVisibleEffects`).
    // Diffuseur à l'échelle du bac (issue #171), comme les bulles de la simulation.
    this.bubbles = new BubbleLayer(bubbleSourceFor(dimensions), water);
    this.bubbles.object.visible = env.bubbles;
    this.waterLight = new WaterLightLayer(dimensions, env.caustics, water.maxY);
    this.lightRays = new LightRaysLayer(
      dimensions,
      LIGHT_RAY_ENVIRONMENTS.includes(env.id),
      water.maxY,
    );
    this.lilyPads = new LilyPadLayer(dimensions, water.maxY);
    this.rain = new RainLayer(water);
    this.floatingLeaves = new FloatingLeafLayer(water);
    this.floatingLeaves.object.visible = env.floatingLeaves;
    this.current = new CurrentIndicatorLayer(water);
    this.effects = [this.bubbles, this.rain, this.floatingLeaves, this.current];
    this.catappa = new CatappaLayer(water);
    this.feeder = new FeederLayer(dimensions);
    this.exuviae = new ExuviaLayer();
    this.glassTap = new GlassTapLayer(water);
    this.bubbleNest = new BubbleNestLayer(water);
    this.surfaceRipples = new SurfaceRippleLayer(water);
    const sandTone = sandPuffTone(env);
    this.sandPuffs = new SandPuffLayer(water, sandTone === null ? null : paletteColor(sandTone));
    this.shrimpGraze = new ShrimpGrazeLayer();
    this.surfaceGape = new SurfaceGapeLayer(water.maxY);
    this.axolotlGulp = new AxolotlGulpLayer(water.maxY);
    this.frogThroat = new FrogThroatLayer(water.maxY);
    this.frogOutline = new FrogOutlineLayer(
      this.fish.find((layer) => layer.species.id === 'grenouille')!,
    );
    this.fishFrame = { time: 0, landedFood: false, motion: 1, surfaceY: water.maxY };
    this.all = this.sceneOrder();
    for (const layer of this.all) {
      this.world.scene.add(layer.object);
    }
  }

  /** Couches dans l'ordre d'ajout à la scène. */
  private sceneOrder(): readonly SceneLayer[] {
    return [
      ...this.fish,
      this.decor,
      this.bubbles,
      this.food,
      this.eggs,
      this.waterLight,
      this.lightRays,
      this.lilyPads,
      this.rain,
      this.floatingLeaves,
      this.current,
      this.catappa,
      this.feeder,
      this.algae,
      this.fouling,
      this.alertHighlight,
      this.room,
      this.exuviae,
      this.glassTap,
      this.bubbleNest,
      this.surfaceRipples,
      this.sandPuffs,
      this.shrimpGraze,
      this.surfaceGape,
      this.axolotlGulp,
      this.frogThroat,
      this.frogOutline,
    ];
  }

  /** Décor du monde, ses coraux et ses anémones, et l'ombre de ses rochers sur le sable (#1455). */
  setDecorItems(...decor: Parameters<DecorLayer['setDecor']>): void {
    this.decor.setDecor(...decor);
    this.waterLight.rockShade.setDecor(decor[0]);
  }

  /** Aperçu du glissement : l'élément `index` et son ombre en (`x`, `z`), sans reconstruction. */
  moveDecorItem(index: number, x: number, z: number): void {
    this.decor.moveItem(index, x, z);
    this.waterLight.rockShade.moveItem(index, x, z);
  }

  /** Image de la chute : la base de l'élément `index` en (`x`, `y`, `z`), son ombre dessous. */
  placeDecorItem(index: number, x: number, y: number, z: number): void {
    this.decor.placeItem(index, x, y, z);
    this.waterLight.rockShade.moveItem(index, x, z);
  }

  /** Affiche ou masque le décor, l'ombre de ses rochers et les nénuphars. */
  setDecorVisible(visible: boolean): void {
    this.decor.object.visible = visible;
    this.waterLight.rockShade.setVisible(visible);
    this.lilyPads.object.visible = visible;
  }

  /** Contourne l'animal `id` dans sa couche de poissons (#919) ; `null` : aucun contour. */
  setFishOutline(id: number | null): void {
    for (const layer of this.fish) {
      layer.setOutline(id);
    }
  }

  /**
   * Luminosité des couleurs plates (poissons, effets, granulés, œufs, feuilles, distributeur,
   * algues et voile, ADR 0019).
   */
  setFlatBrightness(brightness: number): void {
    for (const layer of this.fish) {
      layer.setBrightness(brightness);
    }
    for (const layer of this.effects) {
      layer.setBrightness(brightness);
    }
    this.food.setBrightness(brightness);
    this.eggs.setBrightness(brightness);
    this.exuviae.setBrightness(brightness);
    this.catappa.setBrightness(brightness);
    this.feeder.setBrightness(brightness);
    this.algae.setBrightness(brightness);
    this.fouling.setBrightness(brightness);
    this.glassTap.setBrightness(brightness);
    this.bubbleNest.setBrightness(brightness);
    this.surfaceRipples.setBrightness(brightness);
    this.sandPuffs.setBrightness(brightness);
    this.shrimpGraze.setBrightness(brightness);
    this.surfaceGape.setBrightness(brightness);
    this.axolotlGulp.setBrightness(brightness);
    this.frogThroat.setBrightness(brightness);
  }

  /**
   * Poissons interpolés avec `alpha` (corps, #582, après les vivants), puis nuages de sable de
   * la fouille (#1364), pattes des crevettes qui broutent (#1365) et bouches des koïs qui gobent
   * en surface (#1366, d'après `behavior.surfaceRipples`) au temps des gestes de
   * `behavior` ; sans `behavior`, ni nuage ni patte.
   */
  updateFish(
    entities: readonly Fish[],
    alpha: number,
    seed: number,
    behavior: BehaviorFrame | null,
    dead: readonly Fish[] | undefined,
  ): void {
    // Surface de l'eau ajoutée au contexte : gobées en surface (#1366). Aucune allocation.
    const frame =
      behavior === null
        ? null
        : writeBehaviorFrame(this.fishFrame, behavior, behavior.motion, this.surfaceGape.surfaceY);
    for (const layer of this.fish) {
      layer.update(entities, alpha, seed, frame, dead);
    }
    this.frogOutline.update();
    this.sandPuffs.update(entities, seed, behavior?.time ?? 0, behavior?.landedFood ?? false);
    this.shrimpGraze.update(behavior === null ? NO_FISH : entities, seed, behavior?.time ?? 0);
    this.surfaceGape.update(behavior === null ? NO_FISH : entities, alpha, seed, frame);
    this.axolotlGulp.update(behavior === null ? NO_FISH : entities, alpha, seed, frame);
    this.frogThroat.update(behavior === null ? NO_FISH : entities, alpha, seed, frame);
  }

  /**
   * Couches posées d'après le monde : granulés, œufs, exuvies, onde du tapotement (#905), nid de
   * bulles (#907), ronds à la surface (#1326).
   */
  updateGround(ground: GroundFrame): void {
    this.food.update(ground.food);
    this.eggs.update(ground.eggs, ground.hatchTime);
    this.exuviae.update(ground.exuviae, ground.time);
    this.glassTap.update(ground.glassTap, ground.time);
    this.bubbleNest.update(ground.bubbleNest, ground.time);
    this.surfaceRipples.update(ground.surfaceRipples, ground.time);
  }

  /**
   * « Réduire les mouvements » (#406) : indicateur de courant figé, ronds à la surface (#1326),
   * nuages de sable (#1364), pattes des crevettes qui broutent (#1365) et bouches qui gobent en
   * surface (#1366) coupés ; `false` les rétablit.
   */
  setStill(still: boolean): void {
    this.current.setStill(still);
    this.surfaceRipples.setEnabled(!still);
    this.sandPuffs.setEnabled(!still);
    this.shrimpGraze.setEnabled(!still);
    this.surfaceGape.setEnabled(!still);
    this.axolotlGulp.setEnabled(!still);
    this.frogThroat.setEnabled(!still);
  }

  /** Taille de la surface de rendu (pixels) des couches dont les traits en dépendent. */
  setResolution(width: number, height: number): void {
    this.decor.setResolution(width, height);
    this.room.setResolution(width, height);
    this.lilyPads.setResolution(width, height);
    this.floatingLeaves.setResolution(width, height);
    this.frogOutline.setResolution(width, height);
  }

  /** Échelle des points (bulles, granulés) : 1 en pixel art, un pixel de scène sans filtre. */
  setPointScale(scale: number): void {
    this.bubbles.setPointScale(scale);
    this.food.setPointScale(scale);
  }

  /** Libère toutes les couches, puis la scène. */
  dispose(): void {
    for (const layer of this.all) {
      layer.dispose();
    }
    this.world.dispose();
  }
}
