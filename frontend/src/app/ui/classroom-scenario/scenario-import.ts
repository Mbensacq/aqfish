import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';

import {
  MAX_SCENARIO_FILE_CHARS,
  parseScenario,
  type ScenarioImportCode,
} from '../../sim/scenario-import';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n } from '../i18n/i18n';
import { ClassroomScenarioSession } from './classroom-scenario-session';

/** Message de chaque refus (#1194) : `{path}` est le champ fautif, `{detail}` la raison précise. */
const ERROR_KEYS: Readonly<Record<ScenarioImportCode | 'refused', MessageKey>> = {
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

/**
 * Octets lus au plus : un caractère tient en 4 octets d'UTF-8 au plus. Au-delà, le fichier est
 * refusé sans être lu ; en deçà, `parseScenario` compte les caractères.
 */
const MAX_FILE_BYTES = MAX_SCENARIO_FILE_CHARS * 4;

/** Refus affiché : code, champ fautif et raison précise. */
interface ImportFailure {
  readonly code: ScenarioImportCode | 'refused';
  readonly path: string;
  readonly detail: string;
}

/**
 * « Importer un scénario » (#1194, ADR 0214) : choisit un fichier JSON, le valide
 * (`parseScenario`) et lance le scénario comme un scénario proposé. Un refus est affiché avec sa
 * raison et le champ fautif ; les textes du fichier ne sont affichés que par interpolation, donc
 * en texte. Rien n'est enregistré : ni le scénario, ni son bac (`ClassroomScenarioSession`).
 */
@Component({
  selector: 'app-scenario-import',
  template: `<button
      type="button"
      class="import__button"
      data-scenario-import-open
      (click)="file.click()"
    >
      {{ t('scenario.import.open') }}
    </button>
    <input
      #file
      type="file"
      accept=".json,application/json"
      hidden
      data-scenario-import-file
      (change)="onFile(file)"
    />
    <p class="import__note">{{ t('scenario.import.note') }}</p>
    @if (failure(); as failure) {
      <p
        class="import__error"
        role="alert"
        data-scenario-import-error
        [attr.data-code]="failure.code"
      >
        {{ t(errorKeys[failure.code], { path: failure.path, detail: failure.detail }) }}
      </p>
    }`,
  styleUrl: './scenario-import.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScenarioImport {
  protected readonly t = inject(I18n).t;
  private readonly session = inject(ClassroomScenarioSession);
  protected readonly errorKeys = ERROR_KEYS;

  /** Dernier refus, effacé au lancement suivant. */
  protected readonly failure = signal<ImportFailure | null>(null);

  /** Scénario importé et lancé : le guide se ferme. */
  readonly launched = output<void>();

  /** Fichier choisi dans `input` : lu s'il n'est pas trop gros, puis importé. */
  protected async onFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      this.failure.set({ code: 'too-large', path: '', detail: `${file.size}` });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      this.failure.set({ code: 'invalid-json', path: '', detail: '' });
      return;
    }
    this.importText(text);
  }

  /** Valide `text` et lance le scénario ; renvoie `true` s'il est lancé. */
  importText(text: string): boolean {
    const result = parseScenario(text);
    if (!result.ok) {
      this.failure.set(result.error);
      return false;
    }
    if (!this.session.launchImported(result.scenario)) {
      this.failure.set({ code: 'refused', path: '', detail: '' });
      return false;
    }
    this.failure.set(null);
    this.launched.emit();
    return true;
  }
}
