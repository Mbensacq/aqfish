import type { ScenarioProblem } from '../../sim/scenario-validation';
import type {
  ScenarioImportCode,
  ScenarioImportDetail,
  ScenarioImportExpected,
  ScenarioImportList,
} from '../../sim/scenario-import';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Message d'un refus d'import de scénario dans la langue de l'interface (#1194, #1204) :
 * `parseScenario` ne rend qu'un code, un chemin et un détail structuré ; le message et sa
 * précision sont composés ici par le catalogue. Les valeurs recopiées du fichier (`received`,
 * chemin) sont insérées telles quelles et affichées en texte. Module pur, sans Angular.
 */

/** Code d'un refus affiché : ceux de `parseScenario`, et le bac de départ non installé. */
export type ImportFailureCode = ScenarioImportCode | 'refused';

/** Refus affiché : code, champ fautif et précision. */
export interface ImportFailure {
  readonly code: ImportFailureCode;
  readonly path: string;
  readonly detail: ScenarioImportDetail;
}

/** Message de chaque refus : `{path}` est le champ fautif, `{detail}` la précision. */
export const IMPORT_ERROR_KEYS: Readonly<Record<ImportFailureCode, MessageKey>> = {
  'too-large': 'scenario.import.error.tooLarge',
  'invalid-json': 'scenario.import.error.invalidJson',
  'wrong-type': 'scenario.import.error.wrongType',
  'missing-field': 'scenario.import.error.missingField',
  'unknown-field': 'scenario.import.error.unknownField',
  'empty-text': 'scenario.import.error.emptyText',
  'text-too-long': 'scenario.import.error.textTooLong',
  'invalid-id': 'scenario.import.error.invalidId',
  'unknown-value': 'scenario.import.error.unknownValue',
  'unknown-condition': 'scenario.import.error.unknownCondition',
  'too-many-items': 'scenario.import.error.tooManyItems',
  'invalid-scenario': 'scenario.import.error.invalidScenario',
  refused: 'scenario.import.error.refused',
};

const EXPECTED_KEYS: Readonly<Record<ScenarioImportExpected, MessageKey>> = {
  number: 'scenario.import.detail.expected.number',
  boolean: 'scenario.import.detail.expected.boolean',
  text: 'scenario.import.detail.expected.text',
  object: 'scenario.import.detail.expected.object',
  list: 'scenario.import.detail.expected.list',
};

const UNKNOWN_KEYS: Readonly<Record<ScenarioImportList, MessageKey>> = {
  species: 'scenario.import.detail.unknown.species',
  environment: 'scenario.import.detail.unknown.environment',
  compound: 'scenario.import.detail.unknown.compound',
  'maintenance-task': 'scenario.import.detail.unknown.maintenanceTask',
  'current-level': 'scenario.import.detail.unknown.currentLevel',
  'nest-phase': 'scenario.import.detail.unknown.nestPhase',
  level: 'scenario.import.detail.unknown.level',
  'plant-species': 'scenario.import.detail.unknown.plantSpecies',
};

/** Précision d'un défaut de scénario (`scenarioProblem`) dans la langue de `t`. */
export function scenarioProblemText(t: Translate, problem: ScenarioProblem): string {
  switch (problem.kind) {
    case 'level':
      return t('scenario.import.detail.problem.level', { received: problem.received });
    case 'duration':
      return t('scenario.import.detail.problem.duration', {
        min: problem.min,
        max: problem.max,
        received: problem.received,
      });
    case 'missing-goal':
      return t('scenario.import.detail.problem.missingGoal');
    case 'no-step':
      return t('scenario.import.detail.problem.noStep');
    case 'duplicate-step-ids':
      return t('scenario.import.detail.problem.duplicateStepIds');
    case 'invalid-start':
      return t('scenario.import.detail.problem.invalidStart');
    case 'unreachable':
      return t('scenario.import.detail.problem.unreachable', {
        step: problem.step,
        condition: problem.condition,
      });
    case 'already-met':
      return t('scenario.import.detail.problem.alreadyMet', { step: problem.step });
  }
}

/** Précision `detail` d'un refus dans la langue de `t` ; vide sans précision. */
export function importDetailText(t: Translate, detail: ScenarioImportDetail): string {
  switch (detail.kind) {
    case 'none':
      return '';
    case 'expected':
      return t(EXPECTED_KEYS[detail.expected]);
    case 'integer':
      return t('scenario.import.detail.integer', { min: detail.min, max: detail.max });
    case 'max-chars':
      return t('scenario.import.detail.maxChars', { max: detail.max, received: detail.received });
    case 'max-items':
      return t('scenario.import.detail.maxItems', { max: detail.max, received: detail.received });
    case 'unknown':
      return t(UNKNOWN_KEYS[detail.list], { received: detail.received });
    case 'foreign-species':
      return t('scenario.import.detail.foreignSpecies', {
        species: detail.species,
        environment: detail.environment,
      });
    case 'unknown-condition':
      return t('scenario.import.detail.unknownCondition', { received: detail.received });
    case 'scenario':
      return scenarioProblemText(t, detail.problem);
  }
}

/** Message complet de `failure` dans la langue de `t`. */
export function importFailureText(t: Translate, failure: ImportFailure): string {
  return t(IMPORT_ERROR_KEYS[failure.code], {
    path: failure.path,
    detail: importDetailText(t, failure.detail),
  });
}
