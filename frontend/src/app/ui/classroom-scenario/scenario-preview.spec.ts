import { TestBed } from '@angular/core/testing';

import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { NITROGEN_CYCLE_SCENARIO } from '../../sim/classroom-scenario';
import { WINTER_SCENARIO } from '../../sim/classroom-scenario-winter';
import { I18n } from '../i18n/i18n';
import { ScenarioPreview } from './scenario-preview';

/** Aperçu rendu de `scenario`. */
async function render(scenario: ClassroomScenario, imported = false): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(ScenarioPreview);
  fixture.componentRef.setInput('scenario', scenario);
  fixture.componentRef.setInput('imported', imported);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

/** Lignes affichées : texte de chaque ligne, espaces resserrés. */
function lines(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('[data-scenario-preview-line]'), (line) =>
    Array.from(line.children, (part) => (part.textContent ?? '').trim()).join(' '),
  );
}

describe('Aperçu d’un scénario dans le guide (#1213)', () => {
  it('liste de définitions nommée par le titre : milieu, animaux, consignes, départ', async () => {
    const root = await render(WINTER_SCENARIO);
    const list = root.querySelector('dl[data-scenario-preview]');
    expect(list?.getAttribute('data-scenario-preview')).toBe('hiver-bassin');
    expect(list?.getAttribute('aria-label')).toBe('Aperçu de « L’hiver au bassin »');
    expect(lines(root)).toEqual([
      'Milieu : Bassin',
      'Animaux : Koï (3)',
      `Consignes : ${WINTER_SCENARIO.steps.length}`,
      'Départ : le 27 novembre (automne)',
    ]);
    expect(root.querySelectorAll('dt').length).toBe(4);
    expect(root.querySelectorAll('dd').length).toBe(4);
  });

  it('suit la langue de l’interface', async () => {
    const root = await render(NITROGEN_CYCLE_SCENARIO);
    const i18n = TestBed.inject(I18n);
    try {
      i18n.setLocale('en');
      TestBed.tick();
      expect(lines(root)).toEqual([
        'Setting: Tropical tank',
        'Animals: none',
        `Steps: ${NITROGEN_CYCLE_SCENARIO.steps.length}`,
      ]);
    } finally {
      i18n.setLocale('fr');
    }
  });

  it('scénario importé : titre non fiable affiché en texte, aucun élément créé', async () => {
    const title = '<img src="x" onerror="alert(1)"><b>gras</b>';
    const root = await render({ ...NITROGEN_CYCLE_SCENARIO, title }, true);
    expect(root.querySelector('dl')?.getAttribute('aria-label')).toBe(`Aperçu de « ${title} »`);
    expect(root.querySelector('img')).toBeNull();
    expect(root.querySelector('b')).toBeNull();
    expect(lines(root)).toEqual([
      'Milieu : Bac tropical',
      'Animaux : aucun',
      `Consignes : ${NITROGEN_CYCLE_SCENARIO.steps.length}`,
    ]);
  });

  it('n’affiche que : aucun bouton ni lien', async () => {
    const root = await render(WINTER_SCENARIO);
    expect(root.querySelector('button, a, input')).toBeNull();
  });
});
