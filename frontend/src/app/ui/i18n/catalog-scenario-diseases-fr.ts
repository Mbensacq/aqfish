import {
  BUBBLE_NEST_COLD,
  BUBBLE_NEST_HEATER,
  BUBBLE_NEST_WARM,
} from '../../sim/classroom-scenario-bubble-nest';
import {
  MOLT_CHECK_DAYS,
  MOLT_EXUVIA_DAYS,
  MOLT_TARGET_EXUVIAE,
} from '../../sim/classroom-scenario-molt';
import {
  FIN_ROT_AFTER_ONE_CHANGE,
  FIN_ROT_CHANGE_PERCENT,
  FIN_ROT_START_NITRITE,
  FIN_ROT_TARGET_NITRITE,
} from '../../sim/classroom-scenario-fin-rot';
import { FIN_ROT_NITRITE } from '../../sim/fin-rot';
import { FUNGUS_CURE_DAYS } from '../../sim/fungus';
import {
  FUNGUS_CHANGE_PERCENT,
  FUNGUS_START_NITRITE,
  FUNGUS_TARGET_NITRITE,
} from '../../sim/classroom-scenario-fungus';
import { VELVET_SALT_DOSE, VELVET_WATCH_DAYS } from '../../sim/classroom-scenario-velvet';
import { frenchNumber } from '../../sim/species-sheet';

/**
 * Catalogue français des scénarios guidés de l'épopée « Classe : les maladies et leurs erreurs »
 * (v1.56, #1225, #1226, #1227, ADR 0214) : textes mot pour mot ceux de la simulation (vérifié par
 * `scenario-texts.spec.ts`), valeurs tirées des constantes du scénario. À part de
 * `catalog-classroom-fr.ts`, qui atteint la limite de taille des fichiers.
 */
