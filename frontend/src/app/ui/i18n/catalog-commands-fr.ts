/**
 * Catalogue français de l'aide-mémoire des commandes (#1092, ADR 0212) : partie de
 * `catalog-fr.ts`, fusionnée dans `FR`. `core/commands` ne déclare que des identifiants ; ces
 * textes sont ceux qu'il portait jusque-là, mot pour mot. Clés : titres des groupes
 * (`commands.group.<groupe>`), effet des touches (`commands.key.<commande>`, aussi nom
 * accessible des boutons de la barre), libellés des gestes (`commands.gesture.<geste>`) et
 * effets des gestes (`commands.effect.<effet>`), identifiants de `core/commands` en camelCase.
 * Chaque effet tient sur une ligne du panneau, sans défilement à 1280 × 720 (#79).
 */
export const COMMANDS_FR = {
  'commands.group.vues': 'Vues',
  'commands.group.affichage': 'Affichage',
  'commands.group.heure': 'Heure',
  'commands.group.nourriture': 'Nourriture',
  'commands.group.souris': 'Souris',
  'commands.group.tactile': 'Écran tactile',
  'commands.group.aide': 'Aide',
  'commands.key.vueDessus': 'Vue de dessus',
  'commands.key.vueDessous': 'Vue de dessous',
  'commands.key.vueFace': 'Vue de face',
  'commands.key.vueCote': 'Vue de côté',
  'commands.key.vueTroisQuarts': 'Vue trois-quarts',
  'commands.key.cameraLibre': 'Caméra libre : ZQSD, E/C, glisser',
  'commands.key.pixelArt': 'Activer ou couper le filtre pixel art',
  'commands.key.pluie': 'Pluie dans le bassin : marche ou arrêt',
  'commands.key.masquerInterface': 'Masquer ou réafficher l’interface',
  'commands.key.horloge': 'Figer ou reprendre l’heure',
  'commands.key.pleinJour': 'Figer en plein jour (midi)',
  'commands.key.nuit': 'Figer la nuit (minuit)',
  'commands.key.nourrir': 'Nourrir : granulés au centre du bac',
  'commands.key.aide': 'Afficher ou replier cet aide-mémoire',
  'commands.gesture.sourisGauche': 'Glisser',
  'commands.gesture.sourisMolette': 'Molette',
  'commands.gesture.sourisDroit': 'Clic droit + glisser',
  'commands.gesture.sourisMilieu': 'Clic milieu + glisser',
  'commands.gesture.sourisMaj': 'Maj + glisser',
  'commands.gesture.sourisClic': 'Clic sur l’eau',
  'commands.gesture.sourisRaclette': 'Clic sur le bac',
  'commands.gesture.sourisSecateur': 'Clic sur une plante',
  'commands.gesture.sourisAnimal': 'Survoler un animal',
  'commands.gesture.tactileToucher': 'Toucher l’eau',
  'commands.gesture.tactileSecateur': 'Toucher une plante',
  'commands.gesture.tactileAnimal': 'Toucher un animal',
  'commands.gesture.tactileUnDoigt': 'Un doigt',
  'commands.gesture.tactileDeuxDoigts': 'Deux doigts',
  'commands.effect.rotate': 'Tourner autour du bac',
  // Sans « la vue » (#725) : une seule ligne, qui accueille la touche `I` sans défiler.
  'commands.effect.dolly': 'Rapprocher ou éloigner',
  'commands.effect.pan': 'Déplacer la vue',
  'commands.effect.zoom': 'Zoomer',
  'commands.effect.dollyPan': 'Pincer pour zoomer, glisser pour déplacer',
  'commands.effect.dollyRotate': 'Pincer pour zoomer, glisser pour tourner',
  'commands.effect.feed': 'Déposer des granulés',
  'commands.effect.scrape': 'Raclette en main : gratter les algues',
  'commands.effect.prune': 'Tailler au sécateur',
  'commands.effect.spot': 'Cartel : nom et fiche',
} as const;
