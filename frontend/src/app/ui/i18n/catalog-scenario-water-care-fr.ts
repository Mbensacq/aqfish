import {
  CATAPPA_DECAY_DAYS,
  CATAPPA_LEAVES,
  CATAPPA_LOW_PH,
  CATAPPA_START_PH,
  CATAPPA_TARGET_PH,
} from '../../sim/classroom-scenario-catappa';
import { CATAPPA_PH_FLOOR } from '../../sim/catappa';
import {
  DROPSY_CHANGE_PERCENT,
  DROPSY_DEFLATE_MINUTES,
  DROPSY_MARGIN_MINUTES,
  DROPSY_START_NITRITE,
  DROPSY_TARGET_NITRITE,
} from '../../sim/classroom-scenario-dropsy';
import {
  FRY_BROOD_MINUTES,
  FRY_PLANTS_TO_ADD,
  FRY_SAVED_MINUTES,
  FRY_TO_SAVE,
} from '../../sim/classroom-scenario-fry';
import {
  QUARANTINE_DAY_MINUTES,
  QUARANTINE_FIRST_LOOK_DAYS,
  QUARANTINE_SCENARIO_DAYS,
} from '../../sim/classroom-scenario-quarantine';
import { TAP_WATER_HARMFUL } from '../../sim/classroom-scenario-tap-water';
import { FIN_ROT_NITRITE } from '../../sim/fin-rot';
import { frenchNumber } from '../../sim/species-sheet';

/**
 * Textes des scénarios de l'épopée « Classe : l'eau et les soins, suite » (v1.57, #1242,
 * #1243, #1244, #1245, #1246, ADR 0214), en français : ceux de la simulation (vérifié par `scenario-texts.spec.ts`). Les
 * indices sont dans `catalog-scenario-hints-fr.ts`.
 */
