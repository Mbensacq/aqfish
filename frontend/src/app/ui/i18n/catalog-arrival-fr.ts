/**
 * Catalogue français des avertissements d'ajout, des messages de la quarantaine et des animaux
 * inadaptés (#1113, #1123, ADR 0212) : partie de `catalog-fr.ts`, fusionnée dans `FR`. Les
 * textes sont ceux de `sim/add-warnings.ts` (`ADD_WARNING_TEXTS`), de `sim/quarantine-text.ts`
 * (`QUARANTINE_TEXTS`) et de `sim/care-return-text.ts` (`UNSUITABLE_TEXTS`), mot pour mot (un
 * test le vérifie). Clés : `addWarning.<clé>`, `quarantineText.<clé>` et `unsuitableText.<clé>` ; les libellés d'espèces sont ceux de `catalogText.singular.*` et
 * `careText.plural.*`, les raisons ceux de `catalogText.mix.reason.*`.
 */
export const ARRIVAL_FR = {
  'addWarning.volume': 'Bac trop petit pour des {plural} : {liters} L, {minLiters} L conseillés',
  'addWarning.group.masculine':
    'Groupe trop petit : {count} {animals}, {minGroup} au moins conseillés',
  'addWarning.group.feminine':
    'Groupe trop petit : {count} {animals}, {minGroup} au moins conseillées',
  'addWarning.incompatible.masculine': '{plural} déconseillés avec les {others} ({reason})',
  'addWarning.incompatible.feminine': '{plural} déconseillées avec les {others} ({reason})',
  'quarantineText.tankName': 'Quarantaine',
  'quarantineText.unknownTank': 'Bac introuvable',
  'quarantineText.unknownTreatment': 'Traitement inconnu',
  'quarantineText.decor': '« {name} » est en mode décor : pas de soins',
  'quarantineText.tankMessage': '« {name} » : {message}',
  'quarantineText.acclimation':
    'Acclimatation : mélangez lentement les deux eaux plutôt que de le verser d’un coup',
  'quarantineText.duration':
    'Durée conseillée : 30 jours, 4 à 6 semaines pour les koïs (UC Davis ; Colombie-Britannique ; Merck). Dans le jeu, le temps est compressé : l’animal revient quand vous le décidez (approximation de jeu).',
  'unsuitableText.otherHome': 'Autre milieu',
  'unsuitableText.livesIn': 'Autre milieu : vit dans {homes}',
  'unsuitableText.home': '« {name} »',
  'unsuitableText.or': '{first} ou {second}',
  'unsuitableText.temperature': 'Eau à {temperature} °C : les {plural} tolèrent {min} à {max} °C',
  'unsuitableText.title': '{name} ({count})',
  'unsuitableText.line': '{title} : {reason}',
} as const;
