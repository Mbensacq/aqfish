# Captures du cycle 481

- Branche : cycle/c481-alleger-world (PR #1257)
- Commit : 90bf423a4bb11855152c454bf6415a05b7069d3e
- Commande : CAPTURE_DIR=.../captures/c481 npm run captures (interrompue par le délai après 196 images sur 199 : scenario-catappa-three-quarter, side-en, three-quarter-en non régénérées)
- Graine : celle des scripts de capture (par défaut)
- Écart avec la série précédente : 195 identiques au pixel près (cmp). 1 différente : paludarium-three-quarter-oeufs (11 pixels sur le texte du bouton « Pause », anti-crénelage de police). La même capture produite sur main dans cet environnement est identique à celle de la branche : écart d'environnement, pas une régression. Les 3 manquantes sont reprises de la série précédente.
- Non fait : npm run verify local complet (arrêté ; 3 échecs e2e dus à la charge machine, repassés seuls, CI 7 tranches verte)