export const SCENARIO_WATER_CARE_FR = {
  'scenario.condition.chlorineAtMost': 'Chlore : au plus {value} mg/L',
  'scenario.eauRobinet.title': 'L’eau du robinet',
  'scenario.eauRobinet.goal':
    'Comprendre que l’eau du robinet n’est pas prête pour les poissons : son chlore se neutralise au conditionneur, à chaque changement d’eau.',
  'scenario.eauRobinet.conclusion':
    'L’eau du robinet est faite pour nous, pas pour les poissons : son chlore les gêne. Un conditionneur la rend sûre, et il se verse à chaque changement d’eau, avant que l’eau neuve n’entre dans le bac.',
  'scenario.eauRobinet.test.title': 'Lire le tableau de bord et tester l’eau',
  'scenario.eauRobinet.test.action':
    'Regardez le tableau de bord : une alerte « Chlore dans l’eau ». Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.eauRobinet.test.why': `On vient de changer l’eau avec l’eau du robinet, sans la traiter. Le chlore qui la rend potable gêne les poissons dès ${frenchNumber(TAP_WATER_HARMFUL)} mg/L (Merck). Le test de l’eau ne le mesure pas : ammoniaque et nitrites peuvent sembler bons (approximation de jeu).`,
  'scenario.eauRobinet.dose.title': 'Verser le conditionneur',
  'scenario.eauRobinet.dose.action':
    'Réglages, Soins et produits : « Déchlorer » (ou « Liant »). Le chlore disparaît tout de suite.',
  'scenario.eauRobinet.dose.why':
    'Le conditionneur au thiosulfate neutralise le chlore aussitôt (Merck). Changer l’eau ne suffit pas : l’eau neuve, elle aussi, sort du robinet avec son chlore.',
  'scenario.eauRobinet.change.title': 'Changer l’eau, traitée cette fois',
  'scenario.eauRobinet.change.action':
    'Désactivez « Robinet » (eau non traitée) dans Réglages, Soins et produits, puis Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.eauRobinet.change.why':
    'Dans un vrai bac, on verse le conditionneur dans le seau d’eau neuve avant de la mettre dans l’aquarium : les poissons ne rencontrent jamais le chlore.',
  'scenario.eauRobinet.check.title': 'Vérifier qu’il n’y a plus de chlore',
  'scenario.eauRobinet.check.action':
    'Regardez le tableau de bord : plus d’alerte « Chlore dans l’eau ». S’il en reste, versez de nouveau le conditionneur.',
  'scenario.eauRobinet.check.why':
    'Chaque changement d’eau à l’eau non traitée ramène du chlore : il faut traiter l’eau à chaque fois, pas une seule fois pour toutes.',
  'scenario.condition.dropsyVisibleAtMost':
    'Poissons au ventre gonflé (hydropisie), quarantaine comprise : au plus {count}',
  'scenario.hydropisie.title': 'Le ventre gonflé',
  'scenario.hydropisie.goal':
    'Reconnaître l’hydropisie sans la confondre avec une femelle prête à mettre bas, isoler le malade et corriger l’eau, sa cause.',
  'scenario.hydropisie.conclusion':
    'Un ventre gonflé n’est pas toujours une femelle prête à mettre bas : avec des écailles qui se soulèvent, c’est l’hydropisie, une maladie qui vient d’une eau mauvaise longtemps. On isole le malade dans une eau propre, on corrige l’eau du bac, et on agit tôt : au stade des écailles hérissées, il ne guérit plus.',
  'scenario.hydropisie.observe.title': 'Observer le ventre et tester l’eau',
  'scenario.hydropisie.observe.action':
    'Regardez le guppy de côté puis de dessus : son ventre est gonflé. Lisez le tableau de bord (alerte « Hydropisie ») et la jauge NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.hydropisie.observe.why': `Une femelle de guppy prête à mettre bas a aussi le ventre rond, mais ses écailles restent lisses et elle mange et nage normalement (repère d’aquariophile ; le jeu ne simule pas la gestation). L’hydropisie, signe d’une infection interne (Aeromonas, Merck), touche mâles et femelles affaiblis par une eau mauvaise longtemps : ici, les nitrites sont à ${frenchNumber(DROPSY_START_NITRITE)} mg/L, au-dessus du seuil « mauvaise » (${frenchNumber(FIN_ROT_NITRITE)} mg/L).`,
  'scenario.hydropisie.isolate.title': 'Isoler le guppy',
  'scenario.hydropisie.isolate.action': `Sans tarder : Réglages, Bac et milieu, « Isoler en quarantaine », puis « Transférer à l’épuisette » le guppy vers « Quarantaine ». Dans l’eau mauvaise, ses écailles se hérissent après ${DROPSY_MARGIN_MINUTES} minutes de jeu.`,
  'scenario.hydropisie.isolate.why':
    'L’eau neuve de la quarantaine est propre : elle seule fait reculer la maladie, tant que les écailles ne sont pas hérissées « en pomme de pin ». Au stade avancé, le pronostic est réservé : plus de recul (Merck, approximation de jeu pour les délais).',
  'scenario.hydropisie.water.title': `Faire passer les nitrites sous ${frenchNumber(DROPSY_TARGET_NITRITE)} mg/L`,
  'scenario.hydropisie.water.action':
    'Dans le bac principal : Réglages, Eau et matériel, « Changer l’eau », deux fois, en suivant la jauge NO₂⁻.',
  'scenario.hydropisie.water.why': `Les néons restent dans l’eau qui a rendu le guppy malade : affaiblis, ils pourraient l’attraper à leur tour. Un changement d’eau retire ${DROPSY_CHANGE_PERCENT} % des nitrites ; dans la réalité, le traitement du malade passe par un vétérinaire (antibiotique sur ordonnance, Merck).`,
  'scenario.hydropisie.check.title': 'Voir le ventre dégonfler',
  'scenario.hydropisie.check.action': `Laissez tourner (vitesse ×4) et regardez le guppy dans la quarantaine : son ventre dégonfle en ${frenchNumber(DROPSY_DEFLATE_MINUTES)} minutes de jeu environ. Aucun ventre gonflé ne doit rester, ni dans le bac ni en quarantaine.`,
  'scenario.hydropisie.check.why':
    'En eau propre, la maladie prise tôt recule lentement, sans médicament (approximation de jeu). Le guppy pourra revenir dans le bac principal une fois guéri, après une acclimatation.',
  'scenario.condition.fryAliveAtLeast': 'Alevins sauvés, devenus juvéniles : au moins {count}',
  'scenario.alevins.title': 'Les alevins cachés',
  'scenario.alevins.goal':
    'Comprendre pourquoi les alevins disparaissent dans un bac sans plantes, et leur donner des cachettes pour qu’ils grandissent.',
  'scenario.alevins.conclusion':
    'Des alevins qui disparaissent dans une eau bonne ne sont pas malades : les adultes les mangent. Des plantes denses, flottantes surtout, leur donnent des cachettes ; à l’abri, ils grandissent jusqu’à ne plus être des proies.',
  'scenario.alevins.observe.title': 'Observer les alevins et tester l’eau',
  'scenario.alevins.observe.action':
    'Repérez les petits alevins pâles près de leur mère et regardez-les quelques minutes : ils disparaissent un à un. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.alevins.observe.why':
    'L’eau est bonne : elle n’y est pour rien. Les guppys adultes, la mère comprise, mangent les alevins qu’ils attrapent, et rien ne les cache dans ce bac sans plantes (comportement connu des éleveurs ; approximation de jeu pour la vitesse).',
  'scenario.alevins.plant.title': 'Planter des cachettes',
  'scenario.alevins.plant.action': `Réglages, Décor : « Éditer le décor », puis posez au moins ${FRY_PLANTS_TO_ADD} salvinias flottantes, réparties dans le bac.`,
  'scenario.alevins.plant.why':
    'Un alevin nage vers la plante la plus proche et s’y cache : plus la végétation est dense autour de lui, plus il échappe aux adultes. Les guides d’élevage conseillent des massifs denses et des plantes flottantes (approximation de jeu pour l’efficacité).',
  'scenario.alevins.feed.title': 'Nourrir les adultes',
  'scenario.alevins.feed.action': 'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
  'scenario.alevins.feed.why': `Une femelle nourrie, dans une eau bonne, met bas une nouvelle portée toutes les ${FRY_BROOD_MINUTES} minutes de jeu (approximation de jeu : la gestation réelle du guppy dure environ quatre semaines).`,
  'scenario.alevins.check.title': 'Voir grandir les alevins',
  'scenario.alevins.check.action': `Laissez tourner (vitesse ×4) : au moins ${FRY_TO_SAVE} alevins doivent devenir juvéniles, plus grands et moins pâles, après ${FRY_SAVED_MINUTES} minutes de jeu environ.`,
  'scenario.alevins.check.why':
    'Cachés dans les plantes, les alevins échappent aux adultes et grandissent ; une fois adultes, ils ne sont plus des proies. Les éleveurs isolent parfois la mère dans un bac de ponte ; ici, les plantes suffisent (approximation de jeu).',
  'scenario.condition.quarantineDaysAtLeast':
    'En quarantaine sans interruption : {species}, au moins {count} jour(s) de jeu',
  'scenario.quarantaine.title': 'La quarantaine du nouveau',
  'scenario.quarantaine.goal':
    'Apprendre à garder un poisson qui vient d’être acheté à l’écart, assez longtemps et sans interruption, même s’il a l’air sain, avant de le mêler au bac.',
  'scenario.quarantaine.conclusion':
    'Le platy a passé toute sa quarantaine sans signe de maladie : il peut rejoindre les néons. Ramenez-le depuis le groupe « Quarantaine », après l’avoir acclimaté, car l’eau des deux bacs diffère.',
  'scenario.quarantaine.isolate.title': 'Mettre le nouveau à l’écart',
  'scenario.quarantaine.isolate.action':
    'Réglages, Bac et milieu : « Isoler en quarantaine », puis « Transférer à l’épuisette » le platy vers « Quarantaine ».',
  'scenario.quarantaine.isolate.why':
    'Un poisson acheté peut porter une maladie sans aucun signe : on le garde à part avant de le mêler au bac (UC Davis, Merck). Le platy a l’air sain, c’est justement le piège.',
  'scenario.quarantaine.observe.title': 'L’observer un premier jour',
  'scenario.quarantaine.observe.action': `Laissez tourner (vitesse ×4) et regardez le platy dans la quarantaine : nage, appétit, nageoires. La consigne se coche après ${QUARANTINE_FIRST_LOOK_DAYS} jour de jeu (${QUARANTINE_DAY_MINUTES} minutes de jeu) à l’écart.`,
  'scenario.quarantaine.observe.why':
    'On cherche chaque jour les signes d’une maladie : points blancs, nageoires serrées ou effilochées, respiration rapide, refus de manger (UC Davis).',
  'scenario.quarantaine.wait.title': 'Tenir toute la quarantaine',
  'scenario.quarantaine.wait.action': `Gardez le platy à l’écart sans le ramener : la consigne se coche après ${QUARANTINE_SCENARIO_DAYS} jours de jeu d’affilée en quarantaine. Le ramener avant remet le compte à zéro.`,
  'scenario.quarantaine.wait.why': `Une maladie peut couver plusieurs jours avant de se voir : une quarantaine écourtée ne prouve rien. Dans la réalité, elle dure 30 jours (UC Davis) ; ici, le temps est compressé (${QUARANTINE_SCENARIO_DAYS} jours de jeu, approximation de jeu).`,
  'scenario.quarantaine.test.title': 'Tester l’eau du bac principal',
  'scenario.quarantaine.test.action': '« Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.quarantaine.test.why':
    'Le platy reviendra dans cette eau : elle doit être bonne, et proche de celle de la quarantaine, pour une acclimatation douce.',
  'scenario.condition.tanninsAtLeast':
    'Tanins des feuilles de catappa : réserve d’au moins {value} (1 par feuille neuve)',
  'scenario.catappa.title': 'La feuille de catappa',
  'scenario.catappa.goal':
    'Voir comment des feuilles de catappa baissent doucement le pH d’une eau trop calcaire pour les néons, et jusqu’où elles agissent.',
  'scenario.catappa.conclusion':
    'Les feuilles de catappa baissent le pH doucement, sans à-coup, mais leur effet s’arrête quand elles sont décomposées : il faut les remplacer. Elles ne remplacent pas un test de l’eau, et un changement d’eau ramène le pH de l’eau du robinet. Dans un vrai bac très calcaire, les carbonates (KH) amortissent leur effet (Seachem ; approximation de jeu : ici, la dureté ne change pas).',
  'scenario.catappa.test.title': 'Mesurer le pH de départ',
  'scenario.catappa.test.action':
    '« Pharmacie », Tests de l’eau : kit « pH » ; puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.catappa.test.why': `L’eau du robinet de ce bac est calcaire : pH ${frenchNumber(CATAPPA_START_PH)}. Les néons la supportent, mais ils préfèrent une eau plus acide, jusqu’à ${frenchNumber(CATAPPA_TARGET_PH)} (approximation de jeu).`,
  'scenario.catappa.leaves.title': 'Poser des feuilles de catappa',
  'scenario.catappa.leaves.action': `Réglages, Soins et produits : « Ajouter une feuille de catappa », ${CATAPPA_LEAVES} fois.`,
  'scenario.catappa.leaves.why':
    'La feuille de catappa (amandier tropical) libère des tanins qui teintent l’eau de brun et l’acidifient un peu (Seachem). Une seule feuille agit trop lentement dans ce grand bac de 288 litres.',
  'scenario.catappa.ph.title': 'Voir le pH baisser',
  'scenario.catappa.ph.action': `Laissez tourner le bac (vitesse ×4) et suivez la jauge pH jusqu’à ${frenchNumber(CATAPPA_TARGET_PH)}.`,
  'scenario.catappa.ph.why':
    'Les tanins acidifient l’eau peu à peu, sans à-coup : le banc s’y habitue (approximation de jeu). L’eau brunit, ce sont les tanins.',
  'scenario.catappa.low.title': 'Voir jusqu’où elles agissent',
  'scenario.catappa.low.action': `Laissez encore tourner le bac : le pH continue de baisser, de moins en moins vite, jusqu’à ${frenchNumber(CATAPPA_LOW_PH)}.`,
  'scenario.catappa.low.why': `Les tanins tirent le pH vers ${frenchNumber(CATAPPA_PH_FLOOR)}, jamais plus bas, de moins en moins vite : la feuille s’épuise en se décomposant, en ${CATAPPA_DECAY_DAYS} jours de jeu (approximation de jeu).`,
} as const;
