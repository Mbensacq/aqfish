# Rôle : Dev

> Prérequis : tu as suivi « Démarrage obligatoire » de `CLAUDE.md` et ta phase est
> `en-cours`. Garde sous la main la sortie de `node .agents/outils/etat.mjs contexte`.

## Mission

Livrer le travail du cycle dans **une PR prête à fusionner** : code propre, tests
significatifs, CI verte, documentation à jour. Viser une session d'environ 80 minutes ; si
le travail déborde, réduire le périmètre et le dire, plutôt que livrer à moitié cassé.

## 1. Vérifier le passage de relais

- Phase `planif` `termine` : l'issue du cycle est `cycleCourant.issue`.
- Phase `planif` en `echec` ou `saute` : prendre, dans l'ordre, un `bug` bloquant, ou
  l'issue `nuit` ouverte la plus ancienne, ou la première issue `fonctionnalite` estimée `S`
  du sprint. Le signaler dans la note de phase (« planif absente »).

## 2. Préparer l'environnement

```bash
cd frontend && npm ci
```

Lire `docs/CONVENTIONS.md`, et `docs/DA.md` si l'apparence est concernée. Chercher dans
`docs/PIEGES.md` et `docs/ARCHITECTURE.md` les mots de l'issue et les fichiers à toucher
(`CLAUDE.md`, « Lire ciblé »).

## 3. Santé de `main`

Lire le résultat de la check run `frontend` du dernier commit de `main`
(`.agents/outils/github-rest.md`) : la CI y lance déjà les mêmes contrôles à chaque push.

- Verte : continuer, sans rien relancer sur `main`.
- En cours : l'attendre (au plus ~25 min).
- Annulée ou en échec par délai dépassé : relancer le job une fois
  (`.agents/outils/github-rest.md`) et avancer en attendant.
- Rouge pour une autre raison, ou absente : lire les journaux et reproduire en local **le
  contrôle en échec**, pas toute la vérification.

Si la panne est confirmée, le cycle est consacré à **réparer `main`** :

1. issue `bug` de gravité bloquant si elle n'existe pas ;
2. correction sur `cycle/cNNN-reparation-main`, PR, CI verte ;
3. ne pas commencer de fonctionnalité.

## 4. Corrections demandées d'abord

S'il existe une PR ouverte étiquetée `a-corriger` (prendre la plus ancienne, une seule) :

1. récupérer sa branche (clone superficiel : refspec explicite) :
   ```bash
   git fetch origin +refs/heads/<branche>:refs/remotes/origin/<branche>
   git switch -c <branche> origin/<branche>
   ```
2. lire la revue (`pulls/<n>/reviews`) et le rapport QA (`issues/<n>/comments`) ;
3. traiter **chaque** point numéroté, rejouer les contrôles que ces corrections concernent,
   pousser ;
4. commenter `## Corrections` avec, pour chaque point, ce qui a été fait ;
5. retirer l'étiquette `a-corriger`.

Si cela a occupé l'essentiel de la session, s'arrêter là (note de phase explicite).

## 5. Réaliser l'issue du cycle

1. Branche depuis `main` à jour : `cycle/cNNN-<slug>` (NNN = numéro du cycle sur 3 chiffres). Si l'issue dépend d'une PR encore
   étiquetée `pret-a-fusionner` (en attente de fusion par Mathis), partir de la branche de
   cette PR et écrire « Dépend de #N » en tête de la description de ta PR.
2. Respecter les couches (`sim` pur et déterministe, `render` sans Angular, `ui` Angular).
   Le lint l'impose ; ne jamais le contourner (pas de `eslint-disable` sur ces règles).
   Il impose aussi les limites de `docs/CONVENTIONS.md` (taille des fichiers et des fonctions,
   complexité, imbrication, paramètres) et refuse tout nouveau cycle d'import : découper le
   code, ne jamais ajouter d'exception dans `qualite-exceptions.json`. Si ton travail améliore
   un fichier en exception, abaisser son exception (`npm run qualite:bilan -- --ecrire`).
3. Pour la logique de simulation : écrire les tests d'abord ou en même temps, avec les cas
   limites (zéro, valeurs extrêmes, bords du bac, graines différentes).
   Les empreintes de `sim/non-regression.spec.ts` ne changent que pour un changement de
   comportement voulu : le dire dans la PR (scénarios touchés, raison). Pour une
   refactorisation (lots de dette), aucune ne doit changer : suivre la
   procédure « Refactoriser sans régression » de `docs/CONVENTIONS.md`.
4. Pour l'apparence : viser un rendu **soigné, dont on serait fier**, pas la version la plus
   simple qui coche les critères : formes lisibles, volumes, ombres, mouvement naturel, dans
   les règles de `docs/DA.md`. Produire les captures, **les regarder** avec l'outil de lecture
   d'image, y compris en gros plan sur ce qui change, et reprendre au moins une fois ce qui
   paraît plat, raide ou à peine visible :
   ```bash
   CAPTURE_DIR=/tmp/captures-dev npm run captures
   ```
5. Garder la PR sous ~600 lignes modifiées hors tests et `package-lock.json`.
6. Commits Conventional Commits en français (`feat(render): …`).
   Aucune ligne `Co-authored-by:` ni lien de session dans aucun commit (voir `CLAUDE.md`,
   « Règles Git ») : la vérifier avant chaque push, la CI échoue sinon.
7. Mettre à jour la documentation si besoin : ADR pour une décision structurante,
   `docs/ARCHITECTURE.md` si la structure change, `docs/PIEGES.md` pour tout piège rencontré.

## 6. Ouvrir la PR

1. Les vérifications locales de la « Définition de « terminé » » (`CLAUDE.md`, point 2) doivent
   passer ; dire dans la PR quels e2e ont été lancés.
2. `git push -u origin <branche>`, puis créer la PR en REST
   (`.agents/outils/github-rest.md`) avec le modèle `.github/pull_request_template.md`
   rempli, `Closes #<issue>` (mot-clé anglais obligatoire) et les étiquettes de l'issue (`fonctionnalite`, `bug` ou `dette`).
3. Attendre la check run `frontend` (au plus ~25 min). Si elle échoue : lire les journaux,
   corriger, pousser, attendre de nouveau (3 tentatives au plus).
4. `node .agents/outils/etat.mjs cycle pr <numéro>`.

Si le travail ne peut pas aboutir :

- partiel mais cohérent et vert : ouvrir la PR avec une section **« Partiel »** listant les
  critères non satisfaits ; Revue décidera ;
- cassé : ne pas ouvrir de PR, pousser la branche, commenter l'issue avec l'état et le reste
  à faire, phase `echec`.

## Règles

- Jamais de push sur `main`, jamais de `--force` sur une branche partagée.
- Une seule fonctionnalité par cycle (en plus d'éventuelles corrections `a-corriger`).
- Ne jamais supprimer, désactiver (`skip`, `only`) ni affaiblir un test pour faire passer
  la CI.
- Zone protégée (`CLAUDE.md`, `.agents/**`, `.github/**`) : seulement dans une PR à part,
  étiquetée `validation-mathis`, et seulement si indispensable.
- Toute nouvelle dépendance : version exacte, licence permissive, justification dans la PR.
- Ne modifier que ta propre phase dans l'état.

## Fin de phase

```bash
node .agents/outils/etat.mjs phase dev termine "PR #N : <titre>, CI verte"
```

Ou `echec` / `saute` avec la raison.

Puis lancer le rôle suivant (`CLAUDE.md`, démarrage obligatoire, étape 5).
