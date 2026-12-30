import { algaeCoverage, lightingOf, sampleAlgae, setLightingInPlace } from './algae';
import { catappaStrength } from './catappa';
import { bubbleNestState, type BubbleNestState, type NestGoal } from './bubble-nest';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { MAX_DECOR_ITEMS, setDecorInPlace } from './decor-edit';
import { MAX_EGGS } from './eggs';
import { isIchAge, isIchContagious } from './disease';
import { filterMaturityPercent, startFilterCyclingInPlace } from './filter-maturation';
import { spongeDirt } from './filter-rinse';
import { countAlgaeVisible, countIch, countPlants } from './scenario-fact-counts';
import type { MaintenanceLogEntry, MaintenanceTask } from './maintenance';
import { cloneWorld, createDefaultWorld, worldCurrentLevel } from './world';
import { setHeaterInPlace, targetTemperature, type MutableWaterState } from './water';
import { NO_QUARANTINE_FACTS, type QuarantineFacts } from './quarantine';
import { careConditionMet, careUnreachable, isCareCondition } from './scenario-care-conditions';
import { countFinRotVisible } from './scenario-fin-rot';
import { countVelvetVisible } from './scenario-velvet';
import { countFungusVisible } from './scenario-fungus';
import { countDropsyVisible } from './scenario-dropsy';
import { countFrySaved } from './scenario-fry';
import { applyStartAnimalsInPlace } from './scenario-start-animals';
import { scatterLeftoversInPlace } from './scenario-leftovers';
import { noteQuarantine } from './scenario-quarantine-days';
import { noteRegulatorDoses } from './scenario-ph-regulator';
import { NO_GLASS_TAPS, noteGlassTaps } from './scenario-glass-tap';
import { countColonyShrimp } from './scenario-shrimp-colony';
import { countSludge } from './scenario-sludge';
import { countScavengers } from './scenario-scavengers';
import { countAnemoneGuests } from './scenario-anemone-guests';
import { nightRestFacts, type NightRestCondition } from './scenario-night-rest';
import {
  transferFacts,
  transferWater,
  type TransferCondition,
  type TransferFacts,
} from './scenario-transfer';
import {
  grazerBalanceFacts,
  withFragilePlant,
  type GrazerBalanceCondition,
  type GrazerBalanceFacts,
} from './scenario-grazer-balance';
import type { PlantSpeciesId } from './plant-species';
import type { LightingBalanceCondition } from './scenario-lighting-balance';
import {
  feederRationsFacts,
  type FeederRationsCondition,
  type FeederRationsFacts,
} from './scenario-feeder-rations';
import {
  applyStartHardnessInPlace,
  hardnessFacts,
  type HardnessCompatibleCondition,
  type HardnessFacts,
} from './scenario-hardness';
import type { NitrateAlgaeCondition } from './scenario-nitrate-algae';
import { schoolFacts, type SchoolCompleteCondition, type SchoolFacts } from './scenario-school';
import {
  neighbourFacts,
  type NeighbourFacts,
  type NeighboursCompatibleCondition,
} from './scenario-neighbours';
import {
  deficiencyFacts,
  type DeficiencyAtMostCondition,
  type DeficiencyFacts,
} from './scenario-deficiency';
import {
  capacityFacts,
  type CapacityFacts,
  type CapacityRespectedCondition,
} from './scenario-capacity';
import type { SpongeRinseCondition } from './scenario-sponge-rinse';
import { applyStartTapWaterInPlace } from './scenario-tap-water';
import { placeStartDayInPlace } from './scenario-start-season';
import type { SpeciesId } from './species';
import type { CurrentLevel } from './water-current';
import { MAX_CONCENTRATIONS } from './water-units';
import type { MutableWorld, World } from './world-types';
import type { EnvironmentId } from './environment';
import { applySpeciesCountsInPlace, type SpeciesCountRequest } from './species-counts';
import type { ScenarioLevel } from './scenario-level';
import { countOutOf, MAX_SCENARIO_DAYS } from './scenario-bounds';
import { isWaterCondition, waterConditionMet, waterUnreachable } from './scenario-water-conditions';
import { waterHardness } from './water-hardness';

/**
 * Scénarios guidés pour la classe (issue #1117, ADR 0214, `docs/EDITION-GRAND-PUBLIC.md` § 2) :
 * un bac de départ, des consignes ordonnées, et pour chacune une **condition** décrite en données
 * et évaluée sur un instantané du bac. Pas de script : une condition est une fonction pure de
 * l'instantané et du point de départ du scénario. Même principe que le parcours « Mon premier
 * aquarium » (`sim/first-tank-path.ts`, ADR 0119) : sans hasard ni horloge, le monde n'est jamais
 * modifié.
 *
 * Différence avec le parcours : les consignes se valident **dans l'ordre** (on observe
 * l'ammoniaque avant les nitrites), et une consigne faite le reste.
 *
 * Les scénarios proposés et leur ordre d'affichage : `sim/classroom-scenarios.ts`.
 */

/** Composé azoté mesuré par une condition. */
export type ScenarioCompound = keyof typeof MAX_CONCENTRATIONS;

/** Composés azotés, dans l'ordre du cycle de l'azote. */
const SCENARIO_COMPOUNDS: readonly ScenarioCompound[] = ['ammonia', 'nitrite', 'nitrate'];

