# Captures du cycle 513

- Branche `cycle/c511-corydoras-distributeur`, PR #1332, commit `8f906204`
- Commande : `npm run captures` (219 tests)
- Graine et temps : ceux du contrat de capture (`docs/ARCHITECTURE.md`)
- Comparaison avec la série 512 : 44 images diffèrent de 9 à 45 pixels (zones de 3 × 3 pixels).
  Cause : dérive de rendu de cette machine, pas la PR : `telephone-three-quarter` et
  `three-quarter-meubles` rejoués deux fois sur la branche (identiques entre eux) et sur `main`
  (identiques à la branche) donnent les mêmes octets, différents de la série 512.
  `three-quarter-distributeur-attente.png` est identique à la série 512 au fichier près.
