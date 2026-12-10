/**
 * Catalogue français des outils du bac (#1030, ADR 0212) : pharmacie, album photo, sélecteur de
 * nourriture, cartel et légende des espèces, guide du débutant, offre de partage, module
 * intégrable. Fusionné dans le catalogue de référence (`catalog-fr.ts`), à part pour garder
 * chaque fichier lisible. Les noms d'espèces, de produits, de kits et de nourritures viennent de
 * `sim/` et restent hors de ce catalogue pour l'instant.
 */
export const TOOLS_FR = {
  // Pharmacie du bac (#533, ADR 0125) et tests de l'eau (#564).
  'pharmacy.toggle': 'Pharmacie',
  'pharmacy.toggleLabel': 'Pharmacie du bac',
  'pharmacy.title': 'Pharmacie du bac',
  'pharmacy.close': 'Fermer',
  'pharmacy.alert': 'Alerte :',
  'pharmacy.advice': 'Conseil :',
  'pharmacy.inProgress': '(en cours)',
  'pharmacy.noAlert': 'Aucune alerte : aucun produit à verser.',
  'pharmacy.tests': 'Tests de l’eau',
  'pharmacy.testsLabel': 'Lancer un test de l’eau',
  // Noms des kits (#1101) : mot pour mot `WATER_KIT_INFO` de `sim/water-test.ts`.
  'pharmacy.kit.ph': 'pH',
  'pharmacy.kit.ammoniaque': 'Ammoniaque',
  'pharmacy.kit.nitrites': 'Nitrites',
  'pharmacy.kit.nitrates': 'Nitrates',
  'pharmacy.kit.durete': 'Dureté',
  'pharmacy.test.done': 'Test {kit} :',
  'pharmacy.test.running': 'Test {kit} en cours : résultat dans {seconds} s.',
  'pharmacy.test.idle':
    'Choisir un kit : le résultat arrive après quelques secondes de simulation.',
  'pharmacy.test.guide':
    'Wiki : {advice}. Lecture arrondie aux paliers de couleur du kit (approximation de jeu).',
  'pharmacy.useWhere': '{use} ; {where}',
  'pharmacy.products': 'Produits',
  'pharmacy.wiki': 'Produits et traitements (wiki)',
  // Album photo (#860).
  'album.title': 'Album photo',
  'album.close': 'Fermer',
  'album.back': 'Retour à l’album',
  'album.intro':
    'Une photo garde la vue actuelle du bac, sans l’interface. Les photos restent dans ce navigateur.',
  'album.add': 'Garder la vue',
  'album.empty': 'Aucune photo pour l’instant.',
  'album.remove': 'Supprimer',
  'album.enlargeLabel': 'Agrandir : {caption}',
  'album.removeLabel': 'Supprimer la photo : {caption}',
  'album.notice.full':
    'Album plein : {capacity} photos au plus. Supprimez-en une pour en garder une nouvelle.',
  'album.notice.failed': 'Photo impossible : le navigateur n’a pas pu relire la vue.',
  'album.notice.notSaved':
    'Le navigateur refuse d’enregistrer l’album : il sera perdu à la fermeture de la page.',
  // Sélecteur de nourriture (#892, #943) : régimes servis, pour le nom accessible des choix.
  'food.toggleLabel': 'Type de nourriture : {kind} (changer)',
  'food.panelLabel': 'Type de nourriture',
  'food.choiceLabel': '{kind}, {hint}',
  'food.hint.flakes': 'pour les omnivores',
  'food.hint.floatingPellets': 'pour les omnivores de surface',
  'food.hint.wafers': 'pour les herbivores et les brouteurs',
  'food.hint.sinkingPellets': 'pour les poissons de fond',
  'food.hint.spirulina': 'pour les herbivores',
  'food.hint.vegetables': 'pour les herbivores et les brouteurs',
  'food.hint.brineShrimp': 'pour les carnivores',
  'food.hint.daphnia': 'pour les carnivores',
  'food.hint.prey': 'pour les carnivores',
  'food.hint.shrimp': 'pour les crevettes',
  'food.hint.calcium': 'pour les escargots',
  // Cartel et légende des espèces (#919).
  'cartel.sheet': 'Fiche',
  'cartel.sheetLabel': 'Fiche : {name}',
  'legend.label': 'Légende des espèces',
  'legend.toggle': 'Légende',
  'legend.empty': 'Aucun animal dans le bac.',
  'legend.hint': 'Cliquer sur une espèce pour voir où sont ses individus.',
  'legend.show.masculine': 'Montrer le {name}',
  'legend.show.feminine': 'Montrer la {name}',
  'legend.show.many': 'Montrer les {count} {name}',
  // Guide du débutant (#240, ADR 0072).
  'guide.title': 'Guide du débutant',
  'guide.close': 'Fermer',
  'guide.intro': 'Cinq étapes pour un bac en bonne santé. « Pourquoi ? » explique chaque notion.',
  'guide.inGame': 'Dans le jeu :',
  'guide.why': 'Pourquoi ?',
  'guide.resumePath': 'Reprendre le parcours « Mon premier aquarium »',
  'guide.disclaimer':
    'Ce jeu n’est pas un avis vétérinaire : un animal réellement malade justifie un vétérinaire.',
  // Offre d'import d'un aquarium partagé (#426, ADR 0105).
  'share.offer': 'Aquarium partagé : {environment}, {animals}. L’importer remplace {tanks}.',
  'share.animals.one': '1 animal',
  'share.animals.many': '{count} animaux',
  'share.tanks.one': 'votre bac actuel ; exportez-le d’abord pour le garder',
  'share.tanks.many': 'vos {count} bacs actuels ; exportez-les d’abord pour les garder',
  'share.import': 'Importer cet aquarium',
  'share.ignore': 'Ignorer',
  'share.close': 'Fermer',
  // Module « avant d'acheter » intégrable (#918, ADR 0211).
  'embed.documentTitle': 'Avant d’acheter un aquarium — aqfish',
  'embed.tagline': 'Simulateur d’aquarium',
  'embed.openFull': 'Ouvrir dans aqfish',
  'embed.openFullHint': '(nouvel onglet)',
  'embed.privacy':
    'Tout est calculé dans votre navigateur : rien n’est envoyé, rien n’est enregistré, aucun cookie.',
  'embed.licence': 'aqfish, logiciel libre (AGPL-3.0) ; textes sous CC BY-SA 4.0.',
  // Résultat d'un test de l'eau (`sim/water-test-text.ts`, #1110).
  'waterTestText.value.plain': '{prefix}{number}',
  'waterTestText.value.unit': '{prefix}{number} {unit}',
  'waterTestText.value.drop': '{prefix}{number} goutte',
  'waterTestText.value.drops': '{prefix}{number} gouttes',
  'waterTestText.advice.ph':
    'Comparer à la plage des espèces (fiches du wiki) ; corriger pas à pas (régulateur de pH, catappa pour acidifier doucement).',
  'waterTestText.advice.compound.ok': 'Rien à signaler : le filtre suit.',
  'waterTestText.advice.compound.watch':
    'Valeur à surveiller : changer une partie de l’eau (Réglages, Eau et matériel), nourrir moins ; filtre jeune : amorce de bactéries.',
  'waterTestText.advice.compound.high':
    'Valeur trop haut : changer une partie de l’eau (Réglages, Eau et matériel), nourrir moins ; filtre jeune : amorce de bactéries.',
  'waterTestText.advice.nitrate.ok': 'Rien à signaler.',
  'waterTestText.advice.nitrate.watch':
    'Valeur à surveiller : changer une partie de l’eau (Réglages, Eau et matériel).',
  'waterTestText.advice.nitrate.high':
    'Valeur trop haut : changer une partie de l’eau (Réglages, Eau et matériel).',
  'waterTestText.advice.durete':
    'Dureté de l’eau du robinet : seul le changement d’eau la fait bouger.',
} as const;
