import { scenarioStartWorld } from './classroom-scenario';
import { FEEDER_CAPACITY } from './auto-feeder';
import { BACTERIA_STARTER_SCENARIO } from './classroom-scenario-starter';
import { NEWCOMER_SCENARIO } from './classroom-scenario-newcomer';
import { OVERFEEDING_SCENARIO } from './classroom-scenario-overfeeding';
import { ROCK_SCENARIO } from './classroom-scenario-rock';
import { addDecorItem, scaleDecorItem, setDecorInPlace } from './decor-edit';
import { VACATION_SCENARIO } from './classroom-scenario-vacation';
import { WINTER_SCENARIO } from './classroom-scenario-winter';
import { CURRENT_SCENARIO } from './classroom-scenario-current';
import { FIN_ROT_SCENARIO } from './classroom-scenario-fin-rot';
import { VELVET_SCENARIO } from './classroom-scenario-velvet';
import { FUNGUS_SCENARIO } from './classroom-scenario-fungus';
import { MOLT_SCENARIO } from './classroom-scenario-molt';
import { BUBBLE_NEST_SCENARIO } from './classroom-scenario-bubble-nest';
import { TAP_WATER_SCENARIO } from './classroom-scenario-tap-water';
import { DROPSY_SCENARIO } from './classroom-scenario-dropsy';
import { FRY_SCENARIO } from './classroom-scenario-fry';
import { QUARANTINE_SCENARIO } from './classroom-scenario-quarantine';
import { CATAPPA_SCENARIO } from './classroom-scenario-catappa';
import { CARBON_SCENARIO } from './classroom-scenario-carbon';
import { PH_DOSES_SCENARIO } from './classroom-scenario-ph-doses';
import { GLASS_TAP_SCENARIO } from './classroom-scenario-glass-tap';
import { SHRIMP_COLONY_SCENARIO } from './classroom-scenario-shrimp-colony';
import { SLUDGE_SCENARIO } from './classroom-scenario-sludge';
import { SCAVENGERS_SCENARIO } from './classroom-scenario-scavengers';
import { REEF_ANEMONES_SCENARIO } from './classroom-scenario-reef-anemones';
import { NIGHT_REST_SCENARIO } from './classroom-scenario-night-rest';
import { TRANSFER_SCENARIO } from './classroom-scenario-transfer';
import { GRAZER_SCENARIO } from './classroom-scenario-grazer';
import { TAP_RINSE_SCENARIO } from './classroom-scenario-tap-rinse';
import { LAMP_ALGAE_SCENARIO } from './classroom-scenario-lamp-algae';
import { WEEKEND_FEEDER_SCENARIO } from './classroom-scenario-weekend-feeder';
import { HARD_WATER_SCENARIO } from './classroom-scenario-hard-water';
import { NITRATE_PLANTS_SCENARIO } from './classroom-scenario-nitrate-plants';
import { LONELY_SCHOOL_SCENARIO } from './classroom-scenario-lonely-school';
import { WHO_EATS_SCENARIO } from './classroom-scenario-who-eats-whom';
import { DIET_SCENARIO } from './classroom-scenario-diet';
import { CRAMPED_GOLDFISH_SCENARIO } from './classroom-scenario-cramped-goldfish';
import { DEFAULT_DAY_CLOCK } from './daylight';
import { ENVIRONMENT_IDS, type EnvironmentId } from './environment';
import {
  advance,
  advanceToWithFeedings,
  createDefaultWorld,
  doseWorldBacteriaStarterInPlace,
  setWorldCurrentInPlace,
  setWorldFeederInPlace,
} from './world';
import type { World } from './world-types';

/**
 * Non-régression de la simulation (chantier d'assainissement #686) : empreinte de l'état
 * complet du monde à plusieurs instants, pour chaque environnement, avec l'horloge de journée
 * (jour, crépuscule, nuit) et des nourrissages.
 *
 * Une refactorisation ne doit changer **aucune** empreinte : la simulation est déterministe au
 * bit près (`docs/ARCHITECTURE.md`). Si une empreinte change :
 * - pendant une refactorisation : c'est une régression, à corriger ;
 * - pour un changement de comportement voulu (nouvelle fonctionnalité, correctif) : remplacer
 *   les valeurs par celles qu'affiche l'échec, et l'expliquer dans la PR (quels environnements,
 *   pourquoi). Ne jamais les remplacer sans savoir pourquoi elles ont changé.
 */

