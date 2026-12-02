# 0206 — Verdict « avant d'acheter »

- Statut : acceptée
- Date : 2026-12-02
- Auteur : Dev, cycle 358, issue #981 (partie A de #916)

## Contexte

L'édition grand public (`docs/EDITION-GRAND-PUBLIC.md` § 3) promet un verdict « avant
d'acheter » : à partir d'un bac **envisagé** (volume, milieu, animaux, plantes), dire si le
projet tient, ligne par ligne, chaque ligne sourcée. Les règles existent déjà, éparses :
capacité (`sim/tank-capacity.ts`, ADR 0171), règle de groupe des fiches (#889), verdict par
paire d'espèces (`sim/verdict.ts`, ADR 0174), habitats et broutage des plantes
(`sim/plant-species-data.ts`, ADR 0195). La partie B ajoutera difficulté, entretien et
« trois mois en accéléré ».

## Décision

1. **Module pur `sim/purchase-verdict.ts`** (`purchaseVerdict(plan)`), sans simulation ni
   monde : il assemble les règles existantes et n'en ajoute aucune. Une ligne porte un sujet,
   un niveau (`favorable`, `precautions`, `defavorable`, ou `information` qui ne pèse pas sur le
   verdict), une raison chiffrée et une source lisible (« approximation de jeu » sinon).
2. **Lignes, dans l'ordre** : volume minimal de chaque espèce (`canAdd`) ; capacité de la
   population entière **au plafond**, comme `canAdd` dans le simulateur, chaque règle de
   besoin citée (`needRule`, désormais exporté) ; espèce hors du milieu (`livesIn`) ; groupe
   (`minGroup` : « peut vivre seul » ou effectif conseillé, trop petit = précautions) ; raisons
   du verdict de chaque paire (`reasonText`, `reasonSource`), ou une ligne favorable sans
   incompatibilité connue ; plantes (habitat, animaux envisagés qui la mangent) ; taille adulte
   et durée de vie (information).
3. **Interface** : `ui/purchase-verdict/`, ouverte par « Avant d'acheter : tester mon futur
   bac » dans le panneau du parcours « Mon premier aquarium » (ADR 0119), réutilisé plutôt que
   dupliqué. Panneau non modal en deux colonnes (saisie, verdict) qui défilent seules ; focus au
   titre à l'ouverture, Échap ou « Fermer » rendent le focus au bouton. Verdict en cartels : un
   titre « Verdict : … » (`aria-live`), une liste nommée « Lignes du verdict », niveau écrit en
   toutes lettres et doublé d'un liseré de couleur d'état.

## Options écartées

- **Capacité au volume conseillé** (2 L/cm en tropical) pour le niveau « précautions » : un bac
  planté de 60 L avec six néons et six crevettes cerises serait passé en précautions alors que
  le simulateur l'accepte. Le plafond est le seuil appliqué partout ailleurs.
- **Nouvelle règle sur la taille adulte** (longueur du poisson contre longueur du bac) : hors
  périmètre (aucune règle biologique nouvelle) ; la taille est donnée à titre d'information.
- **Fenêtre modale** : le parcours est une languette jamais bloquante ; le verdict reste un
  panneau qu'on referme, le bac vit derrière.

## Conséquences

- Aucun effet sur la simulation ni sur les sauvegardes : empreintes de non-régression
  inchangées.
- Les textes du verdict viennent des modules de règles : une règle corrigée change le verdict
  sans autre travail. Le module intégrable (#918) pourra réutiliser `purchaseVerdict` et le
  composant tels quels.
