# 0215 — Hôte du bac : contrôleurs exposés plutôt que délégations d'une ligne

- Statut : acceptée
- Date : 2026-12-14
- Auteur : Dev, cycle 453, issue #1188

## Contexte

Les lots d'assainissement #695 et #696 (ADR 0155 et 0156) ont sorti la logique de
`ui/aquarium-host/aquarium-host.ts` dans des contrôleurs. L'hôte gardait pourtant, pour chaque
geste du gabarit, une méthode publique d'une ligne qui ne faisait que relayer l'appel
(`selectTank(id)` → `tanks.select(id)`). Au cycle 453, l'hôte comptait 948 lignes de code
(exception `max-lines`, limite 600), dont une soixantaine de ces relais. Deux contrôleurs étaient
déjà publics et appelés directement par `app.html` : `readouts` (`pondSeasons`) et `settingsCtl`.

## Décision

Pour les gestes d'une famille cohérente, l'hôte expose le contrôleur en propriété `readonly`
publique et le gabarit, `app.ts` et les tests l'appellent directement
(`aquarium.tanks.select($event)`). L'hôte ne garde une méthode que si elle porte de la logique
(`goToPreset`, `toggleRain`, `feedAtCenter`) ou si un contrat externe la nomme
(`ScenarioHost.importSave`).

Contrôleurs exposés au cycle 453 : `decorEdit` et `roomEdit` (édition du décor et de la pièce),
`tanks` et `roomLayout` (bacs posés, quarantaine, catalogue), `care` (séance d'entretien),
`waterCare` (soins de l'eau) et `settingsCtl` (réglages de l'eau, déjà public).

Les **signaux** lus par le gabarit (`decorSelection`, `tankList`, `careSession`…) restent des
alias sur l'hôte : ils ne coûtent qu'une ligne et les assertions des tests de l'hôte les lisent.

## Options écartées

- **Petit objet de délégations** (`readonly editing = { select: … }`) : autant de lignes que les
  méthodes, et un nom de plus entre le gabarit et le contrôleur.
- **Délégations en propriétés fléchées d'une ligne** : réduit le compte de lignes sans réduire la
  façade ; c'est contourner la limite plutôt que la respecter.

## Conséquences

- `aquarium-host.ts` passe de 948 à 786 lignes de code ; l'exception est abaissée d'autant.
- Le gabarit dépend des noms des méthodes des contrôleurs exposés : renommer une méthode d'un
  contrôleur exposé, c'est chercher ses appels dans `app.html`, `app.ts` et les tests de l'hôte.
- Les familles restantes (affichage, horloge, caméra libre, outils, effectifs, sauvegarde)
  peuvent suivre la même voie dans un prochain lot de dette.
