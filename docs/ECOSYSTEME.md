# Écosystème du bac : population, compatibilités, équilibre

Décision de Mathis du 2026-11-18. Ce document fixe comment le jeu décide **combien
d'animaux tient un bac**, **quelles espèces vont ensemble**, et **ce que chaque élément
apporte à l'équilibre** (plantes, roches, bois, crevettes, escargots, poissons), pour qu'un bac
stable dans la vraie vie le soit dans le jeu, et qu'un bac instable dans la vraie vie le soit
aussi dans le jeu.

Il complète `docs/ESPECES.md` (fiches sourcées), `docs/SOINS.md` (eau, produits, maladies) et
`docs/ARCHITECTURE.md`. Mêmes règles : toute valeur est **sourcée** (référence consultable)
ou marquée **approximation de jeu** ; ce qui n'a pas pu être vérifié est signalé.

## 1. Ce que fait le jeu aujourd'hui (audit du 2026-11-18)

| Sujet                                       | État actuel                                                                                                  | Écart avec la réalité                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Nombre d'animaux                            | Plafond fixe par espèce (`maxPopulation`, 40 néons…) et 60 animaux au total, quel que soit le volume         | Un bac de 30 L accepte autant d'animaux qu'un bac de 300 L                                            |
| Volume conseillé                            | `minLiters` par espèce, simple avertissement à l'ajout                                                       | Pas de volume par animal supplémentaire (le poisson rouge : 100 L, puis 50 L par adulte)              |
| Charge biologique                           | Somme des cubes des longueurs (`waterLoad`) : bonne base                                                     | Unités de jeu, pas de lien avec la nourriture distribuée                                              |
| Compatibilités                              | Tempérament (paisible, territorial, prédateur), classe d'eau, listes de proies : approximations non sourcées | Pas de recouvrement des plages de température, de pH, de dureté ; prédation des crevettes non traitée |
| Plantes                                     | Poussent, se taillent, servent de décor                                                                      | **N'absorbent rien** : les nitrates ne baissent qu'avec un changement d'eau                           |
| Algues                                      | Poussent avec la lumière et les nitrates                                                                     | **Personne ne les mange** : seule la raclette les retire                                              |
| Crevettes, escargots, otocinclus, ancistrus | Présents                                                                                                     | **Aucun rôle** de nettoyage, aucune faim liée aux algues                                              |
| Roches, bois                                | Décor et obstacles                                                                                           | **Aucun effet** sur l'eau (le catappa, lui, agit sur le pH)                                           |
| Concentrations                              | Unités de jeu dans [0, 1]                                                                                    | Impossible de comparer aux kits réels et aux seuils de `docs/SOINS.md` en mg/L                        |

