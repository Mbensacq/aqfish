import {
  HEATWAVE_COOL,
  HEATWAVE_DAYS,
  HEATWAVE_START_WATER,
  KOI_PREFERRED,
} from '../../sim/classroom-scenario-heatwave';
import {
  NEWT_HATCH_MINUTES,
  NEWT_SPAWN_HIGH,
  NEWT_SPAWN_LOW,
} from '../../sim/classroom-scenario-newt-eggs';
import { GENTLE_CURRENT_CM, STRONG_CURRENT_CM } from '../../sim/classroom-scenario-current';
import { ALGAE_LIGHT_LIMIT_HOURS, ALGAE_WATCH_COVERAGE } from '../../sim/algae';
import {
  ALGAE_LIGHT_SCRAPED_MAX,
  ALGAE_LIGHT_START_HOURS,
  ALGAE_LIGHT_START_NITRATE,
  ALGAE_LIGHT_TARGET_COVER,
  DIRTY_FILTER_START_SPONGE,
} from '../../sim/classroom-scenarios';
import {
  STARTER_AMMONIA_OBSERVATION,
  STARTER_DAYS,
  STARTER_POINTS_PER_DAY,
  STARTER_TARGET_MATURITY,
} from '../../sim/classroom-scenario-starter';
import { FILTER_MATURATION_DAYS, NEW_TANK_FILTER } from '../../sim/filter-maturation';
import {
  VACATION_DAYS,
  VACATION_FEEDER_HOUR,
  VACATION_HUNGER_PERCENT,
} from '../../sim/classroom-scenario-vacation';
import { FEEDER_CAPACITY } from '../../sim/auto-feeder';
import { formatHour } from '../../sim/daylight';
import { COMPOUND_THRESHOLDS } from '../../sim/water-quality';
import { frenchNumber } from '../../sim/species-sheet';
import {
  NEWCOMER_INCUBATION_MINUTES,
  NEWCOMER_OBSERVATION_DAYS,
} from '../../sim/classroom-scenario-newcomer';
import { QUARANTINE_ACCLIMATION_REMINDER } from '../../sim/quarantine';
import { OVERFED_DROPS, OVERFEEDING_AMMONIA } from '../../sim/classroom-scenario-overfeeding';
import { ICH_CURE_CYCLES } from '../../sim/treatment';
import { WINTER_COLD, WINTER_DAYS, WINTER_START_WATER } from '../../sim/classroom-scenario-winter';
import { COLD_DORMANT_TEMPERATURE, MAX_POND_TEMPERATURE } from '../../sim/pond-season';
import { ROCK_KH, ROCK_PH, ROCK_START_KH } from '../../sim/classroom-scenario-rock';
import {
  LIMESTONE_INACTIVE_PH,
  LIMESTONE_KH_CEILING,
  LIMESTONE_PH_TARGET,
} from '../../sim/decor-water';

/**
 * Catalogue français des scénarios guidés pour la classe (#1117, ADR 0214) : panneau
 * « Scénario », boutons de lancement et de lien du guide (#1119), message de lien inconnu, et
 * textes du scénario « Le cycle de l'azote », mot pour mot ceux de `sim/classroom-scenario.ts`
 * (vérifié par `scenario-texts.spec.ts`). Les valeurs du scénario « Trop de lumière » viennent
 * de ses constantes (`sim/classroom-scenarios.ts`, #1153) : changer une constante change le texte.
 */
