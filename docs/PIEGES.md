# Pièges connus

Base de connaissances de l'équipe. **À lire avant de coder ; à compléter** dès qu'un piège
coûte du temps (symptôme, cause, solution, date). Une entrée par piège, la plus récente en
haut de sa section.

## Environnement des agents

- **Identité Git à régler avant tout commit, y compris celui de l'outil d'état** (cycles 46,
  61, 510, 551 et 552, #178, #1409) : l'environnement configure un auteur global qui n'est pas
  Mathis, et la CI (job `messages`) ne le voit pas. Le premier commit d'une session est celui de
  `etat.mjs phase <rôle> en-cours`, sur `equipe` : `7f418f3b` et `fefdac75` sont partis sous un
  autre nom, avant que l'identité soit réglée. Tous les rôles, dès l'arrivée dans le clone,
  avant `etat.mjs` :

  ```bash
  git config user.name "Mathis BENSACQ"
  git config user.email "126905623+Mbensacq@users.noreply.github.com"
  ```

  Le worktree `../equipe` partage ce réglage. Contrôle avant de pousser :
  `git log origin/main..HEAD --format='%an <%ae> | %cn <%ce>'`. Un commit mal attribué déjà
  poussé sur une branche partagée n'est pas réécrit : le signaler dans la note de phase ; sur
  une branche `cycle/…`, le corriger avant la fusion. (2026-12-26)

- **La couverture v8 quintuple la durée des simulations longues** (cycle 522, #1313) : même
  spec en local, `world-feeder-eaufroide.spec.ts` passe de 1,5 s de tests sans couverture à
  7,7 s avec (v8), 6,3 s avec istanbul (plus 8 s d'instrumentation : pas mieux) ;
  `coverageInclude` limité à `src/app/sim` n'y change rien (v8 compte tout le code exécuté).
  Sur la CI de `2485b3e1`, le job unitaire a été annulé à 20 min avec 3 180 s de tests, dont
  2 550 s dans 40 fichiers de plus de 20 s. Remède : `npm run test:coverage` lance
  `scripts/tests-couverture.mjs`, deux passes : couverture sans les specs de `SANS_COUVERTURE`
  (simulations de plusieurs jours, scénarios, empreintes), puis ces specs seules sans
  couverture. Toutes les specs tournent une fois. Avant d'ajouter une spec à la liste, vérifier
  que la couverture de `src/app/sim` ne baisse pas (ligne `src/app/sim` du rapport texte de
  la CI) : `world`, `water`, `save`, `disease`, `mortality`, `behaviors`, `flocking`, `frog`,
  `eggs` couvrent seules des lignes de `sim/` (mesure du cycle 522 : 98,82 % au lieu de 99,68
  si on les retire aussi), `tank-resize`, `food-families` et `classroom-scenarios-alevins`
  aussi (99,53 %) ; les tests purs d'une spec lourde (hochement de `air-gulp.ts`) passent dans
  une spec à part (`air-gulp-nod.spec.ts`). Mesure locale d'une sélection, 10 à 20 min sur deux cœurs : `ng test`
  avec `--coverage`, `--coverage-include='src/app/sim/**'`, `--include` des specs de `sim/`
  et un `--exclude=<spec>` par spec écartée. (2026-12-23)
- **Trouver les lignes que chaque spec couvre seule, pour la sortir de la couverture** (cycle 558,
  #1350) : inutile de relancer la suite entière à chaque essai. Mesurer une fois les specs légères
  de `sim/` ensemble (3 min 30 s), puis chaque spec lourde seule (65 specs, 15 min sur deux cœurs) :
  `npx vitest run --globals --maxWorkers=1 --config vitest.mutation.config.ts --coverage
--coverage.reporter=json --coverage.reportsDirectory=<dossier> <spec>`, et comparer les
  `coverage-final.json` : une ligne absente de la base et des autres specs est couverte par elle
  seule. Le temps d'une spec de module tient presque toujours dans un à neuf tests, et ses lignes
  propres dans les tests courts : les tests longs vont dans `<module>-simulation-longue.spec.ts`
  (toujours dans `SANS_COUVERTURE`, test de `scripts/tests-couverture.test.mjs`), le reste garde sa
  couverture. Une spec d'espèce ou de scénario sans ligne propre y va entière ; la spec propre d'un
  module reste couverte. (2026-12-27)
- **Test à 42 s pour un délai de 60 s : rouge au hasard des runners** (cycle 585) :
  `diffuser.spec.ts` (cycle 584), 112 s avec couverture sur `main`, a dépassé son délai (61,4 s) sur
  une PR qui ne touchait pas à la simulation. Ses simulations de 12 min sont passées dans
  `diffuser-simulation-longue.spec.ts` (`SANS_COUVERTURE`), sans allonger le délai. Une spec
  neuve qui simule plus de quelques minutes naît sous ce suffixe. (2026-12-31)
- **`createAquariumScene` a aussi des empreintes** (cycle 585, #1460) :
  `render/aquarium-scene.caracterisation.spec.ts` fige couleurs et positions des sommets par
  environnement, **pas les normales** (constaté au cycle 588, #1464 : elles changent l'éclairage
  sans changer l'empreinte ; les tester à part). Après un changement de rendu voulu, lancer tout `src/app/render/*.spec.ts`
  (32 s) avant de pousser, et vérifier que seul l'environnement visé change. (2026-12-31)
- **Une nouvelle spec de simulation longue oubliée hors de `SANS_COUVERTURE`** (cycle 528,
  #1358) : `world-feeder-graine-2` et `-3` (#1332), créées après la liste, prenaient 218 s
  chacune avec couverture, un seul test chacune : deux des trois processus du runner occupés
  plus de 3 min, et le job unitaire de `main` annulé à 20 min. Classer le journal du job par
  durée de fichier (`✓ … spec.ts (N tests) Nms`) trouve ces specs en une commande. Toute spec
  `sim/world-feeder*.spec.ts` doit maintenant être dans la liste (test de
  `scripts/tests-couverture.test.mjs`) ; pour une autre simulation de plusieurs jours, l'y
  ajouter à la création. Avant, vérifier qu'une spec couverte atteint encore ses lignes : sans
  les graines 2 et 3, `src/app/sim` tombait de 99,68 à 99,63 % (`dailyPellets`,
  `feederRation`, lâcher de `dropFeederRations`), d'où `feeder-ration.spec.ts`, tests courts
  sortis de `world-feeder.spec.ts`. (2026-12-23)
- **Poisson-clown coincé nez contre un corail : deux virages qui s'annulent** (cycle 529,
  #1356) : au récif de graine 25, les clowns revenant vers leur anémone, cachée derrière un
  corail, restaient des jours à la même place (vitesse non nulle, position figée, faim à 1,00).
  L'évitement les tournait du côté du virage en cours (`deflect`, `side`), le retour vers
  l'anémone de l'autre : cap figé face à l'obstacle. Le retour (`isLeashReturn`) contourne
  maintenant du côté de l'anémone. **Ne pas l'étendre à la nourriture** : essayé, un clown de
  la graine 5 ne mangeait plus rien. Sonder une faim figée : position et `yaw` pas à pas, puis
  les forces de paroi et d'obstacle séparées (sonde temporaire dans `avoidanceInPlace`).
  (2026-12-24)
- **Bloc collé à la vitre : l'évitement pousse vers la vitre** (cycle 530, #1356) : la
  prospection d'un poisson nez contre la face d'une boîte va jusque dans la boîte ; la normale
  retenue est celle de la face la plus proche du bout (`boxDistance`), ici la face collée à la
  vitre (x = 0,705). Force d'obstacle (+1, 0, 0), force de paroi (−0,4, 0, 0) : un clown de la
  graine 25 du récif restait des jours sur place, cap oscillant de 0,025 rad (`sim/novelty.ts`
  n'y était pour rien : les clowns ne sont pas curieux). Corrigé pour le seul retour vers
  l'anémone (`obstaclePush`, `sim/swim-steering.ts`) : au contact, la face touchée. Le défaut
  reste pour les autres nages (changer `obstacleAvoidance` changerait toutes les empreintes) :
  y penser devant un poisson figé contre un bloc. (2026-12-24)
- **Part pourrie de la première ration d'un bac neuf : pas un indicateur** (cycle 529, #1336) :
  mesurer la ration seule (horloge à 6 ou 7 h, quatre heures de jeu) coûte 2 s par graine,
  mais dépend de la faim de départ : 1 à 4 pourris sur 45 jusqu'à 10 h, 9 à 27 jusqu'à 13 h
  selon l'heure de mise en eau, des granulés encore présents à la fin. Pour une moyenne de
  graines, il faut les trois jours ou une autre mesure. (2026-12-24)
- **Moyenne de graines et processus du job unitaire** (cycle 532, #1336) : avec `isolate: false`,
  le cache des simulations (`testing/feeder-run.ts`) ne se partage qu'entre fichiers d'un même
  processus. Une moyenne sur six graines dans un fichier enchaîne six simulations dans un seul
  processus (deux jours au pas fin : 35 s chacune en local) ; une moyenne qui réutiliserait les
  graines 1 à 3 des autres fichiers les recalculerait. D'où une moyenne de trois graines par
  fichier. **Suite (cycle 533, #1368)** : les deux moyennes (graines 4 à 9) ajoutaient 12 jours
  simulés et 1 min 15 au job unitaire. Les graines 1 à 3 sont maintenant toutes dans
  `world-feeder.spec.ts`, et leur moyenne lit les deux premières rations de leurs simulations
  de trois jours (`dayEndDropped`, `dayEndRotten` de `feederRun`, identiques au granulé près à
  une simulation de deux jours) : moyennes 1 à 3 et 4 à 6, `-7-9` retiré. Avant d'ajouter une
  simulation pour un test, chercher si un relevé d'une simulation existante du même fichier
  ne suffit pas. Mesure à la même occasion : par graine, la part
  pourrie de `main` (2,1 à 23,7 % sur deux rations) recouvre celle d'avant #1308 (15,6 à 31,5 %) ;
  trois graines ensemble, plus (13,7 à 15,3 % contre 21,2 à 23,4 %). Mise en eau à 8 h pour
  avancer la première ration : aucune différence entre les deux comportements, première ration
  pourrie à plus de la moitié faute de faim. (2026-12-24)
- **Job unitaire de la CI au bord de ses 20 min : ~2 000 s de tests sur trois processus**
  (cycle 509, #1313) : l'étape « tests unitaires avec couverture » passait de 9 à 17 min 42 s
  (job annulé sur `bb88334`). Le journal du runner (`tests 2012.91s` pour 786 s de mur) montre
  la somme répartie sur `nombre de cœurs - 1` processus, le défaut de Vitest (trois sur le
  runner à quatre cœurs), et quelques tests qui simulaient plusieurs fois la même chose.
  **Fausse piste : un processus par cœur.** `maxWorkers: '100%'` (fichier passé par l'option
  `runnerConfig` du constructeur dans `angular.json`, qui s'applique bien) a donné 652 s de mur
  à la première exécution, puis 874 s à la seconde, avec un test à 65 s pour un délai de 60 s :
  la somme des durées enfle (2 239 puis 3 056 s), le gain n'est pas fiable et les délais en
  souffrent. Retiré. Fait : les quatre « bac par défaut, 10 minutes, aucun cas » de `disease`,
  `velvet`, `dropsy`, `fin-rot` regroupés dans `default-tank-diseases.spec.ts` (une simulation
  partagée par `beforeAll`) ; `world-feeder` ramené à deux jours au pas fin ; 12 néons au lieu
  de 24 dans « eau chargée longtemps » (`dropsy`) ; délai de « Chacun son régime » à 180 s
  (31 à 65 s en CI). Trouver les fichiers lourds sans relancer 20 min en local : le journal du
  job (`gh api repos/<dépôt>/actions/jobs/<id>/logs`) donne la durée de chaque fichier et des
  tests de plus de 300 ms. En local (2 cœurs, un seul processus), `ng test` complet avec
  couverture dépasse 40 min : mesurer par fichier avec
  `npx vitest run --globals --maxWorkers=1 --reporter=json` (specs de `sim/`). **Deuxième
  fausse piste (cycle 510) : environnement `node` pour `sim/`.** Le constructeur interdit
  `test.projects` et Vitest 4 n'a plus `environmentMatchGlobs`, mais Vitest lit bien la ligne
  `// @vitest-environment node` dans la source de chaque spec. Localement, sans couverture,
  60 petites specs passent de 36 à 28 s ; avec couverture, aucun gain (104 s des deux côtés).
  En CI, pire : 966 s de mur au lieu de 786 s, préparation 98 s au lieu de 3 s, imports 73 s au
  lieu de 24 s : avec `isolate: false` (imposé par `ng test`), deux environnements dans les
  mêmes processus font rejouer la préparation à chaque changement. Retiré. Piste restante, la
  plus forte : la couverture v8 triple localement la durée des specs de `sim/` (38 s sans,
  104 s avec, mêmes 60 fichiers) ; la CI lance `npm run test:coverage`. Aussi : tests au pas
  fin des scénarios de classe (`distributeur-week-end` 70 s, `chacun-son-regime` 46 s). Avant
  d'ajouter un test lourd, chercher si un autre fichier ne simule pas déjà le même monde. (2026-12-21)
- **Même code, durée du job unitaire du simple au double selon le runner** (cycle 515, PR
  #1335) : `c1a1f2e3` a passé ses tests en 569 s de mur (`tests 1534.94s`), puis `7045e7f`, qui
  ne changeait qu'une constante de test, a été annulé deux fois à 20 min (somme des fichiers
  3 053 s ; `air-gulp.spec.ts` 68 puis 120 s, `non-regression.spec.ts` 254 s). `main` lui-même
  prenait 18 min 30 s au même moment. Avant de chercher une régression, comparer la somme
  `tests …s` du journal à celle d'une exécution antérieure du même code : si tous les fichiers
  ralentissent ensemble, c'est le runner. Le délai de 20 min du job (`.github/workflows/ci.yml`,
  zone protégée) n'a presque plus de marge sur `main`. (2026-12-22)
- **`world-feeder.spec.ts` dépasse son délai de 180 s en CI** (cycle 505, PR #1311) : le test
  « pas fin, bac tropical par défaut, une ration par jour : faim moyenne sous 0,8 trois jours »
  (#1296, `FINE_STEP_TEST_MS`) a pris 192 s sur le runner et fait échouer le job unitaire, alors
  qu'il passe en local et sur `main` (job unitaire de 20 min). Les tests ajoutés par la PR
  duraient moins de 0,3 s chacun : charge du runner, pas régression. Relancer la CI une fois ;
  s'il recommence, raccourcir ce test (moins de jours au pas fin) dans un lot de dette plutôt
  que d'allonger le délai sans fin. (2026-12-21) Fait au cycle 509 (#1313) : deux jours.
- **`npx vitest run --globals` ne vérifie pas les types** (cycle 504, #1302) : un champ ajouté à
  `ScenarioFacts` passait les 5 942 tests de `src/app/sim` sous Vitest seul, mais `ng test`
  refusait la compilation : `classroom-scenario.spec.ts` (« tout rempli d'un coup ») écrit un
  `ScenarioFacts` complet, champ par champ. Après un ajout de fait, compléter ce littéral et
  lancer `ng test` (ou `npx tsc -p tsconfig.spec.json --noEmit`) avant de pousser. (2026-12-20)
- **Nouveau fichier e2e d'un scénario : le nom peut déjà exister** (cycle 501, #1291) : le
  scénario « Les plantes qui boivent les nitrates » allait s'écrire dans
  `e2e/scenario-plantes-nitrates.spec.ts`, qui porte déjà « Les plantes et les nitrates » (#1131) ;
  `git status` l'a montré en `M` au lieu de `??`. Vérifier `ls e2e | grep <mot>` avant de créer
  un fichier, et nommer l'e2e d'après l'identifiant complet du scénario
  (`scenario-plantes-boivent-nitrates.spec.ts`). (2026-12-20)
- **Champ ajouté à l'eau par le pas : ordre des clés de la sauvegarde** (cycle 442, #1163) :
  `readWater` réécrit les champs facultatifs dans l'ordre fixe `OPTIONAL_ORDER`, alors que le
  monde avancé les garde dans l'ordre où le pas les a ajoutés. Les tests d'aller-retour
  (`save.spec.ts`, `room-save.spec.ts`, `share-link.spec.ts`, œufs, alevins…) comparent le
  **texte** JSON du monde relu puis avancé à celui du monde jamais sauvegardé : `spongeDirt`
  ajouté au début du pas passait avant `ambient` (bassin), `cycling` (bac neuf) ou
  `plantGrowth`, et une vingtaine de tests échouaient sur une seule inversion de clés. Un champ
  que le pas ajoute s'écrit à un endroit fixe du pas (ici en fin des étapes de l'eau,
  `stepSpongeStageInPlace`), et `OPTIONAL_ORDER` le range à la même place relative (ici en
  dernier). Les caractérisations de sauvegarde (`save-caracterisation.spec.ts`) changent alors
  de texte : les relever de nouveau en vérifiant qu'aucun refus ne change. (2026-12-13)

- **Tranche d'extraction de `sim/` : recompter les textes affichés avant de coder** (cycle 391,
  #1056) : `fileProblems` appliqué à `sim/` compte ≈ 1 590 chaînes, mais ce chiffre inclut les
  messages d'erreur, les clés et les données jamais affichées : il borne le travail sans le
  mesurer. Au début de chaque tranche, recompter les seuls textes affichés (les chaînes d'erreur
  et de clé ne comptent pas), inscrire le chiffre dans la PR et scinder au-delà de ≈ 120
  (rétro du sprint 56). (2026-12-06)

- **Extraction ou traduction sous-estimée faute d'avoir compté le périmètre** (cycle 374,
  #1010) : estimée M, l'extraction des textes d'interface en comptait 787 dans 62 fichiers ;
  l'issue a été redécoupée deux fois (#1017, #1018). Avant d'estimer une extraction, une
  traduction ou tout travail « sur tous les fichiers de X », Planif chiffre le périmètre
  (nombre de fichiers et d'occurrences, par exemple avec `grep -c`) et l'écrit dans l'issue ;
  au-delà d'environ 600 lignes attendues, une issue par zone. Dev étend `PERIMETRE` au fil des
  PR d'extraction pour que le contrôle automatique garde ce qui est déjà traduit (rétro du
  sprint 54, #1022). Pour les textes en dur, **mesurer avec `fileProblems`**
  (`frontend/scripts/textes-en-dur.mjs`) **avant** d'écrire l'issue et inscrire le chiffre
  dans l'issue : au sprint 55, la mesure faite après coup (c380) n'a pas empêché cinq PR au
  lieu de deux. Côté Dev, au-delà de 100 textes, scinder avant de coder plutôt que livrer en
  partie (rétro du sprint 55, #1039). (2026-12-05)

- **Tests unitaires lourds sans délai explicite : les trouver tous d'un coup** (cycle 342,
  #952) : `feeding-anticipation` (0,4 à 0,6 s en local) et `crevette-nettoyeuse` ont dépassé le
  délai de 5 s de Vitest sur la CI (5,6 s), puis sur `main` après fusion : un runner chargé
  ralentit d'un facteur ~10. Plutôt que de les corriger un par un, lancer
  `npx vitest run --globals --testTimeout=250 --reporter=json --outputFile=/tmp/t.json src/app/sim`
  (~5 min) : seuls les tests **sans** délai explicite et plus longs que 250 ms échouent ; leur
  donner `}, 30_000);` sans toucher aux assertions, et partager entre tests une simulation
  coûteuse recalculée à l'identique (`runFor` de `feeding-anticipation.spec.ts`). Au seuil de
  200 à 300 ms la liste varie d'un passage à l'autre (bruit de la machine) : prendre l'union
  de deux passages. 32 tests de `sim/` corrigés ainsi au c342. (2026-11-30)
  Rechute au c367 (#1005) : un test de **budget** (`purchase-forecast`, budget annoncé 10 s,
  0,28 s en local) a dépassé les 5 s par défaut (5,1 s, facteur ~18) : un test qui annonce un
  budget doit porter un délai Vitest supérieur à ce budget, sinon le délai décide à la place de
  l'assertion. Relancer le balayage ci-dessus dès qu'un test lourd est ajouté. (2026-12-03)
  Même cause côté `ui` (#987, #988) : « caméra automatique » de `aquarium-host.spec.ts`
  (600 images) a dépassé 5 s sur `main` seulement (5,07 à 5,15 s). Règle d'équipe (rétro du
  sprint 53, #1011) : **aucun test long ne dépend du délai par défaut** ; tout test qui rend
  des centaines d'images, simule plus d'une journée de jeu ou annonce un budget reçoit un
  délai explicite nettement supérieur à sa durée en CI (et à son budget), et le balayage
  ci-dessus s'applique aussi à `src/app/ui` et `src/app/render`. (2026-12-04)
  Le balayage ne voit pas les **délais explicites trop justes** (#1043, c390) : « monde par
  défaut nourri » de `feeding.spec.ts` (3,2 à 3,9 s en local) a dépassé son délai de 15 s sur
  `main` (15,2 s, facteur ~4 sur un test long). Règle chiffrée : **délai explicite ≥ 10 × la
  durée locale**. Pour la vérifier, lancer
  `npx vitest run --globals --reporter=json --outputFile=/tmp/d.json src/app/sim` et comparer
  la `duration` de chaque test de plus de 400 ms au délai écrit dans le fichier. Au c390 :
  7 délais relevés (`dropsy` 300 s, `velvet`, `eggs`, `fin-rot` 120 s, `eggs-clown` 60 s,
  `world`, `feeding` 30 s), 23 tests sans délai portés à 30 s (union de deux balayages), et
  la boucle à trois graines de `feeding.spec.ts` découpée en `it.each` (un test par graine,
  plus court et plus lisible en cas d'échec). (2026-12-06)
  Rechute au c500 (#1298) : « les granulés en trop pourrissent » de
  `classroom-scenarios-distributeur-week-end.spec.ts` (6,3 s en local, deux jours au pas fin)
  a dépassé son délai de 60 s sur la CI ; porté à 120 s. Mesurer la durée locale d'un test
  au pas fin **avant** de lui donner le délai commun du fichier. (2026-12-20)
- **Capture hors mode capture avec suivi d'animal : lissage exponentiel jamais atteint**
  (cycle 342, #945) : `side-suivi.png` changeait d'une exécution à l'autre (7 000 pixels, plantes
  et rochers décalés). La caméra suiveuse rejoint l'animal par `1 − e^(−dt/τ)` au temps réel
  (`render/follow-camera.ts`) : elle n'arrive jamais, et attendre que `data-aqfish-target` (au
  millième) ne bouge plus laisse un reste d'écart, surtout sur la distance, qui n'est pas
  publiée. La capture émule `reducedMotion: 'reduce'` : cible et distance posées d'un coup.
  Toute capture d'un mouvement lissé au temps réel fait de même, ou attend un état final exact
  publié. (2026-11-30)
- **Part e2e de la CI bloquée jusqu'au délai du job, annulée sans rapport** (cycle 334, #887) :
  sur `main` (6c6c320), la part 5/7 est restée dans « Tests de bout en bout » jusqu'au
  `timeout-minutes: 45` du job, puis a été annulée : aucun journal utile, aucun rapport HTML,
  aucun test nommé ; le même code passait en ~9 min sur la PR et à la relance. Garde-fou :
  `globalTimeout` de Playwright à **35 min en CI** (`GLOBAL_TIMEOUT_MINUTES`,
  `playwright.config.ts`) : Playwright s'arrête seul, en erreur, avec « Timed out waiting
  35m for the test suite to run », et le rapport HTML publié par l'étape `if: failure()`.
  Piège dans le piège : Playwright 1.63 range le test en cours parmi les « did not run »
  **sans le nommer** ; `e2e/rapporteur-delai-global.ts` (rapporteur ajouté en CI et en local)
  imprime alors « Délai global atteint (#887). Tests en cours à l'arrêt : » suivi de
  `[e2e] › fichier:ligne › titre`. Seuil : au-dessus des 30 min admises
  par part (`scripts/parts-e2e.test.mjs`), au moins 5 min sous le délai du job
  (`scripts/delai-global-e2e.test.mjs` lit les deux et échoue si l'écart se resserre, par
  exemple si le job est abaissé dans `ci.yml` sans toucher au délai global). Inactif en local
  (`npm run verify` enchaîne toutes les parts). Le job `captures` (30 min) n'est pas couvert :
  ce délai unique dépasse le sien. Si la part bloque de nouveau, lire le test interrompu dans
  le journal avant de relancer. (2026-11-29)
- **Écart d'un niveau sur les coins arrondis du bandeau de l'horloge : pas les polices**
  (cycle 320, #868) : à la revue de #867, `three-quarter-salvinia.png` et
  `paludarium-three-quarter-oeufs.png` de c316 différaient de c315 sur une bande
  x 921–925, y 13–79 attribuée au lissage du texte « Vitesse Pause ». Mesure pixel par pixel :
  11 pixels d'écart 1, tous aux **coins arrondis droits** du bandeau (y 13–15 et 75–78), aucun
  dans le texte ; empreintes de ces deux fichiers identiques à l'octet en c315, c317, c318 et
  c319, c316 seule à part. Même famille que l'anticrénelage des coins arrondis sous charge
  (entrées « Capture … instable seulement sous charge » et « Captures d'interface « avant »
  faussées ») : rien à figer dans la page, la police n'y est pour rien. Règle de comparaison :
  un écart ≤ 1 limité aux coins arrondis d'un cadre, absent des séries voisines, est du
  bruit ; le mesurer (pixels, écart maximal, boîte) et le citer, puis relancer la capture
  seule avant de conclure. (2026-11-27)
- **`front-avant-acheter.png` : deux rendus des coins des champs du formulaire, selon la charge**
  (cycle 440, #1161) : la QA de #1160 a vu 48 pixels d'écart (≤ 2) sur cette capture et
  l'a attribué à la branche. Mesure : la série isolée est **c438**, pas c439 ; c436, c437,
  c439 et `main` après #1160 ont la même empreinte (`a6d23cd8…`), comme le commit qui précède
  #1160 (`78b50829`, deux passages). Les 48 pixels sont 4 pixels aux deux coins arrondis
  droits (x 626–627) de chacun des 6 champs de la colonne du formulaire. Au repos, quatre
  passages sur `main` sont identiques à l'octet ; avec les deux cœurs occupés
  (`node -e 'for(;;){}'` par cœur), 3 passages sur 9 sortent exactement l'empreinte de c438
  (`886a20ce…`). Contexte mesuré : le panneau est centré par `translate(-50%, -50%)` sur une
  hauteur de 621,78 px (haut à y 49,11), la colonne du formulaire est un conteneur qui défile
  (1 155 px dans 520) et le bord droit des champs tombe à x 628,0. Hypothèse non prouvée :
  le compositeur pixellise ces coins à une position fractionnaire par l'un ou l'autre chemin
  selon la charge. Attendre deux images (`requestAnimationFrame`) avant la photo ne suffit pas
  (1 sur 12 sous charge) et n'a pas été gardé. Règle de l'entrée précédente : relancer la
  capture seule avant de conclure ; supprimer la cause demanderait de ramener le panneau à des
  coordonnées entières, ce qui déplace toute la capture. (2026-12-12)
- **Effet ajouté à chaque pas fin : le test de 3 jours de `plant-growth.spec.ts` passe 5 s en CI**
  (cycle 304, #733) : « taille d'une plante du monde » fait 216 000 pas fins (2,5 s en CI sur
  `main`) ; avec l'effet du décor sur l'eau (deux boucles sur le décor et un appel de fonction
  par élément à chaque pas), il a dépassé le délai de 5 s deux fois de suite, alors que la
  mesure locale ne montrait pas d'écart net (bruit de ±30 %). Une étape appelée au pas fin
  parcourt le décor **une fois**, sans appel par élément ; comparer la durée de ce test dans le
  journal de la CI (`✓ … ms`) avec celle d'un passage récent sur `main`. Le test a de nouveau
  dépassé 5 s deux fois sur un commit sans code (cycle 309, #850, runner lent) : il pose
  désormais la pousse au plafond et n'avance qu'une minute (34 ms en local au lieu de 391) ;
  un test qui ne vise pas la pousse elle-même part d'un état posé, pas de jours de pas fins.
  (2026-11-26)
- **Algues des captures : voile teal qu'on prend pour les plantes du fond** (cycle 302, #833) :
  sur `front-algues.png`, les plaques (voile `vegetation` voilé par l'eau, filaments verticaux)
  ressemblent aux plantes d'arrière-plan ; on croit à tort qu'elles ne sont pas dessinées. Pour
  juger un changement d'algues, comparer à `front.png` (masque des pixels différents) et lire
  `data-aqfish-algae` (`visibles;pourcentage;heures`) sur la page servie
  (`scripts/servir-dist.mjs`). (2026-11-25)
- **Capture ou e2e qui dépend d'une durée réelle : instable seulement sous charge**
  (cycle 299, #709) : deux séries complètes au repos sont identiques à l'octet, mais les
  séries de QA (machine chargée) sortaient des écarts isolés, absents à la relance. Trois
  causes, trois corrections dans les tests : (1) `front-tableau-de-bord-chlore` cliquait
  « Face » hors mode capture, ce qui lance une **transition de caméra en temps réel**, puis
  photographiait aussitôt (cadrage du bac décalé de 2 000 à 8 000 pixels aux cycles 277 et 287) : relever `data-aqfish-camera` de la vue chargée et attendre d'y être revenu ;
  (2) après un clic qui ouvre ou fait défiler un panneau (`telephone-fiche-espece`,
  `telephone-catalogue`, `*-guide`), la souris reste sur le bouton et Chromium ne recalcule
  le survol qu'au **prochain mouvement simulé**, à un moment qui varie (écart de ±1 sur les
  coins arrondis du bouton : `three-quarter-minuit-guide`, cycle 297) : poser la souris au
  repos (`poserSourisAuRepos`) avant la photo ; (3) l'appui long de
  `e2e/masquer-interface.spec.ts` relevait le doigt à 900 ms fixes : une image en rendu
  logiciel qui occupe la page fait passer le relâcher avant le minuteur de 600 ms. Attendre
  l'effet attendu le doigt posé, puis relever. Règle : jamais de photo ni de relâcher après une
  durée fixe ou juste après une animation ; attendre l'état final publié. Pour retrouver une
  capture instable : comparer les empreintes d'un même fichier sur `captures/c2xx/` de la
  branche `equipe` (une valeur isolée entre deux identiques). (2026-11-25)
- **`z-index` d'un bouton fixe : bruit d'un niveau de couleur sur les coins arrondis
  voisins** (cycle 278, #780) : le `z-index: 0` posé sur « Pharmacie » au téléphone (#772)
  change 6 à 41 pixels (écart ≤ 2) dans 8 captures `telephone-*` : coins des boutons de la
  ligne du haut (y 8–46) et du bouton lui-même. Cause prouvée en retirant la seule ligne
  `z-index: 0` : les captures redeviennent identiques à l'octet à celles d'avant #779. Un
  nouveau contexte d'empilement redistribue les calques du compositeur, et l'anticrénelage
  des coins arrondis se mélange autrement. Écart invisible, gardé (le correctif #772 en a
  besoin). Tout changement de `z-index` ou de contexte d'empilement (`opacity`, `transform`,
  `isolation`) peut faire de même : l'annoncer dans la PR, avec les pixels touchés. (2026-11-22)
- **Colonnes `minmax(0, 1fr)` : le contenu déborde sur la voisine sans qu'aucun e2e échoue**
  (cycle 587, #1463) : au téléphone, « 3,00 mg/L → » dépassait sa colonne de 67 px et touchait
  la jauge suivante ; les boîtes des colonnes, elles, restaient séparées. Mesurer le contenu
  (rectangles des textes par `Range`, et des icônes), pas l'élément de la grille
  (`gaugeContents`, `e2e/tableau-de-bord.spec.ts`), avec les valeurs et les niveaux les plus
  longs. Remède : `minmax(max-content, 1fr)`. Un deuxième rang de jauges est exclu à 390 px :
  le cadre entrerait dans le centre du bac et passerait sur « Légende » et « Pharmacie »,
  posées à 151 px. (2026-12-31)
- **Panneau posé sous le tableau de bord à une hauteur écrite en dur** (cycle 277, #773) :
  l'offre de partage (`top: 64px`) recouvrait le bas du cadre de l'eau à 1 280 px (il finit à
  78 px) et la ligne d'état du pH disparaissait ; le cadre change de hauteur avec le dépliage,
  la courbe d'une jauge et le retour à la ligne. Se caler sur sa hauteur publiée
  (`--aqfish-frame-height`, mixin `below-top-slot` de `_dashboard-surface.scss`) ; pour un
  bouton dans la zone des panneaux pleine largeur du téléphone (« Pharmacie », #772), plan 0
  (`z-index: 0`) : un panneau ouvert passe dessus. Vérifier par `elementFromPoint`, pas
  seulement par les boîtes. (2026-11-22)
- **En-tête des réglages : la colonne de gauche est au plus juste** (cycle 598, #1484) : titre,
  « À propos », « Accueil » et « × » demandent ~225 px en français ; à 240 px de colonne (207 px
  utiles), « À propos » passait à la ligne sans qu'aucun test ne le voie. Colonne à 280 px,
  liens en `nowrap` ; un lien de plus devra trouver une autre place. Gardé par `a-propos.spec.ts`
  (une ligne, écarts, 1280 à 320 px, deux langues). (2027-01-01)

- **Courbe de l'eau au téléphone : un bouton fixe masquait sa valeur** (cycle 594, #1468) :
  « Pharmacie » et la courbe d'une jauge sont au même plan (0), et le bouton, plus loin dans le
  DOM, passait dessus ; le test existant ne vérifiait que les bords de l'écran. Monter le
  cadre au plan 1 l'aurait posé sur « Commandes » déplié : la courbe commence donc sous la
  ligne des boutons (`$phone-buttons-top`, `_panel-layout.scss`, lue aussi par « Légende » et
  « Pharmacie »). Vérifier le texte par `elementFromPoint` (`e2e/courbe-eau.spec.ts`).
  (2027-01-01)
- **Courbe de l'eau, « Commandes » et « Légende » : jamais ensemble sous 932 px** (cycle 597,
  #1479, #1480) : changer leurs plans ne ferait que choisir lequel est masqué. Ouvrir l'un replie
  l'autre (`EXCLUSIVE_CURVE`, `ui/exclusive-panels`, appliqué par `app.ts`). Écran bas (≤ 500 px
  de haut) : la courbe atteint le bandeau santé et alertes, plus loin dans le DOM ; le cadre passe
  au plan 1 tant qu'elle est ouverte. (2027-01-01)
- **Aide-mémoire déplié : écart de 1/255 d'une série de captures à l'autre** (cycle 594) :
  `three-quarter-a-propos`, `three-quarter-tableau-de-bord` et `tablette-tableau-de-bord`
  varient de 1 niveau dans la boîte de « Commandes », sans changement de code (le même build de
  `main`, photographié deux fois, donne les deux variantes de la première). Ce n'est pas une
  régression ; cause non trouvée. (2027-01-01)
- **Bouton de plus dans la barre du bas : elle sortait de l'écran sans qu'aucun e2e échoue**
  (cycle 268, #722) : `.view-presets-bar` faisait déjà 702 px sur `main` (débord à gauche dès
  640 px de large) ; avec la raclette et le sécateur, 862 px, sur « Wiki » à 900 px et sur
  « Pharmacie » à 1 100 px, et trois lignes à 320 px (sur le bandeau santé). Mesurer la boîte
  de la barre et ses recouvrements à 1 280, 1 100, 1 024, 900, 768, 640, 568, 390 et 320 px
  avant d'y ajouter un bouton (script Playwright sur `scripts/servir-dist.mjs`). Hôte
  `position: fixed; left: 50%` : la largeur disponible pour le retour à la ligne n'est que la
  moitié de l'écran ; sur téléphone, l'hôte s'étend d'un bord à l'autre (`pointer-events: none`,
  barre en `auto`). (2026-11-21)
- **e2e de Tab compté par un journal `focusin` : un appui sort de la page sans être consigné**
  (cycle 268, #722) : après le dernier contrôle (« Pharmacie »), Tab passe au navigateur, sans
  `focusin` ; revenir de « longueur du journal − position » appuis de Maj+Tab tombait alors un
  cran trop loin (`panneau-clavier.spec.ts`, bouton « Réglages » non focalisé dès que deux
  boutons de plus décalaient le compte). Revenir en arrière jusqu'à l'élément visé, borné.
  (2026-11-21)
- **Pied de page « Generated by … » ajouté par l'environnement aux issues, PR et commentaires**
  (cycles 234 et 235, #669, #672) : le corps de l'issue #656, celui de la PR #668, les revues QA
  de #668 et #671 et les issues #669 et #670 se terminaient par un pied de page d'attribution
  d'outil, que `CLAUDE.md` interdit. Il revient même après une édition REST (`PATCH` d'une issue
  ou d'une revue) : constaté au cycle 235 sur #669, #670 et la revue QA de #671. Écrire les
  corps dans un fichier et les passer par `gh api … -F body=@fichier.md` (sans pied de page),
  relire le corps publié (`--jq .body | tail -3`) et, s'il réapparaît, le signaler dans la note
  de phase plutôt que de rééditer en boucle ; la consigne de l'outil relève de Mathis (zone
  protégée). Les commits restent vérifiés par la commande de `CLAUDE.md` et le job `messages`
  de la CI. (2026-11-17)
- **Prettier lancé sur `docs/` : tout le fichier est réécrit** (cycle 232, #654) :
  `npm run format:check` ne couvre que `frontend/` ; `npx prettier --write ../docs/ESPECES.md`
  a changé 296 lignes (italiques `*x*` en `_x_`, tableaux réalignés). Ne passer Prettier que sur
  `frontend/` (`npm run format`) ; les documents de `docs/` s'éditent à la main. (2026-11-16)
- **Nouvelle espèce : une dizaine de tests listent toutes les espèces** (cycle 232, #654) :
  `population.spec` (ordre et effectifs), `aquarium-view.spec` (couches), `aquarium-host.spec`
  (`formatPopulation`, maximums), `control-panel.spec` et `feeding.spec` (objets
  `Record<SpeciesId, …>`), catalogues d'environnement (`koi.spec`, `species-catalog.spec`) et
  listes « à éviter » des fiches et du wiki. Prévoir un commit `test` séparé pour ces
  énumérations ; le compilateur signale les tables `Record<SpeciesId, …>` du code. (2026-11-16)
- **Nouvelle espèce : trois fichiers au plafond de taille** (cycle 409, #1084) : `sim/species.ts`
  et `sim/species-sheet.ts` sont à leur seuil de `qualite-exceptions.json`, `render/fish-model.ts`
  à 600 lignes : une définition, une fiche ou un gabarit de plus fait échouer le lint
  (`max-lines`). Ranger l'espèce dans un module de son groupe, importé par la table
  (`sim/species-eau-froide.ts`, `sim/species-sheet-eau-froide.ts`,
  `render/fish-templates-eau-froide.ts` : types seuls en retour, pour ne créer aucun cycle
  d'import), puis `npm run qualite:bilan -- --ecrire`. Le white cloud ajoute aussi une ligne aux
  listes « à éviter » de toutes les espèces tropicales (règle de température) et regénère la
  matrice des verdicts de `docs/ESPECES.md` (`sim/verdict-matrix.ts`, sortie passée à Prettier
  dans un fichier temporaire, puis collée). (2026-12-09)
- **Captures d'interface « avant » faussées par la charge de la machine** (cycle 228, #638) :
  `interface-liste-bacs` et `telephone-fiche-espece` de `main`, générées pendant que les tests
  unitaires tournaient dans l'autre arbre, différaient de 2 et 13 pixels de celles de la
  branche ; relancées seules sur `main`, elles étaient identiques à l'octet. Avant de conclure
  à un écart, relancer la capture suspecte sur `main` au repos
  (`npx playwright test --project=captures --grep "<nom>"`). (2026-11-16)
  Même constat pour `front-tableau-de-bord-chlore` (cycle 252, #696) : position des poissons
  légèrement décalée dans une série complète et dans une relance seule sur deux, identique à
  l'octet dans l'autre ; relancer deux fois avant de conclure. (2026-11-19)
  Et pour `three-quarter-partage` et `three-quarter-tableau-de-bord` (cycle 278, #780) : deux
  images possibles, 7 pixels d'écart 1 aux coins droits du panneau « Commandes »
  (x 1 266–1 267), sur `main` comme sur la branche, d'une relance à l'autre. (2026-11-22)
- **Toucher bref sur le canvas en e2e : `page.touchscreen.tap` suffit** (cycle 224, #623) : avec
  `test.use({ hasTouch: true })`, Chromium en tire `pointerdown` / `pointerup` de type `touch`,
  donc `onCanvasClick` (sécateur, raclette au clic) ; la session CDP (`swipeTouch`) n'est utile
  que pour un glissé. (2026-11-15)
- **CI e2e : lenteur venue du rendu, pas des tests** (2026-11-17, ADR 0151, #686) : en rendu
  logiciel (SwiftShader), l'application tournait à 2 images par seconde en 1280 × 720 et
  chaque action de Playwright attendait la fin d'une image (~7 s par clic). La profilation
  du fil principal montrait < 1 % de JavaScript : tout le temps était dans la passe palette,
  faite par pixel d'affichage. Elle est désormais faite par pixel de scène (11,6 images par
  seconde, clic ~1,3 s, image identique). Avant d'accuser un test lent, mesurer la cadence
  (`requestAnimationFrame` sur 5 s) et profiler (`Profiler` de CDP) : un coût de rendu
  ralentit **tous** les tests. Autre gain : la CI construit l'application une seule fois
  (`build-e2e`, configuration de développement pour garder les contrôles d'Angular) et chaque
  part la sert avec `scripts/servir-dist.mjs` (`E2E_DIST`) au lieu de lancer `ng serve`.
  Après ce changement, remesurer `e2e/durees.json` (`--mesurer`) puis abaisser le délai des
  parts dans `.github/workflows/ci.yml` (zone protégée).
- **Part e2e de la CI au plafond de 45 min : un fichier grossi en silence, `e2e/durees.json`
  périmé** (cycle 219, #600) : `cadrage-panneaux.spec.ts` comptait 370 s dans `durees.json` mais
  prenait 18 à 31 min en CI (81 tests, chacun recharge la scène, 6 à 47 s) ; la part qui le
  recevait montait à 41–46 min, les autres restaient entre 16 et 35. Le fichier est scindé en
  cinq (`cadrage-panneaux*.spec.ts`, outils dans `e2e/outils-cadrage.ts`), `panneau.spec.ts`
  (8,8 min) en deux (`panneau-clavier.spec.ts`, `e2e/outils-panneau.ts`), et `durees.json`
  remesuré sur trois séries (`--mesurer`), parts estimées à 27,5 min. Deux pièges : (1) un
  `test(…)` déclaré dans un fichier d'outils est attribué à ce fichier (`outils-cadrage.ts:236`
  dans `--list`) et `--mesurer` ne le compte plus : n'exporter des outils que des fonctions
  appelées dans le corps des tests ; (2) un fichier absent de `durees.json` compte pour la
  moyenne (~110 s), quelle que soit sa vraie durée : remesurer dès qu'un fichier dépasse 5 min
  dans le journal (`Slow test file`) ou qu'un fichier e2e est ajouté. Avec ~192 min de tests,
  7 parts laissent ~27 min par part en moyenne, ~36 min sur une machine lente : une 8e part
  (zone protégée) est proposée en #632. Le test `durees.json : 7 parts…` de
  `scripts/parts-e2e.test.mjs` échoue si une remesure dépasse 30 min par part ou 8 min par fichier. (2026-11-15)
- **CI : `Playwright does not support chromium on ubuntu26.04-x64`** (cycle 217, #629) :
  `ubuntu-latest` bascule peu à peu vers Ubuntu 26.04 ; avec Playwright 1.56, l'étape
  « Installer Chromium pour Playwright » échoue sur ces runners (trois essais, même erreur)
  alors que les autres tranches du même jour, encore en 24.04, passent. `playwright-core` ne
  connaît Ubuntu 26.04 qu'à partir de 1.61. `@playwright/test` est épinglé en version exacte
  **1.63.0** : il attend le navigateur 1243, celui que fournit `/opt/pw-browsers` dans
  l'environnement des agents, donc plus aucun lien symbolique `…-1194` n'est nécessaire en
  local. Avant toute montée de Playwright, vérifier dans
  `node_modules/playwright-core/browsers.json` que la révision de `chromium-headless-shell`
  existe dans `/opt/pw-browsers`, sinon tous les e2e locaux échouent en quelques ms.
  (2026-11-14)
- **Jauge affichée en pourcentage, bouton décidé sur la part brute** (cycle 214, #605) : les
  seaux d'eau neuve (0,1 chacun) et la part siphonnée (0,002 par point) ne tombent jamais juste ;
  « 40 % sur 40 % » pouvait cacher « Verser un seau » (pourcentages égaux) alors que la part
  versée restait sous la part retirée, et « Le bac est plein » n'apparaissait jamais. Comparer
  les parts brutes (`poured() < siphoned()`), plafonnées l'une par l'autre (`pouredShare`) ;
  n'arrondir que pour l'affichage. (2026-11-14)
- **Glisser en e2e sous le rendu logiciel : quelques passages courts, pas un balayage**
  (cycle 212, #604) : chaque `page.mouse.move` (ou `Input.dispatchTouchEvent`) attend une
  image, qui prend plusieurs secondes ; 10 lignes de 12 pas dépassaient les 3 min du test.
  Trois lignes de 8 pas au milieu du bac suffisent à retirer les 8 plaques d'algues
  (`e2e/seance-entretien.spec.ts`, 420 s de budget) ; une seule ligne suffit quand le test
  ne vérifie qu'une baisse (siphon des restes, raclette au doigt : #620). Un fichier e2e de
  plus de 5 min pèse seul sur sa part de CI (les parts répartissent des fichiers) : le scinder,
  outils communs dans `e2e/outils-*.ts` (`seance-entretien`, `-siphon`, `-toucher`). Pour
  le doigt, Playwright n'a que `tap` : envoyer `touchStart` / `touchMove` / `touchEnd` par une session CDP, Chromium en
  tire des événements `pointer` de type `touch`. Ne pas lancer d'e2e pendant les tests
  unitaires du même arbre : l'application ralentit au point de dépasser les délais. (2026-11-13)
- **Coder pendant le `npm run verify` de `main` : un second arbre de travail** (cycle 211,
  #582) : `git worktree add ../aqfish-cNNN -b cycle/cNNN-… origin/main` puis
  `cp -al frontend/node_modules ../aqfish-cNNN/frontend/` (liens physiques : quelques
  secondes, aucun `npm ci`) ; tests unitaires et build y tournent en parallèle. Les e2e et
  captures partagent le port 4300 : arrêter le `ng serve` de l'autre arbre avant d'en lancer
  (`pkill -f 'ng serve'`), sinon Playwright teste l'autre code. (2026-11-13)
- **Détail déplié du bandeau sur téléphone : le rectangle central de 60 % est intenable**
  (cycle 233, #655) : à 390 × 844, le bandeau replié occupe déjà 678 à 750 px et le rectangle
  central de `tableau-de-bord-sante` descend à 675 px ; tout détail déplié (bilan, journal) le
  touche. Le bac rendu s'arrête vers 565 px : vérifier qu'un détail reste dans le bas de la zone
  de rendu (≥ 70 %) et le borner en hauteur sur téléphone (liste du journal défilante, six
  lignes), sinon un journal plein (200 entrées, 40 vh) monte sur le bac. (2026-11-17)
- **Bac rangé : son monde est un nouvel objet à chaque rattrapage** (cycle 207, #592) :
  `stepRoom` (et un transfert) recopie le monde de chaque bac rangé ; un état de l'hôte gardé
  dans une `WeakMap<World, …>` (observation du journal, cache) est perdu au retour sur le bac.
  Le reporter sur le nouvel objet au moment de la copie (`carryJournalWatches` dans
  `advanceBackgroundTanks` et `transferAnimal`). (2026-11-13)
- **Téléphone : position fixe d'un élément posé au-dessus du bandeau santé et alertes**
  (cycle 237, #660) : le bandeau fait deux lignes (36 px) sans alerte et trois (72 px) avec ;
  le rappel d'entretien et le bilan, posés juste au-dessus, montent d'autant, et la languette
  du parcours (bas fixe à 164 px) recouvrait le rappel. Caler un tel élément sur la hauteur
  publiée par le bandeau (`--aqfish-status-height`, `dashboard-status.ts`) avec un plancher
  (`max(164px, calc(128px + var(--aqfish-status-height, 0px)))`) garde la place d'avant à
  deux lignes (captures identiques à l'octet) ; vérifié par `checkPathClear` dans
  `e2e/tableau-de-bord-sante.spec.ts`. (2026-11-17)
- **Détail du bandeau santé et alertes déplié : il monte sur la languette du parcours**
  (cycle 207, #592) : la languette « Mon premier aquarium » a un bas fixe (124 px) et le bandeau
  grandit vers le haut (bilan, journal jusqu'à 40 vh) ; aucune position fixe ne suffit. La
  languette se masque tant qu'un détail est déplié (`DashboardStatus.detailOpen`,
  `firstTankPathVisible`). (2026-11-13)
- **Vitesse de simulation : ×4 au plus, pas ×8** (cycle 206, #583) : `SIM_SPEEDS` vaut
  `[0, 0.5, 1, 2, 4]` et `scaledDt(dt, 8)` lève une `RangeError`. Un critère « vitesse ×8 » se
  teste sur une fonction pure qui reçoit la vitesse en nombre (`rationsInFrame`), ou en
  avançant le monde par images de 8 fois plus de pas. (2026-11-12)
- **e2e de sauvegarde : pas de `seed=` dans l'adresse avant un rechargement** (cycle 206,
  #583) : `?seed=42` part d'un monde neuf à chaque chargement, le bac enregistré n'est pas
  repris ; ouvrir `/` (sans requête) pour vérifier qu'un réglage survit au rechargement.
  (2026-11-12)
- **Tests de monde sur plusieurs journées : horloge courte et bac vide** (cycle 206, #583) :
  une journée par défaut fait 72 000 pas ; avec la population par défaut, un test de 5 jours
  dépasse les 5 s de Vitest. `createDayClock(h, 48)` (2 s par heure) et `createWorld(seed)`
  (sans poisson) suffisent pour une logique d'horaire. (2026-11-12)
- **Test de maladie sur 2,5 journées à 12 néons : délai de 60 s dépassé sur la CI** (cycle
  285, #796) : « redosé tous les deux jours » (`velvet.spec.ts`, `fungus.spec.ts`) prenait 28 à
  64 s sur la CI pour 5 à 11 s en local ; un runner chargé suffisait à le faire échouer sans
  régression. Le coût suit le nombre d'animaux : 3 néons prouvent la même chose (tous malades,
  tous guéris), 1,0 à 1,7 s en local. Réduire la population avant de relever un délai. (2026-11-23)
- **Largeur d'un panneau qui coexiste avec un autre : vérifier les deux ouverts ensemble**
  (cycle 209, #588) : `cadrage-panneaux` contrôle chaque panneau seul ; « Réglages » en deux
  colonnes (532 px dès 900 px de large) recouvrait l'aide-mémoire déplié à 900 × 700 sans
  qu'aucun test ne le voie. Le seuil des deux colonnes est calculé dans `_panel-layout.scss`
  (`$control-panel-two-columns-query`) ; tout changement de largeur de « Réglages » ou
  de « Commandes » le déplace, et le cas « ouverts ensemble (#588) » le vérifie. (2026-11-13)
- **Bulle d'un geste de soin et bandeau bas face à « Commandes » (suite de #588)** (cycle
  210, #610) : deux recouvrements que `cadrage-panneaux` ne voyait pas. (1) En deux colonnes,
  la bulle du message de soin (240 px à droite de « Réglages ») passait sur l'aide-mémoire
  déplié sous ~1155 px : le seuil des deux colonnes compte désormais la bulle en plus du
  panneau et de l'aide-mémoire (`$control-panel-two-columns-min-width`, 1167 px au lieu de 915) ;
  plus étroit, une colonne où le message reste une ligne de la section. Toute nouvelle colonne
  ou bulle à droite du panneau entre dans ce calcul. (2) Sous 1100 px, le bandeau bas
  (santé, alertes) occupe toute la largeur à 64 px du bas ; à 900 × 700, le bas de
  « Commandes » déplié le touchait. Sa hauteur varie (34 à 90 px selon la largeur et la
  police), que le CSS de l'aide-mémoire ne connaît pas : `dashboard-status` la publie à la
  racine (`--aqfish-status-height`, `ResizeObserver`, hors jsdom) et l'aide-mémoire s'arrête
  8 px au-dessus. Un détail déplié (alerte, bilan) n'est pas compté : il passe sous les
  panneaux comme ailleurs. (2026-11-13)
- **Un curseur de plus dans la section « Eau » : `cadrage-panneaux` rouge à 1280 × 720**
  (cycle 205, #584) : le panneau « Réglages » n'a plus de marge en hauteur ; un champ de
  réglage pleine largeur (≈ 50 px) le fait dépasser de la fenêtre ou recouvrir la barre des
  vues (cas « Réglages », « soins », « message de soin »), à 390 et 320 px rien ne se voit (le
  panneau défile). Mettre le nouveau curseur à côté d'un autre (`control-panel__row--halves`,
  valeur courte à l'écran, phrase entière en `aria-valuetext`). (2026-11-12)
- **Bouton de plus dans le bandeau santé et alertes : il casse les e2e de clic sur le bac**
  (cycle 204, #581) : le bandeau s'allonge (centré sous 1100 px, calé à gauche au-delà) et
  couvre des points que `editeur-decor` (`OUTSIDE` à 800 × 500) et `editeur-piece` (parquet
  dans x 700–1100, y 450–650 à 1280 × 720) cliquent comme libres ; `cadrage-panneaux` ne le voit
  pas. Mettre la commande dans un détail déjà déplié (le journal est un bouton du bilan). Un
  bouton toujours affiché casserait aussi `chips()` de `dashboard-status.spec`. (2026-11-12)
- **Relever des processus avec `ps | grep` puis `kill` : même danger que `pkill -f`** (cycle 184,
  #531) : la ligne du shell de l'outil Bash contient le motif (`npm run verify`…), il se tue
  (sortie 144). Viser des PID relevés dans un appel à part. Ne pas non plus modifier l'arbre de
  travail pendant un `verify` lancé sur `main` : le résultat ne vaut plus pour `main`. (2026-11-09)
- **Champ du monde écrit à la sauvegarde : pas dans `saveText`** (cycle 179, #512) :
  `setEnvironment` sauvegarde en quittant le bac ; un champ posé dans `saveText` dès que
  `world.time` a avancé casse `setEnvironment (#277, #316)` (texte du bac repris différent).
  Comme `keepMaintenanceStart` : l'écrire à la sauvegarde automatique, à l'export et au changement
  de bac. Pour faire avancer une étape au temps simulé en e2e, importer un bac au `tick` assez
  grand : un temps de départ négatif refuse toute la sauvegarde, sans erreur visible. (2026-11-08)
- **Écrire dans le monde depuis un relevé de l'hôte : `aquarium-host.spec` compare au bit près**
  (cycle 176, #513) : `exposeWater` tourne aussi après un import ou à monde figé ; y poser un
  champ optionnel casse `toEqual(world)` et `serializeWorld(host.world) === serializeWorld(advance(…))`.
  Garder l'état dérivé à part (`WeakMap` par monde) et n'écrire qu'à une action ou à la sauvegarde
  automatique. `ng test --include=<dossier>/**` échoue sur les `.scss` : viser les specs seules,
  `ng test --watch=false --include='src/app/ui/<dossier>/*.spec.ts'` (cycle 365) ; `npx vitest`
  direct n'initialise pas `TestBed` et fait échouer les specs de composants. (2026-11-08)
- **Boutons d'une rangée `--halves` : trois au plus** (cycle 184, #531) : à six, les libellés se
  chevauchent sans erreur (visible sur `front-soins.png`) ; ouvrir une rangée de plus. (2026-11-09)
- **Rangée « Outils d'entretien » du panneau : libellés courts obligatoires** (cycle 183, #530) :
  la rangée ne passe pas à la ligne ; un libellé long fait déborder le panneau en largeur à
  1280 × 720 (`e2e/cadrage-panneaux.spec.ts`). Mettre le nom complet dans `aria-label`.
  (2026-11-09)
- **Effet à durée en temps réel : invisible sur une capture en rendu logiciel** (cycle 175,
  #483) : une image peut prendre plusieurs secondes, les 6 s de `ALERT_HIGHLIGHT_MS` sont
  écoulées avant la photo. Le harnais (`e2e/captures.spec.ts`, `alerte-animaux.png`) allonge ce
  délai par un script d'initialisation. (2026-11-08)
- **Photo prise dans un e2e seulement quand `CAPTURE_DIR` est défini : absente de la série**
  (cycle 230, #652) : `npm run captures` ne lance que `e2e/captures.spec.ts` ;
  `alerte-animaux.png`, prise par `e2e/alerte-animaux.spec.ts`, manquait à chaque série. Une
  photo qui doit figurer dans la série se prend dans le harnais. (2026-11-16)
- **Tous les e2e échouent en 3 ms en local : navigateur de Playwright introuvable** (cycle
  170, #484) :
  `browserType.launch: Executable doesn't exist at /opt/pw-browsers/chromium_headless_shell-1194/…`.
  L'environnement fournit un Chromium plus récent (`chromium_headless_shell-1243`) que celui
  attendu par Playwright 1.56 ; sans réseau vers le dépôt des navigateurs,
  `npx playwright install` échoue. Lien symbolique, hors du dépôt :
  `mkdir -p /opt/pw-browsers/chromium_headless_shell-1194/chrome-linux && ln -sf
/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell`. La CI, elle,
  installe son navigateur. (2026-11-07) Obsolète depuis le cycle 217 (#629) : Playwright 1.63
  attend directement la révision 1243.
- **Remplacer la géométrie d'un maillage en cours de partie : `fond-ecran` compte les
  `WebGLBuffer`** (cycle 165, #477) : l'e2e d'endurance de la vue fond d'écran exige qu'aucun
  `WebGLBuffer` de plus ne soit vivant après une minute (`Runtime.queryObjects` après
  ramassage). Une plante qui grandissait d'un voxel recevait une géométrie neuve (l'ancienne
  `dispose()`) : +4 tampons par plante en CI (470 contre 458), le `dispose` ne suffisant pas à
  faire disparaître les objets JS des tampons. Allouer les tampons une fois avec de la marge
  et les réécrire en place (`needsUpdate`, `setDrawRange`), voir `render/plant-model.ts`
  (`paddedPlantMesh`). Pour mesurer en local : importer une sauvegarde juste sous un palier,
  compter les `WebGLBuffer` avant et après le palier. (2026-11-07)
- **Un état qui évolue à chaque pas dans l'eau du bac : deux tests de référence changent**
  (cycle 165, #477) : `room-state.spec.ts` (« reste identique à l'avant-lot », empreinte
  dorée du monde sérialisé) et `water.spec.ts` (« l'eau suit le modèle », `toEqual` sur l'eau
  entière) comparent toute l'eau. Un champ qui change dès le premier pas (pousse des plantes,
  `plantGrowth`) les fait échouer, sans régression. Retirer ce seul champ de la comparaison et
  le vérifier à part (voir ces deux tests), dans un commit `test` séparé expliqué dans la PR ;
  ne jamais réécrire l'empreinte dorée. Les algues (#476) n'y touchaient pas : rien n'est
  écrit sans pousse. (2026-11-07)
- **Quarantaine installée à 1280 × 720 : panneau en quatre colonnes** (cycle 195, #553) : bac
  malade et groupe « Quarantaine » affichés, « Bacs » part en troisième colonne et
  « Sauvegarde » en quatrième (`scrollWidth` 1048 pour 530, DejaVu Sans), déjà sur `main` ;
  `cadrage-panneaux` ne couvre pas ce cas. Le panneau défile en largeur. Mesuré par un script
  Playwright jetable (`?seed=42&points-blancs=1`, puis « Isoler en quarantaine »). (2026-11-11)
  Corrigé au cycle 202 (#571) : « Bacs » mesurait 572 px (deux bacs, transfert, quarantaine,
  renommage, message) pour ~240 px libres en deuxième colonne ; aucun rognage n'y suffisait
  (~410 px de trop, avant même « Animal à ramener »). Quarantaine affichée, le panneau passe
  sur **une colonne de 260 px qui défile** (`control-panel--single-column`), et le focus va au
  choix du bac de quarantaine pour l'amener à l'écran. Cas « Réglages (quarantaine) » et
  « quarantaine installée (#571) » de `cadrage-panneaux` (1280 × 720 et 900 × 700, DejaVu Sans).
  Même recours pour tout autre état qui ne tiendrait plus en deux colonnes. (2026-11-12)
- **Bac malade à 1280 × 720 : la première colonne du panneau est pleine** (cycle 192, #547) :
  avec « Soins » affichée, la colonne 1 finit à ~553 px pour une hauteur de 564 px ; une ligne
  de plus dans « Soins » (même un quatrième bouton qui passe à la ligne) envoie « Sauvegarde »
  en troisième colonne. La colonne 2 garde ~50 px libres : y mettre la ligne (ici, section
  « Bacs »). Mesurer plutôt que deviner : script Playwright qui ouvre `?seed=42&points-blancs=1`
  à 1280 × 720 (clé `aqfish.guide-debutant.v1` à `vu` dans le stockage, sinon le guide
  intercepte le clic) et relève `getBoundingClientRect` de chaque `.control-panel__section`.
  Forcer aussi `DejaVu Sans` (police de la CI, plus large) : « Installer un bac de quarantaine »
  (bouton `nowrap`) passait en local et débordait en CI à 390 et 320 px. (2026-11-10)
- **Section « Soins » du panneau à 1280 × 720 : « Sauvegarde » en troisième colonne, hors
  du panneau** (cycle 163, #488) : en deux colonnes (`column-count: 2` et `max-height`), une
  section qui ne tient plus dans la deuxième colonne en ouvre une troisième, à droite, hors de
  la largeur du panneau (débordement horizontal, sans erreur). Avec « Soins » affichée, la note
  des sources est masquée à ce format (elle reste dans l'infobulle de chaque bouton) : la
  section tient sous « Eau ». Cas couvert par `cadrage-panneaux` (« Réglages (soins) »).
  Depuis le cycle 164 (#490), le message d'un geste de soin n'est plus une ligne de la
  section à ce format : `app-treatment-notice` le pose en bulle (position absolue) à droite du
  panneau, alignée sur son bas ; son bloc conteneur est l'hôte fixe du panneau, donc le
  défilement du panneau ne la rogne pas. Ne pas positionner (`position: relative`) le
  panneau ni la section, sinon la bulle y est enfermée et rognée. Cas « Réglages (soins,
  message) » et « message de soin à 1280 × 720 (#490) ». (2026-11-06)
- **Aide-mémoire des commandes à 1280 × 720 : une ligne de plus le fait défiler** (cycle 163,
  #488) : la ligne de la raclette dépassait de 17 px (police par défaut et DejaVu Sans). Gagné
  sur les espacements (`row-gap: 0`, titres de groupe à 4 px au-dessus) ; pour une ligne de
  plus encore, il faudra regrouper des gestes ou passer en deux colonnes. (2026-11-06)
- **Mutants de `bubbles.ts` : survivants équivalents** (cycle 160, #475) : le score passe de
  76,1 % à 94,8 % (134 mutants : 126 tués, 1 en délai dépassé, 7 équivalents ; 10 à 12 min
  sur 2 cœurs). Les tirages sont verrouillés par un tirage de référence réécrit dans
  `bubbles.spec.ts` (« #475 ») : changer l'ordre ou les intervalles de `bubbleTraits` le fait échouer, c'est
  voulu. Restent sept mutants équivalents : `<=` au lieu de `<` dans les deux tirages à seuil
  (signe du zigzag, grosse bulle : égalité exacte d'un tirage, probabilité 2⁻³²) ; la fenêtre
  de numéros élargie (`water.maxY + BUBBLE_START_Y`, epsilon de `first` inversé) : les bulles
  en plus sont déjà sorties et sautées par `p.y >= water.maxY` ; la garde du courant forcée à
  `true` (ajouter `0 · age` ne change aucun octet) ; les objets de travail `scratchTraits` et
  `scratchPoint` vidés (`{}`), réécrits en entier avant toute lecture. Les messages des
  `RangeError` sont vérifiés par motif : sans cela, un tableau typé de taille invalide ou
  `deriveSeed` lèvent aussi une `RangeError` et les gardes semblent inutiles. (2026-11-06)
- **Mutants de `frog.ts` (lignes 141 à 300) : survivants équivalents et cas construits**
  (cycle 157, #450) : la plage passe de 55,2 % à 98,2 % (163 mutants : 160 tués, 3 équivalents ; ~10 min sur 2 cœurs).
  Restent trois mutants équivalents : `<=` au lieu de `<` dans la garde de l'arc de `canHop`
  et `>` au lieu de `>=` dans la distance aux obstacles de `createFrog` (une égalité exacte de
  réels calculés, hors de portée d'un test honnête), et l'objet `DRAW` vidé (`{}`), dont
  `hopDrawAt` réécrit les trois champs avant toute lecture. Les tests de naissance et de
  grille (`frog.spec.ts`, « #450 ») reposent sur des cas trouvés par une recherche jetable
  (graines 1 et 7, bornes `hard` modifiées, terrain à `waterSide: -1`) : un changement du
  tirage de `createFish` ou du terrain du paludarium peut les rendre caducs, le test le dit
  alors par son assertion de départ (`isOnLand`, `firstLand`). Piège rencontré : une grille
  de pas 1/8 et une de pas 1/10 partagent des points (4/8 = 5/10) ; choisir un premier point
  émergé hors de ces points communs. (2026-11-06)
- **Passer un conteneur flex `row wrap` en colonne : préciser `nowrap`** (cycle 153, #268) :
  `flex-direction: column` seul garde `flex-wrap: wrap` ; un enfant à `flex-basis: 100%`
  (détail d'une alerte du bandeau bas) part alors dans une seconde colonne, à droite, sous
  l'aide-mémoire : « Pourquoi ? » n'était plus cliquable (e2e `guide-debutant.spec.ts` rouge
  en CI, captures et autres e2e verts). Écrire `flex-flow: column nowrap` et remettre la base
  de l'enfant à `auto`. (2026-11-05)
- **Remplacer les couleurs en dur des panneaux par les jetons : garder `rgb(20 20 24 / NN%)`**
  (cycle 153, #92) : `ui/panel-contrast.spec.ts` lit les feuilles en texte et relève les fonds
  translucides par le motif littéral `background: rgb(20 20 24 / NN%)` pour vérifier leur
  opacité. Les écrire `rgba(layout.$panel-background, …)` ferait passer le test sans plus rien
  vérifier. Seuls les hex pleins (`#141418`, `#e8e6e3`, `#5fbfa3`) passent par
  `layout.$panel-…` ; le CSS produit est le même. (2026-11-05)
- **Règle de téléphone d'un composant placée avant la règle commune** (cycle 153, #318) : le
  bloc `@media (max-width: 480px)` de `control-panel.scss` est au milieu de la feuille ; une
  règle de même spécificité écrite plus bas (`.control-panel__row--halves > *`) l'emporte
  malgré la requête média. Doubler la classe (`.control-panel__row.control-panel__row--halves`)
  ou écrire la règle après la règle commune. (2026-11-05)
- **Sortir un morceau de gabarit dans un composant enfant : les classes du parent ne s'y
  appliquent plus** (cycle 149, #255) : avec l'encapsulation émulée, les sélecteurs de
  `control-panel.scss` portent l'attribut du panneau ; la fiche d'espèce sortie dans
  `species-sheet.ts` n'aurait gardé ni `control-panel__note`, ni `__button--compact`, ni
  `__sheet-status`. Recopier dans la feuille de l'enfant les seules valeurs utiles (classes
  propres `species-sheet__…`), poser `display: block` sur l'hôte (élément personnalisé
  `inline` par défaut) et garder les attributs de l'ancienne racine sur l'hôte (`role`,
  `id`, `data-…`) pour que tests et e2e ne changent pas. (2026-11-05)
- **Sortir une section du panneau « Réglages » : garder le `fieldset` dans le panneau**
  (cycle 256, #697, ADR 0161) : un composant `app-…` autour du `fieldset` casse
  `:scope > fieldset` (e2e), la bordure `section + section` et les colonnes. Sélecteur
  d'attribut `fieldset[app-…-section]` (permis par `eslint.config.js` pour
  `ui/control-panel/*-section.ts`), et dans la feuille de la section les groupes de
  `_panel-controls.scss` dont elle a besoin, dans l'ordre du fichier : un groupe oublié ne
  donne aucune erreur, seulement des styles perdus. Comparer les styles calculés de chaque
  élément avant et après (`getComputedStyle` et `getBoundingClientRect` sur
  `app-control-panel *`, plusieurs états et tailles d'écran). (2026-11-19)
- **Règle d'une requête média du panneau qui vise un élément de section : elle part avec la
  section** (cycle 257, #697) : `[data-catappa-note]` et `[data-treatment-sources]`, masquées
  en deux colonnes dans `control-panel.scss`, portent l'attribut d'encapsulation du panneau ;
  restées là, elles ne masquent plus rien une fois l'élément dans « Eau » ou « Soins », et
  « Sauvegarde » part en troisième colonne à 1280 × 720 (#488). Avant d'extraire une
  section, chercher dans `control-panel.scss` tout sélecteur (attribut ou classe) d'un de ses
  éléments, et le recopier dans la feuille de la section, dans la même requête. Relevé des
  styles réutilisable : états « soins » et « soins, message » à 1280 × 720 obligatoires.
  (2026-11-20)
- **`npm run verify` en arrière-plan et édition du même clone** (cycle 256) : le build lit les
  fichiers au moment où il passe ; une vérification de `main` lancée avant de commencer à
  coder échoue (ou réussit) sur un état mélangé. Attendre sa fin, ou la lancer dans un autre
  worktree. (2026-11-19)
- **Mutation hebdomadaire en CI** (décision de Mathis du 2026-11-12, #444) : le workflow
  `Mutation hebdomadaire` mute tout `src/app/sim` chaque dimanche en 12 lots et publie le bilan
  par fichier sur la branche `equipe` (`mutation/hebdo/AAAA-MM-JJ.md`, `dernier.json`, trié du
  plus faible score au plus fort). Pour un cycle de dette sur la mutation : partir de ce bilan
  plutôt que de relancer Stryker sur un gros fichier ; pour vérifier un correctif, ne muter que
  les fonctions touchées. Mathis peut aussi lancer le workflow à la main sur une liste de fichiers.
- **Test de mutation d'un gros fichier de `sim` : hors de portée d'une session** (cycle 148,
  #235) : `npx stryker run --mutate src/app/sim/frog.ts` instrumente 466 mutants, et les
  tests qui les couvrent (`frog.spec.ts`, `triton.spec.ts`, ~36 s à eux deux sans
  instrumentation, plusieurs simulations de 20 000 pas) tournent pour presque chacun : bien
  plus d'une heure sur 2 cœurs. Lancer d'abord la mesure en arrière-plan, sur une plage de
  lignes (`--mutate src/app/sim/frog.ts:1-150`) par session, et consigner le score de
  chaque plage. Un petit fichier (`treatment-text.ts`, 123 mutants) prend ~30 s. (2026-11-05)
  Scores par plage : `1-140` → 95,24 % (cycle 148) ; `141-300` → **98,16 %** (cycle 201 :
  163 mutants, 155 tués, 5 délais, 12 min 16 sur 2 cœurs). Survivants de `141-300` : la
  tolérance `- 1e-9` de `canHop` (`<` → `<=`) et la borne `>= wallMargin` de `createFrog`,
  tués en construisant l'égalité exacte en flottant (milieu de l'arc à s = 1/2 avec
  `hopHeight` négatif ; sphère décalée sur un seul axe, rayon `d - wallMargin` exact quand
  `wallMargin ≥ d / 2`) ; l'objet par défaut `DRAW` (l. 293) est **équivalent** : ses trois
  champs sont réécrits par `hopDrawAt` avant toute lecture.
  `301-549` (cycle 572, `frog*`, `triton*` et `newt*` seulement, hors `SANS_COUVERTURE`) :
  53,73 % → **97,76 %** (268 mutants, 261 tués, 1 délai, 6 survivants, 1 min 45). Les parcours
  longs ne voyaient ni le côté d'évitement, ni l'ordre des essais d'un saut : `frog-pas.spec.ts`
  compare **un seul pas** depuis un état construit à un calcul refait dans le test. Six
  équivalents : `direction * 2 + 1` au lieu de `- 1` devant `π` et `- π` au lieu de `+ π` dans
  la sortie (même angle modulo 2π, à l'arrondi près) ; `'libre'` vidé (`canHop` ne compare
  qu'à `'terre'`) ; `attempt <= 2` (le troisième essai reprend la portée minimale, déjà
  refusée partout) ; `<=` et `>=` dans `clamp` (à la borne, même valeur). Un tirage pile égal
  à un seuil se construit en inversant `deriveSeed` (chaque étape de murmur3 est inversible) :
  graine 3016325243, créneau 2, tirage 1/2 exactement. (2026-12-29)
- **Tests Node d'un outil écrit en TypeScript** (cycle 148, #384) : `scripts/*.test.mjs` peut
  importer `../e2e/outils-pixels.ts` directement (Node 22 efface les types, `import type`
  compris) ; Node affiche l'avertissement `MODULE_TYPELESS_PACKAGE_JSON` (paquet sans
  `"type": "module"`), sans effet sur le résultat. Ajouter `"type": "module"` à `package.json`
  pour le faire taire changerait la lecture de tous les `.js` du projet : pas pour un
  avertissement. (2026-11-05)

- **Un bouton de plus dans une rangée du panneau : il sort de sa colonne, sans erreur** (cycle
  140, #419) : `.control-panel__row` ne passe pas à la ligne ; le troisième bouton de « Bacs et
  meubles » débordait sous la section « Population » et l'e2e attendait 5 min un clic
  « intercepté » (`subtree intercepts pointer events`), tests unitaires, build et
  `cadrage-panneaux` verts (ce dernier n'ouvre pas la pièce). Modificateur
  `control-panel__row--wrap` ; regarder le panneau pièce affichée à 1280 × 720 après tout
  ajout au catalogue. (2026-11-03)
- **Captures faussées par un `ng serve` resté d'une autre campagne** (cycle 139, #40) : hors
  CI, Playwright réutilise un serveur déjà ouvert sur le port (`reuseExistingServer`). Un
  `ng serve` resté d'un essai précédent (compilation alors en erreur) a servi la première
  capture (`top.png`) avec le voile d'erreur de Vite par-dessus : fausse différence avec
  `main`. Pour comparer `main` et la branche, un worktree de `main` (lien vers
  `node_modules`), un port par côté (`E2E_PORT=4320`, `4330`) et un `CAPTURE_DIR` par côté ;
  relever les PID des serveurs restés (`ps aux | grep "[n]g serve"`) et les arrêter avant.
  (2026-11-03)
- **`pkill -f <motif>` tue aussi le shell de l'outil Bash** (cycle 138) : la ligne de
  commande du shell contient le motif (`ng `, `playwright test`…), il se tue lui-même (sortie 144) et la suite de la commande n'est pas exécutée. Lancer les longues commandes avec
  `nohup sh -c '… > journal 2>&1' &` et, pour arrêter, viser des PID relevés à part
  (`ps aux | grep "[p]laywright"`). (2026-11-03)
- **Écrire un signal dans le `stop()` de l'hôte (destruction) : une image de plus en
  attente** (cycle 137, #411) : sans zone, `signal.set()` planifie une détection de
  changements par `requestAnimationFrame` ; deux tests de l'hôte (« libère tout à la
  destruction », « sans effet après la destruction ») vérifient qu'aucune image n'attend après
  `fixture.destroy()` et échouent (`frames.pending.size` 1). Appeler le service directement
  (`ambientSound.setScene(null)`) sans toucher aux signaux du composant. (2026-11-03)
- **Compter les `AudioContext` en e2e** (cycle 137, #411) : Chromium headless crée un
  contexte sans périphérique audio, sans erreur. Remplacer `window.AudioContext` par une
  sous-classe qui compte créations et `close()`, posée par `page.addInitScript` avant
  l'application (`e2e/sons-ambiance.spec.ts`) ; ne jamais vérifier le signal. Un clic sur
  « Réglages » est déjà un geste : un choix « actif » mémorisé crée le contexte à ce clic.
  (2026-11-03)
- **Lire la source d'un module `.ts` dans un test unitaire** (cycle 137, #411) : `import src
from './m.ts' with { loader: 'text' }` fonctionne sous `ng test` comme pour une feuille
  SCSS, mais TypeScript refuse l'import d'un `.ts` : le précéder de `// @ts-expect-error`
  (voir `core/ambient-sound/ambient-sound.spec.ts`, qui vérifie qu'aucun import ne vient de
  `sim/`). (2026-11-03)
- **Parcours e2e à la touche Tab : une image par appui** (cycle 136, #407) : sous le rendu
  logiciel, `page.keyboard.press('Tab')` attend une image (~1,8 s en 1280 × 720, ~1 s en
  800 × 600), et chaque `page.evaluate` en coûte une autre. Un parcours des ~100 contrôles
  (réglages ouverts) relu à chaque appui dépassait 4 min. Consigner le focus dans la page par
  un écouteur `focusin` posé avec `page.addInitScript` (styles calculés compris), lire le
  journal une seule fois à la fin, et parcourir en 800 × 600 (`e2e/clavier-focus.spec.ts`,
  1,9 min). (2026-11-03)
- **Lire une feuille SCSS dans un test unitaire** (cycle 136, #407) : pas de `node:fs` dans
  `ng test` (pas de types Node, bundle esbuild). `import x from './_f.scss' with { loader:
'text' }` fonctionne (attribut d'import du builder Angular), avec la déclaration de module
  `ui/scss-text.d.ts`. Voir `ui/panel-contrast.spec.ts`. (2026-11-03)
- **`/* … */` écrit dans un commentaire JSDoc le referme** (cycle 262, #721) : la fin `*/` du
  texte termine le commentaire, la suite devient du code, et esbuild signale une « chaîne non
  terminée » des dizaines de lignes plus bas (dans la carte des sources). Écrire « commentaires
  de bloc » en toutes lettres. (2026-11-20)
- **Valeur en dur dans une feuille d'interface : `ui/charte-jetons.spec.ts` échoue** (cycle 262,
  #721) : couleurs, rayons chiffrés et opacités autres que 0 et 1 passent par un jeton de
  `ui/_panel-layout.scss` (en ajouter un si besoin). Une nouvelle feuille s'ajoute à la liste
  `SHEETS` du test, sinon elle échappe au contrôle. (2026-11-20)
- **`npm run verify` sur `main` en arrière-plan pendant qu'on code : il lit le travail en
  cours** (cycle 127, #363) : lancé sur `main` puis suivi de modifications dans le même clone,
  le build (après formatage, lint et unitaires) a compilé les fichiers déjà modifiés et
  échoué. Pour mesurer `main` sans attendre, un worktree séparé (`git worktree add <dossier>
origin/main`, `node_modules` en lien symbolique) ; il sert aussi aux captures « avant ».
  (2026-11-02)
- **Mesurer le temps d'image en local : ~0,6 s par image en 1280 × 720** (cycle 127, #363) :
  le rendu logiciel du navigateur headless est si lent que les écarts d'une scène à l'autre se
  perdent dans le bruit. Servir `dist/aqfish/browser` (`python3 -m http.server`), mesurer
  l'intervalle moyen entre `requestAnimationFrame` sur 6 s en 640 × 360, trois fois par
  scène (médiane), avant et après dans la même session. (2026-11-02)
- **E2e qui modifie la sauvegarde puis recharge : l'application la réécrit en partant**
  (cycle 122, #361) : `localStorage.setItem` puis `page.reload()` ne suffit pas, le
  `pagehide` de la page quittée enregistre l'état courant par-dessus la modification (la page
  rechargée était restée « Pause », cure à 0). Poser le texte modifié avec
  `page.addInitScript((t) => localStorage.setItem('aqfish.sauvegarde', t), texte)` avant
  `reload()` : il s'exécute dans le nouveau document, avant l'application. (2026-11-01)
- **« Réglages » refermé reste dans le DOM** (cycle 114, #344) : après un second clic sur
  « Réglages », `.control-panel` existe encore (masqué) : `toHaveCount(0)` échoue au bout de
  60 s ; attendre `toBeHidden()`. `toHaveCount(0)` ne vaut que quand l'éditeur de décor l'a
  remplacé (`startEditing`). (2026-10-31)
- **Test unitaire de l'hôte qui relit la sauvegarde : pas de `seed=` dans l'URL** (cycle 114,
  #344) : `seed=`, `environnement=` ou `population=` décrivent le monde et la sauvegarde n'est
  pas restaurée (`hasWorldParams`) ; ouvrir `create('?camera=three-quarter')` ou `create('')`.
  (2026-10-31)
- **Caméra hors orbite : ne pas appeler `controls.update()`** (cycle 113, #343) : avec
  `OrbitControls` désactivés, `update()` ramène encore la distance caméra-cible dans
  `[minDistance, maxDistance]` et la cible dans la sphère `maxTargetRadius` : une pose libre
  dans la pièce « saute » vers le bac. Placer `camera.position`, `controls.target` et
  `lookAt` à la main (`AquariumView.applyFreeState`) ; `setPose` (avec `update()`) seulement en
  revenant à l'orbite. (2026-10-31)
- **Aide-mémoire « Commandes » : une ligne de plus au plus** (cycle 113, #343) : à
  1280 × 720 il doit tenir sans défilement (`e2e/cadrage-panneaux.spec.ts`, seul test qui le
  voit, en CI part 1/6) ; un groupe de 4 lignes l'a fait déborder, tests unitaires verts. Une
  nouvelle touche : une ligne dans un groupe existant, description de 38 caractères au plus.
  Ouvert, il apparaît dans 9 captures d'interface, qui changent avec lui (`x ≥ 968`).
  (2026-10-31)
- **Test du fond d'écran qui attend la lecture d'`aqfish-fond.json` : poser la globale**
  (cycle 111, #332) : depuis #332, le fichier n'est lu que dans le paquet (globale
  `aqfishFond`) ou en `file://` ; un test unitaire ou e2e en `?fond=1` sans globale ne lit
  plus rien et démarre aussitôt (source `sauvegarde` ou `defaut`). Pour tester le fichier,
  poser `window.aqfishFond = { config: null, fps: null }` (`packageGlobal` dans
  `aquarium-host.spec.ts`, `asPackage` dans `e2e/fond-ecran.spec.ts`). (2026-10-30)
- **Repère clair sur un mur latéral de la pièce : il traverse l'eau en vue de côté** (cycle
  108, #324) : la cimaise reprise sur les murs de gauche et de droite (à 25 cm au-dessus du
  bac) se voyait, en vue `side`, comme un trait gris en travers de l'eau, au fond du bac ; les
  vues trois-quarts et de dessus n'en montraient rien. Murs latéraux sans repère, en
  `fondScene` (plus sombre que le `koiNoir` du fond) : le coin se lit, l'eau garde sa teinte.
  Pour tout objet sur un mur latéral, regarder `side-piece` et `side-piece-grand-bac`.
  (2026-10-30)
- **Paroi opaque sous la surface de l'eau du bassin : l'eau vire au gris** (cycle 107, #190) :
  la berge d'un bassin ovale entre dans la boîte d'eau (translucide, opacité 0,3) ; vue de
  trois-quarts, sa paroi de terre claire (`sableSombre`) se lisait à travers l'eau et la passe
  palette ramenait le mélange au gris, sur un tiers du bassin. Une paroi `rocheSombre` (comme
  les côtés de la margelle) garde la teinte de l'eau. Regarder la vue trois-quarts, pas
  seulement la vue de dessus. (2026-10-30)
- **Page ouverte en `file://` : trois refus de Chromium** (cycle 106, #279) : (1) le routeur
  d'Angular réécrit l'URL à la navigation initiale (`history.replaceState`) et lève
  `SecurityError` dans un document `file://` (routeur retiré, ADR 0079) ; (2) `fetch` d'un
  fichier voisin échoue toujours (« URL scheme "file" is not supported »), même avec
  `--allow-file-access-from-files` : passer par `XMLHttpRequest` (statut 0 en cas de succès) ;
  (3) sans ce drapeau, les modules ES de la page voisins sont refusés aussi. Seule
  `npm run paquet-fond` (page réelle en `file://`) l'a montré : les e2e passent par `ng serve`.
  (2026-10-30)
- **Tester l'existence d'un fichier voisin en `file://` : erreur en console s'il manque** (cycle
  568, #349) : `XMLHttpRequest` sur un fichier absent écrit « net::ERR_FILE_NOT_FOUND », même
  avec `onerror` géré. Lire d'abord la liste du dossier (`./`), que Chromium rend avec une ligne
  `addRow("nom",…)` par fichier dès que `--allow-file-access-from-files` est là, et ne demander le
  fichier que s'il y figure ou si la liste est illisible. (2026-12-28)
- **Endurance en e2e : la simulation avance au rythme du rendu** (cycle 106, #279) : en rendu
  logiciel, à 1280 × 720, 45 s réelles à `vitesse=4` n'ont fait que 32 s simulées (pas
  bornés par image, `maxStepsForSpeed`). Réduire la fenêtre (`setViewportSize` 320 × 180)
  pour viser des minutes simulées. (2026-10-30)
- **Documentation de Wallpaper Engine inaccessible** (cycle 106) : la lecture de
  `docs.wallpaperengine.io` a été refusée (autorisation non accordée en session automatique) ;
  ne pas la contourner, marquer « à vérifier par Mathis » ce qui en dépend. (2026-10-30)
- **`control-panel.scss` au bord du budget de style** (cycle 105, #323) : `anyComponentStyle`
  plafonne à 8 kB (`angular.json`) ; le panneau en est à ~7,9 kB. Les tests unitaires et
  l'e2e passent, seul `ng build` échoue (« exceeded maximum budget »). Réutiliser les classes
  existantes (`control-panel__tanks` pour une liste, `control-panel__warning`), imbriquer
  sous le sélecteur déjà présent, ou sortir un sous-composant. (2026-10-30)
- **Panneau des réglages à 1280 × 720 : pas une ligne de plus** (cycle 101, #316) : en
  deux colonnes de hauteur fixe, la moindre ligne ajoutée au cas par défaut (un seul bac)
  pousse « Sauvegarde » dans une troisième colonne hors du panneau ; seul
  `e2e/cadrage-panneaux.spec.ts` (débord horizontal, part 1/6) le voit, tests unitaires et
  captures restant verts. Toute nouvelle commande du panneau doit être conditionnelle
  (ici : renommage dès deux bacs) ou remplacer une ligne ; lancer cette spec en local.
  (2026-10-29)
  Depuis le cycle 121 (#362, onze espèces au bac tropical), la section « Population » défile
  seule à ce format (`max-height: calc(100vh - 350px)`) : ajouter une espèce ne déborde plus,
  mais toute autre section reste soumise à cette règle. `control-panel.scss` est à ~7,94 kB.
  Depuis le cycle 122 (#361), la section « Soins » (conditionnelle : malades ou traitement)
  raccourcit cette liste par la variable `--soins` posée sur le panneau
  (`max-height: calc(100vh - var(--soins, 350px))`) : une variable plutôt qu'une règle, faute de
  budget de style (~7,96 kB). Mesuré : panneau sans débord à 1280 × 720 avec la section
  affichée et le plus long message (sel avec néons).
  Depuis le cycle 126 (#370), cette hauteur est arrondie à un nombre entier de lignes
  d'espèce (`round(down, …, 46px)`, lignes de 40 px espacées de 6 px, mêmes hauteurs en
  Inter et en DejaVu Sans) : changer la hauteur d'une ligne d'espèce oblige à reprendre ces
  constantes ; `e2e/cadrage-panneaux.spec.ts` (« aucune ligne d'espèce coupée ») le voit.
- **Fonction déjà livrée sous le même nom** (cycle 101, #316) : `renameTank` existait dans
  `sim/room-state.ts` depuis le lot 2 (ADR 0073), sans être utilisée par l'interface ; en
  écrire une seconde a donné « Multiple exports with the same name » au build des tests.
  Avant d'ajouter une fonction de la roadmap, chercher son nom (`grep -rn "export function
<nom>" src`) et le tableau des modules de `docs/ARCHITECTURE.md`. (2026-10-29)
- **Prettier sur `docs/` réaligne tous les tableaux** (cycle 98, #305) : `npx prettier
--write ../docs/ARCHITECTURE.md` depuis `frontend/` a réécrit ~300 lignes (colonnes des
  tableaux), alors que `npm run format:check` ne regarde pas `docs/`. Ne formater que les
  fichiers de `frontend/` ; vérifier `git diff --stat` avant de commiter de la doc.
  (2026-10-29)
- **`pkill -f playwright` tue sa propre commande** (cycle 91, #291) : le motif apparaît dans
  la ligne de commande du shell qui lance `pkill` ; enchaîné à un `npx playwright test` dans
  le même appel, tout s'arrête (code 143 ou 144) sans rien lancer. Arrêter les processus dans
  un appel à part, ou viser un PID (`pgrep -f "ng serve"`). Lancer les e2e longues en tâche de
  fond (`nohup sh -c '…' &`) : un appel d'outil est coupé au bout de 10 min. (2026-10-28)
- **Identifiant d'environnement : lettres minuscules seulement** (cycle 87, #271) :
  `environnement=` n'accepte que `^[a-z]{1,20}$` (`core/capture/capture-params.ts`) ; un
  identifiant à tiret (`eau-froide`, essayé d'abord) est ignoré **sans erreur** et l'URL
  retombe sur le bac tropical : les captures du nouvel environnement montraient le bac
  tropical, tests unitaires et e2e du panneau verts. D'où `eaufroide`. Regarder la première
  capture d'un nouvel environnement avant de conclure. (2026-10-27)
- **Parts de la CI e2e : réparties par durée, pas par nombre de tests** (cycles 81 et 125,
  #260, #281) : `playwright test --shard=N/M` coupe la liste en tranches contiguës de même
  **nombre** de tests, fichiers entiers ; les fichiers lents se suivent dans l'ordre
  alphabétique (`camera-libre…` à `environnement…`) : part 2 à 29 puis 37 min, part 6 à
  12 min, sur la même CI (#248, #260). Depuis #281, `npm run e2e` passe par
  `scripts/parts-e2e.mjs` : avec `--shard=N/M` (seule option que passe la CI), il répartit
  les **fichiers** selon `e2e/durees.json` (plus long d'abord, dans la part la moins
  chargée ; fichier inconnu = durée moyenne) et ne lance que ceux de la part N ; sans
  `--shard`, ou avec des fichiers choisis, Playwright tel quel. La CI affiche la durée de
  chaque test (rapporteur `list`) et, en tête de part, la liste et la durée estimée.
  - **Remesurer** quand un fichier change beaucoup de durée ou qu'une part dépasse 25 min :
    télécharger les journaux des 7 parts
    (`gh api repos/{owner}/{repo}/actions/jobs/<id>/logs > p1.txt`, identifiants dans
    `commits/<sha>/check-runs`), puis `node scripts/parts-e2e.mjs --mesurer p*.txt`
    (réécrit `e2e/durees.json`) et le committer. Donner les journaux de **plusieurs séries**
    (moyenne par fichier) : une seule série garde l'écart de sa machine la plus lente.
  - **Vérifier une répartition** sans rien lancer :
    `for i in 1 2 3 4 5 6 7; do npm run e2e -- --shard=$i/7 --list | tail -1; done` (total =
    `npx playwright test --project=e2e --list`).
  - Les machines de la CI varient de ±30 % pour un même lot de tests (part 2 : 28,9 puis
    37,5 min, mêmes 63 tests) : au cycle 125, ~130 min de tests au total, soit ~22 min par
    part au mieux ; une part peut encore atteindre 26 min sur une machine lente. Sous 25 min
    à coup sûr : alléger les tests ou ajouter des parts (`ci.yml`, zone protégée).
  - Un test très long reste à découper (`dimensions-bac.spec.ts` : 5 min 20 en un test,
    deux depuis #281) ; une attente fixe qui attend un changement d'état devient
    `expect.poll` (`fond-ecran.spec.ts`). Les attentes fixes qui vérifient que **rien ne
    change** pendant une durée (`vues.spec.ts`, `panneau.spec.ts`) restent : sans elles, le
    test ne vérifie plus rien. (2026-11-01)
- **`DeviceOrientationEvent` en e2e : autorisation exigée ou non selon Chromium** (cycle 116,
  #346) : le Chromium local (1243) expose `DeviceOrientationEvent.requestPermission` (pas
  seulement Safari), celui de la CI non : un e2e ne doit supposer ni l'un ni l'autre. En
  local, elle répond `prompt` (donc refus) sauf si le contexte accorde
  `page.context().grantPermissions(['accelerometer', 'gyroscope'])`, et seulement pendant un
  geste (clic Playwright). Sans `localhost` ou HTTPS, l'API est absente (`about:blank` n'est
  pas un contexte sécurisé). `navigator.wakeLock.request` y est refusé (`NotAllowedError`).
  (2026-10-31)
- **`pointercancel` en test unitaire : `releasePointerCapture` manquant** (cycle 123, #346) :
  les contrôles d'orbite de Three.js écoutent `pointercancel` sur le canvas même désactivés,
  et appellent `releasePointerCapture`, absent de jsdom (erreur non gérée de Vitest, tests
  verts pourtant). Poser `canvas.releasePointerCapture = () => undefined` avant d'émettre
  l'événement. Minuteries : `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })`
  et `setTimeout` global dans le composant (pas `defaultView.setTimeout`). (2026-11-01)
- **Minuterie d'interface et rendu logiciel en e2e** (cycle 123, #346) : à 1280 × 720 sous
  SwiftShader, une image du mode immersif peut durer plusieurs secondes ; une interface cachée
  après 5 s seulement disparaissait entre deux assertions, et un appui (`pointerdown` puis
  `pointerup` envoyés en deux appels Playwright) devenait un appui long. Exiger aussi un
  nombre d'images rendues avant de cacher, envoyer les deux événements d'un toucher dans un
  seul `evaluate`, et rendre l'interface par une touche du clavier avant de cliquer. Un clic
  Playwright en délai court (`timeout: 5_000`) peut aussi échouer **après** avoir cliqué
  (« waiting for scheduled navigations ») : ne pas le réessayer à l'aveugle. (2026-11-01)
- **Deux vues WebGL à la fois : e2e en délai dépassé** (cycle 115, #345) : le mode immersif
  a sa propre `AquariumView` ; tant que l'hôte continuait de rendre derrière le plein cadre,
  le parcours à 1280 × 720 dépassait 2 min en rendu logiciel. Suspendre la boucle de l'hôte
  (`setRenderingSuspended`) pendant toute vue plein cadre ajoutée par-dessus. (2026-10-31)
- **Budget de style du panneau de réglages : 8 kB** (cycle 79, #237) : `control-panel.scss`
  approche déjà du plafond ; les styles des fiches (une soixantaine de lignes) l'ont porté à
  8,01 kB et `ng build` échoue (budget d'erreur 8 kB, `angular.json`), alors que tests et
  lint passaient. Ajouter le nouveau sélecteur aux règles communes existantes (bordure, fond,
  focus des boutons d'espèce) au lieu de les recopier, et lancer `npm run build` tôt.
  (2026-10-26)
- **Prouver « captures identiques à l'octet » en local** (cycle 84, #269) : le Chromium local
  (1243 via le lien ci-dessous) n'est pas celui de la CI, donc comparer aux captures de
  `captures/latest/` n'a pas de sens. Générer celles de `main` dans un worktree
  (`git worktree add ../aqfish-main origin/main`, lien vers `node_modules`, `E2E_PORT=4310`,
  autre `CAPTURE_DIR`) en parallèle des siennes, puis `cmp` fichier par fichier (~10 min
  chacune). Ne pas lancer `verify` sur `main` dans le clone pendant qu'on y modifie le code :
  il lit l'arbre de travail courant. (2026-10-27)
- **Serveur de `ng serve` orphelin après un `verify` interrompu** (cycle 79) : tuer
  `playwright test` laisse `ng serve --port 4300` tourner ; les captures lancées ensuite depuis
  un autre worktree le réutilisent et photographient l'ancien code (capture neuve en délai
  dépassé, captures du panneau identiques à `main`). Vérifier `ps aux | grep "ng serve"` et
  donner un autre port (`E2E_PORT=4310`). (2026-10-26)
- **`npm run verify` complet impossible en local en une session** (cycle 78, #236) : sur
  2 cœurs en rendu logiciel, l'e2e passe ~25 à 50 s par test (22 tests en 12 min, un test du
  récif en délai dépassé à 2 min) : plus de 3 h pour les ~300 tests. Lancer en local
  formatage, lint, tests unitaires, build et captures, puis seulement les specs e2e touchées
  (`npx playwright test --project=e2e e2e/ph.spec.ts …`) ; la suite complète tourne en CI
  (4 lots). Le dire dans la PR. Le lien `chromium_headless_shell-1194` (plus bas) est à
  recréer à chaque session. (2026-10-26) Obsolète depuis le cycle 217 (#629) : Playwright 1.63 attend directement la révision 1243.
- **Lancer une seule spec unitaire pendant un `verify`** (cycle 75, #233) : `ng test`
  reconstruit tout et dure ~3 min, et un second `ng` en parallèle du `verify` se dispute le
  cache. Pour une spec de `src/app/sim`, lancer Vitest directement depuis `frontend/` :
  `npx vitest run --globals src/app/sim/frog.spec.ts -t "233"` (quelques secondes, aucun
  fichier de `src/` touché donc aucun rechargement de l'e2e). Le `verify` reste la preuve
  avant la PR. (2026-10-26)

- **Voir l'inclinaison d'un petit amphibien sur capture** (cycle 74, #223) : à 1280 × 720 un
  triton fait une dizaine de pixels. Chercher par la simulation pure les instants où il saute
  de profil (vue `side` : cap ≈ ±π/2 ; vue `front` : cap ≈ 0 ou π), capturer à ces `time=`
  en 1920 × 1080 avec `deviceScaleFactor: 2` et `filtre=aucun`, puis recadrer autour des
  pixels orange (`#e07a2f`). Les positions ne dépendant pas de l'inclinaison, les mêmes
  instants servent avant et après. (2026-10-26)

- **`pkill -f "npm run verify"` tue son propre shell, pas le `verify`** (cycle 61) : le motif
  figure aussi dans la ligne de commande du shell qui lance `pkill` ; il se tue (code 144)
  avant les autres, et le `verify` visé continue. Deux e2e ont alors tourné ensemble sur le
  même serveur (délais dépassés sur `anemones-qa` et `axolotl-qa`). Arrêter par numéro de
  processus (`ps -ef | grep playwright`, puis `kill <pid>`), et vérifier qu'il ne reste
  aucun `playwright test` ni `ng serve` avant de relancer. (2026-10-24)
- **Modifier `src/` pendant un e2e recharge la page** (cycle 60) : le serveur de Playwright
  (`ng serve`, réutilisé hors CI) recompile et recharge l'application à chaque modification
  d'un fichier de l'application ; le test en cours repart d'un monde neuf (`data-aqfish-tick`
  petit, mode édition fermé) et échoue sans raison apparente. Ne pas toucher `src/` pendant
  un e2e ou des captures (les `*.spec.ts` unitaires, `e2e/` et `docs/` ne déclenchent rien).
  (2026-10-24)
- **Panneau « Réglages » à 1280 × 720 : une section de trop ouvre une troisième colonne**
  (cycle 135, #406) : avec `column-count: 2` et une hauteur bornée, une section ajoutée avant
  « Sauvegarde » (deuxième colonne déjà pleine) a poussé « Sauvegarde » dans une troisième
  colonne hors du panneau (`scrollWidth` 789 > `clientWidth` 530 : `cadrage-panneaux` échoue).
  Placée juste après « Décor », sans ligne d'aide, elle tient dans la première colonne
  (~60 px de marge, Inter comme DejaVu Sans). Mesurer le bas de chaque `fieldset` des deux
  colonnes (`getBoundingClientRect().bottom`) avant d'ajouter une section.
  Cycle 143 (#426) : une simple ligne de bouton ajoutée dans « Sauvegarde » a suffi à
  déborder **en CI seulement** (Inter local : 11 px de marge) ; le bouton est passé sur la
  ligne du titre (`control-panel__legend--row`, comme « Changer l'eau »), sans ligne de plus.
  Cycle 162 (#476) : l'éclairage et la raclette (deux lignes, +67 px dans « Eau ») ont fait
  passer « Accessibilité » en deuxième colonne et « Sauvegarde » en troisième. Compensé en
  raccourcissant la liste « Population » d'une hauteur de deux lignes d'espèce (`--soins` par
  défaut 470 px au lieu de 350, 570 px au lieu de 450 avec la section « Soins ») : quatre
  lignes visibles à 1280 × 720, la liste défile. Avec « Soins » affichée, « Sauvegarde » était
  déjà en troisième colonne sur `main` (non testé par `cadrage-panneaux`).
- **Panneau « Réglages » à 1280 × 720 : plus de place pour une section** (cycle 71, #207) :
  avant la section « Eau », le contenu laissait ~12 px de marge ; elle en prend ~107. Le
  panneau passe sur deux colonnes (`column-count: 2`, sections `break-inside: avoid`) au-delà
  de 900 px de large et en deçà de 900 px de haut. Mesurer `scrollHeight` et `clientHeight`
  du panneau dans chaque environnement avant d'ajouter une ligne. (2026-10-25)
- **Curseur `range` : `[value]` borné par l'ancien `max`** (cycle 60, #171) : avec
  `[attr.max]` lié dans un `@for`, Angular peut poser la valeur avant les bornes ; une valeur
  au-delà du `max` par défaut (100) est ramenée à 100. Écrire `min`, `max` et `step` en
  attributs statiques (posés à la création de l'élément), puis lier `[value]`. (2026-10-24)
- **`npx prettier --write ../docs` reformate toute la documentation** (cycle 86) : Prettier
  ne couvre que `frontend/` (`format:check`) ; lancé sur `docs/`, il réécrit des dizaines de
  fichiers Markdown sans rapport. Ne formater que les fichiers touchés, ou pas du tout les
  `.md`. Rattrapage : `git checkout HEAD -- docs` puis réappliquer ses propres changements.
  (2026-10-27)
- **Animal sombre sur la berge du paludarium** (cycle 86, #270) : un dos gris roche
  (`#45423e`) disparaît sur les racines et rochers de la berge en vue de trois-quarts. Pour un
  animal de couleur sombre, garder un contraste de clarté avec la roche (noir `koiNoir` taché
  d'une couleur vive) et regarder la capture `paludarium-three-quarter`. (2026-10-27)
- **Captures et `verify` en parallèle : e2e lents en délai dépassé** (cycle 54) : lancer
  `npm run captures` (port 4310) pendant l'e2e de `verify` partage le processeur ;
  `anemones-qa` « tentacules rouges… » (1,4 min seul) a alors dépassé son délai de 2 min.
  Relancer la spec seule avant de conclure à une régression, ou lancer les captures avant
  ou après l'e2e. (2026-10-23)
- **Capture « tracé des trajectoires » : `Unable to capture screenshot`** (cycle 51) : avec le
  navigateur 1243 sous le nom 1194 (voir ci-dessous), cette seule capture échoue en local, sur
  `main` comme sur la branche ; les 49 autres passent, et la CI la produit normalement. Ne pas
  en conclure à une régression. (2026-10-23)

- **Navigateur de Playwright absent : `chromium_headless_shell-1194`** (cycles 49 et 50) :
  Playwright 1.56 cherche `/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell`,
  alors que l'image fournit la version 1243 (`chrome-headless-shell-linux64/chrome-headless-shell`) :
  tous les e2e et captures échouent en 1 ms (« Executable doesn't exist »). Sans rien
  télécharger, créer le dossier attendu et un lien vers le binaire fourni (`mkdir -p
…-1194/chrome-linux && ln -s …-1243/chrome-headless-shell-linux64/chrome-headless-shell
…-1194/chrome-linux/headless_shell`), plus les fichiers vides `INSTALLATION_COMPLETE` et
  `DEPENDENCIES_VALIDATED`. Captures et e2e passent ensuite normalement. (2026-10-23) Obsolète depuis le cycle 217 (#629) : Playwright 1.63 attend directement la révision 1243.
- **`git checkout <fichier>` pour retirer un essai jetable efface aussi le travail en cours**
  (cycle 50) : le court-circuit de la passe palette (`vec4(color, 1.0)`, voir « Rendu ») posé
  par `sed` sur `render/palette-pass.ts` puis retiré par `git checkout` a ramené le fichier à
  sa version commitée, modifications du cycle comprises. Retirer l'essai par le `sed` inverse,
  ou copier le fichier avant l'essai. (2026-10-23)
- **Deux clones, un seul serveur e2e** (cycle 46) : Playwright réutilise un serveur déjà
  lancé sur son port (`reuseExistingServer` hors CI). Avec `npm run verify` de `main` encore
  en cours sur le port 4300, un `verify` lancé depuis un second worktree aurait testé le code
  de `main`. Pour travailler en parallèle, donner un autre port au second clone
  (`E2E_PORT=4310`, aussi pour `npm run captures`) ou arrêter le premier serveur ; un worktree
  peut partager `node_modules` par un lien symbolique. Le `verify` complet prend ~30 min en
  local (e2e sur un seul worker) : le lancer en arrière-plan et coder pendant ce temps.
  (2026-10-22)

- **npm 10 : `Cannot read properties of null (reading 'edgesOut')`** à l'installation
  d'un paquet. Solution : `npx -y npm@11 install <paquet>@<version>`. `npm ci` fonctionne
  normalement avec le `package-lock.json` existant. (2026-10-16)
- **Node 22.22.0** dans l'environnement des agents : Angular 22 refuse de démarrer. Rester
  sur Angular 21 (ADR 0001). (2026-10-16)
- **Maven Central et le portail Gradle sont bloqués** (403 de la politique réseau). Ne pas
  essayer de contourner. Le backend est en NestJS (ADR 0004). (2026-10-16)
- **WebGL en rendu logiciel** (SwiftShader) dans Chromium sans écran : fonctionne, mais
  lent. Ne jamais mesurer de performances ici ; garder les scènes de capture légères.
  (2026-10-16)
- **Navigateurs Playwright** préinstallés dans `/opt/pw-browsers` (révision 1243, celle de Playwright 1.63) : ne
  pas lancer `playwright install` dans l'environnement des agents, ni changer la version de
  `@playwright/test` sans vérifier que le navigateur correspondant existe. (2026-10-16)

- **Enchaînement des rôles** (mode continu) : chaque rôle déclenche le suivant avec
  `list_triggers` puis `fire_trigger`. Si ces outils manquent ou échouent, ne pas insister :
  la tâche « Relance » relance la chaîne dans l'heure. (2026-10-18)
- **Sessions réveillées après leur phase** : une session qui a ouvert une PR peut être
  relancée par les commentaires de QA ou de Revue. La nuit 0, Dev a ainsi poussé un correctif
  hors cycle (PR #13), sans passer par QA ni Revue. Règle : après la fin de phase, ne plus
  agir (`CLAUDE.md`, démarrage, étape 6). (2026-10-16)
- **Tags et releases refusés** (HTTP 403) dans les sessions des agents : la version se fixe
  dans `frontend/package.json` et c'est le workflow `release.yml` qui crée le tag, la
  release et le déploiement à la fusion. (2026-10-16)
- **Mots-clés de fermeture en anglais uniquement** : `Closes #N` ferme l'issue à la fusion,
  « Ferme #N » ne fait rien. (2026-10-16)
- **GraphQL GitHub indisponible** : `gh issue …`, `gh pr …`, `gh label list`, `gh release …`
  échouent (HTTP 403). Utiliser `gh api` (REST) : `.agents/outils/github-rest.md`. (2026-10-16)
- **Clone superficiel** (`--depth 1`) : seule `main` est suivie. Récupérer une autre branche
  avec une refspec explicite :
  `git fetch origin +refs/heads/<b>:refs/remotes/origin/<b>`. (2026-10-16)
- **Garde-fous de l'environnement** : modifier les réglages du dépôt est refusé (normal :
  interdit de toute façon), et une fusion de PR peut être refusée. Ne jamais contourner :
  étiquette `pret-a-fusionner` et signalement (voir `.agents/prompts/revue.md`). (2026-10-16)

- **`npm run verify` lit les sources en direct pendant l'e2e** (cycle 26) : `ng serve`
  surveille `src/` ; modifier un fichier pendant que `verify` tourne (sur `main` par
  exemple) fait tester l'e2e sur le code modifié. Attendre la fin de `verify`, ou travailler
  dans un autre worktree. (2026-10-20)
- **Serveur `ng serve` orphelin réutilisé** (cycle 37) : un `verify` interrompu laisse
  `ng serve --port 4300` tourner ; Playwright le réutilise (`reuseExistingServer` hors CI),
  y compris depuis un autre worktree : des captures « avant / après » sortent alors du même
  code (identiques à l'octet, à tort). Vérifier `ps -eo pid,args | grep '[n]g serve'` et
  l'arrêter avant de comparer. Ne pas utiliser `pkill -f "ng serve"` : le motif correspond
  aussi à la commande du shell qui l'exécute, qui se tue elle-même (code 144). (2026-10-21)
- **`npx prettier --write` sur `docs/*.md` réaligne tous les tableaux** (cycle 166) : passer
  Prettier sur `docs/SOINS.md` a réécrit ~100 lignes de tableaux sans rapport avec le
  changement. `npm run format` ne vise que `frontend/` : ne pas y ajouter `../docs` ;
  remettre un document touché par erreur avec `git checkout HEAD -- <doc>` avant
  d'y refaire la seule modification voulue. (2026-11-07)
- **Prettier sur une puce Markdown : retraits perdus et lignes fusionnées** (cycle 222, #635) :
  dans `docs/PIEGES.md`, Prettier recolle à la ligne précédente une ligne qui commence par
  « nombre + `)` » (`915) ;` se lit comme une liste numérotée) et retire le retrait des lignes
  qui continuent un code en ligne (`` `…` ``) coupé par un retour à la ligne. Ne jamais
  commencer une ligne de puce par `12)` ; garder un code en ligne sur une seule ligne quand il
  tient. Le passage « navigateur de Playwright introuvable » garde une commande coupée : ne
  pas le passer à Prettier. (2026-11-15)

## Tests

- **Durée du job unitaire : ce qui compte et les fausses pistes mesurées** (cycle 579, #1350) :
  - `environment 433s` dans la ligne `Duration` de `ng test` n'est pas du temps perdu : avec
    `isolate: false`, jsdom est chargé une fois par processus, mais Vitest recompte cette durée
    pour chaque fichier. Passer `sim/` en environnement `node` ne gagne donc rien (40 fichiers :
    22,7 s contre 23,0 s).
  - Sans effet non plus, mesuré en local : couverture v8 binaire (`callCount: false`, 41,5 s au
    lieu de 42,1 s, et des branches perdues), `--max-semi-space-size=64` (42,2 s au lieu de
    42,5 s), Vitest sans le constructeur Angular (40 % plus lent : modules non regroupés).
  - Une passe de `ng test` compile tout le programme de `tsconfig.spec.json`, interface comprise,
    même avec `--include` : 35 s en local, 7 s avec un programme réduit
    (`tsconfig.spec-longues.json`, option `--ts-config`).
  - Sans cache de durées (en CI), Vitest lance les fichiers du plus gros au plus petit :
    `world-feeder-graines-4-6.spec.ts` (106 octets, 115 s) partait en dernier et finissait seule.
    `PLUS_LONGUES` (`scripts/tests-couverture.mjs`) la met en tête, par `vitest.longues.config.ts`.
    En local, le cache cache le problème : comparer avec `CI=1`.
  - Une spec lourde l'est par quelques tests qui font avancer un monde : les tests de plus de
    1,5 s du journal du job sont ceux à sortir dans `<module>-simulation-longue.spec.ts`. Ne pas
    y dupliquer de gros jeux de données (`save-caracterisation` : 1 650 lignes, laissée couverte).
  - Vitesse de la simulation (cycle 586) : sphères englobantes des obstacles à la suite dans un
    tableau (`packedBounds`) et caps du banc calculés une fois par passe (`headingsOf`), environ
    10 à 13 % du temps d'un bac tropical. Fausse piste : écarter aussi chaque échantillon hors de
    portée dans `obstacleAvoidance` ne gagne rien de plus. Pour mesurer, regrouper `sim/world.ts`
    avec `npx esbuild --bundle --platform=node`, avancer un monde de 60 000 pas, alterner les
    deux versions (une mesure seule varie de ± 10 %) et comparer un hachage de `v8.serialize` du
    monde, qui distingue aussi `-0` de `0`, ce que le JSON des empreintes ne voit pas.
    Attention : `v8.serialize` peut donner des octets différents pour des valeurs égales (selon la
    représentation interne des nombres) : en QA, `main` comparé à `main` différait sur la graine
    tropicale 0. Comparer une forme canonique des valeurs (`Object.is(v, -0)` pour le zéro négatif).

  (2026-12-30)

- **Nouvelle spec `*-simulation-longue` : l'ajouter à `SANS_COUVERTURE`** (cycle 577, #424,
  `scripts/tests-couverture.mjs`) : oubliée, elle tourne avec la couverture (20 cas de 900 s au
  récif : 434 s, job unitaire annulé à 20 min) et `tests-couverture.test.mjs` échoue. Ce contrôle
  ne passe pas par `ng test` : lancer `node --test scripts/*.test.mjs` avant de pousser.
  (2026-12-30)
- **`time=` d'une capture de `DAY_CAPTURES` est ignoré** (cycle 526, #1327) : la boucle de
  `e2e/captures.spec.ts` écrit `time=${TIME_SECONDS}` **avant** la requête de la capture, et
  `URLSearchParams.get` lit le premier paramètre répété (comme `camera=`, que la boucle omet
  quand la requête en a un, mais pas `time=` ni `seed=`). `front-parade` à `time=34` et à
  `time=38.5` donnait la même image, à 30 s. `front-algues-brouteurs` (`time=600`) est donc
  pris à 30 s lui aussi. Contournement : choisir la population pour qu'un épisode tombe au
  temps commun (ici, le guppy mâle d'identifiant 2 de `guppy:4`, graine 42, parade à 30 s) ; le
  calendrier se calcule avec `boutRemaining` dans une spec jetable. Correction possible (zone
  non protégée) : omettre `time=` dans la boucle quand la requête en a un, au prix d'une
  capture `front-algues-brouteurs` changée. (2026-12-23)
- **Capture après import et fermeture des réglages : coins du tableau de bord peints autrement**
  (cycle 482, #1250) : le cadre du tableau de bord (`section.dashboard`) a une largeur qui suit
  ses textes, donc des bords sur des pixels fractionnaires (186,23 et 924,77 px en 1280 × 720).
  Après l'import d'une sauvegarde et la fermeture des réglages, Chromium peignait ses coins
  arrondis de deux façons selon les séries (7 pixels, une valeur de couleur d'écart ; 2 photos
  sur 4 en série, 16 sur 16 avec 4 navigateurs en parallèle). `repeindre(page, TABLEAU_DE_BORD)`
  juste avant la photo rend la capture stable (20 sur 20). Une nouvelle capture du même genre
  qui varie dans cette zone demande le même appel. (2026-12-18)
- **Capture d'un panneau centré par `translate(-50%, -50%)` : une tuile peinte à l'ancienne
  position** (cycle 475, #1241) : le verdict « avant d'acheter » grandit quand le pronostic
  s'affiche ; sa hauteur est fractionnaire, donc sa position aussi. Environ une photo sur six,
  Chromium gardait une tuile de 256 px peinte avant le déplacement : 48 pixels de coins arrondis
  différents, à mise en page identique. Attendre des images (`requestAnimationFrame`) ne suffit
  pas ; cacher puis réafficher le panneau (`repeindre` de `e2e/captures.spec.ts`) force une
  peinture complète. Pour vérifier une capture d'interface, la relancer une vingtaine de fois
  (`--repeat-each` dans une copie du test) et comparer les empreintes. (2026-12-17)
- **Champ de fichier caché dans un dialogue à piège du focus** (cycle 458, #1194) : le guide du
  débutant boucle Tab sur `FOCUSABLE`, qui prenait tout `input` ; un `<input type="file" hidden>`
  devenait le dernier élément et Tab sautait dans le vide (test « Tab et Maj+Tab restent dans le
  dialogue » en échec). Le sélecteur exclut `input:not([hidden])` ; un autre dialogue à piège
  du focus qui reçoit un champ de fichier caché demande le même soin. (2026-12-15)
- **Ponte du triton : le bouton « Nourrir » ne nourrit pas le couple, et un œuf à la fois**
  (cycle 464, #1210) : la ponte (`spawnEggsInPlace`) demande deux adultes nourris (faim sous
  `FED_HUNGER`) au dernier pas d'une période de `SPAWN_PERIOD` ; les tritons partent à 0,5, pile
  au seuil (pas en forme). « Nourrir » dépose au centre du paludarium, loin des tritons lents :
  au plus un des deux mange. Nourrir près de chaque triton (`feedInPlace(world, newt.x, newt.z)`)
  fait pondre en fin de période. La ponte n'existe qu'au pas fin (`stepEggsInPlace`), pas dans
  `advanceEcosystemInPlace` : un test de scénario sur les œufs simule au pas fin (`advanceInPlace`,
  environ 2 s pour 4 800 s de jeu avec deux tritons). L'œuf éclôt (`EGG_HATCH_TIME`, 180 s) avant
  la ponte suivante (600 s) : jamais deux œufs de triton à la fois, `eggs-at-least` 2 est
  inatteignable pour ce couple bien que valide. (2026-12-15)
- **Une condition ne peut pas lire « plus aucun » sans mémoire** (cycle 467, #1220) :
  `validateScenario` refuse une consigne déjà vraie sur le bac de départ, donc « œufs au plus 0 »
  est refusée, même placée après `eggs-at-least`. `egg-hatched` lit un souvenir de
  l'avancement (`ScenarioProgress.eggsSeen`, posé par `advanceScenario`) : fausse au départ,
  vraie quand le bac n'a plus d'œuf après en avoir compté un. L'avancement n'est pas sauvegardé :
  aucune rétrocompatibilité à prévoir. Tout nouveau souvenir de ce genre passe aussi par
  `advanceScenario` et doit garder « le même objet si rien ne change ». (2026-12-16)
- **Consignes séquentielles : une condition cochée n'est plus vérifiée** (cycle 460, #1200) :
  `advanceScenario` n'évalue que la consigne en cours ; une ration (`ration-at-most`) cochée tôt
  ne voit pas l'excès de nourriture donné ensuite. Pour qu'une contrainte tienne jusqu'au bout,
  la porter par la dernière consigne (`ration-kept-days`, durée et ration ensemble). De même,
  `fed` compte les granulés depuis le début du scénario : un repas donné avant la consigne la
  coche dès qu'on y arrive ; le texte le dit (« Le courant de la rivière »). (2026-12-15)
- **Courant : le cap des poissons de rivière ne se tourne pas vers l'amont en moyenne** (cycle
  457, #1192) : `applyCurrentInPlace` vire le poisson de rivière vers l'amont d'au plus
  `RHEOTAXIS_TURN` rad/s, mais l'errance, le banc et l'évitement des parois du pas de nage
  suivant le font tourner davantage : sur 2 000 pas au courant fort, le cosinus moyen entre cap et
  amont des danios reste proche de 0. Un test ou un texte qui promet « tête vers l'amont » est
  faux ; mesurer l'abscisse moyenne (le banc remonte et se masse côté amont). (2026-12-15)
- **Scénario parti à une autre saison : `seasonStartDay` n'est jamais enregistré** (cycle 456,
  #1191) : `World.seasonStartDay` (paramètre de capture `saison=`) place bien le calendrier du
  bassin, mais un bac exporté puis réimporté repartirait au 19 mai. Pour changer la saison d'un
  bac sans toucher à la sauvegarde, avancer `tick` **et** `time` (`placeStartDayInPlace`), avant
  de peupler le bac : peuplé d'abord, chaque animal vieillirait d'autant. `runFrom` de
  `non-regression.spec.ts` compte ses instants depuis le pas 0 : pour un bac parti plus tard,
  `runFromStart`. Côté textes : le test du catalogue anglais refuse toute lettre du français, y
  compris l'apostrophe typographique `’` (écrire `'`). (2026-12-14)
- **Roche calcaire dans un scénario : le filtre neuf ralentit sa dissolution, le décor limite sa
  taille** (cycle 455, #1190) : `limestoneRate` prend `WaterState.filter` pour le courant, or un
  bac de départ à `newFilter: true` le met à `NEW_TANK_FILTER` : la roche agit environ quatre
  fois moins vite. Partir d'un filtre mûr. Dans le décor tropical par défaut, « Agrandir »
  (`scaleDecorItem`) est refusé dès que la roche touche un voisin : l'échelle maximale n'est
  atteinte qu'à quelques places ; un test qui agrandit doit vérifier chaque pas (un `null`
  silencieux laisse la roche à la taille de pose). Le kit de dureté arrondit au nombre de gouttes
  **supérieur** : dès que le KH quitte 6, il affiche 7 gouttes. (2026-12-14)
- **Restes de nourriture d'un scénario : ils pourrissent en une demi-minute de jeu** (cycle 450,
  #1178) : un granulé posé disparaît après 30 à 45 s de jeu (`expiryAge`), soit moins de dix
  secondes réelles à la vitesse ×4 des scénarios. Les restes du bac de départ de « Trop à manger »
  ont donc pourri avant que l'élève ouvre la séance ; une e2e qui veut les siphonner importe le bac
  de départ en pause (`speed: 0`, midi figé), avec un `time` postérieur au lancement (sinon le
  siphon noté au journal précède `startedAt` et ne coche rien). En pause, la session du scénario
  ne relit le bac qu'aux relevés de l'eau, de la population ou de l'entretien : un clic sur
  « Nourrir » ne coche rien avant qu'on relance le temps. Le glissé du siphon doit partir du bac,
  pas du panneau du scénario (à gauche) : `sweepMouse` commence à 20 % de la largeur, sur le
  panneau. (2026-12-14)
- **Scénario guidé à deux bacs : la pièce n'est pas dans le bac** (cycle 449, #1177) : le bac de
  départ d'un scénario est importé seul, ce qui remplace la pièce ; un bac de quarantaine posé
  ensuite n'est pas dans `World`. Les conditions de quarantaine lisent la vue de la liste des
  bacs (`quarantineFacts`), passée à `scenarioFacts(world, …)`. Une e2e ne peut pas sauter à la
  fin par import de sauvegarde : la quarantaine disparaîtrait. Pour la voir en capture, cocher
  « Afficher la pièce » puis reculer la caméra (molette) : la vue trois-quarts cadre le seul bac
  affiché. (2026-12-14)
- **Un scénario guidé compte de 4 à 6 consignes** (cycle 448, #1176) : `classroom-scenarios.spec.ts`
  (« de 4 à 6 consignes chacun ») refuse un scénario de trois consignes, alors que
  `validateScenario` l'accepte. Prévoir quatre consignes dès l'issue. (2026-12-13)
- **Scénario guidé en e2e : le panneau disparaît quand un autre panneau s'ouvre** (cycle 445,
  #1172) : ouvrir le calendrier (`[data-maintenance]`) ou « Réglages » retire
  `[data-classroom-scenario]` du DOM (panneaux exclusifs) ; un `toHaveAttribute('data-step', …)`
  lancé avant de les refermer attend 60 s puis échoue sur « element(s) not found ». Refermer
  (second clic sur la puce, `fermerReglages`) avant de relire l'avancement. (2026-12-13)
- **Consigne « Nourrir » d'un scénario testée à gros pas** (cycle 445, #1172) :
  `feedAnimalsInPlace` fait manger d'un coup sans déposer de granulé, donc sans faire avancer
  `World.nextFoodId`, que lit la condition `fed` : elle reste fausse. Faire avancer le compteur
  à chaque repas simulé (`world.nextFoodId += 1`), comme le dépôt du bouton. (2026-12-13)

- **Les e2e ne sont pas vérifiées par le compilateur** (cycle 410, #1092) : `npm run lint` et
  `ng test` ne compilent pas `e2e/`, et Playwright efface les types sans les contrôler. Un champ
  retiré d'un type de `src/` (`KeyCommand.description`) laisse `e2e/aide-commandes.spec.ts` et
  `e2e/pluie.spec.ts` lire `undefined` : l'échec n'apparaît qu'en CI
  (`expected value must be a string`). Avant de retirer ou renommer un champ exporté, chercher
  ses lectures dans `e2e/` (`grep -rn "core/commands" e2e`), pas seulement dans `src/`.
  Même chose pour une **signature** de fonction (cycle 446, #1174) : `addDecorItem` passé de
  `(…, x, z, …)` à `(…, { x, z }, …)` restait appelée à l'ancienne dans quatre fichiers de
  `e2e/` ; elle renvoyait `null` et quatre e2e échouaient en CI seulement, une capture
  (`three-quarter-salvinia`) perdait ses plantes sans échouer. Chercher les appels avec
  `grep -rn "maFonction(" src e2e`.

- **Service workers bloqués dans Playwright** (cycle 375, #921, ADR 0213) : le worker du
  hors-ligne (`public/sw.js`) s'enregistre sur toute page ; il intercepterait les requêtes avant
  `page.route` (Playwright ne voit plus celles servies par le worker : `blockEngine` ne
  couperait plus rien) et garderait des fichiers d'un test à l'autre. `playwright.config.ts`
  pose `serviceWorkers: 'block'` ; un test du hors-ligne l'autorise
  (`test.use({ serviceWorkers: 'allow' })`), attend `data-aqfish-hors-ligne="pret"` sur
  `<html>` (fichiers gardés) avant `context.setOffline(true)`, et remet le réseau à la fin.
  `public/sw.js` est un fichier copié tel quel : ses lignes `PRECACHE` et `VERSION` sont
  réécrites par `scripts/generer-precache.mjs` au `postbuild`, ne pas les reformuler (test).
  Le build de développement de la CI e2e ne passe pas par `postbuild` : liste vide, le
  hors-ligne y repose sur les fichiers envoyés par la page. (2026-12-04)
- **L'interface suit la langue du navigateur : les tests sont réglés en français** (cycle 374,
  #1010) : depuis que l'anglais est proposé, un navigateur en anglais affiche l'interface en
  anglais. Celui de jsdom (tests unitaires) et le Chromium de Playwright (sans `locale`) le sont :
  `src/test-setup.ts` (option `setupFiles` du constructeur `unit-test`) et `use.locale: 'fr-FR'`
  de `playwright.config.ts` les mettent en français. Un test de l'anglais le dit :
  `test.use({ locale: 'en-US' })` en e2e, `BROWSER_LANGUAGES` ou `I18n.setLocale('en')` en
  unitaire (avec un `LOCALE_STORE` en mémoire, pour ne pas écrire le choix dans le
  `localStorage` partagé des autres tests). (2026-12-04)
- **`toBeDisabled()` sur une `<option>` désactivée : « enabled »** (cycle 373, #1009) : une
  option `disabled` (anglais « bientôt » de la liste « Langue ») est vue activée par
  Playwright 1.63, qui ne juge que le contrôle lui-même. Vérifier la propriété :
  `toHaveJSProperty('disabled', true)`. (2026-12-04)
- **Contrôle des textes en dur : faux positifs sur du CSS ou des liaisons d'hôte** (cycle 378,
  #1017) : `scripts/textes-en-dur.mjs` prend pour une phrase toute chaîne de deux mots, CSS
  compris (`linear-gradient(to right, …)` : écrire `90deg`, rendu identique), et pour une clé du
  catalogue toute chaîne `a.b` (`'colors.ink'` dans `host`). Les valeurs de `host` sont
  désormais lues comme des expressions de liaison (seules leurs chaînes entre guillemets
  comptent). Une fonction exportée qui construit un texte (`alertWhyLabel`) ne peut pas
  appeler `t` : en faire une méthode du composant, et tester le texte affiché. (2026-12-05)
- **Contrôle des textes en dur : toute chaîne d'une expression de gabarit est refusée**
  (cycle 379, #1018) : `{{ t(categoryKey(id, 'title')) }}` échoue (`'title'` n'est pas une clé).
  Exposer une méthode du composant (`categoryTitle(id)`) qui compose la clé. Le catalogue
  anglais refuse aussi l'apostrophe typographique (’) et les lettres accentuées (test
  `i18n.spec.ts`) : écrire `"tank's"` entre guillemets droits. (2026-12-05)
- **Contrôle des textes en dur : `@let` lu comme un texte ; catalogue sans blanc au bord**
  (cycle 380, #1026) : `@let parts = lists();` passait pour un texte visible ; le contrôle le lit
  désormais comme une expression. Une valeur du catalogue ne peut ni commencer ni finir par une
  espace (`i18n.spec.ts`) : un « deux-points » qui suit une balise (`</strong> : {{ x }}`) ne
  s'extrait pas en `' : {x}'` ; le composer selon la langue (`colon()` du wiki : `' : '` en
  français, `': '` en anglais). Une fonction exportée qui compose un texte (`decorEditorHint`)
  peut aussi recevoir `t` en paramètre : les tests lui passent le texte de référence
  (`formatMessage(FR[key], params)`). (2026-12-05)
- **Contrôle des textes en dur : une clé du stockage passait pour une clé du catalogue**
  (cycle 381, #1030) : `'aqfish.album.v1'` (forme `a.b.c`) était signalée « clé absente du
  catalogue ». Le préfixe `aqfish.` est réservé au stockage du navigateur : ne jamais commencer
  une clé du catalogue par `aqfish.`. Un message gardé dans un signal (album) se garde par son
  identifiant et se traduit à l'affichage (`noticeText`), sinon il reste dans la langue du
  moment où il a été émis. (2026-12-05)
- **Traduire un contrôleur de l'hôte : `aquarium-host.ts` est à sa limite de lignes**
  (cycle 387, #1038) : l'hôte est en exception de taille (`qualite-exceptions.json`) au chiffre
  près ; un port `t` de plus par contrôleur le fait échouer au lint. Passer la traduction en
  second paramètre du constructeur, par défaut `inject(I18n).t` (l'hôte crée ses contrôleurs
  dans son contexte d'injection), et la donner explicitement dans les tests des contrôleurs.
  Dans un test de l'anglais, un libellé français du catalogue peut aussi être un texte de
  `sim/` encore français (« Par jour » : distributeur et présentation du journal) : ne chercher
  les restes français que dans les zones traduites. (2026-12-06)
- **Test « aucun reste français » : les références des sources contiennent du français**
  (cycle 400, #1068) : la fiche du poisson rouge cite
  `OATA (peut vivre seul : 100 L pour un adulte)`, que le test confondait avec la valeur « peut
  vivre seul » du catalogue. Depuis #1094 (cycle 412), les précisions des références se
  traduisent (`ui/source-text/source-notes.ts`, clés `sourceNote.*` retrouvées par leur
  français, la plus longue d'abord, adresses web jamais touchées) ; seul le titre officiel
  « arrêté du … » reste français (`ENGLISH_EXCEPTIONS`). Une référence nouvelle ou modifiée
  dans `sim/` avec une précision française sans clé fait échouer
  `source-notes.spec.ts` : ajouter la clé (français mot pour mot, apostrophe comprise : `’` ou
  `'`). Dans un composant, ne lire que les lignes de la tranche : la fiche du wiki montre aussi
  la comparaison, l'alimentation et l'âge, encore français. (2026-12-09)
- **Traduire un nom affiché qui sert aussi de clé de recherche ou de tri** (cycle 401, #1069) :
  la recherche du wiki (`matchesWikiSearch`) ne connaît que les noms de `sim/` ; traduire le
  seul affichage laissait « Goldfish » à l'écran, introuvable en tapant « gold ». Filtrer dans
  `ui/` sur le nom de `sim/` **ou** le nom traduit (`wikiListsIn`). De même, décider d'un cas
  par la donnée (`minGroup ≤ 1`) et non par le texte affiché (`'peut vivre seul'`), qui change
  avec la langue. Dans un test de composant, le titre de la fiche du wiki
  (`.species-wiki__name`) contient aussi le nom scientifique : comparer par motif. (2026-12-08)
- **Clé d'un recueil de `sim/` écrite dans `ui/` : « clé absente du catalogue »** (cycle 399,
  #1055) : `advice.texts.key === 'advice.noProduct'` dans `ui/` est lu par le contrôle des textes
  en dur comme une clé du catalogue (forme `a.b`), absente puisque le catalogue la préfixe
  (`pharmacyText.advice.noProduct`). Exporter la clé depuis `sim/` (`NO_PRODUCT_ADVICE`) et
  comparer à cette constante. Dans un test « aucun reste français », une partie fixe que
  l'anglais garde telle quelle (« , version ») est un faux positif : ne chercher que les parties
  absentes du texte anglais de la même clé. (2026-12-07)
- **Lien dans un message traduit : blanc en tête du bouton dans `textContent`** (cycle 407,
  #1082) : le gabarit de `app-treatment-notice` (Prettier) met le titre du lien sur sa propre
  ligne ; Angular garde une espace en tête du bouton, non rendue (début d'un bloc en ligne) mais
  présente dans `textContent`. En français, elle se fond dans l'espace qui suit « ; en anglais,
  “ est collé au titre et le texte lu devient `“ Products…`. Un test qui compare le texte lu
  retire cette espace après le guillemet ouvrant ; Prettier remet le gabarit en l'état si on
  colle le titre au chevron. (2026-12-08)
- **Accord choisi par la simulation selon la règle française** (cycle 413, #1093) : « 1,5 an »
  est singulier en français (moins de deux), « 1.5 years » pluriel en anglais (tout sauf 1).
  Une clé `….one` / `….many` choisie par `sim/` avec la règle française donne « 1.5 year » en
  anglais. Choisir la clé par la valeur en séparant les cas où les langues divergent
  (`lifespan.one`, `lifespan.underTwo`, `lifespan.many`), chaque langue y mettant son accord ;
  les nombres décrits restent des nombres, chaque langue les écrit avec son séparateur
  (`sheetNumber`). (2026-12-09)
- **Contrôle « aucun français » de bout en bout : ce qu'il ne voit pas** (cycle 408, #1083) :
  `e2e/anglais-bout-en-bout.spec.ts` (outils : `e2e/outils-francais.ts`) ne repère que les
  accents `é è ê à ù ç` et sept mots outils. Un mot français sans accent passe (« Bon »,
  « Faim », « Malades » du bandeau, « Vue de dessus ») : regarder aussi les captures `*-en.png`.
  `innerText` lit les textes masqués visuellement (lecteur d'écran, `clip`) : le résumé lu de la
  santé y apparaît. « pour » est aussi un verbe anglais (exception `you pour`). Une lacune
  connue (`KNOWN_GAPS`) cite son issue ; la corriger, c'est aussi retirer son entrée.
  (2026-12-08)
- **Texte extrait dans le catalogue : captures identiques si le texte est recopié espaces
  réduits** (cycle 373, #1009) : Angular réduit les blancs d'un gabarit ; un paragraphe coupé
  sur deux lignes s'écrit sur une seule dans `ui/i18n/catalog-fr.ts`, apostrophes typographiques
  (’) et espaces gardées. Prouver l'identité par `cmp` des captures de `main` et de la branche
  (`-g "guide et parcours|avant d’acheter"`, une minute chacune). (2026-12-04)
- **Une `iframe` locale dans une page servie par `page.route` : bloquée par Chromium**
  (cycle 372, #918) : une page fournie par `route.fulfill` (même sous `http://association.test`)
  est vue comme publique, et l'`iframe` vers `http://localhost:4300` échoue en
  `net::ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS` (cadre `chrome-error://`, aucun message
  d'erreur dans la page, le test attend 90 s un contenu vide). `context.grantPermissions(['local-network-access'])`
  ne suffit pas pour une origine en `.test` ; il suffit pour une page servie sous
  `http://127.0.0.1:<port>/…` (autre origine que `localhost`, donc autre site pour le
  navigateur). Voir `e2e/integrer.spec.ts`. (2026-12-04)
- **Survoler un animal dans un e2e : deux sources d'instabilité** (cycle 369, #999) : le test
  « pointeur hors de tout animal » échouait parfois (cartel jamais affiché). 1) Le survol
  cherchait l'animal au plus une fois par 50 ms, sans recherche différée : `mouse.move(…,
{ steps: 4 })` envoie ses événements en rafale, et seule la première position (loin du néon)
  était cherchée quand ils arrivaient à moins de 50 ms d'écart. La dernière position est
  désormais cherchée à la fin de l'intervalle (`animal-spot-pointer.ts`) : tout limiteur de
  fréquence sur un pointeur garde la position finale. 2) La caméra suiveuse rejoint l'animal
  par un lissage qui n'arrive jamais (voir « Capture hors mode capture avec suivi d'animal ») :
  un e2e qui vise l'animal suivi au centre du canvas émule `reducedMotion: 'reduce'` (caméra
  posée d'un coup) et vérifie l'animal visé (`data-animal-id`) avant toute autre assertion.
  Avec `vitesse=0`, l'animal ne nage pas : ce n'est pas lui qui bouge. (2026-12-04)
- **`toBe(-x)` échoue quand `x` vaut 0** (cycle 325, #876) : `toBe` compare avec `Object.is`,
  et `-0` n'est pas `0`. Une naissance écrite `world.time - age` (0 au temps 0) ne vaut pas
  `-age` pour `age = 0` : écrire l'attendu par la même expression (`world.time - age`). (2026-11-28)
- **Ajouter un animal dans un e2e : la capacité du bac peut le refuser** (cycle 291, #809) : en
  mode soins, les compteurs sont bornés par la capacité (ADR 0172). Depuis #811 (ADR 0173), le
  bassin (3 koïs, 86 %) refuse une quatrième koï, le paludarium (2 sonneurs, 79 %) un troisième
  sonneur ou un triton, et il est sous le volume minimal d'un axolotl (75 L) : ces « + »,
  « Ajouter au bac » du wiki ou effectifs saisis plus grands y sont refusés (bouton
  `aria-disabled`, `click()` attend jusqu'au délai). Les tritons ne sont plus peuplés d'office :
  un e2e qui en a besoin les met par l'URL (`population=triton:2`, non bornée par la capacité).
  L'eau froide (98 %) refuse un troisième axolotl ; le bac tropical arrête les néons à 36. Pour
  tester un plafond technique ou un ajout, passer d'abord en mode décor (`passerEnModeDecor`,
  `e2e/outils-panneau.ts`) ; pour le plafond de la pièce, mettre aussi le bac tropical en
  décor. (2026-11-24)

- **E2e : ouvrir « Réglages » par `ouvrirReglages`, jamais par un clic direct** (cycles 266
  et 267, #722) : la fenêtre des réglages est **modale** ; son fond couvre toute la page
  (bouton « Réglages », barre des vues, tableau de bord, aide-mémoire, wiki, **et le bac**) et
  n'affiche qu'une catégorie. `ouvrirReglages(page, '<catégorie>')` ouvre la fenêtre ou, déjà
  ouverte, clique la catégorie ; `fermerReglages(page)` passe par « Fermer » (sans effet si
  la fenêtre est déjà refermée). Trois conséquences :
  1. un contrôle d'une autre catégorie est masqué (`hidden`) : `getByRole` ne le trouve plus et
     un clic attend jusqu'au délai ; changer de catégorie avant (l'import par
     `[data-section="sauvegarde"] input[type="file"]` marche sans, le champ masqué restant
     utilisable par `setInputFiles`) ;
  2. tout clic, glisser, molette ou appui sur la barre des vues, le tableau de bord ou le bac,
     et **toute mesure de pixels** (`canvasShot`, `countColors`, `vegetationPixels`, capture
     d'écran : le fond assombrit l'image) se font fenêtre fermée ;
     `dansReglages(page, 'Décor', () => decor(page).uncheck())` agit puis referme ;
  3. prendre la raclette ou le sécateur referme la fenêtre : relire leur état
     (`aria-pressed`) après `ouvrirReglages`.

  Repérer les cas : un script qui suit chaque test depuis `ouvrirReglages` (catégorie
  courante) et signale les jetons d'une autre catégorie ou les gestes hors fenêtre (méthode de
  la PR du cycle 267). (2026-11-21)

- **`getByRole` cherche une sous-chaîne du nom** : un bouton « Fermer les réglages » rendait
  `getByRole('button', { name: 'Réglages' })` ambigu (deux boutons, erreur « strict mode
  violation ») dans des dizaines d'e2e. Nommer les nouveaux boutons sans reprendre le nom
  d'un bouton existant, ou chercher avec `exact: true`. (2026-11-21)
- **Éléments en ligne d'un `@for` : aucun espace entre eux dans le texte** (cycle 197, #574) :
  Angular retire les nœuds de texte faits seulement d'espaces entre deux éléments (option
  `preserveWhitespaces` à `false`). Deux `<strong>` successifs d'un `@for` s'affichent espacés
  par leur marge, mais `textContent` et les lecteurs d'écran lisent « 10 gouttesKH ≈ 6 ». Un
  séparateur doit porter ses propres espaces en interpolation (`{{ ' · ' }}`, avec
  `white-space: pre`) ; tester `textContent`, pas seulement la capture. (2026-11-11)
- **Parcours Tab d'un panneau qui grossit : un test par section, repris par focus direct**
  (cycle 186, #544) : « au clavier : Tab jusqu'au bouton… » (`e2e/panneau.spec.ts`) tenait
  tout le panneau en un test ; chaque contrôle ajouté à « Eau » coûtait deux images (Tab, puis
  `toBeFocused`), et le test a dépassé deux fois son délai relevé à 4 min dans la CI de
  `main`. Relever encore le délai ne fait que reculer l'échéance. Découper par section : chaque
  test ouvre le panneau d'un clic, donne le focus (`locator.focus()`) au dernier contrôle
  vérifié par le test précédent, puis enchaîne les Tab ; la chaîne reste vérifiée maillon par
  maillon. Un nouveau contrôle va dans le test de sa section ; si une section dépasse ~15
  appuis, la couper à son tour. Le chemin depuis le haut de la page jusqu'à « Réglages » (~20
  appuis) ne relit plus le focus à chaque appui : journal `focusin` posé par
  `page.addInitScript`, relu tous les quatre appuis, appuis de trop défaits à Maj+Tab (3,2 →
  2,4 min sur une machine lente) ; il garde son délai de 4 min, avec seulement la courte section
  « Simulation » derrière lui. (2026-11-09)
- **Délai de 5 s de Vitest : la durée locale ne protège pas** (cycle 181, #525) : `catappa.spec.ts`
  (4 × 1 200 pas, ~0,6 s en local) a dépassé 5 s sur un runner chargé de la CI, code hors de
  cause. Une simulation dans un test (~1 000 pas d'un monde peuplé, ou ≥ 0,4 s en local) reçoit
  un délai explicite dès l'écriture (`it(…, () => { … }, 30_000)`), sans toucher aux assertions.
  Le relevé `npx vitest run --globals --reporter=json --outputFile=… src/app/sim` donne les
  durées par test (~3 min). (2026-11-09)

- **Clic sur le bac en e2e : refermer le panneau d'abord** (cycle 162, #476) : le panneau
  « Réglages » ouvert recouvre une partie du canvas et le tableau de bord ; Playwright attend
  alors indéfiniment que l'élément visé ne soit plus masqué (« subtree intercepts pointer
  events »), jusqu'au délai du test. Refermer le panneau (bouton « Réglages ») avant de
  cliquer sur le canvas ou sur une alerte. (2026-11-06)

- **Test unitaire de l'hôte qui rend des centaines d'images : délai de 5 s dépassé en CI**
  (cycle 153) : « limite les images par seconde (fps=, 30 par défaut) »
  (`aquarium-host.spec.ts`) crée deux hôtes et pousse 1 200 images ; il a pris 5,09 s sur la
  CI et échoué au délai par défaut de Vitest, sans rapport avec la PR. Un tel test reçoit un
  délai explicite (`it(…, async () => { … }, 20_000)`), sans toucher à ses assertions.
  (2026-11-05)
- **E2e : `projectToScreen` dans une boucle = trois allers-retours par point** (cycle 148,
  #384) : chaque appel relit la caméra, la cible et la boîte du canevas (deux
  `getAttribute`, un `boundingBox`), et chacun attend une image en rendu logiciel. Huit coins
  sous cinq préréglages : 120 allers-retours par test (`dimensions-bac.spec.ts`, 3,3 min en
  CI). Pour plusieurs points sous la même caméra, `screenProjector(page)` une fois puis la
  fonction rendue (mêmes calculs, aucune assertion en moins). (2026-11-05)

- **Case `[checked]="signal()"` qui reste cochée après un refus** (cycle 138, #413) : si le
  gestionnaire de `change` passe le signal à vrai puis le ramène à faux dans le même geste
  (démarrage refusé), sa valeur ne change pas pour la liaison et Angular ne réécrit pas
  `checked` : la case native reste cochée. Recaler l'élément dans le gestionnaire
  (`input.checked = state.enabled()`), et le tester par un clic réel dans `TestBed`.
  (2026-11-03)
- **`test.use({ reducedMotion: 'reduce' })` est ignoré sans erreur** (cycle 135, #406) :
  `reducedMotion` n'est pas une option de test de Playwright 1.56 ; la page voit
  `prefers-reduced-motion: no-preference`. Passer par le contexte :
  `test.use({ contextOptions: { reducedMotion: 'reduce' } })` (vérifié : `matchMedia` vrai).
- **Une transition de caméra de 0,5 s n'est pas observable en e2e** (cycle 135, #406) : en
  rendu logiciel, une image dure ~0,5 s, donc la transition finit dès la première image après
  le clic ; un test « arrivée immédiate » passe aussi sans saut. La durée se teste en
  unitaire (`presetTransitionSeconds`, hôte avec `FrameQueue`).

- **Compter des pixels en e2e : `locator('canvas').screenshot()` et décodage dans la page
  sont lents** (cycle 133, #394) : en rendu logiciel (~0,5 s par image), une capture d'élément
  du canevas prenait ~14 s en local (vérifications de stabilité de l'élément), et le décodage
  dans la page (`page.evaluate`, `fetch` d'une URL `data:`, `createImageBitmap`) ~7 s, chaque
  étape asynchrone attendant que le fil principal ait fini une image ; la boucle elle-même ne
  coûte presque rien. Utiliser `e2e/outils-pixels.ts` : `canvasShot` (`page.screenshot({ clip
})` sur la boîte du canevas, mêmes pixels, ~5 s) et `countColors` (PNG décodé dans Node par
  `node:zlib`, ~0,1 s, décomptes identiques à ceux du navigateur, vérifiés sur le récif). Les
  actions de l'interface (clic, `fill`) coûtent aussi plusieurs images chacune : en grouper les
  mesures (`evaluateAll`). (2026-11-02)
- **`npm run verify` lancé en arrière-plan pendant qu'on code : l'e2e teste l'arbre modifié**
  (cycle 99, #305) : le serveur des e2e (`ng serve`) sert le dossier de travail, pas `main` ;
  un « verify de `main` » laissé tourner pendant les premières modifications mesure donc la
  branche à moitié écrite. Vérifier `main` d'abord, jusqu'au bout, ou dans un autre clone
  (voir aussi « Deux clones, un seul serveur e2e »). (2026-10-29)
- **`aria-disabled` : Playwright refuse de cliquer** (cycle 99, #305) : un bouton
  `aria-disabled="true"` (resté focalisable, convention du panneau) est « not enabled » pour
  `click()`, qui attend jusqu'au délai du test. Vérifier l'attribut
  (`toHaveAttribute('aria-disabled', 'true')`) au lieu de cliquer. (2026-10-29)

- **Guide du débutant ouvert à la première visite : stockage de départ des e2e** (cycle 95,
  #240) : chaque test Playwright démarre avec un `localStorage` vide, donc le dialogue modal
  du guide couvrirait l'interface de tous les e2e. `playwright.config.ts` pose la clé
  `aqfish.guide-debutant.v1 = vu` par `storageState` ; un test qui veut la première visite
  utilise `test.use({ storageState: { cookies: [], origins: [] } })`. Un test qui vide le
  stockage (`localStorage.clear()`) doit fermer le guide (Échap) ou reposer la clé. (2026-10-28)
- **Accueil à deux portes : seulement si le guide n'a jamais été vu** (cycle 366, #917, ADR 0210) :
  un stockage vide ouvre l'accueil (dialogue modal) à la place du guide ; la clé du guide posée
  par `playwright.config.ts` suffit donc à l'écarter de tous les e2e et des captures. Un test qui
  veut le guide à la première visite pose `aqfish.accueil.v1 = vu` (`e2e/guide-debutant.spec.ts`) ;
  un test qui vide le stockage tombe sur l'accueil (Échap le quitte, puis Échap passe les bulles).
  Le verdict « avant d'acheter » ouvert par l'accueil n'a pas de `z-index` à lui : sans celui de
  `welcome.scss`, « Commandes » intercepte ses clics. (2026-12-03)

- **Panneau à droite à 1280 × 720 : le bac finit à 968 px** (cycle 89, #289) : en
  trois-quarts, le bord droit du bac par défaut est à x = 968 px (capture `three-quarter`) ;
  un panneau collé à 12 px du bord droit le recouvre au-delà de 300 px de large (wiki :
  340 px au cycle 88 ; « Commandes », 300 px, le touche). Le wiki fait 288 px. Mesurer le
  bord du bac sur la capture sans interface avant d'élargir un panneau de droite.
  (2026-10-28)

- **Plus de place en bas à droite sous 900 px de large** (cycle 88, #287) : la barre des
  vues fait 660 px sur une ligne (54 px libres à droite à 768 px, rien à 640 px) puis deux
  lignes de 280 px sous 481 px (20 px libres à droite à 320 px). Un bouton d'interface « en
  bas à droite » n'y tient qu'au-delà de 899 px ; en dessous, la ligne des boutons du haut a
  de la place après « Réglages » (47 px seulement à 320 px avant « Commandes » replié). Le
  vérifier à 1280, 900, 768, 640, 390 et 320 px, police de la CI comprise
  (`e2e/wiki-especes.spec.ts`, « bouton « Wiki » libre »). (2026-10-28)

- **Test de l'hôte qui recharge après `setPopulation` : rien d'enregistré** (cycle 85, #277) :
  le réglage de population de l'hôte n'écrit pas la sauvegarde aussitôt (minuterie
  `AUTOSAVE_INTERVAL_MS` et `pagehide` seulement), contrairement au décor, aux dimensions ou
  au changement d'environnement. Dans un test unitaire qui détruit puis recrée l'hôte pour
  vérifier une restauration, appeler `host().saveNow()` avant `fixture.destroy()` ; en e2e,
  `page.reload()` déclenche `pagehide`. (2026-10-27)

- **Composant d'interface sans `font` sur `:host` : police à empattements** (cycle 82, #265) :
  il n'y a pas de police globale (`styles.scss` ne pose que fond et couleur) ; un composant
  dont l'hôte ne déclare pas sa police affiche la police par défaut du navigateur. Le bandeau
  bas du tableau de bord l'avait oubliée (#260) sans qu'aucun test ne le voie. Réutiliser le
  mixin `font` de `ui/dashboard-frame/_dashboard-surface.scss` (ou la même déclaration), et
  regarder les captures. (2026-10-27)
- **Agrandir un élément du bandeau bas sur téléphone** (cycle 82, #265) : à 390 × 844, le
  bandeau tient entre le bas du centre du bac (675 px) et la barre des vues (754 px) ; passer
  les boutons d'alerte de 20 à 24 px l'a fait entrer d'1 px dans le rectangle central (e2e
  rouge). Compenser par `bottom` et le rembourrage, et relancer
  `tableau-de-bord-sante.spec.ts`. Attention, `system-ui` n'est pas la même police en local
  (Inter) et sur la CI (plus large, type DejaVu Sans) : trois alertes tenaient sur deux
  lignes en local et sur trois en CI (bandeau de 98 px, centre mordu). Ne pas dépendre de la
  largeur du texte : borner chaque alerte à une demi-ligne et tronquer le message
  (`text-overflow: ellipsis`) ; tester en local en remplaçant un instant `system-ui` par
  `"DejaVu Sans"` dans le mixin. (2026-10-27)

- **`linkedSignal({ source, computation })` : `previous.value` typé `{}`** (cycle 80, #256) :
  sans paramètres de type, TypeScript infère mal la valeur précédente quand le calcul
  dépend d'elle (`nextTrendState(previous?.value ?? EMPTY, sample)`) : « Type '{}' is missing
  the following properties », puis `unknown` à la lecture du signal. Écrire les types :
  `linkedSignal<WaterSample, TrendState>({ … })` (`ui/dashboard-frame`). (2026-10-26)
- **Mesurer la place de l'interface avant d'y ajouter un élément** (cycle 80, #256) : à
  768 px, l'aide-mémoire déplié par défaut occupe 456 à 756 px en haut à droite, et
  « Réglages » finit à 143 px ; un script Playwright hors du dépôt qui relève
  `getBoundingClientRect()` des éléments d'interface à 1280 × 720, 768 × 1024 et 390 × 844
  (sur un `ng serve --port 4320`) donne la place libre en une minute. (2026-10-26)
  Depuis #322 (cycle 104), les largeurs et positions partagées (marges, bord gauche et
  largeur maximale de « Réglages », largeur de l'aide-mémoire) n'existent que dans
  `src/app/ui/_panel-layout.scss` : un élément qui se place entre les panneaux les lit là
  (`@use '../panel-layout' as layout;`), sans recopier de valeur. (2026-10-30)
- **Capture d'interface non reproductible** (cycle 76, #232) : hors capture, le monde avance
  en temps réel dès le chargement ; l'arrêter au curseur de vitesse après coup fige les
  poissons à un instant qui varie d'un essai à l'autre (`front-panneau` : 3 empreintes sur 3
  essais). Charger la page avec `vitesse=0` : le monde reste à t = 0 (`data-aqfish-tick` à
  `0`), et l'image est identique à l'octet. Toute nouvelle capture d'interface fait de même.
  (2026-10-26)
- **E2e qui compare jour et nuit pixel pour pixel à `time=30`** (cycle 73, #209) : depuis le
  rythme du jour, les poissons diurnes nagent autrement la nuit (plus lents, plus bas) ;
  après 30 s, néons et guppys ne sont plus aux mêmes places, et un compte de pixels de
  poisson « jour = nuit » échoue (`jour-nuit.spec.ts`, 396 contre 360). Pour comparer des
  couleurs de poisson entre deux heures, capturer à `time=0` (positions identiques). Toute
  capture à une autre heure que midi change dès que la nage de nuit change. (2026-10-26)
- **`toHaveText(/^…$/)` ne retire pas les blancs** (cycle 71, #207) : avec une chaîne,
  Playwright compare le texte normalisé ; avec une expression régulière, il teste le
  `textContent` brut, blancs du gabarit Angular compris (`\n  17,2\n`). `/^17,2$/` échoue
  alors que la valeur est juste. Ne pas ancrer l'expression (`/\b17,2\b/`) ou comparer une
  chaîne. (2026-10-25)
- **E2e de la pièce : le parquet est hors de l'écran en trois-quarts** (cycle 66, #188) : à
  1280 × 720, la vue trois-quarts par défaut cadre le bac ; le parquet devant lui se projette
  sous le bas de l'écran (y ≈ 1 000 px) et à gauche il est sous le panneau de l'éditeur.
  Reculer d'abord la caméra à la molette (huit crans), puis chercher un point visible.
  Projeter beaucoup de points par `projectToScreen` est lent (trois allers-retours avec la
  page chacun, 5 min pour 120 points) : lire la caméra une fois (`screenProjector`,
  `e2e/outils-decor.ts`). (2026-10-25)

- **Reconnaître le fragment du moteur physique dans un e2e** (cycle 59, #170) : ses noms de
  fichiers changent (hachage, pré-bundle de `ng serve`). Le chercher par son contenu : la
  variante `compat` de Rapier embarque son WebAssembly en base64, qui commence par `AGFzbQ`
  (`ENGINE_MARKER`, `e2e/outils-decor.ts`). `blockEngine` simule le hors-ligne en refusant
  tout script qui le contient. (2026-10-24)

- **E2e d'édition du décor : une pose refusée ressemble à un geste raté** (cycle 57, #168) :
  agrandir ou déplacer un élément près d'un voisin est refusé s'il le pénètre
  (`isDecorPoseAllowed`), et le test attend en vain une sauvegarde modifiée. Choisir les
  cibles par une sonde unitaire jetable (`moveDecorItem` puis `isDecorPoseAllowed` sur
  `DEFAULT_DECOR`) avant d'écrire l'e2e. Le toucher de Playwright ne sait que taper : un
  glissement au doigt s'envoie en `PointerEvent` (`pointerType: 'touch'`) au canvas
  (`touchDragTank`, `e2e/editeur-decor.spec.ts`). (2026-10-24)

- **E2e qui clique « hors du bac » à droite : l'aide-mémoire ouvert reçoit le clic** (cycle 56,
  #167) : à 800 px de large, « Commandes » (300 px, ouvert par défaut) recouvre la droite du
  bac ; un clic projeté à côté du bac tombe sur le panneau et ne désélectionne rien. Replier
  l'aide-mémoire au début du test. De même, `click()` de Playwright refuse un bouton
  `aria-disabled="true"` (« element is not enabled ») : `dispatchEvent('click')` pour vérifier
  qu'il reste sans effet. Chaque clic sur le canvas coûte plusieurs secondes en rendu
  logiciel : fenêtre réduite et `test.setTimeout(300_000)` dans `editeur-decor.spec.ts`.
  (2026-10-23)

- **Tests du récif qui parcourent `world.entities` comme s'il n'y avait que des clowns**
  (cycle 53, #151) : avec une deuxième espèce au récif, les tests d'attache (`nearShare`,
  rang → anémone) comptaient les chirurgiens comme des clowns et échouaient (8 % du temps
  près de « leur » anémone). Filtrer par espèce (`clowns(world)`, `sim/anemones.spec.ts`)
  plutôt que supposer la population d'un environnement. (2026-10-23)
- **Les poissons n'ont pas de coque de contour** (cycle 53) : contrairement au décor, aucun
  liseré n'entoure les poissons ; le noir visible sur un clown vient de son gabarit (`e`,
  `a`). Pour détacher un poisson de l'eau, jouer sur sa couleur (contraste avec les tons de
  l'eau), pas sur un contour. (2026-10-23)
- **Le noir d'un gabarit de petit poisson se lit d'abord** (cycle 55, #161) : à l'échelle des
  captures, un voxel noir entre deux couleurs claires pèse plus qu'elles ; des bandes
  cerclées de noir des deux côtés deviennent une tache noire. Compter les voxels par rôle
  (test `noir minoritaire`, `render/fish-model.spec.ts`) et vérifier sur fond clair (sable)
  autant que sur l'eau : sans aucun liseré, un blanc se perd sur le sable. (2026-10-23)
- **`npm run verify` lancé en arrière-plan pendant qu'on modifie le code** (cycle 48) : les
  e2e passent par `ng serve`, qui recompile à chaque enregistrement ; un `verify` « de
  santé de `main` » lancé avant de coder teste en réalité le code en cours d'écriture, et son
  verdict ne vaut rien. Le lancer dans un worktree séparé (`git worktree add`), ou attendre
  sa fin avant de toucher aux sources ; à défaut, s'appuyer sur la CI verte de `main`.
  (2026-10-22)
- **Hôte transparent d'un composant qui capte les clics** (cycle 41, #112) : l'hôte
  `position: fixed` de `app-control-panel` forme une boîte invisible aussi large que le
  panneau, du bouton jusqu'au bas du panneau ; placé après `app-commands-help` dans le DOM,
  il interceptait le clic sur le bouton « Commandes » replié (en haut à droite) dès 390 px
  de large, sans que rien ne se voie. Un hôte flottant qui en englobe d'autres prend
  `pointer-events: none`, ses enfants cliquables `pointer-events: auto`.
  `e2e/cadrage-panneaux.spec.ts` (`coveredButtons`) vérifie par `elementFromPoint` le centre
  et les coins de chaque bouton d'interface, à 1280 × 720, 390 × 844 et 320 × 568 : un
  coin pris à moins de 3 px du bord tombe hors de l'arrondi du bouton (rayon 8 à 10 px) et
  touche ce qui est dessous, d'où un retrait de 4 px. (2026-10-22)
- **Capture `front-panneau` non reproductible d'une exécution à l'autre** (cycle 41) :
  même en local, deux `npm run captures` successifs sur le même code donnent quelques
  pixels différents dans le bac (simulation lancée avant la mise à l'arrêt). Les 35 autres
  captures sont identiques à l'octet ; pour `front-panneau`, comparer la zone des panneaux,
  pas le fichier. (2026-10-22)
  Même cas pour `telephone-catalogue` (cycle 68) : deux exécutions sur `main` donnent
  ~15 pixels différents dans le bac, sous le catalogue ouvert ; les 68 autres captures du
  cycle 68 sont identiques à l'octet à celles de c067. (2026-10-25)
- **Hauteur de texte différente en CI : `system-ui` n'est pas la même police** (cycle 34,
  #79) : dans l'environnement des agents, `system-ui` donne **Inter** ; sur le runner
  `ubuntu-latest`, **DejaVu Sans**, plus large (plus de retours à la ligne). Le panneau
  « Commandes » mesurait 608 px en local et 641 px en CI : e2e vert en local, rouge en CI.
  Pour mesurer comme la CI, imposer la police (`page.addStyleTag` avec
  `font-family: 'DejaVu Sans' !important`, installée dans les deux environnements) :
  `e2e/cadrage-panneaux.spec.ts` le fait. Pour la même raison, la capture `front-panneau`
  (seule avec du texte) ne peut pas être comparée à l'octet entre local et CI. (2026-10-20)
- **Panneau d'interface rogné en bas, trouvé tard** (cycles 31 à 34, #101, #79) : chaque
  panneau a sa hauteur maximale (réserve de la barre des préréglages) et défile au-delà ;
  ajouter une ligne ou une section le fait déborder sans qu'aucun test unitaire ne le voie.
  `e2e/cadrage-panneaux.spec.ts` contrôle chaque panneau de `PANELS` à 1280 × 720,
  390 × 844 et 320 × 568 (dans la fenêtre, sans recouvrir la barre ni les boutons) ; **tout nouveau panneau s'y ajoute**.
  Le panneau « Commandes » doit en plus tenir sans défiler à 1280 × 720 : marge de 51 px
  au cycle 34 (contenu 581 px pour 632 px permis, lignes en 12 px, interligne 1,25). Sous
  480 px, la barre passe sur deux lignes : réserver ~120 px en bas, pas 76. (2026-10-20)
- **E2e qui compte un état que la simulation consomme** (cycle 33, #94) : « nourrir 19 fois
  puis attendre `MAX_FOOD` » échouait sur machine chargée, car les poissons mangeaient entre
  deux appuis (chaque appui coûte plusieurs secondes en rendu logiciel). Mettre la
  simulation à l'arrêt depuis le panneau (`Vitesse` à 0, puis replier le panneau : la touche
  `G` est ignorée tant que le focus est dans un champ) et vérifier la valeur exacte après
  chaque action (`e2e/nourrissage.spec.ts`). Prouvé 3 fois de suite avec 4 boucles de
  calcul en parallèle sur 2 cœurs. (2026-10-20)
- **Hauteur du panneau de réglages et barre des préréglages** (cycle 33, #101) : la
  hauteur maximale du panneau réserve la place de la barre en bas, sur une ligne au-delà de
  480 px et sur deux lignes en dessous (`control-panel.scss`). Ajouter une section au
  panneau peut de nouveau rogner le bas à 1280 × 720 : `e2e/sauvegarde.spec.ts` vérifie que
  les boutons de sauvegarde tiennent sans défiler et que le panneau reste au-dessus de la
  barre (1280 × 720 et 390 × 844). (2026-10-20)
- **`setInputFiles` avec un chemin accentué ne sélectionne rien** (cycle 32, #70) : un
  fichier écrit dans `testInfo.outputPath(...)` vit dans un dossier nommé d'après le titre
  du test (« refusé », « altérer »…) ; `setInputFiles(chemin)` n'y attache alors aucun
  fichier, sans erreur (`input.files.length` = 0, aucun événement `change`). Passer le
  fichier en mémoire : `setInputFiles({ name, mimeType, buffer })` (`e2e/sauvegarde.spec.ts`).
  (2026-10-20)
- **Sauvegarde automatique et e2e** (cycle 32, #70) : sans paramètre de monde dans l'URL
  (`seed`, `environnement`, `population`), l'application restaure `aqfish.sauvegarde` au
  démarrage, et quitter une page l'écrit (`pagehide`). Un e2e qui recharge ou renavigue sur
  `/` sans `seed=` retrouve donc le monde précédent (temps, population) ; ajouter `?seed=42`
  pour repartir d'un monde neuf. Dans `aquarium-host.spec.ts`, le stockage est un double en
  mémoire neuf à chaque test (`SAVE_STORAGE`). (2026-10-20)
- **Clic au centre de l'écran en vue trois-quarts ≠ clic sur l'eau** (cycle 24, #67) : le
  centre de l'écran vise la cible de la caméra, au milieu du bac ; le rayon coupe le plan de
  la surface **devant** le bac (hors des vitres), donc rien n'est déposé. Pour un e2e de
  clic sur la surface, projeter le point voulu à l'écran depuis `data-aqfish-camera` et
  `data-aqfish-target` (`e2e/nourrissage.spec.ts`, `projectToScreen`). En vue de dessus, le
  centre convient. (2026-10-19)
- **Mesurer un mouvement du décor sur capture** (cycle 16, #49) : les poissons bougent aussi,
  donc deux captures à 1 s d'écart diffèrent toujours. Ne comparer que les pixels de
  végétation (couleurs que les poissons n'ont pas) et vérifier le test en annulant le
  mouvement (`PLANT_SWAY_RATIO = 0` : 27 pixels changés sur 4 500 contre 2 700 avec
  ondulation). `e2e/plantes.spec.ts`. (2026-10-19)
- **`toBe(0)` et `-0`** : `Object.is(-0, 0)` est faux ; un produit `0 · sin(x)` négatif donne
  `-0`. Comparer `Math.abs(v)` à 0 quand le signe du zéro n'a pas de sens. (2026-10-19)
- **Test de performance : délai Vitest ≠ borne mesurée** (#44) : le délai par défaut d'un
  test Vitest (5 s) couvre tout le test, création du monde et échauffement compris. Un test
  qui borne une durée mesurée à 5 s (`expect(elapsed).toBeLessThan(5000)`) peut donc
  échouer par « Test timed out » sur un runner lent, avant même l'assertion, puis passer à
  la relance. Donner au test un délai explicite nettement supérieur à sa borne
  (`it(nom, fn, 15_000)`), sans relâcher la borne (`flocking.spec.ts`, banc de 60 néons).
  Mesure locale de ce test : ≈ 0,6 à 0,9 s ; la CI a vu 9,3 s pour tout le fichier.
  (2026-10-18)
  Cycle 13 : la CI a vu 6,6 s pour ce test pendant qu'un nouveau test lourd (300 s simulées ×
  3 graines, `trajectory.spec.ts`) tournait en parallèle : un test unitaire de simulation
  longue doit rester court (≲ 2 s par cas en local) pour ne pas affamer les tests de durée.
  (2026-10-18)
  Cycle 14 (#54) : la borne absolue a de nouveau cédé (5,16 s en CI). **Ne plus borner une
  durée en millisecondes** : comparer deux mesures prises dans le même test, en alternance,
  en gardant le minimum de plusieurs essais (`flocking.spec.ts` : 600 pas avec 60 néons
  contre 15, rapport < 40 ; ≈ 10 à 11 mesuré en local, seul comme suite complète, contre
  64 attendu en O(n³)). La charge des fichiers parallèles touche les deux mesures pareil.
  Mesure locale de `trajectory.spec.ts` (3 graines × 60 s simulées) : ≈ 80 à 150 ms par cas.
  (2026-10-19)
  Cycle 18 (#51) : dans `aquarium-host.spec.ts`, faire avancer le monde par défaut image par
  image (`frames.flush`) coûte cher : 45 s simulées passaient en local mais dépassaient 5 s
  en CI. Y garder ≤ 10 s simulées par test, avec un délai explicite (15 s). (2026-10-19)
  Cycle 83 (#244, rétro du sprint 12) : **règle** : tout test mesuré à **400 ms ou plus en
  local** reçoit un délai explicite, 15 s (30 s à partir de 1 s mesurée), sans réduire sa
  charge ; un runner de CI lent sous couverture a multiplié les durées par 7 environ
  (`world.spec.ts` « graine N », 0,7 s en local, a dépassé 5 s). Pour les trouver, depuis
  `frontend/` : `npx vitest run --globals --includeTaskLocation src/app/sim src/app/render
src/app/core --reporter=./scripts/durees-tests.mjs` (liste ceux restés sur le délai par
  défaut ; `SEUIL_MS`, `SORTIE` facultatifs). Les mesures varient de ±15 % d'un passage à
  l'autre : relancer deux fois. Sous Vitest seul, les specs qui ont besoin du DOM
  (`render/aquarium-view`, `core/capture`, `core/keyboard`, `ui/`) échouent : normal, elles
  ne tournent que dans `ng test` ; leurs durées ne sont pas mesurées par cet outil.
  (2026-10-27)
  Cycle 544 (#1391) : `world.spec.ts` « guppys … après 300 s » (1,4 s en local) a mis 16,1 s
  en CI : rapport proche de 12, pas de 7. Un test à 15 s doit rester sous ≈ 1 s en local ;
  au-delà, 30 s (fait aussi pour « graine N : 20 poissons sur 10 000 pas », 0,9 s). (2026-12-25)
- **Agrandir une espèce refuse des sauvegardes existantes** (cycle 602, #99) : la relecture
  (`sim/save-animals.ts`) refuse un animal hors de ses bornes de nage, et le bac avec lui. Une
  `wallMargin` augmentée suffit ; aucun test ne le voyait. Ajouter l'ancienne marge à
  `FORMER_WALL_MARGINS` (`sim/save-former-margins.ts`). Les captures et e2e calés sur un instant
  (`time=` d'une gobée, d'une fouille) sont aussi à recaler : elles passent, mais ne montrent plus
  le geste. (2027-01-02)
- **Un test de comportement sur une seule graine ne départage pas deux réglages** (cycle 602,
  #99) : marge du koï à 8,5, 9, 10, 11 et 12,5 cm, les échecs de `floor-dig`, `novelty` et
  `pond-season` changeaient sans ordre. Mesurer la fréquence sur une vingtaine de graines avant et
  après (ici 24 mondes sur 24 à 8,5 cm, 3 à 12,5 cm), au lieu de garder la valeur qui passe.
  (2027-01-02)
- **Tests de mutation : `FixtureParseError` avec Vitest 4** (#166) : le lanceur
  `@stryker-mutator/vitest-runner` 9.0.1 écrivait `afterAll((suite) => …)` dans son fichier
  de préparation ; Vitest 4 lit le premier argument d'un crochet comme un contexte de
  fixtures et exige une déstructuration
  (`The 1st argument inside a fixture must use object destructuring pattern`), d'où le
  plantage juste après l'exécution à blanc. Corrigé en amont (`afterAll(({}, suite) => …)`) : `@stryker-mutator/core` et
  `vitest-runner` sont épinglés en **9.6.1** (les deux à la même version exacte). Premier
  score (cycle 69) : `npx stryker run --mutate src/app/sim/sim-speed.ts` → **95,24 %**
  (21 mutants, 20 tués, 1 survivant : le séparateur du message d'erreur), 2 min sur
  2 cœurs. Un fichier plus gros reste long : `anemones.ts` (297 mutants, dont 250
  « statiques » qui relancent toute la suite) dépasse 10 min ; viser un petit fichier par
  session. `ignoreStatic` est actif depuis le cycle 565 (ADR 0225).
  Installer ces paquets avec `npx -y npm@11 install` (bogue `edgesOut` de npm 10).
  (2026-10-25)
- **Mutation : survivant « statique » avec 0 test exécuté = plantage au chargement** (cycle
  89, #267) : dans `water-dashboard.ts`, 23 survivants restaient après des tests précis
  (tableau `DASHBOARD_GAUGES` comparé à la lettre, niveau de chaque jauge), tous `static`
  avec `testsCompleted: 0` dans `reports/mutation/mutation.json`. Le mutant casse une
  constante calculée au chargement (`DEFAULT_DASHBOARD_GAUGES` : `GAUGE_UNITS['']`
  indéfini, `COMPOUND_THRESHOLDS['temperature']`) : le fichier de test ne se charge pas,
  aucun test ne tourne, et Stryker le compte comme survivant. Ne pas écrire de test pour
  eux : lire `testsCompleted` avant de chercher, et le dire dans la PR. `x + 0` → `x - 0`
  dans `formatTenth` est équivalent (`(-0).toFixed(1)` vaut `"0.0"`). (2026-10-28)
- **Mutation : survivants équivalents par les données** (cycle 97, #304) : dans
  `species-sheet.ts`, une branche que les données ne prennent jamais survit sans que le test
  manque : aucune espèce herbivore (`DIET_LABELS.herbivore`), aucune plage à bornes égales
  (`min === max`), aucune fiche sans espèce à éviter (`length === 0`, branche non couverte),
  `compatibility(a, a)` qui vaut déjà `compatible` (`other === species`), et
  `n === undefined` déjà rattrapé par `!(n > 0)`. Les noter équivalents dans la PR plutôt
  que d'exporter une fonction privée pour les tuer ; un libellé comparé à sa propre
  constante (`SHEET_FIELD_LABELS[f]`) ne tue rien : figer le texte attendu. (2026-10-29)
- **Mutation : bornes « à 0 donne 0 » = mutants équivalents, préférer `Math.max`/modulo**
  (cycle 118, #359) : dans `fixed-step.ts`, `x > 0 ? x : 0` (mutant `>= 0`) et la garde
  `if (rest < 0 || rest >= dt) rest = 0` (mutants `<= 0`, `> dt`) survivaient sans test
  possible : à la borne, les deux branches donnent le même résultat, ou la borne exacte
  (`rest === dt`) est introuvable en flottant. Réécrits en `Math.max(x, 0)` et
  `Math.max(rest, 0) % dt` (le modulo est exact pour `rest < dt`, donc résultats identiques
  à l'octet), le score passe de 72 % à 100 %. Au passage : `MAX_VALUE + MAX_VALUE` vaut
  `Infinity` et `Infinity - Infinity` vaut `NaN`, qu'aucune comparaison ne rattrape ; un
  `Number.isFinite` final le ramène à 0. (2026-10-31)
- **Mutation : garde rejetée en aval = survivant tant que le message n'est pas asserté**
  (cycle 132, #398) : la garde de `maxNewAnimals` dans `switchEnvironment` survivait vidée
  ou inversée parce que `capTotalPopulation` refusait ensuite la même valeur avec une autre
  `RangeError` : `toThrow(RangeError)` ne voit pas la différence. Asserter le message
  (`toThrow(new RangeError('…'))` ou `toThrow(/^maxNewAnimals /)`) et tester aussi le chemin
  où l'aval ne contrôle rien (monde repris). Le `i >= 0` de la boucle de retrait de
  `setPopulationInPlace` reste un mutant équivalent : l'effectif de l'espèce atteint la
  cible avant que l'indice ne passe sous 0. Une égalité testée par un nombre **pair** de
  retraits (6/6 → 5/5) ne distingue pas `>` de `>=` : en tester un nombre impair. (2026-11-02)
- **Mutants de `save-exuviae.ts` : survivants équivalents** (cycle 592, #26) : 65,57 % → 91,80 %
  (61 mutants comptés, 56 tués, 5 équivalents, 1 min 45). Les survivants venaient surtout des
  messages : `parseWorld(…).ok` ne dit pas pourquoi une sauvegarde est refusée. Appeler
  `parseExuviaList` directement et comparer les problèmes composés en français tue tous les autres.
  Restent `typeof value === 'number'` de `finite` (`Number.isFinite` refuse déjà tout ce qui n'est
  pas un nombre) et quatre variantes de `finite(x) && finite(y) && finite(z)` (`insideBox` refuse
  déjà les valeurs non finies). (2026-12-31)
- **Mutation : le bilan hebdomadaire vieillit, et un bon score peut ne tenir qu'à des tests
  lointains** (cycle 599, #26) : `ph-regulator.ts` était à 80,85 % au bilan du 29/11, mais déjà à
  94,12 % à la mesure (48 tués sur 51, 3 équivalents), grâce surtout aux scénarios de classe et à
  `water-carbon.spec.ts`. Regarder `killedBy` dans `reports/mutation/mutation.json` : une spec
  propre au module tue les mêmes mutants en 7 s au lieu de 5 min (configurations Stryker et Vitest
  temporaires, `include` réduit à cette spec). Équivalents : `<= 1e-9` (aucun flottant n'est
  exactement à `1e-9` de 4 ou de 9,5) et la garde `phRegulatorWait === undefined` retirée
  (`undefined - dt` vaut `NaN`, et supprimer un champ absent ne fait rien). (2027-01-01)
- **Mutants de `shrimp-colony.ts` : tirage recalculé dans la spec, 15 équivalents** (cycle 600,
  #26) : 84,77 % → 92,39 % (197 mutants comptés, 182 tués, 13 min 40). Des bornes larges (`total ± 15`) laissaient survivre les risques et le
  compte des mangeurs. `shrimp-colony-valeurs.spec.ts` recalcule le tirage de chaque crevette
  (300 animaux posés à la main, sans plafond de naissance) et compare la liste exacte des
  survivantes. Équivalents, à ne pas rechercher : la garde de sortie anticipée de
  `stepShrimpColonyInPlace` (une fin de couvée est toujours une fin de fenêtre de prédation, et
  sans fenêtre achevée la suite ne fait rien), `hunt < 0` et `clutch >= 0` qui la doublent, la
  sortie sans mangeur (chance nulle), `liters >= 0`, `each > 0` (constante de 3 L) et
  `<= chance` (égalité introuvable en flottant). (2027-01-01)
- **Mutants de `bilan.ts` : sept équivalents** (cycle 604, #26) : 91,19 % (et non les 80,36 % du
  bilan du 29/11) → 97,32 % (261 mutants comptés, 254 tués, 47 s). Pour « une seule mesure
  invalide suffit » (`some` contre `every`), il faut deux espèces qui ne lisent pas la même dureté :
  néon (GH) et poisson-clown (KH). Équivalents, à ne pas rechercher : `liters >= 0` (à 0 L, la
  densité n'est déjà pas finie), `worst.severity === null` et `row !== undefined` (gardes de type,
  toujours satisfaites), la sortie `hardness === undefined` (deux mutants : sans dureté, aucune
  ligne de comparaison) et la garde `fry.fry > 0` (deux mutants : 0 alevin sur 0 est déjà « à
  l'abri » ; seul un effectif `NaN`, impossible pour un compte, les distinguerait). (2027-01-02)
- **Mutants de `room-layout.ts` (lignes 1 à 282, recherche d'emplacement) : 26 équivalents**
  (cycle 607, #26) : 64,02 % → 90,15 % (264 mutants, 238 tués, 1 min 30). Pour figer l'ordre des
  places essayées sans exporter `candidates`, `room-layout-emplacement.spec.ts` bloque les
  premières avec des obstacles, ou des bacs posés à la main sur un plateau, et lit la suivante ; une
  aire à la taille exacte du meuble ne laisse qu'une place. Équivalents, à ne pas rechercher : les
  gardes d'aire ou de plateau trop petit (les boucles sont vides, ou `tankPlacementRefusal` refuse
  tout), `reachX <= 0` (aucun bac n'est aussi long qu'un plateau), un texte dans une liste vide (il
  donne des cotes `NaN`, refusées), `reachZ` trop grand (places en trop refusées), `k === 0` et les
  gardes du décalage nul, le nom et le lieu du bac sondé, et le plateau d'un meuble tourné d'un
  quart (50 cm au plus, aucun bac n'y tient). (2027-01-02)
- **Tests de mutation : délais explicites sous code instrumenté** (#66) : le code instrumenté
  par Stryker est ~5 à 10 fois plus lent. `testTimeout` ne suffit pas : un délai explicite
  (`it(nom, fn, 15_000)`, y compris `it.each(table)(nom, fn, 15_000)`) prime sur la
  configuration. `vitest.mutation.setup.ts` multiplie donc tout délai explicite par 10, sous
  Stryker seulement ; `ng test` n'est pas touché. Un nouveau test lourd n'a rien à faire de
  plus ; une nouvelle forme de déclaration (`it.concurrent`, `test.for`…) avec délai devra
  être ajoutée à ce fichier. (2026-10-19)
- **Mutation : délai explicite ignoré quand la spec importe `it` de `vitest`** (cycle 559,
  #1323) : `vitest.mutation.setup.ts` n'enveloppe que le `it` global. Les 165 specs de `sim/` qui
  écrivent `import { describe, expect, it } from 'vitest'` gardaient donc leur délai d'origine :
  `scenario-curve.spec.ts` dépassait ses 15 s et arrêtait tout le lot dès l'exécution à blanc. Un
  greffon de `vitest.mutation.config.ts` (`useVitestGlobals`) retire maintenant cet import sous
  Stryker. Durées de l'exécution à blanc d'un lot, relevées en CI le 27/12 : 13 min 47 s à
  29 min 16 s, et quatre lots coupés à 30 min, d'où `dryRunTimeoutMinutes` à 60. (2026-12-27)
- **Mutation : délai en option (`{ timeout: 60_000 }`) non allongé** (cycle 565, #1323) :
  `vitest.mutation.setup.ts` ne multipliait que le délai donné en troisième argument de `it`.
  `describe(nom, { timeout: 60_000 }, …)` de `mortality.spec.ts` gardait ses 60 s et a arrêté une
  exécution à blanc de tout `sim` après une heure. L'option est maintenant multipliée aussi, pour
  `it`, `test`, `describe` et leur forme `each` (`scripts/mutation-delais.test.mjs`). (2026-12-28)
- **Mutation : `ignoreStatic` n'ignore que les statiques purs** (cycle 565, #1323, ADR 0225) : un
  mutant exécuté au chargement **et** pendant un test (« hybride ») est gardé, avec les seuls tests
  qui l'exécutent. Relevé en local : lot 8, 478 ignorés et 1 384 hybrides ; lot 10, 930 ignorés et
  608 hybrides, qui pèsent 262 000 s de tests sur 276 000 (`feeding.ts` à lui seul : 128 000 s).
  `anemones.ts` n'a **aucun** mutant ignoré (297 sur 297 à lancer, 21 000 s) : ne pas le muter dans
  une session. Le temps venait des simulations longues, exclues depuis le cycle 566 (entrée
  suivante). Pour lire le plan de Stryker sans attendre la fin, un
  rapporteur temporaire (greffon `Reporter`) reçoit `onMutationTestingPlanReady` avec `netTime` et
  `coveredBy` de chaque mutant. (2026-12-28)
- **Mutation : les specs de `SANS_COUVERTURE` ne tournent pas** (cycle 566, #1323, ADR 0226) :
  `vitest.mutation.config.ts` les exclut. Un survivant peut donc être tué par une simulation longue :
  le vérifier avant d'écrire un test. Relevé en local au lot 10 : 276 200 → 50 000 s de tests prévus,
  exécution à blanc en 6 à 7 min. Échantillon de 156 mutants sur 2 343 : 12 min 32 s à deux
  processus, 12 survivants, soit environ 3 h 10 pour le lot. Pour un tel échantillon, un rapporteur
  temporaire retire des éléments du tableau `mutantPlans` reçu par `onMutationTestingPlanReady` :
  Stryker lance ce même tableau. Une exécution à blanc qui instrumente tout `sim` (39 718 mutants)
  n'a pas fini en 40 min : relever les plans lot par lot. Temps prévu des lots 1 à 12, en milliers de
  secondes : 18, 51, 91, 115, 334, 441, 320, 44, 71, 50, 54, 138. Les lots 5, 6 et 7 (`flocking.ts`,
  `swim-steering.ts`, `avoidance.ts`) risquent encore de dépasser 340 min : au lot 6, 36 mutants sur
  2 847 ont pris 9 min 17 s à deux processus, soit environ 12 h pour le lot. (2026-12-28)
- **Mutation : un filtre composé survit si une autre condition écarte déjà le leurre** (cycle
  580, #1451) : dans `paradePartner` (`guppy-parade.ts`), le néon ne prouvait pas le filtre
  d'espèce, car `isFemale` l'écarte aussi. Chaque leurre doit ne tomber que sous **une**
  condition : une femelle platy pour l'espèce, une femelle passée en premier argument pour
  « soi-même ». Deux équivalents restent dans `clamp` : `v <= min` et `v >= max` (à la borne,
  les deux branches rendent la même valeur). 83,82 % → **97,06 %**. (2026-12-30)
- **Mutation : mutants statiques = toute la suite liée, par mutant** (cycle 261, #699 ; les
  statiques purs sont ignorés depuis le cycle 565, ADR 0225) :
  `npx stryker run --mutate src/app/sim/room-details.ts` instrumente 31 mutants statiques
  (constantes calculées au chargement) ; chacun relance les ~1 500 tests liés (3 min 40
  l'exécution à blanc), soit près d'une heure. Pour une mesure dans la session, copier
  `stryker.config.json` en pointant `vitest.configFile` vers une configuration temporaire qui
  ne garde que `include: ['src/app/sim/<fichier>.spec.ts']` (score en borne basse, quelques
  minutes), sans la versionner. Ne pas utiliser `mergeConfig` pour cela : il **concatène** les
  tableaux `include` au lieu de remplacer celui de base ; écrire
  `defineConfig({ test: { ...base.test, include: [...] } })`. (2026-11-20)
- **Mutation : `--mutate` répété = seul le dernier compte** (cycle 495, #1258) :
  `npx stryker run --mutate a.ts --mutate b.ts` ne mute que `b.ts`, sans avertissement.
  Séparer les fichiers par une virgule : `--mutate src/app/sim/a.ts,src/app/sim/b.ts`.
  (2026-12-19)
- **E2e de geste à la souris lent en rendu logiciel** (#38) : chaque glisser coûte plusieurs
  secondes sous SwiftShader. Pour prouver une borne, un seul glisser long par direction
  suffit s'il la dépasse sans elle ; le vérifier en retirant la borne le temps d'un essai
  (`vues.spec.ts`, pan borné : 29 s → 11 s en local). (2026-10-18)
- **`console.log` invisible dans `ng test`** : la sortie des tests n'est pas affichée. Pour
  explorer des valeurs (réglage de paramètres), les renvoyer dans le message d'un
  `throw new Error(JSON.stringify(…))` d'un spec jetable, puis le supprimer. (2026-10-18)
- **Monde par défaut multi-espèces** (cycle 11) : `createDefaultWorld` contient néons puis
  guppys. Un test qui applique une couche ou un réglage du néon à tout le monde par défaut
  doit d'abord filtrer `species === 'neon'` (`fish-layer.spec.ts`, déphasage des queues).
  Pour prouver qu'une nouvelle espèce ne perturbe pas les autres : comparer les néons d'un
  monde mixte à ceux d'un monde de néons seuls (`world.spec.ts`), et les pixels néon des
  captures avant/après. (2026-10-18)
- **Monde par défaut avec décor** (cycle 15) : `createDefaultWorld` contient des rochers
  (`DEFAULT_DECOR`). Un test qui compare les néons du monde par défaut à ceux d'un monde
  de néons seuls doit donner le même décor aux deux (`createWorld(seed, pop, [],
DEFAULT_DECOR)`), sinon les trajectoires divergent dès la naissance. (2026-10-19)
- **Population par défaut écrite en dur** : `e2e/neon.spec.ts` compte les poissons du monde
  réel ; changer `defaultPopulation` d'une espèce impose de l'y mettre à jour (cycle 8 :
  8 → 12 ; cycle 11 : 12 néons + 6 guppys). (2026-10-18)
- **Libellé coupé sur deux lignes** : `scrollWidth <= clientWidth` ne détecte pas un retour à
  la ligne dans un bouton. Comparer la hauteur du bouton à celle de ses voisins
  (`white-space: nowrap` sur les boutons de la barre). (2026-10-18)
- **Serveur e2e réutilisé d'un autre clone** (cycle 22) : hors CI, Playwright réutilise un
  serveur déjà à l'écoute sur le port 4300 (`reuseExistingServer`). Un `verify` interrompu
  (ou lancé depuis un autre worktree) laisse son `ng serve` actif : les e2e suivants testent
  alors **l'autre** code. Tuer ce serveur par son PID (`pgrep -af "ng serve"`), ou lancer
  sur un autre port (`E2E_PORT=4310 npx playwright test …`). Ne pas utiliser
  `pkill -f <motif>` : le motif figure aussi dans la ligne de commande du shell de l'outil,
  qui est tué avec (code 144). (2026-10-19)
  Idem pour `for p in $(pgrep -f <motif>); do kill $p; done` (cycle 28) : `pgrep -f` liste
  aussi le shell de l'outil. Relever le PID avec `pgrep -af "ng serve"` dans un appel à
  part, puis `kill <PID>` dans un autre. (2026-10-20)
- **Tester le code d'une branche pendant le `verify` de `main`** (cycle 22) : travailler
  dans un worktree séparé (`git worktree add ../aqfish-cNNN -b <branche> main`, puis lien
  symbolique vers `frontend/node_modules`) évite de modifier les sources servies par le
  `ng serve` du `verify` en cours. (2026-10-19)
- **Modifier le code pendant un `npm run verify`** : `ng serve` recompile à chaud et les e2e
  restants testent le code en cours d'écriture (échecs de compilation trompeurs). Lancer
  `verify` sur `main` jusqu'au bout avant de toucher aux sources. (2026-10-18)
- **Analyse pixel art d'une capture hors mode capture** : l'interface (barre des vues) est
  superposée au canvas et n'est pas en pixel art (texte lissé, couleurs hors palette).
  `e2e/pixel-art.spec.ts` masque tout enfant de `app-root` autre que `app-aquarium-host`
  avant la capture ; toute nouvelle interface y échappe ainsi d'office. (2026-10-18)
- **`npm run verify` en parallèle d'autres tâches lourdes** (tests unitaires, build) : le
  test pixel art à pixel ratio 2 a vu une image vide (`colorCount` = 1) sous charge, puis
  est passé seul. Relancer les e2e sans autre charge avant de conclure à une régression.
  (2026-10-18)
- **`requestAnimationFrame` dans `TestBed`** : le remplacer par une file manuelle
  (`vi.spyOn(window, 'requestAnimationFrame')`) pour piloter les images une à une, et
  définir `clientWidth`/`clientHeight` du canvas (jsdom renvoie 0). Exemple :
  `ui/aquarium-host/aquarium-host.spec.ts`. (2026-10-16)
- **jsdom n'a pas WebGL** : tout code qui crée un `WebGLRenderer` échoue dans `ng test`.
  Isoler la logique pure (calculs) pour la tester en unitaire, et couvrir le rendu par le
  bout en bout et les captures. (2026-10-16)

- **Un monde avancé sous Node ne rend pas la même image que le même monde avancé par
  Chromium** (cycle 143, #426) : la capture `?capture=1&seed=42&time=30` et celle d'un bac
  partagé fabriqué dans l'e2e (Node : `createDefaultWorld(42)` puis `advanceToWithFeedings`
  jusqu'à 30 s) différaient de 441 pixels (les corydoras), alors qu'à `time=0` elles étaient
  identiques et que l'aller-retour sauvegarde → monde est exact sous Node. Les calculs
  flottants de Node et du Chromium de Playwright divergent au fil de 1 800 pas. Pour comparer
  deux captures à l'octet, produire l'état **dans la page** (ici `shareTank()` appelé par
  `ng.getComponent`, `e2e/partage.spec.ts`) plutôt qu'en Node ; un état à t = 0 fabriqué en
  Node reste sûr. (2026-11-04)
- **`Blob.prototype.stream` absent sous `ng test` (jsdom)** (cycle 143) : `new Blob([…]).stream()`
  lève « stream is not a function » dans les tests unitaires alors qu'il marche dans le
  navigateur et sous Vitest seul. Construire le flux avec `new ReadableStream({ start })`
  (`core/share-codec`) ; le type à passer à `pipeThrough(new CompressionStream(…))` est
  `ReadableStream<BufferSource>`. (2026-11-04)

- **Un `expect` par pixel bloque Playwright** (cycle 169, #479) : vérifier l'opacité d'un PNG
  de 1869 × 1400 avec `expect(rgba[i + 3]).toBe(255)` dans la boucle crée 2,6 millions
  d'étapes de test ; le test ne finit pas en 10 min (pas même au délai de 2 min), alors que la
  même vérification comptée dans une variable puis testée une fois prend 14 s. Compter dans la
  boucle, un seul `expect` après. (2026-11-07)

- **Proposer une espèce à un environnement change `data-aqfish-population`** (cycle 324, #862) :
  l'attribut liste toutes les espèces proposées, même à 0 (`axolotl:2,rouge:0`), et la liste
  « Ajoutables » du wiki aussi. Ajouter une espèce à `Environment.species` casse donc les e2e qui
  comparent l'attribut en entier (`environnement.spec.ts`) et les tests qui figent la liste
  (`axolotl.spec.ts`, `poisson-rouge.spec.ts`, `species-wiki.spec.ts`) : les chercher avec
  `grep -rn "<environnement>" e2e src --include=*.spec.ts` avant de pousser. (2026-11-28)

## Simulation

- **Comparer des étages de nage (`depth`) dans un même processus : le premier gagne** (cycle 578,
  #424) : les bornes de nage sont gardées en cache par espèce, donc modifier `SPECIES.x.depth` entre
  deux mondes ne change rien et tous les réglages donnent les mêmes chiffres. Un processus par
  réglage. Et une capture ne montre qu'un instant : 1 à 2 points d'étage y déplacent tout le banc.
  Choisir d'abord sur la mesure (plusieurs graines), puis regarder les captures. (2026-12-30)
- **Poisson qui tourne sur place : mesurer le séjour dans un petit rayon, sur beaucoup de graines**
  (cycle 577, #424) : la distance nagée reste normale et une seule graine trompe (la 101 donnait
  130 s, la 2 et la 11 tout le relevé). Compter la plus longue suite de positions tenant dans 5 cm
  de rayon, sur 900 s, avec et sans voisins. Les trajectoires sont chaotiques : un réglage qui
  paraît meilleur sur 14 graines peut être un hasard, le vérifier sur d'autres. (2026-12-30)
- **Évitement qui pousse un poisson dans un corail : regarder la normale du bout de la prospection**
  (cycle 577, #424, déjà vu en #1356) : à moins de 8 cm d'une boîte, le point visé tombe dedans et
  sa face la plus proche peut être celle d'en face. Au contact, prendre la force à la position du
  poisson (`obstaclePush`, `sim/swim-steering.ts`), réservée aux espèces concernées. (2026-12-30)
- **Poisson trop haut : chercher un rival dessous avant un obstacle** (cycle 576, #424) : la blennie
  survolait les coraux, et l'évitement semblait en cause ; mais les montées au-delà de 40 % venaient
  de la distance minimale entre rivaux (`enforceRivalDistance`), un gramma plus bas la portant sur
  son dos. Pour les séparer : comparer à chaque pas `y − py` à `sin(pitch) · speed · dt` ; l'écart
  est ce qui déplace le poisson hors de sa nage. Une seule graine ne suffit pas : le défaut n'est
  net que dans un récif peuplé, sur 5 graines sur 12. (2026-12-29)
- **Le décor de départ dépasse d'un centimètre sa borne d'emprise** (cycle 554, #185) : une
  grande plante du bac tropical est à z = −0,19, `clampDecorPosition` l'accepte jusqu'à −0,180.
  Tout redimensionnement, même de la seule hauteur, l'y ramène : comparer à la position bornée,
  pas à celle d'origine. (2026-12-27)

- **Événement périodique au pas fin : compté deux fois quand il tombe pile sur un pas** (cycle 549,
  #1394) : « le reste de `time / période` est sous `dt` » donnait 14 coups de bec au lieu de 10,
  l'arrondi de `tick × SIM_DT` tombant tantôt avant, tantôt après la limite. Centrer le pas sur
  `time` (`peckPhase(time + dt / 2)`, `pecksDuring`) : la limite n'est plus sur un bord.
  (2026-12-26)
- **Le récif n'avait pas d'algues** (cycle 549, #1394) : `hasAlgae` les limitait à l'eau douce et
  servait aussi à la lampe et à l'encrassement. Pour ces deux-là, utiliser `isFreshwaterTank`.
  (2026-12-26)
- **Un point visé au récif, au ras du sable, est souvent hors d'atteinte** (cycle 542, #1380) :
  un terrier unique tiré comme un centre de territoire (`territoryHome`) laissait le gobie de
  la graine 42 des minutes à 0,42 m de lui, coincé derrière un corail (vitesse de ruée, aucun
  progrès), et 8 essais ne trouvaient aucun point libre au ras du sable pour un gobie sur
  quatre. D'où `burrowHome` : plusieurs candidats (identifiant décalé dans le cache des
  territoires), le plus proche du poisson. Avec 6 candidats, 6 gobies sur 60 n'atteignaient
  jamais leur terrier en 600 s (20 graines, trois gobies ajoutés au récif de départ), et 26 %
  des guets échouaient. Corrigé au cycle 557 (#1400) par 12 candidats **et** l'évitement
  rapproché en route (`closeAvoid`, `holdInto`) : 0 sur 60, 1,4 % des guets. Écarter les
  terriers masqués par un obstacle (ligne droite poisson → entrée) a été essayé : aucun gain.
  Pour tout nouveau « retour à un point » au fond du récif, penser d'abord à `closeAvoid`.
  Sonde utile : distance au point et vitesse toutes les 0,1 s dans une spec temporaire.
  (2026-12-27)
- **Guet du gobie : tenu à côté du monde, perdu par un `structuredClone` direct** (cycle 546,
  #1389) : `burrowEntryOf` (`sim/burrow-holds.ts`) est indexé par l'objet poisson. Copier un
  monde par `cloneWorld`, qui le reporte. Un poisson recréé (`{ ...fish }`, `fitFish`) ou relu
  d'une sauvegarde ne retrouve sa posture au terrier qu'au pas suivant : en pause, il reste
  posé sur le sable jusqu'à la reprise. (2026-12-26)
- **Corps enfoncé dans le sable : il dépasse sous le bac** (cycle 542, #1380) : le sable n'a
  que `SAND_THICKNESS` (6 cm) d'épaisseur, et rien ne cache le dessous du bloc de sable de
  profil. Un gobie de 13 cm dressé à 1,25 rad, tête dehors, sortait la queue sous le bac
  (vue `side`). `applyBurrowPose` dresse moins un corps plus long que le sable n'est épais.
  Une posture rendue ne vit qu'au rendu : la simulation garde le poisson dans ses bornes de
  nage, sinon `save-animals` refuse la sauvegarde (position hors de `hard`, inclinaison au-delà
  de `maxPitch`). (2026-12-25)

- **Critère « au plus 18 % de granulés pourris » du distributeur au bord du seuil**
  (cycle 526, #1327, #1308) : `feederRun(graine, 3)` donne sur `main` 22/136 (graine 1),
  25/140 (graine 2, 17,9 % pour 18 %) et 10/139 (graine 3). Tout changement de trajectoire des
  guppys du bac par défaut fait basculer une des deux graines testées : parade telle quelle
  22/138 et 29/138 ; parade suspendue quand de la nourriture est dans le bac 32/137 et 23/137 ;
  avec une fenêtre de 40 s 10/140 et 34/144. Le nombre de pourris varie de façon chaotique
  (qui mange quel granulé), pas avec l'effet voulu. Ne pas régler une fonctionnalité sur ces
  deux graines. Mesuré au cycle 527 sur les graines 1 à 9 : `main` de 7,2 à 29,8 % (17,1 % au
  total), parade de 8,5 à 23,4 % (17,1 % au total) ; le seuil du bac tropical est passé à 25 %
  (`MAX_ROTTEN_SHARE_TROPICAL`, commentaire sur #1308), le récif garde 18 %. Pour mesurer : une
  spec jetable par graine qui appelle `feederRun(graine, 3)` et fait échouer un
  `expect(texte).toBe('')` pour afficher les valeurs (`console.log` est muet sous `ng test`,
  `node:fs` refusé par le compilateur). (2026-12-23)
- **`world.ts` et `render/aquarium-view.ts` au plafond de leur exception de lignes** (cycle 521,
  #1326) : 741 et 631 lignes, le lint refuse une ligne de plus. Brancher un ajout dans un module
  voisin déjà appelé (`sim/swim-aftermath.ts` après la nage, `sim/world-step-life.ts` au pas de
  vie, `ViewLayers` pour le rendu, ex. `ViewLayers.setStill`) plutôt que dans ces fichiers. Un
  état retiré au pas de vie (`stepLifeInPlace`) reste dans le monde en mode décor, qui saute ce
  pas : l'empreinte `decor+distributeur` de `step-caracterisation.spec.ts` l'a révélé. Pour
  prouver qu'une empreinte ne change que par un champ ajouté, relancer l'ancienne valeur avec
  `JSON.stringify(world, (k, v) => (k === '<champ>' ? undefined : v))`. (2026-12-23)

- **Ne jamais modifier `world.decor` en place** (cycle 507, #1306) : le relevé de capacité des
  scénarios (`sim/scenario-capacity.ts`) garde le volume réel par tableau de décor
  (`WeakMap`), avec l'environnement, les dimensions et le nombre d'obstacles pour clé. Un
  `push` ou une retouche d'un élément du même tableau laisserait un volume périmé. Remplacer le
  tableau, comme `setDecorInPlace` et `setTankDimensionsInPlace`. Autre détail utile pour les
  tests de scénario : `advanceScenario` enchaîne toutes les consignes déjà vraies en un appel,
  une consigne qui reprend la condition d'une précédente se coche donc dans le même relevé que
  la consigne qui la précède. (2026-12-21)
- **Le point d'arrivée des paillettes est mémorisé par référence** (cycle 516, #1334) :
  `feederFlakePoint` (`sim/feeder-landing.ts`) garde son dernier résultat (`LAST`) tant que le
  tableau de décor et l'objet `groundFor` sont les mêmes. Choix retenu : garder ce mémo et le
  protéger par des tests (`feeder-landing-memo.spec.ts`) plutôt que mettre `rockModel` en cache
  (cache de voxels par rocher, mémoire et invalidation à gérer pour un seul appelant). Ces tests
  échouent si une édition (`setDecorInPlace`) modifie le tableau en place au lieu de le
  remplacer, et figent la limite : un `push` sur un tableau déjà lu rend l'ancien point. Même
  règle que l'entrée précédente : remplacer `world.decor`, jamais le modifier. (2026-12-22)
- **Au bac par défaut, la graine ne change ni le décor ni l'effectif** (cycle 523, #1334) :
  `createDefaultWorld(seed)` pose les mêmes rochers, plantes et animaux (12 néons, 6 guppys,
  6 corydoras) quelle que soit la graine, et le point d'arrivée des paillettes est le même.
  Un écart entre graines sur les granulés pourris ou la faim vient donc des trajectoires des
  animaux, pas du placement. Sonde du cycle 523 sur trois jours au pas fin : 22, 25, 10 et 21
  pourris sur 136 à 140 lâchés (graines 1, 2, 3, 42), corydoras au plus à 0,77, 0,64, 0,72 et
  0,88. Ne pas chercher de cause de placement à une graine isolée ; comparer plusieurs graines
  avant de conclure. (2026-12-23)
- **Seuil « au plus » d'une carence : l'arrondi de 0,6 − 0,2 dépasse 0,4** (cycle 506, #1304) :
  la carence avance par pas de `DEFICIENCY_STEP` (0,2) ; partie de `3 × 0,2`
  (0,6000000000000001), elle vaut 0,4000000000000001 après un granulé végétal, et
  `deficiency-at-most` 0,4 restait fausse. Placer un seuil entre deux pas
  (`DEFICIENCY_THRESHOLD − DEFICIENCY_STEP / 4`, 0,45), ou en dessous d'un pas entier avec marge
  (0,3 contre 0,2000000000000001). Même prudence pour toute grandeur qui avance par pas
  décimaux. Corollaire : `sim/classroom-scenario.ts` est à la limite de 600 lignes ; l'état de
  départ des animaux est sorti dans `sim/scenario-start-animals.ts`, y ajouter les prochains
  champs de départ portant sur les animaux. (2026-12-21)
- **Extraire une condition : ne pas inverser ses comparaisons** (cycle 432, #1143) : en
  sortant le filtre de `nearestPellet` dans une fonction, réécrire
  `y < min || y > max` en `y >= min && y <= max` (« éligible » au lieu d'« écarté ») change le
  sort d'une valeur `NaN`, pour laquelle toute comparaison est fausse. Dans une refactorisation
  sans régression, garder l'expression d'origine telle quelle (nommer la fonction selon son
  sens, `isExcluded`) et figer le cas `NaN` par un test de caractérisation. (2026-12-11)
- **Texte décrit composé dans une boucle chaude : regroupement 12 fois plus lent** (cycle 396,
  #1063) : `journalDays` composait l'en-tête de chaque jour par
  `frenchJournalText(describedJournalDayHeading(…))` (trois textes décrits imbriqués) ; le test
  de bornes de `journal-days.spec.ts` passait de 144 ms à 1 704 ms, et la CI de `main` a
  dépassé le délai de 5 s. Dans une fonction de `sim/` appelée par élément (regroupement, tri,
  filtre), garder un chemin français direct et laisser l'interface composer le texte décrit à
  l'affichage ; un test vérifie que les deux donnent le même français. Avant d'ouvrir la PR
  d'une tranche de traduction de `sim/`, lancer le test lourd de la zone **et** celui du
  chemin appelé par boucle : le test lourd existant ne couvrait pas ce chemin (rétro #1072).
  (2026-12-07)

- **Problème de sauvegarde décrit : plus une chaîne** (cycle 406, #1081) : les règles de
  `sim/save-schema.ts` portent un `SaveProblem` (texte décrit ou français). Trois pièges : un
  `typeof x === 'string'` qui distinguait « problème » de « objet relu » ne marche plus pour un
  problème décrit (`save-animals.ts` renvoie désormais un résultat étiqueté `Parsed<T>`,
  `{ value }` ou `{ problem }`, testé par `'problem' in …`, #1088) ; une erreur levée à l'écriture qui joint des problèmes doit les composer
  (`frenchProblem`), sinon elle affiche `[object Object]` (tests `toThrow(/vitesse/)`) ; une
  règle déclarée en constante sans annotation (`field('id', uint32, 'id doit…')`) a un type
  littéral, et `problemsOf` sur elle donne un tableau où l'on ne peut rien pousser d'autre :
  annoter `const found: SaveProblem[]`. (2026-12-08)

- **Rassembler des poissons sous le distributeur : point visé dans un coin, groupe dispersé**
  (cycle 339, #906) : le point de chute (`feederSpot`) est à 3 cm de la vitre arrière et près
  du bord gauche. Visé tel quel, l'évitement des parois l'emporte (comme l'anémone, #150) :
  les néons longeaient la vitre et finissaient à 40 cm du point, guère mieux que sans
  distributeur. Les places visées sont ramenées à 10 cm des bornes de nage
  (`ANTICIPATION_WALL_CLEARANCE`) : distance moyenne au point de chute sous 20 cm, contre 50 à
  65 cm sans attente. Le pilotage de banc (`schoolSteeringInPlace`) ne sert pas à attirer vers
  un point : il est ignoré pour les espèces sans banc. (2026-11-30)
- **Rations du distributeur jamais mangées au pas fin, invisibles au gros pas** (cycle 503,
  #1296) : le gros pas (`feedAnimalsInPlace`) fait manger chaque ration d'un coup, si bien que
  les scénarios du distributeur passaient alors qu'au pas fin aucun granulé n'était mangé. Deux
  causes : les granulés tombaient à 4 cm de la vitre arrière, contre la plante haute du coin,
  hors de la zone où nagent les poissons (ramenés à 10 puis 15 cm, presque aucun n'était encore
  mangé ; à 20 cm, tous le sont : `FEEDER_DROP_INSET`, `feederDropPoint`) ; et une ration ne
  valait qu'un clic (5 granulés) pour 24 poissons. Une ration vaut désormais 2 granulés par
  animal (`feederRationDrops`). Tout comportement vérifié au gros pas doit l'être aussi au pas
  fin sur quelques jours de jeu (`world-feeder.spec.ts`). Reste : les corydoras ne reçoivent
  rien, tout est mangé en pleine eau avant d'atteindre le fond. (2026-12-20)
  Suite (cycle 511, #1308) : la part des poissons du fond tombe désormais en granulés coulants
  au milieu du bac (`feederRation`, `feederBottomDropPoint`) ; corydoras sous 0,7 aux graines
  1 à 3. Trois constats mesurés : (1) lâchés au point de chute, les granulés coulants étaient
  mangés à 13 sur 15 par les poissons qui y attendent le repas, et les deux restants se posaient
  sur la roche du coin (y = 0,16), au-dessus de la tranche des corydoras (0,1 de la hauteur
  d'eau) ; (2) autour de ce point, même posés sur le sable (x = -0,19), ni paillettes ni
  granulés ne sont trouvés par les corydoras, alors qu'au milieu du bac ils le sont en 10 s ;
  (3) l'ancienne ration (2 granulés par animal) laissait pourrir ~22 granulés par ration sur
  `main`, surtout des paillettes posées sur cette roche : la ration suit maintenant la faim du
  jour de chaque espèce (`dailyPellets`), ~10 pourrissent encore. **Reste** : les paillettes non
  mangées en pleine eau se posent sur la roche du coin, hors de portée de tous ; déplacer le
  point d'arrivée des rations (`feederDropPoint`, partagé avec l'attente du repas, #906) hors du
  décor. Sonde : compter les granulés qui disparaissent à `expiryAge` pas à pas. Coût : trois
  jours au pas fin, 25 à 40 s par graine en local (deux cœurs). (2026-12-21)
  Suite (cycle 512, #1308) : les paillettes tombent maintenant à mi-chemin entre le point de
  chute et le milieu du bac, puis glissent jusqu'au sol libre (`sim/feeder-landing.ts`, même
  point pour l'attente du repas). Pourris sur trois jours, graines 1 à 3 : 30, 28, 30 sur la
  roche ; 26, 20, 15 au premier sol libre près du coin ; 15, 19, 14 à mi-chemin. Le critère
  « au plus un dixième » n'est **pas** atteint : posées sur le sable, les paillettes restantes
  sont dans la tranche des corydoras, mais ceux-ci, déjà rassasiés par leurs granulés coulants,
  ne les mangent pas. Ce n'est plus une question de point d'arrivée mais de quantité (arrondi au
  lâcher de 5 de chaque part). Comptage : `feederRun` relève les granulés toutes les 10 s
  simulées (plus court que leur vie, 31,5 s au moins) et garde les objets retirés, dont `age`
  reste figé à `expiryAge` s'ils ont pourri. (2026-12-21)
  Suite (cycle 513, #1332) : critère révisé par Planif à 15 %, asserté pour les graines 1 à 3
  sur trois jours (un fichier par graine, `testing/feeder-seed-suite.ts`, pour répartir les
  simulations sur les processus du job unitaire). Graine 42 : 35 pourris sur 140 et corydoras
  à 0,908 : la marge dépend de la graine. **Le glissement vers le milieu ne suffit pas partout** :
  au bac d'eau froide, tout le trajet jusqu'au milieu est sur le décor ; le point repart alors
  vers le point de chute. Au bac d'eau froide, les 15 granulés de trois jours pourrissent tous
  sur le sable, sur `main` comme après #1332 : personne ne les mange (hors de #1308). (2026-12-22)
  Suite (cycle 518, #1333, ADR 0217) : au récif, les paillettes tombaient hors de portée des
  poissons-clowns (attachés à leur anémone, perception de 15 cm) et sous la tranche des
  chirurgiens (au-dessus de 20 % de la hauteur d'eau) : le point d'arrivée du repas est désormais
  à côté de l'anémone (`feederMealPoint`). Le reste des pourris venait de l'arrondi au lâcher de
  5 (15 granulés pour 11,4 mangés) : la ration se compte au granulé, marge 1,1. Un bac sans
  mangeur (axolotl seul) ne reçoit plus rien. Sonde rapide hors de vitest : un script qui importe
  `sim/world.ts`, empaqueté par `npx esbuild --bundle --platform=node`, simule trois jours au pas
  fin en 2 s, contre 9 à 40 s sous vitest. (2026-12-22)
- **Nourriture posée au pied du décor : l'évitement des obstacles empêche de la prendre**
  (cycle 519, #1315) : au bac de « Chacun son régime », des pastilles posées sur le sable à 2 à
  7 cm d'un rocher ou d'une plante (dans `AVOID_ZONE`) n'étaient presque jamais mangées : à
  chaque approche, l'évitement repoussait l'otocinclus, qui tournait autour du granulé sans
  descendre à `EAT_DISTANCE`. Au centre, loin du décor, tout était mangé. Le poisson qui vise
  de la nourriture posée au fond (point visé ramené au plancher de nage), à moins de 10 cm à
  l'horizontale, passe à l'évitement rapproché (`nearsFloorFood`, `closeAvoid`, comme le gardien
  d'une ponte). Sans la limite de 10 cm, les corydoras du distributeur, mieux nourris de
  paillettes au pied du décor, laissaient pourrir leurs granulés coulants : graine 2 de
  `world-feeder` à 26 pourris sur 140 (critère : 18 %) ; avec elle, 25. Les pourris du
  distributeur varient de ±10 d'une trajectoire à l'autre : vérifier les graines 1 à 3 et 42
  (sonde `feederRun` hors de vitest) avant de toucher au pilotage vers la nourriture. **Reste** : un granulé posé **sur** un
  rocher est dans la sphère de collision du rocher (2 à 5 cm au-dessus du sable) : caché par
  `hasLineOfSight` (extrémité à moins de `clearance` de l'obstacle) et hors d'atteinte ; il
  pourrit sans être vu. Sonde : `foodTarget` et `hasLineOfSight` sur chaque otocinclus, puis
  `obstacleDistance` du granulé à chaque obstacle. (2026-12-22) **Corrigé** au cycle 524
  (#1344) : un granulé qui tomberait sur un rocher ou un bois (plus de 1 cm au-dessus du sol
  nu), **ou à moins de 4 cm de leur forme de collision**, glisse dès le dépôt au sable libre le
  plus proche (`sim/pellet-slide.ts`, cercles de 1 cm jusqu'à 20 cm, dans l'eau et dans la forme
  du bassin). Piège : le seul critère de hauteur (celui de `isFreeGround`) ne suffit pas, la
  forme de collision déborde des voxels : glissées juste au bord du rocher, les pastilles
  restaient dans la sphère et aucun otocinclus n'était nourri. Les voxels d'un rocher se reconstruisent
  à chaque `rockModel` : la recherche les construit une fois par dépôt (`restSurface`), sinon
  chaque point testé coûte autant qu'un rocher entier. (2026-12-23)
- **Un repas de deux dépôts ne nourrit jamais les six otocinclus : e2e en temps de jeu**
  (cycle 520, #1345) : les premiers arrivés mangent deux pastilles (faim 0,5, satiété 0,25),
  les deux ou trois autres restent affamés et carencés une fois le sol vide. Un e2e qui clique
  une fois puis attend « Voir la carence reculer » avec un délai d'horloge passait en local
  selon l'instant du clic et échouait en CI 2 fois sur 2. Recommencer un repas dès que
  `data-aqfish-food` retombe à 0 (sonde au pas fin en (0,15 ; 0), 12 instants : 2 à 5 repas,
  14 000 pas au plus) et borner chaque attente en pas (`data-aqfish-tick`), pas en secondes :
  le runner en rendu logiciel avance bien moins de pas par seconde. (2026-12-22)
- **Température de référence du bassin : `ambientTemperature`, pas `WATER_TEMPERATURES`**
  (cycle 315, #858, ADR 0186) : au bassin, la référence suit la saison (`WaterState.ambient`, de
  4 à 24 °C). Comparer l'eau à `WATER_TEMPERATURES.bassin` (18 °C) rend l'eau « mauvaise » et
  déclenche les points blancs en hiver. Pour une jauge, passer `sampleReference(sample)` à
  `temperatureLevel`. Pour tester un bassin en hiver sans avancer des millions de pas, poser
  `tick` et `time` du monde (`pond-season.spec.ts`, `e2e/koi.spec.ts`). (2026-11-27)

- **Modèle agrandi pour la lisibilité : la charge dans l'eau suivait la taille du modèle**
  (cycle 303, #836) : `waterLoad` prend le cube de `bodyLength` ; la crevette cerise a un modèle
  de 10 cm pour 3 cm en vrai, si bien que dix crevettes dans 30 L faisaient monter l'ammoniaque à
  1,2 mg/L et le pH à 4 (S8 impossible). Sa longueur réelle est dans `LOAD_BODY_LENGTHS`
  (`sim/water.ts`) ; toute espèce agrandie pour le rendu doit y figurer. Autre piège du même
  cycle : une condition « nourrie » lue à un instant fixe (fin de couvée) tombe sur la même phase
  que les repas du harnais (périodes multiples l'une de l'autre) ; un seuil à 0,5 basculait selon
  l'arrondi (0,4999 ou 0,5000001). Prendre une marge (`SHRIMP_FED_HUNGER` = 0,75). (2026-11-25)
- **Plantes à tige : les alevins s'écartent de leur refuge** (cycle 297, #823) : pour un
  scénario « bac très planté », deux plantes à tige serrées (échelles 1,2 et 1) gardaient
  **moins** d'alevins que de petites touffes (0 à 2 contre 4 à 7 sur 15 en 120 s) : relevé fait,
  les alevins quittent souvent le rayon de refuge ; cause probable, non prouvée : leurs
  sphères de collision repoussent les alevins qui tournent autour à 7 cm, et ils sortent
  souvent du rayon de refuge (`FRY_HIDE_RADIUS`, 12 cm), couverture 0. Des touffes (collision
  basse) gardent les alevins dans le rayon. Pour tester un refuge, mesurer d'abord la
  couverture des alevins au fil du temps (`fryCover`) plutôt que supposer qu'ils restent près
  de leur plante. Le scénario S13 fait la nage complète (pas de 1/60 s) : 120 s de jeu pour
  deux bacs prenaient 1,4 s en local mais 6,3 s sur la CI (délai de 5 s dépassé) ; le réduire
  à 60 s et 8 néons a suffi. Compter un facteur 5 entre local et CI. (2026-11-25)
- **Plantes actives : l'azote d'un bac au décor par défaut n'est plus conservé** (cycle 296,
  #821, ADR 0175) : les plantes du décor (tropical, eau froide) absorbent ammoniaque et nitrates
  et relèvent le pH dès le premier pas. Un test qui mesure l'azote au mg/L près (part au repos,
  ration mangée, conservation par le filtre) avec `DEFAULT_DECOR` échoue sans régression :
  éteindre la lampe (`lighting: 0`, aucune absorption ni pousse, le reste du pas identique) ou
  prendre un décor sans plante, plutôt qu'affaiblir l'assertion. Les empreintes de
  `non-regression.spec.ts`, `step-caracterisation.spec.ts` et les lignes « ok » de
  `save-caracterisation.spec.ts` changent pour les bacs plantés (paludarium par défaut sans
  plante : inchangé). Un bac peuplé sans changement d'eau finit acide (dérive linéaire du pH) :
  le pH se relève seulement par l'azote absorbé. (2026-11-24)
- **Avance à gros pas : l'ammoniaque d'un pas n'est convertie qu'au pas suivant** (cycle 288,
  #799, ADR 0169) : `stepWaterInPlace` calcule les conversions sur les concentrations du début
  du pas, puis ajoute la production. À pas long, l'ammoniaque de fin de pas est donc trop haute
  d'environ `pas × AMMONIA_CONVERSION` (27 % à 60 s, 2 % à 5 s). Garder
  `ECOSYSTEM_STEP_SECONDS` petit devant 120 s, ou intégrer exactement (ce qui change le pas fin
  et toutes les empreintes). Les repas du harnais devaient aussi tomber assez souvent (faim d'un
  guppy pleine en 150 s) : depuis #964 (ADR 0203), la faim est recalée sur le jour de jeu et un
  repas par jour de jeu suffit.
  Comparer au pas fin coûte cher : 72 000 pas pour un jour de jeu, et la CI (couverture v8)
  est environ 18 fois plus lente qu'en local ; au premier essai, deux tests ont dépassé les 5 s
  par défaut de Vitest. Comparer sur un jour au plus, et donner un délai explicite.
- **Changer le bac de départ (décor ou population de `createDefaultWorld`) déplace une
  trentaine de tests** (cycle 347, #962) : deux radeaux ajoutés au décor tropical ont fait échouer
  30 tests de `src/app/sim` (empreintes de `non-regression`, `step-caracterisation`,
  `save-caracterisation`, empreinte dorée de `room-state`, tests qui comparent le monde par
  défaut à `DEFAULT_DECOR`), sans compter l'interface, l'e2e et toutes les captures. Prévoir un
  cycle entier pour un tel changement, mesuré d'abord par un scénario jetable
  (`createWorld(…, decor, 'tropical')`), et suivre les pièges des empreintes (ci-dessous) : ne
  remplacer que les lignes `ok …` des caractérisations, jamais l'empreinte dorée. (2026-12-01)
  **Fait** au cycle 350 (#963) : 119 empreintes `ok …` remplacées par script depuis le diff de
  l'échec (aucun refus changé) ; les tests qui parlent de création ou de boucle de pas (empreinte
  dorée de `room-state`, seuil de nitrates d'`ecosystem-step`) gardent le décor d'avant
  (`createWorld(…, DEFAULT_DECOR, 'tropical')`), ceux qui parlent du monde par défaut passent à
  `TROPICAL_DECOR`. Un redimensionnement remonte les plantes flottantes avec la surface : une
  comparaison « décor inchangé » doit passer par `floatAtSurface`.
- **`DecorLayer.clear` ne remettait pas à zéro le compte des ombres flottantes** (cycle 350,
  #963) : après `dispose` d'une vue qui affichait des radeaux, `decorCount` valait −2. Tout
  compteur d'un calque se remet à zéro dans `clear`. (2026-12-01)
- **Scénarios d'écosystème : jours de 20 minutes, azote en secondes** (cycle 288, #799 ;
  **résolu** cycle 289, #805, ADR 0170) : l'azote était calé en secondes sur le tableau de
  bord, l'entretien et la maturation du filtre en jours de jeu (1 200 s). Désormais
  `NITROGEN_DAY_SCALE` (1/8) ralentit tout le cycle de l'azote **et** la dérive du pH. Toute
  nouvelle durée d'azote, de pH ou de calibrage du tableau de bord se pense en jours de jeu ;
  un test de calibrage écrit en minutes d'avant #805 se réécrit en durées × 8
  (`runNitrogen` de `water.spec.ts`, pas × 8 pour garder le nombre de pas), pas en bornes affaiblies.
- **Recaler l'azote : ne pas oublier le pH** (cycle 289, #805) : avec seulement l'azote divisé
  par 8, S12 restait rouge par la santé (0,20) et non par l'eau : la dérive du pH, elle aussi
  calée en secondes, tirait le pH hors de la plage tolérée des espèces entre deux changements
  d'eau. Relever la santé et le pH en même temps que les composés quand un scénario échoue.
  Diviser la production **et** les conversions garde les concentrations d'équilibre
  (ammoniaque, nitrites, densité du bilan) au bit près ; diviser la seule production aurait
  rendu le cyclage (S4) invisible.
- **Composés azotés : mg/L en mémoire, unités de jeu au schéma 1** (cycle 284, #793, ADR 0167) :
  `World.water.ammonia`, `nitrite`, `nitrate` sont en mg/L, mais un document au **schéma 1**
  (`serializeWorld`, liens partagés, fichiers `.json` fabriqués dans les e2e) les écrit en
  unités de jeu (ammoniaque × 2, nitrites × 8) et `parseWorld` les reconvertit. Un e2e qui pose
  `world.water = { ammonia: 1 }` puis passe par `serializeWorld` parle donc en mg/L ; un JSON
  au schéma 1 **écrit à la main** doit être en unités de jeu. Nouveau seuil ou nouvelle
  constante azotée : en mg/L, et le diviser par le facteur de `sim/water-units.ts` pour
  retrouver l'ancienne valeur. Pour prouver qu'un changement d'unités ne change pas le
  comportement, reconvertir l'eau en unités de jeu avant le hachage des empreintes : elles
  doivent retomber sur celles de `main`. (2026-11-23)
- **Changer la production d'ammoniaque change des caractérisations qui ne parlent pas d'eau**
  (cycle 287, #798, ADR 0168) : `save-caracterisation.spec.ts` part de sauvegardes **simulées**
  (`realWorld` : bac avancé et nourri), donc toutes ses empreintes « ok » changent (93 cas),
  jamais ses messages de refus : ne remplacer que les lignes `ok …` (diff `- Expected / +
Received` de l'échec), et vérifier qu'aucun refus ne bouge. `room-state.spec.ts` (empreinte
  dorée) : remettre dans l'eau les composés azotés relevés sur `main` avant le changement, et
  vérifier les nouveaux à part, plutôt que réécrire l'empreinte. Pour relever une valeur de
  `main`, un spec jetable qui échoue avec `expect([a, b, c]).toEqual([])` affiche les nombres
  en entier (pas de `node:fs` dans les specs : pas de types Node). (2026-11-23)
- **Lire `fishes` pendant la boucle de pas mélange fin et début de pas** (cycle 236, #669) : la
  crevette nettoyeuse (`stepWalker`) recevait le tableau vivant des animaux ; ceux déjà avancés
  dans la boucle étaient lus à leur position de fin de pas, les autres au début. Déterministe,
  mais dépendant de l'ordre, contrairement au banc, à la nourriture et aux comportements. Tout
  calcul qui lit **d'autres** animaux se fait avant la boucle, ou sur un instantané
  (`neighborsInto`, tampon réutilisé, pris seulement si une espèce en a besoin). Test type :
  rejouer le pas à la main sur une copie (`structuredClone`) du début du pas et comparer à
  l'octet. (2026-11-17)
- **Maladie liée à la santé : un bac jamais nourri tombe malade** (cycle 193, #548) : les
  champignons naissent sur un animal affaibli (santé < 0,5) ; or le bac par défaut, jamais
  nourri, passe sous 0,5 vers 5 minutes simulées (faim). Un test « bac par défaut sain sur
  10 minutes » échoue donc pour une maladie qui dépend de la santé : borner la durée (santé
  encore haute) ou nourrir, et tester la chaîne faim → faiblesse → maladie à part. (2026-11-10)
- **`delete` sur l'état d'eau du monde (`changeWaterInPlace`)** (cycle 171, #505) :
  `sim/water.ts` retire la dureté (`gh`, `kh`) de `world.water` par `delete water[key]` quand
  un changement d'eau la ramène à celle du robinet, comme le sel. Décision : on garde ce
  `delete` (action ponctuelle de l'utilisateur, jamais dans la boucle de pas ; l'absence du
  champ est le contrat de la sauvegarde et des empreintes de référence). À reconsidérer
  seulement si l'eau devient un objet lu ou écrit à chaque pas par le moteur : un `delete` y
  change la forme de l'objet (accès moins optimisés) ; préférer alors des champs toujours
  présents, `undefined` exclu de la sérialisation. (2026-11-07)
- **Un objet collé à une vitre n'est jamais à portée d'un nageur** (cycle 168, #478) : les
  bornes de nage (`boundsFor(...).hard`) sont à 3 cm des vitres pour le corydoras (4 cm pour
  le néon), et la marge aux parois les en éloigne encore. Avec une distance brute de 5 cm, les
  adultes ne mangeaient qu'1 œuf de vitre sur 51 en 180 s (neuf graines). Diminuer l'écart
  vers la vitre d'une portée (`EGG_GLASS_REACH`, `eggReachDistance2`) : 13 sur 51. Même
  remarque pour tout futur geste « contre la vitre » (broutage, nettoyage). (2026-11-07)

- **Horloge du jour d'un bac rangé** (cycle 164, #318 point 4, ADR 0076 « Limite connue ») :
  l'horloge du jour (`DayClock`) est celle du bac affiché, mais chaque monde la lit à son
  propre `time` ; un bac rangé dont le temps diffère de celui du bac affiché voit une autre
  heure (rythme jour/nuit décalé). Sans effet sur l'eau, la faim ni la liste des bacs (faim en
  clair depuis #318). À reprendre si un écart se voit à l'écran (bac posé rendu dans son
  repère, lot 3c) ou si la pièce passe à un jour commun : partir de `stepRoom` (ADR 0076).
  (2026-11-07)
- **Nouvel état dans l'eau : le copier dans `copyWater`** (cycle 162, #476) : `copyWater`
  ne recopiait que le tableau `catappa` ; un autre tableau ajouté à `WaterState` (couvertures
  des algues) serait partagé entre le monde et sa copie (`cloneWorld`, sauvegarde), et un
  pas sur l'une changerait l'autre. Tout champ tableau de l'eau doit y être recopié (test
  « copie de l'eau » de `algae.spec.ts`). (2026-11-06)

- **Échelles d'alevin trop proches : invisibles en pixel art** (cycle 199, #566) : à quelques
  pixels de scène, un poisson à 0,8 et un à 0,9 de l'adulte ont la même silhouette. Garder au
  moins 0,15 d'écart entre jalons (test `trois tailles lisibles`) et regarder la vue `front`
  (`front-alevins`) : vue de dessus, un alevin pâle sur le sable ne se distingue presque pas.
  Teinte de pâleur : le sable (`PALETTE.sable`) ; la teinte d'eau claire passe pour un reflet.
  (2026-11-11)
- **Alevin né près de sa mère : mangé au premier pas** (cycle 156, #459) : né à moins de 4 cm
  d'elle, hors des plantes, un alevin est dans le rayon de prédation de tous les adultes du
  banc ; sur la graine 42, 7 des 13 alevins d'exemple disparaissaient dès le premier pas.
  D'où un âge de grâce (`FRY_SAFE_AGE`) et des alevins d'exemple (`alevins=1`) nés près de la
  plante la plus proche. Tester la survie sur le bac par défaut avancé, pas seulement la règle
  de prédation isolée. (2026-11-06)
- **Nouvel animal en cours de partie : le banc de son espèce change** (cycle 156, #459) : des
  alevins ajoutés au bac déplacent aussi les adultes de leur espèce (banc par espèce), donc
  une capture avec alevins n'est pas « la capture par défaut plus des petits poissons ». Les
  angles par défaut, sans alevin, restent identiques à l'octet (vérifié par `cmp`). (2026-11-06)
- **Point visé collé à une vitre : l'évitement des parois le tient à 5 cm** (cycle 144, #427) :
  un point visé sur la limite `hard` est repoussé par `wallAvoidance` (portée `AVOID_ZONE`) ;
  le poisson brouteur restait à ~5 cm de la limite de nage au lieu de la vitre. D'où
  `stepFish(…, hugWalls)` (évitement des parois annulé, obstacles gardés). Autre surprise :
  pour l'ancistrus, `preferredMaxY` est **sous** `hard.minY` (corps épais, `maxHeightRatio`
  0,06) ; toute hauteur bornée par `preferredMaxY` doit d'abord la ramener à `hard.minY`, et un
  point visé au-dessus le fait monter durablement (descente lente : test « au ras du sable »
  de `eau-douce-lot2.spec.ts` rouge). (2026-11-04)
- **Marcheur du fond enfoncé dans le sable** (cycle 142, #425) : la marche pose le **centre** du
  modèle à `walker.clearance` au-dessus du fond. Avec une `clearance` plus petite que la
  demi-hauteur du modèle (`lignes du gabarit × bodyLength / colonnes × 0,75 / 2`), pattes et
  pied disparaissent sous le sable : la néritine de 6 cm à `clearance` 0,004 ne montrait que le
  haut de sa coquille en vue `front`. Prendre `clearance` ≈ demi-hauteur. (2026-11-04)
  Suite (cycle 569, #424) : pour grandir un marcheur **sans toucher à la simulation** (changer
  `clearance` change les empreintes), ajouter des rangées vides au bas du gabarit : chacune relève
  le modèle d'un demi-voxel. Donner à la queue le même nombre de rangées, sinon elle se détache du
  corps (les deux sont centrés sur leur hauteur). (2026-12-29)
- **Égalité de taille : l'identifiant départage le mode immersif** (cycle 141, #422) : à
  `bodyLength` égal, `smallSwimmers` range par identifiant ; une blennie (`blennie`) de 0,1
  serait passée devant le gramma (0,1) et l'aurait chassé du mode immersif du récif. Lui donner
  une longueur strictement plus grande (0,106). Une espèce marcheuse (`walker`) n'y entre
  jamais, quelle que soit sa taille. (2026-11-04)
- **Agrandir un poisson du fond le remonte** (cycle 141, #405) : la marge des parois
  (`wallMargin` ≥ demi-longueur) borne aussi le sol ; le gobie passé de 0,105 à 0,13 nage
  donc un peu plus haut (médiane vers 14 % de la hauteur d'eau au lieu de 8 %). Vérifier les
  tests de hauteur et les captures après tout agrandissement. (2026-11-04)
- **Petit objet au fond : en faire un relief, pas un obstacle** (cycle 584, #62) : les marcheurs
  gardent `wallMargin` (5 cm) à tout obstacle. Le diffuseur de 2,4 cm ajouté à leurs obstacles
  fermait une poche avec le rocher voisin : une crevette y restait jusqu'à 29 min, sans qu'aucun
  test échoue. Relever `groundHeight` (`sim/diffuser.ts`) les fait passer dessus. Chercher les
  pauses anormales (temps passé dans un rayon de 2 cm, avant et après) dès qu'un obstacle est
  ajouté. (2026-12-30)
- **Les marcheurs du fond traversent les obstacles** (cycle 141, #422) : `stepWalker` ne
  regarde que le sol ; au récif, une crevette aurait traversé coraux et rochers. Le
  contournement (pas, montée ou descente vers un obstacle refusés, sauf pour s'en éloigner) est
  **opt-in** (`walker.avoidsObstacles`, crevette seulement) : l'activer pour l'axolotl change
  les captures du bac d'eau froide, dont les rochers sont des obstacles (un axolotl s'y pose
  sur un rocher au lieu de le traverser). (2026-11-04)

- **Une espèce marine ajoutée change aussi le mode immersif du récif** (cycle 134, #403) : le
  bac immersif du récif prend ses trois plus petites espèces nageuses (`smallSwimmers`), et il
  n'en avait que deux. Toute espèce du récif, même plus grande que les autres, entre donc dans
  sa population ; une plus petite que le chirurgien (0,11) l'en chasse. Mettre à jour
  `immersive-tank.spec.ts` et `recif-lot2.spec.ts`, et le dire dans l'ADR. (2026-11-03)

- **Plafonds d'ajout ≠ bornes de validation** (cycle 130, #392, ADR 0096) : `ROOM_TANK_CAP`
  (16) et `ROOM_ANIMAL_CAP` (240) ne refusent que les **ajouts** ; `MAX_ROOM_TANKS` (32) et
  `MAX_TOTAL_FISH` (60 par bac) restent les bornes de lecture d'une sauvegarde. Baisser une
  borne de validation rendrait illisibles des sauvegardes existantes. Changer pour un
  environnement jamais visité crée son bac de départ **ramené à la place restante** (vide à la
  pièce pleine, #396) et ajoute un bac même à 16 bacs (seul le catalogue applique
  `ROOM_TANK_CAP`). (2026-11-02)
- **Pièce de N bacs en e2e : injecter la sauvegarde** (cycle 131, #396) : créer 16 bacs par
  le catalogue coûte plusieurs secondes par bac en rendu logiciel. Construire la pièce dans
  le test avec `createRoom`/`addTank` (sim pur, importable depuis `e2e/`), `serializeRoom`,
  puis `page.addInitScript` qui écrit `SAVE_STORAGE_KEY` avant `page.goto('/')`
  (`e2e/plafond-bacs.spec.ts`). (2026-11-02)
- **Temps de `scripts/mesure-piece.mjs` instables** (cycle 130, #392) : d'une exécution à
  l'autre, sur la même machine, les petites pièces varient du simple au double (1 bac de 10
  animaux : 0,11 à 0,26 ms par pas). Comparer les colonnes déterministes (paires par pas,
  sauvegarde, blocs) et ne retenir des temps que l'ordre de grandeur. (2026-11-02)
- **Une espèce plus petite change la population du mode immersif** (cycle 129, #391) : le bac
  immersif se peuple des trois plus petites espèces nageuses de son environnement, triées par
  `bodyLength` puis par identifiant (`smallSwimmers`, `sim/immersive-tank.ts`). Une nouvelle
  espèce tropicale de `bodyLength` ≤ 0,055 (rasbora) entre dans ce trio, même à égalité si son
  identifiant précède dans l'alphabet, et change la population par défaut du mode immersif et
  ses captures. Le tétra braise (2 cm en vrai) a un modèle de 0,056 pour cette raison ; le
  test `wood.spec.ts` épingle aussi la plus petite longueur (0,05). Vérifier
  `immersivePopulation('tropical')` après tout ajout. (2026-11-02)

- **Cache par monde dans l'hôte : un monde rangé a pu changer pendant qu'il était affiché**
  (cycle 100, #306) : `switchEnvironment` reprend l'**objet** rangé comme monde affiché, qui
  avance et change en place, puis le range de nouveau, toujours le même objet. Une valeur
  gardée en cache par identité de monde (`WeakMap<World, …>`, gravité d'alerte de la liste
  des bacs) est donc périmée au retour. Invalider l'entrée du monde affiché à chaque relevé
  (`frozenWorst.delete(world)`), ou ne mettre en cache que des valeurs d'un monde jamais
  affiché depuis. (2026-10-29)

- **Arrondir au centimètre en multipliant par 0,01 laisse du bruit** (cycle 65, #188) :
  `Math.round(v / 0.01) * 0.01` donne `-1.4000000000000001` pour `-1.4` ; une pose ainsi
  arrondie ne se compare plus égale à la demande ni à sa relecture. Diviser à la fin :
  `Math.round(v * 100) / 100` (`snap` de `sim/room-furniture.ts`). (2026-10-25)

- **Sphères de collision d'un rocher : une partie enfouie sous sa base** (cycle 59, #170) :
  les blocs d'un rocher sont centrés à 0,2–0,45 r au-dessus de la base, donc descendent
  jusqu'à 0,8 r sous le sable, sans voxel visible. Un rocher posé sur un autre par le moteur
  reposait sur cette partie : 6 cm de vide sous lui. D'où `liftedSphereY` pour tout élément
  élevé (ADR 0046). Toujours regarder un empilement à l'image, pas seulement les tests de
  chevauchement. (2026-10-24)

- **Test de non-traversée : un poisson posé sur la surface « est dedans » à −1e-17 m près**
  (cycle 58, #169) : le filet de sécurité de `stepFish` projette le centre exactement sur la
  sphère ; `obstacleDistance` relu ensuite vaut ±1e-17. Contre un obstacle fin (bois flotté)
  que le poisson touche vraiment, `d < 0` échoue à tort. Compter « dedans » sous −1e-9 m, et
  vérifier que le test n'est pas vide (distance minimale sous `wallMargin`). (2026-10-24)

- **Attacher un poisson à un point : l'évitement l'emporte sur le retour** (cycle 52, #150) :
  passé à `stepFish` comme une nourriture, le point d'attache des poissons-clowns ne les
  ramenait pas : près d'une vitre, du sable ou d'une colonie de corail, l'évitement
  (prioritaire, avec sa mémoire de virage) les faisait longer l'obstacle sur 50 cm au lieu
  de faire demi-tour (trace : cap presque constant, point visé toujours donné). Remèdes
  cumulés : préférence de profondeur basse (évitement du fond réduit), clairière sans corail
  autour de l'anémone, et, pour les seules espèces `anemone`, évitement réduit à sa part
  horizontale et annulé quand le point visé est du côté où il pousse. Mesurer la part du
  temps près de l'ancre sur plusieurs graines (script esbuild hors du dépôt) avant d'écrire
  le test. (2026-10-23)
- **Placer un élément sur un fond déjà plein** (cycle 52, #150) : tirées après les coraux, les
  anémones manquaient sur 40 % des graines. Poser d'abord l'élément indispensable, et faire
  éviter son emprise par les suivants (`coralLayout`, `keepOut`). (2026-10-23)

- **Teinte « parcourue en boucle » sautée par une colonie omise** (cycle 51, #149) : les
  teintes des coraux suivent une permutation tirée de la graine ; indexée par le rang de la
  colonie **visée**, une colonie qui ne trouve pas de place emporte sa teinte avec elle
  (graine 4294967295 : 5 colonies, 3 teintes). Indexer par le rang de la colonie **placée**.
  Le placement par rejet n'assure pas un nombre minimal : le mesurer sur beaucoup de graines
  (script esbuild hors du dépôt) et le figer par un test (300 graines, au moins 4).
  (2026-10-23)

- **Espèce « inconnue » des tests qui devient réelle** (cycle 44, #130) : plusieurs tests
  utilisaient `'axolotl'` comme exemple d'espèce inconnue (`population.spec.ts`,
  `aquarium-host.spec.ts`) ; l'ajouter à `SPECIES` les faisait échouer. Prendre un nom qui
  ne sera jamais une espèce du projet (`'requin'`). Ajouter une espèce change aussi tous les
  objets d'effectifs (`populationCounts`, `NO_FISH` : une clé de plus) et la liste des
  couches de `AquariumView`. (2026-10-22)
- **Nouvelle espèce dans un environnement déjà peuplé** (cycle 45, #131) : les tests de
  l'axolotl parcouraient `world.entities` d'un paludarium par défaut en supposant n'y voir
  que des axolotls, et comptaient sur leurs identifiants (0 à 3) : l'ajout des grenouilles
  (identifiants 2 à 4) les faisait échouer ou changeait les individus observés. Filtrer par
  espèce, et construire le monde observé avec `createWorld(seed, [{ species, count }], [], [],
environnement)` plutôt que `setPopulation(createDefaultWorld(…))`. (2026-10-22)
- **Nouvelle espèce : tests transverses qui cassent hors des tables** (cycle 121, #362) : en
  plus des listes d'espèces (`kuhli:0,gourami:0` à allonger d'un `sed`, comptes de lignes du
  panneau 7 → 11), trois tests imposent des contraintes globales : le nom scientifique doit être
  un binôme `Genre espèce` (`amphibiens-reels.spec.ts` : pas de « cf. » ni de « sp. ») ; le
  libellé pluriel doit différer du singulier (`species-catalog.spec.ts`, sauf nom invariable en
  -s, -x, -z depuis #362) ; le plus petit poisson (`bodyLength`) fixe la largeur du passage
  entre branches de bois testée (`wood.spec.ts`, 5 cm) : une espèce plus petite casse ce test,
  garder `bodyLength` ≥ 0,05 m. Une espèce de fond épaisse (ancistrus) a son centre vers 12 %
  de la colonne même avec `maxHeightRatio` 0,06. (2026-11-01)
- **Espèce ajoutable à un environnement : l'attribut de population s'allonge** (cycle 93,
  #238) : `data-aqfish-population` liste **toutes** les espèces de `Environment.species`,
  effectif nul compris. Ajouter quatre espèces au bac tropical sans les peupler change donc
  ~30 attentes e2e (`'neon:12,guppy:6,corydora:6'` devient `…,rasbora:0,tetra:0,kuhli:0,gourami:0`)
  et les comptes de lignes du panneau (3 → 7) ; chercher `corydora:` et `toHaveCount(3)` dans
  `e2e/`. Les captures du canevas restent identiques, celles du panneau changent. (2026-10-28)
- **Graine invalide masquée par un sel** (cycle 44) : `(seed ^ SEL) >>> 0` rend valide une
  graine négative ; valider la graine (`assertSeed`) **avant** de la mélanger. (2026-10-22)

- **Mesurer le coût d'un pas hors CI** (cycle 26, #85) : pas d'horloge murale dans les specs ;
  écrire un script hors du dépôt qui importe `sim/world.ts` (`createDefaultWorld`,
  `advanceInPlace`, `feedInPlace`), le regrouper avec l'esbuild déjà installé
  (`frontend/node_modules/.bin/esbuild bench.ts --bundle --platform=node --format=esm
--outfile=bench.mjs`) et le lancer avec `node`. Pour compter les appels d'une fonction
  interne (impossible à espionner en ESM), ajouter un compteur `globalThis` le temps du
  regroupement, puis restaurer le fichier **avant** tout test. Vérifier qu'une optimisation
  ne change rien en comparant l'empreinte (`sha256` du JSON) du monde après quelques
  milliers de pas, avant et après. (2026-10-20)
- **Attraction vers un point derrière un obstacle : minimum local** (cycle 25, #68) : un
  poisson attiré par un granulé caché derrière un rocher s'y bloque (attraction et évitement
  s'équilibrent) ou en est dévié jusqu'à perdre le granulé de vue. Ne viser que ce qui est en
  vue (`hasLineOfSight`, `sim/feeding.ts`) ; et arrêter la prospection de l'évitement au
  point visé, sinon un granulé posé au fond ou près d'une plante est repoussé par ce qui se
  trouve au-delà. Les plantes sont aussi des obstacles (`world.obstacles` : 10 dans le décor
  par défaut). (2026-10-19)
- **`SIM_DT` vaut 1/60 s**, pas 1/30 : un test qui compte des pas « à 30 par seconde » simule
  deux fois moins de temps que prévu. Écrire `Math.round(secondes / SIM_DT)`. (2026-10-19)
- **Phases tirées de la graine qui coïncident** (cycle 16, #49) : deux graines quelconques
  peuvent donner des phases presque égales (101 et 202 : 0,85 et 0,81 rad), et deux plantes
  voisines bougent alors à l'unisson. Tester l'écart des phases du décor par défaut et
  changer de graine si besoin (`plant.spec.ts`). (2026-10-19)
- **Rapprocher les poissons des vitres** (#43, cycle 13) : raccourcir l'anticipation de
  l'évitement (`LOOKAHEAD_SECONDS`) rapproche bien des vitres mais plaque des poissons dans
  les coins et contre les rochers (tests de coin et `world.spec.ts` rouges). Agir plutôt sur
  `wallMargin` (limite de nage) et `AVOID_ZONE` (portée), puis mesurer avec
  `sim/trajectory.ts` (`glassStats`) sur plusieurs graines, avec et sans rochers : le compte
  de contacts (centre sur la limite `hard`) doit rester nul. La zone de naissance est
  découplée (`SwimBounds.spawn`) : sans cela, les mondes à t = 0 changent et les témoins de
  `e2e/guppy.spec.ts` et `e2e/neon.spec.ts` (vue de dessous à t = 0) voient des poissons
  près de la vitre du fond, au-dessus du bord du sable : le substrat ne cache pas tout.
  (2026-10-18)

- **Cap qui oscille d'un pas à l'autre près d'une paroi** (cycle 9) : une déviation « tourner
  de côté » renormalisée devient discontinue quand le poisson est presque face à la force ;
  dans un coin, une petite force de la seconde paroi qui apparaît ou disparaît (point visé
  qui entre ou sort de sa portée) suffit à inverser le côté du virage, et le cap alterne
  entre deux valeurs à ± `avoidTurnRate · dt` jusqu'au contact. Symptôme : `yaw` identique
  un pas sur deux dans une trace. Solution : déviation continue en cap, calculée dans le
  plan horizontal, et côté départagé par la mémoire du virage (`sim/avoidance.ts`,
  `deflect`, ADR 0012). Explorer une trajectoire avec `npx -y tsx` sur un script hors du
  dépôt (le `console.log` des specs est invisible). (2026-10-18)
- **Tester une trajectoire malgré l'errance** : l'errance aléatoire peut faire demi-tour à un
  poisson sans aucun obstacle (sur 24 poissons lancés en ligne droite, 10 ne dépassent pas
  36 cm en 15 s). Pour tester un comportement géométrique (contourner un rocher), remettre
  `fish.turn = 0` avant chaque pas, et placer la scène dans un grand bac pour qu'aucune paroi
  n'interfère (`swimmer.spec.ts`). (2026-10-18)
- **Test « tout reste dans la boîte » sur des milliers de points : trop d'`expect`** : un
  `expect` par coordonnée (3 graines × 8 directions × 400 instants × ~40 bulles × 6 bornes)
  dépasse le délai de 5 s de Vitest. Accumuler les écarts dans un tableau de messages et finir
  par un seul `expect(ecarts).toEqual([])` : plus rapide, et l'échec liste les cas fautifs
  (`bubbles.spec.ts`, issue #473). (2026-11-06)
- **Découper une fonction de pas sans changer un bit** (lot 3 de #686, `stepFish`,
  `stepWalker`) : ESLint compte chaque paramètre par défaut dans la complexité (`stepFish`,
  8 paramètres par défaut, part de 9) ; les étapes extraites partagent un contexte de module
  (`SWIM`, `WALK`) plutôt que 10 paramètres. Pour rester identique au bit près : recopier
  les expressions telles quelles (même ordre des opérandes : `a * b * c` n'est pas
  `a * (b * c)`), garder chaque `random(fish)` dans la même étape et le même ordre, et
  négations exactes (`!(x > 0)` pour `x > 0` inversé). Relever les empreintes **avant**
  (`swim-caracterisation.spec.ts`, état complet à chaque pas) ; vérifier la couverture des
  branches de la fonction par la caractérisation seule (`npx vitest run --globals <spec>
--coverage.enabled --coverage.include=<fichier>`), et forcer par le test les branches
  rares (centre posé dans un rocher, longue remontée). Pour relever les empreintes, vider
  d'abord la table attendue : Vitest n'affiche pas toujours le `console.log` d'un test qui
  passe. (2026-11-18)
- **Découper une fonction dans un fichier au plafond de lignes** (lot 6 de #686,
  `tankPlacementRefusal`) : chaque fonction extraite ajoute signature, JSDoc et accolades ;
  `room-state.ts`, en exception `max-lines` à 623, est passé à 644 et le lint a refusé.
  Sortir un bloc cohérent dans un nouveau module (`room-cm-box.ts` : `CmBox`, `cm`,
  chevauchement, sol) et le réexporter si d'autres modules l'importaient. Une fonction à plus
  de 5 paramètres (`footprintBox`, `box` des détails de la pièce) ne peut pas partir dans un
  module neuf (aucune exception `max-params`) : la laisser où elle est, ou l'exporter d'un
  module déjà en exception et déjà importé (`voxelBox` de `room-window.ts`, importé sous son
  ancien nom par `room-details.ts`). Pour atteindre toutes les issues d'une garde, balayer
  une grille et vérifier l'ensemble des raisons obtenues dans le test
  (`gardes-caracterisation.spec.ts`), puis la couverture des branches. (2026-11-18)
- **`max-params` d'une fonction appelée à chaque image** (c454, `fillBubbles`,
  `fillFloatingLeaves`, `applyCurrentInPlace`) : un littéral `{ … }` passé à chaque appel
  alloue par image ou par poisson. Créer l'objet de contexte une fois (champ du calque de
  rendu muté par `setCurrent`, objet de travail du module rempli au début de l'appel), ou
  passer un objet que l'appelant tient déjà (`current.flow`). Un paramètre que l'appelant
  dérive toujours du même champ (`SPECIES[fish.species].wallMargin`) peut être lu dans la
  fonction. Dans un objet d'options déstructuré, `-0` reste `-0` : le garde `x !== 0` garde
  sa sortie octet pour octet (test « zéro signé » des bulles). (2026-12-14)
- **Règles de sauvegarde déclaratives : `firstProblemOf` quand une règle suppose les
  précédentes** (lot 5 de #686, `sim/save-schema.ts`) : `problemsOf` évalue **toutes** les
  règles ; une règle écrite pour un champ déjà vérifié (`(v as string).length` après « texte
  non vide », espèce admise après « espèce connue ») lève sur une valeur invalide. Les mettre
  dans une liste lue par `firstProblemOf`, qui s'arrête au premier échec (comme les
  `else if` d'origine). Les règles de l'horloge lisent `clock[clé]` et non `own` :
  `settingsData` les applique aussi à l'objet typé écrit par l'application. (2026-11-18)
- **Découper un lecteur de sauvegarde : deux ordres à garder** (lot 4 de #686, `readWater`) :
  l'ordre des contrôles fixe le message d'erreur (la première erreur l'emporte) et l'ordre des
  clés de l'objet relu fixe le texte JSON des sauvegardes ; les deux diffèrent (`untreatedTap`,
  `cycling`, `carbon` contrôlés dans cet ordre, écrits `untreatedTap`, `carbon`, `cycling`).
  Lire par groupes dans un objet d'appoint, puis assembler selon une liste d'ordre explicite
  (`OPTIONAL_ORDER`) ; la caractérisation compare le `JSON.stringify` exact de chaque sortie
  (`water-lecture-caracterisation.spec.ts`), un `toEqual` ne voit pas l'ordre des clés.
  Nommer les cas avec des guillemets pour les textes : `String('1')` et `String(1)` donnent
  le même nom et un cas en écrase un autre. (2026-11-18)
- **Scénario de maladie : la cause doit durer, et le malade doit exister au départ** (cycle 469,
  #1225) : un bac au filtre mûr ramène des nitrites de 1 mg/L sous le seuil « mauvaise » en une
  heure de jeu, même éponge encrassée à 90 % : la pourriture des nageoires guérit alors sans
  aucun geste, et le « mauvais geste » termine quand même le scénario. Tester à gros pas la
  trajectoire **sans geste** sur toute la durée de la séance (×4) avant de fixer les valeurs ; un
  filtre neuf garde la cause. Une maladie tirée au hasard (`stepFinRotInPlace`) rend aussi une
  condition « au plus 0 » vraie avant le premier malade : poser les malades au départ
  (`finRotVisible`). Le « Médicament » est refusé (`aucun-malade`) quand seuls des animaux à la
  pourriture des nageoires ou à l'hydropisie sont malades : `treatWorldInPlace` ne les compte pas.
  (2026-12-16)
- **Scénario guidé : aucun fait pour « médicament dans l'eau »** (cycle 470, #1226) : la
  condition `ich-treatment-active` (`WaterState.ichCure`) se coche aussi avec le sel à 5 g/L,
  elle ne prouve donc pas le médicament. Cocher le geste sur son effet
  (`velvet-visible-at-most`) ; pour vérifier après une attente (`days-elapsed-at-least`), répéter
  la même condition : les consignes sont relues dans l'ordre, la répétition n'est évaluée
  qu'après l'attente. Voir aussi la règle des 4 à 6 consignes (cycle 448). (2026-12-16)
- **Nouveau fichier de catalogue : le déclarer au lint des textes en dur** (cycle 476, #1242) :
  `scripts/textes-en-dur.mjs` ne lit que les catalogues de sa liste `CATALOGUES` ; un nouveau
  `catalog-<partie>-fr.ts`, même repris par `catalog-fr.ts`, fait signaler chacune de ses clés
  « absente du catalogue ». Ajouter le fichier à la liste. Côté import JSON, un seuil « au plus »
  au-dessus de la valeur de départ est refusé (consigne déjà vraie), pas seulement le maximum :
  les tests d'acceptation prennent des seuils sous la valeur du bac de départ. (2026-12-17)
- **Compter des alevins dans un scénario : chaque mise bas fait un pic** (cycle 478, #1244) : un
  nouveau-né n'est pas mangé pendant `FRY_SAFE_AGE` (30 s) ; dans un bac nu de six guppys
  nourris, le compte des alevins monte à 8 à 14 à chaque portée (toutes les 300 s) puis retombe à
  0 en une à deux minutes. Une condition « au moins N alevins » sur tous les alevins serait donc
  vraie sans geste. `fry-alive-at-least` ne compte que les juvéniles (`FRY_SAVED_AGE`, 400 s).
  La prédation n'a lieu qu'au pas de nage complet (`advanceInPlace`), pas à gros pas
  (`advanceEcosystemInPlace`) : tester la survie à pas fins (1 500 s de jeu tiennent en quelques
  secondes). Les touffes protègent bien moins que les salvinias flottantes (voir aussi « Plantes à
  tige : les alevins s'écartent de leur refuge »). (2026-12-17)
- **Consigne « l'animal est revenu » : impossible tant que le bac de départ le contient** (cycle
  479, #1245) : `validateScenario` refuse une consigne déjà vraie sur le bac de départ, même
  placée après l'isolement ; « au moins N animaux » (effectif de départ) ne peut donc pas vérifier
  un retour de quarantaine. Faire porter la dernière consigne sur un autre geste et demander le
  retour dans la conclusion. Une condition qui dépend de l'historique (durée d'une quarantaine)
  se mémorise dans `ScenarioProgress` (`advanceScenario`), jamais dans `World`. Ajouter un genre
  de condition de soin : depuis le cycle 488 (#1271), `careConditionMet` lit une table
  (`CARE_PREDICATES`, type mappé exhaustif) ; un genre sans prédicat ne compile pas, et la
  complexité ne bouge plus. Ajouter aussi son cas dans `scenario-care-conditions.spec.ts`
  (`CASES`, même exhaustivité). (2026-12-17, mis à jour le 2026-12-18)
- **`catappaStrength` n'est pas dans [0, 1]** (cycle 480, #1246) : c'est la **somme** des
  réserves des feuilles, jusqu'à `MAX_CATAPPA_LEAVES` (5) ; une feuille neuve vaut 1 et perd
  1/7 200 par seconde. Un seuil « au moins N feuilles » doit donc rester sous N (1,5 pour deux
  feuilles), sinon la consigne ne se coche plus dès le premier pas après la pose. La liste des
  scénarios exige de 4 à 6 consignes (`classroom-scenarios.spec.ts`), et `seriesOfCondition`
  (`sim/scenario-curve.ts`) est à 15 de complexité : un nouveau `case` la fait échouer au lint ;
  vérifier d'abord si une consigne existante (`ph-at-most`…) donne déjà la bonne courbe.
  (2026-12-17)
- **Cure des points blancs : un pas de retard sur le médicament** (cycle 483, #1259) :
  `stepTreatmentInPlace` lit la protection sur l'eau du **début** du pas ; le pas où le médicament
  passe sous `MEDICATION_EFFECTIVE` garde donc `ichCure`, effacée au pas suivant. Un test qui
  attend la fin de la cure doit avancer d'un gros pas de plus que le calcul de demi-vie. Et une
  condition sans paramètre (`carbon-absent`) vraie sur le bac par défaut exige un champ de départ
  qui la rende fausse (`carbon`), sinon `validateScenario` refuse le scénario (« déjà vraie sur
  le bac de départ ») : un import sans ce champ est refusé, c'est voulu. (2026-12-18)
- **Condition « au plus N » sur un compte parti de zéro** (cycle 484, #1260) : elle est vraie sur
  le bac de départ, et `validateScenario` refuse alors le scénario (« déjà vraie sur le bac de
  départ »), même si la consigne vient après d'autres. `ph-regulator-doses-at-most` exige donc au
  moins une dose. `productConditionMet` est déjà à son nombre de cas : un genre qui lit
  l'historique y reçoit l'avancement en paramètre facultatif plutôt qu'un nouveau garde dans
  `careConditionMet` (complexité 15). Et 7,4 − 0,1 − 0,1 vaut 7,200000000000001 en virgule
  flottante : une consigne `ph-at-most` 7,2 après deux doses ne tient que grâce à la dérive du bac ;
  `frenchNumber(3 * 0.1)` affiche « 0,30000000000000004 » (arrondir au dixième). (2026-12-18)
- **Texte anglais d'un catalogue : aucune apostrophe typographique** (cycle 485, #1261) :
  `i18n.spec.ts` refuse dans les textes anglais les lettres accentuées, les guillemets « » et
  l'apostrophe ’ : « Don’t » échoue, écrire « Do not ». Les indices (`hint`) ne contiennent aucun
  chiffre, ni en français ni en anglais : pas de constante interpolée. Et un tapotement fait au
  même temps simulé que le début du scénario compte (`at >= startedAt`) : pour tester une
  relance qui oublie les tapotements d'avant, avancer le monde avant de relancer. (2026-12-18)
- **Une nourriture au pied d'un obstacle peut être invisible de partout** (cycle 525, #1343) :
  `hasLineOfSight` échantillonne aussi l'extrémité du segment, ramenée dans `hard`. Un granulé
  posé à moins de `SIGHT_CLEARANCE_RATIO` × `wallMargin` d'un obstacle (2,25 cm pour le clown, au
  pied d'une anémone) est donc caché quel que soit le point de vue. Les poissons attachés à une
  anémone l'ignorent pour la vue (`bondedSightObstacles`) ; pour une autre espèce, le piège reste.
  Pour sonder la faim d'un bac au pas fin, `feederTankRun` (`sim/testing/feeder-run.ts`) dans une
  spec jetable lancée par `npx vitest run --globals <spec>` : `console.log` y est muet, écrire
  dans un fichier (`appendFileSync`). Une sonde laissée dans `src/` fait échouer
  `npm run verify` (format, lint) : la supprimer avant. (2026-12-23)

## Rendu

- **Bord droit avec une marche de 3 px, vu de dessus** (cycles 589 et 593, #1465, #1470) : une vue
  de dessus inclinée projette tout bord parallèle à Z en trapèze ; s'il croise un centre de pixel, il
  fait une marche d'un pixel de scène (vitres du bac d'eau froide, herbe du bassin). Le préréglage
  `top` garde une inclinaison, pour que `lookAt` reste défini, mais de 1e-5 (`VERTICAL_VIEW_OFFSET`) :
  moins de 0,01 pixel de scène, prouvé jusqu'à la 4K par `camera-top-straight.spec.ts`. À 1e-3,
  l'écart allait jusqu'à plusieurs dixièmes de pixel. Ne pas descendre sous 1e-6 rad :
  `OrbitControls` y ramène l'angle (`Spherical.makeSafe`). `data-aqfish-camera`, au millimètre,
  donne alors une caméra exactement à la verticale : un test qui projette des points doit prendre +X
  pour la droite de l'écran (`screenProjector`, `e2e/outils-decor.ts`), sinon il calcule `NaN`.
  (2027-01-01)
- **Découper une dalle en deux dalles coplanaires bouge un ou deux pixels** (cycle 595, #1476) :
  même silhouette, même matériau, mais une arête en deux segments se trame autrement dans une vue
  en perspective (2 ou 3 pixels de scène sur `bassin-three-quarter*`, vues de dessus identiques à
  l'octet). Pour une identité stricte, garder la dalle entière et n'ajouter que des objets masqués.
  (2027-01-01)
- **Objet qui semble flotter : chercher ce qui a disparu dessous** (cycle 588, #1464) : au bassin vu
  de côté, une touffe bien posée paraissait en l'air, car la tranche d'herbe sous elle
  (`vegetationOmbre`, face +X à l'ombre) était ramenée par la passe palette à `fondScene`. Le
  relevé des couleurs d'une colonne de pixels ne montre rien : l'objet est dessiné, de la couleur
  du fond. Une face sombre à l'ombre se vérifie par le calcul (Lambert puis
  `nearestPaletteColor`, `pond-ground.spec.ts`). Remède : lui donner la normale d'une face mieux
  éclairée. (2026-12-31)
- **Flanc un peu trop sombre ou taches vertes : régler la normale, pas la couleur** (cycle 585,
  #1460) : les flancs des marches immergées du paludarium sortaient en `roche` avec `sableSombre`,
  en `sableOmbre` avec `sable`, et en taches `vegetationLumineuse` sous la surface avec
  `sableClair`. Entre deux couleurs de la palette, incliner la normale du flanc vers le haut donne
  les éclairages intermédiaires sans nouvelle couleur. Pour choisir l'angle, le lire dans l'adresse
  le temps d'un build d'essai et balayer angles, heures et vues, en comptant les verts. Pour savoir
  quel matériau fait un motif : le peindre en `neonRouge` et relever, dans la capture d'avant, les
  couleurs des pixels qui changent. (2026-12-31)
- **Contour par coque inversée sur un animal concave : traits noirs en plein corps** (cycle 581,
  #144) : dessinée au rang de l'animal avec test de profondeur, la coque des cuisses et de la tête
  du sonneur dépassait devant le dos et cachait les taches et le ventre rouge. Remède : la dessiner
  juste **avant** l'animal (`renderOrder` entre le décor et les poissons) avec
  `depthWrite = false` : l'animal la recouvre partout, seul le liseré extérieur reste. Le contour
  du décor accepte aussi un `InstancedMesh` (`USE_INSTANCING` dans son shader). (2026-12-30)
- **Fond CSS posé sur un curseur natif (`input type="range"`) : jamais peint par Chromium**
  (cycle 570, #204) : `getComputedStyle` rend bien le `background`, mais rien ne s'affiche tant
  que l'apparence native est gardée (`accent-color`) ; seul un test sur l'image le montre. Poser
  la marque sur une enveloppe (`.population__slider`, `population-section.scss`), derrière la
  piste. Le centre du pouce (16 px) va de 8 px à la largeur moins 8 px, pas de 0 à 100 %.
  En couleurs forcées (`forced-colors: active`), les dégradés ne sont pas peints : doubler la
  marque par des bords en couleurs système, sur un pseudo-élément (#1438). (2026-12-29)
- **Plantes noires dans un grand bac : le contour, pas la lumière** (cycle 554, #185) : la
  caméra recule pour cadrer un bac de 200 × 90 × 90, un voxel de plante (8 mm) passe sous le
  pixel de scène, et la coque de contour, toujours d'un pixel, recouvre presque toutes les
  feuilles en `koiNoir`. Preuve : même capture avec un contour d'épaisseur 0, plantes vert vif.
  Le retirer amaigrit les tiges ; d'un demi-pixel, elles restent noires. Retenu : contour
  `vegetationSombre` au-delà d'une diagonale de 1,25 fois celle de départ
  (`render/plant-outline.ts`), selon les dimensions et non le zoom, pour ne pas changer de
  couleur en tournant. Un contour coloré doit suivre la teinte de nuit (`setTint`), sinon il luit
  dans le noir. Créer sa matière seulement si elle sert : une matière de plus décale les
  identifiants de Three.js, qui départagent le tri. (2026-12-27)

- **Motif d'un voxel sur un petit animal : perdu une colonne sur deux** (cycle 569, #424) : en vue
  `front`, un voxel des petits animaux du récif vaut environ un pixel de scène ; trois bandes
  séparées d'une seule colonne claire se réduisaient à des points. Deux bandes de deux voxels,
  séparées de trois, restent lisibles. Autre leurre : dans `recif-front-lot3`, les deux gobies se
  recouvrent et se lisent comme un seul animal ; compter les yeux avant de juger un motif.
  (2026-12-29)

- **Marcheur dressé contre une vitre : sa queue borne son inclinaison** (cycle 539, #1374) :
  `walkerPitchInPlace` garde museau et queue hors du sol (queue à une longueur du centre) ; à
  `h` au-dessus du sol, l'inclinaison ne dépasse pas `asin(h / bodyLength)`. Pour dresser la
  crevette cerise (modèle de 10 cm), il a fallu la faire grimper de 8 cm (`GLASS_CLIMB`) et
  relever son `maxPitch` (validé aussi par la sauvegarde, `save-animals.ts`). La pause de
  broutage ne dure que 3,6 s : approche et montée doivent y tenir (vitesses dédiées). Un monde
  sondé avec `npx -y tsx` par `createWorld(42, …, env.decor)` ne donne **pas** les mêmes
  positions que la capture au même `time=` : choisir l'instant d'une capture en la regardant.
  (2026-12-25)

- **Détail d'un voxel sous la tête d'un animal : caché par le corps, invisible en vue de face**
  (cycle 535, #1365) : les pattes avant de la crevette cerise qui broute, d'un voxel sous l'œil,
  ne donnaient qu'un pixel dans la capture `front` (bac entier : la crevette fait une vingtaine
  de pixels de long). Les placer **devant** la tête (colonne des antennes) et sur trois voxels
  de haut ; les regarder dans une capture en caméra libre au ras du fond. Pour localiser un
  effet que la passe palette déteint (un blanc pur n'y reste pas blanc), faire deux builds où
  sa couleur diffère et comparer les deux captures pixel à pixel (`ImageChops.difference`) ;
  pour savoir quels individus sont dans un état à un instant, une fonction pure de `sim/` se
  sonde hors navigateur avec `npx -y tsx script.ts`. (2026-12-24)

- **Petits grains couleur de sable invisibles sur le sable en vue trois-quarts** (cycle 534,
  #1364) : les grains du nuage de la fouille, en `sable` puis en `sableSombre`, tombaient
  exactement sur les mouchetures du dessus du sol (même ton après la passe palette) et ne se
  voyaient pas. `sableOmbre`, plus sombre, se détache. Pour un effet au ras du sol, choisir un
  ton absent du dessus du sol, et localiser l'effet en le peignant en rouge le temps d'une
  capture (entrée du cycle 521 ci-dessous). (2026-12-24)

- **Couche masquée au départ : ses tampons WebGL naissent à sa première apparition** (cycle 521,
  PR #1348) : l'endurance du fond d'écran (`e2e/fond-ecran.spec.ts`) compte les `WebGLBuffer`
  après 5 s puis après 60 s et exige qu'ils ne croissent pas ; le premier rond à la surface,
  apparu entre les deux, a ajouté les 4 tampons de sa `RingGeometry` (positions, normales, uv,
  index) : 694 → 698. Three.js n'envoie une géométrie qu'à la projection d'un maillage visible,
  et l'index seulement au premier tracé. Remède : une amorce (même géométrie, matériau
  `visible: false`, `frustumCulled = false`, toujours visible) et une géométrie sans index ni
  attributs inutiles (`toNonIndexed()`, `deleteAttribute`). Valable pour toute couche qui
  n'apparaît qu'à un évènement. (2026-12-23)

- **Anneau à demi transparent fondu dans la surface en vue trois-quarts** (cycle 521, #1326) :
  le rond `eauTresClaire` à 65 % d'opacité, posé à plat sur la surface, était net vu de dessus
  mais invisible en `three-quarter` : vu en biais, l'anneau n'a que 2 à 3 px de haut et la
  passe palette ramène son mélange avec l'eau aux tons des reflets de surface. Garder l'anneau
  opaque la plus grande part de sa vie (`SURFACE_RIPPLE_HOLD`) et l'épaissir. Pour trouver où un
  petit objet tombe sur une capture : le peindre en rouge le temps d'une capture et comparer
  les deux images (`ImageChops.difference(a, b).getbbox()`). (2026-12-23)

- **Déplacer la création d'objets Three.js : l'ordre de création peut changer l'image**
  (cycle 260, #698) : Three.js numérote objets et matériaux à leur création, et le tri des
  opaques départage par `material.id` puis `id` à égalité d'ordre de rendu. En sortant des
  couches ou des matériaux d'une classe (champs initialisés avant le corps du constructeur,
  donc avant la scène), garder leur ordre de création relatif aux objets de la même scène
  (`ViewLayers`, ADR 0163) ; les passes rendues dans une autre scène peuvent bouger. Comparer
  ensuite les captures à l'octet. (2026-11-20)
- **Extraire de `AquariumView` : ordre des écouteurs et champs privés lus par les tests**
  (cycle 259, #698) : glisser, raclette et caméra libre se lisent l'un l'autre et doivent
  garder l'ordre d'enregistrement sur le canvas (contrôles, puis `DragController`, puis
  `CameraController`, ADR 0162) : construire dans cet ordre. Plusieurs tests de
  `aquarium-view.spec.ts` lisent ou espionnent des champs privés (`as unknown as { … }` :
  `presetPose`, `setPose`, `immersive`, `raycaster`, `planeAt`, `controls`) : un champ
  déplacé fait échouer le test, à repointer vers le nouvel objet dans un commit `test` à
  part, assertions inchangées. (2026-11-20)
- **Faisceaux translucides : la perspective et la superposition font un bloc** (cycle 223,
  #590) : les cases des rayons ont un côté fixe en mètres (`RAY_CELL`) ; près de la caméra,
  chaque case couvre plusieurs pixels et les colonnes voisines allumées se lisent comme un
  bloc plein, et deux faisceaux qui se recouvrent à l'écran empilent leur opacité (plus
  clair). Pour un faisceau proche d'une vue préréglée : le rétrécir, le placer entre ses
  voisins dans cette vue et choisir sa phase pour alterner colonnes à trait et colonnes vides
  (`columnSeed`) ; `light-rays-layer.spec.ts` le vérifie pour la vue `side`. (2026-11-15)
- **Cases vertes éparses sous l'eau : `vegetation` ressort bleu-vert** (cycle 220, #607) : des
  cases isolées de 2 cm en `vegetation` posées contre les vitres sortaient de la passe palette
  dans les tons de l'eau (trous apparents dans le voile) ; `vegetationClaire` reste verte. Avec
  `sableOmbre` en fond, le voile se lit brun-vert de jour et bleuté de nuit. (2026-11-15)
- **Effet translucide d'une couleur « locale » : la passe palette la renvoie ailleurs**
  (cycle 203, #567) : au récif, des rayons en `eauRecifClaire` à 30 % sur l'eau bleue
  retombaient exactement sur l'eau (invisibles), et en `koiBlanc` sur le violet des coraux
  (`corailVioletClair`). Le mélange est classé par la passe, pas la couleur d'entrée : essayer
  la couleur sur chaque environnement concerné et regarder les captures ; une couleur déjà
  employée au même endroit (le reflet `eauTresClaire`) est la valeur sûre. Autre leçon : un
  tramage ordonné épars sur toute une surface se lit comme du bruit à basse résolution ; des
  traits continus au bout tramé se lisent comme des rayons. (2026-11-12)
- **Trop d'attributs de sommet pour les poissons : une maladie = un attribut ne passe plus
  l'échelle** (cycle 200, #578) : hydropisie (#565) et pâleur des alevins (#566), fusionnées
  l'une après l'autre, portaient le matériau à 15 emplacements comptés (position, couleur,
  `instanceMatrix` ×4, rangs de taché et d'effilochage, 7 attributs d'instance) : sous
  Chromium (`MAX_VERTEX_ATTRIBS` = 16 pourtant), `Too many attributes (aqfishSpot)`, programme
  invalide, erreur de page dans tous les e2e qui dessinent un poisson. Chaque PR seule passait.
  Les intensités d'instance sont désormais groupées en deux `vec4` (`SIGNS_A_ATTRIBUTE`,
  `SIGNS_B_ATTRIBUTE`, `render/fish-layer.ts`) : 10 emplacements. Un nouveau signe prend une
  composante libre (il n'y en a plus : ouvrir un troisième `vec4`), jamais un `float` à part ;
  `fish-layer.spec.ts` compte les emplacements du shader complet (≤ 12). Un signe propre au
  corps (comme l'hydropisie) passe à zéro dans le tampon de la queue. (2026-11-11)
- **Shader des poissons : un attribut de plus et plus aucun poisson** (cycle 198, #565) : le
  matériau des poissons lit déjà position, couleur, `instanceMatrix` (4 emplacements), rangs de
  taché et d'effilochage et un attribut d'instance par maladie. Un attribut de sommet `vec2` et un
  attribut d'instance de plus : `Too many attributes (aqfishSpot)` dans la console, programme
  invalide, **aucun poisson** sur les captures (sans échec de test). Regrouper les valeurs dans un
  `vec2`/`vec4`, ou calculer dans le shader à partir de `position` et d'un uniforme par matériau
  (`shader.uniforms` dans `onBeforeCompile`) ; regarder les captures après tout ajout
  d'attribut. (2026-11-11)
- **Teinter un poisson par mélange de couleur : la passe palette change l'espèce** (cycle 189,
  #532) : un voile doré mêlé à 45 % (puis 20 %) à toutes les couleurs du néon faisait retomber
  son rouge et son bleu sur l'orange et le menthe de la palette ; tous les poissons malades
  devenaient jaunes et indiscernables. Pour un signe de maladie, préférer des voxels pleins
  (poussière, points) sur une part des voxels et un mélange global très faible (≤ 10 %), puis
  comparer sur capture zoomée (`front-velours`). (2026-11-10)
  Cycle 195 (#556) : la poussière (voxels pleins) suffisait encore à cacher le néon, ses voxels
  tachables étant justement le rouge et le bleu (ventre et nageoires, trop pâles, ne le sont
  jamais). Épargner les voxels saturés dans le shader (écart max − min des composantes linéaires
  ≥ `VELVET_SPARED_SATURATION`) : rouge et bleu restent, la poussière tombe sur le reste.
- **Objet coloré opaque sous l'eau du récif : l'orange vire au rose pâle** (cycle 231, #653) :
  un œuf `clownOrange` dans la file opaque passe sous le volume d'eau bleue (dessiné après) et
  sort de la passe palette en `poissonRose` / `sable` (sans filtre : `#d88e95`). Les poissons
  y échappent parce qu'ils sont dans la file des transparents à opacité pleine
  (`fish-layer.ts`). Pour une couleur vive sous l'eau, faire de même (`transparent: true`,
  `opacity: 1`, `renderOrder` entre le verre, 2, et les poissons, 2,5), puis vérifier avec
  `filtre=aucun` (couleur d'entrée attendue à l'octet). Autre piège de la même capture : avec la
  graine 42 la ponte était sur la face cachée d'un rocher ; `CAPTURE_SEED=<n>` permet d'essayer
  d'autres graines sans toucher au harnais. (2026-11-16)
- **Petit objet crème dans l'eau : un pixel et l'ombrage par face le font disparaître**
  (cycle 168, #478) : un œuf de 7 mm (un pixel de scène) ombré par face comme les granulés
  (`shadedVoxelGeometry`) tombait, vu de face, sur le ton du sable (flanc à 0,72) et ne se
  distinguait plus du rocher voisin. Couleur plate sur toutes les faces, 13 mm de côté et un
  liseré `koiNoir` (maillage plus grand dessiné avant, sans écrire la profondeur, puis le
  cœur) : la grappe se lit en trois-quarts ; derrière plus d'eau (œufs des plantes), la passe
  palette la tire vers `eauTresClaire`. Vérifier sur une capture recadrée et agrandie (PIL,
  `Image.NEAREST`) : la différence avec la capture sans œuf tient en quelques pixels.
  (2026-11-07)

- **Vert sombre sous l'eau : ramené au bleu-vert de l'eau** (cycle 162, #476) : une tache
  plate opaque dans l'eau (plaque d'algues) en `vegetationSombre` ou `vegetationOmbre` sort
  de la passe palette en `eauSombre`/`eauMoyenne`, couleurs de l'eau voisine : le contour se
  confond avec le fond. `vegetation` (contour) donne un liseré `eauMoyenne` visible autour du
  cœur `vegetationClaire`. Regarder un recadrage agrandi (`PIL`, `Image.NEAREST`) avant de
  conclure. (2026-11-06)

- **Indicateur à montrer sur capture : l'interface Angular est masquée en mode capture**
  (cycle 158, #460) : `app.html` ne dessine ni panneau, ni badge, ni tableau de bord avec
  `capture=1` ; un repère en HTML n'apparaîtrait sur aucune capture. Le repère du courant est
  donc une couche de la scène (`render/current-indicator-layer.ts`), posée au temps simulé,
  et tourne avec la caméra. (2026-11-06)
- **Éclaircir un décor posé sous l'eau peu profonde : la passe palette peut le virer au vert**
  (cycle 154, #155) : les flancs des racines du paludarium passés de `rocheSombre` à un brun
  (`sableOmbre`, dessus `sableSombre`) donnaient, sous la lame d'eau claire de la berge, des
  tirets `vegetationLumineuse` (brun clair mélangé à l'eau claire, plus proche du vert que de
  `eauClaire`) : on aurait dit des algues. Regarder la zone d'eau peu profonde de
  `paludarium-three-quarter` après tout changement de teinte d'un décor de berge ; compter les
  couples de couleurs avant / après (Pillow) plutôt que de se fier à la vignette. (2026-11-05)
- **Captures après une modification du code : `ng serve` resté ouvert sert l'ancien paquet**
  (cycle 154) : une capture relancée sur le port d'une campagne encore en cours
  (`reuseExistingServer`) est sortie identique à l'octet à la précédente malgré la
  modification. Arrêter les serveurs (`ps aux | grep "[n]g serve"`, PID) avant de relancer
  une capture d'essai. (2026-11-05)
- **`filtre=aucun` donne désormais l'entrée de la passe palette, en pleine résolution**
  (cycle 139, #40, ADR 0101) : la scène passe par une cible sRGB 8 bits comme en pixel art,
  donc les translucides s'y mélangent en linéaire. Une couleur lue sans filtre est celle que
  la passe reçoit avant la réduction à la palette, aux pixels près (pleine résolution : bords,
  points et couches dont la taille suit la résolution diffèrent). Les entrées plus anciennes
  ont été corrigées en ce sens (cycle 147, #418) ; pour un pixel précis, le court-circuit de
  la passe reste la mesure exacte. (2026-11-03)
- **Les verts d'eau se confondent avec les reflets de la surface du récif** (cycle 134, #403) :
  un poisson `eauClaire` / `eauTresClaire` (#5fbfa3, #a8e6cf) nageant haut se lit en capture
  comme les taches vertes des reflets. Pour un poisson vert au récif, prendre
  `vegetationLumineuse` / `grenouilleVert` et le garder sous 75 % de la hauteur d'eau
  (chromis). Recadrer et agrandir la capture (`PIL`, `Image.NEAREST`) pour en juger. (2026-11-03)

- **Points blancs invisibles sur un voxel déjà pâle** (cycle 126, #370) : le blanc cassé des
  points (`koiBlanc`) est la couleur exacte du ventre du néon ; tirés au hasard sur tous les
  voxels, la moitié des points du néon ne se voyaient pas et ceux du guppy mâle se perdaient
  entre ses taches roses. Seuls les rôles de couleur à au moins `SPOT_MIN_CONTRAST` du blanc
  cassé portent des points (`spotContrasts`, `render/fish-model.ts`). Une espèce toute pâle
  (koï blanche, axolotl leucique) n'en montre donc aucun : normal. (2026-11-01)
- **Couleur d'un poisson de fond égale à celle de la roche** (cycle 126, #370) : l'ancistrus
  en `roche` / `rocheSombre` se fondait dans les rochers, ses taches crème se lisaient comme
  du sable. Pour un animal posé sur le décor, éviter les tons exacts du décor voisin ; le
  regarder de près en caméra libre (`libre-eau-douce-lot2-fond`). (2026-11-01)

- **Objet posé contre un mur de la pièce : reculer l'aire de pose** (cycle 127, #363) : les
  plinthes des murs latéraux et d'en face entraient d'un voxel dans l'aire du parquet
  (`roomArea`) : un meuble plaqué au mur les aurait traversées. Toute saillie d'un mur se
  retire de `roomArea` (pose des meubles, choix d'un point du parquet, pose automatique du
  catalogue) ; un objet qui interdit une zone (passage devant la porte) y figure aussi
  (`area.door`). Les meubles relus d'une sauvegarde ne sont pas reposés : un meuble ancien
  plaqué au mur garde sa place jusqu'au prochain changement de dimensions du bac (`refitRoom`,
  ADR 0234). Et la plinthe du mur de gauche, en vue de côté, passe derrière
  le bas de l'eau : en `rocheSombre`, elle virait au gris quelques pixels d'eau du coin du
  grand bac ; en `koiNoir`, l'eau ne change pas (vérifier au pixel la zone du bac, pas
  seulement à l'œil). (2026-11-02)
- **Halo d'une lampe en un seul carré : il se lit comme un panneau** (cycle 127, #363) : un
  bloc plat clair derrière l'applique faisait un tableau accroché au mur. Deux croix emboîtées
  en deux tons (la plus claire devant, d'un voxel) donnent une lueur en marches de pixel art.
  (2026-11-02)
- **Objet clair sur le mur du fond : traverse l'eau en vue de côté et de trois-quarts** (cycle
  112, #342) : en vue `side`, le mur du fond se voit en enfilade derrière le bac ; une fenêtre
  posée dessus, même à 1,5 m à gauche du bac, y traçait des traits clairs verticaux à travers
  l'eau ; en trois-quarts, sa vitre vue à travers le haut du bac virait l'eau à la menthe.
  S'éloigner du bac ne suffit pas (la perspective ramène le mur vers le centre) : masquer
  l'objet dès que le bac s'interpose (`isWindowClear`, `sim/room-window.ts`). Et une saillie
  égale à celle de la cimaise (1,5 cm, soit 2 cm au voxel) se confond avec elle : la cimaise
  traversait la vitre ; dépasser d'un voxel. (2026-10-31)
- **Objet plat posé sur le sable : masqué en dessous de 6 mm** (cycle 94, #239) : une feuille
  posée 2 mm au-dessus du sable ne s'affichait pas du tout, même sans filtre ; visible à
  8 mm. Les ombres plates du décor posées sur le sable l'emportent dans le tampon de
  profondeur. Pour un objet au sol, partir de 8 mm et vérifier sur capture. (2026-10-28)
- **Marqueur d'opacité des granulés : dessiner après l'eau et les vitres** (cycle 94, #239) :
  une feuille marquée comme un granulé (`withFoodMarker`) mais dessinée avant l'eau (ordre
  0,5) voyait son opacité remontée par l'eau puis les vitres au-dessus du seuil de la passe :
  gris de la palette au lieu des bruns de la nourriture. Ordre de rendu juste avant
  `FOOD_CORE_RENDER_ORDER`. (2026-10-28)
- **Teinter l'eau d'une couleur absente de la palette** (cycle 94, #239) : un brun d'entrée
  mêlé à 60 % à l'eau de jour tombait sur `rocheSombre` et `roche` (eau grise). Il faut à la
  fois une entrée saturée remplaçant toute la teinte (mélange 1) et des tons d'environnement
  dédiés (ADR 0039) proposés seulement quand la teinte est active ; mesurer quelques pixels
  avec et sans filtre (Pillow) pour régler les tons sur l'entrée réelle de la passe.
  (2026-10-28)

- **Ajouter une couleur à la palette commune change les images d'ailleurs** (cycle 77, #226) :
  trois bruns de granulé ajoutés à `PALETTE` ont pris 19 captures sans nourriture (pièce,
  meubles, bassin, pixels de nuit du paludarium et du récif). Avant d'ajouter une couleur,
  lancer `npm run captures` avant / après et comparer à l'octet (`cmp`). Pour une couleur
  propre à un objet présent partout, la réserver à ses pixels : les granulés écrivent une
  opacité de 0,5 (`FOOD_ALPHA_MARKER`, mélange `One` / `Zero`) et la passe ne leur propose
  les tons de la nourriture que sous l'opacité 1 (ADR 0056). Un nouvel objet à mélange
  personnalisé qui écrirait une opacité inférieure à 1 hériterait de ces tons. (2026-10-26)

- **Ternir un petit poisson : la passe palette le ramène au sable** (cycle 72, #208) : avec
  45 % de désaturation et 25 % d'assombrissement (et même 75 % / 30 %), néons et guppys
  affamés sortaient **à l'identique** en tons de sable et de gris : la passe palette ramène
  toutes ces couleurs ternes aux mêmes voisines, et la nuance réglée ne se voit plus du tout
  (deux captures égales à l'octet pour deux réglages différents). Balayer plusieurs valeurs
  en petit pas (capture `side-affames`, zoom Pillow `NEAREST`) et garder la plus forte qui
  laisse chaque espèce reconnaissable : 30 % / 15 % (`DULL_DESATURATION`,
  `DULL_DARKENING`). (2026-10-25)
- **Teinter l'eau translucide : la passe palette saute d'une couleur à l'autre** (cycle 71,
  #207) : pour l'eau trouble, mêler les teintes d'entrée vers un vert ne donne que des paliers
  (`eauSombre` → `vegetation` → `verreSombre` pour le volume, `eauMoyenne` →
  `vegetation` ou `vegetationClaire` pour la surface), sans nuance entre ; une surface trop
  claire tombe même sur `roche` (gris). Essais à la capture, une valeur à la fois, en
  mesurant quelques pixels (Pillow) : `filtre=aucun` donne l'entrée de la passe depuis le
  cycle 139 (ADR 0101, voir plus haut), aux pixels de bord près. Un serveur `ng serve` séparé (`--port 4310`) recharge la teinte en ~10 s. (2026-10-25)
- **Un fond derrière l'eau change la couleur de l'eau** (cycle 64, #187) : l'eau est
  translucide ; vue devant un mur `roche` ou même `rocheSombre` éclairé, la passe palette la
  ramenait à `roche` (eau grise), alors que sur le fond de la scène (`fondScene`) elle tombe
  sur `eauSombre`. Un mur `koiNoir` éclairé retombait, lui, sur `fondScene` (invisible). Mur
  de la pièce en couleurs plates (`MeshBasicMaterial`, `koiNoir`) et repères plus clairs hors
  de l'axe des vitres (cimaise au-dessus du bac, plinthe au sol). Tout nouvel objet placé
  derrière le bac : regarder la vue `front` et la vue `top`, où l'eau des vitres latérales se
  voit sur le sol. (2026-10-24)
- **Cotes arrondies au centimètre : `Math.round(-17.5)` vaut −17** (cycle 64, #187) : arrondir
  au voxel une cote négative à mi-pas la rapproche de zéro, une positive l'en éloigne ; dans
  le bac de 35 cm (demi-profondeur 17,5 cm), deux cotes voisines arrondies séparément se
  confondaient et la poignée, d'épaisseur nulle, était omise (test « bac de 0,8 × 0,55 ×
  0,35 m »). Arrondir une fois les demi-dimensions (positives, par excès), puis ne construire
  que des sommes de pas (`roomBlocks`, `sim/room.ts`). (2026-10-24)

- **Un ton de crépuscule n'est pas gratuit à 19 h** (cycle 62, #81) : à 19 h, l'intensité
  du jour vaut ≈ 0,15 et le poids du crépuscule ≈ 0,71 ; la pénalité des tons du crépuscule
  est alors ≈ 0,0083 (distance au carré, sRGB sur [0, 1]), soit ≈ 23 niveaux sur 255. Un
  ton ne l'emporte sur une couleur de jour que si l'entrée est **plus loin** de celle-ci que
  √0,0083 : ajouter un ton mauve à côté d'une roche grise ne sert à rien tant que l'entrée
  reste grise. Il faut d'abord déplacer l'entrée (teinte du décor, ciel de crépuscule), puis
  poser le ton sur la couleur mesurée (passe court-circuitée, voir plus bas). Depuis le
  cycle 139 (ADR 0101), la capture `filtre=aucun` donne l'entrée de la passe en pleine
  résolution ; pour un pixel précis, court-circuiter la passe (`gl_FragColor = vec4(color,
1.0)`), et vérifier le choix par `nameAt` dans `palette.spec.ts`, qui applique les vraies
  pénalités. (2026-10-24, corrigé le 2026-11-04)
- **Éditeur : un élément ajouté au bord était posé sans tenir compte de son emprise**
  (cycle 62, #59) : `addDecorItem` ne bornait que le point cliqué (`DECOR_EDGE_MARGIN`,
  4 cm), et `settleDecorItem` garde la position du lâcher quand l'élément retombe libre sur
  le sable : un rocher posé contre une vitre en dépassait. `addDecorItem` ramène désormais
  le point par `clampDecorPosition`. Les e2e qui posent en `FREE_SAND` (z = 0,17) attendent
  donc la position bornée, pas le point cliqué. (2026-10-24)

- **Écouter le canvas avant `OrbitControls`** (cycle 57, #168) : `OrbitControls` pose son
  `pointerdown` sur le canvas dès sa construction ; un écouteur ajouté ensuite passe après lui,
  trop tard pour lui couper la main (`controls.enabled = false`) avant qu'il ne capture le
  pointeur. Écouter en **phase de capture** (`addEventListener('pointerdown', f, { capture:
true })`) : au niveau de la cible, Chromium appelle les écouteurs de capture d'abord. Ne
  plus lire `controls.enabled` pour savoir si la vue est interactive (il change pendant un
  glissement) : garder le réglage d'origine à part (`interactive`). (2026-10-24)

- **Un ton d'environnement capte les couleurs assombries de la nuit** (cycle 51, #149) : les
  deux violets des coraux, ajoutés aux tons du récif, captent la nuit le rose assombri des
  coraux roses (`decorTintInto`), qui se confondent alors avec les violets. Les autres
  environnements n'en voient rien (pénalité `TONE_PENALTY_OFF`), mais un ton déclaré reste
  libre la nuit : regarder la capture de minuit de l'environnement qui le déclare. (2026-10-23)
- **Un ton réservé à la nuit agit aussi au crépuscule** (cycle 567, #164) : au poids normal des
  tons de nuit, le jaune sombre du chirurgien captait à 19 h les coraux orange et jaunes, sans
  rien changer de visible à minuit. Aucune capture du récif n'est prise à cette heure : comparer
  aussi `heure=6`, `18` et `19` à la main, ou balayer l'intensité du jour (`palette.spec.ts`,
  « ne captent aucun corail »). (2026-12-28)

- **Deux tons distincts le jour se confondent la nuit** (cycle 605, #1494) : un parquet en
  `roche` et `sableOmbre`, lisible à midi, tombait à minuit sur `eauNuit`, le ton de la façade
  du meuble, dont le contour disparaissait. La passe palette a peu de tons sombres : après tout
  changement de teinte dans la pièce, regarder aussi `three-quarter-piece-minuit`. Même défaut
  à l'aube et au crépuscule (cycle 606) : à `heure=6` et `heure=18`, lames et façade tombaient
  sur `#44323d`, sans qu'aucune capture de la série le montre. Balayer `heure=` de 5 à 7 et de 17 à 20 par
  demi-heure et compter les tons d'une zone du sol, puis par 3 minutes entre 17 h 30 et 18 h :
  la lampe du bac s'y éteint en fondu et relève l'intensité, donc le soir n'est pas symétrique
  du matin, et une courbe qui corrige 18 h peut déplacer le défaut à 17 h 36. (2027-01-02)
- **Une couleur ajoutée à la palette commune change les images des autres environnements**
  (cycle 50, #148) : deux bleus pour l'eau du récif ont capté, dans les captures du bac
  tropical au crépuscule, l'eau de lune (35 946 pixels) et des néons (396 pixels). Une
  couleur utile à un seul environnement va dans `ENVIRONMENT_TONES` (ADR 0039), proposée par
  la passe seulement là où `Environment.tones` la déclare. Comparer toutes les captures avec
  `cmp`, pas seulement celles de midi. Pour choisir la couleur, calculer le mélange
  translucide (en linéaire : `c · a + fond · (1 − a)`, puis sRGB) : le modèle redonnait
  l'image mesurée à 1 unité près. (2026-10-23)
- **Eau teintée vue de dessus : le sol prend la teinte de la surface** (cycle 50) : vu de
  dessus, le sol est vu à travers la surface (50 %) ; une surface bleue rend tout sable clair
  bleuté, ramené à `eauTresClaire`. Aucune couleur de sable de la palette n'est atteignable
  sans renoncer à une surface bleue en trois-quarts (ADR 0039). (2026-10-23)
- **Voxels de 1 cm vus en trois-quarts : les flancs prennent autant de place que le dessus**
  (cycle 49, #132) : des tapis de mousse en cubes de 1 cm posés sur les marches de la berge
  montrent presque autant de flancs que de dessus. Avec des flancs `vegetationSombre`, moins
  éclairés, la passe palette les affichait presque noirs et la mousse se lisait comme des
  taches sombres (alors que la vue de dessus était juste). Flancs dans la couleur du dessus
  (`vegetation`) : l'éclairage suffit à marquer le relief. Toujours regarder la capture
  trois-quarts zoomée, pas seulement le dessus. (2026-10-23)
- **Points parasites sur un maillage en colonnes : jonctions en T** (cycle 43, #129) : la
  coupe de la berge du paludarium, contre la vitre, était faite d'un rectangle par colonne
  (de y = 0 à sa hauteur). Deux colonnes voisines de hauteurs différentes partagent un bord
  vertical, mais la plus haute n'a pas de sommet à la hauteur de la plus basse : la
  rastérisation laisse des fentes d'un pixel, et l'eau derrière perçait en points isolés
  (`eauSombre`) sur la terre, en vue trois-quarts. Ce n'était pas un conflit de profondeur
  avec l'eau (l'éloigner de 4 mm n'y changeait rien). Solution : un sommet à la hauteur
  partagée sur chaque bord (`pushCut`, `render/terrain-mesh.ts`). Pour vérifier, compter les
  couleurs étrangères dans la zone (Pillow `Counter`) avant et après. (2026-10-22)
- **Flanc éclairé et passe palette : la couleur choisie n'est pas celle affichée** (cycle 43) :
  un flanc vertical en `sableOmbre` ou en `rocheSombre`, moins éclairé que le dessus,
  retombe sur `roche` (gris) ou presque noir ; pour un flanc de terre brun, partir d'une
  couleur plus claire (`sableSombre`, affiché `sableOmbre`). Juger sur capture. (2026-10-22)

- **Petit objet posé sur l'eau du bassin, vu de dessus : les gris se lisent comme des
  pierres** (cycle 42, #107) : des feuilles mortes en `sableOmbre` et `rocheSombre` de 5 à
  7 cm (5 × 3 pixels de scène) ressemblaient aux rochers du fond, que l'eau ramène aux mêmes
  tons. Tons chauds (`sableSombre`, `tritonOrange`) et au moins ~8 pixels de scène de long
  (9 à 13 cm dans le bassin, `LEAF_LENGTH`) pour qu'une forme se lise. Toujours zoomer la
  capture (Pillow, `NEAREST`) avant de juger. (2026-10-22)
- **Épaissir un petit cercle de ligne vu de biais** (ronds de pluie en trois-quarts, #125) :
  un second tracé décalé d'un pixel de scène vers la caméra remplit les ellipses de 3 à
  4 pixels de haut, qui deviennent des taches claires sans forme de rond. Pour la lisibilité
  d'un petit motif écrasé, jouer sur la couleur et le nombre de traits (rond extérieur seul,
  couleur la plus claire), pas sur l'épaisseur. (2026-10-21)
- **Effacer un trait devant le fond : une opacité par sommet ne suffit pas** (cycle 556, #128) :
  sommet haut hors du terrain (0) et bas dedans (1), l'interpolation laisse des pixels clairs
  sur le fond, car l'opacité est bornée à 0 au lieu d'être négative. Donner à tout le trait
  l'opacité de son sommet. Contrôle : comparer la capture à celle sans pluie et compter les
  pixels changés là où la seconde montre le fond (0 attendu). (2026-12-27)
- **Opacité partielle et passe palette** : une couleur mélangée au fond est ramenée à la
  couleur de palette la plus proche, souvent inattendue (gris `roche` pour un vert d'eau à
  moitié sur le fond sombre). Le fondu des gouttes (#125) n'est acceptable que parce qu'il est
  court et placé haut : vérifier sur capture qu'aucun pixel parasite n'apparaît (compter les
  pixels hors fond dans la zone concernée). (2026-10-21)
- **Baisser l'intensité du jour pour assombrir la scène, en plein midi** (cycle 39, #106) :
  multiplier `DayLight.intensity` par 0,85 sous la pluie desserrait aussi les pénalités des
  tons du crépuscule (`tonePenaltiesInto`) et changeait la teinte du décor
  (`decorTintInto`) : stries claires sur les parois intérieures de l'eau du bassin en vue
  trois-quarts, touffes d'herbe claires ternies. L'intensité n'est pas un simple
  « variateur » : elle choisit aussi les tons de la passe palette. Comparer les captures avec
  et sans l'effet avant de le garder (retiré, issue #123). (2026-10-21)
- **Assombrir légèrement une scène : la palette de jour est trop espacée** (cycle 109, #123) :
  un facteur dédié de 0,85 sur les lumières, l'eau et le décor (sans toucher à l'intensité du
  jour) ne changeait presque rien à l'image (herbe et eau ramenées à leur couleur de midi) et
  faisait passer la margelle du beige au gris. Un assombrissement léger demande des tons
  intermédiaires proposés seulement dans ce cas (tons d'environnement, ADR 0082). Mesurer la
  luminance moyenne et l'histogramme des captures avant et après, pas seulement l'œil. (2026-10-30)
- **Petit objet en plusieurs pièces : un contour par pièce le noircit** (cycle 36, #104) :
  une fleur de ~15 pixels faite de 13 pétales, chacun avec sa coque de contour, montrait en
  vue trois-quarts des traits noirs entre tous les pétales. Dessiner toutes les coques
  d'abord, **sans écrire la profondeur** (`depthWrite: false`, ordre juste après le support),
  puis les pièces, qui recouvrent les contours intérieurs : seule la silhouette garde son
  liseré (`FLOWER_OUTLINE_RENDER_ORDER`, `render/lily-pad-layer.ts`). (2026-10-21)
- **Choisir une constante de flux de hasard pour la graine des captures** (cycle 36) : la
  graine 42 ne tirait aucun lotus. Plutôt que de truquer les probabilités, essayer quelques
  valeurs de flux dans un test jetable (sortie via `throw new Error(...)` : `console.log`
  n'apparaît pas dans `ng test`) et figer la valeur retenue par un test (« graine 42 :
  au moins une fleur, un lotus et une feuille nue »). (2026-10-21)

- **Objet très mince et coque de contour : contour par-dessus l'objet** (cycle 35, #103) :
  la feuille de nénuphar fait 6 mm ; en vue trois-quarts, le dessous de la coque et le
  dessus de la feuille tombaient sur la même profondeur quantifiée et le contour (`koiNoir`)
  couvrait la moitié **lointaine** de chaque feuille (la plus touchée par la perte de
  précision), alors que la vue de dessus était juste. Diagnostic : masquer la coque le temps
  d'une capture. Solution : `polygonOffset` (facteur −2, unités −8) sur le matériau de la
  feuille (`render/lily-pad-layer.ts`). (2026-10-21)
- **Ombre sous l'eau du bassin invisible** (cycle 35, #103) : vu de dessus, le fond du
  bassin n'apparaît pas, la passe palette ramène « eau + fond » à `eauSombre` ; même une
  ombre noire posée sur le fond donnait `eauSombre`. Dessiner l'ombre en couleur pleine
  (`eauProfonde`) **après** le volume d'eau (ordre 1) et **avant** les rides de la surface
  (`SURFACE_RENDER_ORDER`, 1,5). (2026-10-21)
- **Mesurer les couleurs avant quantification sans toucher au harnais** (cycle 23, #73) :
  dans un worktree, remplacer temporairement `gl_FragColor = vec4(best, 1.0)` par
  `vec4(color, 1.0)` dans `render/palette-pass.ts`, servir sur un autre port
  (`npx ng serve --port 4310`), puis photographier avec un petit script Playwright hors du
  dépôt (`chromium.launch()`, `page.goto(...?capture=1&heure=0...)`, attendre
  `body[data-aqfish-ready="true"]`) et compter les couleurs (Pillow `Counter`). Penser à
  remettre `best` avant tout commit. (2026-10-19)
- **Eau translucide : changer sa couleur de nuit change peu l'image** (cycle 23) : à 30 %
  d'opacité, passer l'eau de nuit de `eauProfonde` à un bleu sombre ne bougeait l'eau
  affichée que de quelques unités (`#375058`) ; il faut une couleur d'entrée saturée
  (`#2050a8`) pour une eau franchement bleue. Plantes et rochers (`MeshBasicMaterial`) ne
  réagissent pas à la lumière : les teinter par la couleur du matériau (`DecorLayer.setTint`).
  (2026-10-19)
- **Un ton de nuit peut capter les poissons** (cycle 23) : le bleu néon assombri (`#3086c3`)
  est plus proche d'une eau de nuit que de `neonBleu` ; vérifier les couleurs des poissons
  (histogramme) après tout ajout de ton, et ajouter le ton correspondant (`neonBleuNuit`).
  (2026-10-19)
- **Ajouter une couleur à la palette sans toucher aux captures de midi** (cycle 19, #64) :
  pour savoir quels pixels une couleur ajoutée capterait, court-circuiter la passe palette
  le temps d'une capture (`gl_FragColor = vec4(color, 1.0)` dans `render/palette-pass.ts`,
  à ne pas committer), puis rejouer la quantification en Python (Numpy) sur toutes les
  captures avant/après. Mesure du cycle 19 : aucun sable nocturne n'était possible, l'eau
  de midi (`#3b685d` avant quantification) étant trop proche du sable de minuit
  (`#486068`) (ADR 0019). Ne pas lancer `prettier` sur `docs/` : il reformate les tableaux
  de tous les documents (`npm run format` ne couvre que `frontend/`). (2026-10-19)
- **Assombrir la scène sans casser les captures de midi** (cycle 18, #51) : la passe
  palette choisit la couleur la plus proche ; une caustique translucide (opacité réduite
  avec la lumière) sur un sable assombri retombe sur des couleurs ternes (craquelures
  brunes), et un reflet de surface trop faible devient brun sur l'eau de nuit. Préférer des
  paliers de couleurs pleines de la palette (`render/water-light.ts`, `CAUSTIC_STAGES`).
  Pour l'identité à l'octet des captures par défaut : mélanges `a · (1 − t) + b · t` ou
  `Color.lerpColors(a, b, 0)` (exacts aux bornes), et `cmp` des captures avant/après.
  (2026-10-19)
- **`renderOrder` ne départage pas un matériau opaque et un transparent** (cycle 583, #1457) :
  Three.js dessine toute la file opaque avant la file transparente. L'ombre des plantes
  flottantes, opaque (rang 1,2, sans écriture de profondeur), passait donc toujours avant le
  plan des caustiques, qui l'effaçait ; changer son rang n'y aurait rien fait. Elle écrit
  maintenant la profondeur (3 mm au-dessus du sable, caustiques à 0,8 mm). Conséquence : tout
  objet plat posé à moins de 3 mm du sable disparaît sous elle. (2026-12-30)
- **Face supérieure de l'eau invisible du dessous** (cycle 17, #50) : le volume d'eau est en
  `FrontSide` ; vue de dessous, sa face du haut est éliminée. Un effet de surface visible
  des deux côtés va sur un plan à part en `DoubleSide` (`render/water-light.ts`).
  Et un effet translucide posé sous l'eau (caustiques à 45 % sur le sable) est teinté par
  l'eau puis ramené par la passe palette vers `eauTresClaire` : le dessiner après l'eau et
  le verre, en couleur pleine de la palette. (2026-10-19)
- **Taille de point en pixels de la cible** (cycle 17) : `PointsMaterial` avec
  `sizeAttenuation: false` donne une taille en pixels de la surface de rendu : 1 pixel de
  scène en pixel art, mais 1 pixel d'écran sans filtre. Multiplier par
  `PIXEL_SIZE × pixelRatio` en mode `aucun` (`render/bubble-layer.ts`). (2026-10-19)
- **Point posé sur une surface vue en biais** (cycle 27) : un point est un carré à l'écran
  mais n'a qu'une profondeur, celle de son centre. Posé sur le sable ou un rocher, la
  surface passe devant sa moitié basse et le cache (un granulé de 4 pixels réduit à un
  trait). Avancer le point le long du rayon de vue dans le shader (`withDepthBias`,
  `render/food-layer.ts`) : position et taille à l'écran inchangées, profondeur seule
  corrigée. Le décalage doit rester petit (2,5 cm) : tout objet plus proche ne cache plus
  le point. (2026-10-20)
- **Liseré d'un nuage de points** : un second `Points` sur la même géométrie, plus grand de
  2 pixels, en couleur sombre et dessiné juste avant (`renderOrder` inférieur) ; le test de
  profondeur garde l'ordre entre points. Une couleur de point qui, assombrie la nuit,
  retombe sur celle d'un animal assombri devient indiscernable : vérifier la couleur de nuit
  ramenée à la palette étendue (`nearestPaletteIndex`). (2026-10-20)
- **Contour en coque gonflée sur des voxels** (cycle 15) : gonfler la coque selon les
  normales des faces l'ouvre aux arêtes (faces disjointes). Utiliser des normales lissées
  (moyenne des faces au même sommet, `render/rock-model.ts`) et un décalage en pixels de la
  cible dans le shader (résolution en uniforme, à tenir à jour dans les deux filtres). Aux
  sommets concaves, la normale lissée peut rentrer dans la forme : sans effet visible.
  (2026-10-19)

- **Rendu sans filtre (`filtre=aucun`) : peu de couleurs, teintes différentes** : la scène est
  en couleurs plates sans anticrénelage, donc une vingtaine de couleurs seulement (un test
  « plus de couleurs que la palette » échoue). Jusqu'au cycle 139, les translucides s'y
  mélangeaient en sRGB à l'écran (sable plus vert, eau plus sombre qu'en pixel art) ; depuis
  l'ADR 0101 ils se mélangent dans une cible sRGB 8 bits, comme en pixel art. Distinguer les
  deux modes par les couleurs hors palette et les blocs de `PIXEL_SIZE` rompus
  (`e2e/filtre.spec.ts`). (2026-10-18)
- **Petits objets et surfaces translucides** : un poisson de 2 à 4 pixels de scène change de
  couleur de palette dès qu'il est éclairé ou vu à travers l'eau ou même le verre (8 %
  d'opacité : le rouge néon devenait rouge koï). Les animaux sont en couleurs plates et
  dessinés après l'eau et le verre (ADR 0009). Vérifier les couleurs exactes d'une capture
  avec un histogramme (Pillow : `Counter(Image.open(p).convert('RGB').getdata())`), pas
  seulement à l'œil. (2026-10-18)

- **Translucides plus clairs dans la cible basse résolution** : dans une `WebGLRenderTarget`
  (sRGB ou linéaire), le mélange alpha se fait en espace linéaire, alors qu'à l'écran il se
  faisait sur des valeurs sRGB. L'eau et le verre à faible opacité paraissent donc plus
  clairs sur fond sombre (la lame d'air tombait sur `rocheSombre`, brun). Vérifier les
  teintes sur capture après tout changement d'opacité, et compléter la palette si besoin.
  (2026-10-17)
- **Doubles du renderer** : l'interface `AquariumRenderer` inclut `setRenderTarget`. Un double
  qui compte les images doit ne compter que les rendus à l'écran (cible `null`), chaque image
  faisant deux `render` (scène puis passe palette). (2026-10-17)

- **Préréglage strictement vertical** (caméra à l'aplomb de sa cible) : `lookAt` et
  `OrbitControls` deviennent indéterminés car l'axe « haut » (Y) est colinéaire à la
  direction de visée. Garder un décalage infime en Z (`render/camera-presets.ts`).
  (2026-10-16)
- **Surfaces translucides superposées** (eau, verre) : `depthWrite: false`, `FrontSide`,
  `renderOrder` explicite (eau puis verre puis arêtes), et le verre légèrement plus grand que
  l'eau pour éviter le scintillement de profondeur entre faces confondues. (2026-10-16)
- **Taille nulle au premier rendu** : à l'exécution de `afterNextRender`, le canvas peut
  encore mesurer 0 × 0. Ne lever le signal « prêt » qu'après un rendu de taille non nulle,
  à l'image suivante (`ui/aquarium-host/aquarium-host.ts`). (2026-10-16)
- **`Environment.terrain` vaut `null`, jamais `undefined`** (dalle plate : bac, bassin) : un
  test `terrain === undefined` est toujours faux et a privé le sol de voile (#634). Passer par
  `hasFlatFloor(id)` (`sim/environment.ts`), et vérifier en e2e ce qui est **dessiné**
  (`data-aqfish-fouling-cells`), pas seulement le niveau calculé. (2026-11-15)
- **`npm run captures` complet dépasse 10 min en local** (cycle 234, #656) : plus de 150
  captures. Pour comparer avant/après, filtrer avec
  `npx playwright test --project=captures -g "recif"` (ou un motif d'angles), sur `main` puis
  sur la branche, et comparer à l'octet (`cmp`). Une issue peut aussi décrire comme nouvelle
  une espèce déjà livrée (crevette nettoyeuse, #422 puis #656) : chercher l'identifiant dans
  `sim/species.ts` avant de coder. (2026-11-17)
- **Un nageur ne s'approche pas à moins de `wallMargin` + `AVOID_ZONE` d'un obstacle** (11,5 cm
  pour le clown, cycle 235, #670) : un point visé collé à un rocher ou au pied d'un corail
  (ponte, objet posé) est hors d'atteinte ; le poisson tourne au-dessus ou autour, jamais
  dessus. `stepFish(…, closeAvoid)` réduit cette distance pour un poisson donné (filet de
  sécurité intact), mais à n'activer que près du but : sur tout le trajet, le poisson se coince
  contre un corail. Les œufs du récif sont aussi sous le bas des bornes de nage
  (`water.minY + wallMargin`) : relever le point visé. `advanceInPlace(world, n)` compte des
  **pas** (`SIM_DT` = 1/60 s), pas des secondes. Ne pas lancer Prettier sur `docs/` (hors de
  son périmètre : il réaligne tous les tableaux). (2026-11-17)
- **Ordre des champs de l'hôte et ports passés par valeur** (cycle 254, #696) : un contrôleur
  construit dans un initialiseur de champ qui reçoit un autre contrôleur par valeur
  (`records: this.records`) le reçoit `undefined` s'il est déclaré après ; l'erreur n'apparaît
  qu'à l'exécution. Déclarer le champ reçu avant, ou passer une fonction. Les tests de l'hôte
  lisent aussi des membres privés (`refreshWater`, `dayClock`) : garder une délégation au lieu
  de les supprimer. (2026-11-19)
- **Capture `front-tableau-de-bord-chlore` prise pendant la transition de caméra** (cycle 254,
  #696) : après l'import, le clic sur « Face » lance une transition animée (hors capture) et la
  capture est prise aussitôt ; l'image change d'une exécution à l'autre, sur `main` comme sur
  une branche. Ne pas la compter comme une régression ; la comparer à l'œil. (2026-11-19)
- **Port `controllers: () => this` dans l'hôte : erreur de type** (cycle 255, #696) : les champs
  de l'hôte sont privés, donc `this` n'est pas assignable à une interface qui les nomme
  (« Property 'clock' is private in type 'AquariumHost' »). Renvoyer un objet littéral
  (`() => ({ clock: this.clock, … })`), lu à l'appel : l'ordre des champs n'importe plus.
  (2026-11-19)
- **Masquer l'interface : le focus reste dans le contrôle caché** (cycle 275, #725) : cocher
  « Masquer l'interface » laisse le focus sur la case, cachée par `display: none` ; tant que
  le navigateur ne l'a pas retiré, `isTypingContext` voit un `input` et la touche `I` est
  ignorée. Au masquage, la racine referme la fenêtre des réglages et appelle `blur()` sur
  l'élément actif. Échap, lui, réaffiche même depuis un champ. Les entrées plus haut sur le
  mode immersif (minuteries SwiftShader, deux vues WebGL, population `smallSwimmers`) ne
  valent plus que pour `sim/immersive-tank.ts`, retiré à la tranche 2 de #725. (2026-11-22)
- **`time=` ignoré dans les captures de jour** (cycle 317, #859) : la boucle des captures de jour
  (`e2e/captures.spec.ts`) écrit `time=${TIME_SECONDS}` (30 s) avant la requête, et
  `URLSearchParams.get` lit le premier : un `time=` dans `query` n'a aucun effet (c'est le cas de
  `front-algues-brouteurs`, prise à 30 s malgré son `time=600`). Pour un autre temps, écrire un
  test à part (`three-quarter-nourriture-decomposition`, `top-mues`). Autre piège revu : un
  objet crème de la file opaque (exuvies, capsules) vire au vert d'eau pâle à la passe palette
  et se fond dans le sable ; le dessiner après l'eau. (2026-11-27)
- **Un bouton de plus dans la barre des vues déborde vite** (cycle 322, #860) : la barre est
  centrée et longue (~1 000 px complète, ~660 px compacte). Avec « Album », elle touchait
  « Pharmacie » à 1280 px et sortait de l'écran à 640 px en DejaVu Sans. Mesurer la boîte de
  `.view-presets-bar` contre `[data-pharmacy-toggle]` et les bords à 640, 768, 1100, 1280 et
  1440 px, en police par défaut et en DejaVu Sans, avant d'ajouter un bouton ; le mode compact
  (sans touches ni icônes) vaut désormais jusqu'à 1439 px. (2026-11-28)
- **Interface masquée en capture : le tableau de bord ne se lit pas en `capture=1`** (cycle 323,
  #864) : `app.html` n'affiche l'interface (tableau de bord, saison, jauges) que hors capture et
  hors fond d'écran. Un e2e d'un paramètre de capture lit l'état sur les attributs de l'hôte
  (`data-aqfish-water` : « qualité;température;consigne;… »). Hors capture, un bassin neuf à
  `vitesse=0` n'a pas encore de température ambiante (posée au premier pas) : pas de saison au
  tableau de bord tant que le monde n'a pas avancé. (2026-11-28)
- **Grille de la ligne « Lieu » : deux listes sur la même cellule** (cycle 323, #864) : la
  règle `.control-panel__select { grid-row: 2 }` de `environment-section.scss` plaçait la forme
  du bassin exactement sur la liste des lieux, qu'elle recouvrait (impossible de quitter le
  bassin à la souris ; les e2e passaient par le rôle, sans le voir). Regarder la catégorie
  « Bac et milieu » au bassin après tout ajout sur cette ligne. (2026-11-28)
- **Cadre haut entre 1100 et ~1260 px : la simulation recouvrait le pH** (cycle 327, #881) : la
  place du bureau (`desk-slot`, entre « Réglages » et l'aide-mémoire) ne fait que `100vw − 479 px` ;
  les cinq jauges (5 × 84 px au moins) et la simulation (`flex: none`) n'y tiennent pas, et la
  grille débordait sous l'heure sans que rien ne casse. Le cadre passe en `flex-wrap: wrap` avec
  une base de jauges **explicite** (`calc(5 * 84px + 4 * 10px - 8px)`) : avec `flex-basis: auto`,
  le retour à la ligne se déciderait sur la largeur max-content des jauges et ferait passer la
  simulation à la ligne dès 1280 px (captures changées). Le bouton « Eau » est plus large à l'état
  « Mauvaise » qu'à « Bonne » : à 768 px, eau saine sur une ligne, eau en alerte sur deux. Sur
  tablette, l'aide-mémoire (posé à 129 px) suit alors `--aqfish-frame-height`. Mesurer les
  boîtes (`e2e/tableau-de-bord.spec.ts`, #881), pas seulement le débordement de la fenêtre.
  (2026-11-28)
- **Barre des vues pleine à 320 px : tout nouveau bouton fait passer « Album » sur une 3e
  ligne** (cycle 330, #892) : le bouton du type de nourriture (26 px) suffisait à faire
  échouer `cadrage-panneaux.spec.ts` (320 × 568, panneaux qui recouvrent la barre). Il est
  resserré à 2 px de marge sous 480 px. Il reste ~5 px sur la 2e ligne à 320 px : un autre
  bouton dans la barre demandera de la place ailleurs. Lancer `cadrage-panneaux*.spec.ts`
  avant toute PR qui touche la barre. Autre piège du même cycle : un attribut ajouté à la
  sonde (`aquarium-attributes.ts`) change le contrat de `aquarium-probe.spec.ts` et les
  relevés de `aquarium-host.attributs.spec.ts` (à mettre à jour, en commit séparé), et un
  fichier e2e nouveau doit entrer dans `e2e/durees.json` (sinon il compte ~110 s et la part
  la plus chargée dépasse 30 min). (2026-11-29)
- **`e2e/durees.json` périmé à l'excès : parts estimées à 30 min pour 6 à 11 min réelles**
  (cycle 331, #893) : le test `durees.json : 7 parts…` refusait tout nouveau fichier e2e
  (part la plus chargée estimée à 29,97 min sur `main`), alors que les 7 parts de la CI de
  `main` duraient de 6,2 à 11,4 min (build servi par `servir-dist`, machines plus rapides).
  Remesuré sur deux séries (`main` 43dc561 et la PR #898, `--mesurer`) : ~9 min estimées par
  part. Avant de conclure qu'il faut une 8e part ou scinder des fichiers, comparer
  l'estimation au temps réel des parts (`N passed (X.Xm)` en fin de journal). (2026-11-29)
- **Une PR fusionnée sans changement de version n'est pas publiée** (2026-11-29, #935 et #937) :
  `release.yml` ne construit et ne déploie le site que si la version de
  `frontend/package.json` n'a pas encore de tag. Deux PR de Mathis fusionnées à 1.37.0 sont
  restées dans `main` sans arriver sur le site. Toute PR qui change ce que l'on voit fixe une
  version neuve (et `package-lock.json`, champs `version` des lignes 3 et 9), sinon elle
  attend la prochaine. Un nouveau fichier e2e entre aussi dans `e2e/durees.json`. (2026-11-29)
- **Un granulé qui ne coule jamais est hors d'atteinte des poissons** (cycle 338, #943) :
  l'évitement de la surface tient les nageurs sous le niveau de l'eau, et la prise compte la
  distance au granulé ramené dans les bornes `hard` (`EAT_DISTANCE`, 2 cm) : des néons
  nourris de granulés flottants mouraient de faim, granulés à portée de vue. Les paillettes
  s'en sortent parce qu'elles coulent après 1,5 à 3 s. Correctif : `SURFACE_REACH` (4 cm)
  pour les seuls granulés qui ne coulent pas (`sim/feeding.ts`). Autre piège du cycle : un
  corydoras affamé jusqu'au plancher de santé tombe malade et ne se rétablit plus en dix
  minutes même nourri ; un test de rétablissement affaiblit sans aller au plancher (6 min de
  jeûne, santé ~0,6). (2026-11-30)
- **Recaler la faim sur le jour de jeu : les tests au pas fin qui attendaient la faim** (cycle 354,
  #964, ADR 0203) : `HUNGER_DAY_SCALE` (1/16) fait monter la faim en jours de jeu ; les tests qui
  avançaient le monde quelques minutes pour voir un animal affamé (santé, champignons, nid de
  bulles, compétition des corydoras, invertébrés) **posent la faim** de départ (1, ou juste sous un
  seuil) plutôt que de simuler une heure au pas fin. Une vitesse de faim attendue s'écrit
  `hungerPerSecond(def)`, jamais `def.feeding.hungerRate` (valeur d'origine, avant le facteur).
  L'empreinte dorée de `room-state.spec.ts` se garde en recalculant la faim d'avant pas à pas avec
  l'ancienne vitesse (aucune nourriture dans ce bac) : rien d'autre n'a bougé. Le granulé pèse
  seize fois plus (même ration d'azote par jour) : une surcharge pleine laissée à pourrir donne
  environ 1 mg/L d'ammoniaque totale dans le bac tropical (part toxique loin du seuil). Les
  brouteurs gardent les mêmes algues mangées par jour (`GRAZE_SATIATION_PER_COVER` × le facteur).
  (2026-12-02)
- **`fixture.whenStable()` sous `vi.useFakeTimers()` ne rend jamais la main** (cycle 360, #919) :
  sans zone.js, `whenStable` attend une minuterie que Vitest a figée ; le `beforeEach` dépasse
  10 s. Rendre le composant d'abord (`await fixture.whenStable()`), puis seulement figer les
  minuteries et rafraîchir avec `fixture.detectChanges()`. Autre piège du cycle : tout maillage
  ajouté sous une couche de poissons garde `FISH_RENDER_ORDER` (`lily-pad-layer.spec.ts` le
  vérifie pour que les feuilles de nénuphar les masquent, #115), et un enfant ajouté
  directement à `FishLayer.object` casse les tests qui en comptent les enfants (le contour,
  ADR 0208, est accroché sous le corps). (2026-12-02)
- **Une source devient un lien : les tests qui comptent les boutons d'un dialogue sautent**
  (cycle 361, #922) : depuis que les statuts « Source : … » sont rendus par `app-source-text`
  (adresses et « documentation du projet » en liens), un dialogue qui en affiche (guide du
  débutant, wiki) a des `a[href]` focalisables en plus des boutons. Un test qui fait un tour de
  Tab en comptant `button` seulement n'arrive plus sur le bon élément : compter
  `button, a[href]`. Le gabarit de `SourceText` est écrit sans blanc (`prettier-ignore`) pour
  que le texte lu reste celui du statut à l'identique (`toHaveText` avec `^…$`). (2026-12-03)
- **Recueil de textes importé par un module de l'eau : constantes `undefined` par cycle
  d'import** (cycle 417, #1102) : faire importer `treatment-gesture-text.ts` (qui lit
  `species-catalog`, donc `environment`…) par `water-conditioner.ts` a créé un cycle avec
  `water.ts`, qui lit `MAX_CHLORINE` et `AMMONIA_BINDER_SECONDS` à l'évaluation : la lecture
  d'une sauvegarde rendait « dans [0, undefined] » (`water-lecture-caracterisation.spec.ts`),
  sans erreur de compilation. Un recueil lu par un module de bas niveau n'importe que
  `described-text` (`care-product-text.ts`), et le recueil plus large l'intègre par `...`.
  Lancer `node scripts/cycles-imports.mjs` dès qu'un import est ajouté sous `sim/`. (2026-12-10)
- **Tester un téléchargement en unitaire : jsdom n'a pas `URL.createObjectURL`** (cycle 421,
  #1116) : `URL.createObjectURL` et `revokeObjectURL` sont absents de jsdom, et le clic d'un
  lien `download` y tente une navigation. Passer au code un document dont `defaultView` est une
  fausse fenêtre (`water-csv-download.spec.ts`), ou, dans un test de composant, remplacer les
  deux fonctions de `URL` et `HTMLAnchorElement.prototype.click` le temps du test, puis les
  remettre (`finally`). En e2e, `page.waitForEvent('download')` ; `readFileSync(…, 'utf8')`
  garde la marque d'ordre des octets (`﻿`) en tête du texte. (2026-12-10)
- **Nouvelle partie du catalogue : l'inscrire dans `scripts/textes-en-dur.mjs`** (cycle 422,
  #1117) : le contrôle des textes en dur lit la liste `CATALOGUES`, pas `catalog-fr.ts` ; une
  partie `catalog-*-fr.ts` fusionnée dans `FR` mais absente de la liste fait échouer
  `npm run lint` avec « clé absente du catalogue » pour chacune de ses clés. (2026-12-10)
- **`aquarium-host.ts` à sa limite : brancher une fonctionnalité sans y toucher** (cycle 422,
  #1117) : son exception de taille est au plus juste. Une session (`ui/classroom-scenario/`)
  peut lire l'hôte par une interface étroite qu'il satisfait déjà (`saves`, `importSave`,
  `world`, signaux de relevés) et être branchée par le composant racine (`app.ts`, `follow`).
  Avec la sauvegarde automatique coupée (`suspendAutosave`), même l'enregistrement qui suit un
  import n'écrit plus rien : couper **avant** d'importer le bac de scénario. (2026-12-10)
- **Effet qui importe un bac : relire `host.world` après l'import** (cycle 430, #1134) : dans
  l'effet de `ClassroomScenarioSession.follow`, le monde lu en tête d'effet est celui d'avant le
  lancement par lien ; l'avancer après `launch` cochait « Ajouter trois poissons » sur le bac
  par défaut. Relire `host.world` après tout geste qui remplace le bac. Impression d'une feuille
  (bilan) depuis la page plein écran : `html` et `body` ont `overflow: hidden` et le panneau est
  fixe ; au média `print`, masquer ce qui ne contient pas la feuille (`:has()`) et remettre ses
  ancêtres dans le flux, sinon l'impression est tronquée à une page. (2026-12-11)
- **Média `print` émulé : le bouton focalisé, masqué, perd le focus** (cycle 437, #1146) : après
  `page.emulateMedia({ media: 'print' })`, le bouton « Imprimer » (masqué à l'impression) n'a plus
  le focus au retour à `screen` ; Échap part alors du `body`, pas de la feuille. Un écouteur
  `document:keydown.escape` (guide du débutant) doit donc savoir qu'une feuille est posée sur lui
  et ne fermer qu'elle. Une feuille plus haute que l'écran qui donne le focus à son bouton du bas
  s'ouvre défilée jusqu'en bas : `focus({ preventScroll: true })`. (2026-12-12)
- **L'heure de la journée n'est pas dans le monde** (cycle 492, #1276) : l'horloge (`DayClock`)
  appartient aux réglages de l'hôte ; `World.time` seul ne donne pas l'heure. Une consigne qui
  dépend du jour ou de la nuit lit l'heure passée à `scenarioFacts(world, quarantine, hour)` ;
  sans heure, c'est le plein jour (tests, `validateScenario`). Un bac de départ qui commence à une
  autre heure le dit par `ScenarioStartTank.startHour`, que la session met dans l'horloge des
  réglages, pas en décalant `World.time`. Dans les tests de bout en bout, l'heure affichée est
  l'attribut `data-aqfish-hour` de `app-aquarium-host`, pas du `body`. (2026-12-19)
- **Un bac posé de la pièce ne vit pas** (cycle 493, #1277) : seul le bac affiché avance ; un bac
  posé (quarantaine, bac de transfert) garde son eau et ses animaux figés (ADR 0061, lot 2). Son
  eau reste celle d'un bac neuf (24 °C et pH 7 en tropical), et un animal qui y est transféré n'y
  a ni faim ni soins. Une consigne qui compare deux bacs règle donc l'eau du bac affiché. Un test
  de scénario ne doit pas faire avancer le bac posé (`advanceEcosystemInPlace`), sinon il teste
  une pièce qui n'existe pas dans l'interface. (2026-12-19)
- **« pour » est aussi un mot anglais** (cycle 493, #1277) : la fiche de l'enseignant en anglais
  (`scenario-teacher-sheet.spec.ts`) refuse tout mot de la liste `le|la|les|des|une|pour|avec`,
  y compris le verbe anglais « pour » (« pour 2 doses »). Écrire « add » dans les textes anglais
  des scénarios. (2026-12-19)
- **Les brouteurs d'algues ne mangent aucune plante** (cycle 494, #1278) : `GRAZERS`
  (`sim/grazing.ts`) ne touche qu'aux plaques d'algues ; seuls le poisson rouge et le koï
  grignotent des plantes (`PLANT_EATERS`), et aucun des deux ne vit dans le bac tropical. Une
  « plante fragile » ne se lit donc que par la lumière : à 4 h (minimum de la lampe), une plante à
  besoin `fort` ne pousse plus, elle ne dépérit que sous ce seuil. Aucune plante du décor par
  défaut n'est exigeante (élodée partout) : un bac de départ en veut une par
  `ScenarioStartTank.fragilePlant`. (2026-12-19)
- **Pas de gros plan en caméra libre hors de la pièce** (cycle 537, #1376) : `libre=` n'agit
  qu'avec la pièce affichée (`piece=1`, environnement tropical seul, `ROOM_ENVIRONMENTS`), et
  l'orbite est figée en capture (molette sans effet). Pour un détail du bassin ou d'un autre
  milieu, capturer en 3840 × 2160 (le pixel d'art garde sa taille à l'écran : quatre fois plus
  de détail sur le même champ) et recadrer avec `clip` (`bassin-*-gobee-surface-pres`).
  (2026-12-25)
- **Pièce posée sur un poisson : même pose que le corps** (cycle 537, #1376) : la bouche de la
  gobée se posait sur `fish.x/yaw` bruts, avec un ordre d'angles par défaut (`XYZ`) au lieu de
  celui du corps (`YZX`). Toute pièce attachée à un poisson passe par `FishOrientation`
  (`render/fish-pose.ts`) : pose interpolée (`alpha`), ondulation et gestes. (2026-12-25)
- **Marcheur du fond envoyé vers un point : le décor le bloque ou l'arrête net** (cycle 553,
  #1395) : au bac d'eau froide, garder `wallMargin` (7 cm) ferme presque tout le milieu du bac, et
  les pastilles glissent à 4 cm du décor (`slideOffDecor`). Trois réglages ont été nécessaires, vérifiés
  sur neuf graines (9 pastilles sur 9 perdues avant, 1 à 3 après) : une marge plus petite pour
  aller manger (`SUCTION_CLEARANCE`), un trajet qui tolère d'être déjà plus près que sa marge
  (sinon la cible clignote à chaque virage) et un pas refusé qui glisse le long de l'obstacle
  (sinon il reste collé jusqu'à ce que la pastille pourrisse). Une seule graine ne prouve rien.
  (2026-12-27)
- **Axolotl figé ou affamé au bac d'eau froide : trois causes, une seule se voit sur une graine**
  (cycle 560, #1411) : faire compter sa faim a montré 3 bacs sur 32 avec un axolotl affamé un à
  quatre jours malgré le distributeur. Causes : ration au milieu du bac, entre bois et roche, sans
  chemin ; axolotl perché au-dessus de la pastille, descente refusée par le bois ; axolotl figé des
  jours entre deux rochers, sa marge de marche (7 cm) refusant tout pas (sortie d'un repas à 4 cm).
  Remèdes : ration devant la vitre avant (`feederFrontPoint`), même marge en marche qu'au repas.
  Essayé et retiré : exiger une descente libre au bout du trajet (`isPathClear`), 7 graines
  affamées sur 32 au lieu de 3. Le perchoir d'une pastille lâchée à la main près
  du bois est corrigé au cycle 564 (entrée suivante). Mesurer sur 32 graines et six jours (3 min sur deux cœurs) en avançant par petits lots :
  `advanceInPlace(world, 72_000)` d'un coup ne lâche la ration qu'à la **fin** du lot. (2026-12-27)
- **Axolotl perché au-dessus d'une pastille : un seul animal, sinon l'autre cache le bug**
  (cycle 564, #1422) : museau au-dessus de la pastille, la descente et tous les pas vers elle
  étaient refusés par la branche. À deux axolotls, 1 280 lâchers ne montraient que 5 à 11 s de
  perchoir (l'autre finit par manger) ; à un seul, 1 536 départs au-dessus du bois ont donné deux
  arrêts complets de 39 et 42 s. Remède : à la verticale du repas (`SuctionApproach.above`), un
  animal perché (`isPerched`) s'écarte du décor sans se retourner **avant** d'essayer d'avancer ;
  dans l'ordre inverse, il reviendrait aussitôt de la distance gagnée. Reste, sur `main` comme
  après : la pastille au fond près de la roche arrière droite (0,19 ; −0,10), autour de laquelle
  l'axolotl peut tourner sans placer son museau. (2026-12-28)
- **Shader d'une seule espèce de poisson : lui donner sa clé de programme** (cycle 553, #1395) :
  Three.js met en cache les programmes d'après le texte de `onBeforeCompile`. Un ajout réservé à
  une espèce doit aussi définir `material.customProgramCacheKey` (`render/gill-fold.ts`), sinon
  l'espèce compilée en premier impose son shader aux autres. (2026-12-27)
- **`stepWalker` prend un entourage, plus d'arguments de position** (cycle 540, #1378) : les
  obstacles et les voisins passent par `WalkerSurroundings` (`{ obstacles, others, foodInTank,
intensity, temperature }`, champs facultatifs), rempli une fois par pas par
  `walkerSurroundingsInto` ; ajouter un champ là plutôt qu'un paramètre (limite de 5, exception
  à 7). Pendant la montée et la gobée de la bouffée d'air de l'axolotl (`sim/axolotl-gulp.ts`),
  le museau monte **jusqu'à la surface** (`hard.maxY + surfaceMargin`), au-dessus de la limite
  haute de nage : un test qui borne le museau à `hard.maxY` doit lire `scheduledGulpAt`
  (`axolotl.spec.ts`, `snoutCeiling`). Instant d'une gobée pour une capture : sonde esbuild
  (entrée du 2026-12-22), `gulpMouth > 0,97`. (2026-12-25)
- **Instant d'une capture : sonder dans la page, au pas de 0,1 s** (cycle 543, #1347) : pour
  `side-gouramis-air`, une spec Playwright jetable (non commitée) boucle sur
  `page.goto('/?capture=1&seed=42&time=<t>&…')` et lit `world.entities` (y, `ascent`) et
  `world.surfaceRipples` par `ng.getComponent` (projet `e2e`, build de développement) : ~1 s
  par instant, et l'état est celui de Chromium (entrée du cycle 143). Le contact se lit à la
  ride qui naît (`surfaceRipples`) et à `ascent` qui tombe à la moitié de sa durée. Instant
  propre à une capture : test dédié avec son `time=`, comme `front-broutage-vitre`.
  (2026-12-25)
- **Triton : la hauteur de nage n'est plus toujours `restHeight`** (cycle 548, #1393) : quand il
  monte respirer (`sim/newt-breath.ts`), le centre passe au-dessus de `floatDepth` et le corps se
  cabre jusqu'à `maxPitch`. Un test qui fixe sa hauteur ou son inclinaison dans l'eau doit lire
  `gulpAt` (`triton.spec.ts`, `mayBreathe`). Une montée ne commence qu'au début de son créneau
  (`START_WINDOW`) : beaucoup de créneaux tombent à terre et sont perdus, c'est voulu. (2026-12-26)
- **Pièce posée sur un animal : reprendre toute son orientation** (cycle 555, #218) : un animal
  malade penche (`render/sick-pose.ts`). Une couche qui pose une bouche, une patte ou une gorge doit
  passer par `FishOrientation.orient`, ou appliquer `sickRoll` elle-même avec un `Euler` d'ordre
  `YZX` (`ShrimpGrazeLayer`) ; recalculer cap et inclinaison seuls détache la pièce du corps, et cela
  ne se voit que sur un animal malade. (2026-12-27)
