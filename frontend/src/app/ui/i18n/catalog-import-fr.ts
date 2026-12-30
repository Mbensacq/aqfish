/**
 * Refus d'un scénario importé d'un fichier JSON (#1194, #1204) : message de chaque code de refus
 * (`{path}` : champ fautif, `{detail}` : précision) et précisions composées depuis le détail
 * structuré de `parseScenario` (`ui/classroom-scenario/scenario-import-text.ts`).
 */
export const IMPORT_FR = {
  'scenario.import.error.tooLarge': 'Fichier refusé : trop gros pour un scénario.',
  'scenario.import.error.invalidJson': 'Fichier refusé : ce n’est pas un fichier JSON lisible.',
  'scenario.import.error.wrongType': 'Fichier refusé, « {path} » : {detail}.',
  'scenario.import.error.missingField': 'Fichier refusé : le champ « {path} » manque.',
  'scenario.import.error.unknownField': 'Fichier refusé : le champ « {path} » est inconnu.',
  'scenario.import.error.emptyText': 'Fichier refusé : le texte « {path} » est vide.',
  'scenario.import.error.textTooLong':
    'Fichier refusé : le texte « {path} » est trop long ({detail}).',
  'scenario.import.error.invalidId':
    'Fichier refusé : l’identifiant « {path} » ne doit contenir que des minuscules, des chiffres et des tirets.',
  'scenario.import.error.unknownValue': 'Fichier refusé, « {path} » : {detail}.',
  'scenario.import.error.unknownCondition': 'Fichier refusé, « {path} » : {detail}.',
  'scenario.import.error.tooManyItems':
    'Fichier refusé : la liste « {path} » est trop longue ({detail}).',
  'scenario.import.error.invalidScenario': 'Scénario refusé : {detail}.',
  'scenario.import.error.refused': 'Le bac de départ du scénario n’a pas pu être installé.',
  'scenario.import.detail.expected.number': 'nombre attendu',
  'scenario.import.detail.expected.boolean': 'booléen attendu',
  'scenario.import.detail.expected.text': 'texte attendu',
  'scenario.import.detail.expected.object': 'objet attendu',
  'scenario.import.detail.expected.list': 'liste attendue',
  'scenario.import.detail.integer': 'entier dans [{min}, {max}] attendu',
  'scenario.import.detail.maxChars': '{max} caractères au plus (reçu : {received})',
  'scenario.import.detail.maxItems': '{max} éléments au plus (reçu : {received})',
  'scenario.import.detail.unknown.species': 'espèce inconnue (reçu : {received})',
  'scenario.import.detail.unknown.environment': 'environnement inconnu (reçu : {received})',
  'scenario.import.detail.unknown.compound': 'composé inconnu (reçu : {received})',
  'scenario.import.detail.unknown.maintenanceTask':
    'tâche d’entretien inconnue (reçu : {received})',
  'scenario.import.detail.unknown.currentLevel': 'force de courant inconnue (reçu : {received})',
  'scenario.import.detail.unknown.nestPhase': 'état de nid inconnu (reçu : {received})',
  'scenario.import.detail.unknown.level': 'niveau inconnu (reçu : {received})',
  'scenario.import.detail.unknown.plantSpecies': 'espèce de plante inconnue (reçu : {received})',
  'scenario.import.detail.foreignSpecies':
    '{species} ne vit pas dans l’environnement {environment}',
  'scenario.import.detail.unknownCondition': 'condition inconnue (reçu : {received})',
  'scenario.import.detail.problem.level': 'niveau inconnu (reçu : {received})',
  'scenario.import.detail.problem.duration':
    'durée entière dans [{min}, {max}] min attendue (reçu : {received})',
  'scenario.import.detail.problem.missingGoal': 'but de la fiche de l’enseignant manquant',
  'scenario.import.detail.problem.noStep': 'aucune consigne',
  'scenario.import.detail.problem.duplicateStepIds': 'identifiants de consignes en double',
  'scenario.import.detail.problem.invalidStart': 'bac de départ hors des bornes de la simulation',
  'scenario.import.detail.problem.unreachable':
    'la consigne « {step} » ne peut jamais être atteinte ({condition})',
  'scenario.import.detail.problem.alreadyMet':
    'la consigne « {step} » est déjà vraie sur le bac de départ',
} as const satisfies Readonly<Record<string, string>>;
