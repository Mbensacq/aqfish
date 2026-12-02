# Édition grand public et éducative

Décision de Mathis du 2026-11-29. Ce document fait foi pour les lots `idee-mathis` qui
le citent ; il complète `docs/ECOSYSTEME.md` (réalisme) et `docs/INTERFACE.md` (charte).

## 1. Objectif

aqfish devient un outil sérieux, propre, clair et intuitif, utile **hors de l'école** autant
qu'en classe. Premier public : **une personne qui veut se renseigner avant d'acheter un
poisson**, par exemple depuis le site d'une association d'aquariophilie. Elle doit pouvoir
décrire son futur bac, y mettre les animaux qu'elle envisage, et voir ce qui est simple, ce qui
est difficile et ce qui ne marchera pas, avec des raisons vraies. L'usage en classe (SVT de
4e et de 3e) vient ensuite, sur la même application.

Règle qui prime sur toutes les autres : **un bac de départ est stable avec l'entretien normal ;
il ne se dérègle que parce que l'utilisateur y change quelque chose.** Un bac déséquilibré dans
la réalité l'est aussi dans le jeu (`docs/ECOSYSTEME.md`).

## 2. Publics et appareils

| Public | Priorité | Besoin principal |
|---|---|---|
| Grand public avant achat | 1 | Simuler son futur bac, comprendre un verdict |
| Associations d'aquariophilie | 1 | Un lien vers aqfish **et** un module « avant d'acheter » intégrable dans leur page |
| Élèves et enseignants | 2 | Scénarios guidés, mesures exportables (plus tard) |

Appareils qui doivent tourner correctement : PC et portables récents, **vieux PC de collège**
(carte graphique faible), tablettes. Le téléphone reste utilisable mais n'est pas prioritaire.

Un seul mode d'interface, avec une **aide progressive** : simple au départ, détails (mg/L, pH,
dureté) dévoilés à la demande. Pas de profils séparés.

## 3. Accueil et parcours

- **Deux portes** à l'ouverture : « Préparer mon futur bac » (parcours guidé) et « Explorer un
  bac » (le simulateur libre, avec le bac de départ stable du milieu choisi). Le parcours
  existant « Mon premier aquarium » (`ui/first-tank-path`, ADR 0119) et le guide du débutant
  sont réutilisés, pas dupliqués.
- **Prise en main** : trois bulles passables (tourner la caméra, toucher un animal, ouvrir les
  réglages), affichées une seule fois, réaffichables depuis l'aide.
- **Verdict « avant d'acheter »**, en cartels (`docs/INTERFACE.md`), chaque ligne sourcée :
  - capacité du bac et compatibilités (espèces, eau, comportement) ;
  - difficulté et entretien : temps par semaine, gestes, matériel nécessaire ;
  - taille adulte et durée de vie de chaque espèce (exemple : poisson rouge) ;
  - **trois mois en accéléré** : le bac évolue, démarrage du cycle de l'azote compris, avec un
    résumé de ce qui s'est passé.
- **Module intégrable** : une page autonome, sans réglages ni décor, qui ne contient que le
  parcours « avant d'acheter » et le verdict, conçue pour être affichée dans une `iframe` sur
  le site d'une association (aucun cookie, aucune donnée envoyée, taille adaptable). Lien
  « Ouvrir dans aqfish » vers le bac complet.
- **Langues** : français et anglais. Les textes passent par un catalogue dès le premier lot
  d'internationalisation ; plus aucun texte d'interface en dur ensuite.

## 4. Repérer les animaux

- Nom courant et nom scientifique au survol (souris) ou au toucher, sous forme de petit cartel.
- Contour de l'animal suivi par la caméra (#893).
- Légende des espèces présentes : un clic montre où sont les individus.
- Robes fidèles : motifs et couleurs vérifiés sur des descriptions de référence.

## 5. Rendu plus fin