/** Condition de réussite d'une consigne, en données. */
export type ScenarioCondition =
  /** Au moins `count` animaux dans le bac. */
  | { readonly kind: 'animals-at-least'; readonly count: number }
  /** Des granulés déposés depuis le début du scénario, avec au moins un animal. */
  | { readonly kind: 'fed' }
  /** Concentration de `compound` au moins égale à `mgPerLiter`. */
  | {
      readonly kind: 'compound-at-least';
      readonly compound: ScenarioCompound;
      readonly mgPerLiter: number;
    }
  /** Tâche d'entretien notée au journal depuis le début du scénario. */
  | { readonly kind: 'maintenance-done'; readonly task: MaintenanceTask }
  /** Au plus `count` animaux dans le bac (#1118 : retirer des animaux). */
  | { readonly kind: 'animals-at-most'; readonly count: number }
  /** Eau à `celsius` °C au plus (#1118). */
  | { readonly kind: 'temperature-at-most'; readonly celsius: number }
  /** Eau à `celsius` °C au moins (#1118). */
  | { readonly kind: 'temperature-at-least'; readonly celsius: number }
  /** Température visée par le chauffage (consigne, sinon celle du milieu) à `celsius` °C au moins. */
  | { readonly kind: 'heater-at-least'; readonly celsius: number }
  /** Au moins `count` animaux aux points blancs visibles (`sim/disease.ts`, contagieux). */
  | { readonly kind: 'ich-visible-at-least'; readonly count: number }
  /** Au moins `count` plantes dans le décor du bac (#1131). */
  | { readonly kind: 'plants-at-least'; readonly count: number }
  /** Concentration de `compound` au plus égale à `mgPerLiter` (#1131 : baisse des nitrates). */
  | {
      readonly kind: 'compound-at-most';
      readonly compound: ScenarioCompound;
      readonly mgPerLiter: number;
    }
  /** pH de l'eau au moins égal à `ph` (#1132 : remonter un pH qui a dérivé). */
  | { readonly kind: 'ph-at-least'; readonly ph: number }
  /** pH de l'eau au plus égal à `ph` (#1132). */
  | { readonly kind: 'ph-at-most'; readonly ph: number }
  /** Dureté carbonatée d'au moins `kh` °dKH (#1190, roche calcaire). */
  | { readonly kind: 'kh-at-least'; readonly kh: number }
  /** Traitement des points blancs en cours : la cure avance (`WaterState.ichCure`, #1133). */
  | { readonly kind: 'ich-treatment-active' }
  /** Au plus `count` animaux atteints de points blancs, incubation comprise (#1133 : guérison). */
  | { readonly kind: 'ich-infected-at-most'; readonly count: number }
  /** Durée d'éclairage réglée à `hours` heures par jour au plus (`WaterState.lighting`, #1145). */
  | { readonly kind: 'lighting-at-most'; readonly hours: number }
  /** Au plus `count` plaques d'algues visibles (`sim/algae.ts`, #1145 : raclette). */
  | { readonly kind: 'algae-visible-at-most'; readonly count: number }
  /** Couverture moyenne des vitres par les algues, dans [0, 1], au plus `coverage` (#1145). */
  | { readonly kind: 'algae-coverage-at-most'; readonly coverage: number }
  /** Éponge du filtre encrassée à `dirt`, dans [0, 1], au plus (`WaterState.spongeDirt`, #1165). */
  | { readonly kind: 'sponge-dirt-at-most'; readonly dirt: number }
  /**
   * Maturité du filtre au moins égale à `maturity`, dans ]0, 1[ (`filterMaturityPercent` / 100,
   * #1172 : amorce bactérienne).
   */
  | { readonly kind: 'filter-maturity-at-least'; readonly maturity: number }
  /** Amorce de bactéries versée et encore active (`WaterState.bacteriaStarter`, #1172). */
  | { readonly kind: 'bacteria-starter-active' }
  /**
   * Distributeur automatique posé et non vide (`World.feeder`, réserve > 0, #1176) : vraie
   * seulement après le geste, le temps ne la valide jamais.
   */
  | { readonly kind: 'feeder-installed-and-filled' }
  /**
   * Au moins `days` jours de jeu écoulés depuis le début du scénario, entier dans
   * [1, `MAX_SCENARIO_DAYS`], à la durée de journée par défaut (`DEFAULT_DAY_LENGTH_SECONDS`, #1176).
   */
  | { readonly kind: 'days-elapsed-at-least'; readonly days: number }
  /**
   * Au moins `count` œufs dans le bac, toutes espèces (`World.eggs`, `sim/eggs.ts`, #1210), entier
   * dans [1, `MAX_EGGS`] : vraie seulement après une ponte, qui demande un couple nourri.
   */
  | { readonly kind: 'eggs-at-least'; readonly count: number }
  /**
   * Un œuf vu depuis le début du scénario a éclos (#1220) : plus aucun œuf dans le bac après en
   * avoir compté au moins un (`ScenarioProgress.eggsSeen`). Fausse au départ, même au bout de
   * plusieurs jours sans ponte. Un œuf mangé compte aussi (approximation de jeu) ; ceux qu'une
   * feuille cache (triton) ne le sont jamais.
   */
  | { readonly kind: 'egg-hatched' }
  /**
   * Un animal de l'espèce `species` est dans un bac de quarantaine de la pièce (#1177) : vraie
   * seulement après le transfert à l'épuisette, le temps ne la valide jamais.
   */
  | { readonly kind: 'animal-in-quarantine'; readonly species: SpeciesId }
  /** Cure des points blancs en cours dans un bac de quarantaine (#1177). */
  | { readonly kind: 'quarantine-treatment-active' }
  /**
   * Au plus `count` granulés de nourriture encore dans le bac, non mangés (#1178) : le siphon ou
   * les poissons les font disparaître (en pourrissant aussi, mais l'ammoniaque monte).
   */
  | { readonly kind: 'leftover-food-at-most'; readonly count: number }
  /**
   * Nourri depuis le début du scénario, au plus `pellets` granulés par jour de jeu entamé, en
   * moyenne (#1191 : ration réduite des koïs en hiver, `sim/scenario-care-conditions.ts`).
   */
  | { readonly kind: 'ration-at-most'; readonly pellets: number }
  /**
   * Au moins `days` jours de jeu écoulés depuis le début du scénario, la ration tenue à au plus
   * `pellets` granulés par jour entamé, en moyenne (#1200) : une consigne de durée qui contrôle
   * encore la ration, alors que `ration-at-most`, cochée, ne l'est plus.
   */
  | { readonly kind: 'ration-kept-days'; readonly pellets: number; readonly days: number }
  /**
   * Courant du bac réglé au moins à la force `level`, `doux` ou `fort` (`World.current`,
   * `sim/water-current.ts`, #1192) : vraie seulement après le réglage, le temps ne la valide
   * jamais.
   */
  | { readonly kind: 'current-at-least'; readonly level: CurrentLevel }
  /**
   * Au plus `count` animaux aux nageoires effilochées (`showsFinRot`, `sim/fin-rot.ts`, #1225),
   * entier dans [0, `MAX_TOTAL_FISH` − 1] : à 0, vraie quand plus aucun ne montre la maladie,
   * c'est-à-dire après avoir corrigé l'eau assez longtemps.
   */
  | { readonly kind: 'fin-rot-visible-at-most'; readonly count: number }
  /**
   * Au plus `count` animaux au voile doré du velours (`showsVelvet`, `sim/velvet.ts`, #1226),
   * entier dans [0, `MAX_TOTAL_FISH` − 1] : à 0, vraie quand plus aucun ne montre le voile,
   * c'est-à-dire après le bon traitement (le médicament ; le sel et la chaleur n'y font rien).
   */
  | { readonly kind: 'velvet-visible-at-most'; readonly count: number }
  /**
   * Au plus `count` animaux au coton blanc des champignons (`showsFungus`, `sim/fungus.ts`,
   * #1227), entier dans [0, `MAX_TOTAL_FISH` − 1] : à 0, vraie quand plus aucun ne montre le
   * coton, c'est-à-dire sous médicament **et** dans une eau propre.
   */
  | { readonly kind: 'fungus-visible-at-most'; readonly count: number }
  /**
   * Au moins `count` exuvies au sol (`World.exuviae`, `sim/shrimp-molt.ts`, #1228), entier dans
   * [1, `MAX_EXUVIAE`] : carapaces vides laissées par les mues des crevettes.
   */
  | { readonly kind: 'exuviae-at-least'; readonly count: number }
  /**
   * Nid de bulles du gourami (`World.bubbleNest`, `sim/bubble-nest.ts`, #1229) au moins à l'état
   * `phase`, `construction` ou `acheve` : vraie seulement quand le mâle a des conditions
   * favorables (eau chaude, calme, bien nourri, en bonne santé).
   */
  | { readonly kind: 'bubble-nest-at-least'; readonly phase: NestGoal }
  /**
   * Chlore de l'eau du robinet (`WaterState.chlorine`, `sim/water-conditioner.ts`, #1242) au plus
   * `mgPerLiter`, dans [0, `MAX_CHLORINE`[ : le conditionneur le ramène à 0.
   */
  | { readonly kind: 'chlorine-at-most'; readonly mgPerLiter: number }
  /**
   * Au plus `count` animaux au ventre gonflé de l'hydropisie (`showsDropsy`, `sim/dropsy.ts`,
   * #1243), bac affiché et quarantaine comptés ensemble, entier dans [0, `MAX_TOTAL_FISH` − 1] :
   * à 0, vraie quand plus aucun ne montre le ventre gonflé, c'est-à-dire après quelque temps en
   * eau propre (aucun traitement n'y fait rien).
   */
  | { readonly kind: 'dropsy-visible-at-most'; readonly count: number }
  /**
   * Au moins `count` alevins sauvés (`countFrySaved`, `sim/scenario-fry.ts`, #1244) : alevins
   * vivants devenus juvéniles, entier dans [1, `MAX_TOTAL_FISH`]. Seuls des plantes denses les
   * gardent en vie jusque-là ; les nouveau-nés, à l'abri quelques secondes, ne comptent pas.
   */
  | { readonly kind: 'fry-alive-at-least'; readonly count: number }
  /**
   * Un animal de l'espèce `species` est en quarantaine sans interruption depuis au moins `days`
   * jours de jeu, entier dans [1, `MAX_SCENARIO_DAYS`] (`quarantineDaysMet`,
   * `sim/scenario-quarantine-days.ts`, #1245) : le ramener trop tôt remet le compte à zéro.
   */
  | {
      readonly kind: 'quarantine-days-at-least';
      readonly species: SpeciesId;
      readonly days: number;
    }
  /**
   * Réserve de tanins des feuilles de catappa (`catappaStrength`, `sim/catappa.ts`, #1246) au
   * moins `strength`, dans ]0, `MAX_CATAPPA_LEAVES`] : 1 par feuille neuve, qui baisse à mesure
   * que la feuille se décompose.
   */
  | { readonly kind: 'tannins-at-least'; readonly strength: number }
  /**
   * Charbon actif retiré du filtre (`WaterState.carbon` absent, `sim/water-carbon.ts`, #1259) :
   * sans paramètre, vraie tant qu'aucun charbon n'adsorbe le médicament.
   */
  | { readonly kind: 'carbon-absent' }
  /**
   * Au moins une dose de régulateur de pH versée depuis le début du scénario, et au plus `doses`,
   * entier dans [1, `MAX_SCENARIO_PH_DOSES`] (`sim/scenario-ph-regulator.ts`, #1260) : le compte
   * se mémorise dans l'avancement (`ScenarioProgress.phDoses`).
   */
  | { readonly kind: 'ph-regulator-doses-at-most'; readonly doses: number }
  /**
   * Au moins un tapotement sur la vitre depuis le début du scénario, et jamais plus de `count`
   * dans la fenêtre de stress, entier dans [1, `TAP_STRESS_COUNT`] (`sim/scenario-glass-tap.ts`,
   * #1261) : le plus fort compte se mémorise dans l'avancement (`ScenarioProgress.tapPeak`).
   */
  | { readonly kind: 'glass-tap-stress-at-most'; readonly count: number }
  /**
   * Au moins `count` crevettes en colonie dans le bac, adultes et jeunes, entier dans
   * [1, `MAX_TOTAL_FISH`] (`sim/scenario-shrimp-colony.ts`, #1262).
   */
  | { readonly kind: 'shrimp-count-at-least'; readonly count: number }
  /**
   * Au plus `count` granulés posés au fond (dépôts), entier dans [0, `MAX_FOOD` − 1]
   * (`sim/scenario-sludge.ts`, #1263).
   */
  | { readonly kind: 'sludge-at-most'; readonly count: number }
  /**
   * Au moins `count` nettoyeurs du fond dans le bac (espèces de `SCAVENGERS`), entier dans
   * [1, `MAX_TOTAL_FISH`] (`sim/scenario-scavengers.ts`, #1274).
   */
  | { readonly kind: 'scavengers-at-least'; readonly count: number }
  /**
   * Au moins `count` hôtes d'anémone dans le bac (espèces à `SpeciesDefinition.anemone` : le
   * poisson-clown), entier dans [1, `MAX_TOTAL_FISH`] (`sim/scenario-anemone-guests.ts`, #1275).
   */
  | { readonly kind: 'anemone-guests-at-least'; readonly count: number }
  /**
   * Repos de nuit des poissons diurnes d'au moins `rest`, dans ]0, 1], la plus basse de leurs
   * santés restant d'au moins `health`, dans [0, 1] (`sim/scenario-night-rest.ts`, #1276).
   */
  | NightRestCondition
  /**
   * Eau du bac affiché rapprochée de celle d'un bac de transfert, l'animal de `species` encore au
   * départ : écarts d'au plus `temperature` °C et `ph` (`sim/scenario-transfer.ts`, #1277).
   */
  | TransferCondition
  /**
   * Au moins `grazers` brouteurs d'algues, vitres couvertes à `coverage` au plus, plante fragile
   * poussée d'au moins `growth` voxels (`sim/scenario-grazer-balance.ts`, #1278).
   */
  | GrazerBalanceCondition
  /**
   * Éponge encrassée à `dirt` au plus et filtre mûr à `maturity` au moins : rincée sans perdre
   * ses bactéries (`sim/scenario-sponge-rinse.ts`, #1287).
   */
  | SpongeRinseCondition
  /**
   * Éclairage entre `min` et `max` heures par jour, vitres couvertes à `coverage` au plus, plante
   * fragile poussée d'au moins `growth` voxels (`sim/scenario-lighting-balance.ts`, #1288).
   */
  | LightingBalanceCondition
  /**
   * Distributeur posé, réglé sur `rations` rations par jour au plus, réserve à `stock` au moins
   * (`sim/scenario-feeder-rations.ts`, #1289).
   */
  | FeederRationsCondition
  /**
   * Au moins `count` animaux, tous dans la plage de dureté de leur fiche
   * (`sim/scenario-hardness.ts`, #1290).
   */
  | HardnessCompatibleCondition
  /**
   * Nitrates à `nitrate` mg/L au plus et vitres couvertes à `coverage` au plus, sur le même relevé
   * (`sim/scenario-nitrate-algae.ts`, #1291).
   */
  | NitrateAlgaeCondition
  /**
   * Au moins `count` espèces de groupe, chacune à son groupe minimal de fiche
   * (`sim/scenario-school.ts`, #1302).
   */
  | SchoolCompleteCondition
  /**
   * Au moins `count` espèces présentes, sans paire déconseillée (`sim/scenario-neighbours.ts`,
   * #1303).
   */
  | NeighboursCompatibleCondition
  /** Carence la plus forte des herbivores au plus (`sim/scenario-deficiency.ts`, #1304). */
  | DeficiencyAtMostCondition
  /** Capacité respectée, l'espèce gardée (`sim/scenario-capacity.ts`, #1306). */
  | CapacityRespectedCondition;