export const SCENARIO_DISEASES_FR = {
  'scenario.nageoiresEffilochees.title': 'La nageoire qui s’effiloche',
  'scenario.nageoiresEffilochees.goal':
    'Comprendre qu’une maladie peut venir de l’eau, et qu’on la soigne en corrigeant sa cause plutôt qu’avec un médicament.',
  'scenario.nageoiresEffilochees.conclusion':
    'La pourriture des nageoires vient de l’eau : on ne la soigne pas avec un médicament au hasard, on corrige sa cause. Un bac neuf se peuple petit à petit, on teste l’eau et on la change quand les nitrites montent ; les nageoires repoussent toutes seules.',
  'scenario.nageoiresEffilochees.observe.title': 'Observer les nageoires et tester l’eau',
  'scenario.nageoiresEffilochees.observe.action':
    'Approchez la caméra des néons : certains ont le bord des nageoires déchiré, effiloché. Lisez la jauge NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.nageoiresEffilochees.observe.why': `C’est la pourriture des nageoires, une infection bactérienne (Aeromonas, Merck) : le jeu considère ces bactéries présentes dans tout bac, c’est l’eau chargée qui rend malade (approximation de jeu). Ici, le filtre est neuf et les néons sont arrivés trop tôt : ses bactéries ne transforment pas encore les nitrites, à ${frenchNumber(FIN_ROT_START_NITRITE)} mg/L, au-dessus du seuil « mauvaise » (${frenchNumber(FIN_ROT_NITRITE)} mg/L).`,
  'scenario.nageoiresEffilochees.change.title': 'Changer une partie de l’eau',
  'scenario.nageoiresEffilochees.change.action': 'Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.nageoiresEffilochees.change.why': `Le « Médicament » du jeu ne vise que les parasites et les champignons : ici, il est refusé, et aucun produit ne corrige la cause, l’eau. Un changement d’eau retire tout de suite ${FIN_ROT_CHANGE_PERCENT} % des nitrites. Dans la réalité, le choix d’un antibiotique demande un vétérinaire et un test de laboratoire (Merck).`,
  'scenario.nageoiresEffilochees.nitrite.title': `Faire passer les nitrites sous ${frenchNumber(FIN_ROT_TARGET_NITRITE)} mg/L`,
  'scenario.nageoiresEffilochees.nitrite.action': `Suivez la jauge NO₂⁻ et changez l’eau encore une fois si elle reste au-dessus de ${frenchNumber(FIN_ROT_TARGET_NITRITE)} mg/L.`,
  'scenario.nageoiresEffilochees.nitrite.why': `Un seul changement ne suffit pas : ${frenchNumber(FIN_ROT_START_NITRITE)} mg/L moins ${FIN_ROT_CHANGE_PERCENT} %, il en reste ${frenchNumber(FIN_ROT_AFTER_ONE_CHANGE)} mg/L, encore au-dessus du seuil « mauvaise ». Dans un vrai bac, un filtre neuf met 6 à 8 semaines à s’en charger seul : en attendant, on change l’eau.`,
  'scenario.nageoiresEffilochees.heal.title': 'Voir les nageoires repousser',
  'scenario.nageoiresEffilochees.heal.action':
    'Laissez tourner le bac (vitesse ×4) et regardez les néons de près, jusqu’à ce qu’aucun n’ait plus les nageoires effilochées.',
  'scenario.nageoiresEffilochees.heal.why':
    'L’eau corrigée, la maladie recule toute seule : les nageoires repoussent à peu près en autant de temps que la maladie a duré (approximation de jeu). Plus on corrige l’eau tôt, plus la guérison est rapide.',
  'scenario.condition.velvetVisibleAtMost': 'Poissons au voile doré du velours : au plus {count}',
  'scenario.veloursDore.title': 'Le velours n’est pas des points blancs',
  'scenario.veloursDore.goal':
    'Distinguer deux maladies qui se ressemblent, et comprendre qu’un traitement qui soigne l’une peut ne rien faire à l’autre.',
  'scenario.veloursDore.conclusion':
    'Deux maladies qui se ressemblent ne se soignent pas forcément pareil : le velours est un voile doré, les points blancs des grains bien séparés. Avant de traiter, on regarde de près ; le sel et la chaleur des points blancs ne font rien au velours, le médicament si.',
  'scenario.veloursDore.observe.title': 'Observer le voile et tester l’eau',
  'scenario.veloursDore.observe.action':
    'Approchez la caméra des néons : certains sont couverts d’une fine poudre dorée, pas de gros points blancs bien séparés. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.veloursDore.observe.why':
    'C’est le velours, un parasite (Oodinium) qui couvre la peau d’un voile doré, fin comme une poussière. Les points blancs (Ichthyophthirius) forment, eux, des grains blancs bien séparés. L’eau est bonne : ici, ce n’est pas elle qu’il faut corriger.',
  'scenario.veloursDore.treat.title': 'Traiter au médicament',
  'scenario.veloursDore.treat.action':
    'Réglages, Soins et produits : « Médicament », une dose. Laissez tourner le bac (vitesse ×4) jusqu’à ce que plus aucun néon ne porte le voile.',
  'scenario.veloursDore.treat.why': `Le sel (${frenchNumber(VELVET_SALT_DOSE)} g/L) et la chaleur soignent les points blancs dans le jeu, pas le velours : le voile reste (approximation de jeu, pour distinguer les deux maladies). Le médicament, lui, le fait reculer. En eau douce, aucun traitement propre au velours n’est vérifié : dans un vrai bac, on suit la notice du produit.`,
  'scenario.veloursDore.watch.title': `Garder le traitement ${VELVET_WATCH_DAYS} jours de jeu`,
  'scenario.veloursDore.watch.action': `Laissez tourner le bac (vitesse ×4) jusqu’à ${VELVET_WATCH_DAYS} jours de jeu depuis le début, sans arrêter le traitement.`,
  'scenario.veloursDore.watch.why':
    'Le voile parti, des néons contaminés peuvent encore couver la maladie sans signe : on garde le traitement quelques jours, sinon elle reprend (approximation de jeu).',
  'scenario.veloursDore.check.title': 'Vérifier que le voile n’est pas revenu',
  'scenario.veloursDore.check.action':
    'Regardez les néons de près une dernière fois : plus aucun ne doit porter le voile doré.',
  'scenario.veloursDore.check.why':
    'Un traitement arrêté trop tôt laisse la maladie reprendre là où elle en était : on ne le dit fini qu’après avoir vérifié (approximation de jeu).',
  'scenario.condition.fungusVisibleAtMost':
    'Poissons au coton blanc des champignons : au plus {count}',
  'scenario.cotonBlanc.title': 'Le coton blanc',
  'scenario.cotonBlanc.goal':
    'Comprendre qu’un médicament ne suffit pas toujours : certaines maladies ne guérissent que si l’on corrige aussi l’eau.',
  'scenario.cotonBlanc.conclusion':
    'Le coton blanc des champignons vient d’un poisson affaibli : le médicament seul ne le fait pas partir tant que l’eau reste chargée. On corrige la cause, l’eau, et on traite : les deux ensemble.',
  'scenario.cotonBlanc.observe.title': 'Observer le coton et tester l’eau',
  'scenario.cotonBlanc.observe.action':
    'Approchez la caméra des néons : certains portent des touffes blanches, comme du coton. Lisez la jauge NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.cotonBlanc.observe.why': `Ce sont des champignons (Saprolegnia) : ils ne s’installent que sur un poisson blessé ou affaibli (approximation de jeu). Ici, le filtre est neuf et les néons sont arrivés trop tôt : les nitrites, à ${frenchNumber(FUNGUS_START_NITRITE)} mg/L, dépassent le seuil « mauvaise » (${frenchNumber(FIN_ROT_NITRITE)} mg/L) et affaiblissent les poissons.`,
  'scenario.cotonBlanc.change.title': 'Changer une partie de l’eau',
  'scenario.cotonBlanc.change.action': 'Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.cotonBlanc.change.why': `Le « Médicament » du jeu agit sur les champignons, mais dans une eau chargée il les arrête sans les faire reculer : le coton reste (approximation de jeu). On corrige donc d’abord l’eau : un changement retire tout de suite ${FUNGUS_CHANGE_PERCENT} % des nitrites.`,
  'scenario.cotonBlanc.nitrite.title': `Faire passer les nitrites sous ${frenchNumber(FUNGUS_TARGET_NITRITE)} mg/L`,
  'scenario.cotonBlanc.nitrite.action': `Suivez la jauge NO₂⁻ et changez l’eau encore une fois si elle reste au-dessus de ${frenchNumber(FUNGUS_TARGET_NITRITE)} mg/L.`,
  'scenario.cotonBlanc.nitrite.why':
    'Un seul changement ne suffit pas : il reste encore trop de nitrites, au-dessus du seuil « mauvaise ». Dans un vrai bac, un filtre neuf met 6 à 8 semaines à s’en charger seul : en attendant, on change l’eau.',
  'scenario.cotonBlanc.treat.title': 'Traiter au médicament et voir le coton partir',
  'scenario.cotonBlanc.treat.action':
    'Réglages, Soins et produits : « Médicament », une dose. Laissez tourner le bac (vitesse ×4) jusqu’à ce qu’aucun néon ne porte plus de coton.',
  'scenario.cotonBlanc.treat.why': `L’eau propre ne suffit pas non plus : sans médicament, le coton continue de gagner du terrain. Médicament et eau propre ensemble, il recule en ${FUNGUS_CURE_DAYS} jours de jeu au plus (approximation de jeu). Dans un vrai bac, on suit la notice du produit.`,
  'scenario.condition.exuviaeAtLeast': 'Exuvies au sol : au moins {count}',
  'scenario.mueCrevettes.title': 'La mue des crevettes',
  'scenario.mueCrevettes.goal':
    'Distinguer une mue d’une mort : une carapace vide au sol n’est pas une crevette morte, et on la laisse dans le bac.',
  'scenario.mueCrevettes.conclusion':
    'Une carapace vide au sol est une mue, pas une mort : on compte les crevettes, on teste l’eau, et on laisse l’exuvie, que les crevettes et le bac recyclent seuls.',
  'scenario.mueCrevettes.spot.title': 'Repérer une carapace vide au sol',
  'scenario.mueCrevettes.spot.action':
    'Laissez tourner le bac (vitesse ×4) et regardez le sable : une forme claire de crevette finit par y apparaître.',
  'scenario.mueCrevettes.spot.why':
    'Une crevette grandit en changeant de carapace : elle mue, et laisse au sol son exuvie, une carapace vide et claire. Juste après, elle se cache le temps que sa nouvelle carapace durcisse (approximation de jeu).',
  'scenario.mueCrevettes.test.title': 'Compter les crevettes et tester l’eau',
  'scenario.mueCrevettes.test.action':
    'Comptez les crevettes cerises : aucune ne manque, elles sont au moins six. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.mueCrevettes.test.why':
    'Une crevette morte garde son corps, rouge puis blanchâtre ; une exuvie est vide et transparente. Avant d’agir, on vérifie : si toutes les crevettes sont là et que l’eau est bonne, il n’y a rien à corriger. Changer l’eau par réflexe ne sert à rien ici.',
  'scenario.mueCrevettes.leave.title': `Laisser les exuvies au sol jusqu’à en voir ${MOLT_TARGET_EXUVIAE}`,
  'scenario.mueCrevettes.leave.action': `Ne retirez rien et laissez tourner le bac : d’autres crevettes muent à leur tour, jusqu’à ${MOLT_TARGET_EXUVIAE} carapaces vides au sable en même temps.`,
  'scenario.mueCrevettes.leave.why': `La crevette mange souvent son exuvie, et le bac la recycle : chacune disparaît seule en ${MOLT_EXUVIA_DAYS} jours de jeu. Il n’y a pas à la retirer. Plusieurs carapaces au sol et pourtant aucune crevette en moins : ce sont bien des mues (approximation de jeu).`,
  'scenario.mueCrevettes.check.title': `Recompter les crevettes ${MOLT_CHECK_DAYS} jours plus tard`,
  'scenario.mueCrevettes.check.action':
    'Laissez tourner le bac sans rien retirer, puis comptez de nouveau les crevettes cerises : aucune ne manque.',
  'scenario.mueCrevettes.check.why':
    'Une exuvie au sol n’enlève aucune crevette : le compte le prouve. Une crevette qui mue grandit, et les exuvies apparaissent puis disparaissent d’elles-mêmes, sans geste de notre part (approximation de jeu).',
  'scenario.condition.bubbleNestAtLeast': 'Nid de bulles du gourami : au moins {phase}',
  'scenario.nestPhase.construction': 'en construction',
  'scenario.nestPhase.acheve': 'achevé',
  'scenario.nidBulles.title': 'Le nid de bulles',
  'scenario.nidBulles.goal':
    'Réunir les conditions d’un comportement naturel : le gourami mâle ne bâtit son nid de bulles que dans une eau chaude et calme, bien nourri et en bonne santé.',
  'scenario.nidBulles.conclusion':
    'Un comportement naturel demande ses conditions : de l’eau chaude, une eau calme et un animal bien nourri. Il suffit qu’une seule manque pour que le gourami ne bâtisse pas son nid.',
  'scenario.nidBulles.test.title': 'Regarder la surface et tester l’eau',
  'scenario.nidBulles.test.action':
    'Regardez la surface : aucun nid. Puis « Entretien » en bas : « Fait » sur « Test de l’eau », et lisez la température.',
  'scenario.nidBulles.test.why': `Le gourami mâle souffle à la surface un radeau de bulles collées par sa salive, où la femelle pondra. Il ne le commence que dans une eau d’au moins ${BUBBLE_NEST_WARM} °C ; ici, l’eau est plus fraîche (approximation de jeu ; Seriously Fish : 26 à 28 °C).`,
  'scenario.nidBulles.heat.title': `Régler le chauffage à ${BUBBLE_NEST_HEATER} °C`,
  'scenario.nidBulles.heat.action': `Réglages, Eau et matériel : réglez le chauffage à ${BUBBLE_NEST_HEATER} °C. L’eau se réchauffe peu à peu.`,
  'scenario.nidBulles.heat.why': `Le gourami nain vient d’eaux chaudes, calmes et envahies de plantes d’Asie du Sud (Seriously Fish). Sous ${BUBBLE_NEST_COLD} °C, le mâle abandonne même un nid commencé (approximation de jeu).`,
  'scenario.nidBulles.feed.title': 'Nourrir le couple',
  'scenario.nidBulles.feed.action':
    'Bouton « Nourrir » ou touche G : les gouramis mangent près de la surface. Un repas donné plus tôt dans la séance coche déjà la consigne.',
  'scenario.nidBulles.feed.why':
    'Un mâle affamé ne bâtit pas : il faut qu’il soit bien nourri et en bonne santé. Chauffer sans nourrir ne donne aucun nid, nourrir sans chauffer non plus (approximation de jeu).',
  'scenario.nidBulles.nest.title': 'Voir le nid de bulles achevé',
  'scenario.nidBulles.nest.action':
    'Laissez tourner le bac (vitesse ×4), le courant coupé ou doux : le mâle souffle ses bulles à la surface, puis garde son nid.',
  'scenario.nidBulles.nest.why':
    'Dans la nature, le nid flotte dans une eau sans courant, souvent entre des plantes. Un courant fort le disperse : le mâle n’en bâtit pas. Il le garde et le défait quand les conditions se dégradent (approximation de jeu).',
} as const;
