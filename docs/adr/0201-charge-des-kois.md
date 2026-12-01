# 0201 — Charge des koïs recalée sur leur besoin de capacité

- Statut : acceptée
- Date : 2026-12-01
- Auteur : Dev, cycle 352, issue #974 (partie A de #964)

## Contexte

La charge d'un habitant (`waterLoad`, `sim/water.ts`) est le cube de la longueur de son
**modèle** rapportée à 5 cm. Elle règle l'ammoniaque produite au repos et la baisse du pH ; la
part apportée par les repas suit la faim (`feedAnimalsInPlace`), hors de ce lot (partie B).

Le modèle d'une koï mesure 14 cm, pour une adulte de 60 cm dans la fiche (`sim/species-sheet.ts`,
approximation) : sa charge vaut 21,95. Rapportée au volume que la capacité lui demande (240 L :
60 cm × 4 L/cm, classe « eau froide » de la RSPCA, ADR 0171 et 0173), elle ne pèse que
**0,091 par litre demandé**, contre **0,251** pour la population de départ du bac tropical
(charge 45,19 pour 180 L demandés) et 0,199 pour le récif. Conséquence relevée par #962
(`docs/ECOSYSTEME.md` § 4) : six koïs dans 834 L (172 % de la capacité) restent « bonne » sur
180 jours avec l'entretien normal, nitrates à 8,3 mg/L.

Sources sur la nourriture et l'azote :

- une koï mange chaque jour **1 à 4 % de son poids** (Pond Informer, « How Often Should I Feed
  My Koi? (Koi Feeding Chart) », https://pondinformer.com/koi-feeding-guide/) ;
- l'ammoniaque totale rejetée vaut **3 à 5 % du poids de nourriture** (Global Seafood Alliance,
  « Flow rate estimation for RAS », `docs/SOINS.md` § 12, déjà retenu par l'ADR 0168).

L'azote rejeté est donc proportionnel au poids du poisson, lui-même proportionnel au cube de
sa longueur : une koï adulte de 60 cm rejette des centaines de fois l'azote d'un néon. Le cube
de son modèle de 14 cm sous-estime donc sa charge. Le cube de sa longueur réelle (charge 1 728)
ne convient pas non plus : le jeu comprime volumes et temps (le bassin fait 834 L, la capacité
en demande 240 L par koï, quand les guides en conseillent bien davantage), et le bassin de
départ deviendrait invivable.

## Décision

**La charge d'une koï suit son besoin de capacité, au taux du bac tropical de départ** : 240 L
demandés × 0,251 de charge par litre demandé = **60,2**. Les règles de densité en litres par cm
(RSPCA) sont justement des règles de charge : un bac plein à sa capacité doit charger l'eau
autant, par litre, quel que soit l'environnement.

Mise en œuvre : longueur de charge de la koï dans `LOAD_BODY_LENGTHS` (`sim/water.ts`, le même
mécanisme que la crevette cerise, #836), **0,196 m** (5 cm × 60,2^(1/3)), sans toucher au
modèle, à la capacité, à la faim ni aux autres espèces. Le bassin de départ passe de 65,9 à
180,7 de charge (0,251 par litre demandé, comme le tropical).

Mesures (harnais `sim/testing/ecosystem-scenario.ts`, graine 1, relevés dans
`docs/ECOSYSTEME.md` § 4) :

| Bassin                                | Avant (pic NO₃⁻, 1er jour dégradé) | Après             |
| ------------------------------------- | ---------------------------------- | ----------------- |
| Départ, entretien normal, 90 j        | 4,1 mg/L, —                        | 10,6 mg/L, —      |
| Population doublée, entretien normal  | 8,2 mg/L à 90 j, —                 | 21,1 mg/L, j 55,9 |
| Départ, sans changement d'eau, 180 j  | 34,7 mg/L, j 104,5                 | 89,5 mg/L, j 41,8 |
| Doublée, sans changement d'eau, 180 j | 69,4 mg/L, j 53,3                  | 100 mg/L, j 21,9  |

## Options écartées

- **Longueur réelle de la koï (60 cm)** : charge 1 728 (×79), bassin de départ « mauvais » en
  quelques jours ; incohérent avec la compression des volumes du jeu.
- **Agrandir le modèle** : changerait le rendu (critère : capture inchangée) et la nage.
- **Un coefficient de production propre aux koïs** dans le cycle de l'azote : deux mécanismes
  pour la même idée ; la longueur de charge existe déjà et passe aussi par le pH et le bilan.
- **Recaler toutes les espèces sur la capacité** : l'axolotl (0,078) et le sonneur (0,091) sont
  aussi sous le taux tropical, mais suivis par #972 ; hors périmètre.
- **Agir sur la faim** (repas proportionnels au poids) : partie B de #964.

## Conséquences

- Empreintes de non-régression du bassin changées (charge de l'eau, pH), les autres identiques.
- Le bassin de départ reste « bonne » sur 90 jours (nitrates à 53 % du seuil « à surveiller ») ;
  sans changement d'eau, il se dégrade deux fois et demie plus vite qu'avant (j 42 au lieu de
  j 105), toujours dans la borne de 30 à 180 jours.
- Le bilan (`sim/bilan.ts`) et la baisse du pH (`sim/water-ph.ts`) suivent la nouvelle charge
  sans changement de code.
- Aucun changement de rendu ni d'interface.
