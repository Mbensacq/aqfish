# 0207 — Absorption de l'azote par les plantes en intérieur

- Statut : acceptée (option B, cycle 371)
- Date : 2026-12-02, acceptée le 2026-12-04
- Auteur : Dev, cycles 359 et 371, issue #977 (suite de #972, ADR 0202)

## Contexte

Les taux d'absorption de l'azote des plantes (`PLANT_UPTAKE_MG_N_PER_M2_DAY`,
`sim/plant-uptake.ts`, ADR 0175) viennent de Reddy et De Busk (1985) : bacs **extérieurs** de
700 à 900 L, **en été**, sous plein soleil. L'ADR 0202 a relevé qu'avec ces taux le paludarium
de départ garde une eau « bonne » un an sans changement d'eau : ses plantes côté eau (radeau de
salvinia surtout) prennent presque tout l'azote de ses deux sonneurs. L'issue #977 demande de
sourcer un taux **d'intérieur** (éclairage d'aquarium), de le recaler, et de vérifier que les
bacs de départ restent « bons » 90 jours avec l'entretien normal (S12, S2).

## Ce que disent les sources

Aucune source chiffrée trouvée pour _Salvinia_ sous éclairage d'aquarium. Les lentilles d'eau
(_Lemna minor_), seule flottante mesurée à la fois dehors (Reddy et De Busk) et sous lampes,
donnent le rapport intérieur / extérieur :

| Source                                           | Conditions                             | Azote absorbé (mg N/m²/j)                                           | Rapport à 292 (_Lemna_, Reddy et De Busk) |
| ------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------- |
| Reddy et De Busk 1985 (The Krib)                 | dehors, été                            | 292                                                                 | 1                                         |
| Petersen et al. 2022 (_Plants_, ferme verticale) | LED 50 à 150 µmol/m²/s, 12 h/j         | 68 à 101 (protéines 2,96 à 4,44 g/m²/semaine, N = protéines / 6,25) | 0,23 à 0,35                               |
| PLOS ONE 2019 (lixiviat, _Lemna minor_)          | chambre de culture, tubes fluorescents | 116 à 127 (azote Kjeldahl retiré, plantes et autres pertes)         | 0,40 à 0,43                               |

Un éclairage d'aquarium planté courant (50 à 150 µmol/m²/s à la surface) est dans la plage de
Petersen et al., sous la saturation lumineuse de _Lemna minor_ (342 µmol/m²/s, citée par la
même étude). **Fourchette retenue : l'intérieur absorbe 0,23 à 0,43 fois le taux extérieur.**
Appliquée à _Salvinia_ (406) : 94 à 175 mg N/m²/j ; à _Egeria_ (125) : 29 à 54.

## Mesures

Scénarios du jeu (`testing/ecosystem-scenario.ts`), taux des trois types de plantes
(flottante, rapide, lente) changés seuls. Paludarium de départ sans changement d'eau sur un an ;
bac tropical de départ en entretien normal sur 90 jours (S12, et marge des nitrates de #963 :
pic au plus 18 mg/L, 90 % du seuil « à surveiller »).

| Taux (flottante / rapide / lente) | Paludarium : 1er jour « à surveiller » | Paludarium ×2 (180 j) | Tropical : NO₃⁻ à 90 j | Tropical : S12        |
| --------------------------------- | -------------------------------------- | --------------------- | ---------------------- | --------------------- |
| 406 / 125 / 31 (actuel)           | — (NO₃⁻ 0,1 mg/L à un an)              | —                     | 16,6                   | bonne                 |
| 140 / 125 / 31 (flottante seule)  | — (1,4)                                | j 96                  | 18,6 (marge perdue)    | bonne                 |
| 94 / 125 / 31 (flottante seule)   | — (7,3)                                | j 85                  | 18,9 (marge perdue)    | bonne                 |
| × 0,43 (haut de la fourchette)    | — (14,0)                               | j 79                  | 19,8 (marge perdue)    | bonne                 |
| × 0,35                            | j 290                                  | j 72                  | 20,2                   | « à surveiller » j 77 |
| × 0,30                            | j 226                                  | j 68                  | 20,5                   | « à surveiller » j 70 |
| × 0,23 (bas de la fourchette)     | j 174                                  | j 63                  | 20,9                   | « à surveiller » j 63 |

Les bacs bassin, récif et eau froide ne changent pas (bassin, récif : sans plantes ; eau froide :
« bonne » 90 jours à tous les taux).

## Décision

**Ne pas recaler les taux** ; consigner la source d'intérieur et les mesures, et renvoyer le
choix à la planification (cycle 359), qui a retenu l'option B (cycle 371, section suivante). Les deux critères de #977 sont incompatibles avec un
recalage sourcé, quel qu'il soit :

1. Avec n'importe quel taux de la fourchette, le bac tropical de départ perd la marge des
   nitrates de #963 (test existant, non affaibli), et dès × 0,35 il quitte « bonne » avant
   90 jours (S12).
