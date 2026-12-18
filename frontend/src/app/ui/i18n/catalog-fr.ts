import { ADVICE_FR } from './catalog-advice-fr';
import { ARRIVAL_FR } from './catalog-arrival-fr';
import { CLASSROOM_FR } from './catalog-classroom-fr';
import { GAUGES_FR } from './catalog-gauges-fr';
import { ALERTS_FR } from './catalog-alerts-fr';
import { CONTROL_FR } from './catalog-control-fr';
import { HOST_FR } from './catalog-host-fr';
import { IMPORT_FR } from './catalog-import-fr';
import { GUIDES_FR } from './catalog-guides-fr';
import { HELP_FR } from './catalog-help-fr';
import { SECTIONS_FR } from './catalog-sections-fr';
import { PANELS_FR } from './catalog-panels-fr';
import { PURCHASE_FR } from './catalog-purchase-fr';
import { SETTINGS_FR } from './catalog-settings-fr';
import { TANK_FR } from './catalog-tank-fr';
import { CARE_FR } from './catalog-care-fr';
import { LABELS_FR } from './catalog-labels-fr';
import { CONTENT_FR } from './catalog-content-fr';
import { SAVE_FR } from './catalog-save-fr';
import { SCENARIO_HINTS_FR } from './catalog-scenario-hints-fr';
import { SCENARIO_DISEASES_FR } from './catalog-scenario-diseases-fr';
import { SCENARIO_WATER_CARE_FR } from './catalog-scenario-water-care-fr';
import { SCENARIO_PRODUCTS_FR } from './catalog-scenario-products-fr';
import { COMMANDS_FR } from './catalog-commands-fr';
import { GESTURES_FR } from './catalog-gestures-fr';
import { SHEET_FR } from './catalog-sheet-fr';
import { SOURCES_FR } from './catalog-sources-fr';
import { SPECIES_FR } from './catalog-species-fr';
import { TOOLS_FR } from './catalog-tools-fr';
import { TRANSFER_FR } from './catalog-transfer-fr';
import { TREATMENTS_FR } from './catalog-treatments-fr';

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

  // Fenêtre « Réglages » (#1017) : en-tête, recherche, catégories, bouton qui l'ouvre.
  'settings.title': 'Réglages',
  'settings.panelLabel': 'Réglages de l’aquarium',
  'settings.aboutLabel': 'À propos d’aqfish',
  'settings.about': 'À propos',
  'settings.welcome': 'Accueil',
  'settings.close': 'Fermer',
  'settings.searchLabel': 'Rechercher un réglage',
  'settings.searchPlaceholder': 'Rechercher (touche /)',
  'settings.categoriesLabel': 'Catégories des réglages',
  'settings.back': '‹ Retour',
  'settings.results': 'Résultats',
  'settings.noResult': 'Aucun réglage ne correspond à « {query} ». Les catégories :',
  'settings.careEmpty': 'Aucun animal ne montre de points blancs : rien à soigner pour l’instant.',

  // Aide-mémoire des commandes (#74, #1017).
  'help.title': 'Commandes',
  'help.tourLabel': 'Revoir la prise en main',
  'help.tour': 'Prise en main',
  'help.foldLabel': 'Replier l’aide-mémoire (touche {key})',
  'help.fold': 'Replier',
  'help.unfoldLabel': 'Afficher l’aide-mémoire des commandes (touche {key})',
  'help.unfold': 'Commandes',

  // Barre du bas : vues, outils, photo, album (#1017).
  'toolbar.views': 'Préréglages de vue',
  'toolbar.view.top': 'Dessus',
  'toolbar.view.bottom': 'Dessous',
  'toolbar.view.front': 'Face',
  'toolbar.view.side': 'Côté',
  'toolbar.view.threeQuarter': '3/4',
  'toolbar.keyHint': '{label} (touche {key})',
  'toolbar.free': 'Libre',
  'toolbar.pixelArtLabel': 'Filtre pixel art (touche {key})',
  'toolbar.pixelArt': 'Pixel art',
  'toolbar.feed': 'Nourrir',
  'toolbar.tools': 'Outils d’entretien',
  'toolbar.scraper': 'Raclette',
  'toolbar.scraperLabel': 'Raclette : cliquer sur les algues',
  'toolbar.scraperPut': 'Poser la raclette',
  'toolbar.pruner': 'Sécateur',
  'toolbar.prunerLabel': 'Sécateur : cliquer sur une plante haute',
  'toolbar.prunerPut': 'Poser le sécateur',
  'toolbar.photo': 'Photo',
  'toolbar.photoLabel': 'Photo du bac : télécharger une image PNG de la vue',
  'toolbar.album': 'Album',
  'toolbar.albumLabel': 'Album photo du bac',

  // Tableau de bord, cadre haut : jauges de l'eau et simulation (#1017).
  'dashboard.label': 'Tableau de bord de l’eau',
  'dashboard.water': 'Eau',
  'dashboard.toggleFold': 'Eau : {quality}. Replier les jauges',
  'dashboard.toggleUnfold': 'Eau : {quality}. Déplier les jauges',
  'dashboard.curveLabel': 'Courbe sur 24 h : {name}',
  'dashboard.speed': 'Vitesse',
  'dashboard.simSpoken': 'Simulation : {season}{phase}, {hour}, {speed}',
  'dashboard.paused': 'en pause',
  'dashboard.speedSpoken': 'vitesse {speed}',
  // Saison du bassin (#858, #1199).
  'dashboard.season.printemps': 'printemps',
  'dashboard.season.ete': 'été',
  'dashboard.season.automne': 'automne',
  'dashboard.season.hiver': 'hiver',
  'dashboard.seasonTrend.hausse': 'l’eau se réchauffe',
  'dashboard.seasonTrend.baisse': 'l’eau se refroidit',
  'dashboard.seasonTrend.stable': 'température stable',
  'dashboard.seasonText': '{season}, {trend}',
  'dashboard.seasonSpoken': 'Saison : {text}',

  // Tableau de bord, bandeau bas : santé, alertes, entretien, bilan (#1017).
  'status.label': 'Santé des animaux et alertes',
  'status.health': 'Santé des animaux',
  'status.alerts': 'Alertes',
  'status.noAlert': 'Aucune alerte',
  'status.moreOne': '{count} autre alerte',
  'status.moreMany': '{count} autres alertes',
  'status.highlighted': '{animals} mis en évidence dans le bac.',
  'status.cause': 'Cause probable :',
  'status.todo': 'À faire :',
  'status.animals': 'Animaux concernés :',
  'status.showAnimals': 'Montrer les animaux',
  'status.why': 'Pourquoi ?',
  'status.whyLabel': 'Pourquoi ? {topic}',
  'status.wiki': 'Wiki : {page}',
  'status.wikiLabel': 'Ouvrir le wiki : page « {page} »',
  'status.maintenance': 'Entretien :',
  'status.tasks': 'Tâches d’entretien',
  'status.done': 'Fait',
  'status.doneLabel': '{task} : marquer comme fait',
  'status.lamp': 'Lampe :',
  'status.lampHours': '{hours} h par jour',
  // Avis sur la durée d'éclairage (#1101) : mot pour mot `lampReadout` de `sim/lamp.ts`.
  'status.lampAdvice': '{advice} (conseillé : {min} à {max} h, approximation de jeu)',
  'status.lampAdvice.courte': 'trop courte : les plantes poussent moins vite',
  'status.lampAdvice.conseillee': 'durée conseillée',
  'status.lampAdvice.longue': 'trop longue : les algues poussent',
  'status.feeder': 'Distributeur automatique',
  'status.lastActions': 'Dernières actions',
  'status.logLine': 'Jour {day} : {label}',
  'status.noAction': 'Aucune action pour l’instant',
  'status.careSession': 'Entretenir le bac',
  'status.review': 'Bilan du bac',
  'status.journalLabel': 'Journal du bac',
  'status.reviewTab': 'Bilan',
  'status.journalTab': 'Journal',
  'status.reviewEmpty': 'Rien à améliorer pour l’instant.',
  // Page « À propos » (#922), extraite au #1018.
  'about.title': 'À propos d’aqfish',
  'about.close': 'Fermer',
  'about.quoi.title': 'Ce qu’est aqfish',
  'about.quoi.p1':
    'Un aquarium à observer et à entretenir dans le navigateur : poissons, invertébrés, amphibiens et plantes de cinq milieux (bac tropical, bassin à koïs, paludarium, récif, eau froide), qui vivent, mangent, grandissent et salissent l’eau.',
  'about.quoi.p2':
    'Il sert à découvrir l’aquariophilie sans risquer la vie d’un animal : préparer un futur bac avant d’acheter, en parler en classe ou dans une association, ou simplement regarder.',
  'about.fabrication.title': 'Comment il est fait',
  'about.fabrication.p1':
    'aqfish est construit en continu par une équipe d’agents logiciels qui planifient, codent, testent et relisent chaque changement, sous la direction de Mathis. Le code, les décisions et les tests sont publics.',
  'about.fabrication.p2':
    'C’est un jeu : il simplifie. Il ne remplace ni un aquariophile expérimenté, ni un vétérinaire pour un animal réellement malade.',
  'about.sources.title': 'D’où viennent les informations',
  'about.sources.p1':
    'Chaque valeur biologique (température, pH, taille, volume, nourriture) indique sous elle sa source, avec un lien quand elle est consultable en ligne. Une valeur choisie pour le jeu, faute de source, porte la mention « Approximation de jeu ». Quand deux sources ne sont pas d’accord, la fiche le dit.',
  'about.licence.title': 'Licence',
  'about.licence.p1':
    'Le code est sous licence GNU AGPL-3.0 (ou toute version ultérieure) : on peut l’utiliser, le modifier et le redistribuer ; une version modifiée mise en ligne doit publier son code sous la même licence.',
  'about.licence.p2':
    'Les textes (fiches des espèces, documentation, textes de l’interface) sont sous licence CC BY-SA 4.0 : on peut les reprendre en citant aqfish et en les partageant sous la même licence.',
  'about.confidentialite.title': 'Confidentialité',
  'about.confidentialite.p1':
    'aqfish ne collecte aucune donnée : pas de compte, pas de mesure d’audience, pas de publicité.',
  'about.confidentialite.p2':
    'Le bac et la liste des scénarios réussis sont enregistrés dans ce navigateur seulement (stockage local). Le bac n’en sort que si vous l’exportez dans un fichier ou partagez son lien ; le bac voyage alors dans le lien lui-même, sans passer par un serveur du projet.',
  'about.confidentialite.p3':
    'Les pages sont servies par GitHub Pages, qui, comme tout hébergeur, peut garder une trace technique des visites.',
  'about.accessibilite.title': 'Accessibilité',
  'about.accessibilite.p1':
    'aqfish n’a pas fait l’objet d’un audit d’accessibilité : il n’est déclaré conforme à aucun référentiel (RGAA, WCAG).',
  'about.accessibilite.p2':
    'Ce qui existe : panneaux et fenêtres utilisables au clavier (Tab, Échap, flèches), boutons et fenêtres nommés pour les lecteurs d’écran, contrastes des textes vérifiés par des tests automatiques, réglage « Réduire les mouvements » qui suit aussi la préférence du système, mode faible capacité pour les ordinateurs modestes.',
  'about.accessibilite.p3':
    'Limites connues : le bac en 3D lui-même ne se lit pas au lecteur d’écran, seuls les panneaux le décrivent ; tourner la caméra librement demande la souris ou le toucher (des vues prédéfinies existent au clavier).',
  'about.link.source': 'Code source et historique du projet',
  'about.link.docs': 'Références de la documentation du projet',
  'about.link.codeLicense': 'Licence du code (GNU AGPL-3.0)',
  'about.link.textLicense': 'Licence des textes (CC BY-SA 4.0)',
  // Fenêtre « Réglages » : groupes, catégories et réglages (#1018).
  ...SETTINGS_FR,
  // Panneaux : wiki des espèces, séance d'entretien (#1026).
  ...PANELS_FR,
  // Outils du bac : pharmacie, album, nourriture, légende, guide, partage (#1030).
  ...TOOLS_FR,
  // Sections du panneau « Réglages » : bacs, produits (#1032).
  ...CONTROL_FR,
  // Sections du panneau « Réglages », seconde moitié (#1037).
  ...SECTIONS_FR,
  // Hôte du bac, tableau de bord et petits composants (#1038).
  ...HOST_FR,
  // Guides de soins du wiki (#1046).
  ...GUIDES_FR,
  // Traitements des points blancs : gestes, état, sources (#1048).
  ...TREATMENTS_FR,
  // Alertes du tableau de bord et calendrier d'entretien (#1051).
  ...ALERTS_FR,
  // Aide au débutant et bilan du bac (#1052).
  ...HELP_FR,
  // Verdict « avant d'acheter » et trois mois en accéléré (#1053).
  ...PURCHASE_FR,
  // Séance d'entretien, journal et capacité du bac (#1054).
  ...TANK_FR,
  ...CONTENT_FR,
  // Fiche des espèces : intitulés, valeurs, statuts et mises en garde (#1068).
  ...SHEET_FR,
  // Noms des espèces et cartel du wiki (#1069).
  ...SPECIES_FR,
  // Statut légal et soins des espèces (#1070).
  ...CARE_FR,
  // Libellés d'espèces, mélanges déconseillés et noms de plantes (#1071).
  ...LABELS_FR,
  // Problèmes d'une sauvegarde refusée (#1081).
  ...SAVE_FR,
  // Messages des gestes de soin (points blancs #1082, autres produits #1102).
  ...GESTURES_FR,
  // Aide-mémoire des commandes (#1092).
  ...COMMANDS_FR,
  // Précisions des références de sources (#1094).
  ...SOURCES_FR,
  // Âge, conseil de nourrissage et effets secondaires des produits (#1093).
  ...ADVICE_FR,
  // Jauges de l'eau et résumé de santé du tableau de bord (#1091, #1105).
  ...GAUGES_FR,
  // Transfert refusé à l'épuisette (#1102).
  ...TRANSFER_FR,
  // Avertissements d'ajout et messages de la quarantaine (#1113).
  ...ARRIVAL_FR,
  // Scénarios guidés pour la classe (#1117).
  ...CLASSROOM_FR,
  ...SCENARIO_DISEASES_FR,
  ...SCENARIO_WATER_CARE_FR,
  ...SCENARIO_PRODUCTS_FR,
  // Refus d’un scénario importé (#1194, #1204).
  ...IMPORT_FR,
  // Indices des consignes des scénarios guidés (#1180).
  ...SCENARIO_HINTS_FR,
} as const satisfies Readonly<Record<string, string>>;

/** Clé d'un texte de l'interface. */
export type MessageKey = keyof typeof FR;

/** Catalogue d'une langue : un texte par clé du catalogue de référence. */
export type Catalog = Readonly<Record<MessageKey, string>>;
