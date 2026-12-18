# Captures du cycle 483

- Branche : cycle/c483-charbon-medicament (PR #1266)
- Commit : d95e5a63c5c5168d7e9837cd322a0c4b448019e3
- Commande : CAPTURE_DIR=.../captures/c483 npm run captures (interrompue par le délai après 189 tests ; la fin reprise par une exécution ciblée de 32 tests), plus scenario-catappa et scenario-charbon par e2e avec CAPTURE_DIR
- Graine : celle des scripts de capture (par défaut)
- Série précédente (latest, c482) : toutes les images communes identiques au pixel près (cmp), sauf three-quarter-guide, three-quarter-minuit-guide et telephone-guide (compteur « scénario réussi sur 27 » devenu 28 : voulu) et scenario-catappa-three-quarter (animation du bac, panneau identique).
- Nouvelles : scenario-charbon-three-quarter, alerte-animaux.
- Non fait : npm run test complet en local (dépasse le délai de 10 min) ; tests unitaires ciblés (charbon, import, non-régression, textes : 399 verts), format, lint, e2e ciblés verts ; CI verte sur d95e5a63.