/** Durée maximale d'un scénario (5 min simulées, rendu logiciel des machines de CI). */
const TIMEOUT_MS = 60_000;

/** Graine des empreintes, celle des captures. */
const SEED = 42;

/** Instants relevés, en pas de simulation (1/60 s) : 10 s, 1 min, 5 min. */
const CHECKPOINTS = [600, 3_600, 18_000] as const;

/** Nourrissages du scénario « nourri » : temps (s) et position (m). */
const FEEDINGS = [
  { time: 5, x: 0, z: 0 },
  { time: 40, x: 0.2, z: -0.1 },
  { time: 120, x: -0.25, z: 0.1 },
];

/**
 * Empreintes attendues : `<environnement>` (horloge de journée, sans nourrissage) et
 * `<environnement>+nourri`, une valeur par instant de `CHECKPOINTS`.
 */
const EXPECTED: Record<string, readonly string[]> = {
  // À 5 min (crépuscule) : poissons diurnes qui se reposent plus près du fond (#222), ici comme
  // dans les scénarios ; instants de plein jour inchangés.
  // Tous : éponge du filtre qui s'encrasse à chaque pas et convertit moins l'azote (#1163).
  // Bac tropical : corydoras qui montent avaler de l'air jusqu'à la surface (#1324).
  // Rond à la surface (#1326) : à 5 min, un corydora vient de la toucher (seul ajout à l'état ;
  // sans `surfaceRipples`, l'empreinte reste `158e1238d0ffb6`).
  tropical: ['16999f049b3aa9', '1f5142ad2a6edd', '1fdfd20cfa4fdf'],
  // Nourri : évitement rapproché vers la nourriture posée au fond, toute proche (#1315).
  'tropical+nourri': ['09ddf423381d58', '034804ef21a9f3', '1df0bacdf8ef12'],
  // Bassin : température ambiante saisonnière dans l'eau (#858, ADR 0186) ; charge des koïs
  // recalée sur leur besoin de capacité (#974, ADR 0201).
  // Koïs de 17 cm, marges et espacement à leur taille (#99, ADR 0233), ici et nourri.
  bassin: ['0f7d0985f924a5', '1cce15a223d023', '0f33caec573d66'],
  // Nourri : koïs qui fouillent le fond tête en bas, granulé posé (#1396).
  'bassin+nourri': ['0478cd32ff5dfe', '1e9b66adfc6068', '0ac02526ce8b9c'],
  // Paludarium et eau froide : charge des sonneurs et des axolotls recalée sur leur besoin de
  // capacité (#972, ADR 0202).
  paludarium: ['137cbd560c4111', '07af0ac8eab12b', '0773f7779c76e1'],
  'paludarium+nourri': ['11a466610bde6b', '1d357818855c27', '1d37323d5c4215'],
  recif: ['07393a17573262', '13fe1d709bee36', '1f5683b9cc7271'],
  'recif+nourri': ['0eefd527e82201', '18a8910e5473c9', '14d64def76cc0d'],
  // Eau froide : axolotls qui marchent plus près du décor, sans s'y figer (#1411).
  eaufroide: ['0852852cd5315b', '02d33401472ee2', '1426141f0f88b1'],
  // Nourri : les granulés lâchés sur le décor ou contre lui glissent au sable libre, hors de sa
  // forme de collision (#1344).
  // L'axolotl affamé rejoint les pastilles du fond et les aspire au museau (#1395).
  // Puis l'axolotl perché au-dessus de sa pastille s'écarte du bois et descend (#1422).
  'eaufroide+nourri': ['03c21bb7dc55a2', '1acd8c48aa05e1', '1ae02b4b898034'],
};