/** Consigne d'un scénario (textes en français ; l'interface les traduit par clés). */
export interface ScenarioStep {
  readonly id: string;
  readonly title: string;
  /** Ce qu'il faut faire, et où. */
  readonly action: string;
  /** Pourquoi, avec sa source ou la mention « approximation de jeu ». */
  readonly why: string;
  /**
   * Indice court, affiché à la demande ou après un moment sans progrès (#1180,
   * `sim/scenario-hint.ts`) : il dit où chercher, jamais la valeur à régler (aucun chiffre).
   */
  readonly hint: string;
  readonly condition: ScenarioCondition;
}

/** Bac de départ d'un scénario. */
export interface ScenarioStartTank {
  readonly environment: EnvironmentId;
  /** Filtre neuf, presque vide de bactéries (`sim/filter-maturation.ts`). */
  readonly newFilter: boolean;
  /** Animaux de départ ; absent : aucun. */
  readonly population?: readonly SpeciesCountRequest[];
  /** Consigne du chauffage, en °C ; absente : non réglée (#1118, panne de chauffage). */
  readonly heater?: number;
  /** Température de l'eau au départ, en °C ; absente : celle du bac par défaut. */
  readonly temperature?: number;
  /** Vrai : les plantes du décor par défaut sont retirées (#1131) ; absent : décor complet. */
  readonly withoutPlants?: boolean;
  /**
   * Espèce donnée à la première plante à tige du décor, une plante fragile (#1278,
   * `withFragilePlant`) ; absente : décor inchangé.
   */
  readonly fragilePlant?: PlantSpeciesId;
  /** Nitrates au départ, en mg/L ; absents : ceux du bac par défaut (#1131). */
  readonly nitrate?: number;
  /** Ammoniaque au départ, en mg/L ; absente : celle du bac par défaut (#1149, eau chargée). */
  readonly ammonia?: number;
  /** Nitrites au départ, en mg/L ; absents : ceux du bac par défaut (#1149). */
  readonly nitrite?: number;
  /** pH de l'eau au départ ; absent : celui de l'eau neuve de l'environnement (#1132). */
  readonly ph?: number;
  /**
   * Poissons porteurs des points blancs au départ, en incubation (aucun signe encore), pris dans
   * l'ordre parmi ceux qui peuvent les attraper (`catchesIch`) ; absent : aucun (#1133).
   */
  readonly ichInfected?: number;
  /**
   * Poissons aux nageoires effilochées au départ, pris dans l'ordre parmi ceux qui peuvent les
   * avoir (`rotFinsAtStartInPlace`) ; absent : aucun (#1225).
   */
  readonly finRotVisible?: number;
  /**
   * Poissons au voile doré du velours au départ, pris dans l'ordre parmi ceux qui peuvent
   * l'attraper (`veilAtStartInPlace`) ; absent : aucun (#1226).
   */
  readonly velvetVisible?: number;
  /**
   * Poissons au coton blanc des champignons au départ, pris dans l'ordre parmi ceux qui peuvent
   * l'attraper (`cottonAtStartInPlace`) ; absent : aucun (#1227).
   */
  readonly fungusVisible?: number;
  /**
   * Poissons au ventre gonflé de l'hydropisie au départ, pris dans l'ordre parmi ceux qui peuvent
   * l'attraper (`swellAtStartInPlace`) ; absent : aucun (#1243).
   */
  readonly dropsyVisible?: number;
  /**
   * Alevins nouveau-nés au départ, nés de la première femelle vivipare de la population
   * (`broodAtStartInPlace`) ; absent : aucun (#1244).
   */
  readonly fry?: number;
  /** Durée d'éclairage au départ, en heures par jour ; absente : celle par défaut (#1145). */
  readonly lighting?: number;
  /**
   * Algues au départ : toutes les plaques à cette couverture, dans [0, 1] (`sampleAlgae`) ;
   * absentes : aucune. Seulement dans un bac où les algues poussent (`hasAlgae`, #1145).
   */
  readonly algae?: number;
  /**
   * Encrassement de l'éponge du filtre au départ, dans [0, 1] (`WaterState.spongeDirt`) ;
   * absent ou nul : éponge propre, champ absent comme dans tout bac par défaut (#1165).
   */
  readonly spongeDirt?: number;
  /**
   * Restes de nourriture posés sur le sol au départ, en granulés, entier dans [0, `MAX_FOOD`]
   * (`scatterLeftoversInPlace`) ; absents : aucun (#1178).
   */
  readonly leftoverFood?: number;
  /** Jour de l'année au départ, au bassin seulement (`sim/scenario-start-season.ts`, #1191). */
  readonly dayOfYear?: number;
  /** Chlore au départ, en mg/L, dans [0, `MAX_CHLORINE`] ; absent : aucun (#1242). */
  readonly chlorine?: number;
  /** Vrai : les changements d'eau versent l'eau du robinet non traitée (`untreatedTap`, #1242). */
  readonly untreatedTap?: boolean;
  /** Vrai : charbon actif dans le filtre au départ (`WaterState.carbon`, #1259) ; absent : aucun. */
  readonly carbon?: boolean;
  /** Heure de la journée au départ, dans [0, 24] ; absente : midi (`sim/daylight.ts`, #1276). */
  readonly startHour?: number;
  /** Dureté générale au départ, en °dGH ; absente : celle de l'eau du robinet (#1290). */
  readonly gh?: number;
  /** Dureté carbonatée au départ, en °dKH ; absente : celle de l'eau du robinet (#1290). */
  readonly kh?: number;
  /**
   * Carence alimentaire de chaque herbivore au départ, dans [0, 1] (`deficiencyAtStartInPlace`) ;
   * absente : aucune (#1304).
   */
  readonly herbivoreDeficiency?: number;
}

