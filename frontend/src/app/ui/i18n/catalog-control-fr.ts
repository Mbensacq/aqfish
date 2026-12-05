/**
 * Catalogue français des sections du panneau « Réglages » (#1032, ADR 0212) : sections « Bacs »
 * et « Produits ». Fusionné dans le catalogue de référence (`catalog-fr.ts`), à part pour garder
 * chaque fichier lisible ; les autres sections de `control-panel/` s'y ajouteront (#1028). Les
 * noms d'espèces, de milieux, de modes et d'alertes viennent de `sim/` et restent hors de ce
 * catalogue pour l'instant.
 */
export const CONTROL_FR = {
  // Section « Bacs » (#306) : mode du bac affiché et sa confirmation (#278).
  'tanks.title': 'Bacs',
  'tanks.modeLabel': 'Mode du bac affiché : {mode}. Changer de mode',
  'tanks.mode': 'Mode : {mode}',
  'tanks.confirm.toDecor': 'Passer en mode décor ?',
  'tanks.confirm.toCare': 'Revenir au mode soins ?',
  'tanks.confirm.decorText':
    '« {name} » devient un aquarium purement graphique : l’eau, la faim et la santé sont mises en pause, pas effacées, et reprendront au retour en mode soins. Toute espèce peut y être ajoutée, sans alerte.',
  'tanks.confirm.careText':
    '« {name} » redevient une simulation : l’eau, la faim et la santé reprennent où elles en étaient.',
  'tanks.confirm.unsuitableText':
    '« {name} » redevient une simulation : l’eau, la faim et la santé reprennent où elles en étaient. Ces animaux ne conviennent pas à ce bac : les retirer, ou les garder avec les avertissements habituels.',
  'tanks.confirm.unsuitableLabel': 'Animaux inadaptés à ce bac',
  'tanks.confirm.removeAll': 'Tout retirer',
  'tanks.confirm.yesDecor': 'Passer en mode décor',
  'tanks.confirm.keepAll': 'Tout garder',
  'tanks.confirm.yesCare': 'Revenir au mode soins',
  'tanks.confirm.cancel': 'Annuler',
  'tanks.confirm.thisTank': 'ce bac',
  // Liste des bacs de la pièce (#306) : nom accessible et sous-titre de chaque ligne.
  'tanks.list': 'Liste des bacs',
  'tanks.row.selected': 'bac sélectionné',
  'tanks.row.noAlert': 'aucune alerte',
  'tanks.row.alert': 'alerte {level}',
  'tanks.row.decorMode': 'mode décor',
  'tanks.row.notSelectable': 'posé, pas encore sélectionnable',
  'tanks.row.decor': 'décor',
  'tanks.row.placed': 'posé',
  // Transfert à l'épuisette (#306), quarantaine (#547), renommage (#316).
  'tanks.transfer.group': 'Transférer un animal',
  'tanks.transfer.animal': 'Animal',
  'tanks.transfer.to': 'Vers',
  'tanks.transfer.button': 'Transférer à l’épuisette',
  'tanks.quarantine.installLabel': 'Installer un bac de quarantaine',
  'tanks.quarantine.install': 'Isoler en quarantaine',
  'tanks.quarantine.group': 'Quarantaine',
  'tanks.rename.group': 'Renommer un bac',
  'tanks.rename.tank': 'Bac',
  'tanks.rename.name': 'Nouveau nom',
  'tanks.rename.button': 'Renommer',

  // Section « Produits » (#762) : amorce de bactéries (#529).
  'products.title': 'Produits',
  'products.filter': 'Filtre',
  'products.bacteria': 'Bactéries',
  'products.bacteria.label': 'Verser une dose d’amorce de bactéries nitrifiantes',
  'products.bacteria.title':
    'Source : docs/SOINS.md § 1.1 (étiquette Stability, secondaire) ; gain du filtre : approximation de jeu.',
  // Eau du robinet et conditionneurs (#530).
  'products.tapGroup': 'Eau du robinet et conditionneurs',
  'products.tap': 'Robinet',
  'products.tap.label': 'Eau du robinet non traitée',
  'products.tap.title':
    'Non traitée : chaque changement d’eau ajoute du chlore (docs/SOINS.md § 2 ; teneur : approximation de jeu).',
  'products.dechlorinate': 'Déchlorer',
  'products.dechlorinate.label': 'Verser du conditionneur au thiosulfate (chlore)',
  'products.dechlorinate.title': 'Source : docs/SOINS.md § 2 (Merck).',
  'products.binder': 'Liant',
  'products.binder.label': 'Verser du conditionneur liant l’ammoniaque',
  'products.binder.title':
    'Source : docs/SOINS.md § 2 (étiquette via revendeurs, secondaire) ; 48 h revendiquées, non vérifiées.',
  // Charbon actif et régulateur de pH (#531).
  'products.carbonGroup': 'Charbon actif et régulateur de pH',
  'products.carbon': 'Charbon',
  'products.carbon.label': 'Charbon actif dans le filtre',
  'products.carbon.title':
    'Retire médicaments et couleur des tanins ; à enlever pendant un traitement (docs/SOINS.md, Merck).',
  'products.phDown': 'pH −',
  'products.phDown.label': 'Baisser le pH d’un cran',
  'products.phUp': 'pH +',
  'products.phUp.label': 'Monter le pH d’un cran',
  'products.ph.title':
    'Au plus 0,3 de pH par jour : les variations brusques stressent les animaux (approximation de jeu).',
  // Feuilles de catappa (#239, ADR 0071).
  'products.catappa': 'Feuilles de catappa',
  'products.catappa.note': 'Effet simplifié : ne remplace pas un test de pH.',
  'products.catappa.remove': 'Retirer une feuille de catappa',
  'products.catappa.add': 'Ajouter une feuille de catappa',
} as const satisfies Readonly<Record<string, string>>;
