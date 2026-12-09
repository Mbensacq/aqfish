/**
 * Catalogue français de l'âge, du conseil de nourrissage et des effets secondaires des produits
 * (#1093, ADR 0212) : partie de `catalog-fr.ts`, fusionnée dans `FR`. Les textes sont ceux de
 * `sim/aging-text.ts` (`agingText.<clé>`), `sim/feeding-advice.ts` (`feedingText.<clé>`) et
 * `sim/side-effects.ts` (`sideEffectText.<clé>`), mot pour mot (un test le vérifie) : la
 * simulation garde les siens (tests, empreintes).
 */
export const ADVICE_FR = {
  'agingText.label.age': 'Âge dans le bac',
  'agingText.label.averageLifespan': 'Durée de vie moyenne',
  'agingText.status': 'Simulation : jours de jeu (ADR 0187)',
  'agingText.age.underOneDay': 'moins d’un jour',
  'agingText.age.day': '{days} jour',
  'agingText.age.days': '{days} jours',
  'agingText.age.year': '{years} an',
  'agingText.age.years': '{years} ans',
  'agingText.age.yearsAndDays': '{years} et {days}',
  'agingText.age.range': 'de {youngest} à {oldest}',
  'agingText.age.late': '{age} (le plus âgé est en fin de vie)',
  'agingText.lifespan.one': '{years} an',
  'agingText.lifespan.underTwo': '{years} an',
  'agingText.lifespan.many': '{years} ans',
  'agingText.eldest': 'Doyen du bac : {species}, {age}.',

  'feedingText.line':
    'À donner : {first} ou {second}, ce qui est mangé en deux minutes, {frequency}.',
  'feedingText.frequency.daily': 'une à deux fois par jour',
  'feedingText.frequency.weekly': 'deux à trois fois par semaine',

  'sideEffectText.target.plantes': 'Plantes',
  'sideEffectText.target.invertebres': 'Invertébrés',
  'sideEffectText.target.filtre': 'Filtre',
  'sideEffectText.effect.filterSlower': 'un filtre jeune mûrit 25 % moins vite',
  'sideEffectText.effect.plantSlower': 'pousse ralentie de 10 % par g/L',
  'sideEffectText.effect.invertebratesRefused': 'toxique, refusé si le bac en compte',
  'sideEffectText.source.prudence': 'prudence, non vérifié',
  'sideEffectText.source.approximation': 'approximation de jeu',
  'sideEffectText.line': '{target} : {effect} ({source})',
  'sideEffectText.join': '{first} ; {second}',
  'sideEffectText.warning': 'Effets secondaires : {effects}.',
} as const;