/** Scénario guidé. */
export interface ClassroomScenario {
  readonly id: string;
  readonly title: string;
  /** Niveau affiché et filtré dans la liste du guide (#1147). */
  readonly level: ScenarioLevel;
  /** Durée estimée d'une séance en classe, en minutes entières (#1147). */
  readonly durationMinutes: number;
  /** But de la séance, une phrase pour l'enseignant (fiche de l'enseignant, #1146). */
  readonly goal: string;
  readonly start: ScenarioStartTank;
  readonly steps: readonly ScenarioStep[];
  /** Texte affiché une fois toutes les consignes faites. */
  readonly conclusion: string;
}

/** Graine du bac de départ : le même bac pour toute la classe. */
export const SCENARIO_SEED = 1;

/**
 * Seuils d'observation du cycle de l'azote, en mg/L. **Approximation de jeu** : avec trois petits
 * poissons nourris une fois par jour de jeu dans le bac tropical neuf, l'ammoniaque culmine vers
 * 0,10 à 0,14 mg/L (jours 5 à 6) et les nitrites vers 0,02 à 0,03 mg/L (jours 14 à 17), sous les
 * seuils « à surveiller » de `COMPOUND_THRESHOLDS` : un pic se lit sur la courbe, pas à l'alerte.
 */