Conséquence : on ne peut construire aucun des bacs équilibrés qui existent en vrai (bac
planté peu peuplé presque sans changement d'eau, bac à crevettes autonome), et rien n'empêche
des bacs impossibles (quatre poissons rouges dans 120 L).

## 2. Ce que disent les sources

### Volume et densité

- **RSPCA** (association britannique de protection animale), « Choosing an aquarium » :
  bac de 40 L au moins (45 × 30 × 30 cm) ; **poissons tropicaux : 1,5 à 2 L d'eau par cm de
  poisson** adulte, queue non comprise ; **poisson rouge : 2 L par 0,5 cm**, soit 4 L par cm,
  et « au moins 60 L chacun » ; bocaux et petits bacs inadaptés (trop instables, pas de
  filtre efficace, peu de surface d'échange).
- **OATA** (association professionnelle britannique), « Goldfish in aquaria » : **100 L pour
  un poisson rouge adulte, puis 50 L par adulte supplémentaire** ; 25 cm en aquarium ; filtre
  toujours indispensable ; comètes et poissons rouges fantaisie à ne pas mélanger (les comètes
  prennent la nourriture des plus lents).
- **Seriously Fish** (fiches par espèce) : dimensions de base minimales et taille de groupe,
  par exemple le néon : 30 mm (longueur standard), base de 60 × 30 cm, groupe de 8 à 10.
- La règle « 1 pouce par gallon » est unanimement critiquée : elle ignore la masse (un
  poisson de 10 cm pèse bien plus que dix de 1 cm) et l'espèce. D'où le choix du jeu : les
  règles par cm restent des **plafonds de bien-être**, et la masse (longueur au cube) pilote la
  pollution.

**Correction sur l'exemple du poisson rouge** : 30 L par poisson rouge ne correspond à aucune
source trouvée. Dans un bac de 120 L : **1 poisson rouge adulte selon l'OATA** (le deuxième
demande 150 L), **2 selon la RSPCA** (60 L chacun). Le jeu suit la règle la plus stricte des
deux sources sérieuses, l'OATA, et affiche le désaccord dans la fiche.

### Pollution produite

- En aquaculture, l'ammoniaque totale produite vaut **3 à 5 % du poids de nourriture** pour une
  nourriture à 30–55 % de protéines (Global Seafood Alliance, « Flow rate estimation for RAS » :
  16 % de la protéine est de l'azote, la moitié n'est pas retenue par le poisson). La
  pollution suit donc **ce qu'on donne à manger**, plus que le nombre de poissons.

### Plantes

- Les plantes absorbent l'azote : **l'ammonium d'abord, le nitrate ensuite**, quand
  l'ammonium manque (études citées sur The Krib, dont Reddy et De Busk, 1985).
- Ordres de grandeur d'absorption d'azote en bacs extérieurs de 700–900 L, en été, en mg par
  m² et par jour (Reddy et De Busk, 1985) : _Egeria densa_ 125, _Lemna minor_ 292, _Salvinia_
  406, _Pistia stratiotes_ 985. Les **plantes flottantes et à croissance rapide** retirent
  beaucoup plus que les plantes lentes. _Egeria_ a retiré 85 à 97 % de nitrates partant de
  1–4 mg/L en 7 jours (Reddy et al., 1987, cité).
- Ces taux sont ceux du plein soleil d'été. **En intérieur**, sous lampes (50 à 150 µmol/m²/s,
  l'ordre d'un aquarium planté), _Lemna minor_ absorbe 68 à 101 mg N/m²/j (Petersen et al., 2022,
  d'après ses protéines) et 116 à 127 en chambre de culture (PLOS ONE, 2019) : 0,23 à 0,43 fois
  le taux extérieur. Rien de chiffré pour _Salvinia_ en aquarium. Mesures et choix (taux
  inchangés, option B) : ADR 0207.
- **Méthode Walstad** (_Ecology of the Planted Aquarium_, Diana Walstad) : terre sous le sable,
  beaucoup de plantes, peu de poissons, lumière moyenne, très peu de changements d'eau ; stable
  parce que les plantes absorbent les déchets, nourries par le sol, et concurrencent les algues.
  Un bac **surpeuplé** fait basculer l'équilibre vers les algues.

### Algues et nettoyeurs

- Crevettes naines (_Neocaridina_, _Caridina_) : mangent le biofilm, les jeunes algues et les
  restes de nourriture ; **préviennent** les algues mais ne viennent pas à bout d'une invasion ni
  des algues dures (Garnelio).
- Néritines : mangent les algues vertes en couche et le biofilm ; **ne se reproduisent pas en eau
  douce** (les œufs demandent une eau saumâtre, 5–15 ‰ ; elles collent pourtant leurs capsules
  sur le décor, simulées depuis #678 sans éclosion) ; **meurent de faim** quand il n'y a plus
  d'algues sans nourriture d'appoint ; environ **1 pour 20 à 40 L** (Aquarium Breeder).
- Prédation : avec les crevettes, les grands poissons, cichlidés, poissons rouges et grands
  gouramis les mangent « tôt ou tard » ; guppys, rasboras, petits danios, loches kuhli,
  corydoras mangent **au moins les jeunes** ; les otocinclus sont les plus sûrs ; plantes et
  cachettes réduisent les pertes (Practical Fishkeeping).

### Roches et bois

- Roches **calcaires** (calcaire, marbre, travertin, aragonite, roche de corail, « holey rock »,
  pierre Seiryu, coquillages) : relèvent la dureté et le pH vers **7,6–7,9, pas au-delà** ; vite
  avec beaucoup de surface et de courant (corail broyé dans le filtre : quelques jours), en
  quelques **mois** pour un bloc en eau calme ; sans effet au-dessus de pH 8,4. Les autres roches
  courantes (quartz, granit, ardoise, lave, grès) sont **inertes** (aquariumscience.org).
- Aucune roche n'acidifie une eau dure ; **une roche n'apporte pas de filtration notable** : le
  biofilm couvre toutes les surfaces de la même façon, rugueuses ou lisses ; la lave ne retire
  pas les nitrates (aquariumscience.org). Le jeu ne donnera donc **aucun bonus de filtration aux
  roches**.
- Bois flotté : tanins et légère baisse du pH, comme le catappa (**à sourcer** : aucune
  quantification trouvée, `docs/SOINS.md` § 3 ; le jeu en fait une approximation, #733).

## 3. Le modèle du jeu

### 3.1 Capacité du bac

Pour chaque espèce, la fiche porte (sourcé ou approximation) :

| Donnée                                                      | Exemple                                                                                                                      |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Longueur adulte (standard, sans queue), en cm               | Néon : 3                                                                                                                     |
| Classe de densité                                           | tropical 1,5–2 L/cm ; eau froide 4 L/cm ; invertébré, récif, amphibien (à sourcer ; amphibien : litres d'eau, berge déduite) |
| Volume minimal du bac                                       | Néon : 54 L (base 60 × 30)                                                                                                   |
| Volume par adulte supplémentaire, quand une source le donne | Poisson rouge : 100 L puis 50 L                                                                                              |
| Groupe minimal                                              | Néon : 8                                                                                                                     |

Règles :

1. **Volume minimal** : une espèce ne peut entrer que si le bac a son volume minimal.
2. **Volume par animal** : la somme, sur tous les animaux, de « longueur adulte × litres par cm de
   sa classe » (ou du volume par adulte quand la source en donne un) ne dépasse pas le **volume
   d'eau réel** du bac, décor déduit. Plafond : **1,5 L/cm** pour les tropicaux (borne basse de la
   RSPCA) ; **2 L/cm** affiché comme « conseillé ».
3. **Mode soins** : on ne peut pas dépasser la capacité ; le compteur s'arrête et dit pourquoi
   (« 120 L : un poisson rouge adulte demande 100 L, puis 50 L par poisson en plus (OATA) »).
   **Mode décor** (#278) : aucune contrainte.
4. Les plafonds techniques (nombre d'animaux affichables, performances) restent à part et ne
   sont plus présentés comme des règles de bien-être.
5. Une ancienne sauvegarde qui dépasse la capacité se charge telle quelle, avec une alerte : on
   ne supprime jamais d'animal en silence.

**Calcul fait** (#807, ADR 0171) : `sim/tank-capacity.ts` (`canAdd`, `capacityStatus`) et
`sim/tank-water-volume.ts` (volume d'eau réel, décor et berge déduits) ; S3 vert.
**Branché** (#809, ADR 0172) : `sim/tank-capacity-limits.ts` borne les compteurs en mode soins
(raison du refus sous la tuile), affiche l'occupation et le volume réel (section « Population »,
bilan du bac) et signale un bac trop plein (section « Population », message d'import). Bassin et
paludarium par défaut ramenés sous leur capacité (#811, ADR 0173, `docs/ESPECES.md` point 19).
#729 fermée au cycle 314. **S3 jouable** (#862, ADR 0190) : poisson rouge proposé au bac d'eau
froide, redimensionnable ; à 80 × 40 × 50 cm (environ 123 L), sans axolotl, le deuxième poisson
rouge est refusé avec la raison OATA (`e2e/capacite-bac.spec.ts`).

### 3.2 Compatibilités

Verdict par couple d'espèces, avec sa raison : **compatible**, **avec précautions**,
**incompatible**.

- **Eau** : classes différentes (douce, mer, froide) → incompatible ; plages de température,
  pH et dureté **préférées** qui se recouvrent → compatible ; seules les plages **tolérées** se
  recouvrent → précautions ; aucun recouvrement → incompatible.
- **Prédation** : une espèce en mange une autre si la source le dit (liste nominative) ou, à
  défaut, si la proie adulte mesure moins qu'une fraction de sa taille (fraction à sourcer,
  sinon approximation) ; crevettes : listes de Practical Fishkeeping (« mange les adultes »,
  « mange les jeunes », « sûr »).
- **Comportement** : territoriaux entre eux, mangeurs de nageoires avec espèces à longues
  nageoires, nageurs rapides avec nageurs lents (comètes et poissons rouges fantaisie).
- L'interface montre, pour le bac courant, **les espèces encore possibles et combien**
  (capacité restante et compatibilités), et pour chaque refus sa raison.

### 3.3 Rôles dans l'équilibre

| Élément                                                | Effet simulé                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Base                                                                                                                                                                             |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Poissons et invertébrés                                | Produisent de l'ammoniaque selon **la nourriture mangée** (3 à 5 % du poids de nourriture) et leur masse au repos. **Fait** (#798, ADR 0168) : 4 % ; au repos, un tiers d'un bac nourri                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Global Seafood Alliance ; masse ∝ longueur³                                                                                                                                      |
| Nourriture non mangée                                  | Se décompose en ammoniaque (#638), **sauf si un charognard la mange avant**. **Fait** (#836, ADR 0180) : crevettes et néritines mangent les granulés posés                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Existant + Garnelio                                                                                                                                                              |
| Filtre                                                 | Ammoniaque → nitrites → nitrates, maturation (existant). **Fait** (#1163) : l'éponge s'encrasse et convertit moins jusqu'au rinçage                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `docs/SOINS.md`                                                                                                                                                                  |
| Plantes                                                | Absorbent l'ammonium, puis le nitrate, selon leur masse, leur type (flottante, rapide, lente) et la lumière ; poussent si elles trouvent de l'azote ; concurrencent les algues ; servent de refuge (alevins, jeunes crevettes). **Fait** (#821, ADR 0175) : absorption, pousse liée à l'azote, algues sur les nitrates laissés ; (#823, ADR 0176) refuge des alevins gradué par la masse des plantes proches, point du bilan ; (#824, ADR 0178) plantes flottantes (salvinia, posée à la surface par l'éditeur) ; jeunes crevettes avec #732 ; (#948, ADR 0197) pousse selon le besoin de lumière de l'espèce, plantes à tige grignotées par les poissons rouges, algues freinées par les plantes rapides et flottantes | Reddy et De Busk ; Walstad                                                                                                                                                       |
| Algues                                                 | Poussent avec la lumière en excès et les nutriments **laissés par les plantes** ; mangées par les brouteurs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Existant + Garnelio                                                                                                                                                              |
| Brouteurs (néritine, otocinclus, ancistrus, crevettes) | Mangent algues et biofilm selon leur espèce ; **ont faim** s'il n'y en a plus et qu'on ne les nourrit pas **Fait** (#833, ADR 0179) : algues mangées, algues dures épargnées par les crevettes, faim des néritines ; faim des crevettes cerises et famille « spéciale invertébrés » (nourriture pour crevettes, complément calcium) **Fait** (#959, ADR 0200) ; biofilm non simulé                                                                                                                                                                                                                                                                                                                                      | Garnelio ; Aquarium Breeder                                                                                                                                                      |
| Crevettes naines                                       | Se reproduisent ; la colonie se limite d'elle-même (nourriture, place, prédation). **Fait** (#836, ADR 0180) : couvées, place de 3 L par crevette, prédation selon les listes `prey`, refuge des jeunes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | À sourcer (fiche _Neocaridina davidi_) Mue (#859, ADR 0188) : intervalle selon la taille, exuvie au sol trois jours de jeu, crevette cachée et à l'abri des poissons juste après |
| Néritines                                              | Ne se reproduisent pas en eau douce (**fait**, #836)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Aquarium Breeder                                                                                                                                                                 |
| Roche calcaire                                         | Relève la dureté et tire le pH vers 7,6–7,9, vite ou lentement selon surface et courant. **Fait** (#733, ADR 0181) : matière choisie dans l'éditeur, pH vers 7,8, dureté vers 10 °dKH ; scénario guidé « Une roche qui change l'eau » (#1190)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | aquariumscience.org                                                                                                                                                              |
| Roche inerte                                           | Aucun effet sur l'eau ; cachettes et territoires                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | aquariumscience.org                                                                                                                                                              |
| Bois flotté                                            | Tanins, légère baisse du pH. **Fait** (#733, ADR 0181) : pH vers 6,5, lentement, sans teinte                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | À sourcer                                                                                                                                                                        |
| Changement d'eau                                       | Retire une part de tout ce qui est dissous (existant)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | —                                                                                                                                                                                |

**Carence alimentaire** (#943, ADR 0196 ; tranché au cycle 348, #946) : la carence d'un
animal nourri d'un type inadapté ne se résorbe **que par des repas adaptés ou mixtes**, jamais
avec le temps seul. Un animal carencé qu'on cesse de nourrir reste carencé : sans repas, rien ne
lui rend ce qui lui manque, et c'est déjà la faim qui le fait souffrir. Comportement voulu : le
remède est de lui donner la nourriture de son régime (la fiche de l'espèce dit laquelle), pas
d'attendre. Approximation de jeu, sans source chiffrée.

### 3.4 Unités réelles et temps long

- Les concentrations passent en **mg/L** (ammoniaque totale, nitrites, nitrates), pour que les
  kits de test, la jauge et les seuils de `docs/SOINS.md` parlent la même langue que la réalité.
  **Fait** (#793, ADR 0167) : facteurs exacts, même dynamique, seuils et correspondance dans
  l'ADR.
- L'équilibre se juge sur des **semaines et des mois** simulés. La partie « eau, plantes,
  algues, faim » doit donc pouvoir avancer seule à **gros pas** (par exemple une minute
  simulée), de façon déterministe, sans le mouvement des animaux ni le rendu, pour que les
  scénarios de la section 4 tournent en quelques secondes dans les tests.
  **Fait** (#799, ADR 0169) : `sim/ecosystem-step.ts`, pas de 5 s, écart au pas fin sous 3 %.
  Azote recalé sur le jour de jeu (#805, ADR 0170) : S2 et S12 stables.

## 4. Scénarios de référence

Bacs inspirés de situations réelles connues. Chacun devient un **test** qui fait tourner le
bac longtemps à gros pas et vérifie l'issue attendue. Un changement qui fait échouer un
scénario est une **régression de réalisme**, au même titre qu'une régression de code. Chaque lot
de la section 5 ajoute les scénarios qu'il rend possibles ; aucun n'est désactivé.

Harnais : `sim/testing/ecosystem-scenario.ts` (bac, volume imposé, entretien, durée → pics,
pire qualité de l'eau, santé, algues) ; tests : `sim/ecosystem-scenarios.spec.ts`.

**État au 2026-11-24** (#805, ADR 0170) : S1, S2, S4 et S12 sont des tests verts (S5 à S7 : voir plus bas). Le cycle de
l'azote (production, nourriture, conversions du filtre, dérive du pH) est recalé sur le jour
de jeu par un facteur unique, `NITROGEN_DAY_SCALE` = 1/8 : il se déroule huit fois plus
lentement, aux mêmes concentrations d'équilibre. Le bac tropical par défaut prend environ
1 mg/L de nitrates par jour de jeu (8 avant). Relevés sur 90 jours de jeu, entretien normal
(un repas par minute simulée, 30 % d'eau tous les 7 jours de jeu ; S2 : 25 %), S1 sur 7 jours
et S4 sur 63 :

| Scénario          | Pire qualité | Premier jour « mauvaise » | Pic NH₃/NH₄⁺ | Pic NO₂⁻   | Pic NO₃⁻ | Santé min. | Algues max. |
| ----------------- | ------------ | ------------------------- | ------------ | ---------- | -------- | ---------- | ----------- |
| S1 bocal 10 L     | mauvaise     | 2,0                       | 8,6          | 0          | 0        | 0,20       | 0           |
| S4 bac neuf       | mauvaise     | 6,6                       | 2,6 (j 7)    | 0,6 (j 14) | 21,8     | 0,28       | 0,03        |
| S2 (25 %/semaine) | bonne        | —                         | 0,08         | 0,03       | 5,1      | 1          | 0           |
| S12 tropical      | à surveiller | —                         | 0,44         | 0,16       | 22,5     | 1          | 0,13        |
| S12 bassin        | bonne        | —                         | 0,18         | 0,07       | 9,6      | 1          | 0           |
| S12 paludarium    | bonne        | —                         | 0,09         | 0,03       | 4,8      | 1          | 0           |
| S12 récif         | bonne        | —                         | 0,17         | 0,06       | 8,6      | 1          | 0           |
| S12 eau froide    | bonne        | —                         | 0,07         | 0,03       | 3,6      | 1          | 0           |

**Plantes actives** (#821, ADR 0175) : S5, S6 et S7 sont des tests verts. Bac de 60 L
(volume imposé), filtre mûr, un repas par minute simulée, **aucun** changement d'eau, 90 jours
de jeu ; « planté » : seize plantes à tige et huit touffes ; S7 : 30 néons (au-delà de la
capacité, bac construit par le test). Relevés au 2026-11-24, avec ceux de S12 depuis les
plantes actives et les populations par défaut sous la capacité (ADR 0173) :

| Scénario        | Pire qualité | Premier jour « mauvaise » | Pic NH₃/NH₄⁺ | Pic NO₂⁻ | Pic NO₃⁻ | Santé min. | Algues max. | pH final |
| --------------- | ------------ | ------------------------- | ------------ | -------- | -------- | ---------- | ----------- | -------- |
| S5 planté       | bonne        | —                         | 0,25         | 0,07     | 0,17     | 1          | 0           | 6,99     |
| S6 sans plantes | mauvaise     | 21,0                      | 0,87         | 0,32     | 100      | 0,20       | 1           | 5,25     |
| S7 surpeuplé    | mauvaise     | 12,4                      | 1,70         | 0,59     | 100      | 0,20       | 1           | 4,00     |
| S12 tropical    | bonne        | —                         | 0,40         | 0,15     | 20,0     | 1          | 0           | 6,79     |
| S12 bassin      | bonne        | —                         | 0,08         | 0,03     | 4,1      | 1          | 0           | 7,38     |
| S12 paludarium  | bonne        | —                         | 0,03         | 0,01     | 1,6      | 1          | 0           | 7,15     |
| S12 récif       | bonne        | —                         | 0,17         | 0,06     | 8,6      | 1          | 0           | 8,01     |
| S12 eau froide  | bonne        | —                         | 0,05         | 0,02     | 0,7      | 1          | 0           | 7,41     |

**Bacs de départ, tropical et bassin** (#962, radeaux du tropical #963 ; lot 3a de l'édition grand public,
`docs/EDITION-GRAND-PUBLIC.md` § 8) : tests de `sim/ecosystem-starter-tanks.spec.ts`. Entretien
normal du harnais (repas « juste ce qu'il faut » chaque minute simulée jusqu'à #964, une fois par
jour de jeu depuis, 30 % d'eau tous les 7 jours de jeu), bac de départ tel quel, graine 1. Relevés au 2026-12-01 :

| Bac de départ                                      | Pire qualité | 1er jour « à surveiller » | 1er jour « mauvaise » | Pic NH₃/NH₄⁺ | Pic NO₂⁻    | Pic NO₃⁻    | Santé min. | Algues max. | Animaux |
| -------------------------------------------------- | ------------ | ------------------------- | --------------------- | ------------ | ----------- | ----------- | ---------- | ----------- | ------- |
| Tropical, entretien normal, 90 j                   | bonne        | —                         | —                     | 0,36 (j 5)   | 0,13 (j 21) | 17,0 (j 84) | 1          | 0           | 24 → 24 |
| Tropical, sans changement d'eau, 90 j              | mauvaise     | 26,4                      | 50,9                  | 0,36 (j 5)   | 0,13 (j 12) | 71,8 (j 90) | 0,20       | 1           | 24 → 24 |
| Tropical, population doublée, 90 j                 | à surveiller | 3,4                       | —                     | 0,80 (j 5)   | 0,29 (j 42) | 39,8 (j 84) | 1          | 1           | 48 → 48 |
| Bassin, entretien normal, 90 j                     | bonne        | —                         | —                     | 0,20 (j 35)  | 0,08 (j 49) | 10,6 (j 84) | 1          | 0           | 3 → 3   |
| Bassin, sans changement d'eau, 180 j               | mauvaise     | 41,8                      | 81,6                  | 0,20 (j 29)  | 0,08 (j 43) | 89,5        | 0,20       | 0           | 3 → 3   |
| Bassin, population doublée, 90 j                   | à surveiller | 55,9                      | —                     | 0,40 (j 35)  | 0,15 (j 49) | 21,1 (j 84) | 1          | 0           | 6 → 6   |
| Bassin, population doublée, sans changement, 180 j | mauvaise     | 21,9                      | 41,8                  | 0,40 (j 29)  | 0,15 (j 43) | 100 (j 101) | 0,20       | 0           | 6 → 6   |

Lecture et limites :

- **Tropical** : « bonne » sur 90 jours, aucun mort, NH₃ et NO₂ loin des seuils. Depuis #963,
  deux radeaux de salvinia dans le décor de départ (`sim/tropical-decor.ts`, `DEFAULT_DECOR`
  inchangé) ramènent le pic de nitrates de 19,99 à 17,0 mg/L : 85 % du seuil « à surveiller »
  (20), marge testée à 90 % au plus. Les sauvegardes d'avant #963 gardent leur décor sans radeaux.
- **Contre-épreuves tropicales** : sans changement d'eau, les nitrates s'accumulent (≈ 1 mg/L par
  jour de jeu) : « à surveiller » vers la 3e semaine, « mauvaise » vers la 6e. Bornes des tests :
  14 à 42 jours, puis avant 90 jours, d'après la dilution des nitrates par les changements d'eau
  hebdomadaires (aquariumscience.org, « Safe nitrate levels »). Population doublée : le filtre
  est débordé, pic de nitrites « à surveiller » dès le 3e jour (borne : 7 jours, « mini-cycle »
  après l'ajout de nombreux poissons d'un coup : PetMD, « New tank syndrome »), algues, nitrates
  à deux fois le seuil. Avant #963 il passait « mauvaise » vers le 56e jour ; les radeaux le
  retiennent « à surveiller » sur 90 jours (borne des tests : nitrates ≥ 1,5 fois le seuil).
- **Bassin** (charge des koïs recalée par #974, ADR 0201 : chaque koï charge l'eau comme son
  besoin de capacité, 240 L, au taux du bac tropical de départ ; relevés ci-dessus au 2026-12-01,
  après ce recalage) : avec l'entretien normal, « bonne » sur 90 jours, nitrates à 10,6 mg/L
  (53 % du seuil « à surveiller », testé à 90 % au plus). Sans changement d'eau, « à surveiller »
  vers le 42e jour (borne : 30 à 180 ; 105e avant le recalage) et « mauvaise » vers le 82e, les
  koïs s'affaiblissant quand le pH tombe. **Population doublée** (six koïs dans 834 L, 172 % de la
  capacité), entretien normal : nitrates « à surveiller » au 56e jour (test : avant 90 jours ;
  elle restait « bonne » 180 jours avant le recalage, à 8,3 mg/L) ; sans changement d'eau, deux
  fois plus vite (22 jours). La part des repas, elle, suit encore la faim (partie B de #964).
- **Un repas par jour de jeu** (`docs/EDITION-GRAND-PUBLIC.md` § 8) : **fait** (#964, ADR 0203).
  La faim monte seize fois moins vite (`HUNGER_DAY_SCALE`) : un guppy passe de rassasié à affamé
  au maximum en deux jours de jeu, et un granulé pèse seize fois plus, pour la même ration d'azote
  par jour de jeu. L'entretien normal du harnais (`NORMAL_CARE`) nourrit désormais une fois par
  jour de jeu (une fois par minute simulée avant). Relevés au 2026-12-02 avec ce repas quotidien
  (graine 1) : nitrates et santé inchangés à 0,4 mg/L près pour les cinq bacs de départ ; le pic
  d'ammoniaque monte avec le repas donné d'un coup (tropical : 0,64 mg/L au 6e jour au lieu de
  0,36, toujours sous le seuil ; population doublée : 1,35 mg/L, « à surveiller » dès le 1er jour
  au lieu du 3e, dans la borne de 7 jours). Jamais nourri, le bac tropical reste en forme le
  premier jour de jeu et s'affaiblit avant le sixième (`sim/hunger-day.spec.ts`).

**Bacs de départ, paludarium, récif et eau froide** (#967, lot 3b de l'édition grand public) :
tests de `sim/ecosystem-starter-tanks-3b.spec.ts`, même harnais et même entretien que la partie A
(aides communes dans `sim/testing/starter-tanks.ts`). Aucun des trois bacs n'a eu besoin d'être
recomposé. Relevés au 2026-12-01, paludarium et eau froide mis à jour au 2026-12-02 après le
recalage de la charge des sonneurs et des axolotls (#972, ADR 0202) :

| Bac de départ                                          | Pire qualité | 1er jour « à surveiller » | 1er jour « mauvaise » | Pic NH₃/NH₄⁺ | Pic NO₂⁻    | Pic NO₃⁻     | Santé min. | Algues max. | Animaux |
| ------------------------------------------------------ | ------------ | ------------------------- | --------------------- | ------------ | ----------- | ------------ | ---------- | ----------- | ------- |
| Paludarium, entretien normal, 90 j                     | bonne        | —                         | —                     | 0,04 (j 21)  | 0,01 (j 49) | 0,1 (j 49)   | 1          | 0           | 2 → 2   |
| Paludarium, sans changement d'eau, 365 j               | bonne        | —                         | —                     | 0,04 (j 15)  | 0,01 (j 38) | 0,1          | 0,20       | 0           | 2 → 2   |
| Paludarium, population doublée, sans changement, 365 j | bonne        | —                         | —                     | 0,09 (j 20)  | 0,04 (j 38) | 16,8 (j 365) | 0,20       | 0           | 4 → 4   |
| Récif, entretien normal, 90 j                          | bonne        | —                         | —                     | 0,17 (j 28)  | 0,06 (j 63) | 8,6 (j 84)   | 1          | 0           | 7 → 7   |
| Récif, sans changement d'eau, 180 j                    | mauvaise     | 50,8                      | 99,7                  | 0,17 (j 29)  | 0,06 (j 45) | 72,9 (j 180) | 0,20       | 0           | 7 → 7   |
| Récif, population doublée, 90 j                        | bonne        | —                         | —                     | 0,33 (j 28)  | 0,12 (j 63) | 17,2 (j 84)  | 1          | 0           | 14 → 14 |
| Récif, population doublée, sans changement, 180 j      | mauvaise     | 26,4                      | 50,8                  | 0,33 (j 29)  | 0,12 (j 45) | 100 (j 124)  | 0,20       | 0           | 14 → 14 |
| Eau froide, entretien normal, 90 j                     | bonne        | —                         | —                     | 0,39 (j 60)  | 0,13 (j 90) | 9,7 (j 70)   | 1          | 0           | 2 → 2   |
| Eau froide, sans changement d'eau, 180 j               | mauvaise     | 43,8                      | 85,9                  | 0,40 (j 30)  | 0,14 (j 30) | 85,4 (j 180) | 0,20       | 1           | 2 → 2   |
| Eau froide, population doublée, 90 j                   | à surveiller | 12,9                      | —                     | 1,17 (j 89)  | 0,37 (j 90) | 21,8 (j 63)  | 1          | 0,04        | 4 → 4   |
| Eau froide, population doublée, sans changement, 180 j | mauvaise     | 12,1                      | 38,8                  | 1,21 (j 30)  | 0,42 (j 30) | 100 (j 120)  | 0,20       | 1           | 4 → 4   |

Lecture et limites :

- **Marge** : les trois bacs restent « bonne » sur 90 jours, sans mort, avec de la marge sur les
  nitrates (récif 8,6 mg/L, 43 % du seuil « à surveiller » ; testée à 90 % au plus). Les trois
  bacs de départ sont dans leur capacité (`tankCapacity`, test) : paludarium et eau froide y sont
  au plus juste, un animal de plus n'y entre pas.
- **Récif** : sans changement d'eau, nitrates « à surveiller » vers la 7e semaine (borne : 14 à
  90 jours, même source que le tropical : aquariumscience.org, « Safe nitrate levels ») et
  « mauvaise » avant six mois ; les poissons s'affaiblissent (santé 0,20) quand le pH de l'eau de
  mer descend sans changement d'eau (« old tank syndrome »). Population doublée et sans changement
  d'eau : deux fois plus vite (26 jours). Avec l'entretien normal, la population doublée
  (14 poissons, 140 % de la capacité) reste « bonne » : limite de charge comme le bassin avant #974.
- **Eau froide** (charge des axolotls recalée par #972, ADR 0202, comme les koïs : besoin de
  capacité, 75 L, au taux du bac tropical de départ) : relevés refaits au 2026-12-27, l'éponge du
  filtre s'encrassant depuis #1163 et les repas des axolotls comptant depuis #1411. Ces repas
  ajoutent environ 15 % aux nitrates (8,3 à 9,7 mg/L au pic de l'entretien normal). Avec
  l'entretien normal, « bonne » sur 90 jours, nitrates à 48 % du seuil « à surveiller ». Sans
  changement d'eau, « à surveiller » vers le 44e jour (borne : 14 à 90, comme le récif) et
  « mauvaise » vers le 86e ; l'eau s'acidifie et les axolotls s'affaiblissent (test).
  **Population doublée** (quatre axolotls dans 154 L), entretien normal : « à surveiller » dès le
  13e jour, par les nitrites (test : avant 90 jours) ; sans changement d'eau, « mauvaise » au
  39e jour, plus de deux fois plus vite.
- **Paludarium** (charge des sonneurs recalée par #972, ADR 0202) : la qualité de l'eau reste
  « bonne » même un an sans changement d'eau : les plantes côté eau absorbent presque tout
  l'azote des deux sonneurs (0,3 % des nitrates d'un paludarium sans plantes restent dans l'eau,
  13 % à population doublée ; le radeau de salvinia en retire l'essentiel, mesures dans
  l'ADR 0202). Le recalage dégrade pourtant le bac : sans changement d'eau, le pH tombe sous 6 et
  les sonneurs s'affaiblissent entre six mois et un an (test), quand ils restaient en pleine
  santé un an durant avant. Que les nitrates du paludarium dépassent un jour le seuil relève de
  l'absorption des plantes (taux de _Salvinia_ en bacs extérieurs l'été), hors de #972. Même
  recalés sur une source d'intérieur (#977, ADR 0207), les taux laissent le paludarium « bon »
  jusqu'au 174e jour au mieux, et le bac tropical perd sa marge. **Choix retenu (option B de
  l'ADR 0207, cycle 371)** : taux inchangés ; le paludarium planté stable est le comportement
  voulu (principe de Walstad, comme S5). Sans entretien, seuls le pH et la santé des sonneurs se
  dégradent : c'est ce que le joueur voit, et ce que le test attend.

**Éponge du filtre** (#1163, ADR 0214, lot 14) : l'éponge s'encrasse avec le temps, la charge
du bac et la nourriture (`sim/sponge-clogging.ts`), et un filtre encrassé convertit moins
l'azote, jusqu'à un quart de son efficacité pour une éponge bouchée ; seul le rinçage la remet à
zéro. Constantes : hypothèses de jeu, calées sur le conseil de rincer toutes les deux à quatre
semaines. L'entretien normal du harnais rince l'éponge à la période du calendrier (30 jours) ;
le bac « bien entretenu » de S12 la rince par quinzaine (tests de
`sim/ecosystem-scenarios.spec.ts`). Relevés au 2026-12-13, 90 jours de jeu, un repas par jour,
30 % d'eau tous les 7 jours, graine 1 :

| Bac par défaut | Rinçage    | Pire qualité | 1er jour « à surveiller » | Pic NH₃/NH₄⁺ | Pic NO₂⁻    | Pic NO₃⁻    | Encrassement final |
| -------------- | ---------- | ------------ | ------------------------- | ------------ | ----------- | ----------- | ------------------ |
| Tropical       | quinzaine  | bonne        | —                         | 0,72 (j 41)  | 0,17 (j 42) | 16,3 (j 77) | 0,15               |
| Tropical       | mensuel    | bonne        | —                         | 0,85 (j 89)  | 0,21 (j 90) | 16,2 (j 70) | 0,57               |
| Tropical       | jamais     | à surveiller | 47,3                      | 1,29 (j 89)  | 0,34 (j 90) | 14,1 (j 70) | 0,92               |
| Bassin         | quinzaine  | bonne        | —                         | 0,27 (j 13)  | 0,10 (j 14) | 10,4 (j 77) | 0,16               |
| Bassin         | jamais     | bonne        | —                         | 0,64 (j 90)  | 0,21 (j 84) | 8,7 (j 63)  | 0,93               |
| Paludarium     | quinzaine  | bonne        | —                         | 0,04 (j 28)  | 0,02 (j 56) | 0,1 (j 63)  | 0,09               |
| Paludarium     | jamais     | bonne        | —                         | 0,06 (j 90)  | 0,02 (j 90) | 0,1 (j 14)  | 0,74               |
| Récif          | quinzaine  | bonne        | —                         | 0,25 (j 41)  | 0,07 (j 42) | 8,4 (j 77)  | 0,11               |
| Récif          | jamais     | bonne        | —                         | 0,47 (j 89)  | 0,14 (j 90) | 7,5 (j 70)  | 0,84               |
| Eau froide     | quinzaine  | bonne        | —                         | 0,25 (j 42)  | 0,09 (j 56) | 8,4 (j 77)  | 0,18               |
| Eau froide     | jamais     | bonne        | —                         | 0,59 (j 90)  | 0,19 (j 84) | 7,1 (j 70)  | 0,95               |

Jamais rincé, seul le bac tropical, le plus chargé, passe « à surveiller » en 90 jours
(test : entre le 28e et le 70e jour) ; les autres restent « bons », mais leur ammoniaque et
leurs nitrites doublent. L'eau froide à population doublée, rincée une fois par mois, passe
désormais « à surveiller » par les nitrites vers le 19e jour (par les nitrates au 77e avant).

**Brouteurs** (#833, ADR 0179) : S10 est un test vert. Deux néritines dans un bac tropical
sans algues, jamais nourries : faim pleine et santé au plancher en un jour de jeu, puis mortes
au pas fin (mortalité active) en moins d'une heure simulée ; avec toutes les plaques à 0,6,
pleine santé après une demi-journée (deux néritines mangent environ six plaques par jour de jeu).

**Charognards et colonie de crevettes** (#836, ADR 0180) : S8 et S9 sont des tests verts.
S8 : bac planté de 30 L (volume imposé, plantes de S5), quatre crevettes cerises et une
néritine, un repas toutes les deux minutes simulées, aucun changement d'eau : dix crevettes
(la place de 30 L) dès le deuxième jour, inchangées au 30e et au 60e jour, eau « bonne »,
pleine santé. S9 : dix crevettes et deux poissons rouges, sans plantes : plus aucune crevette
au 5e jour (les jeunes sont mangés aussi). Charge des crevettes recalée sur leur longueur
réelle (3 cm) ; avec elle, S8 reste à 0,15 mg/L d'ammoniaque.

**Refuges des alevins** (#823, ADR 0176) : S13 est un test vert (pas complet de la nage,
prédation comprise, 60 s de jeu). Trois touffes de 0,0324 m² (échelle 1,8, couverture pleine)
gardent 12 alevins sur 12 avec la graine 2 ; trois touffes de 0,0064 m² (échelle 0,8,
protection 21 %) en gardent 6. Graines 1 à 4 : 12 contre 5, 12 contre 6, 11 contre 4, 10 contre 2.

**Roches et bois** (#733, ADR 0181) : S11 est un test vert. Bac planté de S5 (60 L, 10 néons,
aucun changement d'eau) et une roche calcaire à l'échelle 1,5 : pH 7,50 au 7e jour, 7,69 au
90e (néons hors de leur plage idéale, dans la tolérée), 10 °dKH, eau « bonne », pleine santé.
Témoin : la même roche inerte laisse le pH à 6,99 et la dureté du robinet.

Avant le recalage (2026-11-23, #799), S2 et S12 échouaient : nitrates de 31 à 100 mg/L, eau
« mauvaise » dès le 5e jour pour le bac tropical, santé minimale 0,20 (pH tiré trop bas par la
dérive, elle aussi calée en secondes).

| #   | Bac                                                                                                                   | Issue attendue                                                                   | Pourquoi                                               |
| --- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------ |
| S1  | Bocal de 10 L, un poisson rouge, sans filtre                                                                          | **Instable** : ammoniaque toxique en quelques jours, poisson malade              | RSPCA : bocaux inadaptés                               |
| S2  | 120 L filtré et mûr, un poisson rouge, 25 % d'eau changée par semaine                                                 | **Stable** sur 3 mois                                                            | OATA                                                   |
| S3  | 120 L, deuxième poisson rouge                                                                                         | **Refusé** par la capacité (mode soins)                                          | OATA : 150 L pour deux                                 |
| S4  | Bac neuf non cyclé rempli d'un coup                                                                                   | **Pic** d'ammoniaque puis de nitrites les premières semaines                     | `docs/SOINS.md`                                        |
| S5  | 60 L très planté (plantes rapides et flottantes), peu peuplé (10 néons), nourrissage léger, **sans changement d'eau** | **Stable** : nitrates bas, pas d'algues                                          | Walstad                                                |
| S6  | Le même sans plantes                                                                                                  | Nitrates qui montent sans cesse, algues ; **instable** en quelques mois          | Plantes absentes                                       |
| S7  | Le même surpeuplé (construit directement par le test, au-delà de la capacité)                                         | Algues et nitrates qui montent malgré les plantes                                | Walstad : le surpeuplement fait basculer               |
| S8  | 30 L planté, crevettes _Neocaridina_ et une néritine, nourrissage léger                                               | **Stable** ; la colonie de crevettes grandit puis se stabilise                   | Bacs à crevettes courants (à sourcer)                  |
| S9  | Crevettes avec des poissons rouges                                                                                    | Les crevettes disparaissent                                                      | Practical Fishkeeping                                  |
| S10 | Néritines dans un bac sans algues, jamais nourries                                                                    | Faim, puis mort                                                                  | Aquarium Breeder                                       |
| S11 | Roche calcaire dans un bac de néons en eau douce                                                                      | pH tiré vers 7,6–7,9 en quelques semaines ou mois ; néons en limite de tolérance | aquariumscience.org ; Seriously Fish (néon : pH 4–7,5) |
| S12 | Bac par défaut de chaque environnement, entretien normal                                                              | **Stable**                                                                       | Le jeu doit être jouable tel qu'il démarre             |
| S13 | Bac tropical à 8 néons et 12 alevins de guppy, trois touffes aux mêmes emplacements : denses ou maigres               | Les touffes denses gardent nettement plus d'alevins (au moins une fois et demie) | Guides d'élevage : massifs denses pour les alevins     |

## 5. Mise en œuvre

Issues `idee-mathis` #727 à #733, dans cet ordre, après le chantier d'interface (#721 à #725) et les lots 12 et 13 de #686 (#698, #699). Chaque lot garde les règles du projet : données sourcées
ou marquées, tests de cas limites, empreintes de non-régression mises à jour **seulement** pour
le changement voulu et expliquées dans la PR, sauvegardes anciennes toujours lisibles.

1. #727 — **Données par espèce** : longueur adulte, classe de densité, volume minimal, volume par
   adulte supplémentaire, groupe, plages préférées et tolérées (température, pH, dureté),
   régime (algues, biofilm, restes), prédation, comportement ; sources dans `docs/ESPECES.md`.
2. #728 — **Unités réelles et pas long** : concentrations en mg/L, pollution liée à la nourriture,
   avance à gros pas déterministe, harnais des scénarios (S1, S2, S4, S12).
3. #729 — **Capacité du bac** : règles 3.1, compteurs bornés en mode soins, raisons affichées,
   occupation dans le bilan du bac (S3).
4. #730 — **Compatibilités sourcées** : règles 3.2, verdicts et raisons, espèces encore possibles.
5. #731 — **Plantes actives** : absorption, croissance liée à l'azote, concurrence avec les algues,
   refuges (S5, S6, S7, S13).
6. #732 — **Nettoyeurs et chaîne alimentaire** : brouteurs, charognards, faim, reproduction et
   autorégulation des crevettes (S8, S9, S10).
7. #733 — **Roches et bois** : matière de chaque élément de décor, effets sur la dureté et le pH (S11).

## Sources

- RSPCA, « Choosing an aquarium » : https://www.rspca.org.uk/adviceandwelfare/pets/fish/environment
- OATA, « Goldfish in aquaria » : https://ornamentalfish.org/wp-content/uploads/Goldfish-in-aquaria.pdf
- Seriously Fish, _Paracheirodon innesi_ : https://seriouslyfish.com/species/paracheirodon-innesi
- Global Seafood Alliance, « Flow rate estimation for RAS » : https://www.globalseafood.org/advocate/flow-rate-estimation-for-ras/
- The Krib, « Nitrate consumption » (Reddy et De Busk, 1985 ; Reddy et al., 1987 ; autres) : https://thekrib.com/Plants/Fertilizer/nitrate-chart.html
- Petersen et al., « Influence of Light Intensity and Spectrum on Duckweed Growth and Proteins in a Small-Scale, Re-Circulating Indoor Vertical Farm », _Plants_, 2022 : https://pmc.ncbi.nlm.nih.gov/articles/PMC9030439/
- « Growth and nutrient removal efficiency of duckweed (_Lemna minor_) from synthetic and dumpsite leachate under artificial and natural conditions », _PLOS ONE_, 2019 : https://pmc.ncbi.nlm.nih.gov/articles/PMC6711526/
- Fish Tank Advisor, « Walstad method » (d'après D. Walstad, _Ecology of the Planted Aquarium_) : https://fishtankadvisor.com/walstad-method/
- Garnelio, « Shrimp and snails as a cleanup crew » : https://www.garnelio.de/en/blog/invertebrates/the-invertebrate-algae-police-shrimp-and-snails-as-a-cleanup-crew
- Aquarium Breeder, « Nerite snails » : https://aquariumbreeder.com/nerite-snails-detailed-guide-care-diet-and-breeding/
- Practical Fishkeeping, « What can I keep with shrimp? » : https://www.practicalfishkeeping.co.uk/features/what-can-i-keep-with-shrimp/
- aquariumscience.org, « Rocks » : https://aquariumscience.org/index.php/14-3-rocks
- aquariumscience.org, « Safe nitrate levels » : https://aquariumscience.org/index.php/5-4-safe-nitrate-levels
- PetMD, « New tank syndrome » : https://www.petmd.com/fish/infectious-parasitic/c_fi_new_tank_syndrome

Sources secondaires (associations, sites spécialisés, compilations de forums citant des
études) : à recouper avec une source primaire quand il en existe une, comme le demande
`docs/ESPECES.md`.
