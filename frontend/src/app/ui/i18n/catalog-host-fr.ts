/**
 * Catalogue français de l'hôte du bac, du tableau de bord et des petits composants de `ui/`
 * (#1038, ADR 0212) : partie de `catalog-fr.ts`, fusionnée dans `FR`. Préfixes : `host.`,
 * `layout.`, `saveShare.`, `tankRoom.` (contrôleurs de l'hôte), `feeder.`, `journal.`,
 * `curve.` (tableau de bord), `dayPhase.`, `follow.`, `freeCamera.`, `hiddenHint.`,
 * `lowCapacity.` (petits composants), `populationView.`, `possible.` (restes de la population).
 */
export const HOST_FR = {
  // Scène 3D de l'hôte (#16).
  'host.scene':
    'Aquarium en 3D : faites glisser pour tourner, molette pour zoomer, clic droit pour vous déplacer, cliquez sur l’eau pour nourrir les poissons',

  // Catalogue « Bacs et meubles » : refus et places (#305).
  'layout.refusal.noSpace': 'Aucune place libre pour cet élément.',
  'layout.refusal.full': 'La pièce est pleine.',
  'layout.refusal.unknownTank': 'Ce bac n’existe plus.',
  'layout.refusal.unknownSupport': 'Ce meuble n’existe plus.',
  'layout.refusal.outside': 'Hors de la pièce.',
  'layout.refusal.offSupport': 'Le bac dépasse du meuble.',
  'layout.refusal.overlap': 'Un meuble ou un bac occupe déjà la place.',
  'layout.refusal.supportBusy': 'Un bac repose sur ce meuble.',
  'layout.refusal.tooHigh': 'Le bac est trop haut pour cette place.',
  'layout.refusal.garden': 'Le bassin se trouve au jardin.',
  'layout.refusal.lastTank': 'La pièce garde au moins un bac.',
  'layout.refusal.invalid': 'Choix invalide.',
  'layout.floor': 'sol',
  'layout.level': '{support}, niveau {level}',

  // Sauvegarde, export, import et partage (#70, #426).
  'saveShare.unreadable': 'Sauvegarde précédente illisible, aquarium neuf ({reason}).',
  'saveShare.exported': 'Aquarium exporté.',
  'saveShare.exportFailed': 'Export impossible dans ce navigateur.',
  'saveShare.importRefused': 'Import refusé : {reason}.',
  'saveShare.imported': 'Aquarium importé.',
  'saveShare.eraseFailed':
    'Impossible d’effacer la sauvegarde de ce navigateur : aquarium conservé.',
  'saveShare.shareFailed': 'Partage impossible pour ce bac.',
  'saveShare.tooRich':
    'Aquarium trop riche pour un lien ({reason}) : partagez plutôt le fichier avec « Exporter ».',
  'saveShare.copied': 'Lien de partage copié dans le presse-papiers.',
  'saveShare.ready': 'Lien de partage prêt : copiez-le ci-dessous.',
  'saveShare.sharedImported': 'Aquarium partagé importé.',
  'saveShare.linkRefused': 'Lien de partage refusé : {reason}.',

  // Bacs de la pièce : nom, sélection, transfert, quarantaine (#306, #316, #547).
  'tankRoom.nameRefused': 'Nom refusé : de 1 à {max} caractères',
  'tankRoom.placed': '« {name} » est posé dans la pièce : pas encore sélectionnable',
  'tankRoom.noAnimal': 'Aucun animal de cette espèce ici',
  'tankRoom.moved': '{species} transféré dans « {tank} »',
  'tankRoom.moved.feminine': '{species} transférée dans « {tank} »',
  'tankRoom.back': '{species} ramené dans « {tank} »',
  'tankRoom.back.feminine': '{species} ramenée dans « {tank} »',
  'tankRoom.thisTank': 'ce bac',
  'tankRoom.quarantineGarden':
    'Le bassin est au jardin : installez la quarantaine depuis un bac de la pièce',
  'tankRoom.quarantineNoSpace': 'Aucune place libre au sol pour la quarantaine',
  'tankRoom.quarantineInstalled':
    'Bac « {name} » installé : laissez mûrir son filtre avant d’y mettre un animal',

  // Distributeur automatique (#583).
  'feeder.label': 'Distributeur :',
  'feeder.stock': '{stock} / {capacity} rations',
  'feeder.empty': '(vide)',
  'feeder.perDay': 'Par jour',
  'feeder.hour': 'Heure de la ration {index}',
  'feeder.refillLabel': 'Remplir le distributeur (14 rations)',
  'feeder.refill': 'Remplir',
  'feeder.removeLabel': 'Retirer le distributeur',
  'feeder.remove': 'Retirer',
  'feeder.none': 'Distributeur : aucun',
  'feeder.install': 'Poser un distributeur',
  'feeder.idle': 'Aucun animal du bac ne mange les granulés : le distributeur ne lâche rien.',

  // Journal du bac (#581, #655, #894).
  'journal.views': 'Présentation du journal',
  'journal.filters': 'Filtrer le journal',
  'journal.day': 'Jour {day} :',

  // Mini-courbe d'une jauge sur 24 h (#511).
  'curve.label': 'Courbe sur 24 h : {name}',
  'curve.start': '−24 h',
  'curve.now': 'maintenant',
  'curve.legend': 'Trame : plage tolérée · Trait : changement d’eau',
  'curve.noReading': 'pas encore de relevé',
  'curve.summary.empty': '{name} : pas encore de relevé sur les dernières 24 h.',
  'curve.summary':
    '{name} sur les dernières 24 h : {current} maintenant, minimum {min}, maximum {max}, {changes}.',
  'curve.changes.none': 'aucun changement d’eau',
  'curve.changes.one': '1 changement d’eau',
  'curve.changes.many': '{count} changements d’eau',
  'curve.export': 'Exporter les mesures (CSV)',
  'curve.exportHint': 'Télécharge les relevés des dernières 24 h, pour un tableur',
  'curve.exported': 'Mesures exportées',
  'curve.exportFailed': 'Export des mesures impossible',

  // Colonnes de l'export CSV des mesures (#1116).
  'waterCsv.time': 'Temps de jeu (h)',
  'waterCsv.temperature': 'Température (°C)',
  'waterCsv.ammonia': 'Ammoniaque NH₃/NH₄⁺ (mg/L)',
  'waterCsv.nitrite': 'Nitrites NO₂⁻ (mg/L)',
  'waterCsv.nitrate': 'Nitrates NO₃⁻ (mg/L)',
  'waterCsv.ph': 'pH',
  'waterCsv.event': 'Évènement',
  'waterCsv.waterChange': 'Changement d’eau',

  // Indicateur du moment de la journée (#73).
  'dayPhase.label': 'Moment de la journée : {phase}',
  'dayPhase.jour': 'jour',
  'dayPhase.aube': 'aube',
  'dayPhase.crepuscule': 'crépuscule',
  'dayPhase.nuit': 'nuit',

  // Suivi d'un animal (#893, #909).
  'follow.label': 'Suivre un {species}',
  'follow.label.feminine': 'Suivre une {species}',
  'follow.following': 'Caméra : suit un {species}',
  'follow.following.feminine': 'Caméra : suit une {species}',
  'follow.mood': 'Humeur : {mood}',
  'follow.stop': 'Arrêter de suivre',

  // Caméra libre et interface masquée (#344, #725, #775).
  'freeCamera.pad': 'Déplacement de la caméra libre',
  'freeCamera.forward': 'Avancer',
  'freeCamera.back': 'Reculer',
  'hiddenHint.touch': 'Appui long pour revenir',
  'hiddenHint.key': '{key} ou Échap pour revenir',

  // Proposition du mode faible capacité (ADR 0194).
  'lowCapacity.title': 'L’image rame',
  'lowCapacity.text':
    'Le mode faible capacité revient à des graphismes plus simples, plus fluides sur les ordinateurs modestes. La page se recharge, le bac est conservé.',
  'lowCapacity.accept': 'Passer en faible capacité',
  'lowCapacity.later': 'Plus tard',

  // Filtres, tris et résumé de la population (#723), espèces encore possibles.
  'populationView.filter.toutes': 'Toutes',
  'populationView.filter.bac': 'Dans le bac',
  'populationView.filter.poissons': 'Poissons',
  'populationView.filter.invertebres': 'Invertébrés',
  'populationView.sort.milieu': 'Ordre du milieu',
  'populationView.sort.nom': 'Nom',
  'populationView.sort.nombre': 'Nombre dans le bac',
  'populationView.sort.taille': 'Taille adulte',
  'populationView.summary': '{animals}, {species}',
  'populationView.animals.none': '0 animal',
  'populationView.animals.one': '1 animal',
  'populationView.animals.many': '{count} animaux',
  'populationView.species.none': '0 espèce',
  'populationView.species.one': '1 espèce',
  'populationView.species.many': '{count} espèces',
  'possible.toggle': 'Espèces encore possibles ({possible} sur {total})',
} as const;