export const NITROGEN_OBSERVATION = { ammonia: 0.05, nitrite: 0.01 } as const;

/** Nombre de poissons à ajouter dans « Le cycle de l'azote ». */
export const NITROGEN_FISH = 3;

/** « Le cycle de l'azote » (`docs/ECOSYSTEME.md` § 4, scénario S4 ; `docs/SOINS.md` § 2). */
export const NITROGEN_CYCLE_SCENARIO: ClassroomScenario = {
  id: 'cycle-azote',
  title: 'Le cycle de l’azote',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Comprendre comment un filtre neuf apprend à éliminer les déchets des poissons : l’ammoniaque monte, puis les nitrites, puis les nitrates.',
  start: { environment: 'tropical', newFilter: true },
  steps: [
    {
      id: 'add-fish',
      title: 'Ajouter trois poissons',
      action: 'Réglages, Population : trois petits poissons (néons ou guppys).',
      why: 'Le bac est neuf et vide : son filtre contient encore très peu de bactéries.',
      hint: 'Ouvrez Réglages, partie Population : choisissez une petite espèce, puis augmentez son effectif.',
      condition: { kind: 'animals-at-least', count: NITROGEN_FISH },
    },
    {
      id: 'feed',
      title: 'Nourrir',
      action: 'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
      why: 'Les déchets des poissons et les restes de nourriture produisent de l’ammoniaque.',
      hint: 'Il faut au moins un poisson dans le bac : la consigne se coche dès que des granulés tombent dans l’eau.',
      condition: { kind: 'fed' },
    },
    {
      id: 'ammonia',
      title: 'Observer la montée de l’ammoniaque',
      action:
        'Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour ; suivez la courbe NH₃/NH₄⁺.',
      why: 'Un filtre neuf demande 6 à 8 semaines pour éliminer l’ammoniaque (UF/IFAS) : elle s’accumule d’abord. Seuil d’observation : approximation de jeu.',
      hint: 'L’ammoniaque monte lentement, sur plusieurs jours de jeu : accélérez le temps et nourrissez chaque jour.',
      condition: {
        kind: 'compound-at-least',
        compound: 'ammonia',
        mgPerLiter: NITROGEN_OBSERVATION.ammonia,
      },
    },
    {
      id: 'nitrite',
      title: 'Observer la montée des nitrites',
      action: 'Continuez à nourrir chaque jour ; suivez la courbe NO₂⁻.',
      why: 'Des bactéries transforment l’ammoniaque en nitrites, que d’autres transforment ensuite en nitrates : le pic des nitrites suit celui de l’ammoniaque. Seuil d’observation : approximation de jeu.',
      hint: 'Les nitrites ne montent qu’après l’ammoniaque : continuez à nourrir chaque jour et laissez passer le temps.',
      condition: {
        kind: 'compound-at-least',
        compound: 'nitrite',
        mgPerLiter: NITROGEN_OBSERVATION.nitrite,
      },
    },
    {
      id: 'test-water',
      title: 'Mesurer l’eau',
      action:
        'Notez les valeurs des jauges, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Un test montre le problème avant que les poissons en souffrent.',
      hint: 'La consigne se coche quand le test est noté au journal : dans le panneau Entretien, cliquez sur « Fait ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'change-water',
      title: 'Changer une partie de l’eau',
      action: 'Réglages, Eau et matériel : « Changer l’eau ».',
      why: 'Changer 25 à 50 % de l’eau dilue l’ammoniaque et les nitrites pendant que le filtre mûrit (UF/IFAS).',
      hint: 'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel : un seul changement suffit.',
      condition: { kind: 'maintenance-done', task: 'waterChange' },
    },
  ],
  conclusion:
    'Vous avez suivi le cycle de l’azote : ammoniaque, puis nitrites, puis nitrates. Dans un vrai bac, il dure 6 à 8 semaines ; ici, quelques heures de jeu.',
};

