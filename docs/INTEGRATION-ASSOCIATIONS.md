# Intégrer « Avant d'acheter » sur le site d'une association

Le module « Avant d'acheter » d'aqfish aide une personne qui envisage un aquarium à décrire le
bac (volume, milieu, animaux, plantes) et lui donne un verdict sourcé : capacité, compatibilités,
difficulté, entretien, taille adulte et durée de vie des espèces, puis trois mois en accéléré.
Une association peut l'afficher sur ses propres pages (issue #918, ADR 0211).

Adresse du module : <https://mbensacq.github.io/aqfish/#integrer>

## Ce que le module fait, et ne fait pas

- Il n'affiche que le verdict « avant d'acheter » : ni bac en 3D, ni réglages, ni décor.
- **Aucun cookie, aucun stockage** (ni `localStorage` ni `sessionStorage`), **aucune donnée
  envoyée** : tout est calculé dans le navigateur du visiteur, à partir des fichiers du site
  aqfish. Aucune statistique d'usage, aucun service tiers (polices comprises).
- Il s'adapte à la largeur de l'`iframe`, du téléphone (360 px) à l'écran large.
- Le lien « Ouvrir dans aqfish » ouvre le simulateur complet dans un nouvel onglet.

## Code à copier

Le plus simple, avec une hauteur fixe (le module défile dans son cadre) :

```html
<iframe
  src="https://mbensacq.github.io/aqfish/#integrer"
  title="Avant d'acheter un aquarium (aqfish)"
  width="100%"
  height="900"
  style="border: 0; max-width: 100%;"
  loading="lazy"
></iframe>
```

### Hauteur automatique (recommandé)

Le module envoie sa hauteur à la page qui l'affiche à chaque changement de taille, par
`postMessage`. Le message ne contient que la hauteur, en pixels :

```json
{ "type": "aqfish:hauteur", "hauteur": 1240 }
```

Ajouter un `id` à l'`iframe`, puis ce script, n'importe où après elle :

```html
<iframe
  id="aqfish-avant-acheter"
  src="https://mbensacq.github.io/aqfish/#integrer"
  title="Avant d'acheter un aquarium (aqfish)"
  width="100%"
  height="900"
  style="border: 0; max-width: 100%;"
  loading="lazy"
></iframe>
<script>
  window.addEventListener("message", function (event) {
    if (event.origin !== "https://mbensacq.github.io") return;
    var data = event.data;
    if (!data || data.type !== "aqfish:hauteur" || !isFinite(data.hauteur))
      return;
    document.getElementById("aqfish-avant-acheter").style.height =
      data.hauteur + "px";
  });
</script>
```

Le contrôle de `event.origin` garantit que seule la page d'aqfish peut changer la hauteur. Si
vous hébergez votre propre copie d'aqfish, remplacez l'adresse et l'origine par les vôtres.

## Ouvrir un scénario pour la classe

Un enseignant peut donner à ses élèves un lien qui ouvre directement l'un des scénarios guidés
du simulateur complet (#1119) : l'adresse du simulateur suivie de `?scenario=` et de
l'identifiant du scénario.

| Scénario | Lien |
|---|---|
| Le cycle de l'azote | <https://mbensacq.github.io/aqfish/?scenario=cycle-azote> |
| Trop de poissons | <https://mbensacq.github.io/aqfish/?scenario=trop-de-poissons> |
| La panne de chauffage | <https://mbensacq.github.io/aqfish/?scenario=panne-chauffage> |
| Les plantes et les nitrates | <https://mbensacq.github.io/aqfish/?scenario=plantes-nitrates> |
| Le pH qui dérive | <https://mbensacq.github.io/aqfish/?scenario=ph-derive> |
| Le poisson malade | <https://mbensacq.github.io/aqfish/?scenario=poisson-malade> |
| Trop de lumière, trop d'algues | <https://mbensacq.github.io/aqfish/?scenario=trop-de-lumiere> |
| Le filtre encrassé | <https://mbensacq.github.io/aqfish/?scenario=filtre-encrasse> |
| Un coup de pouce aux bactéries | <https://mbensacq.github.io/aqfish/?scenario=amorce-bacteries> |
| Partir en vacances | <https://mbensacq.github.io/aqfish/?scenario=partir-en-vacances> |
| Un nouvel arrivant | <https://mbensacq.github.io/aqfish/?scenario=nouvel-arrivant> |
| Trop à manger | <https://mbensacq.github.io/aqfish/?scenario=trop-a-manger> |
| Une roche qui change l’eau | <https://mbensacq.github.io/aqfish/?scenario=roche-calcaire> |
| L’hiver au bassin | <https://mbensacq.github.io/aqfish/?scenario=hiver-bassin> |
| Le courant de la rivière | <https://mbensacq.github.io/aqfish/?scenario=courant-riviere> |

Le bouton « Copier le lien », à côté de chaque scénario dans le guide du débutant, donne la même
adresse. À l'ouverture, le scénario démarre sur son propre bac ; le bac que l'élève avait
enregistré sur cet appareil n'est pas modifié, et « Quitter le scénario » le retrouve. Un
identifiant inconnu affiche un message et le bac habituel. Le lien ne s'applique pas au module
intégrable (`#integrer`), qui n'a pas de scénarios.

## Conditions

- **Code** : aqfish est un logiciel libre sous licence
  [GNU AGPL-3.0](../LICENSE) ou toute version ultérieure. Afficher le module dans une `iframe`
  ne demande rien de plus ; héberger une version modifiée d'aqfish oblige à publier son code
  sous la même licence.
- **Textes** (verdicts, fiches des espèces, cette documentation) :
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr). Le module affiche déjà
  la mention ; si vous citez ses textes ailleurs, indiquez « aqfish » avec un lien vers le site,
  et partagez vos adaptations sous la même licence.
- **Sources** : chaque ligne du verdict nomme sa source (ou « approximation de jeu ») ; les
  références sont dans `docs/ESPECES.md`, `docs/SOINS.md` et `docs/ECOSYSTEME.md`. Le verdict
  aide à préparer un achat ; il ne remplace pas le conseil d'un aquariophile ou d'un vétérinaire.

## Citation suggérée

> Verdict « Avant d'acheter » : aqfish, simulateur d'aquarium libre,
> <https://mbensacq.github.io/aqfish/>.
