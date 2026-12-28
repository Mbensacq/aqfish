# 0227 — Nuit des poissons du récif : tons d'environnement réservés à la nuit

- Statut : acceptée
- Date : 2026-12-28
- Auteur : Dev, cycle 567, issue #164

## Contexte

La nuit, les poissons (couleurs plates) sont assombris par `NIGHT_FLAT_BRIGHTNESS` (ADR 0019).
Mais au récif, la passe palette ramenait l'orange et le bleu assombris aux tons les plus proches,
`clownOrange` et `chirurgienBleu`, libres à toute heure (ADR 0039) : clowns et chirurgiens gardaient
leur couleur de midi (constat des ADR 0041 et 0042). La caudale jaune retombait sur `koiOr`.

## Décision

- **Trois tons de nuit** dans `ENVIRONMENT_TONES`, déclarés par le seul récif et nommés dans
  `ENVIRONMENT_NIGHT_TONE_NAMES` : `clownOrangeNuit`, `chirurgienBleuNuit`, `chirurgienJauneNuit`.
  Les deux derniers sont la couleur mesurée avant quantification à minuit. L'orange mesuré est
  `#cb5600` ; le ton est un peu plus rouge (`#d44e00`), sinon il captait les œufs mûrs du clown.
- **Pénalité** (`environmentNightPenalty`) : la plus forte de celle de l'environnement et de vingt
  fois celle de la nuit. Écartés en plein jour, libres en pleine nuit, ils n'entrent qu'en toute
  fin de crépuscule (et sortent au tout début de l'aube). `PalettePass` la recalcule quand l'heure
  ou l'environnement change ; le shader est inchangé.

## Options écartées

- **Tons ajoutés à `NIGHT_TONES`** : proposés partout, ils changeraient les nuits des autres
  environnements.
- **Même pénalité que les tons de nuit** : à 19 h, le jaune captait 211 pixels de corail orange et
  97 de corail jaune, qui se confondaient.
- **Écarter les tons de jour la nuit** : l'orange tombait sur `koiRouge`, le bleu sur un ton d'eau
  ou de roche.
- **Assombrir davantage les poissons** : changerait aussi les nuits des autres environnements.

## Conséquences

- À minuit, seuls les pixels des poissons changent (vues trois-quarts, face, côté, dessus). Rien ne
  change le jour, ni à 6 h, 18 h et 19 h, ni ailleurs qu'au récif.
- Les tons suivent la couleur, pas l'espèce : les œufs frais du clown, même orange, s'assombrissent
  aussi, de même qu'un autre poisson du récif jaune comme la caudale du chirurgien.
- Un futur poisson à ton propre doit recevoir son ton de nuit ; `palette.spec.ts` vérifie que ces
  tons ne captent aucun corail, quelle que soit l'intensité du jour.
- La passe parcourt trois couleurs de plus.