/** Instantané du bac lu par les conditions. */
export interface ScenarioFacts {
  /** Temps simulé, en secondes. */
  readonly time: number;
  readonly animals: number;
  /** Compteur de granulés déposés depuis la création du bac (`World.nextFoodId`). */
  readonly foodDropped: number;
  /** Concentrations, en mg/L. */
  readonly compounds: Readonly<Record<ScenarioCompound, number>>;
  /** Journal d'entretien. */
  readonly log: readonly MaintenanceLogEntry[];
  /** Température de l'eau, en °C. */
  readonly temperature: number;
  /** Température visée (`targetTemperature` : consigne du chauffage, sinon celle du milieu). */
  readonly heater: number;
  /** Animaux aux points blancs visibles (stade visible ou aggravé). */
  readonly ichVisible: number;
  /** Plantes du décor (#1131). */
  readonly plants: number;
  /** pH de l'eau (#1132). */
  readonly ph: number;
  /** Dureté carbonatée, en °dKH : écrite dans l'eau, sinon celle du robinet (`waterHardness`, #1190). */
  readonly kh: number;
  /** Animaux atteints de points blancs, incubation comprise (#1133). */
  readonly ichInfected: number;
  /** Cure des points blancs en cours (`WaterState.ichCure` présente, #1133). */
  readonly ichTreatment: boolean;
  /** Durée d'éclairage, en heures par jour (`lightingOf`, #1145). */
  readonly lighting: number;
  /** Plaques d'algues visibles (couverture d'au moins `ALGAE_VISIBLE_COVERAGE`, #1145). */
  readonly algaeVisible: number;
  /** Couverture moyenne des vitres par les algues, dans [0, 1] (`algaeCoverage`, #1145). */
  readonly algaeCoverage: number;
  /** Encrassement de l'éponge du filtre, dans [0, 1] (`spongeDirt`, #1165). */
  readonly spongeDirt: number;
  /**
   * Maturité du filtre, dans [0, 1], au pour cent affiché près (`filterMaturityPercent` / 100,
   * #1172) : la consigne se coche quand le pourcentage affiché atteint le seuil.
   */
  readonly filterMaturity: number;
  /** Amorce de bactéries active : réserve présente (`WaterState.bacteriaStarter`, #1172). */
  readonly bacteriaStarter: boolean;
  /** Distributeur automatique posé, réserve non vide (`World.feeder`, #1176). */
  readonly feederFilled: boolean;
  /** Espèces présentes dans les bacs de quarantaine de la pièce, sans doublon (#1177). */
  readonly quarantined: readonly SpeciesId[];
  /** Cure des points blancs en cours dans un bac de quarantaine (#1177). */
  readonly quarantineTreatment: boolean;
  /** Granulés de nourriture encore dans le bac, non mangés (`World.food`, #1178). */
  readonly leftoverFood: number;
  /** Force du courant du bac (`worldCurrentLevel`, #1192). */
  readonly current: CurrentLevel;
  /** Œufs dans le bac, toutes espèces, pas encore éclos (`World.eggs`, #1210). */
  readonly eggs: number;
  /** Animaux aux nageoires effilochées (`countFinRotVisible`, #1225). */
  readonly finRotVisible: number;
  /** Animaux au voile doré du velours (`countVelvetVisible`, #1226). */
  readonly velvetVisible: number;
  /** Animaux au coton blanc des champignons (`countFungusVisible`, #1227). */
  readonly fungusVisible: number;
  /** Exuvies posées au sol (`World.exuviae`, #1228). */
  readonly exuviae: number;
  /** État du nid de bulles du gourami (`bubbleNestState`, #1229). */
  readonly bubbleNest: BubbleNestState;
  /** Chlore de l'eau, en mg/L, 0 sans chlore (`WaterState.chlorine`, #1242). */
  readonly chlorine: number;
  /**
   * Animaux au ventre gonflé de l'hydropisie (`countDropsyVisible`, #1243) : ceux du bac et ceux
   * des bacs de quarantaine, où l'on isole le malade.
   */
  readonly dropsyVisible: number;
  /** Alevins sauvés, devenus juvéniles, du bac affiché (`countFrySaved`, #1244). */
  readonly fryAlive: number;
  /** Réserve de tanins des feuilles de catappa, 0 sans feuille (`catappaStrength`, #1246). */
  readonly tannins: number;
  /** Charbon actif dans le filtre (`WaterState.carbon`, #1259). */
  readonly carbon: boolean;
  /**
   * Attente avant la prochaine dose de régulateur de pH, en secondes simulées, 0 sans attente
   * (`WaterState.phRegulatorWait`, #1260) : une dose la remet au maximum.
   */
  readonly phRegulatorWait: number;
  /**
   * Temps simulés, en secondes, des tapotements récents sur la vitre (`GlassTapState.recent`,
   * #1261) ; vide sans tapotement en cours.
   */
  readonly glassTaps: readonly number[];
  /** Crevettes en colonie du bac, adultes et jeunes (`countColonyShrimp`, #1262). */
  readonly shrimp: number;
  /** Granulés posés au fond, les dépôts que le siphon aspire (`countSludge`, #1263). */
  readonly sludge: number;
  /** Nettoyeurs du fond du bac, crevettes cerises et néritines (`countScavengers`, #1274). */
  readonly scavengers: number;
  /** Hôtes des anémones du bac, les poissons-clowns (`countAnemoneGuests`, #1275). */
  readonly anemoneGuests: number;
  /** Repos de nuit des poissons diurnes, dans [0, 1] (`nightRestFacts`, #1276). */
  readonly nightRest: number;
  /** Plus basse santé des poissons diurnes, 0 sans poisson diurne (`nightRestFacts`, #1276). */
  readonly diurnalHealth: number;
  /** Espèces présentes dans le bac affiché (`transferFacts`, #1277). */
  readonly speciesHere: TransferFacts['speciesHere'];
  /** Écart d'eau avec chaque bac de transfert de la pièce (`transferFacts`, #1277). */
  readonly transferGaps: TransferFacts['transferGaps'];
  /** Brouteurs d'algues du bac (`grazerBalanceFacts`, #1278). */
  readonly grazers: GrazerBalanceFacts['grazers'];
  /** Pousse de la plante fragile la moins poussée, −1 sans aucune (`grazerBalanceFacts`, #1278). */
  readonly fragileGrowth: GrazerBalanceFacts['fragileGrowth'];
  /** Rations par jour du distributeur, 0 sans distributeur (`feederRationsFacts`, #1289). */
  readonly feederRations: FeederRationsFacts['feederRations'];
  /** Rations dans la réserve du distributeur, 0 sans distributeur (#1289). */
  readonly feederStock: FeederRationsFacts['feederStock'];
  /** Animaux dans la plage de dureté de leur fiche (`hardnessFacts`, #1290). */
  readonly hardnessFit: HardnessFacts['hardnessFit'];
  /** Animaux hors de la plage de dureté de leur fiche (#1290). */
  readonly hardnessMisfit: HardnessFacts['hardnessMisfit'];
  /** Espèces de groupe à leur groupe minimal de fiche (`schoolFacts`, #1302). */
  readonly schoolsComplete: SchoolFacts['schoolsComplete'];
  /** Espèces de groupe sous leur groupe minimal de fiche (#1302). */
  readonly schoolsShort: SchoolFacts['schoolsShort'];
  /** Espèces présentes dans le bac (`neighbourFacts`, #1303). */
  readonly speciesPresent: NeighbourFacts['speciesPresent'];
  /** Paires d'espèces présentes déconseillées ensemble (#1303). */
  readonly incompatiblePairs: NeighbourFacts['incompatiblePairs'];
  /** Paires d'espèces présentes où l'une mange l'autre (#1303). */
  readonly predatorPairs: NeighbourFacts['predatorPairs'];
  /** Herbivores dans le bac (`deficiencyFacts`, #1304). */
  readonly herbivores: DeficiencyFacts['herbivores'];
  /** Carence la plus forte parmi les herbivores (#1304). */
  readonly worstDeficiency: DeficiencyFacts['worstDeficiency'];
  /** Occupation du bac, 1 = 100 % (`capacityFacts`, #1306). */
  readonly capacityOccupation: CapacityFacts['capacityOccupation'];
  /** Animaux de chaque espèce présente (#1306). */
  readonly speciesCounts: CapacityFacts['speciesCounts'];
}

