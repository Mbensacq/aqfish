/**
 * Catalogue français de l'interface (#1009, ADR 0212) : catalogue de référence, dont toute
 * autre langue partage les clés. Une clé dit où vit le texte (`zone.element`), jamais ce qu'il
 * dit : on peut reformuler un texte sans toucher au code. `{nom}` marque une valeur insérée.
 *
 * Zones extraites (partie A) : parcours « Mon premier aquarium », verdict « avant d'acheter »
 * et ses trois mois en accéléré, accueil à deux portes, prise en main en trois bulles. Partie B
 * (#1010) : étapes du parcours et noms des milieux, puis le reste de l'interface, zone par zone.
 */
export const FR = {
  // Parcours « Mon premier aquarium » (#512, ADR 0119).
  'path.region': 'Parcours guidé : mon premier aquarium',
  'path.toggle': 'Mon premier aquarium',
  'path.why': 'Pourquoi ?',
  'path.doneTitle': 'Parcours terminé',
  'path.doneText':
    'Votre bac tourne et vous savez l’entretenir. Le calendrier d’entretien prend le relais.',
  'path.buy': 'Avant d’acheter : tester mon futur bac',
  'path.hide': 'Masquer le parcours',
  'path.about': 'À propos d’aqfish',
  // Étapes du parcours (#1010) : mêmes textes que `sim/first-tank-path.ts` (vérifié par test).
  'path.step.cycle.title': 'Laisser le bac se cycler',
  'path.step.cycle.action':
    'Laissez tourner le bac : la vitesse ×4 raccourcit l’attente (Réglages, Temps).',
  'path.step.cycle.why':
    'Le filtre doit éliminer ammoniaque et nitrites. Dans un vrai bac, cela prend 6 à 8 semaines ; ici, quelques heures de jeu. Du chlore dans l’eau bloque cette étape : versez du conditionneur (Réglages, Soins et produits).',
  'path.step.cycle.link': 'Wiki : entretien',
  'path.step.firstFish.title': 'Accueillir un premier poisson',
  'path.step.firstFish.action': 'Ajoutez un animal : Réglages, Population.',
  'path.step.firstFish.why':
    'Peu d’animaux d’abord : le filtre doit suivre la quantité de déchets.',
  'path.step.firstFish.link': 'Guide : mélanger les espèces',
  'path.step.feed.title': 'Nourrir',
  'path.step.feed.action': 'Bouton « Nourrir » ou touche G, une petite quantité.',
  'path.step.feed.why': 'Ce qui n’est pas mangé pourrit et fait monter l’ammoniaque.',
  'path.step.feed.link': 'Guide : la nourriture',
  'path.step.testWater.title': 'Tester l’eau',
  'path.step.testWater.action':
    'Lisez les jauges, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'path.step.testWater.why':
    'L’eau trouble se voit tard : un test montre le problème avant les poissons.',
  'path.step.testWater.link': 'Wiki : entretien',
  'path.step.changeWater.title': 'Changer une partie de l’eau',
  'path.step.changeWater.action': 'Réglages, Eau et matériel : « Changer l’eau ».',
  'path.step.changeWater.why':
    'Les nitrates s’accumulent ; un changement partiel les fait baisser sans brusquer les animaux.',
  'path.step.changeWater.link': 'Wiki : entretien',

  // Verdict « avant d'acheter » (#981, ADR 0206).
  'buy.title': 'Avant d’acheter',
  'buy.close': 'Fermer',
  'buy.intro':
    'Décrivez le bac envisagé : chaque ligne du verdict dit pourquoi, et d’où vient la règle.',
  'buy.liters': 'Volume d’eau (L)',
  'buy.environment': 'Milieu',
  'buy.animals': 'Animaux envisagés (nombre)',
  'buy.plants': 'Plantes envisagées',
  'buy.summary': 'Verdict : {level}',
  'buy.empty': 'Choisissez au moins un animal ou une plante.',
  'buy.linesLabel': 'Lignes du verdict',
  'buy.source': 'Source : {source}',
  'buy.approximation': 'Approximation de jeu',

  // Trois mois en accéléré et « Voir ce bac » (#996, ADR 0209).
  'forecast.title': 'Trois mois en accéléré',
  'forecast.intro':
    'Mise en eau, cycle de l’azote sans animal, puis arrivée des animaux et entretien normal jusqu’au 90ᵉ jour.',
  'forecast.run': 'Lancer les trois mois',
  'forecast.view': 'Voir ce bac',
  'forecast.summary': 'Après trois mois : {level}',
  'forecast.linesLabel': 'Résumé des trois mois',
  'forecast.tooRich': 'Bac trop riche pour être ouvert ainsi ({reason}).',

  // Accueil à deux portes (#917, ADR 0210).
  'welcome.title': 'Bienvenue dans aqfish',
  'welcome.intro': 'Un aquarium vivant, à regarder et à soigner. Par où commencer ?',
  'welcome.buyTitle': 'Préparer mon futur bac',
  'welcome.buyText':
    'Vous pensez acheter un aquarium : décrivez-le, aqfish dit s’il tiendra, et pourquoi.',
  'welcome.exploreTitle': 'Explorer un bac',
  'welcome.exploreText': 'Un bac déjà en équilibre, à observer et à manipuler librement.',
  'welcome.environmentQuestion': 'Quel milieu voulez-vous explorer ?',
  'welcome.back': 'Retour',
  // Noms des milieux (#1010) : mêmes textes que `sim/environment.ts` (vérifié par test).
  'environment.tropical': 'Bac tropical',
  'environment.bassin': 'Bassin',
  'environment.paludarium': 'Paludarium',
  'environment.recif': 'Récif',
  'environment.eaufroide': 'Bac d’eau froide',
  'welcome.hint.tropical': 'Eau douce et chaude, des plantes et de petits poissons en banc.',
  'welcome.hint.bassin': 'Un bassin de jardin, à ciel ouvert, avec ses nénuphars.',
  'welcome.hint.paludarium': 'Moitié terre, moitié eau, pour les amphibiens.',
  'welcome.hint.recif': 'Eau de mer, coraux et poissons de récif.',
  'welcome.hint.eaufroide': 'Eau douce sans chauffage, des poissons qui aiment le frais.',

  // Prise en main en trois bulles (#917, ADR 0210).
  'tour.count': 'Prise en main · {number}/{total}',
  'tour.skip': 'Passer',
  'tour.next': 'Suivant',
  'tour.finish': 'Terminer',
  'tour.camera.title': 'Tourner autour du bac',
  'tour.camera.text':
    'Glissez sur le bac avec la souris, ou un doigt, pour en faire le tour. La molette, ou deux doigts qui pincent, rapproche ou éloigne. Les touches 1 à 5 donnent des vues toutes faites.',
  'tour.animal.title': 'Faire connaissance avec un animal',
  'tour.animal.text':
    'Survolez un animal, ou touchez-le du doigt : son cartel donne son nom courant et son nom scientifique. « Fiche » ouvre tout ce qu’il faut savoir sur lui.',
  'tour.reglages.title': 'Ouvrir les réglages',
  'tour.reglages.text':
    'Le bouton « Réglages » réunit l’eau, les animaux, le décor et la sauvegarde. Rien ne presse : le bac vit tout seul pendant que vous regardez.',

  // Choix de la langue, section « Affichage » des réglages.
  'settings.language': 'Langue',
} as const satisfies Readonly<Record<string, string>>;

/** Clé d'un texte de l'interface. */
export type MessageKey = keyof typeof FR;

/** Catalogue d'une langue : un texte par clé du catalogue de référence. */
export type Catalog = Readonly<Record<MessageKey, string>>;
