import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { parseWorld } from '../../sim/save';
import {
  exportScenario,
  MAX_SCENARIO_FILE_CHARS,
  type ScenarioImportCode,
} from '../../sim/scenario-import';
import { cloneWorld } from '../../sim/world';
import type { MutableWorld, World } from '../../sim/world-types';
import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import { I18n, LOCALE_STORE } from '../i18n/i18n';
import { ClassroomScenarioPanel } from './classroom-scenario';
import { ClassroomScenarioSession, type ScenarioHost } from './classroom-scenario-session';
import { SCENARIO_COMPLETIONS_STORE, ScenarioCompletions } from './scenario-completions';
import { ScenarioImport } from './scenario-import';

/** Texte piégé : interprété comme du HTML, il créerait une image et lancerait un script. */
const HOSTILE = '<img src=x onerror="globalThis.pwned = true"><b>gras</b>';

/** Scénario d'enseignant d'une consigne, nourrir : terminé dès que des granulés tombent. */
const TEACHER_SCENARIO: ClassroomScenario = {
  id: 'cycle-azote',
  title: `Ma séance ${HOSTILE}`,
  level: 'decouverte',
  durationMinutes: 10,
  goal: 'Voir les poissons manger.',
  start: { environment: 'tropical', newFilter: false, population: [{ species: 'neon', count: 3 }] },
  steps: [
    {
      id: 'nourrir',
      title: 'Nourrir les néons',
      action: `Cliquez sur « Nourrir ». ${HOSTILE}`,
      why: 'Les poissons mangent ce qui tombe.',
      hint: 'Le bouton est en bas.',
      condition: { kind: 'fed' },
    },
  ],
  conclusion: 'Bravo, la séance est finie.',
};

/** Hôte factice : garde le monde importé, compte les coupures et reprises de la sauvegarde. */
class FakeHost implements ScenarioHost {
  world: World | null = null;
  suspended = 0;
  resumed = 0;
  imports = 0;
  readonly tick = signal(0);
  readonly saves = {
    suspendAutosave: () => (this.suspended += 1),
    resumeAutosave: () => (this.resumed += 1),
  };
  importSave(text: string): boolean {
    const result = parseWorld(text);
    if (!result.ok) {
      return false;
    }
    this.imports += 1;
    this.world = result.world;
    this.tick.update((n) => n + 1);
    return true;
  }
  water(): unknown {
    return this.tick();
  }
  population(): unknown {
    return null;
  }
  maintenance(): unknown {
    return null;
  }
  update(change: (world: MutableWorld) => void): void {
    const next = cloneWorld(this.world!);
    change(next);
    this.world = next;
    this.tick.update((n) => n + 1);
  }
}

@Component({
  template: `<app-scenario-import
      (launched)="launched = launched + 1"
    /><app-classroom-scenario />`,
  imports: [ScenarioImport, ClassroomScenarioPanel],
})
class Root {
  readonly host = new FakeHost();
  readonly session = TestBed.inject(ClassroomScenarioSession);
  readonly importer = viewChild.required(ScenarioImport);
  launched = 0;
  constructor() {
    this.session.follow(() => this.host);
  }
}

/** Magasin qui note chaque écriture. */
function recordingStore(): KeyValueStore & { writes: string[] } {
  const inner = createFallbackStore(null);
  const writes: string[] = [];
  return {
    writes,
    read: (key) => inner.read(key),
    write: (key, value) => {
      writes.push(key);
      inner.write(key, value);
    },
  };
}

function setup() {
  const store = recordingStore();
  TestBed.configureTestingModule({
    providers: [
      { provide: LOCALE_STORE, useValue: createFallbackStore(null) },
      { provide: SCENARIO_COMPLETIONS_STORE, useValue: store },
    ],
  });
  const fixture = TestBed.createComponent(Root);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const q = (selector: string) => root.querySelector<HTMLElement>(selector);
  const render = () => {
    TestBed.tick();
    fixture.detectChanges();
  };
  return { fixture, root, q, render, store, ...fixture.componentInstance };
}

