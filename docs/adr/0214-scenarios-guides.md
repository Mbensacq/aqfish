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