- Voxels plus fins pour les animaux, les plantes et le décor, et pixel d'écran plus petit, pour
  que les détails soient visibles à zoom normal. Prototype en finesse ×2 et ×3 sur le néon, le
  guppy et la koï, puis choix de Mathis : **×3**, taille du pixel adaptative et bouton « mode
  faible capacité » (ADR 0193, lots #926 à #934).
- Pixel art conservé (aucun lissage, contours), **palette élargie** pour des robes fidèles.
- Formes fidèles : silhouettes générées à partir des proportions réelles de chaque espèce
  (profil, vue de dessus, nageoires), et non plus dessinées en lignes de caractères. Données
  tirées de sources publiques, chaque espèce validée par un aquariophile ; aucune image copiée.
- Variations entre individus : taille et âge, mâle et femelle, variétés d'élevage, santé visible
  (nageoires abîmées, maigreur, couleurs ternes).
- Les 30 espèces actuelles sont rendues fidèles **avant** tout ajout ; les ajouts suivants
  visent les espèces les plus vendues et les plus souvent mal maintenues.

## 6. Plantes

- Une quinzaine d'espèces réelles, robustes et courantes (exemples à confirmer par les
  sources : anubias, fougère de Java, cryptocoryne, vallisnérie, hygrophile, mousse de Java,
  plantes flottantes), chacune avec sa forme.
- Comportements simulés : besoin en lumière (croissance lente ou rapide), plantes mangées par
  certaines espèces (poisson rouge, ampullaire…), concurrence avec les algues, plantes
  épiphytes fixées sur bois ou roche, jamais plantées dans le sol.

## 7. Nourriture

- Familles : flottante ou coulante (paillettes, granulés flottants, pastilles, granulés
  coulants), végétale (spiruline, légumes blanchis), congelée ou vivante (artémias, daphnies,
  vers de vase), spéciale invertébrés (nourriture pour crevettes, complément calcium pour
  escargots). Étend `sim/food-kind.ts` (#892).
- Crevettes et escargots **broutent** le film d'algues, les algues et les restes ; si le bac en
  manque, ils maigrissent et il faut compléter.
- Conséquences : trop (restes, ammoniaque, algues), pas assez (maigreur, agressivité, plantes
  ou petits animaux mangés), inadaptée (refus, carences, couleurs ternes, maladies),
  compétition (les nageurs rapides mangent tout, les poissons de fond ont faim).
- Le cartel de chaque espèce indique discrètement quoi et combien donner ; l'utilisateur peut
  l'ignorer et voir les conséquences. Jamais de dosage automatique imposé.

## 8. Bacs de départ stables

- Chaque milieu (tropical, bassin à koïs, paludarium, récif, eau froide) a un bac de départ
  peuplé et planté, **stable avec l'entretien normal** : un repas par jour de jeu adapté aux
  espèces, 20 à 30 % d'eau changée chaque semaine de jeu.
- Preuve par test : scénario S12 de `docs/ECOSYSTEME.md` étendu à 90 jours de jeu pour chaque
  milieu, verdict « bonne », aucun mort, NH₃ et NO₂ sous les seuils de `docs/ECOSYSTEME.md`.
  Aujourd'hui, S12 tropical est « à surveiller » : à corriger par la composition du bac
  (plantes, population), jamais en assouplissant le modèle.
- Contre-épreuves : sans changement d'eau, ou avec une population doublée, le même bac se
  dégrade dans un délai réaliste.
- Repas : la faim est recalée sur le jour de jeu (#964, ADR 0203) ; un repas par jour suffit
  et les scénarios de stabilité nourrissent ainsi (`NORMAL_CARE`).

## 9. Qualité et usage en établissement

- Bouton « mode faible capacité » et taille du pixel adaptative (ADR 0193, #926).
- Fonctionnement hors ligne après une première visite (application web installable).
- Page « À propos » : ce qu'est aqfish, comment il est fait, licence (AGPL-3.0 pour le code,
  CC BY-SA 4.0 pour les textes), confidentialité (aucune donnée collectée, sauvegarde locale
  seulement), déclaration d'accessibilité.
- Sources visibles dans l'application : chaque fiche d'espèce et chaque règle de
  l'écosystème affiche sa référence.

## 10. Ordre des lots

1. Plantes : données et comportements (§ 6).
2. Nourritures et broutage des invertébrés (§ 7).
3. Bacs de départ stables par milieu (§ 8).
4. Plantes : formes et rendu (§ 6 ; à la finesse de l'ADR du § 5 si elle est fusionnée).
5. Parcours « Préparer mon futur bac » et verdict (§ 3).
6. Accueil à deux portes et prise en main (§ 3).
7. Module intégrable (§ 3).
8. Repérer les animaux (§ 4).
9. Internationalisation français et anglais (§ 3).
10. Hors ligne (§ 9).
11. Page « À propos » et sources visibles (§ 9).

Issues : #912 à #922, dans cet ordre, puis le rendu plus fin (§ 5) : #926 à #934.
