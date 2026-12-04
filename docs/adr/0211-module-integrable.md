# 0211 — Module « avant d'acheter » intégrable, choisi par `#integrer`

- Statut : acceptée
- Date : 2026-12-04
- Auteur : Dev, cycle 372, issue #918 (lot 7 de l'édition grand public)

## Contexte

`docs/EDITION-GRAND-PUBLIC.md` § 3 demande une page autonome qui ne contient que le parcours
« avant d'acheter » et son verdict (ADR 0206, 0209), affichable dans une `iframe` sur le site
d'une association : sans réglages ni décor, aucun cookie, aucune donnée envoyée, taille
adaptable, lien « Ouvrir dans aqfish ». Le site est statique (GitHub Pages) et l'application n'a
pas de routeur (ADR 0079).

## Décision

1. **Fragment `#integrer`.** `main.ts` lit `location.hash` avant d'amorcer : `#integrer` (exact)
   amorce `EmbedPage` (`ui/embed/`), toute autre adresse amorce `App`. Un fragment ne demande
   rien au serveur et fonctionne sur un hébergement statique, comme les liens partagés.
2. **Deux racines chargées à la demande.** `App` et `EmbedPage` sont importés dynamiquement :
   le module ne télécharge ni Three.js ni la scène, et le simulateur ne change pas (même
   composant, même contrat de capture). Le lot initial ne contient plus que l'amorçage.
3. **Réutiliser le verdict, pas le dupliquer.** `PurchaseVerdict` reçoit `embedded` : panneau en
   flux, sans « Fermer », sans « Voir ce bac » (qui écrirait le bac dans l'adresse de l'`iframe`)
   et sans focus à l'ouverture (dans une `iframe`, il ferait défiler la page de l'association).
4. **Rien n'est gardé.** Le module n'injecte aucun service à stockage (ni parcours, ni guide, ni
   sauvegarde) : l'état vit dans les signaux du verdict et disparaît avec la page.
5. **Hauteur par `postMessage`.** À chaque changement de taille, le module envoie
   `{ type: 'aqfish:hauteur', hauteur }` à la fenêtre parente, cible `'*'` : le message ne porte
   que la hauteur, et le module ne connaît pas le site qui l'affiche. L'écouteur à copier est dans
   `docs/INTEGRATION-ASSOCIATIONS.md`. Sans écouteur, l'`iframe` garde sa hauteur et défile.

## Options écartées

- **Une seconde page HTML (`integrer.html`)** : une seconde entrée de build Angular, un second
  `index.html` à tenir à jour, pour le même résultat qu'un fragment.
- **Paramètre de requête (`?integrer`)** : les paramètres servent déjà au banc de captures et aux
  réglages de test ; un fragment ne part pas au serveur.
- **Masquer en CSS le reste de `App`** : Three.js, la scène, la sauvegarde automatique et le
  stockage seraient chargés quand même, contraire à « aucune donnée, aucun stockage ».
- **Hauteur seulement par une `iframe` fixe** : sur téléphone, une colonne unique fait plusieurs
  écrans ; une `iframe` fixe obligerait à défiler dans un cadre.

## Conséquences

- `data-purchase-view` et `data-purchase-close` n'existent pas dans le module ; les e2e du verdict
  dans le simulateur ne changent pas.
- Le message `aqfish:hauteur` est un contrat public : le renommer casse les sites qui l'écoutent.
- Les textes du module sont regroupés dans `ui/embed/embed-texts.ts` pour le catalogue de
  traduction (#1009).
