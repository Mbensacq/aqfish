# 0214 — Scénarios guidés : conditions en données, bac de scénario jamais enregistré

- Statut : acceptée
- Date : 2026-12-10
- Auteur : Dev, cycle 422, issue #1117 (Classe 2/4)

## Contexte

`docs/EDITION-GRAND-PUBLIC.md` § 2 prévoit des scénarios guidés pour les élèves de SVT : un bac
de départ, des consignes, et une case qui se coche seule quand l'élève a fait ce qu'il fallait.
Le parcours « Mon premier aquarium » (ADR 0119) a déjà une machine à états pure lue sur
l'état du bac. Un scénario ne doit pas écraser le bac enregistré de l'élève (le lien direct du
lot 4/4 lancera un scénario sans que l'élève l'ait choisi). `ui/aquarium-host/aquarium-host.ts`
est à sa limite de taille (`qualite-exceptions.json`) : rien ne peut s'y ajouter.

## Décision

1. **Modèle en données** (`sim/classroom-scenario.ts`) : un scénario est un objet
   (`ClassroomScenario`) : identifiant, bac de départ (environnement, filtre neuf, animaux de
   départ), consignes ordonnées, texte de fin. Chaque consigne porte une **condition décrite en
   données** (`ScenarioCondition` : effectif minimal, nourri depuis le départ, concentration
   minimale d'un composé azoté, tâche d'entretien notée depuis le départ), évaluée par une
   fonction pure (`conditionMet`) sur un instantané du bac (`scenarioFacts`) et le point de
   départ du scénario. Aucun script, aucune fonction fournie par le scénario : un scénario se
   relit, se valide et se traduit comme une donnée.