/** Avancement d'un scénario. */
export interface ScenarioProgress {
  readonly scenario: string;
  /** Temps simulé du début, en secondes. */
  readonly startedAt: number;
  /** Compteur de granulés au début. */
  readonly foodAtStart: number;
  /** Nombre de consignes faites, depuis la première. */
  readonly done: number;
  /**
   * Vrai dès qu'un relevé a compté au moins un œuf depuis le début (#1220, `egg-hatched`) ;
   * absent : aucun.
   */
  readonly eggsSeen?: boolean;
  /**
   * Temps simulé, en secondes, du premier relevé où la quarantaine de la pièce comptait un animal,
   * depuis qu'elle n'est plus vide (`noteQuarantine`, #1245) ; absent : quarantaine vide.
   */
  readonly quarantineSince?: number;
  /**
   * Doses de régulateur de pH versées depuis le début (`noteRegulatorDoses`, #1260) ; absent :
   * aucune.
   */
  readonly phDoses?: number;
  /** Temps simulé, en secondes, de la dernière dose comptée dans `phDoses` (#1260). */
  readonly phLastDoseAt?: number;
  /**
   * Plus grand nombre de tapotements sur la vitre suivis dans la fenêtre de stress depuis le début
   * (`noteGlassTaps`, #1261) ; absent : aucun tapotement.
   */
  readonly tapPeak?: number;
}

/** Modèle de vue : consignes, faites ou non, et consigne en cours (`null` : terminé). */
export interface ScenarioView {
  readonly scenario: ClassroomScenario;
  readonly done: number;
  readonly current: ScenarioStep | null;
}

/**
 * Instantané de `world`, sans le modifier ; la quarantaine de la pièce (`quarantine`, #1177) est
 * lue à part, le bac affiché ne la connaît pas (aucune par défaut) ; de même l'heure de la journée
 * (`hour`, #1276), qui appartient à l'horloge de l'hôte (`null` : plein jour).
 */
export function scenarioFacts(
  world: World,
  quarantine: QuarantineFacts = NO_QUARANTINE_FACTS,
  hour: number | null = null,
): ScenarioFacts {
  return {
    time: world.time,
    animals: world.entities.length,
    foodDropped: world.nextFoodId,
    compounds: {
      ammonia: world.water.ammonia,
      nitrite: world.water.nitrite,
      nitrate: world.water.nitrate,
    },
    log: world.maintenance?.log ?? [],
    temperature: world.water.temperature,
    heater: targetTemperature(world.water, world.environment),
    ichVisible: countIch(world, isIchContagious),
    plants: countPlants(world),
    ph: world.water.ph,
    kh: waterHardness(world.water, world.environment).kh,
    ichInfected: countIch(world, isIchAge),
    ichTreatment: world.water.ichCure !== undefined,
    lighting: lightingOf(world.water),
    algaeVisible: countAlgaeVisible(world.water.algae),
    algaeCoverage: algaeCoverage(world.water.algae),
    spongeDirt: spongeDirt(world.water),
    filterMaturity: filterMaturityPercent(world.water) / 100,
    bacteriaStarter: world.water.bacteriaStarter !== undefined,
    feederFilled: world.feeder !== undefined && world.feeder.stock > 0,
    quarantined: quarantine.quarantined,
    quarantineTreatment: quarantine.quarantineTreatment,
    leftoverFood: world.food.length,
    current: worldCurrentLevel(world),
    eggs: world.eggs?.length ?? 0,
    finRotVisible: countFinRotVisible(world.entities),
    velvetVisible: countVelvetVisible(world.entities),
    fungusVisible: countFungusVisible(world.entities),
    exuviae: world.exuviae?.length ?? 0,
    bubbleNest: bubbleNestState(world.bubbleNest),
    chlorine: world.water.chlorine ?? 0,
    dropsyVisible: countDropsyVisible(world.entities) + (quarantine.dropsyVisible ?? 0),
    fryAlive: countFrySaved(world.entities),
    tannins: catappaStrength(world.water.catappa),
    carbon: world.water.carbon === true,
    phRegulatorWait: world.water.phRegulatorWait ?? 0,
    glassTaps: world.glassTap?.recent ?? NO_GLASS_TAPS,
    shrimp: countColonyShrimp(world.entities),
    sludge: countSludge(world.food),
    scavengers: countScavengers(world.entities),
    anemoneGuests: countAnemoneGuests(world.entities),
    ...nightRestFacts(world.entities, hour),
    ...transferFacts(world.entities, transferWater(world.water), quarantine.waters),
    ...grazerBalanceFacts(world.entities, world.decor, world.water.plantGrowth),
    ...feederRationsFacts(world.feeder),
    ...hardnessFacts(world.entities, waterHardness(world.water, world.environment)),
    ...schoolFacts(world.entities),
    ...neighbourFacts(world.entities),
    ...deficiencyFacts(world.entities),
    ...capacityFacts(world),
  };
}

/**
 * Bac de départ de `scenario` : le bac par défaut de son environnement, au jour de l'année
 * demandé (bassin, #1191), peuplé des seuls animaux
 * de départ (dont les malades, les alevins et les herbivores carencés,
 * `applyStartAnimalsInPlace`), filtre neuf, consigne du chauffage,
 * température de l'eau, composés azotés, pH, éclairage, algues, éponge encrassée et décor sans
 * plantes si demandés, graine `SCENARIO_SEED`. Un monde neuf, distinct de tout bac enregistré.
 */
export function scenarioStartWorld(scenario: ClassroomScenario): MutableWorld {
  const { start } = scenario;
  const world = cloneWorld(createDefaultWorld(SCENARIO_SEED, start.environment));
  world.entities = [];
  placeStartDayInPlace(world, start.dayOfYear);
  applySpeciesCountsInPlace(world, start.population ?? []);
  applyStartAnimalsInPlace(world, start);
  if (start.withoutPlants === true) {
    setDecorInPlace(
      world,
      world.decor.filter((item) => item.kind !== 'plant'),
    );
  }
  if (start.fragilePlant !== undefined) {
    setDecorInPlace(world, withFragilePlant(world.decor, start.fragilePlant));
  }
  applyStartWaterInPlace(world.water as MutableWaterState, start);
  scatterLeftoversInPlace(world, start.leftoverFood ?? 0);
  return world;
}