export const CLASSROOM_FR = {
  'scenario.region': 'Scénario guidé',
  'scenario.label': 'Scénario :',
  'scenario.steps': 'Consignes',
  'scenario.why': 'Pourquoi ?',
  'scenario.hint': 'Un indice',
  'scenario.hintLabel': 'Indice :',
  'scenario.showDetails': 'Afficher le détail',
  'scenario.hideDetails': 'Masquer le détail',
  'scenario.measure': 'Mesure : {value} mg/L (objectif : {target} mg/L)',
  'scenario.done': 'Scénario terminé',
  'scenario.savedTank': 'Votre bac enregistré n’est pas modifié : « Quitter » le retrouve.',
  'scenario.quit': 'Quitter le scénario',
  'scenario.printReport': 'Imprimer le bilan',
  'scenario.report.title': 'Bilan du scénario : {title}',
  'scenario.report.duration': 'Durée : {hours} h de jeu',
  'scenario.report.steps': 'Consignes réussies',
  'scenario.report.peaks': 'Mesures relevées',
  'scenario.report.measure': 'Mesure',
  'scenario.report.value': 'Valeur',
  'scenario.report.ammonia': 'Ammoniaque, pic',
  'scenario.report.nitrite': 'Nitrites, pic',
  'scenario.report.nitrate': 'Nitrates, pic',
  'scenario.report.temperature': 'Température de l’eau, du plus bas au plus haut',
  'scenario.report.ph': 'pH, du plus bas au plus haut',
  'scenario.report.mgPerLiter': '{value} mg/L',
  'scenario.report.celsius': '{value} °C',
  'scenario.report.range': '{min} à {max}',
  'scenario.report.curve': 'Courbe de l’eau',
  'scenario.report.curve.ammonia': 'Ammoniaque, en mg/L',
  'scenario.report.curve.nitrite': 'Nitrites, en mg/L',
  'scenario.report.curve.nitrate': 'Nitrates, en mg/L',
  'scenario.report.curve.temperature': 'Température de l’eau, en °C',
  'scenario.report.curve.ph': 'pH de l’eau',
  'scenario.report.curve.hours': '{hours} h',
  'scenario.report.curve.axis': 'Heures de jeu depuis le début du scénario',
  'scenario.report.curve.summary':
    'Courbe : {measure}, sur {hours} h de jeu, de {min} au plus bas à {max} au plus haut.',
  'scenario.report.curve.empty': 'Aucune mesure relevée pendant le scénario.',
  'scenario.report.conclusion': 'Conclusion',
  'scenario.report.privacy':
    'Ce bilan ne contient ni nom ni donnée personnelle, et rien n’est envoyé : il s’imprime depuis le navigateur.',
  'scenario.report.print': 'Imprimer',
  'scenario.report.close': 'Fermer',
  'scenario.teacher.open': 'Fiche de l’enseignant',
  'scenario.teacher.openLabel': 'Fiche de l’enseignant de « {title} »',
  'scenario.teacher.title': 'Fiche de l’enseignant : {title}',
  'scenario.teacher.goal': 'But',
  'scenario.teacher.steps': 'Objectifs, dans l’ordre',
  'scenario.teacher.action': 'À faire :',
  'scenario.teacher.why': 'Pourquoi ?',
  'scenario.teacher.expected': 'Valeur attendue :',
  'scenario.teacher.answer': 'Réponse attendue',
  'scenario.teacher.privacy':
    'Cette fiche ne contient que les données du scénario, et rien n’est envoyé : elle s’imprime depuis votre navigateur.',
  'scenario.class.open': 'Bilan de la classe',
  'scenario.class.title': 'Bilan de la classe',
  'scenario.class.meta': 'Scénarios terminés : {done} sur {total}',
  'scenario.class.scenario': 'Scénario',
  'scenario.class.status': 'Statut',
  'scenario.class.date': 'Terminé le',
  'scenario.class.hints': 'Indices utilisés',
  'scenario.class.status.todo': 'Non commencé',
  'scenario.class.status.running': 'En cours',
  'scenario.class.status.done': 'Terminé',
  'scenario.class.missing': 'non noté',
  'scenario.class.privacy':
    'Ce bilan vient de ce que ce navigateur a noté, sans nom ni donnée personnelle, et rien n’est envoyé : il s’imprime depuis votre navigateur.',
  'scenario.condition.animalsAtLeast': 'Animaux dans le bac : au moins {count}',
  'scenario.condition.animalsAtMost': 'Animaux dans le bac : au plus {count}',
  'scenario.condition.fed': 'Granulés déposés, avec au moins un animal dans le bac',
  'scenario.condition.compoundAtLeast': '{compound} : au moins {value} mg/L',
  'scenario.condition.compoundAtMost': '{compound} : au plus {value} mg/L',
  'scenario.condition.maintenance': '« {task} » noté au journal d’entretien',
  'scenario.condition.temperatureAtMost': 'Eau à {value} °C au plus',
  'scenario.condition.temperatureAtLeast': 'Eau à {value} °C au moins',
  'scenario.condition.heaterAtLeast': 'Chauffage réglé à {value} °C au moins',
  'scenario.condition.ichVisibleAtLeast': 'Poissons aux points blancs visibles : au moins {count}',
  'scenario.condition.ichTreatment': 'Traitement contre les points blancs en cours',
  'scenario.condition.ichInfectedAtMost':
    'Poissons atteints de points blancs, incubation comprise : au plus {count}',
  'scenario.condition.plantsAtLeast': 'Plantes dans le décor : au moins {count}',
  'scenario.condition.phAtLeast': 'pH : au moins {value}',
  'scenario.condition.phAtMost': 'pH : au plus {value}',
  'scenario.condition.khAtLeast': 'KH : au moins {value} °dKH',
  'scenario.condition.lightingAtMost': 'Éclairage : au plus {value} h par jour',
  'scenario.condition.algaeVisibleAtMost': 'Plaques d’algues visibles : au plus {count}',
  'scenario.condition.algaeCoverageAtMost': 'Vitres couvertes d’algues : au plus {value} %',
  'scenario.condition.spongeDirtAtMost': 'Éponge du filtre encrassée : au plus {value} %',
  'scenario.condition.filterMaturityAtLeast': 'Bactéries du filtre : au moins {value} %',
  'scenario.condition.bacteriaStarter': 'Amorce de bactéries versée et active',
  'scenario.condition.feederFilled': 'Distributeur automatique posé et rempli',
  'scenario.condition.daysElapsedAtLeast': 'Jours de jeu écoulés : au moins {count}',
  'scenario.condition.eggsAtLeast': 'Œufs dans le bac : au moins {count}',
  'scenario.condition.eggHatched': 'Œuf éclos : plus aucun œuf dans le bac après la ponte',
  'scenario.condition.animalInQuarantine': 'En quarantaine : {species}',
  'scenario.condition.quarantineTreatment':
    'Traitement contre les points blancs en cours dans la quarantaine',
  'scenario.condition.leftoverFoodAtMost': 'Granulés non mangés dans le bac : au plus {count}',
  'scenario.condition.rationAtMost':
    'Ration : au plus {count} granulés par jour de jeu, en moyenne',
  'scenario.condition.rationKeptDays':
    'Jours de jeu écoulés : au moins {days}, ration d’au plus {count} granulés par jour en moyenne',
  'scenario.condition.currentAtLeast': 'Courant : au moins {level}',
  'scenario.condition.finRotVisibleAtMost': 'Poissons aux nageoires effilochées : au plus {count}',
  'guide.scenarios': 'Scénarios pour la classe',
  'guide.scenarioLaunch': 'Lancer « {title} »',
  'guide.scenarioCopy': 'Copier le lien',
  'guide.scenarioCopyLabel': 'Copier le lien qui ouvre « {title} »',
  'guide.scenarioCopied': 'Lien copié',
  'guide.scenarioDone': 'fait',
  'guide.scenariosClear': 'Effacer ma progression',
  'guide.scenarioProgress.one': '{done} scénario réussi sur {total}',
  'guide.scenarioProgress.many': '{done} scénarios réussis sur {total}',
  'guide.scenarioNextIntro': 'Prochain conseillé : « {title} »',
  'guide.scenarioNext': 'conseillé',
  'guide.scenariosAllDone':
    'Tous les scénarios sont réussis, bravo. Vous pouvez les refaire, ou effacer votre progression pour reprendre le parcours.',
  'guide.scenarioCopyFailed': 'Copie refusée. Lien à copier : {url}',
  'guide.scenarioFilter': 'Niveau',
  'guide.scenarioFilterAll': 'Tous',
  'guide.level.decouverte': 'Découverte',
  'guide.level.intermediaire': 'Intermédiaire',
  'guide.scenarioMeta': '{level}, environ {minutes} min',
  'scenario.unknownLink':
    'Le scénario « {id} » n’existe pas : votre bac habituel est affiché. Les scénarios sont dans le guide du débutant.',
  'scenario.unknownLinkClose': 'Fermer',
  'scenario.import.open': 'Importer un scénario (fichier JSON)',
  'scenario.import.note':
    'Un scénario écrit par l’enseignant : il n’est pas enregistré, et votre bac non plus.',
  'scenario.export.open': 'Exporter ce scénario',
  'scenario.export.openLabel': 'Exporter « {title} » en fichier JSON',
  'scenario.preview.label': 'Aperçu de « {title} »',
  'scenario.preview.environment': 'Milieu :',
  'scenario.preview.animals': 'Animaux :',
  'scenario.preview.noAnimals': 'aucun',
  'scenario.preview.animal': '{name} ({count})',
  'scenario.preview.steps': 'Consignes :',
  'scenario.preview.startDay': 'Départ :',
  'scenario.preview.startDayValue': 'le {date} ({season})',
  'scenario.import.running':
    'Scénario importé d’un fichier : il ne compte pas dans votre progression.',
  'scenario.cycleAzote.title': 'Le cycle de l’azote',
  'scenario.cycleAzote.goal':
    'Comprendre comment un filtre neuf apprend à éliminer les déchets des poissons : l’ammoniaque monte, puis les nitrites, puis les nitrates.',
  'scenario.cycleAzote.conclusion':
    'Vous avez suivi le cycle de l’azote : ammoniaque, puis nitrites, puis nitrates. Dans un vrai bac, il dure 6 à 8 semaines ; ici, quelques heures de jeu.',
  'scenario.cycleAzote.addFish.title': 'Ajouter trois poissons',
  'scenario.cycleAzote.addFish.action':
    'Réglages, Population : trois petits poissons (néons ou guppys).',
  'scenario.cycleAzote.addFish.why':
    'Le bac est neuf et vide : son filtre contient encore très peu de bactéries.',
  'scenario.cycleAzote.feed.title': 'Nourrir',
  'scenario.cycleAzote.feed.action': 'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
  'scenario.cycleAzote.feed.why':
    'Les déchets des poissons et les restes de nourriture produisent de l’ammoniaque.',
  'scenario.cycleAzote.ammonia.title': 'Observer la montée de l’ammoniaque',
  'scenario.cycleAzote.ammonia.action':
    'Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour ; suivez la courbe NH₃/NH₄⁺.',
  'scenario.cycleAzote.ammonia.why':
    'Un filtre neuf demande 6 à 8 semaines pour éliminer l’ammoniaque (UF/IFAS) : elle s’accumule d’abord. Seuil d’observation : approximation de jeu.',
  'scenario.cycleAzote.nitrite.title': 'Observer la montée des nitrites',
  'scenario.cycleAzote.nitrite.action': 'Continuez à nourrir chaque jour ; suivez la courbe NO₂⁻.',
  'scenario.cycleAzote.nitrite.why':
    'Des bactéries transforment l’ammoniaque en nitrites, que d’autres transforment ensuite en nitrates : le pic des nitrites suit celui de l’ammoniaque. Seuil d’observation : approximation de jeu.',
  'scenario.cycleAzote.testWater.title': 'Mesurer l’eau',
  'scenario.cycleAzote.testWater.action':
    'Notez les valeurs des jauges, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.cycleAzote.testWater.why':
    'Un test montre le problème avant que les poissons en souffrent.',
  'scenario.cycleAzote.changeWater.title': 'Changer une partie de l’eau',
  'scenario.cycleAzote.changeWater.action': 'Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.cycleAzote.changeWater.why':
    'Changer 25 à 50 % de l’eau dilue l’ammoniaque et les nitrites pendant que le filtre mûrit (UF/IFAS).',
  'scenario.tropDePoissons.title': 'Trop de poissons',
  'scenario.tropDePoissons.goal':
    'Voir qu’un bac trop peuplé se pollue plus vite que son filtre ne le nettoie, et comment y remédier.',
  'scenario.tropDePoissons.conclusion':
    'Un bac surpeuplé se pollue plus vite que son filtre ne le nettoie. Des poissons moins nombreux, nourris raisonnablement, et des changements d’eau réguliers gardent l’eau saine.',
  'scenario.tropDePoissons.feed.title': 'Nourrir',
  'scenario.tropDePoissons.feed.action':
    'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
  'scenario.tropDePoissons.feed.why':
    'La pollution suit ce qu’on donne à manger : plus de poissons, plus de nourriture, donc plus d’ammoniaque (Global Seafood Alliance).',
  'scenario.tropDePoissons.ammonia.title': 'Observer la montée de l’ammoniaque',
  'scenario.tropDePoissons.ammonia.action':
    'Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour ; suivez la courbe NH₃/NH₄⁺.',
  'scenario.tropDePoissons.ammonia.why':
    'Cinquante animaux dépassent la capacité de ce bac : son filtre, pourtant mûr, n’élimine plus toute l’ammoniaque. Avec 24 animaux, elle reste sous ce seuil. Seuil d’observation : approximation de jeu.',
  'scenario.tropDePoissons.testWater.title': 'Mesurer l’eau',
  'scenario.tropDePoissons.testWater.action':
    'Notez les valeurs des jauges, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.tropDePoissons.testWater.why':
    'Un test montre le problème avant que les poissons en souffrent.',
  'scenario.tropDePoissons.remove.title': 'Retirer des animaux',
  'scenario.tropDePoissons.remove.action':
    'Réglages, Population : 24 animaux au plus, toutes espèces comprises.',
  'scenario.tropDePoissons.remove.why':
    'Il faut de 1,5 à 2 L d’eau par cm de poisson tropical adulte (RSPCA) ; la capacité affichée dans Réglages, Population le calcule pour chaque espèce.',
  'scenario.tropDePoissons.changeWater.title': 'Changer une partie de l’eau',
  'scenario.tropDePoissons.changeWater.action': 'Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.tropDePoissons.changeWater.why':
    'Moins de poissons produisent moins de déchets ; changer une partie de l’eau retire tout de suite une partie de l’ammoniaque déjà là (UF/IFAS).',
  'scenario.panneChauffage.title': 'La panne de chauffage',
  'scenario.panneChauffage.goal':
    'Relier la température de l’eau à la santé des poissons tropicaux : une panne de chauffage les affaiblit et favorise les points blancs.',
  'scenario.panneChauffage.conclusion':
    'Une panne de chauffage refroidit l’eau en quelques heures et affaiblit les poissons tropicaux. Contre les points blancs : remonter la température, puis traiter plusieurs jours de suite (Réglages, Soins et produits).',
  'scenario.panneChauffage.cooling.title': 'Observer la baisse de température',
  'scenario.panneChauffage.cooling.action':
    'Laissez tourner le bac (vitesse ×4) ; suivez la température de l’eau jusqu’à 18 °C.',
  'scenario.panneChauffage.cooling.why':
    'Le chauffage est tombé en panne cette nuit : l’eau, déjà à 20 °C, descend vers la température de la pièce (16 °C, approximation de jeu), loin des 24 °C où vivent les néons et les guppys.',
  'scenario.panneChauffage.testWater.title': 'Mesurer l’eau',
  'scenario.panneChauffage.testWater.action':
    'Notez la température, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.panneChauffage.testWater.why':
    'Le test confirme ce que montre le thermomètre : l’eau est trop froide pour ces poissons.',
  'scenario.panneChauffage.spots.title': 'Repérer les points blancs',
  'scenario.panneChauffage.spots.action':
    'Regardez les poissons de près : des points blancs apparaissent sur la peau et les nageoires.',
  'scenario.panneChauffage.spots.why':
    'Un brusque changement de température stresse les poissons, et le parasite des points blancs en profite (approximation de jeu). Sans traitement, il peut tuer beaucoup de poissons d’un coup (Merck).',
  'scenario.panneChauffage.heater.title': 'Réparer le chauffage',
  'scenario.panneChauffage.heater.action':
    'Réglages, Eau et matériel : remettez le chauffage à 24 °C.',
  'scenario.panneChauffage.heater.why':
    'Un chauffage à thermostat garde l’eau à la température de l’espèce, quelle que soit celle de la pièce.',
  'scenario.panneChauffage.warm.title': 'Laisser l’eau se réchauffer',
  'scenario.panneChauffage.warm.action':
    'Suivez la température : l’eau remonte doucement jusqu’à 23 °C au moins.',
  'scenario.panneChauffage.warm.why':
    'Au chaud, le parasite boucle son cycle plus vite : un traitement répété en vient à bout plus tôt (aquariumscience.org, source secondaire). La chaleur seule ne guérit pas.',
  'scenario.plantesNitrates.title': 'Les plantes et les nitrates',
  'scenario.plantesNitrates.goal':
    'Montrer que les plantes retirent de l’eau une partie de l’azote produit par les poissons.',
  'scenario.plantesNitrates.conclusion':
    'Les plantes retirent de l’eau une partie de l’azote que produisent les poissons. Elles ne remplacent pas les changements d’eau, mais un bac bien planté se pollue moins vite.',
  'scenario.plantesNitrates.testWater.title': 'Mesurer l’eau',
  'scenario.plantesNitrates.testWater.action':
    'Notez les nitrates (jauge NO₃⁻), puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.plantesNitrates.testWater.why':
    'Ce bac sans plantes tourne depuis longtemps : les nitrates, dernier maillon du cycle de l’azote, s’y accumulent (30 mg/L). Le filtre ne les retire pas ; un changement d’eau, si (UF/IFAS).',
  'scenario.plantesNitrates.plant.title': 'Planter',
  'scenario.plantesNitrates.plant.action':
    'Réglages, Décor : « Éditer le décor », puis posez au moins 10 plantes. La salvinia flottante absorbe le plus.',
  'scenario.plantesNitrates.plant.why':
    'Les plantes prennent l’azote dissous pour pousser : l’ammonium d’abord, puis les nitrates. Les plantes flottantes en prennent plus que les plantes à tige (Reddy et De Busk 1985).',
  'scenario.plantesNitrates.feed.title': 'Nourrir',
  'scenario.plantesNitrates.feed.action':
    'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
  'scenario.plantesNitrates.feed.why':
    'Les poissons continuent de produire de l’azote : pour que les nitrates baissent, les plantes doivent en prendre plus que les poissons n’en rejettent.',
  'scenario.plantesNitrates.nitrate.title': 'Laisser pousser et suivre les nitrates',
  'scenario.plantesNitrates.nitrate.action':
    'Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour ; suivez la courbe NO₃⁻ jusqu’à 27 mg/L.',
  'scenario.plantesNitrates.nitrate.why':
    'Sans changement d’eau, ce sont les plantes qui font baisser les nitrates, et d’autant plus qu’elles poussent. Seuil d’observation : approximation de jeu.',
  'scenario.phDerive.title': 'Le pH qui dérive',
  'scenario.phDerive.goal':
    'Observer qu’un pH qui dérive se corrige par des changements d’eau, mesure après mesure.',
  'scenario.phDerive.conclusion':
    'Le pH d’un bac peuplé baisse doucement avec le temps. Des changements d’eau réguliers le gardent dans la plage des espèces ; un régulateur ne corrige qu’à petits pas, et ne remplace pas un test.',
  'scenario.phDerive.testWater.title': 'Mesurer le pH',
  'scenario.phDerive.testWater.action':
    'Notez le pH (jauge pH), puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.phDerive.testWater.why':
    'Dans un bac peuplé, la transformation des déchets en nitrates acidifie l’eau : sans changement d’eau, le pH baisse peu à peu (UF/IFAS, Merck). Ici, il est à 6,4, sous la plage des guppys (6,5 à 8,5, approximation de jeu) : la jauge est au rouge.',
  'scenario.phDerive.changeWater.title': 'Changer une partie de l’eau',
  'scenario.phDerive.changeWater.action': 'Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.phDerive.changeWater.why':
    'L’eau neuve (pH 7 dans ce bac) remonte le pH : en remplacer 30 % le rapproche de 30 % du chemin (approximation de jeu).',
  'scenario.phDerive.tolerated.title': 'Revenir dans la plage des guppys',
  'scenario.phDerive.tolerated.action':
    'Regardez la jauge pH : elle passe à l’orange au-dessus de 6,5.',
  'scenario.phDerive.tolerated.why':
    'Dans leur plage tolérée, la santé des guppys cesse de baisser. La plupart des poissons d’eau douce supportent des changements lents de pH entre 5,5 et 8,5 (VIN/WSAVA).',
  'scenario.phDerive.ideal.title': 'Atteindre le pH idéal',
  'scenario.phDerive.ideal.action':
    'Changez encore l’eau, ou Réglages, Soins et produits : « pH + », une dose à la fois, jusqu’à 6,8 au moins.',
  'scenario.phDerive.ideal.why':
    'Un pH qui change brusquement fait du tort aux animaux : on le corrige pas à pas. Le régulateur est limité à trois doses par jour de jeu (approximation de jeu). À 6,8, la jauge passe au vert.',
  'scenario.poissonMalade.title': 'Le poisson malade',
  'scenario.poissonMalade.goal':
    'Apprendre à repérer une maladie contagieuse et à la soigner jusqu’au bout.',
  'scenario.poissonMalade.conclusion':
    'Les points blancs sont des parasites contagieux. On les repère tôt, on remonte la température sans dépasser la plage des espèces, puis on traite plusieurs jours de suite, jusqu’au bout.',
  'scenario.poissonMalade.spots.title': 'Repérer les points blancs',
  'scenario.poissonMalade.spots.action':
    'Laissez tourner le bac (vitesse ×4) et regardez les poissons de près : des points blancs apparaissent sur la peau et les nageoires.',
  'scenario.poissonMalade.spots.why':
    'Ce sont des parasites (Ichthyophthirius). Sans traitement, ils peuvent tuer beaucoup de poissons d’un coup (Merck), et ils passent d’un poisson à l’autre dans le bac.',
  'scenario.poissonMalade.heat.title': 'Remonter la température',
  'scenario.poissonMalade.heat.action':
    'Réglages, Soins et produits : « Chaleur », un degré à la fois, jusqu’à 26 °C.',
  'scenario.poissonMalade.heat.why':
    'La fiche des néons donne leur plage tolérée : 20 à 26 °C (FishBase) ; on ne la dépasse pas. Au chaud, le parasite boucle son cycle plus vite : le traitement agit plus tôt (aquariumscience.org, source secondaire). La chaleur seule ne guérit pas.',
  'scenario.poissonMalade.treat.title': 'Traiter',
  'scenario.poissonMalade.treat.action':
    'Réglages, Soins et produits : « Médicament », une dose ; puis une autre tous les deux jours de jeu.',
  'scenario.poissonMalade.treat.why':
    'Le médicament ne tue que les parasites qui nagent librement, pas ceux déjà sous la peau : il faut traiter plusieurs jours de suite (Texas A&M). Notice du produit : une dose les jours 1 et 3 (Sera).',
  'scenario.poissonMalade.cured.title': 'Constater la guérison',
  'scenario.poissonMalade.cured.action':
    'Laissez tourner le bac (vitesse ×4), en redosant le médicament : les points reculent, puis disparaissent.',
  'scenario.poissonMalade.cured.why':
    'Au-dessus de 24 °C, il faut traiter au moins cinq cycles du parasite, un par jour (aquariumscience.org, source secondaire ; Texas A&M). Arrêter trop tôt, et la maladie reprend.',
  'scenario.tropDeLumiere.title': 'Trop de lumière, trop d’algues',
  'scenario.tropDeLumiere.goal':
    'Relier la durée d’éclairage à la pousse des algues, et traiter la cause avant le symptôme.',
  'scenario.tropDeLumiere.conclusion':
    'Trop de lumière nourrit les algues. On règle d’abord la durée d’éclairage, puis on nettoie les vitres : nettoyer sans changer la lumière ne fait que repousser le problème.',
  'scenario.tropDeLumiere.light.title': 'Réduire la durée d’éclairage',
  'scenario.tropDeLumiere.light.action': `Réglages, Eau et matériel : « Éclairage », ${ALGAE_LIGHT_LIMIT_HOURS} h par jour au plus.`,
  'scenario.tropDeLumiere.light.why': `La lampe reste allumée ${ALGAE_LIGHT_START_HOURS} h par jour. On conseille souvent 8 à 10 h : au-delà de ${ALGAE_LIGHT_LIMIT_HOURS} h, les algues profitent du surplus de lumière (approximation de jeu).`,
  'scenario.tropDeLumiere.note.title': 'Relever les algues visibles',
  'scenario.tropDeLumiere.note.action':
    'Comptez les taches d’algues sur les vitres, notez les nitrates, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.tropDeLumiere.note.why': `Les algues poussent quand la lumière dure trop ou quand les nitrates sont élevés. Ici, les nitrates sont bas (${ALGAE_LIGHT_START_NITRATE} mg/L) : la lumière est la cause (approximation de jeu).`,
  'scenario.tropDeLumiere.scrape.title': 'Nettoyer à la raclette',
  'scenario.tropDeLumiere.scrape.action': `Barre du bas : « Raclette », puis cliquez sur les taches d’algues ; ${ALGAE_LIGHT_SCRAPED_MAX} au plus doivent rester.`,
  'scenario.tropDeLumiere.scrape.why':
    'La raclette retire les algues des vitres, mais pas leur cause : sans moins de lumière, elles repoussent.',
  'scenario.tropDeLumiere.coverage.title': 'Voir le taux d’algues redescendre',
  'scenario.tropDeLumiere.coverage.action': `Continuez à racler jusqu’à ce que l’alerte sur les algues disparaisse : vitres couvertes à ${Math.round(ALGAE_LIGHT_TARGET_COVER * 100)} % au plus.`,
  'scenario.tropDeLumiere.coverage.why': `Sous ${Math.round(ALGAE_WATCH_COVERAGE * 100)} % de vitres couvertes, l’alerte disparaît. Avec ${ALGAE_LIGHT_LIMIT_HOURS} h d’éclairage et peu de nitrates, les algues ne repoussent plus (approximation de jeu).`,
  'scenario.filtreEncrasse.title': 'Le filtre encrassé',
  'scenario.filtreEncrasse.goal':
    'Comprendre pourquoi une éponge bouchée épure mal, et pourquoi on la rince en douceur : ses bactéries font disparaître l’ammoniaque puis les nitrites.',
  'scenario.filtreEncrasse.conclusion':
    'Une éponge encrassée laisse passer moins d’eau vers ses bactéries : le filtre épure moins bien. On la rince régulièrement, mais en douceur : dans l’eau du bac, elle redevient propre et garde ses bactéries, qui font disparaître l’ammoniaque puis les nitrites.',
  'scenario.filtreEncrasse.test.title': 'Constater et tester l’eau',
  'scenario.filtreEncrasse.test.action':
    'Lisez les jauges NH₃/NH₄⁺ et NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.filtreEncrasse.test.why': `Le filtre n’a pas été nettoyé depuis longtemps : son éponge est encrassée à ${Math.round(DIRTY_FILTER_START_SPONGE * 100)} % (alerte « Filtre encrassé ») et l’eau est chargée, ammoniaque et nitrites dépassent le seuil « à surveiller ». Les bactéries du filtre ont besoin d’oxygène (UF/IFAS) : une éponge bouchée en laisse passer moins, et le filtre épure moins bien (approximation de jeu).`,
  'scenario.filtreEncrasse.rinse.title': 'Rincer l’éponge dans l’eau du bac',
  'scenario.filtreEncrasse.rinse.action':
    '« Entretien » en bas, puis « Entretenir le bac » : à l’étape « Le filtre », rincez l’éponge « Dans l’eau du bac ».',
  'scenario.filtreEncrasse.rinse.why':
    'Rincée, l’éponge redevient propre et l’eau traverse de nouveau tout le filtre. Le chlore du robinet tue aussi ses bactéries : on la rince dans de l’eau retirée du bac. Dans le jeu, un rinçage au robinet en tue la moitié (approximation de jeu).',
  'scenario.filtreEncrasse.ammonia.title': 'Voir l’ammoniaque redescendre',
  'scenario.filtreEncrasse.ammonia.action':
    'Laissez tourner le bac (vitesse ×4) ; suivez la courbe NH₃/NH₄⁺ jusqu’à 0,5 mg/L au plus.',
  'scenario.filtreEncrasse.ammonia.why':
    'Les bactéries du filtre transforment l’ammoniaque en nitrites. Éponge rincée, l’eau les traverse de nouveau : l’ammoniaque baisse en un jour de jeu environ ; éponge bouchée, il en faudrait plusieurs (approximation de jeu).',
  'scenario.filtreEncrasse.nitrite.title': 'Voir les nitrites redescendre',
  'scenario.filtreEncrasse.nitrite.action':
    'Continuez ; suivez la courbe NO₂⁻ jusqu’à 0,1 mg/L au plus.',
  'scenario.filtreEncrasse.nitrite.why':
    'D’autres bactéries du filtre transforment ensuite les nitrites en nitrates ; un changement d’eau fait baisser les nitrates (UF/IFAS).',
  'scenario.amorceBacteries.title': 'Un coup de pouce aux bactéries',
  'scenario.amorceBacteries.goal':
    'Comprendre à quoi sert une amorce de bactéries dans un bac neuf : elle fait mûrir le filtre plus vite, sans nettoyer l’eau tout de suite.',
  'scenario.amorceBacteries.conclusion':
    'Une amorce de bactéries ne nettoie pas l’eau : elle aide le filtre à mûrir plus vite. Son efficacité réelle varie selon les produits (non vérifiée de façon indépendante) : on continue à tester l’eau et on ajoute les poissons peu à peu.',
  'scenario.amorceBacteries.test.title': 'Tester l’eau du bac neuf',
  'scenario.amorceBacteries.test.action':
    'Lisez la jauge NH₃/NH₄⁺, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.amorceBacteries.test.why': `Le bac et son filtre sont neufs : le filtre n’a que ${Math.round(NEW_TANK_FILTER * 100)} % des bactéries d’un filtre mûr (approximation de jeu). Seul, il lui faut 6 à 8 semaines pour éliminer l’ammoniaque des poissons (UF/IFAS) ; dans le jeu, ${FILTER_MATURATION_DAYS / 7} semaines de jeu.`,
  'scenario.amorceBacteries.dose.title': 'Verser l’amorce',
  'scenario.amorceBacteries.dose.action': 'Réglages, Soins et produits : « Bactéries », une dose.',
  'scenario.amorceBacteries.dose.why': `Une amorce apporte des bactéries nitrifiantes vivantes. Elle n’a aucun effet immédiat sur l’eau : elle fait mûrir le filtre pendant ${STARTER_DAYS} jours de jeu (étiquette Stability, source secondaire). Une deuxième dose est refusée tant que la première agit : en verser plus n’accélère rien (approximation de jeu).`,
  'scenario.amorceBacteries.feed.title': 'Nourrir',
  'scenario.amorceBacteries.feed.action':
    'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
  'scenario.amorceBacteries.feed.why':
    'Les poissons nourris produisent l’ammoniaque que les bactéries du filtre transforment. Dans un vrai bac, elles en ont besoin pour se multiplier ; le jeu ne le simule pas (approximation de jeu).',
  'scenario.amorceBacteries.maturity.title': 'Suivre les bactéries du filtre',
  'scenario.amorceBacteries.maturity.action': `Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour : la consigne se coche quand le filtre a ${Math.round(STARTER_TARGET_MATURITY * 100)} % de ses bactéries.`,
  'scenario.amorceBacteries.maturity.why': `Avec l’amorce, le filtre gagne environ ${STARTER_POINTS_PER_DAY} points par jour de jeu. Sans elle, il n’atteindrait qu’environ 8 % à la fin de la séance, et le dernier jour l’ammoniaque dépasserait ${frenchNumber(STARTER_AMMONIA_OBSERVATION)} mg/L (approximation de jeu).`,
  'scenario.partirEnVacances.title': 'Partir en vacances',
  'scenario.partirEnVacances.goal':
    'Préparer le bac à une semaine d’absence : un distributeur automatique, une petite ration par jour, et l’eau reste saine sans surnourrir.',
  'scenario.partirEnVacances.conclusion':
    'Le distributeur a nourri les poissons pendant votre absence, une petite ration par jour. Au retour, on teste l’eau, on remplit le distributeur et on reprend l’entretien habituel.',
  'scenario.partirEnVacances.change.title': 'Changer l’eau avant de partir',
  'scenario.partirEnVacances.change.action': 'Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.partirEnVacances.change.why':
    'Partir avec une eau propre laisse de la marge pendant l’absence : les déchets de la semaine s’ajoutent à une eau peu chargée (approximation de jeu).',
  'scenario.partirEnVacances.feeder.title': 'Poser le distributeur',
  'scenario.partirEnVacances.feeder.action': `« Entretien » en bas, puis « Poser un distributeur » : il est posé plein, réglé sur une ration par jour à ${formatHour(VACATION_FEEDER_HOUR)}.`,
  'scenario.partirEnVacances.feeder.why': `Un poisson tropical adulte en bonne santé supporte quelques jours sans manger (Aquarium Co-Op, Petco) ; pour une semaine, le distributeur lui évite de jeûner. Le distributeur contient ${FEEDER_CAPACITY} rations, deux semaines à une ration par jour (approximation de jeu).`,
  'scenario.partirEnVacances.away.title': 'Partir une semaine',
  'scenario.partirEnVacances.away.action': `Laissez tourner le bac (vitesse ×4) sans nourrir à la main : la consigne se coche après ${VACATION_DAYS} jours de jeu.`,
  'scenario.partirEnVacances.away.why': `Une seule ration par jour suffit : mieux vaut un peu moins de nourriture que trop (Aquarium Co-Op, Petco), les restes polluent l’eau. Sans distributeur, la faim moyenne des poissons dépasserait ${VACATION_HUNGER_PERCENT} % le dernier jour (approximation de jeu).`,
  'scenario.partirEnVacances.test.title': 'Tester l’eau au retour',
  'scenario.partirEnVacances.test.action':
    'Lisez la jauge NH₃/NH₄⁺, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.partirEnVacances.test.why': `Avec une ration par jour, l’ammoniaque reste sous ${frenchNumber(COMPOUND_THRESHOLDS.ammonia.watch)} mg/L, le seuil « à surveiller » de la jauge, et les poissons n’ont pas jeûné (approximation de jeu).`,
  'scenario.nouvelArrivant.title': 'Un nouvel arrivant',
  'scenario.nouvelArrivant.goal':
    'Apprendre à mettre en quarantaine un poisson qui vient d’être acheté : l’isoler, le soigner à part et l’observer, pour protéger le bac principal.',
  'scenario.nouvelArrivant.conclusion': `Le nouvel arrivant a passé sa quarantaine : isolé dès son arrivée, soigné à part, observé, il retrouve un bac resté sain. ${QUARANTINE_ACCLIMATION_REMINDER}.`,
  'scenario.nouvelArrivant.isolate.title': 'Isoler le nouvel arrivant',
  'scenario.nouvelArrivant.isolate.action': `Tout de suite : Réglages, Bac et milieu, « Isoler en quarantaine », puis « Transférer à l’épuisette » le guppy vers « Quarantaine ». Ses points blancs apparaissent après ${NEWCOMER_INCUBATION_MINUTES} minutes de jeu.`,
  'scenario.nouvelArrivant.isolate.why':
    'Un poisson acheté peut porter une maladie sans signe : on le garde à part avant de le mêler au bac (UC Davis, Merck). Les points blancs passent d’un poisson à l’autre dès qu’ils sont visibles.',
  'scenario.nouvelArrivant.treat.title': 'Le soigner à part',
  'scenario.nouvelArrivant.treat.action':
    'Réglages, Bac et milieu, groupe « Quarantaine » : « Médicament », une dose ; puis une autre tous les deux jours de jeu.',
  'scenario.nouvelArrivant.treat.why':
    'Le médicament ne va que dans l’eau de la quarantaine : les néons du bac principal n’en reçoivent pas. Notice du produit : une dose les jours 1 et 3 (Sera).',
  'scenario.nouvelArrivant.observe.title': 'Le garder en observation',
  'scenario.nouvelArrivant.observe.action': `Laissez tourner le bac (vitesse ×4), en redosant le médicament : la consigne se coche après ${NEWCOMER_OBSERVATION_DAYS} jours de jeu.`,
  'scenario.nouvelArrivant.observe.why': `Au-dessus de 24 °C, il faut traiter au moins ${ICH_CURE_CYCLES} cycles du parasite, un par jour (aquariumscience.org, source secondaire ; Texas A&M), puis vérifier que les points ne reviennent pas. Dans la réalité, une quarantaine dure 30 jours (UC Davis) ; ici, le temps est compressé.`,
  'scenario.nouvelArrivant.healthy.title': 'Vérifier le bac principal, puis ramener le guppy',
  'scenario.nouvelArrivant.healthy.action':
    'Regardez les néons de près : aucun point blanc. Puis groupe « Quarantaine » : « Ramener au bac affiché ».',
  'scenario.nouvelArrivant.healthy.why': `La maladie est restée dans la quarantaine. ${QUARANTINE_ACCLIMATION_REMINDER}.`,
  'scenario.tropAManger.title': 'Trop à manger',
  'scenario.tropAManger.goal':
    'Voir que la nourriture non mangée pollue l’eau : retirer les restes au siphon, donner une ration que les poissons mangent en entier, et regarder l’ammoniaque retomber.',
  'scenario.tropAManger.conclusion':
    'La nourriture non mangée pourrit et devient de l’ammoniaque. Une petite ration, mangée en entier, et un coup de siphon sur le sol quand des restes traînent gardent l’eau saine.',
  'scenario.tropAManger.siphon.title': 'Siphonner',
  'scenario.tropAManger.siphon.action':
    '« Entretien » en bas, puis « Entretenir le bac » ; à l’étape « Le siphon », promenez le tuyau sur le sol, puis « Étape terminée ».',
  'scenario.tropAManger.siphon.why': `Un granulé que personne ne mange pourrit au fond : tout son azote passe dans l’eau en ammoniaque, deux fois plus que s’il avait été mangé (approximation de jeu, d’après Global Seafood Alliance). Ici, l’eau dépasse déjà ${frenchNumber(COMPOUND_THRESHOLDS.ammonia.watch)} mg/L, le seuil « à surveiller » de la jauge.`,
  'scenario.tropAManger.ration.title': 'Réduire la ration',
  'scenario.tropAManger.ration.action':
    'Bouton « Nourrir » ou touche G, une seule fois : une petite ration, pas une poignée.',
  'scenario.tropAManger.ration.why': `Les fiches conseillent ce qui est mangé en deux minutes ; mieux vaut un peu moins de nourriture que trop (Aquarium Co-Op, Petco). Les repas d’avant comptaient ${OVERFED_DROPS} clics.`,
  'scenario.tropAManger.eaten.title': 'Vérifier qu’il ne reste rien',
  'scenario.tropAManger.eaten.action':
    'Regardez le sol : la consigne se coche quand plus aucun granulé ne traîne dans le bac.',
  'scenario.tropAManger.eaten.why':
    'Une ration bien dosée est mangée en entier : rien ne tombe au fond, rien ne pourrit. Un granulé oublié pourrit en une demi-minute de jeu (approximation de jeu).',
  'scenario.tropAManger.ammonia.title': 'Regarder l’ammoniaque retomber',
  'scenario.tropAManger.ammonia.action': `Laissez tourner le bac (vitesse ×4), une petite ration par jour de jeu ; suivez la courbe NH₃/NH₄⁺ jusqu’à ${frenchNumber(OVERFEEDING_AMMONIA)} mg/L.`,
  'scenario.tropAManger.ammonia.why':
    'Sans restes qui pourrissent, le filtre mûr élimine l’ammoniaque plus vite qu’elle n’arrive. Avec la ration d’avant, elle ne descendrait jamais aussi bas. Seuil d’observation : approximation de jeu.',
  'scenario.rocheCalcaire.title': 'Une roche qui change l’eau',
  'scenario.rocheCalcaire.goal':
    'Voir qu’une roche n’est pas toujours inerte : une roche calcaire se dissout lentement et rend l’eau plus dure et moins acide.',
  'scenario.rocheCalcaire.conclusion':
    'Une roche calcaire rend l’eau plus dure et le pH plus haut : elle convient aux poissons d’eau dure, comme les guppys, pas aux néons, qui préfèrent une eau douce (FishBase, Seriously Fish). Avant de poser une roche, on vérifie de quoi elle est faite.',
  'scenario.rocheCalcaire.test.title': 'Mesurer l’eau de départ',
  'scenario.rocheCalcaire.test.action':
    '« Pharmacie », Tests de l’eau : kits « pH » et « Dureté » ; puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.rocheCalcaire.test.why': `L’eau du robinet de ce bac a un KH de ${ROCK_START_KH} °dKH et un pH de 7 (approximation de jeu). Le KH, ou dureté carbonatée, mesure les carbonates dissous dans l’eau : le kit le compte en gouttes.`,
  'scenario.rocheCalcaire.inert.title': 'Regarder les rochers du décor',
  'scenario.rocheCalcaire.inert.action':
    'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu. Le KH et le pH ne bougent pas.',
  'scenario.rocheCalcaire.inert.why':
    'Les rochers du décor sont inertes : ils ne se dissolvent pas et n’agissent ni sur la dureté ni sur le pH. Aucune roche n’acidifie l’eau (aquariumscience.org).',
  'scenario.rocheCalcaire.limestone.title': 'Poser une roche calcaire',
  'scenario.rocheCalcaire.limestone.action': `Réglages, Décor : « Éditer le décor », outil « Roche calcaire », cliquez sur le sable, puis « Agrandir » plusieurs fois, tant que la place le permet, et « Terminer ». Laissez tourner le bac jusqu’à un KH de ${frenchNumber(ROCK_KH)} °dKH.`,
  'scenario.rocheCalcaire.limestone.why': `Le calcaire (carbonate de calcium) se dissout lentement : il relève le KH et le GH d’autant, vers ${LIMESTONE_KH_CEILING} °dKH dans le jeu, plus vite avec beaucoup de surface et du courant (aquariumscience.org ; plafond : approximation de jeu).`,
  'scenario.rocheCalcaire.ph.title': 'Voir le pH monter',
  'scenario.rocheCalcaire.ph.action': `Laissez tourner le bac et suivez la jauge pH jusqu’à ${frenchNumber(ROCK_PH)}.`,
  'scenario.rocheCalcaire.ph.why': `Les carbonates dissous tirent le pH vers ${frenchNumber(LIMESTONE_PH_TARGET)}, jamais au-delà ; au-dessus de ${frenchNumber(LIMESTONE_INACTIVE_PH)}, la roche ne se dissout plus (aquariumscience.org). Seuil d’observation : approximation de jeu.`,
  'scenario.hiverBassin.title': 'L’hiver au bassin',
  'scenario.hiverBassin.goal':
    'Comprendre qu’un poisson d’eau froide vit au rythme de la température : en hiver, la koï ralentit et mange peu, et on la nourrit moins.',
  'scenario.hiverBassin.conclusion':
    'La koï vit au rythme de l’eau : quand elle se refroidit, elle ralentit, se tient au fond et mange peu. En hiver, on la nourrit moins, et plus du tout dans l’eau très froide : la nourriture qu’elle ne mange pas pourrirait et salirait l’eau.',
  'scenario.hiverBassin.test.title': 'Mesurer l’eau',
  'scenario.hiverBassin.test.action':
    'Notez la saison et la température de l’eau au tableau de bord, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.hiverBassin.test.why': `C’est la fin de l’automne : l’air du bassin se refroidit de jour en jour. L’eau, à ${WINTER_START_WATER} °C après un redoux, va suivre l’air (approximation de jeu). Un bassin n’a pas de chauffage.`,
  'scenario.hiverBassin.cold.title': 'Voir l’eau se refroidir',
  'scenario.hiverBassin.cold.action': `Laissez tourner le bac (vitesse ×4) ; suivez la température de l’eau jusqu’à ${WINTER_COLD} °C, et regardez les koïs nager plus lentement, près du fond.`,
  'scenario.hiverBassin.cold.why': `La koï ne règle pas sa température : elle prend celle de l’eau. Sous ${WINTER_COLD} °C, elle ralentit et se tient au fond, où l’eau reste la plus douce ; vers ${COLD_DORMANT_TEMPERATURE} °C, elle se repose presque complètement (consigne courante des éleveurs, approximation de jeu).`,
  'scenario.hiverBassin.ration.title': 'Réduire la ration',
  'scenario.hiverBassin.ration.action':
    'Bouton « Nourrir » ou touche G, un seul clic par jour de jeu au plus : une petite ration, pas la poignée de l’été.',
  'scenario.hiverBassin.ration.why': `Dans l’eau froide, la koï digère lentement et a peu faim : sous ${WINTER_COLD} °C, on la nourrit peu, avec une nourriture facile à digérer, et plus du tout quand l’eau approche de ${COLD_DORMANT_TEMPERATURE} °C (consigne courante des éleveurs, approximation de jeu). Ce qu’elle ne mange pas pourrit au fond et devient de l’ammoniaque.`,
  'scenario.hiverBassin.winter.title': 'Passer les premiers froids',
  'scenario.hiverBassin.winter.action': `Laissez tourner le bac (vitesse ×4), un clic sur « Nourrir » par jour au plus, jusqu’au ${WINTER_DAYS}e jour de jeu ; suivez la courbe NH₃/NH₄⁺. La consigne ne se coche que si la ration reste tenue, en moyenne, depuis le début.`,
  'scenario.hiverBassin.winter.why':
    'Avec une petite ration, mangée en entier, l’eau reste saine et les koïs passent l’hiver au ralenti, en bonne santé. Avec la ration de l’été, la nourriture non mangée ferait monter l’ammoniaque (approximation de jeu).',
  'scenario.courantRiviere.title': 'Le courant de la rivière',
  'scenario.courantRiviere.goal':
    'Voir qu’un poisson de rivière vit dans le courant : le banc remonte vers l’amont et s’y tient pour garder sa place, et le courant emporte ce qui flotte vers l’aval.',
  'scenario.courantRiviere.conclusion':
    'Dans une rivière, l’eau ne s’arrête jamais : les poissons qui y vivent remontent le courant et se tiennent en amont pour garder leur place, et le courant leur apporte leur nourriture. Un poisson d’eau calme, lui, se laisserait emporter.',
  'scenario.courantRiviere.calm.title': 'Regarder l’eau calme',
  'scenario.courantRiviere.calm.action':
    'Regardez nager les danios et l’ancistrus, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.courantRiviere.calm.why':
    'Sans courant, les danios nagent dans tous les sens et l’ancistrus se tient où il veut. Dans la nature, le danio zébré vit dans des ruisseaux et des canaux, l’ancistrus dans des rivières : des eaux qui coulent (FishBase, Seriously Fish).',
  'scenario.courantRiviere.gentle.title': 'Mettre le courant',
  'scenario.courantRiviere.gentle.action':
    'Réglages, Eau et matériel : bouton « Courant : coupé », une fois : le courant passe à doux. Des chevrons sur le sable montrent le sens de l’eau.',
  'scenario.courantRiviere.gentle.why': `Au courant doux, l’eau avance de ${GENTLE_CURRENT_CM} cm par seconde (approximation de jeu) : c’est la pompe du bac qui la fait tourner, comme le courant d’une rivière.`,
  'scenario.courantRiviere.strong.title': 'Voir le banc remonter le courant',
  'scenario.courantRiviere.strong.action':
    'Appuyez de nouveau sur le bouton : le courant passe à fort. Regardez les danios remonter vers l’amont, à l’opposé des chevrons, et s’y tenir.',
  'scenario.courantRiviere.strong.why': `Un poisson de rivière nage face au courant pour garder sa place sans être emporté : c’est la rhéotaxie. Au courant fort (${STRONG_CURRENT_CM} cm par seconde), les danios gagnent un peu vers l’amont et se massent de ce côté du bac (approximation de jeu).`,
  'scenario.courantRiviere.food.title': 'Nourrir dans le courant',
  'scenario.courantRiviere.food.action':
    'Le courant réglé à fort, bouton « Nourrir » ou touche G, en amont du bac : regardez les granulés dériver vers l’aval en coulant. Un repas donné plus tôt dans la séance coche déjà la consigne.',
  'scenario.courantRiviere.food.why':
    'Le courant emporte ce qui flotte ou coule : les granulés finissent leur chute plus loin, vers l’aval, où ils se posent. En rivière, les poissons attendent face au courant ce qu’il leur apporte (approximation de jeu pour la dérive).',
  'scenario.oeufsTriton.title': 'Les œufs du triton',
  'scenario.oeufsTriton.goal':
    'Comprendre ce qu’il faut à un amphibien pour pondre : une eau à la bonne température, un couple nourri et des plantes où cacher ses œufs.',
  'scenario.oeufsTriton.conclusion':
    'Le triton ne pond que dans une eau à la bonne température, quand le couple est en forme et nourri, et s’il trouve des plantes : la femelle cache chaque œuf dans une feuille, à l’abri des adultes. Sans plantes sous l’eau, pas de ponte.',
  'scenario.oeufsTriton.test.title': 'Mesurer l’eau',
  'scenario.oeufsTriton.test.action':
    'Notez la température de l’eau au tableau de bord, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.oeufsTriton.test.why': `Le triton à ventre de feu se reproduit au printemps, quand l’eau est entre ${NEWT_SPAWN_LOW} et ${NEWT_SPAWN_HIGH} °C (Caudata Culture, fiche de Cynops orientalis). L’eau du paludarium est déjà dans cette plage.`,
  'scenario.oeufsTriton.feed.title': 'Nourrir le couple',
  'scenario.oeufsTriton.feed.action':
    'Cliquez sur l’eau juste à côté de chaque triton qui nage : un clic par triton. Le bouton « Nourrir » dépose la nourriture au milieu du bac, souvent trop loin d’eux.',
  'scenario.oeufsTriton.feed.why':
    'Une femelle ne pond que si le couple est en forme : en bonne santé et nourri. Le triton nage lentement et passe une partie de son temps sur la berge : la nourriture doit tomber près de lui avant de pourrir au fond (approximation de jeu).',
  'scenario.oeufsTriton.egg.title': 'Trouver un œuf dans une feuille',
  'scenario.oeufsTriton.egg.action':
    'Laissez tourner le bac (vitesse ×4) et regardez les feuilles des plantes sous l’eau : un petit œuf clair y apparaît. Redonnez un clic près de chaque triton une fois par jour de jeu.',
  'scenario.oeufsTriton.egg.why':
    'La femelle pond ses œufs un à un sur les plantes et replie une feuille sur chacun (Caudata Culture) : caché, l’œuf échappe aux adultes. Dans le jeu, un œuf replié dans une feuille n’est jamais mangé, et le couple pond au plus un œuf par demi-jour de jeu (approximation de jeu).',
  'scenario.oeufsTriton.hatch.title': 'Voir l’œuf éclore',
  'scenario.oeufsTriton.hatch.action':
    'Laissez tourner le bac et suivez l’œuf : à l’éclosion, il disparaît de sa feuille. Nourri, le couple pond de nouveau.',
  'scenario.oeufsTriton.hatch.why': `Dans le jeu, l’œuf éclôt ${NEWT_HATCH_MINUTES} minutes de temps simulé après la ponte ; dans la nature, il faut plusieurs jours. La larve qui en sort n’est pas simulée (approximation de jeu).`,
  'scenario.caniculeBassin.title': 'La canicule au bassin',
  'scenario.caniculeBassin.goal':
    'Comprendre qu’un bassin sans chauffage ni climatisation subit la chaleur de l’été, et qu’on y nourrit les koïs avec mesure.',
  'scenario.caniculeBassin.conclusion':
    'En été, un bassin prend la chaleur de l’air : sans chauffage ni climatisation, on surveille la température et on nourrit avec mesure. Ce jeu ne simule pas l’oxygène dissous : dans un vrai bassin, l’ombre (plantes flottantes, voile) et l’aération (pompe, cascade) aident aussi les koïs à passer une canicule.',
  'scenario.caniculeBassin.test.title': 'Mesurer l’eau',
  'scenario.caniculeBassin.test.action':
    'Notez la saison, la température de l’eau et l’alerte « Eau trop chaude », puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.caniculeBassin.test.why': `Une canicule vient de finir : l’eau du bassin est à ${HEATWAVE_START_WATER} °C, au-dessus de la plage où les koïs sont le mieux (${KOI_PREFERRED.min} à ${KOI_PREFERRED.max} °C, approximation de jeu). L’air de saison, lui, est vers ${MAX_POND_TEMPERATURE} °C. Un bassin n’a ni chauffage ni climatisation.`,
  'scenario.caniculeBassin.ration.title': 'Réduire la ration',
  'scenario.caniculeBassin.ration.action':
    'Bouton « Nourrir » ou touche G, un seul clic par jour de jeu au plus : une petite ration, pas une poignée.',
  'scenario.caniculeBassin.ration.why':
    'Une eau chaude retient moins d’oxygène, et un poisson qui digère en consomme davantage : pendant les fortes chaleurs, les éleveurs nourrissent les koïs moins et plus souvent (consigne courante, approximation de jeu). Le jeu ne calcule pas l’oxygène ; il montre l’autre risque : ce qui n’est pas mangé pourrit au fond et devient de l’ammoniaque.',
  'scenario.caniculeBassin.cool.title': 'Voir l’eau redescendre',
  'scenario.caniculeBassin.cool.action': `Laissez tourner le bac (vitesse ×4) ; suivez la température de l’eau jusqu’à ${HEATWAVE_COOL} °C.`,
  'scenario.caniculeBassin.cool.why': `La canicule finie, l’eau rejoint lentement l’air de saison (approximation de jeu). L’alerte « Eau trop chaude » disparaît quand l’eau n’a plus 3 °C d’avance sur l’air ; sous ${HEATWAVE_COOL} °C, l’eau revient dans la plage préférée des koïs.`,
  'scenario.caniculeBassin.heatwave.title': 'Passer la fin de la canicule',
  'scenario.caniculeBassin.heatwave.action': `Laissez tourner le bac (vitesse ×4), un clic sur « Nourrir » par jour au plus, jusqu’au ${HEATWAVE_DAYS}e jour de jeu ; suivez la courbe NH₃/NH₄⁺. La consigne ne se coche que si la ration reste tenue, en moyenne, depuis le début.`,
  'scenario.caniculeBassin.heatwave.why':
    'Avec une petite ration, presque toute mangée, l’eau reste saine et les koïs en bonne santé. Avec une poignée par jour, la nourriture non mangée ferait monter l’ammoniaque (approximation de jeu).',
} as const;
