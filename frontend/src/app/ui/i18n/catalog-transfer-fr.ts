/**
 * Catalogue français des messages d'un transfert refusé à l'épuisette (#1102, ADR 0212) : partie
 * de `catalog-fr.ts`, fusionnée dans `FR`. Les textes sont ceux de `sim/transfer-text.ts`, mot
 * pour mot (un test le vérifie). Clés : `transferText.<clé du recueil>` ; les pluriels d'espèces
 * sont ceux de `careText.plural.*`, les milieux ceux de `environment.*`.
 */
export const TRANSFER_FR = {
  'transferText.unknownTank': 'Bac introuvable',
  'transferText.sameTank': 'Choisir un autre bac que celui de départ',
  'transferText.unknownAnimal': 'Animal introuvable dans ce bac',
  'transferText.environment': 'Les {plural} ne vivent pas dans « {destination} » ({environment})',
  'transferText.temperature':
    'Eau de « {destination} » à {temperature} °C : les {plural} tolèrent {range} °C',
  'transferText.full': '« {destination} » est plein pour les {plural}',
  'transferText.range': '{min} à {max}',
  'transferText.decimal': '{units},{tenths}',
  'transferText.thisTank': 'ce bac',
  'transferText.otherEnvironment': 'autre milieu',
  'transferText.animals': 'animaux',
} as const;