2. Même au bas de la fourchette (× 0,23), le paludarium ne passe « à surveiller » qu'au
   174e jour : il faut des taux sous la fourchette sourcée pour l'y amener en quelques semaines
   ou mois. Ce n'est pas une erreur du modèle : deux sonneurs dans la partie en eau d'un bac
   de 1 m × 50 cm, avec quatre plantes, c'est un bac « Walstad » (peu d'animaux, beaucoup de plantes) ; que ses nitrates
   restent longtemps bas est crédible, comme le 60 L très planté de S5.

## Options pour la suite (tranché par Planif : option B, cycle 371)

- **A. Recaler à l'intérieur et replanter le tropical** : taux × 0,3 environ (milieu de la
  fourchette), et plus de plantes dans `TROPICAL_DECOR` (radeaux plus grands ou plantes à tige)
  pour rendre au bac tropical sa marge. Coût : nouvelles empreintes, captures, caractérisations,
  comme #963 ; paludarium « à surveiller » vers le 7e ou 8e mois seulement.
- **B. Garder les taux** et accepter le paludarium stable comme crédible : mettre à jour le
  critère de #977 (seuls le pH et la santé des sonneurs se dégradent, déjà testés).
- **C. Recaler à l'intérieur et réduire la population du tropical de départ** : plus simple que
  A, mais change le bac que voit d'abord le joueur.

## Option retenue : B (cycle 371)

Planif a retenu l'option B (#977, sprint 54) : **les taux d'absorption de l'ADR 0175 restent
ceux de Reddy et De Busk**, et le paludarium de départ stable sans entretien est le
comportement voulu, non un défaut. Justification :

- **Aucun taux sourcé ne satisfait les deux critères d'origine** (tableau des mesures) : toute
  la fourchette d'intérieur coûte au bac tropical sa marge des nitrates (#963), et dès × 0,35 sa
  qualité « bonne » à 90 jours (S12), sans amener le paludarium « à surveiller » avant le
  174e jour. Les options A et C changent le bac que voit d'abord le joueur (décor ou
  population du tropical) pour un effet tardif sur le paludarium.
- **Un paludarium planté stable est crédible** : deux sonneurs dans la partie en eau, quatre
  plantes dont un radeau de salvinia, c'est un bac « Walstad » (peu d'animaux, beaucoup de
  plantes, très peu de changements d'eau), comme le 60 L très planté de S5.
- **Le manque d'entretien reste visible** : sans changement d'eau, le pH tombe sous 6 (sous la
  tolérance du sonneur, `sim/water-ph.ts`) et les sonneurs s'affaiblissent entre six mois et un
  an (test « contre-épreuve du paludarium de départ »). Le joueur qui néglige le bac le voit
  à la santé des animaux, pas aux nitrates.
- **Aucun changement de comportement** : empreintes de non-régression identiques, captures
  inchangées.

Le test « contre-épreuve du paludarium de départ » exprime ce choix : eau « bonne » un an
durant (nitrates sous la moitié du seuil « à surveiller »), pH et santé des sonneurs en baisse.
L'effet d'un éventuel recalage sur le bac tropical (#971) reste hors de cette décision : si une
source d'intérieur pour _Salvinia_ apparaît, une nouvelle ADR remplacera celle-ci.

## Options écartées

- **Recaler la seule flottante** : sans effet suffisant sur le paludarium (jamais « à
  surveiller » en un an jusqu'à 94), et le tropical perd sa marge.
- **Taux propre au paludarium** (moins de lumière côté eau) : aucune source, et une même plante
  absorberait différemment selon le bac, contre la règle commune.
- **Relever la demi-saturation** (`UPTAKE_HALF_SATURATION_MG_N_PER_L`) : elle joue aux faibles
  concentrations ; à 20 mg/L de nitrates (4,5 mg N/L), les plantes sont saturées quelle que soit
  une constante de Michaelis plausible : le seuil n'est pas atteint plus tôt.

## Conséquences

- Aucun changement de comportement : empreintes de non-régression identiques.
- Le test « contre-épreuve du paludarium de départ » attend une eau « bonne » un an durant
  comme comportement voulu (option B), avec le pH et la santé des sonneurs en baisse ; `docs/ECOSYSTEME.md` § 2 (« Plantes ») cite les sources d'intérieur.
- Sources :
  - Petersen et al., « Influence of Light Intensity and Spectrum on Duckweed Growth and Proteins in a Small-Scale,
    Re-Circulating Indoor Vertical Farm », _Plants_ 11 (2022) :
    https://pmc.ncbi.nlm.nih.gov/articles/PMC9030439/
  - « Growth and nutrient removal efficiency of duckweed (_Lemna minor_) from synthetic and
    dumpsite leachate under artificial and natural conditions », _PLOS ONE_ (2019) :
    https://pmc.ncbi.nlm.nih.gov/articles/PMC6711526/
