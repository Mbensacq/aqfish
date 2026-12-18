# Captures du cycle 482

- Branche : cycle/c482-retro-captures-catappa (PR #1265)
- Commit : fb8ee3ae0ed095d53c60ecb59eeb9b99a294ea49
- Commande : CAPTURE_DIR=.../captures/c482 npm run captures (interrompue par le délai après 214 tests ; les captures restantes reprises par exécutions ciblées)
- Graine : celle des scripts de capture (par défaut)
- Série précédente (latest, c481) : 197 images identiques au pixel près (cmp) ; paludarium-three-quarter-oeufs diffère de 15 pixels, écart maximal d'une valeur de couleur (coins arrondis du cadre du tableau de bord, voulu par #1250) ; les autres images sont nouvelles par rapport à la série partielle précédente.
- Déterminisme (#1250) : three-quarter-salvinia, top-salvinia-minuit et top-salvinia identiques entre deux exécutions ciblées successives ; les 6 captures « oeufs » identiques à la série complète.
- scenario-catappa-three-quarter : non régénérée (aucun test ne porte ce nom en filtre), reprise de la série précédente (le code du scénario n'a changé que par un texte d'indice, invisible).
- Non fait : npm run verify complet en local (e2e complets en CI) ; tests unitaires ciblés (catappa, scenario-texts, non-regression : 58 verts) et lint verts.
