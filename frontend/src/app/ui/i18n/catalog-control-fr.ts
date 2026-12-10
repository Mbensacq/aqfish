/**
 * Catalogue français des sections du panneau « Réglages » (#1032, ADR 0212) : sections « Bacs »
 * et « Produits », puis (#1036) accessibilité, soins, journée, décor, affichage, simulation,
 * son, sauvegarde et eau. Fusionné dans le catalogue de référence (`catalog-fr.ts`), à part pour
 * garder chaque fichier lisible ; les autres sections de `control-panel/` s'y ajouteront. Les
 * noms d'espèces, de milieux, de modes et d'alertes viennent de `sim/` et restent hors de ce
 * catalogue pour l'instant.
 */
export const CONTROL_FR = {
  // Section « Bacs » (#306) : mode du bac affiché et sa confirmation (#278).
  'tanks.title': 'Bacs',
  'tanks.modeLabel': 'Mode du bac affiché : {mode}. Changer de mode',
  'tanks.mode': 'Mode : {mode}',
  'tanks.confirm.toDecor': 'Passer en mode décor ?',
  'tanks.confirm.toCare': 'Revenir au mode soins ?',
  'tanks.confirm.decorText':
    '« {name} » devient un aquarium purement graphique : l’eau, la faim et la santé sont mises en pause, pas effacées, et reprendront au retour en mode soins. Toute espèce peut y être ajoutée, sans alerte.',
  'tanks.confirm.careText':
    '« {name} » redevient une simulation : l’eau, la faim et la santé reprennent où elles en étaient.',
  'tanks.confirm.unsuitableText':
    '« {name} » redevient une simulation : l’eau, la faim et la santé reprennent où elles en étaient. Ces animaux ne conviennent pas à ce bac : les retirer, ou les garder avec les avertissements habituels.',
  'tanks.confirm.unsuitableLabel': 'Animaux inadaptés à ce bac',
  'tanks.confirm.removeAll': 'Tout retirer',
  'tanks.confirm.yesDecor': 'Passer en mode décor',
  'tanks.confirm.keepAll': 'Tout garder',
  'tanks.confirm.yesCare': 'Revenir au mode soins',
  'tanks.confirm.cancel': 'Annuler',
  'tanks.confirm.thisTank': 'ce bac',
  // Liste des bacs de la pièce (#306) : nom accessible et sous-titre de chaque ligne.
  'tanks.list': 'Liste des bacs',
  'tanks.row.selected': 'bac sélectionné',
  'tanks.row.noAlert': 'aucune alerte',
  'tanks.row.alert': 'alerte {level}',
  'tanks.row.decorMode': 'mode décor',
  'tanks.row.notSelectable': 'posé, pas encore sélectionnable',
  'tanks.row.decor': 'décor',
  'tanks.row.placed': 'posé',
  // Transfert à l'épuisette (#306), quarantaine (#547), renommage (#316).
  'tanks.transfer.group': 'Transférer un animal',
  'tanks.transfer.animal': 'Animal',
  'tanks.transfer.to': 'Vers',
  'tanks.transfer.button': 'Transférer à l’épuisette',
  'tanks.quarantine.installLabel': 'Installer un bac de quarantaine',
  'tanks.quarantine.install': 'Isoler en quarantaine',
  'tanks.quarantine.group': 'Quarantaine',
  'tanks.rename.group': 'Renommer un bac',
  'tanks.rename.tank': 'Bac',
  'tanks.rename.name': 'Nouveau nom',
  'tanks.rename.button': 'Renommer',

  // Section « Produits » (#762) : amorce de bactéries (#529).
  'products.title': 'Produits',
  'products.filter': 'Filtre',
  'products.bacteria': 'Bactéries',
  'products.bacteria.label': 'Verser une dose d’amorce de bactéries nitrifiantes',
  'products.bacteria.title':
    'Source : docs/SOINS.md § 1.1 (étiquette Stability, secondaire) ; gain du filtre : approximation de jeu.',
  // Eau du robinet et conditionneurs (#530).
  'products.tapGroup': 'Eau du robinet et conditionneurs',
  'products.tap': 'Robinet',
  'products.tap.label': 'Eau du robinet non traitée',
  'products.tap.title':
    'Non traitée : chaque changement d’eau ajoute du chlore (docs/SOINS.md § 2 ; teneur : approximation de jeu).',
  'products.dechlorinate': 'Déchlorer',
  'products.dechlorinate.label': 'Verser du conditionneur au thiosulfate (chlore)',
  'products.dechlorinate.title': 'Source : docs/SOINS.md § 2 (Merck).',
  'products.binder': 'Liant',
  'products.binder.label': 'Verser du conditionneur liant l’ammoniaque',
  'products.binder.title':
    'Source : docs/SOINS.md § 2 (étiquette via revendeurs, secondaire) ; 48 h revendiquées, non vérifiées.',
  // Charbon actif et régulateur de pH (#531).
  'products.carbonGroup': 'Charbon actif et régulateur de pH',
  'products.carbon': 'Charbon',
  'products.carbon.label': 'Charbon actif dans le filtre',
  'products.carbon.title':
    'Retire médicaments et couleur des tanins ; à enlever pendant un traitement (docs/SOINS.md, Merck).',
  'products.phDown': 'pH −',
  'products.phDown.label': 'Baisser le pH d’un cran',
  'products.phUp': 'pH +',
  'products.phUp.label': 'Monter le pH d’un cran',
  'products.ph.title':
    'Au plus 0,3 de pH par jour : les variations brusques stressent les animaux (approximation de jeu).',
  // Feuilles de catappa (#239, ADR 0071).
  'products.catappa': 'Feuilles de catappa',
  'products.catappa.note': 'Effet simplifié : ne remplace pas un test de pH.',
  'products.catappa.remove': 'Retirer une feuille de catappa',
  'products.catappa.add': 'Ajouter une feuille de catappa',

  // Section « Accessibilité » (#406).
  'accessibility.title': 'Accessibilité',
  'accessibility.reducedMotion': 'Réduire les mouvements',
  // Section « Soins » (#361) : le titre ; gestes et état du traitement viennent de `sim/`.
  'careSection.title': 'Soins : points blancs',
  // Section « Journée » (#52).
  'day.title': 'Journée',
  'day.hour': 'Heure',
  'day.hour.label': 'Heure de la journée',
  'day.autoHour': 'Heure automatique',
  // Section « Décor » (#52, #167, #885) : bacs dont le décor s'édite, en adjectifs.
  'decorSection.title': 'Décor',
  'decorSection.edit': 'Éditer le décor',
  'decorSection.editDisabled': 'Éditer le décor (bacs {tanks} seulement)',
  'decorSection.tankKind.tropical': 'tropical',
  'decorSection.tankKind.bassin': 'bassin',
  'decorSection.tankKind.paludarium': 'paludarium',
  'decorSection.tankKind.recif': 'récif',
  'decorSection.tankKind.eaufroide': 'd’eau froide',
  'decorSection.show': 'Afficher le décor',
  'decorSection.pellets': 'Granulés : {style}',
  'decorSection.pellets.label': 'Granulés : {style}, changer de rendu',
  // Section « Affichage » (#762) : pluie (#106), lune (#856), interface masquée (#725),
  // mode faible capacité (ADR 0194).
  'display.title': 'Affichage',
  'display.rain': 'Pluie',
  'display.rainNote': 'Il ne pleut que sur le bassin.',
  'display.moon': 'Lune',
  'display.hideInterface': 'Masquer l’interface',
  'display.lowCapacity': 'Mode faible capacité',
  'display.lowCapacity.note':
    'Graphismes simples, plus fluides sur les ordinateurs modestes. La page se recharge, le bac est conservé.',
  // Section « Simulation » (#52).
  'simulation.title': 'Simulation',
  'simulation.speed': 'Vitesse',
  'simulation.speed.label': 'Vitesse de la simulation',
  // Section « Son » (#411, #413).
  'sound.title': 'Son',
  'sound.ambient': "Sons d'ambiance",
  'sound.volume.label': "Volume des sons d'ambiance",
  'sound.refused':
    "Sons indisponibles : le navigateur a refusé de démarrer l'audio. Recharger la page pour réessayer.",
  'sound.unsupported': 'Sons indisponibles : ce navigateur ne prend pas en charge Web Audio.',
  // Section « Sauvegarde » (#70, #426) : état, partage, export, import, recommencer.
  'save.title': 'Sauvegarde',
  'save.share': 'Partager ce bac',
  'save.status.active': 'Enregistré automatiquement dans ce navigateur.',
  'save.status.full': 'Stockage du navigateur plein : aquarium non enregistré.',
  'save.status.unavailable': 'Stockage du navigateur indisponible : aquarium non enregistré.',
  'save.status.off': 'Sauvegarde automatique désactivée.',
  'save.export': 'Exporter',
  'save.import': 'Importer',
  'save.import.label': 'Fichier de sauvegarde à importer',
  'save.import.tooLarge': 'fichier trop volumineux ({size} Kio, {max} Kio au plus)',
  'save.import.unreadable': 'fichier illisible',
  'save.restart': 'Recommencer à zéro',
  'save.restart.text':
    'Le bac actuel et toute la pièce seront effacés de ce navigateur, sans retour possible. Exportez-les d’abord pour les garder.',
  'save.restart.confirm': 'Effacer et recommencer',
  'save.restart.cancel': 'Annuler',
  'save.shareLink': 'Lien de partage',
  // Section « Eau » (#207) : courant (#460), chauffage, éclairage (#476) et lampe (#584).
  'water.title': 'Eau',
  'water.current': 'Courant : {level}',
  'water.current.label': 'Courant : {level}, changer de force',
  // Forces du courant (#1101) : mot pour mot `CURRENT_LEVEL_LABELS` de `sim/water-current.ts`.
  'water.currentLevel.coupe': 'coupé',
  'water.currentLevel.doux': 'doux',
  'water.currentLevel.fort': 'fort',
  'water.change': 'Changer l’eau',
  'water.heater': 'Chauffage',
  'water.heater.label': 'Consigne du chauffage',
  'water.heater.reaching': '{target} · eau {water}',
  'water.lighting': 'Éclairage',
  'water.lighting.short': '{hours} h',
  'water.lighting.label': 'Durée d’éclairage par jour',
  'water.lighting.value': '{hours} h par jour',
  'water.lamp': 'Lampe',
  'water.lamp.label': 'Heure d’allumage de la lampe',
  'water.lamp.value': 'allumée à {hour}',
  // Ligne de la liste des bacs (`sim/tank-list.ts`, `TANK_LIST_TEXTS`, #1110).
  'tankListText.empty': 'vide',
  'tankListText.animals.one': '{count} animal',
  'tankListText.animals.many': '{count} animaux',
  'tankListText.liters': '{liters} L',
  'tankListText.hunger': 'faim {hunger} %',
  'tankListText.noPellets': 'sans granulés',
  'tankListText.hint.noPellets':
    'Aucun animal de ce bac ne mange de granulés : pas de faim à suivre.',
  'tankListText.hint.partial':
    'Faim moyenne des seuls animaux nourris aux granulés ({fed} sur {animals}).',
} as const satisfies Readonly<Record<string, string>>;