describe('ScenarioImport (#1194)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    delete (globalThis as { pwned?: boolean }).pwned;
  });

  it('fichier valide : le scénario se lance avec ses propres textes', () => {
    const { importer, session, q, render, fixture } = setup();
    expect(importer().importText(exportScenario(TEACHER_SCENARIO))).toBe(true);
    render();
    expect(fixture.componentInstance.launched).toBe(1);
    expect(session.imported()).toBe(true);
    expect(q('[data-classroom-scenario]')?.getAttribute('data-step')).toBe('nourrir');
    expect(q('[data-scenario-step="nourrir"]')?.textContent).toContain('Nourrir les néons');
    expect(q('[data-scenario-imported]')).not.toBeNull();
    expect(q('[data-scenario-import-error]')).toBeNull();
  });

  it('texte du fichier affiché en texte, jamais interprété comme du HTML', () => {
    const { importer, root, q, render } = setup();
    importer().importText(exportScenario(TEACHER_SCENARIO));
    render();
    expect(q('.scenario__title')?.textContent).toContain(HOSTILE);
    expect(q('.scenario__action')?.textContent).toContain(HOSTILE);
    expect(root.querySelector('img')).toBeNull();
    expect(root.querySelector('.scenario__title b, .scenario__action b')).toBeNull();
    expect((globalThis as { pwned?: boolean }).pwned).toBeUndefined();
  });

  it('ne touche pas au bac enregistré ni à la progression, même terminé', () => {
    const { importer, host, session, render, store, q } = setup();
    importer().importText(exportScenario(TEACHER_SCENARIO));
    render();
    // Sauvegarde automatique coupée avant d'installer le bac du scénario, jamais rétablie.
    expect(host.suspended).toBe(1);
    expect(host.resumed).toBe(0);
    expect(host.imports).toBe(1);
    host.update((world) => (world.nextFoodId += 5));
    render();
    expect(session.report()).not.toBeNull();
    expect(q('[data-classroom-scenario]')?.getAttribute('data-step')).toBe('fin');
    // Même identifiant qu'un scénario proposé : sa réussite n'est pas notée pour autant.
    expect(TestBed.inject(ScenarioCompletions).done()).toEqual([]);
    expect(store.writes).toEqual([]);
  });

  it('bilan du scénario importé : ses textes, en texte', () => {
    const { importer, host, root, q, render } = setup();
    importer().importText(exportScenario(TEACHER_SCENARIO));
    render();
    host.update((world) => (world.nextFoodId += 5));
    render();
    q('[data-scenario-print]')?.click();
    render();
    const report = q('[data-scenario-report]');
    expect(report?.textContent).toContain(HOSTILE);
    expect(report?.textContent).toContain('Bravo, la séance est finie.');
    expect(q('[data-scenario-report-step]')?.textContent).toBe('Nourrir les néons');
    expect(root.querySelector('img')).toBeNull();
  });

  it('fichier refusé : message avec le champ fautif, rien de lancé', () => {
    const { importer, host, session, q, render } = setup();
    const text = exportScenario(TEACHER_SCENARIO).replace('"goal"', '"script": "x", "goal"');
    expect(importer().importText(text)).toBe(false);
    render();
    const error = q('[data-scenario-import-error]');
    expect(error?.getAttribute('data-code')).toBe('unknown-field');
    expect(error?.textContent).toContain('« script »');
    expect(error?.getAttribute('role')).toBe('alert');
    expect(session.view()).toBeNull();
    expect(host.suspended).toBe(0);
  });

  it('condition inconnue ou inatteignable : refus clair', () => {
    const { importer, q, render } = setup();
    const unknown = exportScenario(TEACHER_SCENARIO).replace('"fed"', '"oxygen-at-least"');
    importer().importText(unknown);
    render();
    expect(q('[data-scenario-import-error]')?.getAttribute('data-code')).toBe('unknown-condition');
    const never: ClassroomScenario = {
      ...TEACHER_SCENARIO,
      steps: [{ ...TEACHER_SCENARIO.steps[0], condition: { kind: 'plants-at-least', count: 999 } }],
    };
    importer().importText(exportScenario(never));
    render();
    const error = q('[data-scenario-import-error]');
    expect(error?.getAttribute('data-code')).toBe('invalid-scenario');
    expect(error?.textContent).toContain('« nourrir » ne peut jamais être atteinte');
  });

  it('en anglais, chacun des 12 refus sans aucun mot français (#1204)', () => {
    const { importer, q, render } = setup();
    TestBed.inject(I18n).setLocale('en');
    const patched = (patch: (scenario: Record<string, unknown>) => void) => {
      const scenario = JSON.parse(exportScenario(TEACHER_SCENARIO)) as Record<string, unknown>;
      patch(scenario);
      return JSON.stringify(scenario);
    };
    const steps = (scenario: Record<string, unknown>) =>
      scenario['steps'] as Record<string, unknown>[];
    const cases: Readonly<Record<ScenarioImportCode, string>> = {
      'too-large': 'x'.repeat(MAX_SCENARIO_FILE_CHARS + 1),
      'invalid-json': '{"id": ',
      'wrong-type': patched((s) => (s['title'] = 3)),
      'missing-field': patched((s) => delete s['goal']),
      'unknown-field': patched((s) => (s['script'] = 'x')),
      'empty-text': patched((s) => (s['conclusion'] = '  ')),
      'text-too-long': patched((s) => (s['title'] = 'a'.repeat(500))),
      'invalid-id': patched((s) => (s['id'] = 'Ma Séance')),
      'unknown-value': patched((s) => (s['level'] = 'expert')),
      'unknown-condition': patched((s) => (steps(s)[0]['condition'] = { kind: 'oxygen' })),
      'too-many-items': patched(
        (s) => (s['steps'] = Array.from({ length: 13 }, () => steps(s)[0])),
      ),
      'invalid-scenario': patched((s) => (s['durationMinutes'] = 500)),
    };
    for (const [code, text] of Object.entries(cases)) {
      expect(importer().importText(text)).toBe(false);
      render();
      const error = q('[data-scenario-import-error]');
      const shown = error?.textContent?.trim() ?? '';
      expect(error?.getAttribute('data-code'), shown).toBe(code);
      expect(shown, code).not.toMatch(/[éèêàùç]/iu);
      expect(shown, code).not.toMatch(/\b(le|la|les|des|une|pour|avec|reçu|attendu|inconnu)\b/iu);
      expect(shown.length, code).toBeGreaterThan(0);
    }
    importer().importText(
      patched((s) => (steps(s)[0]['condition'] = { kind: 'plants-at-least', count: 999 })),
    );
    render();
    expect(q('[data-scenario-import-error]')?.textContent?.trim()).toBe(
      'Scenario rejected: the step “nourrir” can never be reached (plants-at-least).',
    );
  });

  it('fichier choisi : lu puis lancé ; trop gros : refusé sans être lu', async () => {
    const { q, render, session } = setup();
    const input = q('[data-scenario-import-file]') as HTMLInputElement;
    const choose = async (file: File) => {
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change'));
      await new Promise((resolve) => setTimeout(resolve));
      render();
    };
    await choose(new File(['x'.repeat(MAX_SCENARIO_FILE_CHARS * 4 + 1)], 'gros.json'));
    expect(q('[data-scenario-import-error]')?.getAttribute('data-code')).toBe('too-large');
    await choose(new File([exportScenario(TEACHER_SCENARIO)], 'seance.json'));
    expect(session.view()?.scenario.title).toBe(TEACHER_SCENARIO.title);
  });
});
