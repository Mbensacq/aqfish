# 0224 — Tailles et températures préférées : aligner ou garder

- Statut : acceptée
- Date : 2026-12-28
- Auteur : Dev, cycle 562, issue #995 (point 2)

## Contexte

La fiche et le wiki affichent pour chaque espèce une taille adulte et une plage de température
préférée. Plusieurs portaient « Approximation de jeu » alors que `docs/ESPECES.md` donne une
référence, parfois différente (néon : 4 cm et 22–25 °C contre 30 mm et 21–25 °C).

Ces valeurs ne servent pas qu'à l'affichage :

- la **taille** fixe le besoin en litres (`sim/tank-capacity.ts`, ADR 0171), donc les plafonds des
  compteurs, l'avis « avant d'acheter » et la règle de taille des prédateurs (ADR 0174) ;
- le besoin du bac tropical de départ sert d'étalon à la charge des koïs, des axolotls et des
  sonneurs, égale à 1 % près (`sim/water.spec.ts`, ADR 0202) ;
- la **plage préférée** alimente la comparaison avec le bac, le verdict par paire et l'énoncé de
  deux scénarios. La santé et les alertes de température lisent la plage tolérée, pas elle.

## Décision

**Règle.** On aligne quand `docs/ESPECES.md` donne la même grandeur et que le reste du jeu n'en
dépend pas pour son équilibre. Une plage que la source dit supportée n'est pas une préférence : elle
va dans la plage tolérée. Une valeur choisie à l'intérieur d'une fourchette reste une
approximation. Un écart gardé n'est jamais affiché comme sourcé.

**Espèces ayant une fiche dans `docs/ESPECES.md`** (LS : longueur standard, sans la queue ; LT :
longueur totale). Colonne « Jeu » : valeur d'avant cette ADR.

| Espèce | Grandeur | Jeu | Référence | Écart | Décision |
|---|---|---|---|---|---|
| Néon | taille | 4 cm | 30 mm LS | +1 cm | **Gardé** : voir « Tailles du néon et du guppy » |
| Néon | préférée | 22–25 °C | 21–25 °C | 1 °C en bas | **Aligné** : 21–25 °C, plage que le document demande d'afficher |
| Guppy | taille | 5 cm | 60 mm LS au plus | −1 cm | **Gardé** : même raison que le néon |
| Guppy | préférée | 23–27 °C | 17–28 °C | plus étroite | **Gardé** : la référence est une plage supportée, plus large que la tolérée du jeu (18–28 °C) |
| Corydoras | taille | 7 cm | 70 mm LS | aucun | **Sourcé** : valeur identique, le statut change |
| Corydoras | préférée | 22–24 °C | 22–26 °C, ou 16–24 °C | plus étroite | **Gardé** : recoupement de deux sources en désaccord (ADR 0067) |
| Koï | taille | 60 cm | non vérifié | inconnu | **Gardé** : aucune référence |
| Koï | préférée | 18–25 °C | non vérifié | inconnu | **Gardé** : aucune référence retenue par le document |
| Axolotl | taille | 25 cm | 20 à 28 cm LT | dans la fourchette | **Gardé** : 25 cm est notre choix dans la fourchette |
| Axolotl | préférée | 16–18 °C | 15,5–18 °C | 0,5 °C en bas | **Gardé** : déjà sourcé (WSAVA/VIN, `docs/SOINS.md`) |
| Sonneur | taille | 6 cm | environ 6 cm | aucun | Déjà sourcé |
| Sonneur | préférée | 20–24 °C | 20–24 °C | aucun | Déjà sourcé |
| Triton | taille | 10 cm | 6 à 10,3 cm | haut de fourchette | Déjà sourcé, fourchette citée |
| Triton | préférée | 14–20 °C | 14–20 °C | aucun | Déjà sourcé |
| Clown | taille | 9 cm | 11 cm LT | −2 cm | **Aligné** : 11 cm |
| Clown | préférée | 25–27 °C | 23–27 °C (secondaire) | 2 °C en bas | **Gardé** : 23 °C sort de la plage tolérée (24–28 °C, TFH Magazine) |
| Chirurgien | taille | 31 cm | 31 cm LT | aucun | Déjà sourcé |
| Chirurgien | préférée | 25–27 °C | non vérifié | inconnu | **Gardé** : aucune référence |
| Poisson rouge | taille | 25 cm | environ 25 cm en aquarium | aucun | Déjà sourcé |
| Poisson rouge | préférée | 15–22 °C | 4–25 °C, ou 4–30 °C | plus étroite | **Gardé** : la référence est une plage supportée |
| White cloud | taille | 4 cm | 4,0 cm LT, 40 mm LS | aucun | Déjà sourcé |
| White cloud | préférée | 14–22 °C | 14–22 °C, ou 18–22 °C | aucun | Déjà sourcé, désaccord cité |

