# 0202 — Charge des sonneurs et des axolotls recalée sur leur besoin de capacité

- Statut : acceptée
- Date : 2026-12-02
- Auteur : Dev, cycle 353, issue #972 (suite de #967 et de l'ADR 0201)

## Contexte

L'ADR 0201 a recalé la charge d'une koï (`waterLoad`, `sim/water.ts`) sur son besoin de
capacité, au taux du bac tropical de départ : **0,251 de charge par litre demandé** (charge
45,19 pour 180 L). Elle relevait que l'axolotl (0,078) et le sonneur oriental (0,091) sont aussi
sous ce taux. #967 (`docs/ECOSYSTEME.md` § 4) en a montré l'effet :

- **eau froide** : quatre axolotls dans 154 L (150 % de la capacité) restent « bonne » 90 jours
  avec l'entretien normal (nitrates 4,0 mg/L) ; le bac de départ, sans changement d'eau, ne
  dépasse pas 3,3 mg/L de nitrates en six mois ;
- **paludarium** : même un an sans changement d'eau à population doublée, nitrates à 0.

Sources :

- un axolotl adulte mesure **23 à 25 cm** et pèse **130 g (mâle) à 180 g (femelle)** en moyenne
  (Lafeber Vet, « Basic Information Sheet: Axolotl »,
  https://lafeber.com/vet/basic-information-sheet-axolotl/) ; la même fiche conseille de
  changer **30 % de l'eau chaque semaine** ;
- un sonneur oriental adulte mesure **3,5 à 8 cm** (Animal Diversity Web, « Bombina
  orientalis », https://animaldiversity.org/accounts/Bombina_orientalis/) ; aucune masse
  retenue ;
- l'azote rejeté suit la nourriture, elle-même proportionnelle au poids (ADR 0201 : 3 à 5 % de
  la nourriture en ammoniaque, Global Seafood Alliance).

Un axolotl de 150 g pèse près de cent fois un petit poisson de 5 cm : le cube de son modèle de
9 cm (charge 5,83) le sous-estime. Comme pour la koï, la masse réelle ne convient pas non plus :
le jeu comprime les volumes (75 L demandés par axolotl).

## Décision

**Même règle que la koï** : la charge de l'axolotl et du sonneur suit leur besoin de capacité,
au taux du bac tropical de départ. Longueurs de charge dans `LOAD_BODY_LENGTHS` :

| Espèce  | Modèle | Charge avant | Besoin (plafond) | Charge visée (× 0,251) | Longueur de charge |
| ------- | ------ | ------------ | ---------------- | ---------------------- | ------------------ |
| Axolotl | 9 cm   | 5,83         | 75 L             | 18,8                   | 13,3 cm            |
| Sonneur | 6 cm   | 1,73         | 18,9 L           | 4,74                   | 8,4 cm             |

Rien d'autre ne change : ni modèle, ni capacité, ni faim, ni plantes. Le triton (0,048) reste
hors de ce lot : il n'est dans aucun bac de départ.

Mesures (harnais `sim/testing/ecosystem-scenario.ts`, graine 1, entretien de #962) :

| Bac                                          | Avant (pic NO₃⁻, 1er jour dégradé) | Après                                  |
| -------------------------------------------- | ---------------------------------- | -------------------------------------- |
| Eau froide, entretien normal, 90 j           | 0,6 mg/L, —                        | 8,5 mg/L, —                            |
| Eau froide, sans changement d'eau, 180 j     | 3,3 mg/L, —                        | 73,1 mg/L, j 50,5 (« mauvaise » j 99)  |
| Eau froide doublée, entretien normal, 90 j   | 4,0 mg/L, —                        | 20,2 mg/L, j 76,9                      |
| Eau froide doublée, sans changement, 180 j   | 34,5 mg/L, j 104,6                 | 100 mg/L, j 22,7 (« mauvaise » j 43)   |
| Paludarium, entretien normal, 90 j           | 0,0 mg/L, —                        | 0,1 mg/L, —                            |
| Paludarium, sans changement d'eau, 365 j     | 0,0 mg/L, —, santé 1               | 0,1 mg/L, —, santé 0,20 (pH 5,6)       |
| Paludarium doublé, sans changement, 365 j    | 0,0 mg/L, —                        | 16,8 mg/L, —                           |

### Paludarium : part de l'azote qui reste dans l'eau

Le recalage ne suffit pas à dégrader la qualité de l'eau du paludarium : ses plantes côté eau
(deux plantes à tige, une touffe, un radeau de salvinia : ADR 0185, `sim/plant-uptake.ts`,
ADR 0175) absorbent l'azote des sonneurs. Mesures sans changement d'eau, 180 jours, après
recalage :

| Plantes côté eau             | Sonneurs | Pic NO₃⁻   | 1er jour « à surveiller » |
| ---------------------------- | -------- | ---------- | ------------------------- |
| Toutes (décor de départ)     | 2        | 0,1 mg/L   | —                         |
| Toutes                       | 4        | 9,1 mg/L   | —                         |
| Sans le radeau de salvinia   | 2        | 14,2 mg/L  | —                         |
| Sans le radeau de salvinia   | 4        | 52,2 mg/L  | j 69,9                    |
| Aucune                       | 2        | 36,2 mg/L  | j 100,4                   |
| Aucune                       | 4        | 72,3 mg/L  | j 51,2                    |

Avec le décor de départ, il reste dans l'eau **0,3 %** des nitrates du bac sans plantes (deux
sonneurs) et **13 %** à population doublée. Le radeau seul en retire l'essentiel : sa capacité
vient du taux de _Salvinia_ en bacs extérieurs l'été (406 mg N/m²/j, Reddy et De Busk 1985),
sans doute haut pour un paludarium d'intérieur. C'est un autre mécanisme (absorption des
plantes, qui règle aussi le bac tropical et ses deux radeaux, #971) : il n'est pas touché ici.

Ce que le recalage change bien au paludarium : la charge fait baisser le pH (`sim/water-ph.ts`),
et sans changement d'eau les sonneurs s'affaiblissent entre six mois et un an (pH sous 6, leur
plancher toléré), quand ils restaient en pleine santé un an durant avant.

## Options écartées

- **Masse réelle** (axolotl de 150 g) : charge plusieurs fois plus haute, bac d'eau froide de départ
  dégradé en quelques semaines même entretenu ; incohérent avec la compression des volumes.
- **Charger le sonneur au-delà du taux tropical** pour vaincre les plantes : la règle commune
  (un bac plein à sa capacité charge l'eau autant par litre) serait rompue pour une seule espèce.
- **Baisser l'absorption des plantes** : touche tous les bacs plantés (tropical compris) et ses
  tests ; à traiter à part si l'équipe le décide.
- **Recaler le triton** : absent des bacs de départ, aucune mesure ne le demande.

## Conséquences

- Empreintes de non-régression du paludarium et de l'eau froide changées (charge de l'eau, pH),
  ainsi que les caractérisations qui les contiennent ; les autres identiques.
- Eau froide : le bac de départ reste « bonne » 90 jours avec l'entretien normal (nitrates à
  43 % du seuil « à surveiller ») ; la population doublée se dégrade au 77e jour ; sans
  changement d'eau, « à surveiller » vers le 51e jour, comme le récif.
- Paludarium : bac de départ toujours « bonne » ; sans changement d'eau, la qualité de l'eau
  reste « bonne » (limite ci-dessus) mais les sonneurs s'affaiblissent avant un an.
- Aucun changement de rendu ni d'interface.
