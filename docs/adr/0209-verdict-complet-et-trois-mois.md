# 0209 — Verdict « avant d'acheter » complet : entretien, trois mois en accéléré, « Voir ce bac »

- Statut : acceptée
- Date : 2026-12-03
- Auteur : Dev, cycle 365, issue #996 (partie B de #916)

## Contexte

La partie A (#981, ADR 0206) donne capacité, milieu, groupe, compatibilités, plantes, taille
adulte et durée de vie. `docs/EDITION-GRAND-PUBLIC.md` § 3 demande encore la difficulté et
l'entretien (temps par semaine, gestes, matériel), « trois mois en accéléré » (cycle de l'azote
compris) et un passage vers le simulateur libre avec le bac saisi.

## Décision

1. **Types de ligne à part** (`sim/purchase-line.ts`) : niveau, sujet, ligne, `worstLevel`,
   partagés par le verdict, l'entretien et le résumé des trois mois, sans cycle d'import.
2. **Difficulté, entretien, matériel** (`sim/purchase-care.ts`) : trois lignes par bac, en données
   par milieu. Difficulté facile (tropical, eau froide : favorable), moyenne (bassin, paludarium :
   à savoir), exigeante (récif : avec précautions), chacune motivée par `docs/SOINS.md`.
   Temps par semaine : 20 min, plus 10 min par tranche de 50 L, plus 10 min avec des plantes
   (approximation de jeu). Gestes aux périodes du calendrier d'entretien (`MAINTENANCE_PERIOD_DAYS`,
   approximation de jeu) et matériel commun plus celui du milieu.
3. **Bac envisagé en monde** (`sim/planned-tank.ts`) : graine fixe, dimensions du milieu mises à
   l'échelle du volume dans les milieux réglables (bornées), volume du milieu ailleurs ; une plante
   par espèce choisie, en rangée au fond ; aucun autre décor.
4. **Trois mois en accéléré** (`sim/purchase-forecast.ts`) : mise en eau avec un filtre neuf
   (`startFilterCyclingInPlace`), cyclage **sans animal** jusqu'à `isWaterCycled` (le seuil du
   parcours « Mon premier aquarium »), puis animaux et entretien normal (un repas par jour de jeu,
   30 % d'eau chaque semaine) jusqu'au 90ᵉ jour, au volume du plan, à gros pas
   (`advanceEcosystemInPlace`). Relevé : jour d'arrivée, filtre mûr, pics NH₃/NO₂/NO₃, pire
   qualité, santé minimale, animaux perdus, algues. Résumé en lignes de cartel
   (`sim/purchase-forecast-lines.ts`). Environ 50 à 200 ms par plan.
5. **Interface** : sous le verdict, « Lancer les trois mois » (au clic, résumé effacé dès que le
   plan change) et « Voir ce bac », qui écrit le bac dans l'adresse comme un lien partagé
   (`#partage=…`, ADR 0105) puis ferme le panneau : le simulateur propose « Importer cet
   aquarium », rien n'est remplacé sans confirmation.

## Options écartées

- **Animaux dès le jour 1** (cyclage avec poissons) : défavorable pour tout bac neuf, ce qui
  masquerait la différence entre un bon et un mauvais projet ; le parcours du premier bac conseille
  déjà d'attendre l'eau prête.
- **Résumé recalculé à chaque saisie** : une simulation de 90 jours par frappe ; le clic suffit.
- **Remplacer directement le bac affiché** pour « Voir ce bac » : perte silencieuse de l'aquarium
  en cours. La proposition d'import existante demande confirmation.
- **Réutiliser le harnais `sim/testing/ecosystem-scenario.ts`** : il est hors du build de
  l'application ; la boucle de production est courte et propre au cyclage sans animal.

## Conséquences

- Aucun effet sur la simulation du bac affiché ni sur les sauvegardes : empreintes de
  non-régression inchangées.
- Le modèle actuel juge un poisson rouge seul dans 120 L stable sur trois mois (scénario S2) ;
  deux poissons rouges dans 120 L sont refusés par la capacité (S3, OATA : 150 L), d'où le cas de
  test défavorable motivé.
- Le module intégrable (#918) pourra réutiliser le composant tel quel.