**Espèces sans fiche dans `docs/ESPECES.md`.** Leur taille est déjà sourcée dans
`sim/species-sheet.ts`, sans écart. Leur source ne donne qu'une plage supportée, reprise en plage
tolérée ; la préférée est choisie à l'intérieur et reste une **approximation de jeu** pour toutes.

| Espèce | Taille (jeu = source) | Préférée (jeu) | Plage de la source | Écart |
|---|---|---|---|---|
| Rasbora | 4,5 cm, Seriously Fish | 23–26 °C | 21–28 °C ; FishBase 22–25 °C | plus étroite ; 1 °C au-dessus de FishBase |
| Tétra citron | 4 cm, Seriously Fish | 22–26 °C | 20–28 °C | plus étroite |
| Loche kuhli | 10 cm, Seriously Fish | 23–25 °C | 21–26 °C | plus étroite |
| Gourami nain | 8,8 cm, Seriously Fish | 24–27 °C | 22–27 °C ; FishBase 25–28 °C | plus étroite ; 1 °C sous FishBase |
| Platy | 5 cm, Seriously Fish | 22–25 °C | 20–26 °C | plus étroite |
| Danio | 5 cm, Seriously Fish | 21–24 °C | 18–25 °C | plus étroite |
| Ancistrus | 12,5 cm, Seriously Fish | 23–25 °C | 21–26 °C | plus étroite |
| Otocinclus | 3,5 cm, Seriously Fish | 23–25 °C | 21–26 °C | plus étroite |
| Tétra braise | 2 cm, Seriously Fish | 23–26 °C | 20–28 °C | plus étroite |
| Molly | 8 cm, Seriously Fish | 23–26 °C | 21–28 °C | plus étroite |
| Gourami miel | 5,5 cm, Seriously Fish | 24–26 °C | 22–27 °C | plus étroite |
| Xipho | 14 cm, FishBase | 23–26 °C | 22–28 °C | plus étroite |
| Crevette cerise | 3 cm, FishKeeper | 20–25 °C | 12–28 °C | plus étroite |
| Néritine | 2,5 cm, FishKeeper | 23–25 °C | 22–26 °C | plus étroite |
| Chromis | 10 cm, FishBase | 25–27 °C | aucune | inconnu |
| Gobie | 10 cm, FishBase | 25–27 °C | 22–28 °C | plus étroite |
| Gramma | 8 cm, FishBase | 25–27 °C | 22–27 °C | plus étroite |
| Crevette nettoyeuse | 6 cm, Reeflex | 25–27 °C | 21,9–28,8 °C | plus étroite |
| Blennie | 11 cm, FishBase | 25–27 °C | aucune | inconnu |

**Tailles du néon et du guppy.** Les deux alignements ont été essayés ensemble (3 et 6 cm), suite
unitaire complète à l'appui. Le besoin du bac tropical de départ baisse, et la charge par litre des
koïs, axolotls et sonneurs tombe à 0,95 fois celle de l'étalon, hors du 1 % exigé. Il faudrait
recaler ces charges, donc changer l'eau du bassin, du bac d'eau froide et du paludarium, et refaire
les relevés de `docs/ECOSYSTEME.md`. Le plafond passerait aussi de 10 à 13 néons dans 60 L.
Pour un centimètre affiché, l'écart reste.

## Options écartées

- **Séparer la taille affichée de la taille qui compte** : la fiche dirait 3 cm et le refus d'ajout
  4 cm pour le même néon.
- **Assouplir la tolérance de 1 % de l'étalon** : ce serait affaiblir un test pour faire passer une
  valeur.
- **Donner la plage de la source pour préférée** aux espèces qui n'en ont qu'une : « préférée » et
  « tolérée » se confondraient, et la fiche annoncerait une préférence que la source ne dit pas.

## Conséquences

- Récif de départ : 314 L demandés au lieu de 302, soit 69 % de la capacité au lieu de 66 %. Un
  bac de récif proche de sa limite accepte un peu moins de clowns ; un bac sauvegardé au-delà se
  charge toujours, avec l'alerte de l'ADR 0172.
- Aucune population par défaut ne déclenche d'alerte (`sim/species-references.spec.ts`, cinq
  environnements). Empreintes de non-régression et eau simulée inchangées.
- Références relues dans `docs/ESPECES.md` seulement : les pages d'origine n'ont pas pu être
  rouvertes pendant ce cycle.
- Aligner un jour le néon et le guppy demande de recaler l'étalon de charge dans la même PR.
