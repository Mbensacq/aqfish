# 0229 — Sortie de poche : la blennie change de place

- Statut : acceptée
- Date : 2026-12-30
- Auteur : Dev, cycle 577, issue #424 (point 5)

## Contexte

Depuis l'ADR 0228, la blennie contourne les coraux au lieu de les survoler. Au récif, elle peut
rester enfermée entre des colonies, ou entre un corail et une vitre : l'évitement la renvoie sans
fin vers le centre de la poche. Relevé sur `main`, 15 minutes simulées sans repas, 28 graines, une
ou deux blennies, seules ou avec les six autres espèces (112 simulations) : dans 49 d'entre elles,
elle reste plus de 30 s dans un cercle de 5 cm de rayon, et parfois 894 s sur 900. La distance
nagée ne le montre pas : elle tourne sur place.

## Décision

`sim/pocket-exit.ts`, pour les espèces de `LOITERERS` (la blennie seule) :

- **Attente** : le poisson retient le point autour duquel il reste et la durée passée à moins de
  10 cm de lui (`Fish.loiterX`, `loiterZ`, `loiterTime`). Ces champs décident de la nage : ils font
  partie de l'état et des sauvegardes (facultatifs, donc les anciennes sauvegardes restent lisibles).
- **Départ** : après 8 s, il vise le bout du trajet droit et dégagé le plus loin du point
  d'attente, parmi 16 caps, à sa hauteur puis au plafond de son étage (au-dessus des coraux bas). Il
  s'y rend en évitement rapproché, comme vers un terrier.
- **Contact** : à moins de 3 cm d'un obstacle, il s'en écarte aussitôt. En nage libre, un poisson à
  sa marge suit la normale de la face qu'il touche, pas celle du bout de sa prospection (règle de
  #1356) : nez contre un corail, la prospection tombait dans la boîte et le poussait au travers.

Il reste sur place pendant son repos de nuit, et s'il a faim alors qu'il y a de la nourriture dans
le bac. Aucun tirage : les autres espèces nagent au bit près comme avant.

| 28 graines, 900 s, 112 simulations         | Avant  | Après  |
| ------------------------------------------ | ------ | ------ |
| Plus long séjour dans un rayon de 5 cm     | 894 s  | 19 s   |
| Simulations avec un séjour de plus de 30 s | 49     | 0      |
| Pire part au-dessus de 30 % de hauteur     | 0,8 %  | 1,0 %  |
| Hauteur maximale                           | 35,5 % | 34,7 % |

## Options écartées

- **Calendrier sans état**, comme les autres comportements (`sim/behaviors.ts`) : il ignore si le
  poisson est bloqué, donc ne garantit aucune durée maximale.
- **Règle de contact seule** : le poisson restait enfermé (893 s).
- **Départ sans évitement rapproché** : la marge ordinaire refermait la poche (294 s à la graine 9).

## Conséquences

- La blennie passe plus près des coraux qu'avant : au pire à 1,7 cm sur `main`, à moins de 6 mm dans
  6 simulations sur 112 ici, dont 3 où son centre touche la surface, sans jamais y entrer.
- Les durées de 7 à 9 s tiennent toutes les bornes ; 8 s est retenue parce que la blennie reste
  dégagée sur les captures `recif-*-lot3` (à 9 s, un corail la cachait de face).
- Une sauvegarde de blennie porte trois nombres de plus.
- Une autre espèce enfermée s'ajoute à `LOITERERS`, avec ses mesures.
