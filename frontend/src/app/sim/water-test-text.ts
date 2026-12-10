/**
 * Textes français du résultat d'un test de l'eau (`sim/water-test.ts`, #1110, ADR 0212) : valeur
 * lue et conseil. La simulation en compose son français ; l'interface compose le même texte dans
 * sa langue avec la clé `waterTestText.<clé>` de son catalogue. `{prefix}` est « ≥ », « ≤ » ou
 * rien, `{number}` le nombre lu écrit dans la langue, `{unit}` l'unité du kit (« mg/L »).
 */
export const WATER_TEST_TEXTS = {
  'value.plain': '{prefix}{number}',
  'value.unit': '{prefix}{number} {unit}',
  'value.drop': '{prefix}{number} goutte',
  'value.drops': '{prefix}{number} gouttes',
  'advice.ph':
    'Comparer à la plage des espèces (fiches du wiki) ; corriger pas à pas (régulateur de pH, catappa pour acidifier doucement).',
  'advice.compound.ok': 'Rien à signaler : le filtre suit.',
  'advice.compound.watch':
    'Valeur à surveiller : changer une partie de l’eau (Réglages, Eau et matériel), nourrir moins ; filtre jeune : amorce de bactéries.',
  'advice.compound.high':
    'Valeur trop haut : changer une partie de l’eau (Réglages, Eau et matériel), nourrir moins ; filtre jeune : amorce de bactéries.',
  'advice.nitrate.ok': 'Rien à signaler.',
  'advice.nitrate.watch':
    'Valeur à surveiller : changer une partie de l’eau (Réglages, Eau et matériel).',
  'advice.nitrate.high':
    'Valeur trop haut : changer une partie de l’eau (Réglages, Eau et matériel).',
  'advice.durete': 'Dureté de l’eau du robinet : seul le changement d’eau la fait bouger.',
} as const;

/** Clé d'un texte du résultat d'un test de l'eau. */
export type WaterTestTextKey = keyof typeof WATER_TEST_TEXTS;