/**
 * Filtre neuf, chauffage, température, composés azotés, pH, éclairage, algues, encrassement de
 * l'éponge, chlore, eau du robinet non traitée et charbon actif (#1259), dureté (#1290) de départ de `start`,
 * appliqués à `water`.
 */
function applyStartWaterInPlace(water: MutableWaterState, start: ScenarioStartTank): void {
  if (start.newFilter) {
    startFilterCyclingInPlace(water);
  }
  if (start.heater !== undefined) {
    setHeaterInPlace(water, start.heater);
  }
  if (start.temperature !== undefined) {
    water.temperature = start.temperature;
  }
  applyStartCompoundsInPlace(water, start);
  if (start.ph !== undefined) {
    water.ph = start.ph;
  }
  if (start.lighting !== undefined) {
    setLightingInPlace(water, start.lighting);
  }
  const algae = start.algae === undefined ? undefined : sampleAlgae(start.algae);
  if (algae !== undefined) {
    water.algae = algae;
  }
  if (start.spongeDirt !== undefined && start.spongeDirt > 0) {
    water.spongeDirt = start.spongeDirt;
  }
  applyStartTapWaterInPlace(water, start.chlorine, start.untreatedTap);
  if (start.carbon === true) {
    water.carbon = true;
  }
  applyStartHardnessInPlace(water, start.gh, start.kh);
}

/** Composés azotés de départ de `start` (ammoniaque, nitrites, nitrates), appliqués à `water`. */
function applyStartCompoundsInPlace(water: MutableWaterState, start: ScenarioStartTank): void {
  for (const compound of SCENARIO_COMPOUNDS) {
    const value = start[compound];
    if (value !== undefined) {
      water[compound] = value;
    }
  }
}

/** Avancement neuf de `scenario`, qui commence à l'instantané `facts`. */
export function startScenario(scenario: ClassroomScenario, facts: ScenarioFacts): ScenarioProgress {
  return { scenario: scenario.id, startedAt: facts.time, foodAtStart: facts.foodDropped, done: 0 };
}

/** Vrai si `condition` est remplie par `facts`, pour un scénario commencé en `progress`. */
export function conditionMet(
  condition: ScenarioCondition,
  progress: Pick<
    ScenarioProgress,
    'startedAt' | 'foodAtStart' | 'eggsSeen' | 'quarantineSince' | 'phDoses' | 'tapPeak'
  >,
  facts: ScenarioFacts,
): boolean {
  if (isWaterCondition(condition)) {
    return waterConditionMet(condition, facts);
  }
  if (isCareCondition(condition)) {
    return careConditionMet(condition, progress, facts);
  }
  switch (condition.kind) {
    case 'animals-at-least':
      return facts.animals >= condition.count;
    case 'fed':
      return facts.animals > 0 && facts.foodDropped > progress.foodAtStart;
    case 'maintenance-done':
      return facts.log.some(
        (entry) => entry.task === condition.task && entry.time >= progress.startedAt,
      );
    case 'animals-at-most':
      return facts.animals <= condition.count;
    case 'ich-visible-at-least':
      return facts.ichVisible >= condition.count;
    case 'plants-at-least':
      return facts.plants >= condition.count;
    case 'ich-infected-at-most':
      return facts.ichInfected <= condition.count;
    case 'days-elapsed-at-least':
      return facts.time - progress.startedAt >= condition.days * DEFAULT_DAY_LENGTH_SECONDS;
    case 'eggs-at-least':
      return facts.eggs >= condition.count;
    case 'egg-hatched':
      return progress.eggsSeen === true && facts.eggs === 0;
  }
}

function usable(facts: ScenarioFacts): boolean {
  return (
    Number.isFinite(facts.time) &&
    Number.isFinite(facts.animals) &&
    Number.isFinite(facts.foodDropped)
  );
}

/**
 * Avancement après lecture de `facts` : la consigne en cours, puis les suivantes tant que leur
 * condition est vraie ; note aussi le premier œuf vu (`eggsSeen`, #1220) et le début de la
 * quarantaine en cours (`quarantineSince`, #1245), les doses de régulateur de pH (`phDoses`,
 * #1260) et le plus fort compte de tapotements sur la vitre (`tapPeak`, #1261). Le même objet si rien
 * ne change (aucune allocation à chaque relevé). Un
 * instantané non fini ne change rien ; un bac revenu en arrière (temps ou granulés plus petits
 * qu'au départ) fait repartir le scénario de zéro.
 */
export function advanceScenario(
  scenario: ClassroomScenario,
  progress: ScenarioProgress,
  facts: ScenarioFacts,
): ScenarioProgress {
  if (!usable(facts)) {
    return progress;
  }
  if (facts.time < progress.startedAt || facts.foodDropped < progress.foodAtStart) {
    return startScenario(scenario, facts);
  }
  const eggs =
    progress.eggsSeen === true || facts.eggs <= 0 ? progress : { ...progress, eggsSeen: true };
  const seen = noteGlassTaps(noteRegulatorDoses(noteQuarantine(eggs, facts), facts), facts);
  let done = seen.done;
  while (
    done < scenario.steps.length &&
    conditionMet(scenario.steps[done].condition, seen, facts)
  ) {
    done++;
  }
  return done === seen.done ? seen : { ...seen, done };
}

/** Modèle de vue de `progress`. */
export function scenarioView(
  scenario: ClassroomScenario,
  progress: ScenarioProgress,
): ScenarioView {
  const done = Math.min(progress.done, scenario.steps.length);
  return { scenario, done, current: scenario.steps[done] ?? null };
}

/** Raison pour laquelle `condition` ne peut jamais devenir vraie, `null` si elle le peut. */
export function unreachable(condition: ScenarioCondition): string | null {
  if (isWaterCondition(condition)) {
    return waterUnreachable(condition);
  }
  if (isCareCondition(condition)) {
    return careUnreachable(condition);
  }
  switch (condition.kind) {
    case 'animals-at-least':
    case 'ich-visible-at-least':
      return countOutOf(condition.count, 1, MAX_TOTAL_FISH, 'effectif');
    case 'animals-at-most':
    case 'ich-infected-at-most':
      return countOutOf(condition.count, 0, MAX_TOTAL_FISH, 'effectif');
    case 'plants-at-least':
      return countOutOf(condition.count, 1, MAX_DECOR_ITEMS, 'nombre de plantes');
    case 'days-elapsed-at-least':
      return countOutOf(condition.days, 1, MAX_SCENARIO_DAYS, 'jours de jeu');
    case 'eggs-at-least':
      return countOutOf(condition.count, 1, MAX_EGGS, 'nombre d’œufs');
    case 'fed':
    case 'maintenance-done':
    case 'egg-hatched':
      return null;
  }
}