/**
 * Empreintes des bacs de départ de scénarios guidés (ADR 0214), nourris comme
 * `<environnement>+nourri`. « Un coup de pouce aux bactéries » (#1172) : bac neuf, amorce versée
 * au départ ; couvre la maturation du filtre aidée par l'amorce. « Partir en vacances » (#1176) :
 * distributeur posé, sans nourrissage à la main ; couvre la chute de ses rations. « Un nouvel
 * arrivant » (#1177) : bac de départ tel quel, nourri ; couvre l'incubation des points blancs du
 * nouvel arrivant jusqu'à leurs premiers signes. « Trop à manger » (#1178) : sol couvert de
 * restes, eau chargée ; couvre la pourriture des restes de départ et la baisse de l'ammoniaque.
 * « Une roche qui change l'eau » (#1190) : bac sans poissons, roche calcaire posée et agrandie
 * trois fois comme dans la consigne ; couvre la dissolution du calcaire (KH, GH et pH).
 * « L'hiver au bassin » (#1191) : bassin de trois koïs parti le 27 novembre, eau d'un redoux,
 * nourri ; instants relevés comptés depuis son départ (`runFromStart`) ; couvre le refroidissement
 * de l'eau vers l'air de fin d'automne et le repos dû au froid. « Le courant de la rivière »
 * (#1192) : danios et ancistrus, courant fort réglé comme dans la consigne, nourri ; couvre la
 * remontée des poissons de rivière et la dérive des granulés. « La nageoire qui s'effiloche »
 * (#1225) : filtre neuf, nitrites au-dessus du seuil « mauvaise », trois néons aux nageoires
 * effilochées au départ, nourri ; couvre la progression de la pourriture des nageoires. « Le
 * velours n'est pas des points blancs » (#1226) : bac mûr, trois néons au voile doré au départ,
 * nourri ; couvre la progression et la contagion lente du velours sans traitement. « Le coton
 * blanc » (#1227) : filtre neuf, nitrites au-dessus du seuil « mauvaise », trois néons au coton
 * blanc au départ, nourri ; couvre la progression des champignons sans traitement. « La mue des
 * crevettes » (#1228) : bac mûr, six crevettes cerises, nourri ; couvre les mues, les exuvies et
 * leur dissolution. « Le nid de bulles » (#1229) : bac mûr à 24 °C sans chauffage, un couple de
 * gouramis nains, nourri ; couvre la faim et l'eau du nid sans chauffage (aucun nid). « L'eau du
 * robinet » (#1242) : bac mûr, huit néons, chlore d'un changement d'eau non traitée, nourri ;
 * couvre l'eau « mauvaise » par le seul chlore, qui ne part pas sans conditionneur. « Le ventre
 * gonflé » (#1243) : filtre neuf, nitrites « mauvais », un guppy au ventre gonflé et huit néons,
 * nourri ; couvre l'hydropisie qui progresse dans une eau mauvaise, sans isolement. « Les
 * alevins cachés » (#1244) : bac mûr sans plantes, six guppys et une portée de huit alevins,
 * nourri ; couvre la prédation des alevins sans cachette et les portées suivantes. « La
 * quarantaine du nouveau » (#1245) : bac mûr, un platy et huit néons, nourri, sans isolement ;
 * couvre un bac sain où le nouveau nage avec le banc. « La feuille de catappa » (#1246) : bac
 * mûr, huit néons, eau à pH 7,6, nourri, sans feuille ; couvre la lente dérive du pH d'un bac
 * peu chargé. « Le charbon qui avale le médicament » (#1259) : bac mûr, guppys et néons, un
 * porteur des points blancs, charbon actif dans le filtre, nourri, sans traitement ; couvre la
 * contagion dans un bac au charbon. « Le pH, une dose à la fois » (#1260) : bac mûr, huit néons,
 * eau à pH 7,4, nourri, sans dose de régulateur ; couvre la dérive du pH d'une eau un peu basique.
 * « Ne tapez pas sur la vitre » (#1261) : bac mûr, dix néons, nourri, sans tapotement ; couvre un
 * banc de néons seul dans un bac tropical mûr. « La colonie de crevettes cerises » (#1262) : bac
 * mûr sans plantes, six crevettes cerises, nourri ; couvre les couvées de la colonie. « Le bac qui
 * se bouche, le siphon qui sauve » (#1263) : bac mûr, huit néons, dépôts au fond, éponge encrassée,
 * ammoniaque au seuil, nourri ; couvre les dépôts qui pourrissent sur une éponge bouchée. « Les
 * nettoyeurs du fond » (#1274) : bac mûr, huit néons, restes au fond, sans nettoyeur, nourri ;
 * couvre des restes laissés à pourrir dans un bac à l'éponge propre. « Le récif et ses anémones »
 * (#1275) : récif mûr, quatre chirurgiens, sans poisson-clown, nitrates à 25 mg/L, nourri ; couvre un
 * récif aux anémones sans hôte. « La nuit, le bac dort » (#1276) : bac mûr, huit néons et trois
 * corydoras, nourri ; l'heure de départ (17 h) appartient à l'horloge de l'hôte, hors du monde.
 * « Un bac de transfert pour l'achat » (#1277) : bac mûr, huit néons et un platy, eau à 21,5 °C
 * (chauffage réglé dessus) et pH 7,4, nourri ; couvre un bac chauffé sous la référence.
 * « Le brouteur et la plante fragile » (#1278) : bac mûr, huit néons, vitres à 40 % d'algues, nitrates
 * à 10 mg/L, une ludwigia (plante à fort besoin de lumière), nourri ; couvre une plante exigeante.
 * « Le filtre qu'on ne rince pas au robinet » (#1287) : bac mûr, huit néons, éponge encrassée à
 * 80 %, nourri ; couvre une éponge qui se bouche au-delà de l'alerte, sans rinçage.
 * « La lampe et les algues » (#1288) : bac mûr, huit néons, lampe à 14 h, vitres à 40 % d'algues,
 * nitrates à 10 mg/L, une ludwigia, nourri ; couvre des algues qui poussent à la seule lumière.
 * « Le distributeur qui part en week-end » (#1289) : bac mûr, huit néons et quatre platys, sans
 * distributeur, nourri ; couvre un bac peuplé de platys.
 * « L'eau dure et les poissons d'eau douce » (#1290) : bac mûr sans animaux, eau à 18 °dGH et
 * 10 °dKH, nourri ; couvre une dureté de départ écrite dans l'eau.
 * « Les plantes qui boivent les nitrates » (#1291) : bac mûr sans plantes, six néons, nitrates à
 * 24 mg/L et algues à 10 %, nourri ; couvre des algues qui poussent aux seuls nitrates.
 * « Le banc qui se sent seul » (#1302) : bac mûr, deux néons seulement, nourri ; couvre un banc
 * sous son groupe minimal.
 * « Qui mange qui » (#1303) : bac mûr, six néons et six crevettes cerises, nourri ; couvre une
 * colonie de crevettes avec un banc de poissons.
 * « Chacun son régime » (#1304) : bac mûr, six otocinclus déjà carencés, nourri ; couvre une
 * carence alimentaire portée dès le départ.
 * « Les poissons rouges à l’étroit » (#1306) : bac d’eau froide mûr, trois poissons rouges au-delà
 * de la capacité, nourri ; couvre un bac surpeuplé d’eau froide.
 */