2. **Consignes dans l'ordre** : contrairement au parcours, une consigne ne se coche que quand
   c'est son tour (on observe l'ammoniaque avant les nitrites) ; plusieurs peuvent se cocher au
   même relevé. Une consigne cochée le reste ; un bac revenu en arrière (temps ou granulés plus
   petits qu'au départ) fait repartir le scénario de zéro, comme le parcours.
3. **Validation du modèle** (`validateScenario`, testée pour chaque scénario proposé) : au moins
   une consigne, identifiants uniques, chaque condition atteignable aux bornes de la simulation
   (`MAX_CONCENTRATIONS`, `MAX_TOTAL_FISH`, seuil fini et positif) et fausse sur le bac de
   départ. Un scénario mal écrit est refusé par les tests, jamais découvert en classe.
4. **Bac de scénario séparé du bac enregistré** : au lancement, la session
   (`ui/classroom-scenario/classroom-scenario-session.ts`) demande à la sauvegarde automatique
   un dernier enregistrement complet du bac en cours, puis la coupe jusqu'au rechargement de la
   page (`SaveShareController.suspendAutosave`), et seulement ensuite installe le bac de départ
   par l'import habituel. « Quitter le scénario » recharge la page, qui relit le bac enregistré.
   L'avancement vit dans la session, pas dans le monde ni dans la sauvegarde : rien n'est ajouté
   au format de sauvegarde.
5. **Branchement hors de l'hôte** : la session lit l'hôte par une interface étroite
   (`ScenarioHost` : `saves`, `importSave`, `world`, relevés `water`, `population`,
   `maintenance`) que `AquariumHost` satisfait tel quel ; le composant racine la branche
   (`follow`). Le panneau « Scénario » prend la place du parcours, aux mêmes conditions
   d'affichage.

## Premier scénario : « Le cycle de l'azote »

Bac tropical neuf (filtre à 5 %, ADR 0123), sans animal ; consignes : ajouter trois poissons,
nourrir, observer l'ammoniaque (au moins 0,05 mg/L), puis les nitrites (au moins 0,01 mg/L),
noter un test de l'eau, changer l'eau. Les seuils d'observation sont une **approximation de
jeu** : trois petits poissons nourris une fois par jour de jeu font culminer l'ammoniaque vers
0,10 à 0,14 mg/L (jours 5 à 6) et les nitrites vers 0,02 à 0,03 mg/L (jours 14 à 17), sous les
seuils « à surveiller » (`COMPOUND_THRESHOLDS`) : le pic se lit sur la courbe, d'où la mesure
affichée dans le panneau. Sources des textes : `docs/SOINS.md` § 2 (« Cyclage », UF/IFAS FA16),
`docs/ECOSYSTEME.md` § 4 (S4).

## Conséquences

- Ajouter un scénario : un objet de plus dans `CLASSROOM_SCENARIOS`, ses clés dans
  `ui/classroom-scenario/scenario-texts.ts` et les catalogues `catalog-classroom-*.ts` ; les
  tests de validation et de textes le couvrent d'office.
- Un nouveau genre de condition demande une ligne dans `ScenarioCondition`, `conditionMet` et
  `unreachable` : le `switch` exhaustif de TypeScript le rappelle.
- Le scénario ne survit pas au rechargement de la page (lot 4/4 : lien direct, qui pourra le
  relancer depuis l'URL). Importer un bac pendant un scénario le fait suivre sur ce bac.
- Le cycle complet dure des jours de jeu : environ un quart d'heure à ×4 pour l'ammoniaque,
  une heure pour les nitrites. Les tests de bout en bout importent un bac avancé plutôt que
  d'attendre (`docs/PIEGES.md`, cycle 179).

## Lot 3/4 : « Trop de poissons » et « La panne de chauffage » (#1118, Dev, cycle 423)

- **Liste séparée** : les scénarios proposés et `classroomScenarioById` passent dans
  `sim/classroom-scenarios.ts`, qui importe le mécanisme ; `sim/classroom-scenario.ts` ne garde
  que le modèle, les conditions et « Le cycle de l'azote ». Pas de cycle d'import, et le
  mécanisme ne grossit plus à chaque scénario.
- **Conditions ajoutées** : effectif maximal (`animals-at-most`), température de l'eau minimale
  ou maximale (`temperature-at-least`, `temperature-at-most`), température visée par le
  chauffage minimale (`heater-at-least`, `targetTemperature`), nombre d'animaux aux points
  blancs visibles (`ich-visible-at-least`, stade contagieux de `sim/disease.ts`).
  `scenarioFacts` lit en plus la température, la température visée et ce nombre.
- **Bac de départ** : consigne du chauffage et température de l'eau facultatives. La panne
  commence « cette nuit » (eau déjà à 20 °C, chauffage à 16 °C) : une condition « eau à 23 °C
  au moins » serait vraie sur un bac à 24 °C, et la validation refuse à raison toute consigne
  vraie au départ, même si l'ordre l'empêcherait de se cocher seule.
- **Pas d'oxygène** : l'oxygène dissous n'est pas simulé ; « Trop de poissons » ne parle que
  d'ammoniaque. Seuil d'observation 0,4 mg/L (approximation de jeu) : 50 animaux, filtre mûr,
  nourris une fois par jour de jeu, le dépassent dès le deuxième jour ; 24 animaux plafonnent
  vers 0,2 mg/L (testé).
- **Mesure affichée** : le panneau n'affiche une mesure chiffrée que pour un composé ; la
  température se lit sur la jauge du tableau de bord.

## Lot 4/4 : ouvrir un scénario par un lien (#1119, Dev, cycle 424)

- **Requête, pas fragment** : `?scenario=<identifiant>` sur l'adresse du bac complet. Le fragment
  est déjà pris par `#integrer` (ADR 0211) et `#partage=` (ADR 0105) ; la requête les laisse
  intacts. Analyse pure dans `sim/scenario-link.ts` (`parseScenarioLink`) : premier paramètre si
  répété, espaces de bord retirés, vide ou absent sans effet, identifiant de plus de 64
  caractères inconnu sans recherche.
- **Lancement sans confirmation, sauvegarde intacte** : le scénario se lance dès que le bac est
  prêt, par `ClassroomScenarioSession.launch`, comme depuis le guide. Le bac relu au démarrage
  est enregistré tel quel puis la sauvegarde automatique est coupée : la sauvegarde existante
  n'est ni remplacée ni lue comme bac du scénario, et « Quitter » la retrouve. Une
  confirmation (comme pour un lien partagé) n'apporterait rien, puisque rien n'est écrasé ; elle
  ajouterait un clic à chaque élève.
- **Accueil et guide de première visite non ouverts** sur un lien valide : ils recouvriraient le
  panneau du scénario. Ils restent dus à la visite suivante (rien n'est mémorisé).
- **Identifiant inconnu** : message dans l'emplacement du panneau, refermable, et démarrage
  normal (sauvegarde relue).
- **Ignoré en capture et en fond d'écran** (l'interface y est absente) : captures inchangées.
- **« Copier le lien »** à côté de chaque bouton de lancement du guide : `fullTankUrl` (ADR 0211)
  suivie de `?scenario=<id>`. Copie refusée : le lien est affiché pour être copié à la main. La
  copie dans le presse-papiers passe dans `core/clipboard/copy-text.ts`, partagée avec le lien
  de partage.

## Lot 5 : « Les plantes et les nitrates » (#1131, Dev, cycle 427)

- **Conditions ajoutées** : plantes du décor en nombre minimal (`plants-at-least`, de 1 à
  `MAX_DECOR_ITEMS`) et composé sous un seuil (`compound-at-most`, seuil dans
  [0, maximum[ : au maximum, la condition serait toujours vraie). `scenarioFacts` compte en plus
  les plantes du décor, sans tableau intermédiaire.
- **Bac de départ** : deux options facultatives, `withoutPlants` (plantes du décor par défaut
  retirées par `setDecorInPlace`, rochers et bois gardés, obstacles recalculés) et `nitrate`
  (mg/L, borné comme la simulation, vérifié par `validateScenario`). Le scénario part d'un bac
  tropical mûr de six néons, sans plantes, à 30 mg/L (entre « à surveiller » et « mauvaise ») :
  une consigne « au moins dix plantes » serait vraie sur le bac par défaut, qui en a huit.
- **Modèle d'absorption inchangé** (`sim/plant-uptake.ts`) : avec six radeaux de salvinia et
  quatre grandes plantes posés à l'éditeur, nourri une fois par jour de jeu, les nitrates
  passent sous 27 mg/L le sixième jour (une demi-heure à la vitesse ×4) ; sans plante, ils
  montent (testé). Seuil de 27 mg/L : approximation de jeu. Une baisse plus forte demanderait
  des dizaines de plantes ou des jours de jeu de plus.
- **Mesure affichée** : le panneau montre aussi la mesure d'un composé « au plus », avec son
  objectif.

## Lot 6 : « Le pH qui dérive » (#1132, Dev, cycle 428)

- **Conditions ajoutées** : pH au moins (`ph-at-least`, seuil dans ]`MIN_PH`, `MAX_PH`] : au
  minimum, la condition serait toujours vraie) et pH au plus (`ph-at-most`, seuil dans
  [`MIN_PH`, `MAX_PH`[). `scenarioFacts` relève en plus le pH de l'eau. Seule « au moins » sert
  au scénario ; « au plus » est prête pour un bac trop basique (récif, eau dure).
- **Bac de départ** : option facultative `ph`, bornée comme la simulation et vérifiée par
  `validateScenario`. Le scénario part d'un bac tropical mûr de huit guppys à pH 6,4, sous leur
  plage tolérée (6,5 à 8,5, `SPECIES_PH`) : la jauge pH est au rouge. La dérive du modèle
  (`sim/water-ph.ts`) est trop lente pour être observée en classe (de l'ordre de 0,01 par jour de
  jeu pour le bac par défaut) : le scénario part d'un pH déjà dérivé, et la consigne porte sur la
  correction.
- **Modèle inchangé** : un changement d'eau (30 %, eau neuve à pH 7) remonte le pH de 6,4 à 6,58
  (plage tolérée, jauge orange) ; trois changements s'arrêtent à 6,79, quatre, ou deux et une
  dose de régulateur (+0,1, trois par jour au plus), atteignent le bas de la plage idéale (6,8,
  jauge verte). Testé à gros pas, déterministe.
- **Pas de mesure affichée** dans le panneau pour le pH : la jauge pH du tableau de bord change
  de couleur aux deux seuils du scénario, ce qui suffit à suivre la consigne.

## Lot 7 : « Le poisson malade » (#1133, Dev, cycle 429)

- **Conditions ajoutées** : traitement en cours (`ich-treatment-active`, vraie tant que la cure
  des points blancs avance, `WaterState.ichCure` présente) et malades au plus
  (`ich-infected-at-most`, effectif entier dans [0, `MAX_TOTAL_FISH`], incubation comprise ;
  à 0, c'est la guérison). `scenarioFacts` relève en plus `ichInfected` et `ichTreatment`. Sur un
  bac sans maladie, « malades au plus 0 » serait vraie au départ : `validateScenario` refuse un
  tel scénario.
- **Bac de départ** : option facultative `ichInfected`, nombre entier de poissons porteurs, pris
  dans l'ordre parmi ceux qui attrapent les points blancs (`catchesIch`), en incubation (âge 0,
  aucun signe) : la première consigne (points visibles) reste fausse au départ, et les points
  apparaissent en `ICH_VISIBLE_AT` secondes de jeu (5 minutes). Aucun tirage.
- **Scénario** : bac tropical mûr de six guppys et six néons, un guppy porteur. Consignes :
  repérer les points, remonter le chauffage jusqu'au plafond du geste « Chaleur » (`heatCeiling`,
  26 °C : haut de la plage tolérée des néons, fiche de l'espèce), verser le médicament, constater
  la guérison. La chaleur seule ne lance pas la cure. Au-dessus de 24 °C, le cycle dure une
  journée de jeu : avec une dose tous les deux jours (notice Sera, jours 1 et 3), les poissons
  guérissent au cinquième jour ; une seule dose ne suffit pas (la protection retombe, la cure
  s'efface). Testé à gros pas (écosystème au pas de 5 s, puis maladies et traitement au même pas),
  déterministe.
- **Isolement hors périmètre** : la quarantaine en deux bacs n'est pas demandée ici ; le scénario
  traite le bac entier, comme le fait le geste de soin.

## Lot 8 : bilan imprimable (#1134, Dev, cycle 430)

- **Modèle pur** (`sim/scenario-report.ts`) : `scenarioReport` renvoie `null` tant qu'une consigne
  reste à faire, sinon l'identifiant du scénario, les consignes réussies dans l'ordre, la durée en
  heures de jeu (longueur de journée par défaut, `DEFAULT_DAY_LENGTH_SECONDS`) et les pics. Rien
  d'autre : ni nom de bac, ni date, ni identité de l'élève (testé sur la liste des champs).
- **Pics suivis par la session, pas lus dans l'historique** : l'historique de l'eau (ADR 0118) ne
  couvre que 24 h de jeu, un scénario en dure souvent plusieurs jours. La session garde, depuis
  le lancement, le plus fort de chaque composé azoté et le plus bas et le plus haut de la
  température et du pH (`startPeaks`, `updatePeaks`, même objet si rien ne change ; mesure non
  finie ignorée). Les pics ne vont pas dans la sauvegarde, comme l'avancement.
- **Impression par le navigateur** : « Imprimer le bilan » (panneau, scénario terminé) ouvre une
  feuille claire par-dessus le bac ; son bouton « Imprimer » appelle `window.print()`. Aucun PDF
  produit par le code (hors périmètre), aucune requête. La feuille d'impression globale
  (`styles.scss`, `@media print`) ne s'applique que si le bilan est ouvert (`:has()`) : elle masque
  tout ce qui ne le contient pas, remet ses ancêtres dans le flux (le panneau est fixe, la page
  plein écran sans défilement) et fixe les marges de la page (18 mm et 16 mm). Lignes de tableau,
  consignes et paragraphes ne se coupent pas entre deux pages.

## Lot 9 : « Trop de lumière, trop d'algues » (#1145, Dev, cycle 434)

- **Conditions ajoutées**, toutes portées sur l'eau et lues sans toucher au format de sauvegarde
  (`WaterState.lighting` et `WaterState.algae` existent depuis #476) : éclairage au plus
  (`lighting-at-most`, seuil dans [0, 24[ : à 24 h, la condition serait toujours vraie), plaques
  d'algues visibles au plus (`algae-visible-at-most`, entier dans [0, 7] : huit plaques, toujours
  vrai) et couverture moyenne des vitres au plus (`algae-coverage-at-most`, dans [0, 1[).
  `scenarioFacts` relève en plus la durée d'éclairage (`lightingOf`), les plaques visibles (au
  moins `ALGAE_VISIBLE_COVERAGE`, sans tableau intermédiaire) et la couverture (`algaeCoverage`).
- **Bac de départ** : options facultatives `lighting` (heures par jour, arrondies comme le réglage
  de la lampe) et `algae` (toutes les plaques à cette couverture, `sampleAlgae`), bornées et
  vérifiées par `validateScenario` ; des algues dans un bac où elles ne poussent pas (bassin,
  récif) sont refusées.
- **Scénario** : bac tropical mûr de huit néons (non brouteurs), lampe à 14 h, vitres couvertes à
  60 % (alerte « Algues envahissantes »), nitrates à 10 mg/L, sous le seuil de pousse (20) : la
  lumière est seule en cause. Consignes : lampe à 10 h au plus, relever les algues et l'eau (test
  de l'eau), racler jusqu'à quatre plaques visibles au plus, puis jusqu'à 20 % de couverture au
  plus (deux plaques restantes), sous le seuil de l'alerte (25 %). À 10 h et nitrates bas, les
  algues ne repoussent plus : seule la raclette les fait baisser (testé à gros pas sur un jour de
  jeu, déterministe).
- **« Relever » validé par le test de l'eau** : compter des taches n'est pas un geste que la
  simulation voit ; la consigne demande de noter les algues et les nitrates, puis de marquer le
  test de l'eau, comme « Mesurer l'eau » des autres scénarios.
- **Pas de mesure affichée** dans le panneau pour les algues : l'alerte du tableau de bord
  (« Algues envahissantes », puis « Algues en prolifération », puis plus rien) suit la consigne.

## Lot 10 : « Le filtre encrassé » (#1149, Dev, cycle 435)

- **Hypothèse de l'issue infirmée** : l'encrassement du filtre n'est pas lisible depuis l'état
  du bac. L'éponge n'a pas d'état de saleté ; le filtre n'a qu'une efficacité bactérienne
  (`WaterState.filter`, #538) que seul un rinçage au robinet fait baisser (#606). Le calendrier
  d'entretien ne peut pas montrer « Nettoyage du filtre » en retard au départ : les temps de
  sauvegarde sont positifs et un bac de scénario commence à `time = 0` (décaler l'horloge du
  monde vieillirait les animaux). Simuler l'encrassement (débit, oxygène) serait une nouvelle
  simulation du filtre, hors périmètre de l'issue.
- **Conséquence** : aucune condition nouvelle ; deux options de bac de départ, `ammonia` et
  `nitrite` (mg/L, dans [0, `MAX_CONCENTRATIONS`]), vérifiées par `validateScenario` et
  appliquées avec les nitrates (`applyStartCompoundsInPlace`). Les consignes réutilisent
  `maintenance-done` (test de l'eau, nettoyage du filtre) et `compound-at-most`.
- **Scénario** : bac tropical mûr de huit néons, ammoniaque à 1,5 mg/L et nitrites à 0,5 mg/L
  (alertes « à surveiller »). Consignes : tester l'eau, rincer l'éponge dans l'eau du bac
  (séance « Entretenir le bac », étape « Le filtre »), ammoniaque à 0,5 mg/L au plus, nitrites
  à 0,1 mg/L au plus. Le filtre mûr fait redescendre les composés en un à quatre jours de jeu
  (testé à gros pas) ; un rinçage au robinet le divise par deux et ralentit la descente.
- **Honnêteté des textes** : le départ est présenté comme une supposition (« On suppose que le
  filtre n'a pas été nettoyé depuis longtemps »), et la consigne de l'ammoniaque dit que le jeu
  ne simule pas une éponge bouchée : c'est le filtre gardé vivant qui fait baisser l'ammoniaque.
  Les composés baissent aussi sans rinçage ; l'ordre des consignes impose seulement le geste.
- **Suite possible** (décision de Planif) : un état d'encrassement de l'éponge qui réduit
  l'efficacité du filtre et que le rinçage rétablit, avec son format de sauvegarde.

## Lot 11 : niveau, durée et filtre de la liste (#1147, Dev, cycle 436)

- **Données** : chaque scénario porte `level` (`decouverte` ou `intermediaire`,
  `SCENARIO_LEVELS` dans `sim/scenario-level.ts`) et `durationMinutes` (entier dans [5, 60],
  une heure de cours au plus). `validateScenario` refuse un niveau inconnu (donnée mal typée
  comprise) et une durée hors bornes, non entière ou non finie, avant tout autre contrôle.
- **Répartition** : « découverte » pour les scénarios à un seul phénomène et gestes simples
  (cycle de l'azote, trop de poissons, plantes et nitrates, trop de lumière), « intermédiaire »
  pour ceux qui croisent deux réglages ou un traitement (panne de chauffage, pH qui dérive,
  poisson malade, filtre encrassé). **Durées estimées** (15 à 25 min) : approximation de Dev,
  non mesurée en classe, à corriger sur retour d'enseignant.
- **Filtre** : boutons radio natifs dans un `fieldset` (« Tous », puis chaque niveau), donc
  flèches du clavier sans code ; non mémorisé, « Tous » à chaque chargement. Le niveau et la
  durée s'affichent sous les boutons de chaque scénario.

## Lot 11 : fiche de l'enseignant (#1146, Dev, cycle 437)

- **Tout vient des données du scénario** : un champ `goal` (but de la séance, une phrase) est
  ajouté à `ClassroomScenario` et exigé par `validateScenario` (vide ou fait de blancs : refusé).
  Niveau, durée, consignes (action, pourquoi), conclusion (« Réponse attendue ») existaient déjà.
  Le but passe au catalogue comme les autres textes (`SCENARIO_KEYS[id].goal`, français vérifié
  mot pour mot par `scenario-texts.spec.ts`).
- **Valeur attendue écrite depuis la condition** (`ui/classroom-scenario/scenario-condition-text.ts`) :
  une écriture par genre de condition, dans une table typée sur `ScenarioCondition['kind']` (un
  genre nouveau sans écriture ne compile pas). Seuils lus dans la condition, nombres sans zéro
  inutile, selon la langue ; noms des composés et des tâches repris des clés existantes
  (`review.*.name`, `maintenance.task.*`).
- **Même feuille que le bilan** : `ScenarioTeacherSheet` reprend `scenario-report-sheet.scss` et
  porte `data-scenario-report`, si bien que la règle d'impression globale (`styles.scss`) la
  traite sans changement. Ouverte depuis la liste des scénarios du guide (« Fiche de
  l'enseignant »), elle recouvre le guide, qui s'efface sans se fermer (`guide--behind`) ; Échap,
  même hors de la fiche, ne ferme qu'elle et rend le focus au bouton qui l'a ouverte.

## Lot 12 : courbe de l'eau dans le bilan (#1148, Dev, cycle 438)

- **Une seule grandeur, donnée du scénario** (`sim/scenario-curve.ts`, `scenarioCurveSeries`) :
  celle de la première consigne qui porte sur l'eau (composé azoté ; température, chauffage
  compris ; pH). Sans consigne de ce genre (« Trop de lumière »), les nitrates. Pas de champ
  ajouté à `ClassroomScenario` : la grandeur se déduit des conditions et suit leurs changements.
- **Suivie par la session, comme les pics** : l'historique de l'eau (ADR 0118) ne couvre que
  24 h de jeu. La session relève la grandeur au rythme des relevés de l'interface, rien au pas
  de simulation ni dans la sauvegarde. Au plus 48 points : un point par quart d'heure de jeu,
  puis, la courbe pleine, un point sur deux est retiré et l'écart double (départ et dernier
  relevé gardés). Sur un scénario de 20 jours, l'écart final est de 16 h ; le dernier point peut
  donc précéder la fin d'au plus un écart (approximation acceptée).
- **Tracé SVG par le code** (`ui/classroom-scenario/scenario-report-chart-geometry.ts`, fonctions
  pures ; composant `ScenarioReportChart`) : trait plein, carrés ouverts aux relevés, trois
  valeurs à l'axe vertical, départ et fin à l'axe des heures, filets en pointillés ; encre seule,
  donc lisible en noir et blanc. Échelle depuis zéro pour les composés, centrée pour la
  température et le pH, avec un écart minimal (une eau stable ne dessine pas de faux relief).
  Largeur bornée à celle du `viewBox` (560) pour garder la taille du texte à l'impression.
- `formatReportNumber` passe dans `scenario-report-format.ts` : le graphique et le bilan s'en
  servent tous deux sans cycle d'import.

## Lot 13 : encrassement de l'éponge du filtre (#1162, Dev, cycle 441)

Premier lot de l'épopée v1.52 « Le filtre qui s'encrasse », suite du lot 10 : l'éponge reçoit
un état de saleté, sans encore changer l'efficacité du filtre.

- **État** : champ facultatif `spongeDirt` de l'eau du bac (`WaterState`), nombre dans
  [0, 1], 0 = éponge propre, 1 = éponge bouchée. Il vit dans l'eau, à côté de `filter`,
  `cycling` et `carbon`, parce que l'eau porte déjà tout l'état du filtre et qu'elle est copiée,
  sauvegardée et relue d'un seul tenant (`copyWater`, `readWater`). Lecture par
  `spongeDirt(water)` (`sim/filter-rinse.ts`) : 0 si le champ est absent ou non fini, valeur
  ramenée dans [0, 1] sinon.
- **Départ** : aucun bac ne porte le champ (bac par défaut, bac neuf ajouté à la pièce, bac de
  départ des scénarios) : éponge propre.
- **Rinçage** : dans l'eau du bac comme au robinet, `rinseFilterInPlace` retire le champ
  (`delete`, action ponctuelle, jamais dans la boucle de pas ; voir `docs/PIEGES.md`, `delete`
  sur l'état d'eau). Au robinet, la perte de bactéries de #606 est inchangée, y compris avec un
  filtre à efficacité nulle (l'éponge est rincée, rien à tuer). Le changement d'eau n'y touche
  pas : l'éponge reste dans le filtre.
- **Format de sauvegarde** : dans l'objet `water` du corps d'un monde, après `phRegulatorWait`
  (ordre d'écriture `OPTIONAL_ORDER`), par exemple `"spongeDirt": 0.25`. Absent : éponge
  propre, ce qui garde lisibles, et au texte identique, toutes les sauvegardes antérieures. Une
  valeur présente qui n'est pas un nombre fini dans [0, 1] (bornes comprises) refuse la
  sauvegarde avec « eau : spongeDirt doit être un nombre dans [0, 1] ». Pas de changement de
  schéma (schéma 1) : un champ facultatif nouveau suffit, comme `carbon` ou `ambient`. Le champ
  est sans unité, hors de la conversion des composés azotés (`sim/save-units.ts`).
- **Empreintes** : aucun monde existant ne porte le champ ; les empreintes de
  `sim/non-regression.spec.ts` et les captures ne changent pas.
- **Suite** (lots suivants) : croissance de l'encrassement avec le temps et la charge, puis
  effet sur le filtre. Si la croissance s'écrit à chaque pas, préférer alors un champ toujours
  présent à l'ajout et au retrait du champ (forme de l'objet stable, `docs/PIEGES.md`) et
  décider si 0 s'écrit dans la sauvegarde.

## Lot 14 : l'éponge s'encrasse et le filtre épure moins bien (#1163, Dev, cycle 442)

Deuxième lot de l'épopée v1.52 : l'état du lot 13 croît, et il agit sur le filtre.

- **Croissance** (`sim/sponge-clogging.ts`) : la part propre de l'éponge décroît en
  exponentielle, `d ← 1 − (1 − d) e^(−x)`, avec `x` = taux × durée pour le temps et la charge
  (`SPONGE_DIRT_BASE_PER_DAY` + `SPONGE_DIRT_PER_LOAD_LITER_DAY` × charge par litre, par jour de
  jeu), et `x` = `SPONGE_DIRT_PER_FOOD_MG_LITER` × mg de nourriture par litre pour les repas
  (nourriture pourrie comptée `DECAYED_FOOD_DIRT_FACTOR` = 2 fois). L'encrassement reste dans
  [0, 1] à tout pas, même énorme, et un pas long vaut les pas courts qui le composent. Sans
  filtre (efficacité nulle), pas d'éponge : rien ne s'écrit.
- **Effet** : `effectiveFilter` = `filter` × (1 − (1 − `CLOGGED_FILTER_FLOOR`) × d), avec un
  plancher de 0,25 (éponge bouchée : l'eau contourne le média, mais des bactéries restent
  ailleurs). Seules les conversions de `stepWaterInPlace` le lisent ; `filter` (les bactéries)
  n'est pas touché, et le brassage des roches (`sim/decor-water.ts`) non plus (débit hors
  périmètre). À encrassement 0, le facteur vaut exactement 1 : résultat identique au bit près.
- **Constantes** : hypothèses de jeu, aucune source ne chiffrant la vitesse de colmatage. Calées
  pour que le bac tropical de départ, nourri une fois par jour, atteigne environ la moitié de
  l'encrassement en un mois de jeu (conseil courant : rincer toutes les deux à quatre semaines ;
  calendrier d'entretien : 30 jours). Relevés dans `docs/ECOSYSTEME.md` § 4.
- **Place dans le pas** : `stepSpongeStageInPlace` (`sim/world-step-life.ts`), après l'eau, les
  algues et les plantes, au pas fin (`stepWaterLifeInPlace`, avec la nourriture du pas) comme à
  gros pas (`sim/ecosystem-step.ts` ; les repas de `feedAnimalsInPlace` encrassent tout de
  suite). La conversion d'un pas lit donc l'encrassement de la fin du pas précédent.
- **Champ ajouté par le pas, pas toujours présent** : le lot 13 suggérait un champ toujours
  présent si la croissance s'écrivait à chaque pas. Écarté : il changerait le texte de toutes les
  sauvegardes neuves et le contrat du lot 13 (bac neuf sans champ). Le champ apparaît au premier
  pas et ne disparaît qu'au rinçage, action ponctuelle de l'utilisateur : la forme de l'objet
  change au plus une fois par rinçage, jamais à chaque pas.
- **Ordre du texte des sauvegardes** : un monde relu doit avancer au bit près et au texte près
  comme le monde jamais sauvegardé, ordre des clés compris (`save.spec.ts`). `readWater` écrit
  désormais `spongeDirt` **en dernier** (après `ambient`), parce que le pas l'ajoute après toutes
  les autres étapes de l'eau ; les refus et leurs messages ne changent pas (`docs/PIEGES.md`).
- **Entretien des scénarios** : le harnais gagne `filterRinseEveryDays` ; l'entretien normal
  rince l'éponge à la période du calendrier (`MAINTENANCE_PERIOD_DAYS.filter`), et S12 est
  étendu d'un bac « bien entretenu » (rinçage par quinzaine, `FORTNIGHT_RINSE_DAYS`) et d'un
  bac tropical jamais rincé. Les scénarios sans changement d'eau gardent le rinçage de
  l'entretien normal. Les trois mois « avant d'acheter » (`sim/purchase-forecast.ts`), qui
  annoncent le rinçage dans l'entretien, rincent eux aussi l'éponge à la période du calendrier
  à partir de l'arrivée des animaux.
- **Empreintes** : les dix scénarios de `non-regression.spec.ts` (tous hors mode décor), neuf
  branches de `step-caracterisation.spec.ts` (toutes sauf le
  mode décor), 92 résultats acceptés de `save-caracterisation.spec.ts` (aucun refus) et les
  composés du bac affiché de `room-state.spec.ts` changent : seul l'encrassement en est la cause.

## Lot 15 : signaler le filtre encrassé (#1164, Dev, cycle 443)

Troisième lot de l'épopée v1.52 : le joueur voit l'éponge encrassée et sait quoi faire.

- **Seuil nommé** : `SPONGE_CLOGGED_ALERT` = 0,5 (`sim/sponge-clogging.ts`, à côté des
  constantes de l'encrassement plutôt que dans `sim/constants.ts`, qui ne porte que les
  constantes du pas). Hypothèse de jeu : le filtre y a perdu plus d'un tiers de son efficacité
  (`cloggingFactor(0,5)` ≈ 0,63) et le bac de départ y arrive vers l'échéance du calendrier.
  `isSpongeClogged` est vrai au seuil compris ; une valeur non finie n'est jamais rassurante.
- **Relevé de l'eau** : `WaterSample.spongeDirt`, présent seulement si l'éponge porte le champ
  (bac neuf ou rincé : absent), borné dans [0, 1]. L'alerte, le calendrier et la séance le lisent ;
  aucune nouvelle entrée de l'hôte (le fichier de l'hôte est à son plafond de lignes).
- **Alerte** `sponge` (« Filtre encrassé », attention) : rangée après le distributeur vide et
  avant les nitrates (une cause des composés, comme le distributeur), page « Entretien » du
  wiki, explication « azote ». Hors du journal du bac : l'encrassement monte lentement, le
  rinçage y est déjà noté par le calendrier.
- **Calendrier** : une ligne sous l'échéance du filtre, avec le geste ; le résumé du bouton
  « Entretien » ne change pas (un rappel n'est pas une alerte, `sim/maintenance.ts`).
- **Séance** : l'étape « Le filtre » affiche « Avant » (encrassement actuel) puis, l'eau choisie,
  « Après » (éponge propre dans les deux eaux, `rinseFilterInPlace`). Sa consigne et les deux
  choix de rinçage, jusque-là composés en français par `sim/`, passent par des textes décrits
  (`careText.filter.*`, `careText.rinse.*`) : l'étape est traduite en anglais.
- **Empreintes et captures** : aucun changement de comportement de la simulation ; l'alerte
  n'apparaît dans aucun bac de départ (encrassement nul ou faible au moment des captures).

## Lot 16 : « Le filtre encrassé » dépend du rinçage (#1165, Dev, cycle 444)

Dernier lot de l'épopée v1.52, clôt la suite de #1155 : le scénario porte enfin sur sa cause.

- **Option de départ** `spongeDirt` (`ScenarioStartTank`), encrassement de l'éponge dans
  [0, 1], vérifiée par `validateScenario` avec les autres bornes du bac de départ (« encrassement
  de l'éponge dans [0, 1] attendu »). Absente ou nulle : le champ n'est pas posé, éponge propre
  comme dans tout bac par défaut ; les autres scénarios et les empreintes ne changent pas.
- **Condition** `sponge-dirt-at-most` (`dirt` dans [0, 1[ : à 1, elle serait toujours vraie),
  lue sur `ScenarioFacts.spongeDirt` (`spongeDirt(water)`), rangée parmi les conditions sur
  l'eau. Fiche de l'enseignant : « Éponge du filtre encrassée : au plus 10 % ». La courbe du
  bilan ne la suit pas (pas une mesure de l'eau) : elle reste celle de l'ammoniaque.
- **Scénario** : éponge encrassée à 0,9 au départ (`DIRTY_FILTER_START_SPONGE`, au-dessus de
  l'alerte « Filtre encrassé », filtre à `cloggingFactor(0,9)` ≈ 0,33 de son efficacité). La
  consigne « Rincer l'éponge » passe de `maintenance-done` (filtre) à `sponge-dirt-at-most` 0,1
  (`DIRTY_FILTER_CLEAN_SPONGE`) : « Fait » au calendrier sans rincer ne la valide plus ; un
  rinçage au robinet la valide, mais le filtre affaibli fait redescendre l'ammoniaque plus
  lentement (inchangé).
- **Temps imparti** : la durée de la séance (20 min) à la vitesse ×4 des consignes, soit quatre
  jours de jeu. Testé à gros pas : avec rinçage dans l'eau du bac, toutes les consignes sont
  faites avant ; sans rinçage, aucune au-delà du test de l'eau, et même hors de l'ordre des
  consignes les nitrites restent à plus de trois fois leur seuil (l'ammoniaque, elle, finit par
  descendre lentement : le plancher du filtre bouché garde un quart de son efficacité).
- **Textes** : la mention « le jeu ne simule pas une éponge bouchée » disparaît (FR et EN) ; le
  test de l'eau cite l'encrassement de départ, le rinçage et l'ammoniaque disent l'effet du
  geste, but et conclusion parlent de l'éponge bouchée. L'alerte `sponge` apparaît au départ du
  scénario (capture `scenario-filtre-encrasse-three-quarter` modifiée, voulu).
- **Format** : sauvegarde des scénarios réussis inchangée (clé `aqfish.scenarios-reussis.v1`,
  identifiant `filtre-encrasse`).

## Lot 17 : « Un coup de pouce aux bactéries » (#1172, Dev, cycle 445)

Premier scénario de l'épopée v1.52 à faire manipuler l'amorce bactérienne (#529), le geste que le
grand public rencontre en magasin au lancement d'un bac neuf.

- **Données à part** : `sim/classroom-scenario-starter.ts` (`BACTERIA_STARTER_SCENARIO`), repris
  en dernier dans `CLASSROOM_SCENARIOS` ; `sim/classroom-scenarios.ts` approche de la limite de
  600 lignes. De même, les fonctions de bornes de `validateScenario` passent dans
  `sim/scenario-bounds.ts` (déplacement sans changement de comportement) pour garder
  `sim/classroom-scenario.ts` sous sa limite.
- **Condition** `filter-maturity-at-least` (`maturity` dans ]0, 1[ : à 0 toujours vraie, à 1 il
  faudrait un filtre entièrement mûr, des semaines de jeu), lue sur `ScenarioFacts.filterMaturity`
  = `filterMaturityPercent / 100` : la consigne se coche quand le pourcentage affiché atteint le
  seuil (filtre à 0,2999 : 29 %). Rangée parmi les conditions sur l'eau. La courbe du bilan la
  rattache à l'ammoniaque, que le filtre élimine. Fiche de l'enseignant : « Bactéries du filtre :
  au moins 30 % ».
- **Condition** `bacteria-starter-active` : réserve d'amorce présente dans l'eau
  (`WaterState.bacteriaStarter`), donc vraie seulement après le geste ; le temps ne la valide
  jamais. Fausse sur tout bac de départ (aucun n'est amorcé). Une fois cochée, elle le reste
  (consignes dans l'ordre), même quand la réserve est consommée ou diluée par un changement d'eau.
- **Scénario** : bac tropical neuf (`newFilter: true`, filtre à 5 %), six néons ; consignes
  « Tester l'eau », « Verser l'amorce » (Réglages, Soins et produits : « Bactéries »), « Nourrir »,
  « Suivre les bactéries du filtre » jusqu'à 30 % (`STARTER_TARGET_MATURITY`). Le bac de départ
  accepte la dose (filtre pas mûr, aucune réserve).
- **Temps imparti** : la durée de la séance (20 min) à la vitesse ×4 des consignes, soit quatre
  jours de jeu. Testé à gros pas : amorce versée au départ ou à la fin du premier jour, toutes les
  consignes sont faites avant ; sans amorce, la maturité reste vers 8 % et, le dernier jour, le pic
  d'ammoniaque après le repas dépasse le seuil d'observation `STARTER_AMMONIA_OBSERVATION`
  (0,2 mg/L, approximation de jeu) ; avec l'amorce, il reste en dessous (0,17 à 0,19 mg/L). Sur
  toute la séance, les pics des deux premiers jours sont voisins (l'amorce n'agit que peu à peu) :
  le seuil porte donc sur le dernier jour.
- **Textes** : FR et EN au catalogue, valeurs tirées des constantes (`NEW_TANK_FILTER`,
  `FILTER_MATURATION_DAYS`, `STARTER_DAYS`, `STARTER_POINTS_PER_DAY`). La consigne « Nourrir »
  précise que le jeu ne fait pas dépendre la croissance des bactéries de l'ammoniaque ; la
  conclusion reprend la réserve de `docs/SOINS.md` § 1.1 (efficacité non vérifiée de façon
  indépendante).
- **Empreintes** : celles des environnements ne changent pas (aucun changement de la
  simulation) ; `non-regression.spec.ts` ajoute celles du bac de départ du scénario, amorce
  versée, nourri (`SCENARIO_EXPECTED`).

## Lot 18 : « Partir en vacances » (#1176, Dev, cycle 448)

Premier scénario de l'épopée v1.53 « Classe : vacances et arrivants » : le distributeur
automatique (#583, ADR 0136), le geste de tout propriétaire qui part quelques jours.

- **Données à part** : `sim/classroom-scenario-vacation.ts` (`VACATION_SCENARIO`), repris en
  dernier dans `CLASSROOM_SCENARIOS`, comme le lot 17.
- **Condition** `feeder-installed-and-filled` : distributeur posé, réserve non vide
  (`ScenarioFacts.feederFilled`, lu sur `World.feeder`). Vraie seulement après le geste : une
  semaine sans distributeur la laisse fausse (testé). Un distributeur vidé la rend fausse, le
  remplissage la rend vraie ; une fois cochée, elle le reste (consignes dans l'ordre).
- **Condition** `days-elapsed-at-least` (`days` entier dans [1, `MAX_SCENARIO_DAYS`] = 30) :
  temps simulé depuis le début du scénario, en jours de la durée **par défaut**
  (`DEFAULT_DAY_LENGTH_SECONDS`). Les conditions ne voient pas l'horloge réglée par le joueur :
  avec une journée plus longue, la consigne se coche avant la fin de la septième journée affichée
  (limite connue, comme la durée du bilan, `scenarioReport.gameHours`).
- **Scénario** : bac tropical mûr, huit néons et quatre guppys ; consignes « Changer l'eau avant
  de partir », « Poser le distributeur » (calendrier d'entretien, posé plein, une ration par jour
  à 9 h), « Partir une semaine » (sept jours de jeu sans nourrir à la main), « Tester l'eau au
  retour ». Le réglage de la ration passe par le texte de la consigne : la pose propose déjà une
  ration par jour, et la validation des scénarios demande quatre à six consignes.
- **Temps imparti** : 40 minutes, soit huit jours de jeu à la vitesse ×4. Testé à gros pas
  (rations dues de `rationsDue` sur l'horloge par défaut, chacune mangée d'un coup par
  `feedAnimalsInPlace`, approximation du clic) : avec le distributeur, la faim moyenne du
  dernier jour culmine vers 0,64, l'ammoniaque reste sous 1 mg/L (seuil « à surveiller ») et
  sept rations sur quatorze sont parties ; sans distributeur, la faim moyenne atteint 1. Seuil
  d'observation `VACATION_HUNGER_OBSERVATION` = 0,8 (approximation de jeu).
- **Courbe du bilan** : l'ammoniaque, que les rations du distributeur font monter
  (`scenarioCurveSeries`).
- **Textes** : FR et EN au catalogue, valeurs tirées des constantes (`FEEDER_CAPACITY`,
  `VACATION_FEEDER_HOUR`, `VACATION_DAYS`, `VACATION_HUNGER_PERCENT`, seuil de la jauge
  d'ammoniaque). Sources : Aquarium Co-Op et Petco sur le jeûne et la surnutrition (ADR 0203).
- **Empreintes** : celles des environnements ne changent pas ; `non-regression.spec.ts` ajoute
  celles du bac de départ du scénario, distributeur posé à 13 h et 17 h (deux rations dans la
  fenêtre relevée), sans nourrissage à la main (`SCENARIO_EXPECTED`).

## Lot 19 : « Un nouvel arrivant » (#1177, Dev, cycle 449)

Deuxième scénario de l'épopée v1.53 : la quarantaine (#547, ADR 0127), conseil n° 1 donné à qui
achète un poisson.

- **Données à part** : `sim/classroom-scenario-newcomer.ts` (`NEWCOMER_SCENARIO`), repris en
  dernier dans `CLASSROOM_SCENARIOS`.
- **Deux bacs** : le scénario part d'un seul bac (l'import remplace la pièce) ; l'élève pose le
  bac de quarantaine lui-même (« Isoler en quarantaine », proposé dès qu'un animal du bac affiché
  est malade, incubation comprise). Les conditions lisent la quarantaine à part du bac affiché :
  `scenarioFacts(world, quarantine)` reçoit les faits tirés de la vue de la liste des bacs
  (`quarantineFacts(quarantineView)`, espèces présentes et cure en cours) ; la session les lit sur
  l'hôte (`ScenarioHost.quarantine`, facultatif : sans lui, aucune quarantaine). Le lien
  `?scenario=` n'a donc rien à changer.
- **Conditions** `animal-in-quarantine` (`species`, espèce du catalogue) et
  `quarantine-treatment-active` : vraies seulement après le geste (testé avec et sans). Un soin du
  bac affiché ne valide pas la seconde. Elles rejoignent, avec les conditions de traitement,
  d'amorce et de distributeur, `sim/scenario-care-conditions.ts` : `sim/classroom-scenario.ts`
  atteignait la limite de taille et de complexité.
- **Scénario** : bac tropical mûr, un guppy porteur sans signe (premier poisson du bac, seul de
  son espèce : l'épuisette le trouve) et huit néons. Consignes « Isoler le nouvel arrivant »,
  « Le soigner à part » (médicament dans la quarantaine), « Le garder en observation » (sept jours
  de jeu depuis le début : cinq jours de cure au-dessus de 24 °C, puis deux), « Vérifier le bac
  principal, puis ramener le guppy » (malades du bac principal au plus 0). Le retour lui-même
  n'est pas une condition : « animal hors de quarantaine » serait vraie au départ, ce que la
  validation refuse ; la consigne et la conclusion le demandent, avec le rappel d'acclimatation
  (`QUARANTINE_ACCLIMATION_REMINDER`).
- **Temps imparti** : 45 minutes, neuf jours de jeu à la vitesse ×4, niveau intermédiaire.
  Testé à gros pas, les deux bacs avancés chacun de son côté (mondes indépendants, ADR 0061) :
  sans quarantaine, les néons sont atteints avant la fin de la séance ; isolé à la première minute
  et soigné tous les deux jours, aucun néon n'est atteint, le guppy guérit, toutes les consignes
  sont faites. L'isolement doit venir avant les premiers points (cinq minutes de jeu, un peu
  plus d'une minute réelle à ×4) : la contagion ne part que d'un poisson aux points visibles.
- **Courbe du bilan** : les nitrates du bac principal (aucune consigne ne porte sur l'eau).
- **Empreintes** : celles des environnements ne changent pas ; `non-regression.spec.ts` ajoute
  celles du bac de départ du scénario, nourri (incubation du guppy jusqu'à ses premiers signes).

## Lot 20 : « Trop à manger » (#1178, Dev, cycle 450)

Troisième scénario de l'épopée v1.53 : la suralimentation, première erreur du débutant
(`docs/ECOSYSTEME.md`, nourriture non mangée).

- **Données à part** : `sim/classroom-scenario-overfeeding.ts` (`OVERFEEDING_SCENARIO`), repris
  en dernier dans `CLASSROOM_SCENARIOS`.
- **Bac de départ** : tropical mûr, huit néons et quatre guppys, ammoniaque à 1,5 mg/L (au-dessus
  du seuil « à surveiller » de la jauge) et `leftoverFood` granulés posés au sol
  (`sim/scenario-leftovers.ts` : dépôts du nourrissage sur deux rangées, granulés juste posés,
  donc pourris après la durée de leur type). Champ borné à [0, `MAX_FOOD`] par `invalidStart`,
  déplacé dans `sim/scenario-start-check.ts` : `sim/classroom-scenario.ts` atteignait la limite
  de taille.
- **Condition** `leftover-food-at-most` (`count`, entier dans [0, `MAX_FOOD`[) : granulés encore
  dans le bac (`World.food`, flottants compris), lus par `scenarioFacts` (`leftoverFood`). Le
  siphon ou les poissons la rendent vraie ; laissés au fond, les restes finissent aussi par
  disparaître en pourrissant, en chargeant l'eau : c'est pourquoi la consigne vient après la
  ration, pour constater qu'une petite ration est mangée en entier. Testée avec et sans geste.
- **Consignes** : « Siphonner » (`maintenance-done` sur `siphon`, notée en terminant l'étape du
  siphon de la séance d'entretien), « Réduire la ration » (`fed`, un clic), « Vérifier qu'il ne
  reste rien » (`leftover-food-at-most` 0), « Regarder l'ammoniaque retomber » (au plus
  0,3 mg/L, seuil d'observation, approximation de jeu).
- **Temps imparti** : 20 minutes, quatre jours de jeu à ×4, niveau découverte. Testé à gros pas :
  avec une ration trop grosse (`OVERFED_DROPS`, douze clics par jour, le reste pourrit) et les
  restes laissés au fond, l'ammoniaque ne passe jamais sous le seuil ; restes siphonnés et ration
  mangée en entier, elle y passe avant la fin du deuxième jour et toutes les consignes sont
  faites.
- **Limite** : la simulation ne garde pas de restes durables (pas de « mulm » au sol) ; le siphon
  n'aspire que des granulés de moins d'une minute de jeu. La consigne « Siphonner » est donc un
  geste d'entretien, pas une course contre la pourriture.
- **Courbe du bilan** : l'ammoniaque (la condition sur les restes y est rattachée).
- **Empreintes** : celles des environnements ne changent pas ; `non-regression.spec.ts` ajoute
  celles du bac de départ du scénario, nourri (pourriture des restes de départ, baisse de
  l'ammoniaque).

## Lot 21 : « Une roche qui change l'eau » (#1190, Dev, cycle 455)

Premier scénario de l'épopée v1.54 « Classe : roche, saison et courant » : la roche calcaire
(#733, ADR 0181, `docs/ECOSYSTEME.md` § 2) relève la dureté et le pH.

- **Données à part** : `sim/classroom-scenario-rock.ts` (`ROCK_SCENARIO`), repris en dernier dans
  `CLASSROOM_SCENARIOS`.
- **Condition** `kh-at-least` (`kh`, réel dans ]`MIN_HARDNESS`, `MAX_HARDNESS`], `aboveOutOf` de
  `sim/scenario-bounds.ts`) : dureté carbonatée lue par `scenarioFacts` (`kh`, via
  `waterHardness` : écrite dans l'eau, sinon celle du robinet de l'environnement ; un champ
  corrompu redevient celle du robinet). Condition sur l'eau (`WaterCondition`) ; la courbe du
  bilan la rattache au pH, que la roche relève au même rythme (le KH n'a pas de courbe).
- **Bac de départ** : tropical, sans poissons (on choisit le décor avant de les installer),
  filtre **mûr** : la vitesse de dissolution suit `WaterState.filter` (`limestoneRate`), qu'un
  filtre neuf réduit au quart. Les quatre rochers du décor par défaut sont inertes : ils servent
  de témoin.
- **Consignes** : « Mesurer l'eau de départ » (`maintenance-done` sur `waterTest`, après les kits
  pH et dureté de la pharmacie), « Regarder les rochers du décor » (`days-elapsed-at-least` 1 :
  rien ne bouge), « Poser une roche calcaire » (`kh-at-least` 6,5, un demi-degré : le kit de
  dureté, en gouttes entières, en compte une de plus), « Voir le pH monter » (`ph-at-least` 7,2,
  un palier de la carte du kit pH).
- **Seuils** : la roche relève le KH vers 10 et le pH vers 7,8 avec la même constante de temps ;
  le pH 7,2 (quart du chemin) vient donc toujours après le KH 6,5 (huitième du sien), jamais en
  même temps. Un seuil de KH à 7 aurait coché les deux consignes au même relevé.
- **Temps imparti** : 40 minutes, huit jours de jeu à ×4, niveau intermédiaire. Testé à gros pas :
  roche agrandie trois fois (échelle 1,75), KH en moins de trois jours de jeu et pH en moins de
  six après la pose ; à la taille de pose, KH encore sous le seuil après une semaine ; sans roche
  calcaire, ni l'un ni l'autre en trente jours. La consigne dit d'agrandir « tant que la place le
  permet » : dans le décor de départ, l'échelle maximale n'est atteinte qu'à quelques places
  (chevauchement refusé, `isDecorPoseAllowed`).
- **Empreintes** : celles des environnements ne changent pas ; `non-regression.spec.ts` ajoute
  celles du bac de départ avec la roche calcaire agrandie trois fois (dissolution du calcaire).

## Lot 22 : « L'hiver au bassin » (#1191, Dev, cycle 456)

Deuxième scénario de l'épopée v1.54 : le bassin à koïs suit les saisons (#858, ADR 0186) ; sous
`COLD_ACTIVE_TEMPERATURE` (10 °C), les koïs ralentissent, se tiennent au fond et mangent moins.

- **Données à part** : `sim/classroom-scenario-winter.ts` (`WINTER_SCENARIO`), repris en dernier
  dans `CLASSROOM_SCENARIOS`.
- **Jour de départ** (`ScenarioStartTank.dayOfYear`, entier dans [0, 364], au bassin seulement,
  `invalidStartDay`) : `sim/scenario-start-season.ts` pose `tick` et `time` du bac de départ au
  temps où le calendrier du bassin (`dayOfYear`, depuis `START_DAY_OF_YEAR`) tombe sur ce jour,
  puis l'air et l'eau de ce jour, **avant** de peupler le bac (les koïs gardent leur âge
  habituel). Format de sauvegarde inchangé : `tick` est déjà enregistré, un bac exporté puis
  réimporté garde sa saison. `World.seasonStartDay` (paramètre de capture `saison=`) n'est pas
  utilisé : il n'est jamais enregistré, l'import perdrait la saison. Conséquence visible :
  l'horloge du tableau de bord compte les jours depuis le 19 mai.
- **Condition** `ration-at-most` (`pellets`, entier dans [1, `MAX_FOOD`]) : des granulés donnés
  depuis le début du scénario, au plus `pellets` par jour de jeu entamé, en moyenne
  (`rationMet`, condition de soin, qui reçoit désormais l'avancement). Lue sur le compteur de
  granulés (`World.nextFoodId`) et le temps : aucun état nouveau. Moyenne depuis le début plutôt
  que ration du jour : l'instantané ne garde pas l'heure des repas. La courbe du bilan la
  rattache à l'ammoniaque.
- **Bac de départ** : bassin, trois koïs (l'effectif par défaut), filtre mûr, 27 novembre (jour
  330, air vers 8,5 °C et en baisse), eau à 11 °C (fin d'un redoux, approximation de jeu) : à
  moins de 3 °C de l'air, la jauge reste « bonne » ; à 12 °C, l'alerte « Eau trop chaude »
  s'affichait au départ.
- **Consignes** : « Mesurer l'eau » (`maintenance-done` sur `waterTest`), « Voir l'eau se
  refroidir » (`temperature-at-most` 10), « Réduire la ration » (`ration-at-most` 5, un clic par
  jour), « Passer les premiers froids » (`days-elapsed-at-least` 4).
- **« Poissons en bonne santé à la fin »** : pas de condition, car `validateScenario` refuse une
  condition déjà vraie sur le bac de départ (les koïs y sont en bonne santé). Le test à gros pas
  le vérifie : santé d'au moins `SICK_HEALTH` pour les trois koïs à la fin.
- **Temps imparti** : 25 minutes, cinq jours de jeu à ×4, niveau intermédiaire. Testé à gros pas :
  eau sous 10 °C en moins d'un demi-jour ; un clic par jour, ammoniaque au plus vers 0,25 mg/L,
  sous « à surveiller », toutes les consignes cochées ; la poignée de l'été (12 clics par jour)
  la fait monter au moins deux fois plus haut (vers 0,75 mg/L), sans dépasser « à surveiller »
  dans les 834 L du bassin, et la consigne de ration ne se coche jamais.
- **Empreintes** : celles des environnements ne changent pas ; `non-regression.spec.ts` ajoute
  celles du bac de départ, nourri, aux instants comptés depuis son départ (`runFromStart`).

## Lot 23 : « Le courant de la rivière » (#1192, Dev, cycle 457)

Troisième scénario de l'épopée v1.54 : le courant du bac (#460, ADR 0108) et les poissons de
rivière.

- **Données à part** : `sim/classroom-scenario-current.ts` (`CURRENT_SCENARIO`), repris en
  dernier dans `CLASSROOM_SCENARIOS`.
- **Condition** `current-at-least` (`level`, `doux` ou `fort`) : force du courant réglée du bac,
  lue par `scenarioFacts` (`current`, via `worldCurrentLevel`), comparée dans l'ordre de
  `CURRENT_LEVELS` (`currentAtLeast`). Condition de geste, dans
  `sim/scenario-care-conditions.ts` : seul le bouton « Courant » la rend vraie, jamais le temps.
  `coupe` est refusé par `validateScenario` (la condition serait toujours vraie), comme une force
  inconnue. Pas de courbe propre : le bilan trace les nitrates.
- **Bac de départ** : tropical, filtre mûr, six danios et un ancistrus (espèces de
  `RIVER_SPECIES`), courant coupé comme dans tout bac par défaut (`World.current` absent) : les
  deux consignes de courant sont fausses au départ.
- **Consignes** : « Regarder l'eau calme » (`maintenance-done` sur `waterTest`), « Mettre le
  courant » (`current-at-least` doux), « Voir les poissons face au courant » (`current-at-least`
  fort), « Nourrir dans le courant » (`fed`).
- **Ce que l'on voit** : la simulation tourne le poisson de rivière vers l'amont
  (`RHEOTAXIS_TURN`) mais sa nage (errance, banc, parois) l'emporte sur ce virage : le cap moyen
  des danios ne change guère. Ce qui se voit est le banc qui remonte et se masse côté amont
  (abscisse moyenne plus basse d'au moins 0,1 m au courant fort, testé). Les consignes disent
  donc « remonter vers l'amont et s'y tenir », pas « se tourner tête vers l'amont ».
- **`fed` en dernier** : un repas donné avant d'atteindre la consigne la coche dès qu'on y
  arrive (la condition compte les granulés depuis le début du scénario).
- **Temps imparti** : 20 minutes, niveau découverte : aucune attente de plusieurs jours.
- **Empreintes** : celles des environnements ne changent pas ; `non-regression.spec.ts` ajoute
  celles du bac de départ au courant fort, nourri (remontée des poissons, dérive des granulés).
- **Taille** : `sim/classroom-scenario.ts` dépassait la limite de 600 lignes avec la condition ;
  les comptes de l'instantané passent dans `sim/scenario-fact-counts.ts`, sans changement de
  comportement.

## Lot 24 : importer un scénario depuis un fichier JSON (#1194, Dev, cycle 458)

Un scénario étant une donnée validée et non un script, un enseignant peut fournir le sien.

- **Analyse pure** : `sim/scenario-import.ts`, `parseScenario(text)`. Ordre : taille
  (`MAX_SCENARIO_FILE_CHARS`, 64 000 caractères), JSON, forme exacte (`ClassroomScenario`, bac de
  départ, consignes, conditions), espèces de la population vivant dans l'environnement, puis
  `validateScenario` (bornes, conditions atteignables et fausses au départ). Premier refus
  rendu, avec un code (`ScenarioImportCode`), le chemin du champ (`steps[2].condition.kind`) et un
  détail en français. Ne lève jamais.
- **Forme exacte, vérifiée à la compilation** : les tables de règles (`SCENARIO_FIELDS`,
  `START_FIELDS`, `STEP_FIELDS`, `CONDITION_FIELDS`) sont typées sur les clés des types du
  modèle : un champ ou un genre de condition ajouté au modèle sans règle d'import ne compile
  pas. Tout champ absent des tables est refusé (`unknown-field`, `__proto__` compris).
- **Bornes propres à l'import** : textes non vides et bornés (`MAX_TEXT_LENGTHS`), identifiants
  en minuscules, chiffres et tirets, au plus `MAX_IMPORTED_STEPS` (12) consignes. Les scénarios
  proposés y tiennent (test d'aller-retour sur chacun).
- **Textes non fiables** : gardés tels quels, jamais décodés ; le panneau et le bilan les
  insèrent par interpolation Angular (`scenarioDisplayTexts`), donc en texte. Un scénario
  proposé garde ses textes du catalogue (`SCENARIO_KEYS`), traduits ; un scénario importé
  affiche les siens, dans la langue du fichier.
- **Rien n'est enregistré** : `ClassroomScenarioSession.launchImported` suit le même chemin que
  `launch` (sauvegarde automatique coupée avant d'installer le bac de départ). Le scénario n'est
  gardé nulle part et sa réussite n'est pas notée (`ScenarioCompletions`) : son identifiant,
  choisi par le fichier, pourrait être celui d'un scénario proposé. Il n'entre pas dans la liste
  du guide, ni dans la fiche de l'enseignant.
- **Interface** : « Importer un scénario (fichier JSON) » sous la liste des scénarios du guide
  (`ui/classroom-scenario/scenario-import.ts`) ; fichier de plus de 4 × 64 000 octets refusé sans
  être lu. Le champ de fichier caché est exclu du piège du focus du guide.
- **Hors périmètre** : éditeur de scénario, bouton d'export dans l'interface, partage en ligne.

## Lot 25 : ration contrôlée jusqu'au bout, textes du courant (#1200, #1202, Dev, cycle 460)

Dette relevée aux revues des lots 22 et 23 ; format de sauvegarde inchangé.

- **Condition** `ration-kept-days` (`pellets`, entier dans [1, `MAX_FOOD`] ; `days`, entier dans
  [1, `MAX_SCENARIO_DAYS`]) : au moins `days` jours de jeu écoulés depuis le début du scénario
  **et** ration moyenne tenue (`rationMet`). Condition de soin (`rationKeptMet`), courbe de
  l'ammoniaque. Raison : les consignes sont séquentielles, `ration-at-most` cochée n'était plus
  vérifiée ; trop nourrir pendant « Passer les premiers froids » ne se voyait que sur la courbe.
  « L'hiver au bassin » remplace `days-elapsed-at-least` 4 par `ration-kept-days` (5, 4) : après
  un excès, la dernière consigne attend que la moyenne repasse sous la ration (testé : 13 clics
  retiennent la consigne jusqu'à 12 jours de jeu écoulés).
- **Pourquoi un genre et non une condition composée** : une composition (« toutes vraies »)
  ouvrirait l'import à des arbres de conditions à borner et à valider ; un genre de plus suit le
  modèle existant (règle d'import, texte de la fiche, borne). Aucun état nouveau : le compteur de
  granulés et le temps suffisent, l'avancement enregistré (`ScenarioProgress`) ne change pas ;
  une séance déjà à la dernière consigne est désormais jugée sur la ration aussi.
- **`MAX_SCENARIO_DAYS`** passe dans `sim/scenario-bounds.ts` : les conditions de soin la lisent
  sans cycle d'import avec `sim/classroom-scenario.ts`.
- **Textes du courant (#1202)** : le but, le titre de la consigne « Voir le banc remonter le
  courant » et la conclusion disent ce qui se voit (le banc remonte et se tient côté amont), plus
  « se tourne vers l'amont » ni « nage face au courant ». La consigne du repas précise « le courant
  réglé à fort » et qu'un repas donné plus tôt la coche déjà (plutôt qu'une condition « nourri
  après le réglage », qui demanderait un état de plus). Testé sur les catalogues français et
  anglais. `RHEOTAXIS_TURN` inchangé.
- **Empreintes** : inchangées (aucun comportement simulé ne change).

## Lot 26 : aperçu d'un scénario avant lancement (#1213, Dev, cycle 463)

- **Aperçu lu dans les données** : `scenarioPreview` (`sim/scenario-preview.ts`, pur) résume le
  bac de départ (milieu, animaux, jour de l'année s'il est fixé et sa saison), le nombre de
  consignes, le niveau et la durée. Les animaux sont ceux que `applySpeciesCountsInPlace`
  réglera (effectif arrondi, espèce inconnue ou effectif nul écartés, une espèce donnée deux fois
  garde son dernier effectif) ; aucun monde n'est construit, l'aperçu reste bon marché pour toute
  la liste.
- **Même calcul pour un scénario importé** : un scénario proposé exporté puis réimporté a le même
  aperçu (testé pour chaque scénario, en français et en anglais). Milieu et espèces sont validés à
  l'import ; le seul texte du fichier repris est le titre, dans le nom de la liste
  (`aria-label`), par liaison d'attribut, donc en texte.
- **Affichage** : `ScenarioPreview` (`ui/classroom-scenario/scenario-preview.ts`), une liste de
  définitions sous les boutons de chaque scénario du guide. Le niveau et la durée restent sur la
  ligne `guide.scenarioMeta` juste au-dessus, pour ne pas les écrire deux fois. Le jour de départ
  s'écrit en date (« le 27 novembre (automne) ») par `Intl.DateTimeFormat` sur une année non
  bissextile, comme le calendrier du bassin. Le lancement reste au bouton du scénario ; rien n'est
  ajouté à `aquarium-host.ts`.
- **Empreintes** : inchangées.

## Lot 27 : « Les œufs du triton » (#1210, Dev, cycle 464)

- **Scénario** `oeufs-triton` (`sim/classroom-scenario-newt-eggs.ts`, découverte, 20 minutes) :
  paludarium par défaut (filtre mûr, eau à 20 °C, plantes côté eau), un couple de tritons.
  Consignes : « Mesurer l'eau » (`maintenance-done` waterTest), « Nourrir le couple » (`fed`),
  « Trouver un œuf dans une feuille » (`eggs-at-least` 1), « Voir l'œuf éclore »
  (`days-elapsed-at-least` 1). Courbe de la température : la ponte n'a lieu que dans
  `NEWT_SPAWN_TEMPERATURE` (15 à 23 °C).
- **Condition** `eggs-at-least` (`count`, entier dans [1, `MAX_EGGS`]) : œufs présents dans le
  bac, toutes espèces (`ScenarioFacts.eggs`, `World.eggs`). Vraie seulement après une ponte.
  Connue de l'import JSON (`count` nombre), du texte de la fiche et du bilan.
- **Le geste est le repas, pas les plantes** : le décor du paludarium n'est pas éditable
  (`EDITABLE_ENVIRONMENTS`), ses plantes sont là au départ. La ponte demande deux adultes en
  forme, donc nourris (faim sous `FED_HUNGER`) à la fin d'une période de ponte. Le triton nage
  lentement et passe du temps sur la berge : le bouton « Nourrir » (centre du bac) ne nourrit pas
  le couple ; la consigne demande un clic sur l'eau près de chaque triton. Mesuré au pas fin : un
  repas par triton à 300 s donne le premier œuf à 600 s ; sans repas, aucun œuf de la séance.
- **Pourquoi « jours écoulés » pour l'éclosion** : l'œuf du triton éclôt sans larve simulée
  (`hatchesToFry` faux) et aucun compteur d'éclosions n'existe dans `World` ; une condition
  « œuf éclos » demanderait un état de plus (sauvegarde, empreintes). La dernière consigne laisse
  le temps de voir l'œuf disparaître (`EGG_HATCH_TIME`, 3 minutes simulées), et n'est atteinte
  qu'après l'œuf (consignes séquentielles).
- **Empreintes** : inchangées (aucun comportement simulé ne change, la condition ne fait que lire
  `World.eggs`).

## Lot 28 : « La canicule au bassin » (#1211, Dev, cycle 465)

- **Scénario** `canicule-bassin` (`sim/classroom-scenario-heatwave.ts`, intermédiaire,
  20 minutes) : pendant estival de « L'hiver au bassin ». Bassin à koïs le 25 juillet
  (`WARMEST_DAY_OF_YEAR`, air à `MAX_POND_TEMPERATURE`, 24 °C), filtre mûr, trois koïs, eau à
  28 °C. Consignes : « Mesurer l'eau » (`maintenance-done` waterTest), « Réduire la ration »
  (`ration-at-most` un clic par jour), « Voir l'eau redescendre » (`temperature-at-most` 25 °C,
  haut de la plage préférée des koïs), « Passer la fin de la canicule » (`ration-kept-days`,
  trois jours). Aucune condition nouvelle.
- **Canicule résumée dans l'eau de départ** : la courbe annuelle du bassin plafonne à 24 °C ; une
  canicule plus chaude n'existe pas dans le modèle. L'eau part 4 °C au-dessus de l'air (jauge
  « à surveiller », alerte « Eau trop chaude », écart sous le seuil « mauvaise » de 6 °C) et
  rejoint l'air en moins d'un jour de jeu (mesuré : sous 25 °C vers 835 s).
- **Limites du modèle écrites dans les textes** : ni oxygène dissous, ni ombre, ni aération, et
  la chaleur n'abîme pas la santé des koïs dans le jeu. Le geste est donc la ration : avec un clic
  par jour, l'ammoniaque plafonne vers 0,23 mg/L ; avec une poignée (`OVERFED_DROPS` clics), vers
  0,71 mg/L, et la ration ne se coche jamais (testé à gros pas, déterministe). Le texte de fin
  renvoie l'ombre et l'aération au vrai bassin.
- **Courbe de l'ammoniaque** (`scenarioCurveSeries`) : la première consigne mesurée est la ration.
- **Empreintes** : inchangées (aucun comportement simulé ne change).

## Lot 29 : bilan imprimable de la classe (#1212, Dev, cycle 466)

- **Vue d'ensemble** : « Bilan de la classe », sous l'avancement du parcours dans le guide du
  débutant, ouvre par-dessus le guide une feuille imprimable (`ClassSummarySheet`, même feuille
  et même règle d'impression que la fiche de l'enseignant, `data-scenario-report`) : tous les
  scénarios proposés dans l'ordre du parcours, statut (non commencé, en cours, terminé), date de
  fin et indices utilisés.
- **Fonction pure** `classSummary` (`ui/classroom-scenario/class-summary.ts`) : réussites notées
  et scénario proposé en cours en entrée, une ligne par scénario en sortie, dans l'ordre donné ;
  identifiants inconnus ignorés. « Terminé » l'emporte sur « en cours » (scénario rejoué).
  Un scénario importé d'un fichier n'y paraît jamais.
- **Détails des réussites** : la liste de #1135 ne garde que des identifiants. Date et indices
  vont sous une clé à part, `aqfish.scenarios-details.v1` (`{ id: { date, hints } }`), pour ne
  pas changer le format de `aqfish.scenarios-reussis.v1` ; réussite notée avant #1212 : « non
  noté ». Une nouvelle réussite du même scénario remplace ses détails ; « Effacer ma
  progression » efface les deux clés. Rien dans la sauvegarde du bac.
- **Date de fin** : date du calendrier de l'appareil au moment de la réussite (`AAAA-MM-JJ`
  local), la seule qui ait un sens pour l'enseignant ; le temps de jeu, propre au bac de départ de
  chaque scénario, n'en a pas d'un scénario à l'autre. Horloge injectable
  (`SCENARIO_COMPLETIONS_CLOCK`) pour les tests.
- **Indices utilisés** : une consigne compte si son indice était affiché (demandé ou venu de
  lui-même, #1180) quand elle a été cochée ; plusieurs consignes cochées d'un même relevé
  comptent pour une. Pour le scénario en cours, l'indice affiché maintenant compte aussi.
- **Empreintes** : inchangées (rien dans `sim/`).

## Lot 30 : éclosion réelle de l'œuf du triton, aperçu sans `imported` (#1220, #1218, Dev, cycle 467)

- **Condition** `egg-hatched` (sans paramètre) : un œuf vu depuis le début du scénario a disparu
  du bac. Remplace `days-elapsed-at-least` 1 sur « Voir l'œuf éclore » : mesuré depuis le début
  du scénario, ce délai cochait la consigne dès l'œuf trouvé si la ponte venait après le premier
  jour de jeu (repas tardif). Testé au pas fin : premier repas au deuxième jour, la consigne se
  coche au relevé où l'œuf a disparu, pas avant.
- **Mémoire dans l'avancement, pas dans `World`** : `ScenarioProgress.eggsSeen` (absent : aucun
  œuf vu), posé par `advanceScenario` au premier relevé qui compte un œuf. Un compteur
  d'éclosions dans `World` aurait touché la sauvegarde du bac et les empreintes ; l'avancement
  d'un scénario n'est pas sauvegardé. Un bac revenu en arrière repart de zéro, souvenir compris.
  « Œufs au plus 0 » ne convenait pas : vraie sur le bac de départ, refusée par
  `validateScenario` (`already-met`).
- **Limite** : un œuf mangé compte comme éclos (approximation de jeu). L'œuf du triton, caché dans
  une feuille, n'est jamais mangé.
- **Format** : `egg-hatched` connu de l'import JSON (aucun champ), du texte de la fiche (« Œuf
  éclos : plus aucun œuf dans le bac après la ponte ») et du bilan. Le libellé en dur
  « ${NEWT_EGGS_DAYS}er jour » disparaît avec la constante.
- **#1218** : l'entrée `imported` de `ScenarioPreview` et l'option `imported` de
  `scenarioPreviewText`, sans appelant, sont retirées. Le titre vient du catalogue par
  l'identifiant, à défaut de `scenario.title` en texte. Un scénario importé se lance sans
  aperçu, avec sa note « scénario importé » (`data-scenario-imported`) ; l'affichage des textes
  importés (`scenario-display-texts.ts`) ne change pas.
- **Empreintes** : inchangées (aucun comportement simulé ne change).

## Lot 31 : « La nageoire qui s'effiloche » (#1225, Dev, cycle 469)

Premier scénario de l'épopée v1.56 « Classe : les maladies et leurs erreurs » : traiter la cause,
pas le symptôme.

- **Bac de départ** : tropical au **filtre neuf**, huit néons dont trois aux nageoires
  effilochées, nitrites à 1 mg/L (1,6 fois le seuil « mauvaise » de `FIN_ROT_NITRITE`). Le
  filtre neuf garde les nitrites au-dessus du seuil toute la séance (0,82 mg/L après quatre jours
  de jeu, testé à gros pas) ; un filtre mûr, même à l'éponge encrassée, les faisait passer sous
  le seuil en une heure de jeu et les nageoires guérissaient sans aucun geste (essais écartés).
- **Consignes** : test de l'eau, changement d'eau, nitrites sous 0,5 mg/L (deux changements
  d'eau de 30 % : 1 → 0,7 → 0,49), puis plus aucune nageoire effilochée. Sans changement d'eau,
  la consigne des nitrites ne se coche jamais ; avec un seul, non plus (testé à gros pas).
- **Le mauvais geste** : le « Médicament » est **refusé** (`aucun-malade`) : la pourriture des
  nageoires ne compte pas parmi les malades d'un traitement (`treatWorldInPlace` ne compte que
  points blancs, velours et champignons). Les textes le disent, sans promettre d'effet.
- **Condition** `fin-rot-visible-at-most` (`count`, entier dans [0, `MAX_TOTAL_FISH` − 1] : au
  maximum, toujours vraie) : animaux aux nageoires effilochées (`showsFinRot`), fait
  `ScenarioFacts.finRotVisible`. Rangée avec les conditions de soin
  (`sim/scenario-care-conditions.ts`) : `conditionMet` est à la limite de complexité.
- **Champ de départ** `finRotVisible` : les premiers animaux qui peuvent l'attraper
  (`catchesFinRot`) commencent à `FIN_ROT_VISIBLE_AT` (`sim/scenario-fin-rot.ts`). Sans lui, il
  aurait fallu attendre une apparition tirée au hasard, et la dernière consigne (« au plus 0 »)
  aurait été vraie avant tout malade. Borné dans [0, `MAX_TOTAL_FISH`] comme `ichInfected`
  (`invalidStart`), connu de l'import JSON. Le modèle de la maladie ne change pas.
- **Textes** : catalogue à part (`catalog-scenario-diseases-fr.ts` et `-en.ts`, clés dans
  `scenario-texts-diseases.ts`) : les catalogues de la classe et `scenario-texts.ts` sont à la
  limite de taille. Les scénarios suivants de l'épopée s'y ajoutent.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte
  `nageoires-effilochees` (bac de départ nourri).

## Lot 32 : « Le velours n'est pas des points blancs » (#1226, Dev, cycle 470)

Deuxième scénario de l'épopée v1.56 : ne pas confondre deux maladies qui se ressemblent.

- **Bac de départ** : tropical **mûr**, eau saine (ammoniaque et nitrites sous le seuil « à
  surveiller »), huit néons dont trois au voile doré (`VELVET_VISIBLE_AT`). Aucune autre maladie :
  le voile est le seul signe, et l'eau n'est pas à corriger (à l'inverse du lot 31).
- **Consignes** : test de l'eau, voile parti (`velvet-visible-at-most` 0, après une dose de
  médicament : moins d'une demi-journée de jeu), traitement gardé trois jours de jeu depuis le
  début (`days-elapsed-at-least`), puis la même condition relue : le voile n'est pas revenu.
  Aucun fait ne dit « médicament dans l'eau » ; la consigne du geste se coche donc sur son effet.
  La vérification finale est une vraie relecture : les consignes sont évaluées dans l'ordre, la
  quatrième seulement après la troisième. La règle des 4 à 6 consignes (cycle 448) écarte un
  scénario à trois consignes sans cette vérification.
- **Le mauvais geste** : le sel à 5 g/L (dose qui protège des points blancs) ou la chaleur sont
  acceptés, avec la mise en garde du velours (`VELVET_WRONG_TREATMENT`), mais le voile reste et
  gagne les huit néons ; aucun poisson ne meurt pendant la séance (testé à gros pas), la condition
  « au plus 0 » ne peut donc pas se remplir par des morts.
- **Condition** `velvet-visible-at-most` (`count`, entier dans [0, `MAX_TOTAL_FISH` − 1]) :
  animaux au voile visible (`showsVelvet`), fait `ScenarioFacts.velvetVisible`. Rangée avec les
  conditions de soin (`sim/scenario-care-conditions.ts`).
- **Champ de départ** `velvetVisible` : les premiers animaux qui peuvent l'attraper
  (`catchesVelvet`) commencent à `VELVET_VISIBLE_AT` (`sim/scenario-velvet.ts`), comme
  `finRotVisible`. Borné dans [0, `MAX_TOTAL_FISH`] (`invalidStart`), connu de l'import JSON. Le
  modèle de la maladie ne change pas.
- **Textes** : catalogue des maladies (`catalog-scenario-diseases-fr.ts` et `-en.ts`), y compris
  le libellé de la condition (le catalogue de la classe est à la limite de taille) ; indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Tests de position** : les scénarios précédents vérifient leur rang en partant de la fin
  (`at(-k)`) ; chaque ajout en fin de liste les décale d'un cran.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `velours-dore` (bac
  de départ nourri).

## Lot 33 : « Le coton blanc » (#1227, Dev, cycle 471)

Troisième scénario de l'épopée v1.56 : le médicament seul ne suffit pas.

- **Bac de départ** : tropical au **filtre neuf**, nitrites à 1 mg/L (au-dessus du seuil
  « mauvaise », `FIN_ROT_NITRITE`), huit néons dont trois au coton blanc (`FUNGUS_VISIBLE_AT`).
  Même eau que le lot 31 : chargée, elle empêche le coton de reculer (`finRotCauses` non nul).
- **Consignes** : test de l'eau, un changement d'eau, nitrites sous 0,5 mg/L (deux changements),
  puis coton parti (`fungus-visible-at-most` 0) sous médicament. Le geste « médicament » n'a
  toujours aucun fait propre (cycle 470) : il se coche sur son effet, en dernier, quand l'eau est
  propre. L'ordre des gestes importe peu : le médicament donné d'abord tient le coton en l'état,
  et la dernière consigne se coche dès l'eau corrigée.
- **Les mauvais gestes** : le médicament seul (redonné dès que le geste l'accepte) laisse le coton
  sur les trois néons de toute la séance, une seule consigne faite ; l'eau corrigée sans
  médicament laisse le coton progresser jusqu'au stade avancé, trois consignes faites. Aucun
  poisson ne meurt dans les deux cas (testé à gros pas) : « au plus 0 » ne peut pas se remplir
  par des morts.
- **Condition** `fungus-visible-at-most` (`count`, entier dans [0, `MAX_TOTAL_FISH` − 1]) :
  animaux au coton visible (`showsFungus`), fait `ScenarioFacts.fungusVisible`. Rangée avec les
  conditions de soin (`sim/scenario-care-conditions.ts`).
- **Champ de départ** `fungusVisible` : les premiers animaux qui peuvent l'attraper
  (`catchesFungus`) commencent à `FUNGUS_VISIBLE_AT` (`sim/scenario-fungus.ts`). Borné dans
  [0, `MAX_TOTAL_FISH`] (`invalidStart`), connu de l'import JSON. Le modèle de la maladie ne change
  pas.
- **Textes** : catalogue des maladies (`catalog-scenario-diseases-{fr,en}.ts`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `coton-blanc` (bac de
  départ nourri).

## Lot 34 : « La mue des crevettes » (#1228, Dev, cycle 472)

Quatrième scénario de l'épopée v1.56 : une carapace vide n'est pas une crevette morte.

- **Bac de départ** : tropical **mûr** (`newFilter: false`), six crevettes cerises adultes, eau
  propre, aucune exuvie. Le modèle de la mue (`sim/shrimp-molt.ts`, ADR 0188) ne change pas.
- **Consignes** : une exuvie au sol (`exuviae-at-least` 1, un peu moins d'un demi-jour de jeu),
  test de l'eau (`maintenance-done`), trois exuvies à la fois (`exuviae-at-least` 3, un peu plus
  d'un jour), puis recompte au bout de deux jours de jeu (`days-elapsed-at-least` 2). La séance de
  quinze minutes couvre trois jours de jeu à la vitesse ×4.
- **Le mauvais geste** : changer l'eau par réflexe ne coche pas le test (une seule consigne faite
  de toute la séance) et ne retire aucune exuvie. Le jeu n'a aucun geste qui retire une exuvie :
  elles se dissolvent seules en trois jours de jeu (`EXUVIA_LIFETIME_SECONDS`).
- **Nourri ou non** : aucune crevette ne meurt pendant la séance ; nourrie, la colonie peut
  donner des jeunes, d'où « au moins six » dans les textes (testé à gros pas).
- **Condition** `exuviae-at-least` (`count`, entier dans [1, `MAX_EXUVIAE`] ; à 0 elle serait
  toujours vraie) : fait `ScenarioFacts.exuviae`, rangée avec les conditions de soin
  (`sim/scenario-care-conditions.ts`), connue de l'import JSON. `sim/classroom-scenario.ts` ne
  gagne que le type, le fait et son relevé (trois lignes de code).
- **Textes** : catalogue des maladies (`catalog-scenario-diseases-{fr,en}.ts`), indices sans
  chiffre dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `mue-des-crevettes`
  (bac de départ nourri).

## Lot 35 : « Le nid de bulles » (#1229, Dev, cycle 473)

Cinquième scénario de l'épopée v1.56 : un comportement naturel demande toutes ses conditions.

- **Bac de départ** : tropical **mûr**, un couple de gouramis nains (le premier, d'identifiant
  pair, est le mâle bâtisseur, `isNestBuilder`), eau à 24 °C sans chauffage réglé, courant
  coupé. À 24 °C, le mâle garderait un nid (`NEST_ABANDON_CELSIUS`) mais n'en commence pas
  (`NEST_WARM_CELSIUS` = 25). Aucun nouveau champ de départ : le modèle du nid
  (`sim/bubble-nest.ts`, ADR 0199) ne change pas. Départ à 22 °C écarté : l'eau froide puis
  réchauffée déclenche points blancs et champignons, hors sujet.
- **Consignes** : test de l'eau (`maintenance-done`), chauffage à 26 °C (`heater-at-least`,
  `NEST_SAMPLE_CELSIUS`), repas (`fed`), nid achevé (`bubble-nest-at-least` `acheve`). Chauffer
  et nourrir au début : nid commencé vers 7 minutes de jeu, achevé vers 8,5 (moins d'un jour).
- **Les mauvais gestes** (testés à gros pas sur la séance, trois jours de jeu) : chauffer sans
  nourrir (la faim dépasse `NEST_FED_HUNGER` avant que l'eau atteigne 25 °C), nourrir sans
  chauffer, ou chauffer et nourrir avec le courant fort (`NEST_FORBIDDEN_CURRENT`) : aucun nid
  n'est jamais commencé. Le courant fort mis après coup défait le nid achevé.
- **Condition** `bubble-nest-at-least` (`phase`, `construction` ou `acheve`, type `NestGoal`) :
  fait `ScenarioFacts.bubbleNest` (`bubbleNestState`), ordre absent ou abandonné < construction <
  achevé ; un nid abandonné ne remplit rien. Rangée avec les conditions de soin
  (`sim/scenario-care-conditions.ts`, comparaison dans `sim/scenario-bubble-nest.ts`), connue de
  l'import JSON avec une nouvelle liste fermée `nest-phase` (refus `unknown-value`).
  `sim/classroom-scenario.ts` reste à la limite de 600 lignes : le type `NestGoal` vit dans
  `sim/bubble-nest.ts` pour n'y ajouter qu'un import. `careUnreachable` passait la complexité
  maximale : les bornes des conditions portées sur un nombre sont regroupées dans une table
  (`COUNT_BOUNDS`), sans changer les messages.
- **Textes** : catalogue des maladies (`catalog-scenario-diseases-{fr,en}.ts`, avec les libellés
  d'état `scenario.nestPhase.*`), indices sans chiffre dans `catalog-scenario-hints-{fr,en}.ts`,
  refus d'import `scenario.import.detail.unknown.nestPhase`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `nid-de-bulles` (bac
  de départ nourri, sans chauffage : aucun nid).

## Lot 36 : « L'eau du robinet » (#1242, Dev, cycle 476)

Premier scénario de l'épopée v1.57 « Classe : l'eau et les soins, suite » : traiter l'eau avant de
changer l'eau.

- **Bac de départ** : tropical **mûr**, huit néons, juste après un changement d'eau à l'eau du
  robinet non traitée. Deux nouveaux champs de départ, facultatifs : `chlorine` (mg/L, dans
  [0, `MAX_CHLORINE`]) et `untreatedTap` (booléen, réglage « Eau du robinet non traitée »). Valeur
  de départ `WATER_CHANGE_SHARE` × `TAP_CHLORINE` = 0,15 mg/L, celle que laisse un changement
  d'eau non traitée dans une eau sans chlore, plusieurs fois `CHLORINE_HARMFUL` (eau « mauvaise »
  par le seul chlore). Le modèle (`sim/water-conditioner.ts`, ADR 0121) et le format de sauvegarde
  ne changent pas : les champs sont appliqués au bac de départ comme le modèle le ferait (sous
  `CHLORINE_TRACE`, champ absent ; au-delà du maximum, ramené).
- **Consignes** : test de l'eau (`maintenance-done` ; le test ne mesure pas le chlore, le tableau
  de bord l'affiche), conditionneur (`chlorine-at-most` 0), changement d'eau
  (`maintenance-done` `waterChange`), puis de nouveau `chlorine-at-most` 0 : le réglage « non
  traitée » étant resté actif, un changement d'eau sans le relâcher ramène du chlore, et la
  dernière consigne attend un nouveau conditionneur.
- **Les mauvais gestes** (testés) : changer l'eau au lieu du conditionneur rapproche le chlore de
  `TAP_CHLORINE` sans jamais le ramener à 0 ; changer l'eau non traitée après le conditionneur
  laisse la dernière consigne ouverte ; sans geste, le chlore ne baisse pas.
- **Condition** `chlorine-at-most` (`mgPerLiter`) : fait `ScenarioFacts.chlorine`
  (`WaterState.chlorine`, 0 sans chlore), rangée avec les conditions de soin
  (`sim/scenario-care-conditions.ts`, bornes et comparaison dans `sim/scenario-tap-water.ts`).
  Seuil dans [0, `MAX_CHLORINE`[ (au maximum, toujours vraie) ; une valeur non finie ne remplit
  jamais la condition. `careConditionMet` passait la complexité maximale : les trois conditions
  « malades visibles au plus » lisent leur fait dans une table (`SICK_FACTS`), sans changer leur
  sens.
- **Textes** : nouveau catalogue de l'épopée (`catalog-scenario-water-care-{fr,en}.ts`, clés
  `scenario-texts-water-care.ts`), déclaré au lint des textes en dur ; indices sans chiffre dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `eau-du-robinet` (bac
  de départ nourri, chlore sans conditionneur).

## Lot 37 : « Le ventre gonflé » (#1243, Dev, cycle 477)

Deuxième scénario de l'épopée v1.57 : reconnaître l'hydropisie (ADR 0132) sans la confondre avec
une femelle prête à mettre bas, isoler le malade et corriger l'eau.

- **Bac de départ** : tropical au **filtre neuf**, nitrites à 1 mg/L (au-dessus du seuil
  « mauvaise » `FIN_ROT_NITRITE`, la cause de la maladie), un guppy puis huit néons. Nouveau champ
  de départ facultatif `dropsyVisible` (entier dans [0, `MAX_TOTAL_FISH`]) : les premiers poissons
  qui peuvent l'attraper ont l'hydropisie à `DROPSY_START_PROGRESS`, **milieu** du stade « ventre
  gonflé » (au tout premier signe, `dropsySwelling` vaut 0 : rien ne se verrait). Il reste
  `DROPSY_MARGIN_MINUTES` (10) minutes de jeu avant le stade avancé dans l'eau mauvaise ; en eau
  propre, le ventre dégonfle en `DROPSY_DEFLATE_MINUTES` (20). Le modèle (`sim/dropsy.ts`) et le
  format de sauvegarde ne changent pas.
- **Consignes** : test de l'eau ; guppy en quarantaine (`animal-in-quarantine`) ; nitrites sous
  0,5 mg/L (`compound-at-most`, deux changements d'eau) ; plus aucun ventre gonflé
  (`dropsy-visible-at-most` 0). La femelle gravide n'est qu'un texte : le jeu ne simule pas la
  gestation.
- **Condition** `dropsy-visible-at-most` (`count`, entier dans [0, `MAX_TOTAL_FISH` − 1]) : fait
  `ScenarioFacts.dropsyVisible` = animaux au ventre gonflé du bac affiché **plus** ceux des bacs de
  quarantaine. Sans la quarantaine, l'isolement suffirait à rendre la dernière consigne vraie
  aussitôt ; avec elle, il faut attendre que le ventre dégonfle dans l'eau propre de la
  quarantaine. `QuarantineEntry` gagne un champ facultatif `dropsy` (compté par `quarantineView`,
  comparé par `sameQuarantine` pour que le relevé suive le dégonflement) et `QuarantineFacts` un
  champ facultatif `dropsyVisible`. Rangée avec les conditions « malades visibles au plus »
  (`SICK_FACTS`, `COUNT_BOUNDS` de `sim/scenario-care-conditions.ts`).
- **Les mauvais gestes** (testés) : sel, chaleur ou médicament au lieu de l'isolement ne terminent
  rien, le guppy atteint le stade avancé ; changer l'eau sans isoler fait dégonfler le guppy dans le
  bac, mais la consigne d'isolement reste ouverte ; isolé trop tard (écailles hérissées), il ne
  dégonfle plus et la dernière consigne reste ouverte (pronostic réservé, limite assumée).
- **Textes** : catalogue de l'épopée (`catalog-scenario-water-care-{fr,en}.ts`), indices sans
  chiffre dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `hydropisie` (bac de
  départ nourri, sans isolement).

## Lot 38 : « Les alevins cachés » (#1244, Dev, cycle 478)

Troisième scénario de l'épopée v1.57 : comprendre que des alevins qui disparaissent dans une eau
bonne ne sont pas malades (les adultes les mangent, ADR 0107) et leur donner des cachettes
(refuge gradué, ADR 0176).

- **Bac de départ** : tropical mûr, eau bonne, **sans plantes**, six guppys (trois femelles avec la
  graine des scénarios). Nouveau champ de départ facultatif `fry` (entier dans
  [0, `MAX_TOTAL_FISH`]) : la première femelle vivipare met bas autant de nouveau-nés près d'elle
  (`birthFryInPlace`, âge 0), dans la limite des plafonds ; sans mère, aucun. Ni le modèle des
  alevins (`sim/fry.ts`) ni le format de sauvegarde ne changent.
- **Consignes** : test de l'eau ; au moins quatre plantes (`plants-at-least`, le texte demande des
  salvinias flottantes) ; nourrir (`fed`, pour la portée suivante toutes les cinq minutes de jeu) ;
  au moins trois alevins sauvés (`fry-alive-at-least` 3).
- **Condition** `fry-alive-at-least` (`count`, entier dans [1, `MAX_TOTAL_FISH`]) : fait
  `ScenarioFacts.fryAlive` = alevins d'une espèce vivipare (jeunes crevettes exclues) d'au moins
  `FRY_SAVED_AGE` secondes, le **stade juvénile** (400 s). Compter tous les alevins ne marchait
  pas : un nouveau-né est à l'abri pendant `FRY_SAFE_AGE` (30 s), si bien que chaque mise bas
  porte le compte à 8 à 14 dans le bac nu et rendrait la condition vraie sans aucun geste.
  Relevé à pas fins sur la séance entière (4 800 s, graine des scénarios) : sans plante, aucun
  alevin n'atteint 400 s, même nourri toutes les cinq minutes ; quatre salvinias posées à la
  première minute en sauvent trois vers 1 000 s ; quatre touffes au même endroit en sauvent au
  plus un (le texte ne promet donc rien des touffes). Rangée avec les conditions de soin
  (`COUNT_BOUNDS` de `sim/scenario-care-conditions.ts`).
- **Les mauvais gestes** (testés) : sans plantes, nourrir chaque jour et changer l'eau laissent la
  consigne « planter » ouverte et aucun alevin ne devient juvénile ; trois salvinias seulement ne
  cochent pas « planter ». Limite assumée : un alevin isolé en quarantaine ne compte pas (seul le
  bac affiché est relu).
- **Textes** : catalogue de l'épopée (`catalog-scenario-water-care-{fr,en}.ts`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`. L'outil « Salvinia flottante » de l'éditeur n'est pas
  traduit : l'indice anglais le cite tel quel.
- **Empreintes** : celles des bacs existants inchangées (aucun scénario existant n'a de champ
  `fry`) ; nouvelle empreinte `alevins` (bac de départ nourri, sans plante).

## Lot 39 : « La quarantaine du nouveau » (#1245, Dev, cycle 479)

Quatrième scénario de l'épopée v1.57 : garder à part un poisson qui vient d'être acheté, **même
sain en apparence**, assez longtemps et sans interruption. À la différence de « Un nouvel
arrivant » (lot 19 : porteur des points blancs, soigné en quarantaine), aucun malade : la leçon
porte sur la durée.

- **Bac de départ** : tropical mûr, un platy (seul de son espèce, pour l'épuisette) et huit néons,
  aucun champ de départ nouveau.
- **Consignes** : isoler le platy (`animal-in-quarantine`) ; l'observer un jour en quarantaine
  (`quarantine-days-at-least` 1) ; tenir trois jours de jeu d'affilée (`quarantine-days-at-least` 3) ; tester l'eau du bac principal avant son retour (`maintenance-done` `waterTest`). La séance
  dure 20 minutes (trois jours de jeu à ×4 en font 15).
- **Condition** `quarantine-days-at-least` (`species` du catalogue, `days` entier dans
  [1, `MAX_SCENARIO_DAYS`]) : vraie quand l'espèce est en quarantaine et que la quarantaine de la
  pièce n'a pas été vide depuis au moins `days` jours de jeu. Aucun état de simulation ne retient
  depuis quand un animal est isolé : l'avancement du scénario note le temps du premier relevé où
  la quarantaine compte un animal (`ScenarioProgress.quarantineSince`, `noteQuarantine`), et
  l'oublie au premier relevé où elle est vide. L'avancement n'est pas sauvegardé : ni le modèle
  de la quarantaine ni le format de sauvegarde ne changent. Rangée avec les conditions de soin
  (`sim/scenario-care-conditions.ts`, regroupée avec `animal-in-quarantine` pour tenir la limite
  de complexité de `careConditionMet`).
- **Le mauvais geste** (testé) : ramener le platy au bout d'un jour vide la quarantaine, efface
  le début noté ; la consigne de durée reste ouverte jusqu'à la fin de la séance, eau testée ou
  non. Remis en quarantaine, il lui faut trois nouveaux jours d'affilée.
- **Limites assumées** : le début est celui de la quarantaine de la pièce, toutes espèces
  confondues (un second animal isolé hérite du début du premier) ; le retour final du platy n'est
  pas une consigne, car « au moins neuf animaux » serait déjà vrai sur le bac de départ
  (`validateScenario` le refuse) : la conclusion le demande, après acclimatation.
- **Textes** : catalogue de l'épopée (`catalog-scenario-water-care-{fr,en}.ts`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `quarantaine` (bac
  de départ nourri, sans isolement).

## Lot 40 : « La feuille de catappa » (#1246, Dev, cycle 480)

Cinquième scénario de l'épopée v1.57 : les feuilles de catappa (`sim/catappa.ts`, ADR 0071)
baissent doucement le pH, jamais sous `CATAPPA_PH_FLOOR` (6), et s'épuisent en se décomposant
(`CATAPPA_DECAY_SECONDS`, six jours de jeu).

- **Bac de départ** : tropical mûr, huit néons, pH 7,6 (champ de départ `ph` existant) : au-dessus
  de l'idéal du néon (7,2), dans sa plage tolérée (7,8). Aucun champ de départ nouveau.
- **Consignes** : mesurer l'eau (`maintenance-done` `waterTest`) ; poser deux feuilles
  (`tannins-at-least` 1,5) ; voir le pH descendre à 7,2 (`ph-at-most`), puis continuer, de moins
  en moins vite, jusqu'à 6,8 (`ph-at-most`). Deux feuilles atteignent 7,2 en moins d'un jour de
  jeu et 6,8 en moins de trois, dans la séance de 20 minutes à ×4 (testé à gros pas). Quatre
  consignes : la liste des scénarios en exige de 4 à 6.
- **Condition** `tannins-at-least` (`strength`, réel dans ]0, `MAX_CATAPPA_LEAVES`]) : vraie quand
  la réserve des feuilles (`catappaStrength`, somme des réserves, 1 par feuille neuve) atteint le
  seuil ; nouveau fait `ScenarioFacts.tannins`. Le modèle n'a pas de grandeur « tanins » : la
  réserve en tient lieu, sans champ nouveau dans le monde ni dans la sauvegarde. Rangée avec le
  chlore dans `sim/scenario-catappa.ts` (produits versés dans l'eau), derrière un seul garde dans
  `careConditionMet` et `careUnreachable`, pour tenir la limite de complexité.
- **Les mauvais gestes** (testés) : sans feuille, le pH perd moins de 0,05 pendant la séance ;
  une seule feuille (réserve 1) ne coche pas la consigne, même si le pH baisse ; des changements
  d'eau ramènent le pH vers celui de l'eau neuve (7), sous 7,2, sans cocher la consigne des
  feuilles : le scénario ne se termine dans aucun de ces cas.
- **Limites assumées** : la dureté ne change pas (le modèle des feuilles ne touche que le pH) et le
  KH n'amortit pas leur effet, contrairement à la réalité (`docs/SOINS.md`, Seachem) : la
  conclusion le dit. Le seuil de 1,5 est une réserve, pas un nombre de feuilles : deux feuilles
  posées depuis plus de 1 800 s de simulation (un quart de `CATAPPA_DECAY_SECONDS`, soit un jour
  et demi de jeu) ne le remplissent plus (formulation corrigée au cycle 482, #1256).
- **Courbe du bilan** : le pH (première consigne sur une mesure de l'eau, `ph-at-most`) ; aucun
  cas ajouté à `seriesOfCondition`, déjà à la limite de complexité.
- **Textes** : catalogue de l'épopée (`catalog-scenario-water-care-{fr,en}.ts`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `catappa` (bac de
  départ nourri, sans feuille).

### Suite de la rétro du sprint 69 : feuilles posées trop tôt (#1256, Dev, cycle 482)

Les consignes se cochent dans l'ordre (`advanceScenario`). Un élève qui pose les deux feuilles
avant le test de l'eau, puis attend plus d'un jour et demi de jeu, ne coche plus « Poser des
feuilles de catappa » : la réserve est passée sous 1,5.

- **Décision (Planif, issue #1264)** : l'indice de la consigne le dit, en français et en
  anglais : deux feuilles posées avant le test de l'eau s'épuisent en un jour et demi de jeu, il
  faut alors en poser une troisième. L'indice s'affiche de lui-même après une demi-journée de jeu
  sans progrès (#1180), donc avant qu'un élève bloqué ne cherche longtemps.
- **Écartée** : une condition sur le nombre de feuilles posées depuis le départ, mémorisé dans
  `ScenarioProgress`. Elle demandait un champ nouveau dans la progression et sa sauvegarde pour
  un cas rare ; la consigne resterait une réserve de tanins, ce que l'élève observe.
- **Testé** : deux feuilles posées avant le test gardent la réserve jusqu'à 1 800 s et la perdent
  juste après ; une troisième feuille neuve coche la consigne (et celle du pH, déjà sous 7,2).
  Empreintes inchangées : aucun comportement de la simulation ne change.

## Lot 41 : « Le charbon qui avale le médicament » (#1259, Dev, cycle 483)

Premier scénario de l'épopée v1.58 « Classe : produits et gestes » : le charbon actif du filtre
(`sim/water-carbon.ts`, ADR 0122) adsorbe le médicament, dont la demi-vie tombe d'un jour de jeu
à `CARBON_MEDICATION_HALF_LIFE` (120 s, soit 2,4 heures de jeu) ; une dose neuve ne protège plus
au bout de 280 s environ.

- **Bac de départ** : tropical mûr, six guppys et six néons, un porteur des points blancs en
  incubation (`ichInfected`), et le charbon dans le filtre : nouveau champ de départ `carbon`
  (booléen, absent ou faux : aucun charbon), appliqué par `applyStartWaterInPlace`, importé par
  `START_FIELDS`. Le modèle n'avait pas d'autre moyen de poser le charbon au départ.
- **Consignes** (cinq) : repérer les points (`ich-visible-at-least` 1) ; essayer une dose
  (`ich-treatment-active`, vraie aussitôt, même avec le charbon : c'est le constat, l'alerte
  « Charbon actif pendant un traitement » s'affiche et la cure s'arrête en quelques heures de
  jeu) ; retirer le charbon (`carbon-absent`) ; traiter pour de bon (`ich-treatment-active`) ;
  constater la guérison (`ich-infected-at-most` 0). À 24 °C, cinq jours de jeu de cure : le
  parcours tient dans la séance de 30 minutes à ×4 (testé à gros pas).
- **Condition** `carbon-absent` (sans paramètre) : vraie quand `WaterState.carbon` est absent ;
  nouveau fait `ScenarioFacts.carbon`. Rangée avec le chlore et les tanins dans
  `sim/scenario-catappa.ts` (produits dans l'eau), derrière le garde `isProductCondition`, pour
  tenir la limite de complexité de `careConditionMet`. Toujours atteignable
  (`productUnreachable` : `null`). Un scénario importé dont le bac de départ n'a pas de charbon
  et qui demande `carbon-absent` est refusé par la validation existante (consigne déjà vraie au
  départ).
- **Le mauvais geste** (testé) : redoser chaque jour sans retirer le charbon laisse le scénario
  sur la consigne du charbon, et les poissons restent malades.
- **Limites assumées** : rien n'empêche, dans le modèle, de garder l'eau protégée malgré le
  charbon en redosant toutes les deux heures de jeu (le surdosage n'est refusé qu'au-dessus de
  `MEDICATION_REDOSE_AT`) ; la consigne du charbon reste due. Le charbon ne sature pas
  (approximation de jeu, ADR 0122).
- **Courbe du bilan** : aucune consigne sur une mesure de l'eau, donc la courbe par défaut, les
  nitrates (`scenarioCurveSeries`, testé) ; aucun cas ajouté à `seriesOfCondition`.
- **Textes** : nouveau catalogue de l'épopée (`catalog-scenario-products-{fr,en}.ts`, clés dans
  `ui/classroom-scenario/scenario-texts-products.ts`, liste de `scripts/textes-en-dur.mjs`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte
  `charbon-medicament` (bac de départ nourri, sans traitement).

## Lot 42 : « Le pH, une dose à la fois » (#1260, Dev, cycle 484)

Deuxième scénario de l'épopée v1.58 « Classe : produits et gestes » : le régulateur de pH
(`sim/ph-regulator.ts`, ADR 0122) déplace le pH de 0,1 par dose et refuse toute dose pendant
`PH_REGULATOR_WAIT_SECONDS` (400 s, soit 8 heures de jeu) : trois doses par jour au plus.

- **Bac de départ** : tropical mûr, huit néons, eau à pH 7,4 (champ de départ `ph` existant),
  au-dessus de l'idéal du néon (7,2) et dans sa plage tolérée (7,8). Aucun champ de départ ajouté.
- **Consignes** (quatre) : mesurer (`maintenance-done` `waterTest`) ; une seule dose de « pH − »
  (`ph-regulator-doses-at-most` 1) ; attendre puis verser la seconde (`ph-at-most` 7,2) ;
  vérifier que deux doses ont suffi (`ph-regulator-doses-at-most` 2).
- **Condition** `ph-regulator-doses-at-most` (`doses`, entier dans [1, 90], 90 = trois doses par
  jour pendant `MAX_SCENARIO_DAYS`) : vraie quand **au moins une** dose a été versée depuis le
  début du scénario, et au plus `doses`. Sans la borne basse, elle serait vraie au départ (0 dose)
  et `validateScenario` refuserait toute consigne qui l'emploie. Le régulateur ne compte pas ses
  doses : il n'expose que l'attente `WaterState.phRegulatorWait`. Le compte vit donc dans
  l'avancement (`ScenarioProgress.phDoses`, `phLastDoseAt`), comme la durée d'une quarantaine
  (lot 39), jamais dans le monde ; nouveau fait `ScenarioFacts.phRegulatorWait` (0 sans attente).
  Une dose est reconnue à son heure, `time − (attente − reste)` : deux doses sont séparées d'une
  attente entière, une heure plus tardive d'une demi-attente que la dernière comptée est une
  nouvelle dose. Rangée avec les produits versés dans l'eau (`sim/scenario-catappa.ts`, garde
  `isProductCondition`), `productConditionMet` recevant l'avancement en troisième paramètre
  facultatif : la complexité de `careConditionMet` reste à 15.
- **Le mauvais geste** (testé) : une seconde dose trop tôt est refusée par le régulateur, le pH ne
  bouge pas et le scénario reste sur la consigne de la seconde dose. Une dose dans le mauvais
  sens (« pH + ») oblige à en verser deux autres de plus : la dernière consigne ne se coche plus
  (quatre doses), il faut recommencer le scénario.
- **Dérive** (testée à gros pas, bac nourri chaque jour) : après une seule dose, l'acidification du
  bac ne ramène pas le pH à 7,2 pendant toute la séance (15 min à ×4).
- **Limites assumées** : le compte inclut les doses dans les deux sens ; un relevé espacé de plus
  d'une attente (aucun dans le jeu, l'avancement suit chaque pas) pourrait manquer une dose. Le
  compte n'est pas sauvegardé, comme le reste de l'avancement.
- **Courbe du bilan** : la consigne `ph-at-most` donne déjà la courbe du pH ; aucun cas ajouté à
  `seriesOfCondition`.
- **Textes** : catalogue de l'épopée (`catalog-scenario-products-{fr,en}.ts`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `ph-une-dose` (bac de
  départ nourri, sans dose).

## Lot 43 : « Ne tapez pas sur la vitre » (#1261, Dev, cycle 485)

Troisième scénario de l'épopée v1.58 « Classe : produits et gestes » : un tapotement sur la vitre
(`sim/glass-tap.ts`, ADR 0194) fait fuir les poissons proches pendant 1 à 2 s ; plus de
`TAP_STRESS_COUNT` (5) tapotements en `TAP_STRESS_WINDOW` (10 s) les stressent et font baisser
leur santé (`TAP_HEALTH_LOSS_RATE`).

- **Bac de départ** : tropical mûr, dix néons (l'espèce la plus craintive au tapotement). Aucun
  champ de départ ajouté : l'état du tapotement est transitoire et absent d'un bac neuf.
- **Consignes** (quatre) : observer le banc au repas (`fed`) ; un seul tapotement, pour voir
  (`glass-tap-stress-at-most` 1) ; laisser le banc tranquille un jour de jeu
  (`days-elapsed-at-least` 1) ; vérifier que la santé a été épargnée
  (`glass-tap-stress-at-most` 5, le seuil de stress).
- **Condition** `glass-tap-stress-at-most` (`count`, entier dans [1, `TAP_STRESS_COUNT`]) : vraie
  quand **au moins un** tapotement a eu lieu depuis le début du scénario et que jamais plus de
  `count` ne se sont suivis dans la fenêtre de stress. La grandeur « stress » n'existe pas dans le
  module : il n'expose que les temps des tapotements récents (`GlassTapState.recent`), retirés du
  monde une fois la fenêtre passée. Le plus fort compte vu se mémorise donc dans l'avancement
  (`ScenarioProgress.tapPeak`, `noteGlassTaps`), comme les doses de régulateur (lot 42), jamais
  dans le monde ; nouveau fait `ScenarioFacts.glassTaps` (référence à `recent`, aucune copie).
  Le compte est celui de l'instant du dernier tapotement (`recent` ne garde que la fenêtre qui le
  précède), quel que soit le moment du relevé ; les tapotements d'avant le début du scénario ne
  comptent pas. Au-delà de 5, la condition ne pourrait que constater un stress : borne refusée.
  Sans la borne basse, elle serait vraie au départ (aucun tapotement) et `validateScenario`
  refuserait toute consigne qui l'emploie.
- **Rangement** : avec les conditions de soin (`sim/scenario-care-conditions.ts`). Pour garder la
  complexité de `careConditionMet` à 15, les quatre conditions sans paramètre lues sur un seul
  fait (`ich-treatment-active`, `bacteria-starter-active`, `feeder-installed-and-filled`,
  `quarantine-treatment-active`) passent par une table (`FLAG_FACTS`, garde `isFlag`), sans
  changement de comportement (empreintes inchangées). Les bornes passent par `COUNT_BOUNDS`.
- **Le mauvais geste** (testé) : six tapotements en moins de dix secondes font baisser la santé
  du banc ; le scénario s'arrête alors avant la vérification pour toute la séance (le pic ne
  redescend jamais), il faut le relancer. Plus de cinq tapotements rapprochés avant la consigne
  « pour voir » la laissent fausse de même. Sans geste, seul le repas se coche.
- **Le double clic** (#1269, Dev, cycle 489) : la consigne « Un seul tapotement, pour voir »
  lisait d'abord `glass-tap-stress-at-most` 1 ; un double clic involontaire (pic 2) la laissait
  fausse pour toute la séance, sans stress du banc. Elle lit désormais le seuil de stress
  (`GLASS_TAP_TRY` = `TAP_STRESS_COUNT`), comme la vérification finale : vraie dès le premier
  tapotement, fausse seulement après le mauvais geste. Aucune condition nouvelle ; l'action
  demande toujours un seul clic. Empreintes inchangées (l'avancement n'y entre pas).
- **Limites assumées** : la vérification lit le pic de tapotements, pas la santé elle-même
  (aucun fait de santé dans l'instantané) ; les deux coïncident, la santé ne baissant que sous
  stress de tapotement dans ce bac sain. Le pic n'est pas sauvegardé, comme le reste de
  l'avancement.
- **Courbe du bilan** : aucune consigne sur l'eau, la courbe par défaut des nitrates ; aucun cas
  ajouté à `seriesOfCondition`.
- **Textes** : catalogue de l'épopée (`catalog-scenario-products-{fr,en}.ts`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `vitre-tapotee` (bac
  de départ nourri, sans tapotement).

## Lot 44 : « La colonie de crevettes cerises » (#1262, Dev, cycle 486)

Quatrième scénario de l'épopée v1.58 « Classe : produits et gestes » : les crevettes cerises se
reproduisent par couvées (`sim/shrimp-colony.ts`, ADR 0180). À la fin de chaque couvée de
`CLUTCH_PERIOD_SECONDS` (un jour de jeu), chaque femelle adulte (identifiant impair) en pleine
santé, nourrie (faim sous `SHRIMP_FED_HUNGER`), dans une eau bonne au pH toléré, fait éclore de
`MIN_CLUTCH` à `MAX_CLUTCH` jeunes, tant que le bac a la place.

- **Bac de départ** : tropical mûr à l'eau bonne, **sans plantes** (`withoutPlants`), six
  crevettes cerises adultes ; la graine des scénarios en fait trois femelles (testé). Aucun champ
  de départ ajouté.
- **Consignes** (quatre) : planter au moins trois plantes (`plants-at-least` 3) ; nourrir
  (`fed`) ; attendre la première couvée (`shrimp-count-at-least` 7, une crevette de plus que le
  départ) ; voir la colonie atteindre 18 crevettes (`shrimp-count-at-least` 18 : le départ et
  deux couvées minimales des trois femelles, 6 + 2 × 3 × 2).
- **Condition** `shrimp-count-at-least` (`count`, entier dans [1, `MAX_TOTAL_FISH`]) : vraie quand
  le bac compte au moins `count` crevettes des espèces en colonie (`COLONY_SPECIES`), adultes et
  jeunes confondus. Le module de la colonie n'expose aucun effectif : il se compte sur les animaux
  du bac (`countColonyShrimp`, `sim/scenario-shrimp-colony.ts`), nouveau fait
  `ScenarioFacts.shrimp`, sans champ ajouté au monde ni à l'avancement. Un effectif non fini dans
  le relevé ne la rend jamais vraie (`NaN >= n` est faux). Rangée avec les conditions de soin ;
  bornes dans `COUNT_BOUNDS`. `careConditionMet` passe à 15 de complexité, le plafond : la
  prochaine condition de soin devra passer par une table, comme `FLAG_FACTS` (lot 43).
- **Le mauvais geste** (testé) : laisser les crevettes sans nourriture. La faim des crevettes du
  bac de départ (0,5) atteint exactement `SHRIMP_FED_HUNGER` à la fin du premier jour : aucune
  femelle ne pond, l'effectif reste à six pendant toute la séance et le scénario ne se termine
  pas. Une seule couvée (nourrir le premier jour seulement, à gros pas) n'atteint pas 18 non plus.
- **Limites assumées** : ajouter des crevettes depuis le catalogue ferait aussi monter le compte ;
  l'indice demande de ne pas le faire, la condition ne distingue pas une naissance d'un achat.
  Sans poisson dans le bac, les plantes ne changent rien aux couvées : la consigne les fait poser
  pour la leçon (refuge des jeunes quand il y a des prédateurs, ADR 0176), comme le dit le texte
  (« approximation de jeu »). À pas fins, un seul repas peut suffire à la deuxième couvée (les
  granulés se mangent au fil des pas) : la consigne demande un repas par jour, sans que le test
  l'exige au-delà de la première couvée.
- **Courbe du bilan** : aucune consigne sur l'eau, la courbe par défaut des nitrates ; aucun cas
  ajouté à `seriesOfCondition`.
- **Textes** : catalogue de l'épopée (`catalog-scenario-products-{fr,en}.ts`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `colonie-crevettes`
  (bac de départ nourri, sans plantes).

## Lot 45 : « Le bac qui se bouche, le siphon qui sauve » (#1263, Dev, cycle 487)

Cinquième scénario de l'épopée v1.58 « Classe : produits et gestes » : les deux gestes
d'entretien du fond et du filtre, et leur ordre. Le siphon aspire les granulés posés au fond
(`siphonedFood`, `sim/siphon.ts`) ; l'éponge encrassée se rince dans l'eau du bac ou au robinet
(`sim/filter-rinse.ts`, `sim/sponge-clogging.ts`). « Trop à manger » (lot 20) traite la ration,
« Le filtre encrassé » (lot 16) l'éponge seule : ce lot relie les deux gestes.

- **Bac de départ** : tropical mûr, huit néons, 40 granulés posés au fond (`leftoverFood`, huit
  dépôts), éponge encrassée à 0,8 (`spongeDirt`), ammoniaque à 1 mg/L (le seuil « à surveiller », que la jauge affiche encore « Bon » juste en dessous).
  Aucun champ de départ ajouté.
- **Consignes** (quatre) : mesurer l'eau (`maintenance-done` `waterTest`) ; siphonner le fond
  (`sludge-at-most` 0) ; rincer l'éponge dans l'eau siphonnée (`sponge-dirt-at-most` 0,1) ;
  vérifier que l'ammoniaque retombe (`compound-at-most` ammoniaque 0,1 mg/L).
- **Condition** `sludge-at-most` (`count`, entier dans [0, `MAX_FOOD` − 1]) : vraie quand il
  reste au plus `count` granulés **posés au fond** (`isLanded`). Le siphon n'expose aucune
  grandeur « vase » : elle se compte sur la nourriture du bac (`countSludge`,
  `sim/scenario-sludge.ts`), nouveau fait `ScenarioFacts.sludge`, sans champ ajouté au monde ni
  à l'avancement. Différence avec `leftover-food-at-most` : celle-ci compte aussi la nourriture
  qui flotte ou coule encore. Un relevé non fini ne la rend jamais vraie (`NaN <= n` est faux).
- **Complexité** : comme prévu au lot 44, `careConditionMet` était au plafond. Les conditions
  « au plus N » lues sur un seul fait compté (malades visibles, restes de nourriture, dépôts)
  passent par une table, `AT_MOST_FACTS` (ex-`SICK_FACTS`, élargie à `leftover-food-at-most` et
  `sludge-at-most`) : même comportement, une branche de moins.
- **Le mauvais geste** (testé) : rincer l'éponge d'abord, donc au robinet faute d'eau du bac
  retirée. Le chlore tue `TAP_RINSE_LOSS` des bactéries, le filtre repart en maturation : les
  consignes du siphon et du rinçage se cochent, mais l'ammoniaque reste au-dessus de 0,1 mg/L
  pendant toute la séance (15 minutes à ×4, trois jours de jeu). Sans rinçage, ni le rinçage ni
  la vérification ne se cochent.
- **Limites assumées** : un granulé posé pourrit en 30 secondes de jeu (`FOOD_GROUND_SECONDS`) ;
  attendre sans siphonner coche aussi la consigne du fond, mais les dépôts pourris ajoutent
  environ 0,75 mg/L d'ammoniaque et la vérification arrive plus tard (testé, sans garantir
  qu'elle échoue dans le temps de la séance). Rincer l'éponge dans l'eau du bac **avant** de
  siphonner n'est pas pénalisé par la simulation (la séance ne lie pas l'eau du rinçage à l'eau
  siphonnée) : le texte explique l'ordre, seul le rinçage au robinet est sanctionné.
- **Courbe du bilan** : la consigne sur l'ammoniaque donne sa courbe, sans cas ajouté à
  `seriesOfCondition`.
- **Textes** : catalogue de l'épopée (`catalog-scenario-products-{fr,en}.ts`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `bac-bouche` (bac de
  départ nourri, dépôts et éponge encrassée).

## Dette : conditions de soin par une table de prédicats (#1271, Dev, cycle 488)

- **Constat** : `careConditionMet` était à 15 de complexité, le plafond du lint (lots 43 à 45) ;
  la prochaine condition de soin n'aurait plus tenu.
- **Décision** : une table `CARE_PREDICATES`, type mappé `{ [K in CareCondition['kind']]:
CarePredicate<K> }`, comme `CONDITION_WRITERS` pour les textes. Un genre ajouté à
  `CareCondition` sans son prédicat ne compile pas. La fonction d'entrée ne fait plus que lire la
  table (complexité 1). Les regroupements `FLAG_FACTS`, `AT_MOST_FACTS` et leurs gardes
  disparaissent au profit de petites fabriques (`flag`, `atMost`, `atLeast`) ; les conditions sur
  un produit passent toujours par `productConditionMet` (`sim/scenario-catappa.ts`), dont la
  signature ne change pas.
- **Tests** : caractérisation dans `scenario-care-conditions.spec.ts`, écrite et verte sur
  l'ancien code avant la refactorisation, un cas par genre (seuil exact, juste au-delà, valeur
  absente ou non finie), table elle aussi exhaustive.
- **Empreintes** : inchangées, aucun comportement ne change.

## Lot 46 : « Les nettoyeurs du fond » (#1274, Dev, cycle 490)

Premier scénario de l'épopée v1.59 « Classe : observer avant d'agir » : les charognards
(`SCAVENGERS` de `sim/scavenging.ts`, ADR 0180 : crevette cerise et néritine) mangent les
granulés posés au fond avant qu'ils pourrissent. « Trop à manger » (lot 20) traite la ration et
le siphon : ici, le geste est l'ajout d'un animal.

- **Bac de départ** : tropical mûr, huit néons, 20 granulés posés au fond (`leftoverFood`,
  quatre dépôts), aucun nettoyeur. Aucun champ de départ ajouté.
- **Consignes** (quatre) : constater les restes et mesurer l'eau (`maintenance-done`
  `waterTest`) ; ajouter un nettoyeur (`scavengers-at-least` 1) ; redonner une petite ration
  (`fed`) ; vérifier que le fond est propre (`sludge-at-most` 0, condition du lot 45 réutilisée).
- **Condition** `scavengers-at-least` (`count`, entier dans [1, `MAX_TOTAL_FISH`]) : vraie quand
  le bac compte au moins `count` animaux des espèces charognardes. Le module des charognards
  n'expose ni effectif ni masse « nettoyée » : l'effectif se compte sur les animaux du bac
  (`countScavengers`, `sim/scenario-scavengers.ts`), nouveau fait `ScenarioFacts.scavengers`,
  sans champ ajouté au monde ni à l'avancement. L'issue proposait le nom
  `scavenger-clean-at-least` : la propreté du fond étant déjà lue par `sludge-at-most`, la
  nouvelle condition ne porte que sur l'effectif, d'où son nom. Corydoras et ancistrus, qui
  mangent les granulés tombés en nageant (`sim/feeding.ts`), ne sont pas comptés : ils ne sont
  pas des charognards du module. Un relevé non fini ne la rend jamais vraie (`NaN >= n` est faux).
- **Le mauvais geste** (testé) : siphonner à la place, ou ajouter un néon, un guppy ou un
  corydoras ; la consigne d'ajout reste fausse et le scénario ne se termine pas.
- **Comportement vérifié dans la simulation** (testé) : chaque charognard affamé mange **un**
  granulé posé, puis plus rien tant qu'il est rassasié ; trois crevettes ajoutées laissent 17 des
  20 restes, qui pourrissent en 30 secondes de jeu. L'ammoniaque finale est plus basse avec les
  nettoyeurs, d'un écart faible. Le texte le dit : ils aident sans remplacer la ration ni le siphon.
- **Limites assumées** : un granulé posé disparaît de lui-même en pourrissant
  (`FOOD_GROUND_SECONDS`) ; `sludge-at-most` ne distingue pas un granulé mangé d'un granulé
  pourri. L'ordre des consignes porte la leçon : la vérification ne vient qu'après l'ajout et un
  nouveau repas (sans nouveau repas, elle attend, testé). Mesurer ce que les nettoyeurs ont mangé
  demanderait un champ au monde, hors périmètre.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.nettoyeursFond.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `nettoyeurs-fond`
  (bac de départ nourri, restes au fond, sans nettoyeur).

## Lot 47 : « Le récif et ses anémones » (#1275, Dev, cycle 491)

Deuxième scénario de l'épopée v1.59 : les anémones du récif (`sim/anemones.ts`, ADR 0041) et les
poissons-clowns qui s'y attachent (`SpeciesDefinition.anemone`).

- **Adaptation à la simulation** : l'issue proposait de poser une anémone dans un récif qui n'en a
  pas. Les anémones et les coraux sont tirés de la graine du monde, en nombre fixé par
  l'environnement (deux anémones au récif), sans état ni geste de pose ; aucun invertébré fixé ne
  s'ajoute par le panneau Population. Changer cela toucherait le modèle et la sauvegarde, hors
  périmètre. Le bac de départ garde donc ses anémones, **sans hôte**, et le geste est d'y installer
  un couple de poissons-clowns.
- **Bac de départ** : récif mûr, quatre chirurgiens bleus, aucun poisson-clown, nitrates à
  25 mg/L (au-dessus du seuil « à surveiller » de 20 mg/L), eau à 26 °C. Aucun champ de départ
  ajouté.
- **Consignes** (quatre) : mesurer l'eau (`maintenance-done` `waterTest`) ; ramener les nitrates
  sous 20 mg/L (`compound-at-most`, un changement d'eau de 30 % les ramène à 17,5 mg/L) ;
  installer un couple de poissons-clowns (`anemone-guests-at-least` 2) ; nourrir d'un seul clic
  (`ration-at-most` `FOOD_PER_DROP`). La vérification de l'eau précède l'ajout : une consigne ne
  peut pas être vraie sur le bac de départ (`validateScenario`), et des nitrates de départ bas
  auraient rendu une vérification finale vraie d'office.
- **Condition** `anemone-guests-at-least` (`count`, entier dans [1, `MAX_TOTAL_FISH`]) : vraie
  quand le bac compte au moins `count` animaux des espèces qui s'attachent à une anémone
  (`countAnemoneGuests`, `sim/scenario-anemone-guests.ts`, même compte que `bondedCount` de
  `sim/world.ts`), nouveau fait `ScenarioFacts.anemoneGuests`, sans champ ajouté au monde. L'issue
  proposait `anemone-count-at-least` : le nombre d'anémones ne varie pas, d'où une condition sur
  leurs hôtes. Un relevé non fini ne la rend jamais vraie.
- **Le mauvais geste** (testé) : installer les poissons-clowns sans changer l'eau, ajouter un autre
  animal du récif (chirurgien, chromis, gobie, gramma, crevette nettoyeuse, blennie) ou un seul
  poisson-clown, donner une poignée de nourriture ; le scénario ne se termine pas.
- **Comportement vérifié dans la simulation** (testé) : les poissons-clowns ajoutés restent à
  moins de 30 cm d'une anémone ; après le changement d'eau et une petite ration, les nitrates
  restent sous le seuil trois minutes de jeu.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.recifAnemones.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `recif-anemones`
  (bac de départ nourri, anémones sans hôte).

## Lot 48 : « La nuit, le bac dort » (#1276, Dev, cycle 492)

Troisième scénario de l'épopée v1.59 : le repos de nuit des poissons diurnes (`sim/day-rhythm.ts`,
ADR 0055), qu'un débutant prend pour une maladie.

- **L'heure hors du monde** : l'horloge de la journée (`DayClock`) appartient aux réglages de
  l'hôte, pas au monde. Le relevé d'un scénario la reçoit donc à part, comme la quarantaine de la
  pièce : `scenarioFacts(world, quarantine, hour)`, `hour` lu sur l'hôte (`ScenarioHost.hour`,
  l'heure affichée). Sans heure (tests, `validateScenario`), c'est le plein jour : une consigne de
  nuit ne peut pas être vraie sur le bac de départ. Aucun champ ajouté au monde ni à la sauvegarde.
- **Heure de départ** : nouveau champ facultatif `ScenarioStartTank.startHour` (dans [0, 24], midi
  par défaut), validé (`invalidStart`) et lu à l'import JSON. La session lance le bac de départ
  avec l'horloge en marche à cette heure (`scenarioSettings`) ; le monde ne change pas, d'où des
  empreintes indépendantes de l'heure.
- **Bac de départ** : tropical mûr, huit néons (diurnes) et trois corydoras (actifs la nuit),
  17 h.
- **Consignes** (quatre) : mesurer l'eau (`maintenance-done` `waterTest`) ; nourrir d'un seul clic
  avant la nuit (`ration-at-most` `FOOD_PER_DROP`) ; le soir (`night-rest-observed`, repos 0,5) ;
  la pleine nuit, fiche d'un néon ouverte (`night-rest-observed`, repos 1), la santé des néons
  restant d'au moins `SICK_HEALTH` dans les deux cas.
- **Condition** `night-rest-observed` (`rest` dans ]0, 1], `health` dans [0, 1]) : vraie quand le
  repos de nuit des poissons diurnes (`nightRest`, à l'intensité du jour de l'heure relevée)
  atteint `rest` et que la plus basse de leurs santés reste d'au moins `health`
  (`sim/scenario-night-rest.ts`, faits `ScenarioFacts.nightRest` et `diurnalHealth`). Sans poisson
  diurne, elle reste fausse ; un relevé non fini ne la rend jamais vraie.
- **Adaptations à la simulation** : l'ouverture de la fiche d'un animal n'est pas un fait de la
  simulation ; la consigne la demande et la condition lit la santé que la fiche affiche. Un
  traitement donné à un bac sans malade est refusé par la simulation (« aucun malade »,
  `sim/treatment.ts`) : le mauvais geste « traiter » ne change rien, et ne termine donc pas le
  scénario, sans condition « aucun traitement » à ajouter. Le validateur impose quatre consignes
  au moins : le repas du soir a été ajouté aux trois étapes de l'issue.
- **Le mauvais geste** (testé) : figer l'heure en plein jour laisse les consignes de nuit fausses ;
  chaque traitement (chaleur, sel, médicament) est refusé et laisse le scénario où il était.
- **Comportement vérifié dans la simulation** (testé) : en pleine nuit, les néons se tiennent plus
  bas que de jour ; les corydoras ne se reposent pas ; la santé des néons ne baisse pas entre
  17 h et la pleine nuit.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.nuitRepos.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `nuit-repos` (bac de
  départ nourri, horloge hors du monde).

## Lot 49 : « Un bac de transfert pour l'achat » (#1277, Dev, cycle 493)

Quatrième scénario de l'épopée v1.59 : l'acclimatation d'un animal qui change d'eau.

- **Ce que la simulation fait, et ne fait pas** : le choc d'un transfert n'est pas modélisé ;
  `transferFish` (`sim/tank-transfer.ts`) ne refuse qu'une eau hors de la plage tolérée de
  l'espèce. Les bacs posés de la pièce sont figés (ADR 0061, lot 2) : l'eau du bac de transfert
  (le bac posé par « Isoler en quarantaine », eau neuve à 24 °C et pH 7) ne bouge pas, et l'on ne
  règle que l'eau du bac affiché. Le scénario s'adapte : le bac affiché joue le bac du magasin, dont
  on amène l'eau vers celle du bac de transfert **avant** le transfert, comme on mêle peu à peu
  l'eau d'arrivée à celle du sachet. Le modèle de simulation, le rendu et la sauvegarde ne
  changent pas.
- **Bac de départ** : tropical mûr, huit néons et un platy (seul de son espèce), eau à 21,5 °C,
  chauffage réglé dessus, pH 7,4 : dans la plage tolérée des deux espèces, sans alerte de
  température.
- **Consignes** (quatre) : installer le bac de transfert et tester l'eau (`maintenance-done`
  `waterTest`) ; rapprocher l'eau, le platy encore au départ (`transfer-acclimated`, 1 °C et 0,2
  de pH : chauffage à 24 °C et deux doses de « pH − ») ; transférer (`animal-in-quarantine`) ;
  surveiller un jour de jeu (`quarantine-days-at-least`).
- **Condition** `transfer-acclimated` (`species` du catalogue, `temperature` dans ]0, 10] °C, `ph`
  dans ]0, 2]) : vraie quand un animal de l'espèce est encore dans le bac affiché et qu'un bac posé
  au moins a une eau à moins de ces écarts, sur le même bac (`sim/scenario-transfer.ts`, faits
  `ScenarioFacts.speciesHere` et `transferGaps`). Les comparaisons tolèrent 1e-9 : 7,4 moins deux doses de
  0,1 donnent 7,200000000000001. L'eau des bacs posés est lue sur la vue de la liste des bacs
  (`QuarantineEntry.water`, `QuarantineFacts.waters`, facultatifs), comme la quarantaine.
- **Le mauvais geste** (testé) : transférer tout de suite sort le platy du bac de départ ; la
  consigne d'acclimatation reste fausse, même l'eau rapprochée après coup, tant qu'il n'y est pas
  ramené. Régler le chauffage seul laisse l'écart de pH, la consigne reste fausse.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.bacTransfert.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `bac-transfert`.

## Lot 50 : « Le brouteur et la plante fragile » (#1278, Dev, cycle 494)

Cinquième scénario de l'épopée v1.59 : régler des algues sans abîmer une plante exigeante.

- **Ce que la simulation fait, et ne fait pas** : les brouteurs d'algues (`sim/grazing.ts` :
  néritine, otocinclus, ancistrus, crevette cerise) ne mangent aucune plante ; seuls le poisson
  rouge et le koï en grignotent (`sim/plant-grazing.ts`), absents du bac tropical. Le scénario
  s'adapte : le brouteur règle les algues sans toucher la plante, et c'est l'autre façon de les
  « régler », baisser la lampe, qui abîme la plante fragile. Une plante à fort besoin de lumière
  ne pousse plus à mi-lumière (4 h, minimum de la lampe) et dépérit en dessous
  (`plantLightResponse`) ; les algues déjà posées, elles, ne partent pas. Le modèle de simulation,
  le rendu et la sauvegarde ne changent pas.
- **Bac de départ** : tropical mûr, huit néons, toutes les plaques d'algues à 40 % (au-dessus de
  l'alerte à 25 %), nitrates à 10 mg/L (sous le seuil de pousse des algues : elles ne repoussent
  pas), et une ludwigia. Nouveau champ `ScenarioStartTank.fragilePlant` : l'espèce donnée à la
  première plante à tige du décor (même place, même graine). Il doit désigner une plante à tige,
  dans un bac où les plantes poussent et qui garde ses plantes (`invalidFragilePlant`) ; l'import
  JSON le lit (liste `plant-species`).
- **Consignes** (quatre) : test de l'eau (`maintenance-done` `waterTest`) ; un brouteur ajouté
  (`grazer-balance`, 1 brouteur, couverture 1, pousse 0) ; un jour de jeu
  (`days-elapsed-at-least`) ; algues à 15 % au plus et ludwigia poussée d'au moins 5 voxels
  (`grazer-balance`). Les deux plaques d'algues dures que la crevette et l'otocinclus laissent
  pèsent 10 % : chaque brouteur termine dans la séance (testé).
- **Condition** `grazer-balance` (`grazers` entier dans [1, `MAX_TOTAL_FISH`], `coverage` dans
  [0, 1], `growth` dans [0, 1 000] voxels) : vraie quand le bac compte au moins `grazers`
  brouteurs, une couverture d'algues au plus `coverage` et une plus basse pousse des plantes
  fragiles (plantes à tige à besoin `fort`) d'au moins `growth`. Sans plante fragile, la pousse
  vaut −1 et la condition est fausse. Faits `ScenarioFacts.grazers` et `fragileGrowth`
  (`sim/scenario-grazer-balance.ts`), sans champ ajouté au monde.
- **Le mauvais geste** (testé) : la lampe au minimum à la place du brouteur laisse les algues et
  la consigne d'ajout fausse ; brouteur et lampe au minimum, les algues partent mais la ludwigia
  ne pousse plus, la vérification reste fausse. Un néon de plus n'est pas un brouteur.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.brouteurPlante.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `brouteur-plante`.

## Lot 51 : « Le filtre qu'on ne rince pas au robinet » (#1287, Dev, cycle 497)

Premier scénario de l'épopée v1.60 « Classe : les machines et le rythme du bac » : rincer une
éponge encrassée sans perdre le filtre biologique.

- **Ce que la simulation fait, et ne fait pas** : l'encrassement de l'éponge
  (`WaterState.spongeDirt`) et la maturité du filtre (`water.filter`) existent et sont déjà
  relevés (`ScenarioFacts.spongeDirt`, `filterMaturity`). Le rinçage de la séance d'entretien
  remet l'éponge à zéro dans les deux eaux ; au robinet, il tue aussi la moitié des bactéries
  (`TAP_RINSE_LOSS`, approximation de jeu) et le filtre repart en maturation, plus de deux semaines
  de jeu pour revenir à 90 %. Le frottage de l'éponge n'est pas modélisé, et un changement d'eau
  ne touche pas l'éponge : les mauvais gestes jouables sont le robinet et l'absence de rinçage.
  Le modèle de simulation, le rendu et la sauvegarde ne changent pas.
- **Différence avec « Le filtre encrassé »** (#1149) : celui-ci suit l'eau qui s'épure une fois
  l'éponge rincée, et sa consigne `sponge-dirt-at-most` se coche aussi après un rinçage au
  robinet. Ici, la condition exige les deux à la fois.
- **Bac de départ** : tropical mûr (filtre à 100 %), huit néons, éponge encrassée à 80 %
  (au-dessus de l'alerte « Filtre encrassé », 50 %).
- **Consignes** (quatre) : test de l'eau (`maintenance-done` `waterTest`), l'alerte du tableau de
  bord donnant l'encrassement ; éponge rincée en douceur (`sponge-clean-bacteria-kept`, 10 % et
  90 %) ; un jour de jeu (`days-elapsed-at-least`) ; la même condition, vérifiée après ce jour.
- **Condition** `sponge-clean-bacteria-kept` (`dirt` dans [0, 1[, `maturity` dans ]0, 1]) :
  vraie quand l'éponge est encrassée à `dirt` au plus et que la maturité du filtre vaut au moins
  `maturity`. Un relevé non fini ne la rend jamais vraie. Rangée avec les conditions de soin
  (`sim/scenario-sponge-rinse.ts`, `careConditionMet`), sans fait ni champ ajouté.
- **Les mauvais gestes** (testé) : rincer au robinet (même suivi d'un rinçage dans l'eau du bac),
  changer toute l'eau sans rincer, ou ne rien faire, laissent la consigne de rinçage fausse
  pendant toute la séance.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.filtreRobinet.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `filtre-robinet`.

## Lot 52 : « La lampe et les algues » (#1288, Dev, cycle 498)

Deuxième scénario de l'épopée v1.60 : trouver une durée d'éclairage qui calme les algues sans
affamer une plante exigeante.

- **Ce que la simulation fait, et ne fait pas** : la durée d'éclairage (`WaterState.lighting`,
  réglage de 4 à 14 h) nourrit les algues au-delà de 10 h (`algaeGrowth`) ; une plante à fort
  besoin de lumière pousse à plein dès 8 h, ne pousse plus à 4 h et dépérit en dessous
  (`plantLightResponse`). Les algues déjà posées ne reculent pas quand la lampe baisse : elles
  cessent seulement de pousser, et seuls la raclette ou un brouteur les retirent. Le scénario fait
  donc racler les vitres après le réglage, puis vérifie qu'elles restent propres. La plante n'a
  pas de mesure de santé : on lit sa pousse (`fragileGrowth`, #1278). Le modèle de simulation, le
  rendu et la sauvegarde ne changent pas.
- **Condition** `lighting-balance` (`min` et `max` dans [0, 24] h, `min` ≤ `max`, `coverage` dans
  [0, 1], `growth` dans [0, `MAX_SAVED_PLANT_GROWTH`]) : vraie quand l'éclairage est dans
  [`min`, `max`] (bornes incluses), les vitres couvertes à `coverage` au plus et la plante fragile
  poussée d'au moins `growth` voxels. Un relevé non fini ne la rend jamais vraie. L'issue proposait
  `lighting-hours-between` (éclairage seul) : une plage seule ne vérifie ni les algues ni la
  plante, et la dernière consigne doit le faire ; la condition reprend donc la forme de
  `grazer-balance`, sous un nom qui dit l'équilibre. Rangée avec les conditions de soin
  (`sim/scenario-lighting-balance.ts`), sans fait ni champ ajouté.
- **Bac de départ** : tropical mûr, huit néons, lampe à 14 h (maximum du réglage), vitres à 40 %
  d'algues, nitrates à 10 mg/L (sous le seuil de pousse, 20 mg/L), une ludwigia
  (`fragilePlant`).
- **Consignes** (cinq) : test de l'eau ; éclairage entre 8 et 10 h (`lighting-balance`, sans seuil
  d'algues ni de pousse) ; vitres raclées à 15 % au plus (`algae-coverage-at-most`) ; un jour de
  jeu ; `lighting-balance` complète (8 à 10 h, 15 %, 5 voxels).
- **Les mauvais gestes** (testé) : éteindre la lampe ou la mettre à 4 h laisse la consigne
  d'éclairage fausse (la ludwigia ne pousse plus) ; racler sans baisser la lampe laisse les algues
  repousser ; régler puis éteindre la lampe laisse la vérification fausse ; 12 h reste au-dessus
  de la plage.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.lampeAlgues.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `lampe-algues`.

## Lot 53 : « Le distributeur qui part en week-end » (#1289, Dev, cycle 499)

Troisième scénario de l'épopée v1.60 : régler le distributeur automatique pour trois jours
d'absence sans surdoser.

- **Différence avec « Partir en vacances »** (#1176) : celui-ci pose le distributeur pour une
  semaine et teste l'eau au retour ; le nouveau porte sur le nombre de rations par jour et sur la
  réserve qui doit tenir, avec quatre rations comme mauvais geste.
- **Ce que la simulation fait, et ne fait pas** : le distributeur (`sim/auto-feeder.ts`) lâche une
  ration aux heures réglées (1 à 4 par jour) tant que sa réserve de 14 n'est pas vide ; les
  granulés non mangés pourrissent en ammoniaque (`sim/food-decay.ts` ; au pas fin, quatre
  rations par jour donnent plus d'ammoniaque que deux, testé). Le jeu ne lit pas la faim d'un
  poisson pour une consigne. Constaté au pas fin : dans le bac tropical par défaut, les rations
  lâchées au coin sous le distributeur ne sont pas trouvées par les poissons (faim moyenne au
  maximum en un jour de jeu, quelle que soit l'espèce essayée : néon, guppy, platy, molly),
  alors qu'une ration au centre est mangée. Défaut signalé à part (#1296), hors du
  périmètre de ce lot (aucun changement du modèle). Le scénario ne promet donc pas que les
  poissons mangent : la dernière consigne lit le réglage et la réserve. Le modèle de
  simulation, le rendu et la sauvegarde ne changent pas.
- **Condition** `feeder-rations-at-most` (`rations` entier dans [1, 3], `stock` entier dans
  [1, 14]) : vraie quand un distributeur est posé (au moins une ration par jour), réglé sur
  `rations` rations par jour au plus, avec au moins `stock` rations en réserve. Sans distributeur,
  jamais (le bac de départ n'en a pas, la consigne n'est donc pas vraie au départ). Deux faits
  ajoutés à `ScenarioFacts` (`feederRations`, `feederStock`, `feederRationsFacts`), lus sur
  `World.feeder`, sans champ ajouté au monde. Rangée avec les conditions de soin
  (`sim/scenario-feeder-rations.ts`).
- **Bac de départ** : tropical mûr, huit néons et quatre platys, aucun distributeur.
- **Consignes** (quatre) : poser le distributeur (`feeder-installed-and-filled`) ; une ou deux
  rations par jour (`feeder-rations-at-most`, réserve 1 au moins) ; trois jours de jeu ;
  `feeder-rations-at-most` avec 6 rations en réserve au moins (trois jours de plus au réglage
  conseillé). Le bouton « Poser un distributeur » règle une ration par jour : les deux premières
  consignes se cochent ensemble, et la seconde ne fait que refuser un réglage à trois ou quatre
  rations fait dès la pose.
- **Les mauvais gestes** (testé) : posé puis réglé sur quatre rations, ou sur deux puis quatre,
  la vérification reste fausse (réserve à 1 ou 2, réglage au-dessus) ; trois rations aussi.
  Remplir la réserve ne rattrape pas un réglage à quatre.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés
  `scenario.distributeurWeekEnd.*`), indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte
  `distributeur-week-end`.

## Lot 54 : « L'eau dure et les poissons d'eau douce » (#1290, Dev, cycle 500)

Quatrième scénario de l'épopée v1.60 : lire la dureté de l'eau avant d'acheter et choisir
l'espèce dont la plage de dureté couvre l'eau, plutôt que de corriger l'eau.

- **Différence avec « Une roche qui change l'eau »** (#1190) : celui-ci fait durcir l'eau par une
  roche calcaire ; ici l'eau est dure dès le départ, et le geste est le choix de l'espèce.
- **Ce que la simulation fait, et ne fait pas** : la dureté (`sim/water-hardness.ts`, ADR 0113)
  est celle de l'eau du robinet de l'environnement, ou celle écrite dans l'eau (`WaterState.gh`,
  `kh`) ; elle ne dérive pas et n'agit ni sur la santé ni sur le pH. Chaque espèce a une plage de
  dureté sur sa fiche (`speciesSheet(id).hardness`, GH en eau douce, KH en eau de mer). Le
  scénario ne promet donc pas qu'un néon dépérit en eau dure : la vérification compare des
  plages.
- **Adaptation** : l'eau du robinet du bac tropical (GH 10) est dans la plage du néon (1 à 12),
  du corydoras (0 à 12) et du platy (10 à 25) : elle ne départage pas les espèces. Le bac de
  départ reçoit donc une dureté choisie, par deux champs facultatifs ajoutés au bac de départ
  (`ScenarioStartTank.gh`, `kh`, bornés à [0, 400] comme `isHardness`, acceptés par l'import
  JSON) et écrits dans les champs de dureté existants de l'eau. Ni le monde, ni la simulation, ni
  le format de sauvegarde ne changent. Un changement d'eau ramène la dureté vers celle du
  robinet ; à moitié d'eau changée, 14 °dGH, le platy reste dans sa plage et le néon dehors
  (testé).
- **Condition** `hardness-compatible-species` (`count` entier dans [1, `MAX_TOTAL_FISH`]) : vraie
  quand le bac compte au moins `count` animaux dans la plage de dureté de leur fiche et aucun
  hors de sa plage. Deux faits ajoutés à `ScenarioFacts` (`hardnessFit`, `hardnessMisfit`,
  `hardnessFacts`), lus sur les animaux et sur `waterHardness`. Rangée avec les conditions de soin
  (`sim/scenario-hardness.ts`), ses bornes dans `COUNT_BOUNDS`.
- **Bac de départ** : tropical mûr, sans animaux, 18 °dGH et 10 °dKH (approximation de jeu).
- **Consignes** (quatre) : test de l'eau (`maintenance-done`, kit « Dureté ») ; trois animaux
  adaptés (`hardness-compatible-species`, trois : le groupe minimal de la fiche du platy) ; un jour
  de jeu ; la même condition. La lecture des fiches du wiki n'a pas de condition propre : le jeu
  ne garde pas trace d'une fiche ouverte ; elle est dans le texte de la deuxième consigne.
- **Les mauvais gestes** (testé) : des néons ou des corydoras laissent la deuxième consigne
  fausse, même après un jour ; un seul néon avec les platys aussi ; un corydoras ajouté pendant
  l'attente laisse la vérification fausse jusqu'à son retrait.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.eauDure.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `eau-dure`.

## Lot 55 : « Les plantes qui boivent les nitrates » (#1291, Dev, cycle 501)

Cinquième scénario de l'épopée v1.60 : choisir des plantes qui prennent l'azote avant les
algues, et voir les nitrates baisser sans que les algues s'étendent.

- **Différence avec « Les plantes et les nitrates »** (#1118) : celui-ci montre que des plantes,
  quelles qu'elles soient, font baisser les nitrates ; ici le type de plante est le geste, et les
  algues le témoin.
- **Ce que la simulation fait, et ne fait pas** : les plantes absorbent l'azote selon leur masse
  et leur type (`sim/plant-uptake.ts`, ADR 0175 : flottante 406, rapide 125, lente 31,25 mg N/m²/j) ;
  les plantes rapides et flottantes freinent en plus la pousse des algues
  (`sim/algae-competition.ts`, ADR 0197). Les algues poussent au-dessus de 20 mg/L de nitrates
  (`ALGAE_NITRATE_LIMIT`) ou de 10 h de lumière. Elles ne reculent jamais d'elles-mêmes : seuls
  la raclette et les brouteurs les retirent.
- **Adaptation** : « vérifier que les nitrates et les algues baissent » devient « les nitrates
  passent sous le seuil des algues et les vitres restent sous 20 % », lus sur le même relevé.
  Dix radeaux de salvinia terminent le scénario en cinq jours de jeu ; dix grandes plantes
  (égéria) ne suffisent pas en sept jours ; le texte conseille donc la salvinia.
- **Condition** `nitrate-algae-at-most` (`nitrate` dans [0, `MAX_CONCENTRATIONS.nitrate`[,
  `coverage` dans [0, 1]) : vraie quand les nitrates et la couverture des algues sont sous leur
  seuil en même temps. `compound-at-most` puis `algae-coverage-at-most` en deux consignes se
  cocheraient à des moments différents. Aucun fait ajouté (`compounds.nitrate`, `algaeCoverage`
  existent) ; rangée avec les conditions de soin (`sim/scenario-nitrate-algae.ts`).
- **Bac de départ** : tropical mûr, sans plantes (`withoutPlants`), six néons, nitrates à 24 mg/L,
  algues à 10 % (approximation de jeu). Aucun champ de départ ajouté.
- **Consignes** (quatre) : test de l'eau ; dix plantes posées (`plants-at-least`) ; trois jours de
  jeu depuis le départ ; `nitrate-algae-at-most` à 20 mg/L et 20 %.
- **Le mauvais geste** (testé) : douze touffes (cryptocoryne, plante lente) cochent « planter »
  mais pas la vérification en sept jours : les nitrates montent, les algues dépassent l'alerte
  « prolifération ». Sans plante, les algues dépassent 20 % en trois jours.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés
  `scenario.plantesBoiventNitrates.*`), indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte
  `plantes-boivent-nitrates`.

## Lot 56 : « Le banc qui se sent seul » (#1302, Dev, cycle 504)

Premier scénario de l'épopée v1.61 « Classe : qui vit avec qui » : deux néons ne sont pas un
banc ; on lit le groupe minimal sur la fiche et on complète le groupe.

- **Ce que la simulation fait, et ne fait pas** : le groupe minimal de la fiche
  (`speciesSheet(id).minGroup`) n'agit ni sur la santé (`sim/wellbeing.ts`), ni sur l'humeur
  (`sim/mood.ts`), ni sur la nage (`sim/flocking.ts`) ; seul l'avertissement « Groupe trop petit »
  à l'ajout le lit (`sim/add-warnings.ts`).
- **Adaptation** : « relever le bien-être » devient « vérifier que chaque banc est complet » ; la
  condition compare les effectifs du bac aux fiches, elle ne promet pas qu'un néon seul dépérit.
  Aucun champ ajouté au monde ni au bac de départ.
- **Condition** `school-complete` (`count` entier dans [1, `GROUP_SPECIES.length`]) : vraie quand
  au moins `count` espèces de groupe (fiche à deux individus au moins) atteignent leur groupe
  minimal et qu'aucune n'est en dessous. Faits `schoolsComplete` et `schoolsShort`, lus sur les
  animaux du bac, jeunes compris ; rangée avec les conditions de soin (`sim/scenario-school.ts`).
  Aucune condition existante ne convenait : `animals-at-least` compte tous les animaux, toutes
  espèces confondues.
- **Bac de départ** : tropical mûr, deux néons (groupe minimal 6, approximation de jeu).
- **Consignes** (quatre) : nourrir et compter (`fed`) ; `school-complete` à 1 ; un jour de jeu ;
  `school-complete` à 1.
- **Le mauvais geste** (testé) : un néon de plus, un ancistrus ou six platys laissent le banc de
  néons trop petit ; retirer les deux néons ne laisse aucun banc. Un banc trop petit d'une autre
  espèce ajouté plus tard bloque la vérification jusqu'à ce qu'il soit complété.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.bancSeul.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `banc-seul`.

## Lot 57 : « Qui mange qui » (#1303, Dev, cycle 505)

Deuxième scénario de l'épopée v1.61 « Classe : qui vit avec qui » : lire l'avertissement d'ajout
et la ligne « À éviter avec » de la fiche avant d'acheter, renoncer au prédateur et choisir des
voisins compatibles.

- **Ce que la simulation fait, et ne fait pas** : aucune proie n'est mangée. La compatibilité
  (`sim/compatibility.ts`) ne nourrit que l'avertissement d'ajout (`sim/add-warnings.ts`), la ligne
  « À éviter avec » des fiches, les alertes du tableau de bord et l'écart entre nageurs rivaux
  (`enforceRivalDistance`). Aucune perte n'est exigée ni promise.
- **Adaptation** : la koï et l'axolotl, seuls de tempérament `predateur`, vivent en eau froide et
  n'apparaissent pas dans le panneau du bac tropical. Les seules paires prédateur et proie du bac
  tropical viennent de `EXTRA_PREDATORS` : le xipho et le molly mangent la crevette cerise. Le bac
  de départ porte donc un banc de néons et une colonie de crevettes cerises ; le prédateur proposé
  est le xipho. Aucun champ ajouté au monde ni au bac de départ.
- **Condition** `neighbours-compatible` (`count` entier dans [1, `SPECIES_IDS.length`]) : vraie
  quand au moins `count` espèces sont présentes et qu'aucune paire n'est déconseillée
  (`compatibility`, toutes raisons). Plus large que `no-predator-with-prey` proposé par l'issue :
  deux territoriaux ou un poisson d'eau froide laisseraient sinon la consigne vraie alors que le
  wiki les avertit. Faits `speciesPresent`, `incompatiblePairs` et `predatorPairs` (pour les tests),
  lus sur les animaux du bac ; rangée avec les conditions de soin (`sim/scenario-neighbours.ts`).
  `animals-at-least` ne convenait pas : il ne voit pas les paires.
- **Bac de départ** : tropical mûr, six néons et six crevettes cerises (groupes minimaux des
  fiches), compatibles entre eux.
- **Consignes** (quatre) : nourrir et observer qui vit où (`fed`) ; `neighbours-compatible` à 3 ;
  un jour de jeu ; `neighbours-compatible` à 3. À 1 ou 2, la condition serait vraie dès le départ
  (refusée par la validation, testé à l'import).
- **Le mauvais geste** (testé) : trois xiphos ou trois mollys laissent la consigne fausse, même
  après un jour, et aucune crevette ne disparaît ; xiphos puis platys bloquent jusqu'au retrait
  des xiphos ; un gourami miel ajouté après un gourami nain bloque la vérification. Retirer les
  crevettes ne suffit pas : il faut une troisième espèce.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.quiMangeQui.*`),
  indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `qui-mange-qui`.
- **Précisé au cycle 547** (#1312) : `neighbours-compatible` compte les espèces, pas les individus.
  Le texte de `choose` ne demande donc plus trois poissons : il dit que la consigne se coche dès
  le premier animal compatible, puis renvoie au groupe conseillé par la fiche. Les espèces de
  départ ne sont pas exigées, et c'est voulu : retirer les crevettes pour loger un xipho avec une
  troisième espèce compatible donne un bac sans paire déconseillée, ce que le scénario enseigne à
  vérifier. Une condition de plus aurait refusé un bac juste (testé).

## Lot 58 : « Chacun son régime » (#1304, Dev, cycle 506)

Troisième scénario de l'épopée v1.61 « Classe : qui vit avec qui » : lire le régime sur la fiche,
choisir une nourriture adaptée et voir une carence alimentaire se résorber.

- **Ce que la simulation fait** (`sim/food-deficiency.ts`, ADR 0196, inchangé) : chaque granulé
  animal mangé par un herbivore ajoute `DEFICIENCY_STEP` (0,2) à sa carence ; chaque granulé
  végétal ou mixte (paillettes, granulés) en retire autant. La carence fait souffrir à partir de
  `DEFICIENCY_THRESHOLD` (0,5). Les paillettes ne donnent jamais de carence : aucun texte ne le
  dit.
- **Bac de départ** : tropical mûr, six otocinclus (groupe minimal de la fiche), seuls, pour
  qu'aucun nageur rapide ne prenne les pastilles (#1308). Nouveau champ de départ
  `herbivoreDeficiency` (réel dans [0, 1], import JSON validé) : chaque herbivore part à
  `3 × DEFICIENCY_STEP` (0,6), trois granulés de proies congelées. Le champ `deficiency` existait
  déjà dans le monde et la sauvegarde : aucun format ne change.
- **Condition** `deficiency-at-most` (`deficiency` dans [0, 1[ ; à 1, toute carence la
  remplirait) : vraie quand le bac compte au moins un herbivore (régime de la fiche) et que la
  carence **la plus forte** parmi eux est au seuil au plus. Faits `herbivores` et
  `worstDeficiency` (`sim/scenario-deficiency.ts`) ; une carence non finie reste le relevé et ne
  remplit jamais la condition.
- **Consignes** (quatre) : nourrir (`fed`) après avoir lu le régime et choisi une nourriture
  végétale ; `deficiency-at-most` 0,45 (`DEFICIENCY_THRESHOLD − DEFICIENCY_STEP / 4` : plus aucun
  ne souffre ; 0,4 aurait échoué sur 0,6 − 0,2 = 0,4000000000000001) ; deux jours de jeu ;
  `deficiency-at-most` 0,3 (`DEFICIENCY_RELIEVED`, seuil moins un pas).
- **Vérifié au pas fin** : deux repas par jour de jeu, deux dépôts de pastilles au centre à
  chacun, terminent le scénario en moins de quatre jours de jeu (la séance de 20 min à ×4). Un
  seul repas par jour, même de trois ou quatre dépôts, laissait au moins un otocinclus au-dessus
  de 0,3 après trois jours (essais au pas fin, graine du scénario) : un poisson ne mange que s'il
  a faim et un granulé non mangé se décompose. Des proies au même rythme font monter la carence et
  bloquent à la deuxième consigne.
- **Limite** : la condition n'a pas de mémoire des individus (comme #1220) ; remplacer tout le
  groupe par des otocinclus neufs la remplirait. Retirer les herbivores, ou en ajouter un sain à
  côté des carencés, ne la remplit pas (testé). La carence n'a pas d'affichage chiffré dans
  l'interface : l'élève la voit à la nage et aux couleurs, et à la consigne cochée.
- **Code** : l'état de départ des animaux (malades, alevins, carence) sort de
  `sim/classroom-scenario.ts` vers `sim/scenario-start-animals.ts`, pour la limite de taille des
  fichiers ; même ordre, empreintes inchangées.
- **Textes** : catalogue `catalog-scenario-products-{fr,en}.ts` (clés `scenario.chacunSonRegime.*`,
  `scenario.condition.deficiencyAtMost`), indices dans `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte `chacun-son-regime`.
- **Précisé au cycle 547** (#1316) : textes seulement. La première consigne reste `fed` et dit
  qu'elle se coche avec n'importe quelle nourriture ; c'est la deuxième qui juge le choix. Les
  repas renvoient au bouton « Nourrir » ou à la touche G (dépôt au centre), plus à un clic près
  des otocinclus. Sonde au pas fin, deux dépôts au centre matin et soir : pastilles, spiruline,
  légumes et granulés coulants terminent à 2 400 s de jeu ; les paillettes à 6 060 s, au-delà de
  la séance (4 800 s à ×4), accepté et dit dans l'indice (« plus lentement ») ; les granulés
  flottants laissent la deuxième consigne fausse après 14 400 s (aucun texte ne les conseille).

## Lot 59 : « Les poissons rouges à l'étroit » (#1306, Dev, cycle 507)

Quatrième scénario de l'épopée v1.61 « Classe : qui vit avec qui » : lire la taille adulte et le
volume conseillé sur la fiche, constater un bac surpeuplé et l'agrandir.

- **Ce que la simulation fait** (`sim/tank-capacity.ts`, ADR 0171 et 0172, inchangé) : la
  capacité compte chaque animal à sa taille adulte, quel que soit son âge, sur le volume d'eau
  réel (décor déduit). Un poisson rouge demande 100 L pour le premier et 50 L par adulte en plus
  (OATA). La croissance (`sim/fish-growth.ts`) ne change que le rendu : l'issue a été recadrée en
  ce sens, aucun texte ne parle d'un poisson qui grandit dans le bac pendant la séance.
- **Bac de départ** : eau froide par défaut (1 m × 45 cm × 45 cm), filtre mûr, trois poissons
  rouges : 200 L demandés pour environ 154 L d'eau réelle, occupation 130 %. Aucun champ de
  départ ajouté.
- **Condition** `capacity-respected-with-animals` (`species` du catalogue, `count` entier dans
  [1, `MAX_TOTAL_FISH`] ; à 0, vider le bac la remplirait) : vraie quand l'occupation
  (`capacityStatus`, celle de la ligne de capacité) est à 100 % au plus **et** que le bac compte
  au moins `count` animaux de `species`. Retirer des poissons ne la remplit donc pas ; « Trop de
  poissons » (#1118) traite déjà ce geste. L'occupation est lue même en mode décor. Faits
  `capacityOccupation` et `speciesCounts` (`sim/scenario-capacity.ts`).
- **Performance** : le volume réel construit les voxels du décor (0,4 ms mesurées) et les relevés
  d'un scénario sont pris à chaque pas affiché. Il est gardé par tableau de décor dans une
  `WeakMap`, avec l'environnement, les dimensions et le nombre d'obstacles pour clé : le décor
  n'est jamais modifié en place (l'édition et le réglage des dimensions remplacent le tableau).
- **Consignes** (quatre) : nourrir (`fed`) en lisant la fiche et la ligne de capacité ; agrandir
  (`capacity-respected-with-animals`, rouge, 3), 150 cm de long conseillés (231 L, 87 %) ; tester
  l'eau (`maintenance-done`) ; relever la capacité (même condition).
- **Mesures** (testées) : 1,2 × 0,5 × 0,4 m donne 185 L (108 %, consigne fausse) ; 1,3 × 0,45 ×
  0,45 m tombe à 99,9 %, trop juste pour être conseillé.
- **Textes** : nouveau fichier de clés `scenario-texts-cohabitation.ts` (`scenario-texts-products.ts`
  atteignait la limite de taille), catalogue `catalog-scenario-products-{fr,en}.ts` (clés
  `scenario.poissonsRougesEtroit.*`, `scenario.condition.capacityRespected`), indices dans
  `catalog-scenario-hints-{fr,en}.ts`.
- **Empreintes** : celles des bacs existants inchangées ; nouvelle empreinte
  `poissons-rouges-etroit`.
