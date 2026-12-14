import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { createFallbackStore } from '../commands-help/commands-help-store';
import { I18n, LOCALE_STORE } from '../i18n/i18n';
import { parseWorld } from '../../sim/save';
import { ClassroomScenarioPanel, formatMgPerLiter } from './classroom-scenario';
import { ClassroomScenarioSession, type ScenarioHost } from './classroom-scenario-session';
import { NITROGEN_CYCLE_SCENARIO } from '../../sim/classroom-scenario';
import type { World } from '../../sim/world-types';

function setup(launch = true) {
  TestBed.configureTestingModule({
    providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
  });
  const session = TestBed.inject(ClassroomScenarioSession);
  let world: World | null = null;
  const host: ScenarioHost = {
    saves: { suspendAutosave: () => undefined, resumeAutosave: () => undefined },
    importSave: (text) => {
      const result = parseWorld(text);
      world = result.ok ? result.world : null;
      return result.ok;
    },
    get world() {
      return world;
    },
    water: () => null,
    population: () => null,
    maintenance: () => null,
  };
  TestBed.runInInjectionContext(() => session.follow(() => host));
  if (launch) {
    session.launch('cycle-azote');
  }
  const fixture = TestBed.createComponent(ClassroomScenarioPanel);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const q = (selector: string) => root.querySelector<HTMLElement>(selector);
  return { fixture, root, q, session };
}

describe('ClassroomScenarioPanel (#1117)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('sans scénario : rien d’affiché', () => {
    const { q } = setup(false);
    expect(q('[data-classroom-scenario]')).toBeNull();
  });

  it('scénario lancé : titre, avancement, toutes les consignes, la première détaillée', () => {
    const { q, root } = setup();
    const panel = q('[data-classroom-scenario]');
    expect(panel?.getAttribute('aria-label')).toBe('Scénario guidé');
    expect(panel?.getAttribute('data-step')).toBe('add-fish');
    expect(q('.scenario__title')?.textContent).toContain('Scénario : Le cycle de l’azote');
    expect(q('.scenario__title')?.textContent).toContain('0/6');
    const steps = root.querySelectorAll('[data-scenario-step]');
    expect(steps).toHaveLength(NITROGEN_CYCLE_SCENARIO.steps.length);
    expect(
      [...root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].every(
        (box) => !box.checked && box.disabled,
      ),
    ).toBe(true);
    expect(q('[data-scenario-step="add-fish"]')?.textContent).toContain(
      NITROGEN_CYCLE_SCENARIO.steps[0].action,
    );
    expect(q('[data-scenario-end]')).toBeNull();
    expect(q('[data-scenario-quit]')?.textContent?.trim()).toBe('Quitter le scénario');
  });

  it('en anglais : textes du catalogue anglais', () => {
    const { q, fixture } = setup();
    TestBed.inject(I18n).setLocale('en');
    fixture.detectChanges();
    expect(q('.scenario__title')?.textContent).toContain('Scenario: The nitrogen cycle');
    expect(q('[data-scenario-step="add-fish"]')?.textContent).toContain('Add three fish');
  });

  it('détail replié par défaut (téléphone, #1126), déplié puis replié par son bouton', () => {
    const { q, fixture } = setup();
    const fold = q('[data-scenario-fold]')!;
    expect(q('[data-classroom-scenario]')?.classList).toContain('scenario--folded');
    expect(fold.getAttribute('aria-expanded')).toBe('false');
    expect(fold.textContent?.trim()).toBe('Afficher le détail');

    fold.click();
    fixture.detectChanges();
    expect(q('[data-classroom-scenario]')?.classList).not.toContain('scenario--folded');
    expect(fold.getAttribute('aria-expanded')).toBe('true');
    expect(fold.textContent?.trim()).toBe('Masquer le détail');

    fold.click();
    fixture.detectChanges();
    expect(q('[data-classroom-scenario]')?.classList).toContain('scenario--folded');
  });
});

describe('ClassroomScenarioPanel, lien inconnu (#1119)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('message en français, fermé par son bouton', () => {
    const { q, fixture, session } = setup(false);
    session.openFromLink('?scenario=maree-noire');
    fixture.detectChanges();
    const notice = q('[data-scenario-unknown]');
    expect(notice?.getAttribute('role')).toBe('status');
    expect(notice?.textContent).toContain('Le scénario « maree-noire » n’existe pas');
    expect(q('[data-classroom-scenario]')).toBeNull();

    q('[data-scenario-unknown-close]')?.click();
    fixture.detectChanges();
    expect(q('[data-scenario-unknown]')).toBeNull();
  });

  it('en anglais', () => {
    const { q, fixture, session } = setup(false);
    TestBed.inject(I18n).setLocale('en');
    session.openFromLink('?scenario=oil-spill');
    fixture.detectChanges();
    expect(q('[data-scenario-unknown]')?.textContent).toContain('There is no scenario “oil-spill”');
    expect(q('[data-scenario-unknown-close]')?.textContent?.trim()).toBe('Close');
  });

  it('un scénario en cours prime sur le message', () => {
    const { q, fixture, session } = setup();
    session.openFromLink('?scenario=maree-noire');
    fixture.detectChanges();
    expect(q('[data-classroom-scenario]')).not.toBeNull();
    expect(q('[data-scenario-unknown]')).toBeNull();
  });
});

describe('ClassroomScenarioPanel, indice (#1180)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('« Un indice » affiche l’indice de la consigne en cours, à la place du bouton', () => {
    const { q, fixture, root } = setup();
    const ask = q('[data-scenario-step="add-fish"] [data-scenario-hint-ask]');
    expect(ask?.textContent?.trim()).toBe('Un indice');
    expect(q('[data-scenario-hint]')).toBeNull();
    // Un seul bouton : celui de la consigne en cours.
    expect(root.querySelectorAll('[data-scenario-hint-ask]')).toHaveLength(1);

    ask?.click();
    fixture.detectChanges();
    const hint = q('[data-scenario-step="add-fish"] [data-scenario-hint]');
    expect(hint?.textContent).toContain('Indice :');
    expect(hint?.textContent).toContain(NITROGEN_CYCLE_SCENARIO.steps[0].hint);
    expect(q('[data-scenario-hint-ask]')).toBeNull();
  });

  it('en anglais : bouton et indice du catalogue anglais', () => {
    const { q, fixture } = setup();
    TestBed.inject(I18n).setLocale('en');
    fixture.detectChanges();
    q('[data-scenario-hint-ask]')?.click();
    fixture.detectChanges();
    expect(q('[data-scenario-hint]')?.textContent).toContain('Hint:');
    expect(q('[data-scenario-hint]')?.textContent).toContain('Open Settings, Population section');
  });
});

describe('formatMgPerLiter', () => {
  it('deux décimales, virgule en français, point en anglais, 0 pour une valeur non finie', () => {
    expect(formatMgPerLiter(0.054, 'fr')).toBe('0,05');
    expect(formatMgPerLiter(0.054, 'en')).toBe('0.05');
    expect(formatMgPerLiter(Number.NaN, 'fr')).toBe('0,00');
  });
});
