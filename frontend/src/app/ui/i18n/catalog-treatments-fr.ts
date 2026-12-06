/**
 * Catalogue français des traitements des points blancs (#1048, ADR 0212) : partie de
 * `catalog-fr.ts`, fusionnée dans `FR`. Les textes sont ceux de `sim/treatment.ts` et
 * `sim/treatment-text.ts`, mot pour mot (un test le vérifie) : la simulation garde les siens
 * (sauvegardes, tests, alertes du tableau de bord).
 *
 * Clés : `treatments.<traitement>.<champ>` (bouton, nom accessible, nom dans la ligne des
 * sources, source complète et courte), niveaux de preuve (`treatments.evidence.*`, au pluriel
 * `.many` dans la ligne des sources), état (`treatments.status.*`), doses des produits
 * (`treatments.product.*`) et avis d'eau traitée (`treatments.treatedWater.*`). Les nombres
 * passent par des paramètres ; un accord ou une variante de phrase est une clé entière.
 */
export const TREATMENTS_FR = {
  'treatments.chaleur.button': 'Chaleur',
  'treatments.chaleur.aria': 'Monter le chauffage de 1 °C',
  'treatments.chaleur.name': 'chaleur',
  'treatments.chaleur.source':
    'approximation de jeu (cycle plus court au chaud : § 5.1, source secondaire)',
  'treatments.chaleur.shortSource': 'approximation de jeu',
  'treatments.sel.button': 'Sel',
  'treatments.sel.aria': 'Ajouter 1 g/L de sel',
  'treatments.sel.name': 'sel',
  'treatments.sel.source': 'docs/SOINS.md § 5.1 (Merck : 5 g/L une semaine à 24 °C au moins)',
  'treatments.sel.shortSource': 'Merck',
  'treatments.medicament.button': 'Médicament',
  'treatments.medicament.aria': 'Ajouter 1 dose de médicament',
  'treatments.medicament.name': 'médicament',
  'treatments.medicament.source':
    'docs/SOINS.md § 1.4 (notice Sera costapur : 1 mL pour 40 L, jours 1 et 3)',
  'treatments.medicament.shortSource': 'notice Sera',

  'treatments.evidence.efficace': 'efficace',
  'treatments.evidence.soutien': 'soutien, ne guérit pas seul',
  'treatments.evidence.efficace.one': 'efficace',
  'treatments.evidence.efficace.many': 'efficaces',
  'treatments.evidence.soutien.one': 'soutien',
  'treatments.evidence.soutien.many': 'soutiens',
  'treatments.sourceTitle': 'Source : {source} ; niveau de preuve : {evidence}.',
  'treatments.sources.line': 'Sources : {groups}.',
  'treatments.sources.item': '{name}, {source}',
  'treatments.sources.group': '{items} ({level})',
  'treatments.sources.join': '{first} ; {second}',

  'treatments.status.none': 'Aucun traitement en cours.',
  'treatments.status.running': 'En cours : {products}, encore {days} j.',
  'treatments.status.redose':
    'En cours : {products}, encore {days} j ; redoser le médicament avant {medication} j.',
  'treatments.product.salt': 'sel {dose} g/L',
  'treatments.product.medication': 'médicament {dose} dose',
  'treatments.product.both': '{salt} et {medication}',

  'treatments.treatedWater.what.salt': 'au sel',
  'treatments.treatedWater.what.medication': 'au médicament',
  'treatments.treatedWater.what.both': 'au sel et au médicament',
  'treatments.treatedWater.text':
    "Eau traitée {what} : toxique pour les {animals}. Changer l'eau pour diluer le produit ; voir la page « Produits et traitements » du wiki",
  'treatments.treatedWater.amphibian':
    "Eau traitée {what} : toxique pour les {animals} (peau qui absorbe les produits). Changer l'eau pour diluer le produit ; voir la page « Produits et traitements » du wiki",
} as const;
