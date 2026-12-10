# 0212 — Internationalisation : catalogue de clés, service à signal, sans dépendance

- Statut : acceptée
- Date : 2026-12-04
- Auteur : Dev, cycle 373, issue #1009 (Grand public 9a/11, partie A de #920)

## Contexte

`docs/EDITION-GRAND-PUBLIC.md` § 3 veut une interface en français et en anglais, dont les
textes passent par un catalogue dès le premier lot, sans plus aucun texte d'interface en dur
ensuite. L'application est servie en statique (GitHub Pages), sans routeur (ADR 0079), avec un
module intégrable dans une `iframe` (ADR 0211) ; la langue doit pouvoir changer sans recharger
la page ni reconstruire l'application. La partie A extrait le parcours « Mon premier aquarium »,
le verdict « avant d'acheter » et ses trois mois, l'accueil à deux portes et la prise en main ;
la partie B (#1010) apporte l'anglais et le reste de l'interface.

## Décision

1. **Catalogue en données TypeScript.** `ui/i18n/catalog-fr.ts` : un objet `as const` qui
   associe une clé (`zone.element`, en anglais comme les identifiants : `path.toggle`,
   `buy.summary`) à un texte. La clé dit où vit le texte, jamais ce qu'il dit. Le français,
   langue source, est le **catalogue de référence** : `MessageKey` est l'ensemble de ses clés,
   et un autre catalogue (`Partial<Catalog>`) ne peut pas en inventer (vérifié par le typage et
   par `catalogIssues`).
2. **Valeurs insérées `{nom}`.** `core/i18n/formatMessage` remplace chaque `{nom}` ; une valeur
   manquante lève une `RangeError` (erreur de programmation, jamais affichée en silence).
   `catalogIssues` contrôle une traduction : clés manquantes ou vides, clés inconnues, valeurs
   insérées qui diffèrent de la référence. Les pluriels viendront quand un texte du périmètre
   en aura besoin (`Intl.PluralRules`, clés `….one` / `….other`) : aucun texte de la partie A
   n'en a.
3. **Service racine à signal.** `I18n` (`ui/i18n/i18n.ts`) porte `locale` (signal) et
   `t(clé, valeurs)`, une fonction fléchée que les composants exposent
   (`protected readonly t = inject(I18n).t`) et appellent dans leurs gabarits :
   `{{ t('path.toggle') }}`. Le gabarit lit le signal à travers l'appel, donc se met à jour au
   changement de langue, sans tube impur ni rechargement. Une clé absente de la langue courante
   affiche le texte de référence.
4. **Langue au démarrage.** `core/i18n/startupLocale` : choix mémorisé (`aqfish.langue`, à part
   de la sauvegarde du bac) s'il est proposé, sinon la première langue proposée de
   `navigator.languages` (région ignorée : `fr-CA` → `fr`), sinon le français. L'attribut
   `lang` du document suit la langue. Seules les langues de `ACTIVE_LOCALES` se choisissent :
   le français aujourd'hui.
5. **Réglage dans « Affichage ».** Une liste « Langue » donne chaque langue par son autonyme
   (`Français`, `English`) ; l'anglais y est annoncé « (bientôt) », désactivé, jusqu'à la
   partie B.
6. **Contrôle automatique des textes en dur, à périmètre explicite.**
   `scripts/textes-en-dur.mjs` (lancé par `npm run lint`, testé par `node --test`) lit chaque
   fichier de `PERIMETRE` avec le compilateur TypeScript : dans le gabarit, aucun texte visible,
   aucun attribut textuel statique (`aria-label`, `title`, `label`…), aucune chaîne
   d'expression qui ne soit une clé ; dans le code, aucune chaîne qui ressemble à une phrase
   (deux mots, ou une lettre accentuée) ; et chaque clé citée doit exister au catalogue. La
   partie B étend `PERIMETRE` zone par zone.
7. **Textes venus de `sim/`.** Les étapes du parcours, les lignes du verdict, les niveaux et les
   noms des milieux et des espèces sont produits par la simulation (pure, sans Angular) : ils
   restent en français dans cette partie. La partie B les fera passer par des clés (la
   simulation renverra une clé et ses valeurs, l'interface traduira). Les noms scientifiques ne
   se traduisent pas.

## Partie B, premier lot (cycle 374, #1010)

- L'anglais est proposé (`ACTIVE_LOCALES = ['fr', 'en']`) : `ui/i18n/catalog-en.ts` est typé
  `Catalog` (toutes les clés, aucune de plus), contrôlé par `catalogIssues` ; « Langue » liste
  les deux autonymes, sans « (bientôt) ». Une clé encore absente d'une zone non extraite
  s'affiche en français, comme prévu au point 3 : l'interface est bilingue zone par zone.
- Textes venus de `sim/` (point 7), premier pas sans toucher à la simulation : l'interface
  associe à chaque identifiant (étape du parcours, milieu) ses clés de catalogue
  (`FIRST_TANK_STEP_KEYS`, `MILIEU_NAMES`) et un test vérifie que le français du catalogue est
  mot pour mot celui de la simulation. La simulation garde ses textes (sauvegardes, tests,
  verdict) ; les lignes du verdict et les niveaux, construits avec des valeurs, suivront.
- Les tests lisent l'interface de référence : navigateur des tests unitaires et e2e en
  français, l'anglais testé explicitement.

## Partie B, réglages et « À propos » (cycle 379, #1018)

- **Catalogue en parties.** Un catalogue qui grossit se découpe par zone : `catalog-settings-fr.ts`
  (et son miroir `catalog-settings-en.ts`) est fusionné dans `FR` (`...SETTINGS_FR`), donc
  `MessageKey` le couvre. `scripts/textes-en-dur.mjs` lit les clés de toutes les parties
  (`CATALOGUES`) : une partie nouvelle s'y ajoute.
- **Données déclaratives par identifiant.** Les catégories et réglages de la fenêtre
  (`settings-categories.ts`) ne portent plus de textes mais un identifiant (`SettingId`, déduit
  des clés `setting.<id>.name` du catalogue) ; leurs clés s'en déduisent par des fonctions
  typées (`settingKey`, `categoryKey`, `groupKey` : une clé composée absente du catalogue ne
  compile pas). Les contrôles des sections sont marqués par cet identifiant
  (`appSetting="lighting"`), non plus par leur nom affiché.
- **Recherche dans la langue de l'interface.** L'index (`buildSettingsIndex`) lit noms,
  explications et mots voisins par `I18n.t` ; il se reconstruit au changement de langue. Les
  mots voisins sont un texte du catalogue, séparés par des virgules, propres à chaque langue.
- **Lien selon la langue.** Une adresse peut contenir `{locale}` (licence CC BY-SA :
  `deed.fr`, `deed.en`), remplacé par la langue de l'interface (`aboutHref`).

## Partie B, wiki, séance d'entretien et éditeur de décor (cycle 380, #1026)

- **Troisième partie du catalogue.** `catalog-panels-fr.ts` (miroir `catalog-panels-en.ts`),
  fusionnée dans `FR` et listée dans `CATALOGUES`, couvre les textes propres à ces trois
  panneaux. Les fiches d'espèces, guides, consignes d'étapes et noms d'éléments viennent de
  `sim/` et restent en français pour l'instant : ils seront traduits avec les textes de
  `sim/` (suite de #1026).
- **Fonction pure qui compose un texte.** `decorEditorHint` reçoit la traduction (`Translate`,
  même signature que `I18n.t`) au lieu de l'injecter : elle reste testable sans Angular. Sa
  situation (plein, refus, chute, sélection de la pièce) passe en un objet (`DecorHintState`),
  ce qui retire les exceptions de qualité du fichier.
- **Ponctuation selon la langue.** Un deux-points qui suit une balise (`</strong>`) ne peut pas
  vivre dans le catalogue (valeurs sans blanc au bord) : le wiki le compose selon la langue.

## Partie B, outils du bac (cycle 381, #1030)

- **Quatrième partie du catalogue.** `catalog-tools-fr.ts` (miroir `catalog-tools-en.ts`) couvre
  la pharmacie, l'album photo, le sélecteur de nourriture, le cartel et la légende des espèces,
  le guide du débutant, l'offre de partage et le module intégrable.
- **`Translate` dans `ui/i18n/i18n.ts`.** Le type de la traduction passée aux fonctions pures
  quitte l'éditeur de décor : `showSpeciesLabel`, `legendEntries` et `shareOfferText` le
  reçoivent aussi. Le genre de l'article (« le », « la ») choisit la clé
  (`legend.show.masculine`, `legend.show.feminine`).
- **Données qui portent une clé, pas un texte.** `ALBUM_MESSAGES`, `FOOD_KIND_HINTS` et
  `EMBED_TEXTS` associent désormais une clé du catalogue ; le message de l'album est gardé par
  son identifiant (`AlbumNotice`) et traduit à l'affichage, il suit donc un changement de langue.
- **Clés du stockage.** Une chaîne `aqfish.…` (clé du stockage du navigateur) a la forme d'une
  clé du catalogue ; le contrôle des textes en dur ne l'y cherche plus.

## Partie B, sections du panneau « Réglages » (cycle 382, #1032)

- **Cinquième partie du catalogue.** `catalog-control-fr.ts` (miroir `catalog-control-en.ts`)
  accueille les sections de `ui/control-panel/`, tranche par tranche : d'abord « Bacs » et
  « Produits » (préfixes `tanks.` et `products.`), les autres sections s'y ajoutent.
- **Choix de texte par méthode, pas dans le gabarit.** Un ternaire du gabarit qui choisit un
  texte selon le mode (`mode === 'decor' ? … : …`) contient une chaîne refusée par le contrôle :
  la section « Bacs » expose des méthodes qui rendent la clé (`confirmTitleKey`,
  `confirmTextKey`, `confirmYesKey`). Les trois variantes du texte de confirmation sont des
  clés entières : l'ordre des mots change d'une langue à l'autre.
- **Noms venus de `sim/` insérés tels quels.** Mode du bac (`CARE_MODE_LABELS`), gravité d'alerte,
  milieu et contenu d'une ligne de la liste restent en français dans un texte anglais (`{mode}`,
  `{level}`) jusqu'à leur traduction (#1028).

## Partie B, sections du panneau, première moitié (cycle 385, #1036)

- **Neuf sections de plus dans `catalog-control-*.ts`** : accessibilité, soins (titre),
  journée, décor, affichage, simulation, son, sauvegarde et eau, un préfixe par section
  (`careSection.` et `decorSection.`, car `care.` et `decor.` sont déjà pris par la séance
  d'entretien et l'éditeur de décor).
- **Fonctions de libellé exportées : la traduction en paramètre.** `saveStatusText`,
  `heaterText`, `lightingText` et `lampOnText` restent des fonctions pures, testables sans
  injecteur : elles reçoivent `t: Translate` (le composant passe `I18n.t`, les tests une
  traduction française de référence).
- **Énumération selon la langue.** Le libellé du bouton « Éditer le décor » désactivé (#885)
  énumère les bacs d'`EDITABLE_ENVIRONMENTS` par `Intl.ListFormat` de la langue courante
  (« tropical et d’eau froide », « tropical and coldwater ») à partir d'une clé par milieu
  (`decorSection.tankKind.*`) : il suit toujours la liste, sans conjonction au catalogue.
- **Restent en français, venus de `sim/`** (#1028) : gestes, état et sources des soins
  (`TREATMENTS`, `treatmentStatusText`), force du courant (`CURRENT_LEVEL_LABELS`), vitesse
  (`speedLabel`), nombres à virgule (`formatTenth`). Le message d'import refusé est composé par
  l'hôte (`aquarium-host`, hors de cette tranche) autour de la raison, désormais traduite.

## Partie B, sections du panneau, seconde moitié (cycle 386, #1037)

- **Un catalogue de plus, `catalog-sections-*.ts`** (`SECTIONS_FR`, `SECTIONS_EN`, ajouté à
  `CATALOGUES` du contrôle des textes en dur) : environnement, population et fiche d'espèce,
  quarantaine, bacs et meubles, résumés des catégories sur téléphone. `catalog-control-*.ts`
  reste lisible ; préfixe `environmentSection.`, car `environment.` porte déjà les noms des
  milieux.
- **Accords portés par des clés distinctes, pas par du code.** Élision (« Nombre d’axolotls »),
  article féminin (« Ajouter une raie ») et pluriel (« 1 malade », « 2 malades ») choisissent
  une clé (`population.count.elided`, `population.add.feminine`, `quarantine.tank.sick.many`) ;
  l'anglais donne le même texte aux deux variantes quand il n'accorde pas.
- **Fonctions de libellé : la traduction en paramètre**, comme à la tranche précédente :
  `speciesCountLabel`, `speciesSliderLabel`, `speciesStepLabel`, `roomTankStatus` et
  `settingsSummaries` reçoivent `t: Translate`.
- **Lien « Produits et traitements » des messages de soin** : son titre vient de
  `GUIDE_PAGE_TITLES` (`sim/care-guide.ts`), pas du catalogue, car il est cherché dans le texte
  du message, composé en français par `sim/` (#1028) : les deux doivent rester identiques.
- **Restent en français, venus de `sim/`** (#1028) : noms d'espèces, de milieux, de meubles, de
  tailles et de formes du bassin, gestes de soin, durée de quarantaine. Les filtres, tris et
  le résumé de la population (`ui/control-panel/population-view.ts`) n'étaient pas dans cette
  tranche : ils restent à traduire (#1028).

## Partie B, hôte du bac, tableau de bord et restes de `ui/` (cycle 387, #1038)

- **Le contrôle couvre tout `ui/`.** `PERIMETRE` n'est plus une liste : `isControlled` prend
  tout fichier `.ts` de `ui/`, hors tests et hors catalogues (`ui/i18n/catalog-*.ts`). Un
  fichier nouveau est contrôlé d'office ; le cliquet zone par zone est terminé côté `ui/`.
- **Deux faux positifs du contrôle levés.** Le message d'une erreur levée (`throw new
RangeError('…')`) est un message de développeur, jamais affiché : il n'est plus lu. Un nom
  de fichier servi (`'sw.js'`) a la forme d'une clé mais n'en est pas une.
- **Un catalogue de plus, `catalog-host-*.ts`** (`HOST_FR`, `HOST_EN`) : scène 3D, refus du
  catalogue « Bacs et meubles », messages de sauvegarde et de partage, bacs de la pièce
  (`tankRoom.`), distributeur, journal, mini-courbe, moment de la journée, suivi, caméra
  libre, interface masquée, faible capacité, filtres et résumé de la population.
- **Contrôleurs de l'hôte : la traduction en second paramètre du constructeur**, par défaut
  `inject(I18n).t`, lu dans le contexte d'injection de l'hôte qui les crée
  (`RoomLayoutController`, `SaveShareController`, `TankRoomController`). Les tests des
  contrôleurs, créés hors injecteur, passent la traduction française de référence. L'hôte
  (`aquarium-host.ts`, en exception de taille) ne grossit pas : aucun port de plus.
- **Message gardé dans un signal : traduit à l'émission.** Les messages des contrôleurs
  (refus, import, partage) sont composés dans la langue du moment ; un changement de langue
  pendant qu'un message est affiché le laisse dans l'ancienne langue jusqu'au geste suivant.
  Accepté : les messages sont brefs et remplacés au prochain geste.
- **Accords par clés distinctes**, comme aux tranches précédentes : « transféré » / « transférée »
  (`tankRoom.moved.feminine`), « un » / « une » (`follow.label.feminine`), zéro, un ou
  plusieurs (`populationView.animals.none|one|many`, l'anglais dit « 0 animals »).
- **`APPROXIMATION_TEXT` (`ui/source-text`) reprend `GAME_SIMPLIFICATION` de `sim/`** : il
  reconnaît un texte composé par `sim/`, encore français, il ne l'affiche pas.
- **Restent en français, venus de `sim/`** (#1028) : noms d'espèces, de jauges et d'unités,
  raisons des refus d'import et de partage, refus des transferts et plafond de bacs, libellés
  de présentation et de filtre du journal, humeur de l'animal suivi.

## Partie B, guides de soins (cycle 388, #1046)

- **Premiers textes de `sim/` traduits en masse.** Les trois pages du wiki (« Produits et
  traitements », « Maladies », « Entretien ») ont leur catalogue, `catalog-guides-*.ts`
  (`GUIDES_FR`, `GUIDES_EN`, ajouté à `CATALOGUES` du contrôle). `sim/care-guide.ts` n'est pas
  touché : `GUIDES_FR` est son texte mot pour mot, vérifié entrée par entrée
  (`guide-texts.spec.ts`, aucune clé manquante, aucune de trop).
- **Clés déduites de l'identifiant, pas de la position.** `guides.<page>.<entrée>.name`,
  `.source` et une clé par ligne dont le suffixe est celui de son intitulé
  (`guides.label.usage` → `guides.produits.sel.usage`) ; l'entrée est l'identifiant de `sim/`
  en camelCase (`conditionneur-ammoniaque` → `conditionneurAmmoniaque`), car une clé n'a pas
  de tiret. L'intitulé est retrouvé par sa valeur française dans le catalogue : aucun texte
  français dans `ui/species-wiki/guide-texts.ts`. Une clé absente laisse le texte de `sim/`.
- **Statut de sourçage traduit en entier** (`.source`) : « Source : documentation du projet
  (Merck) » devient « Source: project documentation (Merck) ». Les références
  bibliographiques ne se traduisent pas ; les mots français qu'elles contiennent (étiquette,
  notice, koï) si. `ui/source-text` met en lien chaque mention de la documentation, française
  ou traduite (`sourceText.projectDocumentation`) : la n-ième mène toujours au n-ième
  document cité par `sim/`.
- **Titres des pages traduits partout sauf dans le lien des messages de soin.** Wiki, pharmacie
  et bouton « Wiki » des alertes lisent `guides.title.<page>` ; le lien « Produits et
  traitements » des messages de soin (`treatment-notice`) garde `GUIDE_PAGE_TITLES` de `sim/`,
  car il est cherché dans le texte composé en français par `sim/` (cycle 386).
- **Taille.** 164 textes, au-delà des ≈ 150 prévus : « Entretien » (12 textes) est gardé dans
  cette tranche plutôt que d'ajouter un repli par page ; la PR dépasse la taille indicative
  par ses seuls catalogues (données).

## Partie B, traitements (cycle 389, #1048)

- **Un catalogue de plus, `catalog-treatments-*.ts`** (`TREATMENTS_FR`, `TREATMENTS_EN`, ajouté
  à `CATALOGUES`) : boutons, noms accessibles, sources complète et courte de chaque traitement
  (`treatments.<traitement>.<champ>`), niveaux de preuve, ligne des sources, état du
  traitement et rappel de dose, avis d'eau traitée. `sim/treatment.ts` n'est pas touché ;
  `treatment-texts.spec.ts` vérifie que le français du catalogue compose mot pour mot les
  phrases de `sim/treatment-text.ts` (chaque traitement, plusieurs relevés, chaque espèce et
  produit pour l'avis).
- **Fonctions pures dans `ui/treatment-texts/`**, la traduction en premier paramètre :
  `treatmentSourceLabel`, `treatmentSourcesText`, `treatmentStatusLine`,
  `treatedWaterText`. Les sections « Soins » et « Quarantaine », l'infobulle des gestes
  (`treatmentTitle`) et les deux avis d'ajout (population, transfert à l'épuisette) les
  appellent ; les gabarits lisent les clés par méthode (`buttonKey`, `ariaKey`).
- **Le relevé porte les doses.** `TreatmentReadout` gagne `salt` et `medication` (au dixième,
  `null` si le produit n'agit pas) : l'interface compose les produits dans sa langue au lieu
  de lire `products`, phrase française gardée pour le tableau de bord. Le séparateur (espace
  avant le point-virgule en français, pas en anglais) et le pluriel du niveau de preuve sont
  des clés (`treatments.sources.join`, `treatments.evidence.<niveau>.one|many`).
- **Restent en français, venus de `sim/`** (#1028) : messages des gestes (accepté, refusé),
  effets secondaires de l'infobulle (`sideEffectWarning`), alerte « Traitement en cours » du
  tableau de bord et conseil de la pharmacie (`dashboardAlerts`), nom de l'espèce dans l'avis
  d'eau traitée, nombres à virgule (`tenthText`).

## Partie B, alertes du tableau de bord et entretien (cycle 392, #1051)

- **Textes décrits par la simulation.** Une alerte (`DashboardAlert`) porte, en plus de son
  message, sa cause et son action en français, leurs descriptions (`texts`) : une clé de
  `sim/alert-text.ts` (`ALERT_TEXTS`) et ses valeurs (nombre, texte déjà composé ou autre texte
  décrit, composé à son tour). `sim/` compose son français à partir de ces descriptions
  (`composeAlertText`, même `formatMessage` que l'interface) : le texte français ne change pas
  (tests de `dashboard-alerts.spec.ts` inchangés, empreintes intactes) et aucune branche de
  la simulation n'est recopiée dans `ui/`. Les causes et actions qui en incluent d'autres
  (« Changer l'eau (30 % renouvelés) », animaux touchés puis stade grave, listes) sont des
  textes décrits imbriqués ; une liste se lie deux à deux par une clé (`join.comma`,
  `join.semicolon`), car une valeur du catalogue n'a pas de blanc au bord.
- **Un catalogue de plus, `catalog-alerts-*.ts`** (`ALERTS_FR`, `ALERTS_EN`, ajouté à
  `CATALOGUES`) : `alerts.<clé de ALERT_TEXTS>` (le type `alerts.${AlertTextKey}` doit être une
  `MessageKey` : une clé oubliée ne compile pas), gravités, annonce aux lecteurs d'écran, tâches
  et échéances du calendrier d'entretien (`maintenance.*`, déduites de la tâche, du retard et
  du nombre de jours : `sim/maintenance.ts` n'est pas touché).
- **Fonctions pures dans `ui/dashboard-texts/`**, la traduction en premier paramètre :
  `alertTextIn`, `severityLabel`, `animalCountLabel`, `alertsAnnouncementText`,
  `maintenanceTaskLabel`, `maintenanceItemText`, `maintenanceSummaryText`. Le bandeau
  d'alertes, le calendrier déplié, la liste des bacs (gravité) et le message d'alerte de la
  pharmacie les appellent. `dashboard-texts.spec.ts` vérifie le français clé par clé, que les
  scénarios atteignent chaque texte décrit, la composition mot pour mot de plus de cent alertes
  et l'absence de français du catalogue en anglais.
- **Restent en français, venus de `sim/`** (#1028) : noms d'espèces et raisons des mélanges
  déconseillés, nombres à virgule (`formatTenth`, `tenthText`), conseil de la pharmacie
  (`sim/pharmacy.ts`), animaux concernés d'une alerte (`sim/alert-animals.ts`), libellés de
  la synthèse de santé et points du bilan.

## Partie B, aide au débutant et bilan du bac (cycle 393, #1052)

- **Un catalogue de plus, `catalog-help-*.ts`** (`HELP_FR`, `HELP_EN`, ajouté à `CATALOGUES`) :
  explications « Pourquoi ? » (`help.why.<sujet>.title`, un paragraphe par clé `.p1`…,
  `.source`), étapes du « Guide du débutant » (`help.step.<étape>.title`, `.text`, `.inGame`,
  `.source`), mention `help.approximation`, et textes du bilan (`review.<clé>`). Sujet et étape
  sont l'identifiant de `sim/` en camelCase (`eau-trouble` → `eauTrouble`), comme les guides
  du wiki ; `sim/beginner-help.ts` n'est pas touché.
- **Bilan décrit par la simulation, comme les alertes.** Les points du bilan
  (`sim/bilan.ts`) sont construits à partir de textes décrits (`sim/review-text.ts`,
  `REVIEW_TEXTS`) dont la simulation compose son français ; `describedTankReview` et
  `describedWorldReview` les gardent (`DescribedReviewPoint.texts`), `tankReview` et
  `worldReview` rendent les mêmes objets qu'avant (tests de `bilan.spec.ts` inchangés). La
  composition générique (clé, valeurs, textes imbriqués) est sortie dans
  `sim/described-text.ts`, que `sim/alert-text.ts` réutilise. Le type `review.${ReviewTextKey}`
  doit être une `MessageKey` : une clé oubliée ne compile pas.
- **Fonctions pures dans `ui/help-texts/`**, la traduction en premier paramètre :
  `whyTopicView`, `whyTopicTitle`, `guideStepView`, `reviewTextIn`, `reviewPointView`. Le
  guide du débutant, le bouton « Pourquoi ? » des alertes et le bilan déplié les appellent.
- **Parcours « Mon premier aquarium »** (`sim/first-tank-path.ts`) : ses textes affichés passaient
  déjà par `path.step.*` (#1010) ; seuls restent les messages de relecture d'une sauvegarde, qui
  relèvent des refus d'import.
- **Restent en français, venus de `sim/`** (#1028) : dans le bilan, noms d'espèces, raisons des
  mélanges, libellé et plages de dureté, nombres à virgule.

## Partie B, verdict « avant d'acheter » et trois mois en accéléré (cycle 394, #1053)

- **Lignes décrites par la simulation, comme les alertes et le bilan.** Une ligne du verdict
  (`PurchaseLine`) porte, en plus de son sujet, de sa raison et de sa source en français, leurs
  descriptions (`texts`) : une clé de `sim/purchase-text.ts` (`PURCHASE_TEXTS`) et ses valeurs.
  `purchaseLine` compose le français à partir de ces descriptions : les textes ne changent pas
  (comparés ligne à ligne avec `main` sur près de 9 000 lignes, empreintes intactes). La raison
  d'un verdict par paire (`reasonText`, `CAUSE_TEXT` de `sim/verdict-matrix.ts`) est décrite de
  même (`describedReason`) ; la matrice de `docs/ESPECES.md` ne change pas.
- **Données qui portent une clé.** Le matériel et le « pourquoi » de la difficulté de chaque
  milieu (`ENVIRONMENT_CARE`, `COMMON_EQUIPMENT`) sont des clés de `PURCHASE_TEXTS`.
- **Un catalogue de plus, `catalog-purchase-*.ts`** (`PURCHASE_FR`, `PURCHASE_EN`, ajouté à
  `CATALOGUES`) : `purchase.<clé de PURCHASE_TEXTS>` et les niveaux (`purchase.level.<niveau>`).
- **Références insérées telles quelles** (`purchase.reference`) : seule la mention
  « documentation du projet » y est traduite (`sourceText.projectDocumentation`) ; noms de
  sources, de produits, notes entre parenthèses des fiches restent tels quels.
- **Fonctions pures dans `ui/purchase-texts/`**, la traduction en premier paramètre :
  `purchaseTextIn`, `purchaseLineView`, `purchaseLevelLabel`. Les lignes de cartel
  (`app-purchase-lines`), les verdicts d'ensemble du panneau et des trois mois les appellent ;
  le panneau intégrable (ADR 0211) en hérite. Le deux-points après le sujet en gras suit la
  langue, comme dans le wiki.
- **Textes que les données n'atteignent pas** (périodes en jours, durée de vie d'une seule
  valeur, causes « vitesse » et « nageoires » dans le verdict par paire) : gardés, leur français
  vérifié clé par clé.
- **Restent en français, venus de `sim/`** (#1028) : noms d'espèces et de plantes, raison du
  volume minimal et règles de besoin de la capacité (`sim/tank-capacity.ts`), noms des milieux
  de la liste du panneau (`sim/environment.ts`), nombres à virgule (`frenchNumber`).

## Partie B, séance d'entretien, journal et capacité du bac (cycle 395, #1054)

- **Trois recueils de textes décrits, comme les alertes et le bilan.** `sim/care-session-text.ts`
  (`CARE_TEXTS` : titre et « pourquoi » des étapes, consignes des vitres, du siphon, de l'eau
  neuve et de la taille, avertissements du seau), `sim/journal-text.ts` (`JOURNAL_TEXTS` :
  filtres, présentations, journal vide, en-têtes « Par jour », texte de chaque entrée, maladies,
  alertes suivies, traitements, saisons) et `sim/capacity-text.ts` (`CAPACITY_TEXTS` : raison du
  verdict d'ajout, ligne d'occupation, alerte d'un bac trop plein). Chaque fonction de `sim/` qui
  rendait une phrase garde sa signature et la compose désormais à partir de sa version décrite
  (`describedGlassHint`, `describedJournalEntry`, `describedCapacityLine`…) : les textes français
  ne changent pas (tests de `sim/` inchangés, empreintes intactes). Les constantes de libellés
  (`CARE_SESSION_TEXT`, `JOURNAL_FILTER_LABELS`, `JOURNAL_ALERT_LABELS`, `JOURNAL_VIEW_LABELS`…)
  lisent leur recueil.
- **Les objets lus par l'interface portent le texte décrit** : `JournalLine.texts`,
  `CapacityVerdict.texts`, `CapacityLimits.reasonTexts`, `CapacityShown.texts` (ligne, alerte,
  raisons de refus). Les comparaisons d'objets des tests du journal retirent `texts` après avoir
  vérifié qu'il compose le même français (`plainLines`).
- **Un catalogue de plus, `catalog-tank-*.ts`** (`TANK_FR`, `TANK_EN`, ajouté à `CATALOGUES`) :
  `careText.<clé>`, `journalText.<clé>`, `capacityText.<clé>`, 116 textes. Fonctions pures dans
  `ui/tank-texts/`, la traduction en premier paramètre ; la séance, le panneau du journal, la
  section « Population », le bilan (ligne d'occupation) et le message d'import (alerte de
  capacité) les appellent.
- **`sim/decor.ts` n'a aucun texte affiché** : ses chaînes sont des refus de lecture d'une
  sauvegarde, qui relèvent des refus d'import (hors de cette tranche).
- **Restent en français, venus de `sim/`** (#1028) : noms d'espèces (journal, capacité), noms
  courts et références des sources de la capacité (sauf « approximation de jeu » et
  « Wikipédia »), nombres à virgule (`frenchNumber`, écart de température du seau), règles de
  besoin insérées dans le verdict « avant d'acheter » (`needRule().text`, `texts` disponible),
  consigne et eaux de rinçage du filtre (`sim/filter-rinse.ts`), bilan de reproduction du
  journal.

## Partie B, pharmacie, nourritures, partage et sauvegarde de la pièce (cycle 399, #1055)

- **Deux recueils de textes décrits de plus.** `sim/pharmacy-text.ts` (`PHARMACY_TEXTS` : états,
  nom, usage et emplacement des produits, conseils) et `sim/save-refusal-text.ts`
  (`SAVE_REFUSAL_TEXTS` : raisons des refus d'une sauvegarde et d'un lien). `PHARMACY_INFO` et
  `PHARMACY_STATUS_LABELS` lisent leur recueil ; `PharmacyAdvice.texts` décrit le conseil, dont
  `text` reste le français composé. Les noms des types de nourriture et leurs cartels
  (`sim/food-kind-catalog.ts`) sont associés à leur identifiant, sans changer `sim/`.
- **Refus décrits (`SaveRefusal`)** : un refus garde sa raison française (`error`) et gagne sa
  description (`texts`) quand elle est décrite (texte, taille, JSON, format, version, fragment,
  codage, plafond d'animaux) ; `ShareOutcome` « fichier » aussi. Les diagnostics d'un champ
  précis d'un fichier retouché à la main (`nextTankId doit être…`, `placement.x…`) et ceux de
  `sim/save.ts` nomment des champs JSON : ils n'ont pas de description et s'affichent tels quels
  (`refusalTextIn`), comme le refus de décompression (`core/share-codec`).
- **L'action d'une alerte sans produit** (« Aucun produit pour cette alerte : … ») est insérée
  par la simulation en français ; l'interface la recompose depuis le texte décrit de l'alerte
  (`alertTextIn`), sans majuscule initiale (`lowerFirst`).
- **Un catalogue de plus, `catalog-content-*.ts`** (`CONTENT_FR`, `CONTENT_EN`, ajouté à
  `CATALOGUES`) : `pharmacyText.<clé>`, `foodText.family.<famille>`,
  `foodText.kind.<type>.label|cartel` (type en camelCase, `FOOD_NAMES`), `refusalText.<clé>`,
  79 textes. Fonctions pures dans `ui/content-texts/`, la traduction en premier paramètre ; la
  pharmacie, le sélecteur de nourriture et les messages de sauvegarde et de partage
  (`SaveShareController`) les appellent. Le « ; » entre usage et emplacement d'un produit suit la
  langue (`pharmacy.useWhere`).
- **Restent en français, venus de `sim/`** (#1028) : effets secondaires des produits
  (`sim/side-effects.ts`), kits et résultats des tests de l'eau (`sim/water-test.ts`), conseil de
  nourrissage (`sim/feeding-advice.ts`, qui lit `FOOD_KIND_LABELS`), valeur du schéma inconnu
  (`describe`, « absente », guillemets « »).

## Partie B, fiche des espèces (cycle 400, #1068)

- **Fiche recomposée par l'interface, sans recueil dans `sim/`.** `sim/species-sheet.ts` (en
  exception de taille) n'est pas touché : `ui/sheet-texts/` relit les données de la fiche
  (`speciesSheet`, `SPECIES_BEHAVIOR_TEXT`, `SEMI_TERRESTRIAL_NEEDS`, `COMPOUND_THRESHOLDS`) et
  compose intitulés, valeurs, statuts et mises en garde avec les clés `sheetText.*`
  (`sheetRowsIn`, `detailRowsIn`, `sheetNotesIn`, la traduction en premier paramètre). En
  français, les lignes sont égales objet pour objet à `sheetRows`, `detailRows` et `sheetNotes`
  pour chaque espèce (`sheet-texts.spec.ts`) : aucune branche ne peut diverger sans faire
  échouer le test.
- **Mises en garde numérotées par espèce** (`sheetText.note.<espèce>.<n>`, dans l'ordre de la
  fiche), sauf celle du milieu des amphibiens semi-terrestres, composée avec ses volumes
  (`sheetText.note.milieu`). Une clé absente laisse le texte de `sim/` ; le test vérifie
  qu'aucune n'y retombe.
- **Séparateur décimal selon la langue** (`sheetText.decimal`, `sheetNumber`) : « 37,9 L » en
  français, « 37.9 L » en anglais, pour les valeurs de la fiche seulement.
- **Un catalogue de plus, `catalog-sheet-*.ts`** (`SHEET_FR`, `SHEET_EN`, ajouté à
  `CATALOGUES`), 79 textes ; le wiki (lignes, fiche complète, mises en garde) et la fiche du
  panneau « Population » l'utilisent.
- **Restent en français, venus de `sim/`** (#1028) : références des sources (sauf
  « documentation du projet »), noms d'espèces de « À éviter avec », statut légal et sa
  confiance (`sim/species-legal.ts`), ligne du cartel (`sim/species-wiki.ts`), comparaison avec
  l'eau du bac et alimentation (`sim/species-care.ts`), âge et durée de vie moyenne
  (`sim/aging-text.ts`).

## Partie B, noms des espèces et cartel du wiki (cycle 401, #1069)

- **Noms recomposés par l'interface** (`ui/species-texts/`) : `speciesNameIn` lit
  `speciesText.name.<espèce>` ; `catalogIn` (tuiles du panneau « Population » et titre de sa
  fiche), `wikiListsIn` (listes du wiki) et `cohabitationIn` (« À éviter », « Ensemble »,
  autres milieux) remplacent le nom de `sim/` par le nom traduit. En français, chaque résultat
  est égal objet pour objet à celui de `sim/` (`species-texts.spec.ts`).
- **Recherche du wiki aussi par le nom traduit** : `wikiListsIn` garde une espèce trouvée par
  ses noms de `sim/` (`matchesWikiSearch`) ou par son nom traduit (`searchKey`) ; « goldfish »
  et « poisson rouge » trouvent tous deux le poisson rouge en anglais.
- **Cartel composé en une phrase par cas** (`speciesText.cartel.group`, `.alone`), les valeurs
  venant des lignes traduites de la fiche (`sheetRowsIn`) ; « peut vivre seul » est décidé par
  la donnée (`minGroup ≤ 1`), plus par la comparaison au texte affiché.
- **Un catalogue de plus, `catalog-species-*.ts`** (`SPECIES_FR`, `SPECIES_EN`, ajouté à
  `CATALOGUES`), 31 textes. Noms anglais courants en aquariophilie ; noms scientifiques tels
  quels.
- **Non traduits ici** : noms des variantes (`Koï kohaku`, `Guppy mâle`…), jamais affichés ;
  messages d'erreur de validation de `sim/species.ts` (développeur). **Restent en français**
  (#1028) : nom d'espèce du cartel d'un animal dans la scène, de « Avant d'acheter », de l'âge
  et de la reproduction (autres fichiers de `sim/`), libellés accordés `SPECIES_LABELS` (« À
  éviter avec », compteurs), ligne d'alimentation du cartel ; les raisons de la cohabitation
  sont traduites depuis #1070.

## Partie B, statut légal et soins des espèces (cycle 402, #1070)

- **Deux fichiers de `sim/`** : `species-legal.ts` (régime, précision, prudence « DDPP »,
  confiance) et `species-care.ts` (alimentation, zone de repas, raisons de la cohabitation,
  comparaison avec l'eau du bac). Compte des textes affichés : 122 clés, dont 29 pluriels
  d'espèces, 29 nourritures et 16 précisions légales distinctes (les 119 chaînes mesurées par
  Planif comptaient aussi les références, non traduites).
- **Textes partagés retrouvés par leur français** (`ui/care-texts/catalog-text.ts`) : une
  précision légale ou une fréquence de repas commune à plusieurs espèces a une seule clé
  (`legalText.note.*`, `careText.frequency.*`), retrouvée par l'égalité de son texte français
  avec celui de `sim/` ; un texte sans clé reste en français (rien ne disparaît) et un test
  exige une clé pour chaque texte du jeu. La nourriture, propre à chaque espèce, a une clé par
  espèce (`careText.foods.<espèce>`).
- **Pluriels des espèces en catalogue** (`careText.plural.<espèce>`) pour les raisons
  « prédateur » ; l'accord « plus petits / plus petites » est une clé distincte.
- **Comparaison avec le bac recomposée** (`tankComparisonIn`) : lignes et verdicts de
  `tankComparison`, textes, nombres (séparateur de la langue) et noms de plage traduits ;
  `rangeLabel` devient un texte libre dans la vue (`TankComparisonView`).
- **Consommateurs** : fiche du wiki (statut légal et sa confiance via `sheetRowsIn`,
  comparaison, alimentation, raisons et statut de la cohabitation via `wikiCareIn`). Le bilan
  du bac (`sim/bilan.ts`) garde les textes de `tankComparison` : sa tranche le traitera.
- **Un catalogue de plus, `catalog-care-*.ts`** (`CARE_FR`, `CARE_EN`, ajouté à
  `CATALOGUES`). Restent tels quels : références, organismes (DDPP, CITES, OATA), noms
  scientifiques ; « À éviter avec » garde les libellés de `SPECIES_LABELS` (#1028).

## Partie B, libellés d'espèces, mélanges et noms de plantes (cycle 403, #1071)

Tranche 11 de #1028 : `sim/species-catalog.ts`, `sim/plant-species-data.ts`,
`sim/species-ecology.ts`. Textes affichés recomptés : 78 (29 singuliers et 29 pluriels de
`SPECIES_LABELS`, 3 raisons et la phrase de `mixWarningText`, 16 noms de plantes) ;
`species-ecology.ts` n'affiche que des références de sources (adresses et précisions entre
parenthèses), qui restent telles quelles.

- **Libellés recomposés** (`ui/catalog-texts/catalog-texts.ts`, `speciesLabelsIn`) : singulier
  par `catalogText.singular.<espèce>`, pluriel par les clés déjà là (`careText.plural.*`, une
  seule clé par pluriel) ; le genre reste celui de `sim/` et ne sert qu'à choisir une clé.
- **Mélange déconseillé** (`mixWarningTextIn`) : phrase et raisons par clés
  (`catalogText.mix.*`), pluriels traduits en paramètres.
- **Noms de plantes** (`plantNameIn`) : clé `catalogText.plant.<identifiant en camelCase>`
  (`anubias-nana` → `anubiasNana`, une clé ne peut pas porter de tiret).
- **Consommateurs** : panneau « Population » (noms accessibles des boutons, du champ et du
  curseur, mélanges déconseillés, `catalogIn` qui traduit aussi `labels`), légende des espèces,
  suivi de la caméra, transferts entre bacs, eau traitée, « À éviter avec » de la fiche, verdict
  « avant d'acheter » (noms des espèces et des plantes).
- **Un catalogue de plus, `catalog-labels-*.ts`** (`LABELS_FR`, `LABELS_EN`, ajouté à
  `CATALOGUES`). Restent en français : la ligne de cartel des plantes de l'éditeur de décor
  (`sim/plant-cartel.ts`) et les textes de `sim/` qui composent eux-mêmes un libellé (tranches
  suivantes de #1028).

## Partie B, problèmes d'une sauvegarde refusée (cycle 406, #1081)

- **Diagnostics de champ décrits** (`sim/save-problem-text.ts`, `SAVE_PROBLEM_TEXTS`) : les
  règles de `sim/save-schema.ts` (`Rule`, `field`, `readList`) portent un problème décrit
  (`SaveProblem`, clé et valeurs) ou, pour un module pas encore traité, un texte français inséré
  tel quel. Les noms de champ JSON (`seed`, `nextTankId`, `placement.x`…), d'environnement et de
  lieu sont des valeurs insérées, jamais traduites : ce sont des diagnostics pour qui retouche un
  fichier.
- **La liste des problèmes est un texte décrit** (`problemList`) : les cinq premiers joints deux
  à deux (`problems.join`, espace avant le point-virgule en français, aucune en anglais), puis
  « … ». Le refus garde donc un seul `texts`, composé par `refusalTextIn` comme les raisons de
  la tranche 7 ; les clés des problèmes sont dans le même espace `refusalText.*`
  (`SaveRefusalKey`), catalogues `catalog-save-fr.ts` / `catalog-save-en.ts`.
- **Le français ne change pas** : chaque message se compose mot pour mot comme avant
  (`describedValue` rend ce que rendait `describe`), les tests existants des sauvegardes le
  vérifient ; les erreurs levées à l'écriture composent leur français (`frenchProblem`).
- **Traités** : `save.ts`, `room-save.ts`, `save-schema.ts`, `save-settings.ts`,
  `save-bubble-nest.ts`, `save-exuviae.ts`. **Laissés en français** (insérés tels quels) :
  `save-animals.ts` (poissons, corps, granulés, œufs) et les lecteurs d'états d'autres modules
  (eau, journal, entretien, distributeur, parcours, pièce, décor) : #1088 et #1082.

## Partie B, gestes de soin contre les points blancs (cycle 407, #1082)

- **Messages décrits** (`sim/treatment-gesture-text.ts`, `TREATMENT_GESTURE_TEXTS`) : refus,
  doses acceptées et mises en garde de `applyTreatmentInPlace` portent `texts` (et
  `warningTexts`) en plus de `message` et `warning`, qui restent leur français mot pour mot
  (tests existants des traitements, du velours, des champignons, de l'hydropisie et du charbon).
  Les mises en garde reprises d'autres modules (`FUNGUS_WRONG_TREATMENT`,
  `DROPSY_WRONG_TREATMENT`, `CARBON_TREATMENT_WARNING`) sont des clés du même recueil, dont le
  français est la constante elle-même.
- **Espèces traduites** : une liste d'espèces est décrite par des clés `plural.<espèce>`, que
  l'interface compose avec `careText.plural.<espèce>` (`treatmentGestureTextIn`) ; les nombres
  à virgule restent insérés tels quels, comme dans les états du traitement (#1048).
- **Affichage** : `TreatmentNotice` (sim) porte la description facultative ; le composant
  `app-treatment-notice` la compose dans la langue courante à l'affichage, sinon montre le texte
  tel quel (conditionneur, charbon, régulateur de pH, amorce : encore français). Le lien
  « Produits et traitements » est cherché dans la langue de l'interface (guillemets anglais “ ”
  en anglais), puis en français.
- **Catalogues** : `catalog-gestures-fr.ts` / `catalog-gestures-en.ts` (`GESTURES_FR`,
  `GESTURES_EN`), ajoutés à `CATALOGUES` du contrôle des textes en dur.
- **Laissés** : `treatment-text.ts` n'affiche plus rien de lui-même (l'interface compose déjà
  ses textes, #1048) ; `tank-capacity.ts` (`capacity-text.ts`, #1054) et `verdict-matrix.ts`
  (`describedReason`, reste une table de documentation) sont déjà décrits. Non examinés à ce
  cycle, pour une issue de suite : `decor.ts` (diagnostics d'une sauvegarde), `first-tank-path.ts`,
  `maintenance.ts`, `tank-transfer.ts`, `water-dashboard.ts`, `health-summary.ts`, `water.ts`, et
  les messages des autres produits du panneau « Soins » (conditionneur, charbon, pH, amorce).

## Partie B, aide-mémoire des commandes (cycle 410, #1092)

- **`core/commands` ne porte plus de texte.** La déclaration unique des commandes (ADR 0020)
  garde touches, groupes et gestes, mais par identifiants : `CommandGroupId`, `KeyCommandId`,
  `GestureId` (libellé du geste) et `GestureEffect` (effet, déduit du réglage de la caméra
  orbitale : un bouton inversé change l'effet, pas un texte). Les touches affichées (`L`, `?`)
  restent dans `core/` : elles ne se traduisent pas.
- **Tables typées côté interface.** `ui/commands-help/command-texts.ts` associe à chaque
  identifiant une clé de la partie `catalog-commands-*.ts` (`Record<identifiant, clé>` : un
  identifiant nouveau sans clé ne compile pas). L'aide-mémoire (`helpBlocks`) et les noms
  accessibles de la barre des vues lisent ces tables ; les textes français sont ceux de
  `core/commands`, mot pour mot.
- **Longueur des lignes dans chaque langue.** La limite d'une ligne du panneau (38 caractères
  pour l'effet d'une touche, #79) est vérifiée en français et en anglais ; la caméra libre cite
  ZQSD en français, WASD en anglais (les deux sont reconnues).

## Partie B, âge, conseil de nourrissage et effets secondaires (cycle 413, #1093)

- **Trois fichiers de `sim/` composent leur français par clés** : `aging-text.ts`
  (`AGING_TEXTS`), `feeding-advice.ts` (`FEEDING_TEXTS`) et `side-effects.ts`
  (`SIDE_EFFECT_TEXTS`). Les fonctions françaises (`ageText`, `ageRows`, `lifespanText`,
  `eldestText`, `feedingLine`, `sideEffectText`, `sideEffectWarning`) gardent leur signature et
  leur texte mot pour mot (tests de `sim/` inchangés, empreintes intactes) ; elles composent la
  version décrite (`describedAge`, `describedAgeSpan`, `describedLifespan`,
  `describedSideEffectWarning`) ou les données (`feedingAdvice` : deux types de nourriture et une
  fréquence). Un effet secondaire déclare des clés (`effect`, `source`), plus de texte.
- **Accord qui diffère d'une langue à l'autre : une clé de plus.** « 1,5 an » est singulier en
  français, « 1.5 years » pluriel en anglais : la durée de vie moyenne a trois clés
  (`lifespan.one`, `lifespan.underTwo`, `lifespan.many`), choisies par la valeur ; chaque
  langue y met son accord. Les nombres insérés prennent le séparateur décimal de la langue
  (`sheetNumber`), la virgule en français.
- **Un catalogue de plus, `catalog-advice-*.ts`** (`ADVICE_FR`, `ADVICE_EN`, ajouté à
  `CATALOGUES`) : `agingText.<clé>`, `feedingText.<clé>`, `sideEffectText.<clé>`, 29 textes.
  Fonctions pures dans `ui/advice-texts/`, la traduction en premier paramètre :
  `ageRowsIn`, `eldestTextIn`, `feedingLineIn` (noms des nourritures de `foodText.kind.*`),
  `sideEffectWarningIn`. Consommateurs : fiche du wiki (âge, alimentation), fiche du panneau
  « Population » (âge), pharmacie et infobulle des gestes de soin (effets secondaires), ligne
  du doyen du bilan (`TankRecordsController`, la traduction en second paramètre du
  constructeur, comme les autres contrôleurs de l'hôte ; composée à chaque relevé, elle suit un
  changement de langue au relevé suivant).

## Partie B, équipement du bac et noms des milieux (cycle 414, #1101)

- **Textes de l'équipement par clé.** Force du courant (`water.currentLevel.<force>`), nom des
  kits de test de l'eau (`pharmacy.kit.<kit>`) et avis sur la durée d'éclairage
  (`status.lampAdvice`, `status.lampAdvice.<avis>`) : `ui/equipment-texts/` associe à chaque
  identifiant de `sim/` sa clé (`currentLevelKey`, `waterKitKey`) et compose l'avis de la
  lampe (`lampAdviceText`). Le français du catalogue est celui de `CURRENT_LEVEL_LABELS`,
  `WATER_KIT_INFO` et `lampReadout(…).text` mot pour mot (test) ; la simulation garde ses
  textes, que l'interface n'affiche plus.
- **Nom d'un milieu par la clé `environment.<id>`.** `environmentName` de
  `ui/control-panel/panel-views.ts` reçoit la traduction (sections « Milieu », « Pièce » et
  résumé des réglages sur téléphone), comme le sélecteur de « Avant d'acheter ». Les noms
  venus de `sim/tank-list.ts` (liste des bacs) restent à traduire.

## Partie B, jauges de l'eau et résumé de santé (cycle 415, #1091, #1105)

- **Traités par l'interface, la simulation inchangée.** `ui/gauge-texts/` recompose dans la
  langue de l'interface les objets que préparent `sim/water-dashboard.ts` (`dashboardGauges` :
  nom court et complet, valeur, libellé du niveau, texte lu), `sim/water-quality.ts`
  (`WATER_QUALITY_LABELS`) et `sim/health-summary.ts` (`healthItems`) : `gaugeIn`,
  `waterQualityLabelIn`, `healthItemsIn`. Niveaux, remplissages, tendances et comptes viennent
  toujours de la simulation ; en français, l'objet recomposé est égal à celui de la simulation
  (`gauge-texts.spec.ts`), qui garde ses textes (tests, empreintes intactes).
- **Nombres et unités.** Les valeurs prennent le séparateur décimal de la langue
  (`sheetText.decimal` : « 25,0 », « 25.0 ») ; le pourcentage s'écrit « 92 % » en français,
  « 92% » en anglais (`healthText.percent`). Unités courtes (°C, mg/L) et formules chimiques ne
  se traduisent pas ; les unités lues, si (« milligrammes par litre », « milligrams per litre »).
  La courbe sur 24 h (`water-history-chart.ts`) lit les mêmes fonctions.
- **Catalogue `catalog-gauges-*.ts`** (`GAUGES_FR`, `GAUGES_EN`, ajouté à `CATALOGUES`) :
  `gaugeText.<clé>` et `healthText.<clé>`, 40 textes.
- **Détecteur de l'e2e anglais** (`e2e/outils-francais.ts`) : « bonne », « mauvaise », « faim »,
  « malades » sont des mots français ; « Bon » et « Critique », qui existent aussi en anglais, ne
  sont repérés que seuls sur leur ligne (`FRENCH_LINES`), comme le tableau de bord les affiche.
  Le mot « faim » a fait apparaître le détail de la liste des bacs (« 24 animaux · 288 L · faim
  50 % », `sim/tank-list.ts`) : lacune ajoutée à `KNOWN_GAPS` pour #1110.
- **Laissé** : `sim/water.ts` n'affiche rien de lui-même (erreurs de programmation et
  diagnostics de sauvegarde `eau : …`, insérés tels quels comme ceux des autres lecteurs d'état,
  voir #1081). Saison du bassin (`sim/pond-season.ts`, bandeau du haut au bassin) et vitesse
  (`speedLabel`) : hors périmètre, à examiner avec #1102.

## Partie B, produits du panneau « Soins » et transfert refusé (cycle 417, #1102)

- **Produits décrits comme les traitements.** Conditionneur, charbon actif, régulateur de pH et
  amorce de bactéries composent leurs messages depuis `sim/care-product-text.ts`
  (`CARE_PRODUCT_TEXTS`) : leurs résultats portent `texts` (et `warningTexts`) en plus de
  `message` et `warning`, qui restent leur français mot pour mot. Le recueil fait partie de
  `TREATMENT_GESTURE_TEXTS` (clés `treatmentGesture.*`, catalogues `catalog-gestures-*.ts`) :
  `app-treatment-notice` compose déjà ces descriptions, tous les gestes du panneau sont donc
  traduits. Recueil à part, sans autre import que `described-text` : les modules de l'eau le
  lisent sans cycle d'import (voir `docs/PIEGES.md`). Le pH s'insère décrit (`ph.value`,
  « 6,9 » / « 6.9 »).
- **Transfert refusé décrit** (`sim/transfer-text.ts`, `TRANSFER_TEXTS`) : `transferFish` refusé
  porte `texts` ; `transferMessage` compose son français depuis `describedTransferMessage`.
  Espèces par `plural.<espèce>` (lu dans `careText.plural.*`), milieux par
  `environment.<milieu>` (lu dans `environment.*`), température au dixième décrite
  (`decimal`). Catalogues `catalog-transfer-*.ts` (`TRANSFER_FR`, `TRANSFER_EN`), ajoutés à
  `CATALOGUES` ; composition par `transferTextIn` (`ui/transfer-texts/`).
- **Examinés et laissés** : `sim/decor.ts`, `sim/first-tank-path.ts` et `sim/maintenance.ts`
  n'affichent d'eux-mêmes que des diagnostics de sauvegarde nommant des champs JSON, insérés tels
  quels (#1081) ; les étapes du parcours et les tâches d'entretien sont déjà composées par
  l'interface depuis leurs identifiants (#1010, #1051). Restent en français, pour une issue de
  suite : les messages de la quarantaine (`sim/quarantine.ts` : soin et amorce d'un bac posé,
  refus, rappel d'acclimatation), les avertissements d'ajout (`addWarningText`) joints au message
  d'un transfert réussi, et les noms par défaut des bacs.

## Partie B, quarantaine et avertissements d'ajout (cycle 420, #1113)

- **Quarantaine décrite** (`sim/quarantine-text.ts`, `QUARANTINE_TEXTS`) : refus d'un soin ou
  d'une amorce dans un bac posé (bac introuvable, traitement inconnu, mode décor), cadre
  « « nom » : message », rappel d'acclimatation et durée conseillée. `treatTank` et
  `doseTankStarter` refusés portent `texts` (`TankCareRefusal`) : refus propre à la quarantaine
  (`quarantine`) ou refus du geste (`gesture`, ses `texts` existants, #1082, #1102).
  `QUARANTINE_DURATION_TEXT` et `QUARANTINE_ACCLIMATION_REMINDER` restent exportés, lus dans
  le recueil. Recueil sans autre import que `described-text` et `treatment-gesture-text`.
- **Avertissements d'ajout** (`sim/add-warnings.ts`, `ADD_WARNING_TEXTS`) : l'avertissement est
  déjà une donnée (`AddWarning`) ; `composeAddWarning` l'écrit dans une langue donnée (phrases,
  libellés d'espèces, raisons d'un mélange). Le genre choisit la clé (`group.feminine`…), le
  pluriel en tête de phrase prend sa majuscule à la composition, pas par fragments. Le français
  (`addWarningText`) et l'interface (`addWarningTextIn`) passent par la même composition.
- Catalogues `catalog-arrival-*.ts` (`addWarning.*`, `quarantineText.*`), ajoutés à
  `CATALOGUES` ; composition par `ui/arrival-texts/` (transfert réussi, retour de quarantaine,
  ajout au panneau et au wiki, durée de la quarantaine).
- **Restent en français** : noms par défaut des bacs (« Quarantaine », « Bac 2 », hors
  périmètre) et raisons des animaux inadaptés de la liste des bacs (`unsuitableReasonText`,
  `sim/care-return.ts` : milieu, température, et avertissements d'ajout par `addWarningText`),
  pour une issue de suite.

## Options écartées

- **`@angular/localize` (i18n de compilation).** Une construction par langue, servie sous un
  chemin par langue : changer de langue recharge l'application, le module intégrable et les
  liens partagés (fragments) doublent, et la CI construit deux fois. Trop lourd pour deux
  langues et une page statique.
- **Bibliothèque d'exécution (`@ngx-translate`, `transloco`).** Dépendance de plus, catalogues
  en JSON non typés (clé fausse vue à l'exécution seulement), chargement asynchrone qui
  retarderait le premier affichage ; le besoin tient en cent lignes.
- **Tube `| t` impur.** Réévalué à chaque détection de changement ; l'appel de fonction qui lit
  un signal donne la même réactivité, et `strictTemplates` vérifie la clé.
- **Contrôle de tout `ui/` d'un coup** (au départ). Il aurait échoué sur des centaines de
  textes que la partie B devait encore extraire : le périmètre explicite a fait du contrôle un
  cliquet, jusqu'à couvrir tout `ui/` (#1038).

## Conséquences

- Un texte des zones extraites se change dans `catalog-fr.ts`, pas dans le composant ; le
  rendu français est identique au pixel près (captures du parcours inchangées).
- Une nouvelle langue = un catalogue dans `CATALOGS` et son code dans `ACTIVE_LOCALES` ; ses
  clés manquantes sont listées par `catalogIssues` et s'affichent en français en attendant.
- Le module intégrable (ADR 0211) lit le choix de langue sans rien écrire : aucun stockage
  nouveau, aucun cookie.
