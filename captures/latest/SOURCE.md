# Captures c460

- Branche : cycle/c460-scenarios-ration-courant
- PR : #1208
- Commit : 521daae68acb0ad5ff0d4115b28e4ef2bb5c9e26
- Graine : celle de `e2e/captures.spec.ts` (SEED)
- Série : 224 captures par `npm run captures` (219/219 tests verts)
- Écarts à la série précédente : 2 sur les captures communes. `front-avant-acheter.png` (bande de 2 px, non déterministe, connue) et `paludarium-three-quarter-oeufs.png` (11 pixels d'anti-crénelage du texte du bouton « Pause », stable sur deux rejeux de la branche, sans rapport avec la PR). Les 5 angles de base (three-quarter, front, top, side, bottom) sont identiques à l'octet.
- Absente de cette série : `scenario-hiver-bassin-top-en.png` (produite par un test e2e de la PR, non rejouée ici).