const SCENARIO_EXPECTED: Record<string, readonly string[]> = {
  'amorce-bacteries': ['0c23ed5ab6bc8b', '1fa0893416f4a6', '0d9cf9cded0a4e'],
  // Distributeur posé : rations réglées sur le bac, lâchées à 20 cm des vitres (#1296) ;
  // paillettes à mi-chemin, sur le sol libre (#1308) ; ration comptée au granulé, marge de 10 %
  // (#1333).
  'partir-en-vacances': ['0f65134734e309', '1306da9cad362e', '14b6c636052a61'],
  'nouvel-arrivant': ['14bafa36f7c559', '0f2a563f7985cb', '0ec01e642715d5'],
  // Trop à manger, roche calcaire, bac qui se bouche, nettoyeurs du fond, poissons rouges :
  // granulés lâchés sur le décor ou contre lui, qui glissent au sable libre, hors de sa forme
  // de collision (#1344).
  'trop-a-manger': ['13afe918134b2c', '010a6db7227ab7', '056d6361a14873'],
  'roche-calcaire': ['1b6bd7ee71cbfe', '197a73bb3ad419', '167628b4cef548'],
  // Évitement rapproché vers la nourriture posée au fond, toute proche (#1315) : hiver-bassin,
  // nuit-repos, chacun-son-regime.
  // Koïs qui fouillent le fond tête en bas (#1396) : hiver-bassin, poissons-rouges-etroit.
  // Koïs de 17 cm (#99, ADR 0233) : hiver-bassin.
  'hiver-bassin': ['1b699e621884cb', '1946dc84fb8157', '02ab180169a8da'],
  'courant-riviere': ['19a5fc25937b37', '140e8c4a044145', '0113c010c85ab5'],
  'nageoires-effilochees': ['1c113b50905bc8', '0a5928f34599a1', '0f8e3619d9c99f'],
  'velours-dore': ['1090825a6dbea1', '1f7b0161ce84fd', '0aa20d4266d3fd'],
  'coton-blanc': ['01e8f85c26142e', '0bd0ee9a5312bc', '0dd5d077fd9d00'],
  // Broutage des crevettes cerises contre la vitre (#1374), comme colonie-crevettes et
  // qui-mange-qui.
  // À 5 min : relief du diffuseur, que les crevettes enjambent (#62, ADR 0231).
  'mue-des-crevettes': ['1d366795e6497d', '00fcb4efea68e1', '012115b03d3230'],
  'nid-de-bulles': ['07f3137e3d4d2a', '1bb147548a0db6', '00dc515e920add'],
  'eau-du-robinet': ['0a2760b559a1a1', '1083e6cff2d44c', '11f3707e1fcd09'],
  hydropisie: ['1bdbf792cc3343', '0c3acd081c9bd2', '0e4e21b682d7bc'],
  alevins: ['076eedba7ef658', '1acc6d34e52890', '1345cafb106cc1'],
  quarantaine: ['1694038bed84f0', '1baa116cb12885', '19ac5dd2d0750d'],
  catappa: ['1a17e5d8b80492', '11b01c93456003', '0ff04f427ae7a8'],
  'charbon-medicament': ['1c2cada795d4a7', '020101e2c571fc', '01b3ff23363f28'],
  'ph-une-dose': ['0d3684a6912fb0', '1a3129118f78ca', '0b6ce7df6e1acb'],
  'vitre-tapotee': ['1b19c0b7952d42', '1ecb3e4f3b10ed', '042c0ae7a230d7'],
  'colonie-crevettes': ['10ff0ca7c9b1d8', '114983c63f931c', '145a3d8c0ec4b3'],
  'bac-bouche': ['0fc045d07f7a21', '02482259acaa11', '13503ce4f8bccc'],
  'nettoyeurs-fond': ['1781e2558c29be', '12a7564493ea74', '05f3f9b1ac4ecb'],
  // Nitrates à 25 mg/L : les algues poussent au récif et les chirurgiens les picorent (#1394).
  'recif-anemones': ['0cbfa2cd22fb13', '12b1886f4b11eb', '17850fde27d3e4'],
  // Remontée d'air des corydoras jusqu'à la surface (#1324).
  'nuit-repos': ['0d6966cf82db54', '0773885f93427d', '1de3f22920397b'],
  'bac-transfert': ['01c7d15d2afd86', '02532f73811422', '186aa925377d28'],
  'brouteur-plante': ['0091611e608206', '09f78e561faafc', '04a34dc2f5bb6e'],
  'filtre-robinet': ['0e3fb648c1409c', '126bfcf93ffcf5', '1573b4812ce35a'],
  'lampe-algues': ['019ee142ebade9', '165dd0849ec2cf', '0c9b764e6c98cc'],
  'distributeur-week-end': ['1ff5c423819bf7', '107f542dd0f591', '0c9290a0415158'],
  'eau-dure': ['0a05372245fda3', '0b815a02285215', '0a5e68cbe1c196'],
  'plantes-boivent-nitrates': ['13a2378a090ef4', '164d1bd1a1ad6f', '16b5515af5baeb'],
  'banc-seul': ['0c6eb89b0ef0cb', '1febe2dcf5010b', '0809813c70d72c'],
  'qui-mange-qui': ['1ac4033c4bb894', '157f1791d93a89', '142c1f5deaf741'],
  'chacun-son-regime': ['0223b2936e08fc', '1865e2ce88e423', '1fdc5af8e29c03'],
  'poissons-rouges-etroit': ['156d6f2cc71371', '1369ab44871ad4', '0fb52dc2da8740'],
};

