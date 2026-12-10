/**
 * Catalogue français des scénarios guidés pour la classe (#1117, ADR 0214) : panneau
 * « Scénario », bouton de lancement du guide, et textes du scénario « Le cycle de l'azote », mot
 * pour mot ceux de `sim/classroom-scenario.ts` (vérifié par `scenario-texts.spec.ts`).
 */
export const CLASSROOM_FR = {
  'scenario.region': 'Scénario guidé',
  'scenario.label': 'Scénario :',
  'scenario.steps': 'Consignes',
  'scenario.why': 'Pourquoi ?',
  'scenario.measure': 'Mesure : {value} mg/L (objectif : {target} mg/L)',
  'scenario.done': 'Scénario terminé',
  'scenario.savedTank': 'Votre bac enregistré n’est pas modifié : « Quitter » le retrouve.',
  'scenario.quit': 'Quitter le scénario',
  'guide.scenarios': 'Scénarios pour la classe',
  'guide.scenarioLaunch': 'Lancer « {title} »',
  'scenario.cycleAzote.title': 'Le cycle de l’azote',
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
} as const;
