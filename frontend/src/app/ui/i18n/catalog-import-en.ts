import type { IMPORT_FR } from './catalog-import-fr';

/**
 * Catalogue anglais des refus d'un scénario importé (#1194, #1204) : mêmes clés que
 * `catalog-import-fr.ts`.
 */
export const IMPORT_EN: Readonly<Record<keyof typeof IMPORT_FR, string>> = {
  'scenario.import.error.tooLarge': 'File rejected: too large for a scenario.',
  'scenario.import.error.invalidJson': 'File rejected: it is not a readable JSON file.',
  'scenario.import.error.wrongType': 'File rejected, “{path}”: {detail}.',
  'scenario.import.error.missingField': 'File rejected: the field “{path}” is missing.',
  'scenario.import.error.unknownField': 'File rejected: the field “{path}” is unknown.',
  'scenario.import.error.emptyText': 'File rejected: the text “{path}” is empty.',
  'scenario.import.error.textTooLong': 'File rejected: the text “{path}” is too long ({detail}).',
  'scenario.import.error.invalidId':
    'File rejected: the identifier “{path}” may only contain lowercase letters, digits and hyphens.',
  'scenario.import.error.unknownValue': 'File rejected, “{path}”: {detail}.',
  'scenario.import.error.unknownCondition': 'File rejected, “{path}”: {detail}.',
  'scenario.import.error.tooManyItems': 'File rejected: the list “{path}” is too long ({detail}).',
  'scenario.import.error.invalidScenario': 'Scenario rejected: {detail}.',
  'scenario.import.error.refused': 'The starting tank of the scenario could not be set up.',
  'scenario.import.detail.expected.number': 'number expected',
  'scenario.import.detail.expected.boolean': 'true or false expected',
  'scenario.import.detail.expected.text': 'text expected',
  'scenario.import.detail.expected.object': 'object expected',
  'scenario.import.detail.expected.list': 'list expected',
  'scenario.import.detail.integer': 'whole number in [{min}, {max}] expected',
  'scenario.import.detail.maxChars': '{max} characters at most (received: {received})',
  'scenario.import.detail.maxItems': '{max} items at most (received: {received})',
  'scenario.import.detail.unknown.species': 'unknown species (received: {received})',
  'scenario.import.detail.unknown.environment': 'unknown environment (received: {received})',
  'scenario.import.detail.unknown.compound': 'unknown compound (received: {received})',
  'scenario.import.detail.unknown.maintenanceTask':
    'unknown maintenance task (received: {received})',
  'scenario.import.detail.unknown.currentLevel': 'unknown current strength (received: {received})',
  'scenario.import.detail.unknown.nestPhase': 'unknown nest state (received: {received})',
  'scenario.import.detail.unknown.level': 'unknown level (received: {received})',
  'scenario.import.detail.unknown.plantSpecies': 'unknown plant species (received: {received})',
  'scenario.import.detail.foreignSpecies':
    '{species} does not live in the {environment} environment',
  'scenario.import.detail.unknownCondition': 'unknown condition (received: {received})',
  'scenario.import.detail.problem.level': 'unknown level (received: {received})',
  'scenario.import.detail.problem.duration':
    'whole duration in [{min}, {max}] min expected (received: {received})',
  'scenario.import.detail.problem.missingGoal': 'teacher sheet goal missing',
  'scenario.import.detail.problem.noStep': 'no step',
  'scenario.import.detail.problem.duplicateStepIds': 'duplicate step identifiers',
  'scenario.import.detail.problem.invalidStart':
    'starting tank outside the limits of the simulation',
  'scenario.import.detail.problem.unreachable':
    'the step “{step}” can never be reached ({condition})',
  'scenario.import.detail.problem.alreadyMet':
    'the step “{step}” is already done on the starting tank',
};