/**
 * Heures du distributeur posé dans « Partir en vacances » (#1176) : deux rations dans la fenêtre
 * relevée (horloge partie de midi, 5 min simulées = 6 h de jeu), pour couvrir leur chute.
 */
const VACATION_PRINT_HOURS = [13, 17];

/**
 * Hachage cyrb53 (53 bits) en hexadécimal : rapide, sans dépendance, assez dispersé pour
 * détecter le moindre bit changé dans plusieurs centaines de kilo-octets de JSON.
 */
function cyrb53(text: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

/** Empreinte d'un monde : JSON complet de l'état (objet de données simple, ARCHITECTURE). */
function fingerprint(world: World): string {
  return cyrb53(JSON.stringify(world));
}

function run(environment: EnvironmentId, fed: boolean): string[] {
  return runFrom(createDefaultWorld(SEED, environment), fed);
}

/** Empreintes de `start` avancé jusqu'à chaque instant de `CHECKPOINTS`, nourri ou non. */
function runFrom(start: World, fed: boolean): string[] {
  const prints: string[] = [];
  let world = start;
  for (const tick of CHECKPOINTS) {
    world = fed
      ? advanceToWithFeedings(world, tick / 60, FEEDINGS, DEFAULT_DAY_CLOCK)
      : advance(world, tick - world.tick, DEFAULT_DAY_CLOCK);
    expect(world.tick).toBe(tick);
    prints.push(fingerprint(world));
  }
  return prints;
}

/**
 * Comme `runFrom`, nourri, pour un bac qui ne part pas du temps 0 (#1191) : instants de
 * `CHECKPOINTS` et repas de `FEEDINGS` comptés depuis le pas de départ de `start`.
 */
function runFromStart(start: World): string[] {
  const prints: string[] = [];
  const startTime = start.tick / 60;
  const feedings = FEEDINGS.map((feeding) => ({ ...feeding, time: startTime + feeding.time }));
  let world = start;
  for (const tick of CHECKPOINTS) {
    world = advanceToWithFeedings(world, (start.tick + tick) / 60, feedings, DEFAULT_DAY_CLOCK);
    expect(world.tick).toBe(start.tick + tick);
    prints.push(fingerprint(world));
  }
  return prints;
}

describe('non-régression de la simulation : empreintes de l’état complet', () => {
  it('cyrb53 : stable, sensible à un caractère', () => {
    expect(cyrb53('aqfish')).toBe(cyrb53('aqfish'));
    expect(cyrb53('aqfish')).not.toBe(cyrb53('aqfisH'));
    expect(cyrb53('')).toMatch(/^[0-9a-f]{14}$/);
  });

  it(
    'chaque scénario est déterministe : deux exécutions, mêmes empreintes',
    () => {
      expect(run('tropical', true)).toEqual(run('tropical', true));
    },
    TIMEOUT_MS,
  );

  for (const [name, expected] of Object.entries(EXPECTED)) {
    it(
      `${name} : empreintes enregistrées (toute différence est une régression)`,
      () => {
        const [environment, variant] = name.split('+') as [EnvironmentId, string | undefined];
        const actual = run(environment, variant === 'nourri');
        expect(
          actual,
          `Empreintes de « ${name} » changées. Si le changement de comportement est voulu, ` +
            `remplacer sa ligne de EXPECTED par : ${JSON.stringify(actual)}`,
        ).toEqual(expected);
      },
      TIMEOUT_MS,
    );
  }

  it(
    'bac de départ de « Un coup de pouce aux bactéries », amorce versée (#1172)',
    () => {
      const start = scenarioStartWorld(BACTERIA_STARTER_SCENARIO);
      expect(doseWorldBacteriaStarterInPlace(start).ok).toBe(true);
      const actual = runFrom(start, true);
      expect(
        actual,
        `Empreintes du scénario « amorce-bacteries » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['amorce-bacteries']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Partir en vacances », distributeur posé, sans nourrissage à la main (#1176)',
    () => {
      const start = scenarioStartWorld(VACATION_SCENARIO);
      expect(setWorldFeederInPlace(start, VACATION_PRINT_HOURS)).toBe(true);
      const actual = runFrom(start, false);
      const last = CHECKPOINTS[CHECKPOINTS.length - 1];
      expect(advance(start, last, DEFAULT_DAY_CLOCK).feeder?.stock).toBe(
        FEEDER_CAPACITY - VACATION_PRINT_HOURS.length,
      );
      expect(
        actual,
        `Empreintes du scénario « partir-en-vacances » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['partir-en-vacances']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Un nouvel arrivant », nourri : incubation des points blancs (#1177)',
    () => {
      const start = scenarioStartWorld(NEWCOMER_SCENARIO);
      const actual = runFrom(start, true);
      expect(
        actual,
        `Empreintes du scénario « nouvel-arrivant » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['nouvel-arrivant']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Trop à manger », nourri : pourriture des restes de départ (#1178)',
    () => {
      const start = scenarioStartWorld(OVERFEEDING_SCENARIO);
      const actual = runFrom(start, true);
      expect(
        actual,
        `Empreintes du scénario « trop-a-manger » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['trop-a-manger']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Une roche qui change l’eau », roche calcaire posée : dissolution (#1190)',
    () => {
      const start = scenarioStartWorld(ROCK_SCENARIO);
      let decor = addDecorItem(start.decor, 'limestone', { x: 0, z: -0.1 }, start.seed, 'tropical');
      for (let step = 0; step < 3 && decor !== null; step++) {
        decor = scaleDecorItem(decor, decor.length - 1, 1, 'tropical');
      }
      expect(decor?.at(-1)).toMatchObject({ material: 'limestone', scale: 1.75 });
      setDecorInPlace(start, decor ?? []);
      const actual = runFrom(start, true);
      expect(
        actual,
        `Empreintes du scénario « roche-calcaire » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['roche-calcaire']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « L’hiver au bassin », nourri : refroidissement et repos dû au froid (#1191)',
    () => {
      const actual = runFromStart(scenarioStartWorld(WINTER_SCENARIO));
      expect(
        actual,
        `Empreintes du scénario « hiver-bassin » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['hiver-bassin']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le courant de la rivière », courant fort, nourri : remontée et dérive (#1192)',
    () => {
      const start = scenarioStartWorld(CURRENT_SCENARIO);
      setWorldCurrentInPlace(start, 'fort');
      const actual = runFrom(start, true);
      expect(
        actual,
        `Empreintes du scénario « courant-riviere » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['courant-riviere']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « La nageoire qui s’effiloche », nourri : nageoires effilochées (#1225)',
    () => {
      const actual = runFrom(scenarioStartWorld(FIN_ROT_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « nageoires-effilochees » changées. Si le changement de ` +
          `comportement est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['nageoires-effilochees']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le velours n’est pas des points blancs », nourri : voile doré (#1226)',
    () => {
      const actual = runFrom(scenarioStartWorld(VELVET_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « velours-dore » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['velours-dore']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le coton blanc », nourri : champignons (#1227)',
    () => {
      const actual = runFrom(scenarioStartWorld(FUNGUS_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « coton-blanc » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['coton-blanc']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « La mue des crevettes », nourri : mues et exuvies (#1228)',
    () => {
      const actual = runFrom(scenarioStartWorld(MOLT_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « mue-des-crevettes » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['mue-des-crevettes']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le nid de bulles », nourri : gouramis sans chauffage (#1229)',
    () => {
      const actual = runFrom(scenarioStartWorld(BUBBLE_NEST_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « nid-de-bulles » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['nid-de-bulles']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « L’eau du robinet », nourri : chlore sans conditionneur (#1242)',
    () => {
      const actual = runFrom(scenarioStartWorld(TAP_WATER_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « eau-du-robinet » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['eau-du-robinet']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le ventre gonflé », nourri : hydropisie sans isolement (#1243)',
    () => {
      const actual = runFrom(scenarioStartWorld(DROPSY_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « hydropisie » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['hydropisie']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Les alevins cachés », nourri : alevins sans cachette (#1244)',
    () => {
      const actual = runFrom(scenarioStartWorld(FRY_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « alevins » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['alevins']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « La quarantaine du nouveau », nourri : nouveau mêlé au banc (#1245)',
    () => {
      const actual = runFrom(scenarioStartWorld(QUARANTINE_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « quarantaine » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['quarantaine']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « La feuille de catappa », nourri : eau calcaire sans feuille (#1246)',
    () => {
      const actual = runFrom(scenarioStartWorld(CATAPPA_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « catappa » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['catappa']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le charbon qui avale le médicament », nourri : charbon en place (#1259)',
    () => {
      const actual = runFrom(scenarioStartWorld(CARBON_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « charbon-medicament » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['charbon-medicament']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le pH, une dose à la fois », nourri : pH 7,4, régulateur prêt (#1260)',
    () => {
      const actual = runFrom(scenarioStartWorld(PH_DOSES_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « ph-une-dose » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['ph-une-dose']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Ne tapez pas sur la vitre », nourri : dix néons, aucun tapotement (#1261)',
    () => {
      const actual = runFrom(scenarioStartWorld(GLASS_TAP_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « vitre-tapotee » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['vitre-tapotee']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « La colonie de crevettes cerises », nourri : six crevettes, sans plantes (#1262)',
    () => {
      const actual = runFrom(scenarioStartWorld(SHRIMP_COLONY_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « colonie-crevettes » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['colonie-crevettes']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le bac qui se bouche, le siphon qui sauve », nourri : dépôts et éponge encrassée (#1263)',
    () => {
      const actual = runFrom(scenarioStartWorld(SLUDGE_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « bac-bouche » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['bac-bouche']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Les nettoyeurs du fond », nourri : restes au fond, sans nettoyeur (#1274)',
    () => {
      const actual = runFrom(scenarioStartWorld(SCAVENGERS_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « nettoyeurs-fond » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['nettoyeurs-fond']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le récif et ses anémones », nourri : anémones sans hôte (#1275)',
    () => {
      const actual = runFrom(scenarioStartWorld(REEF_ANEMONES_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « recif-anemones » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['recif-anemones']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « La nuit, le bac dort », nourri : néons et corydoras (#1276)',
    () => {
      const actual = runFrom(scenarioStartWorld(NIGHT_REST_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « nuit-repos » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['nuit-repos']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Un bac de transfert pour l’achat », nourri : néons et platy (#1277)',
    () => {
      const actual = runFrom(scenarioStartWorld(TRANSFER_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « bac-transfert » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['bac-transfert']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le brouteur et la plante fragile », nourri : néons, algues, ludwigia (#1278)',
    () => {
      const actual = runFrom(scenarioStartWorld(GRAZER_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « brouteur-plante » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['brouteur-plante']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le filtre qu’on ne rince pas au robinet », nourri : éponge encrassée (#1287)',
    () => {
      const actual = runFrom(scenarioStartWorld(TAP_RINSE_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « filtre-robinet » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['filtre-robinet']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « La lampe et les algues », nourri : lampe à 14 h, algues (#1288)',
    () => {
      const actual = runFrom(scenarioStartWorld(LAMP_ALGAE_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « lampe-algues » changées. Si le changement de comportement ` +
          `est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['lampe-algues']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le distributeur qui part en week-end », nourri : néons et platys (#1289)',
    () => {
      const actual = runFrom(scenarioStartWorld(WEEKEND_FEEDER_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « distributeur-week-end » changées. Si le changement de ` +
          `comportement est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['distributeur-week-end']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « L’eau dure et les poissons d’eau douce », nourri : eau dure (#1290)',
    () => {
      const actual = runFrom(scenarioStartWorld(HARD_WATER_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « eau-dure » changées. Si le changement de ` +
          `comportement est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['eau-dure']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Les plantes qui boivent les nitrates », nourri : algues aux nitrates (#1291)',
    () => {
      const actual = runFrom(scenarioStartWorld(NITRATE_PLANTS_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « plantes-boivent-nitrates » changées. Si le changement de ` +
          `comportement est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['plantes-boivent-nitrates']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Le banc qui se sent seul », nourri : deux néons (#1302)',
    () => {
      const actual = runFrom(scenarioStartWorld(LONELY_SCHOOL_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « banc-seul » changées. Si le changement de ` +
          `comportement est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['banc-seul']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Qui mange qui », nourri : néons et crevettes cerises (#1303)',
    () => {
      const actual = runFrom(scenarioStartWorld(WHO_EATS_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « qui-mange-qui » changées. Si le changement de ` +
          `comportement est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['qui-mange-qui']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Chacun son régime », nourri : otocinclus carencés (#1304)',
    () => {
      const actual = runFrom(scenarioStartWorld(DIET_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « chacun-son-regime » changées. Si le changement de ` +
          `comportement est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['chacun-son-regime']);
    },
    TIMEOUT_MS,
  );

  it(
    'bac de départ de « Les poissons rouges à l’étroit », nourri : bac surpeuplé (#1306)',
    () => {
      const actual = runFrom(scenarioStartWorld(CRAMPED_GOLDFISH_SCENARIO), true);
      expect(
        actual,
        `Empreintes du scénario « poissons-rouges-etroit » changées. Si le changement de ` +
          `comportement est voulu, remplacer SCENARIO_EXPECTED par : ${JSON.stringify(actual)}`,
      ).toEqual(SCENARIO_EXPECTED['poissons-rouges-etroit']);
    },
    TIMEOUT_MS,
  );

  it('couvre chaque environnement, avec et sans nourrissage', () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(
      ENVIRONMENT_IDS.flatMap((id) => [id, `${id}+nourri`]).sort(),
    );
  });
});
