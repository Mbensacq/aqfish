# 0194 — Tapotement sur la vitre : état transitoire du monde, fuite après la nage

- Statut : acceptée
- Date : 2026-11-29
- Auteur : Dev, cycle 336, issue #905

## Contexte

L'issue #905 demande qu'un clic ou un toucher rapide sur la vitre (hors décor et animaux)
envoie une onde : les poissons proches sursautent et s'écartent 1 à 2 s, les espèces
craintives (néons, rasboras) plus que les curieuses (gouramis), et plus de 5 tapotements en
10 s simulées font baisser légèrement le bien-être. Sans tapotement, les empreintes de
non-régression et les captures doivent rester identiques à l'octet.

## Décision

1. **Règles pures dans `sim/glass-tap.ts`** : `glassTapResponse(animal, tap)` (intensité
   `1 − d / TAP_RADIUS` fois la sensibilité de l'espèce, nulle au-delà de 0,25 m, nulle pour
   les marcheurs et les amphibiens), `tapGlass` (état après un tapotement), `tapStressed`
   (plus de `TAP_STRESS_COUNT` = 5 tapotements dans la fenêtre de 10 s, borne incluse :
   5 ne stressent pas), `fleeGlassTapInPlace` et `stressGlassTapInPlace`.
2. **État transitoire `World.glassTap`**, facultatif : dernier point d'impact, son temps, les
   animaux qui sursautent (identifiant, intensité, durée de fuite `1 + intensité` s, calculées
   **au tapotement**) et les temps des tapotements récents. Il est retiré du monde dès qu'il
   n'agit plus (`stepGlassTapInPlace`, après la santé) et n'est **jamais sauvegardé** :
   un monde jamais tapoté est exactement celui d'avant (JSON identique, empreintes
   inchangées).
3. **Fuite après le pas de nage** (`afterSwimInPlace`, `sim/swim-aftermath.ts`, avec le
   courant) : le nageur vire vers l'opposé du point d'impact (6 rad/s à intensité 1) et nage
   vers `maxSpeed` ; le pas suivant le déplace, évitement des parois compris. Aucun tirage :
   les flux aléatoires des animaux ne changent pas.
4. **Stress** : tant que les tapotements sont trop nombreux, la santé des nageurs baisse de
   `(1 − plancher) / 240` par seconde (environ 4 % de l'échelle pour 10 s), en plus du
   bien-être habituel, jamais sous le plancher.
5. **Interface** : un clic sur le canvas sans outil en main, qui ne vise ni la surface de
   l'eau (il nourrit, comportement inchangé) ni un élément du décor, et dont le rayon entre
   dans l'eau par une face verticale (`render/glass-pick.ts`), est un tapotement. Le bassin
   n'a pas de vitre. Le dernier tapotement est publié sur `data-aqfish-tapotement`.
6. **Rendu** : `render/glass-tap-layer.ts`, un anneau couleur `eauTresClaire` posé contre la
   vitre la plus proche, qui s'élargit et s'efface en 0,6 s simulée ; créé et ajouté à la
   scène en dernier, masqué sans tapotement. Paramètre de capture `tapotement=1` (vitre avant,
   au temps de capture), série `front-tapotement`.

## Options écartées

- **Fuite comme point visé** (`swimmerTarget`) : le point visé déclenche aussi la ruée et le
  rappel de vitesse de la nourriture, et aurait changé la priorité des comportements.
- **Durée de fuite recalculée à chaque pas** sur la distance courante : un poisson sorti du
  rayon cesserait de fuir avant 1 s ; la durée est fixée au tapotement.
- **Tapotement prioritaire sur le nourrissage** quand le rayon traverse la vitre puis atteint
  la surface par-dessous (vue de face, moitié haute) : aurait changé le nourrissage existant.
  Ces clics nourrissent toujours ; seuls ceux qui ne nourrissent pas tapotent.
- **Sauvegarde de l'état** : quelques secondes d'effet ne valent pas un champ du format.

## Conséquences

- Aucun animal n'est encore sélectionnable au clic : « hors des animaux » n'exclut donc que
  le décor. Si une sélection au clic arrive, elle passera avant le tapotement.
- Les amphibiens hors de l'eau et le son du tapotement restent hors périmètre (#905).
