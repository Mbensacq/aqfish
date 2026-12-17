/**
 * Catalogue français des messages des gestes de soin (points blancs #1082, autres produits du
 * panneau « Soins » #1102, ADR 0212) : partie de `catalog-fr.ts`, fusionnée dans `FR`. Les textes sont ceux de
 * `sim/treatment-gesture-text.ts`, mot pour mot (un test le vérifie) : la simulation garde les
 * siens (`message` et `warning` des gestes, tests). Clés : `treatmentGesture.<clé du recueil>` ;
 * les pluriels d'espèces sont ceux de `careText.plural.*`.
 */
export const GESTURES_FR = {
  'treatmentGesture.sentences': '{first} {second}',
  'treatmentGesture.list': '{first}, {second}',
  'treatmentGesture.who.amphibians': 'les amphibiens (peau qui absorbe les produits)',
  'treatmentGesture.who.invertebrates': 'les invertébrés',
  'treatmentGesture.who.both': '{first} et {second}',
  'treatmentGesture.toxic.sel':
    'Sel refusé : toxique pour {who} ; présents : {species}. Traiter les poissons à part ; voir la page « Produits et traitements » du wiki.',
  'treatmentGesture.toxic.medicament':
    'Médicament refusé : toxique pour {who} ; présents : {species}. Traiter les poissons à part ; voir la page « Produits et traitements » du wiki.',
  'treatmentGesture.invalidDose': 'Dose invalide : une quantité positive est attendue.',
  'treatmentGesture.noPatient':
    'Aucun animal malade : pas de traitement à donner (un produit inutile use les poissons).',
  'treatmentGesture.finRot.medicament':
    "Médicament refusé : il ne soigne pas les nageoires effilochées ; la cause est l'eau. Changer une partie de l'eau.",
  'treatmentGesture.finRot.sel':
    "Sel refusé : il ne soigne pas les nageoires effilochées ; la cause est l'eau. Changer une partie de l'eau.",
  'treatmentGesture.finRot.chaleur':
    "Chaleur refusée : elle ne soigne pas les nageoires effilochées ; la cause est l'eau. Changer une partie de l'eau.",
  'treatmentGesture.salt.overdose':
    'Surdosage refusé : {salt} g/L dépasseraient les 5 g/L du traitement (Merck) ; voir la page « Produits et traitements » du wiki.',
  'treatmentGesture.salt.dose': 'Sel : {salt} g/L.',
  'treatmentGesture.salt.tooLittle': 'Il en faut 5 g/L pour agir.',
  'treatmentGesture.salt.tooCold': "Le sel n'agit qu'à 24 °C au moins (Merck).",
  'treatmentGesture.salt.sensitive':
    'Prudence : {species} tolèrent mal le sel (tétras : UF/IFAS ; autres : non vérifié).',
  'treatmentGesture.medication.overdose':
    'Surdosage refusé : la dose précédente agit encore ({current} dose) ; redoser le lendemain au plus tôt, tous les deux jours (notice).',
  'treatmentGesture.medication.added':
    "Dose ajoutée ({medication} dans l'eau) : redoser tous les deux jours, jusqu'à la fin.",
  'treatmentGesture.heat.ceiling':
    "Chaleur refusée : au-delà, l'eau sortirait de la plage tolérée.",
  'treatmentGesture.heat.ceiling.species':
    "Chaleur refusée : au-delà, l'eau sortirait de la plage tolérée ({species} : {ceiling} °C).",
  'treatmentGesture.heat.tooFast':
    "Chaleur refusée : attendre que l'eau rejoigne {target} °C ; un changement brusque stresse les poissons.",
  'treatmentGesture.heat.set':
    'Chauffage : {set} °C. Plus chaud, le cycle du parasite raccourcit, donc le traitement.',
  'treatmentGesture.heat.reached': 'Plafond atteint.',
  'treatmentGesture.heat.reached.species': 'Plafond atteint ({species} : {ceiling} °C).',
  'treatmentGesture.warning.velvet':
    'Velours : le sel et la chaleur ne le soignent pas ; seul le médicament le fait reculer (approximation de jeu).',
  'treatmentGesture.warning.fungus':
    'Champignons : le sel et la chaleur ne les soignent pas ; médicament et eau propre (approximation de jeu).',
  'treatmentGesture.warning.dropsy':
    'Hydropisie : ni le sel, ni la chaleur, ni ce médicament ne la soignent ; eau propre et quarantaine (approximation de jeu).',
  'treatmentGesture.warning.carbon':
    'Charbon actif présent : il retire le médicament de l’eau. Le retirer pendant le traitement.',
  'treatmentGesture.conditioner.invalidDose': 'Dose de conditionneur invalide.',
  'treatmentGesture.conditioner.noChlorine':
    'Aucun chlore dans l’eau : le conditionneur n’apporterait rien (voir la page « Produits et traitements » du wiki).',
  'treatmentGesture.conditioner.chlorine':
    'Chlore neutralisé (voir la page « Produits et traitements » du wiki).',
  'treatmentGesture.conditioner.ammonia':
    'Chlore neutralisé, ammoniaque liée pour deux jours : elle reste mesurée, le filtre doit suivre (voir la page « Produits et traitements » du wiki).',
  'treatmentGesture.carbon.removed': 'Charbon actif retiré du filtre.',
  'treatmentGesture.carbon.added':
    'Charbon actif dans le filtre : il retire médicaments et couleur des tanins.',
  'treatmentGesture.ph.value': '{units},{tenths}',
  'treatmentGesture.ph.set': 'pH : {ph}.',
  'treatmentGesture.ph.limit': 'Dose refusée : le pH est déjà à sa limite ({ph}).',
  'treatmentGesture.ph.tooSoon':
    'Dose refusée : attendre avant de corriger encore le pH. {warning}',
  'treatmentGesture.ph.warning':
    'Éviter les variations brusques : au plus 0,3 de pH par jour, elles stressent les animaux.',
  'treatmentGesture.starter.invalidDose': 'Dose d’amorce invalide.',
  'treatmentGesture.starter.matureFilter':
    'Filtre déjà mûr : l’amorce de bactéries n’apporterait rien (voir la page « Produits et traitements » du wiki).',
  'treatmentGesture.starter.stillActive':
    'Amorce encore active : attendre avant d’en verser de nouveau.',
  'treatmentGesture.starter.dosed':
    'Amorce de bactéries versée : le filtre (efficace à {percent} %) mûrit plus vite, sans effet immédiat sur l’eau (voir la page « Produits et traitements » du wiki).',
} as const;
