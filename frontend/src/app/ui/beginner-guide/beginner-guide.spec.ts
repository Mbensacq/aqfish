import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { GUIDE_STEPS, WHY_TOPIC_ORDER } from '../../sim/beginner-help';
import type { KeyValueStore } from '../commands-help/commands-help-store';
import {
  FIRST_TANK_PATH_STORAGE_KEY,
  FirstTankPathPrefs,
} from '../first-tank-path/first-tank-path-prefs';
import { ClassroomScenarioSession } from '../classroom-scenario/classroom-scenario-session';
import { CLASSROOM_SCENARIOS } from '../../sim/classroom-scenarios';
import { recommendedOrder } from '../../sim/scenario-level';
import { I18n } from '../i18n/i18n';
import {
  SCENARIO_COMPLETIONS_STORAGE_KEY,
  SCENARIO_COMPLETIONS_STORE,
  ScenarioCompletions,
} from '../classroom-scenario/scenario-completions';
import { BEGINNER_GUIDE_TITLE_ID, BeginnerGuide, whyTextId } from './beginner-guide';
import {
  BEGINNER_GUIDE_SEEN,
  BEGINNER_GUIDE_STORAGE_KEY,
  BEGINNER_GUIDE_STORE,
  BeginnerGuideState,
} from './beginner-guide-state';

/** Magasin en mémoire qui consigne les écritures. */
class MemoryStore implements KeyValueStore {
  readonly values = new Map<string, string>();
  readonly writes: [string, string][] = [];
  read(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  write(key: string, value: string): void {
    this.values.set(key, value);
    this.writes.push([key, value]);
  }
}

/** Le guide et un bouton qui l'ouvre, pour vérifier le retour du focus. */
@Component({
  imports: [BeginnerGuide],
  template: `<button type="button" id="ouvrir" (click)="state.show()">Guide</button>
    <app-beginner-guide />`,
})
class Host {
  readonly state = TestBed.inject(BeginnerGuideState);
}

function key(target: EventTarget, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe('Guide du débutant (#240)', () => {
  let store: MemoryStore;
  let fixture: ComponentFixture<Host>;
  let state: BeginnerGuideState;

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const dialog = (): HTMLElement | null => root().querySelector('[role="dialog"]');
  const opener = (): HTMLButtonElement => root().querySelector('#ouvrir') as HTMLButtonElement;

  let completionsStore: MemoryStore;

  async function create(
    stored: string | null = null,
    completed: string | null = null,
  ): Promise<void> {
    store = new MemoryStore();
    if (stored !== null) {
      store.values.set(BEGINNER_GUIDE_STORAGE_KEY, stored);
    }
    completionsStore = new MemoryStore();
    if (completed !== null) {
      completionsStore.values.set(SCENARIO_COMPLETIONS_STORAGE_KEY, completed);
    }
    TestBed.configureTestingModule({
      providers: [
        { provide: BEGINNER_GUIDE_STORE, useValue: store },
        { provide: SCENARIO_COMPLETIONS_STORE, useValue: completionsStore },
      ],
    });
    state = TestBed.inject(BeginnerGuideState);
    fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
  }

  afterEach(() => {
    (fixture.nativeElement as HTMLElement).remove();
  });

  it('fermé par défaut : rien d’affiché', async () => {
    await create();
    expect(dialog()).toBeNull();
    expect(state.open()).toBe(false);
  });

  it('ouvert : dialogue modal nommé par son titre, cinq étapes, toutes les explications', async () => {
    await create();
    opener().focus();
    opener().click();
    await fixture.whenStable();
    const d = dialog()!;
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(d.getAttribute('aria-labelledby')).toBe(BEGINNER_GUIDE_TITLE_ID);
    expect(document.getElementById(BEGINNER_GUIDE_TITLE_ID)?.textContent?.trim()).toBe(
      'Guide du débutant',
    );
    expect(
      Array.from(d.querySelectorAll('[data-guide-step]')).map((s) =>
        s.getAttribute('data-guide-step'),
      ),
    ).toEqual(GUIDE_STEPS.map((s) => s.id));
    expect(
      Array.from(d.querySelectorAll('[data-why]')).map((s) => s.getAttribute('data-why')),
    ).toEqual(WHY_TOPIC_ORDER);
    // Aucune explication dépliée sans sujet demandé ; le focus est sur le dialogue.
    expect(d.querySelectorAll('[data-why-text]').length).toBe(0);
    expect(document.activeElement).toBe(d);
  });

  it('explications à chevron dessiné, retourné quand elles sont dépliées (#724)', async () => {
    await create();
    opener().click();
    await fixture.whenStable();
    const d = dialog()!;
    const first = d.querySelector<HTMLElement>('[data-why-toggle]')!;
    const chevron = () => first.querySelector('.guide__chevron')!;
    expect(chevron().querySelectorAll('rect').length).toBeGreaterThan(0);
    expect(chevron().classList.contains('guide__chevron--open')).toBe(false);
    first.click();
    await fixture.whenStable();
    expect(chevron().classList.contains('guide__chevron--open')).toBe(true);
    expect(d.textContent).not.toMatch(/[▸▾]/);
  });

  it('ouvrir marque la visite ; Échap ferme et rend le focus au bouton d’ouverture', async () => {
    await create();
    opener().focus();
    opener().click();
    await fixture.whenStable();
    expect(store.writes).toEqual([[BEGINNER_GUIDE_STORAGE_KEY, BEGINNER_GUIDE_SEEN]]);
    const event = key(dialog()!, 'Escape');
    expect(event.defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener());
  });

  it('« Fermer » et le voile ferment aussi', async () => {
    await create();
    state.show();
    await fixture.whenStable();
    (root().querySelector('[data-guide-close]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(dialog()).toBeNull();
    state.show();
    await fixture.whenStable();
    (root().querySelector('[data-guide-backdrop]') as HTMLElement).click();
    await fixture.whenStable();
    expect(dialog()).toBeNull();
  });

  it('ouvert sur un sujet : explication dépliée, focus sur son bouton', async () => {
    await create();
    state.show('ph');
    await fixture.whenStable();
    const toggle = root().querySelector('[data-why-toggle="ph"]') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-controls')).toBe(whyTextId('ph'));
    expect(document.getElementById(whyTextId('ph'))?.textContent).toContain('acide');
    expect(document.activeElement).toBe(toggle);
  });

  it('« Pourquoi ? » déplie une explication à la fois, et la replie', async () => {
    await create();
    state.show();
    await fixture.whenStable();
    const toggle = (id: string) =>
      root().querySelector(`[data-why-toggle="${id}"]`) as HTMLButtonElement;
    toggle('azote').click();
    await fixture.whenStable();
    expect(toggle('azote').getAttribute('aria-expanded')).toBe('true');
    toggle('acclimatation').click();
    await fixture.whenStable();
    expect(toggle('azote').getAttribute('aria-expanded')).toBe('false');
    expect(root().querySelectorAll('[data-why-text]').length).toBe(1);
    toggle('acclimatation').click();
    await fixture.whenStable();
    expect(root().querySelectorAll('[data-why-text]').length).toBe(0);
  });

  it('Tab et Maj+Tab restent dans le dialogue', async () => {
    await create();
    state.show();
    await fixture.whenStable();
    const focusable = Array.from(dialog()!.querySelectorAll<HTMLElement>('button'));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    last.focus();
    expect(key(last, 'Tab').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(key(first, 'Tab', { shiftKey: true }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
    // Depuis le dialogue lui-même (focus d'ouverture), Maj+Tab va au dernier élément.
    dialog()!.focus();
    key(dialog()!, 'Tab', { shiftKey: true });
    expect(document.activeElement).toBe(last);
    // Ailleurs : Tab laissé au navigateur.
    first.focus();
    expect(key(first, 'Tab').defaultPrevented).toBe(false);
  });

  it('les touches frappées dans le dialogue ne vont pas aux raccourcis du document', async () => {
    await create();
    state.show();
    await fixture.whenStable();
    let reached = 0;
    const listener = () => reached++;
    document.addEventListener('keydown', listener);
    try {
      key(dialog()!, 'g');
      key(dialog()!, '?');
      expect(reached).toBe(0);
    } finally {
      document.removeEventListener('keydown', listener);
    }
  });

  it('Échap reçu par le document (focus hors du dialogue) ferme le guide', async () => {
    await create();
    state.show();
    await fixture.whenStable();
    expect(key(document.body, 'Escape').defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(dialog()).toBeNull();
    // Fermé : Échap n'est plus consommée.
    expect(key(document.body, 'Escape').defaultPrevented).toBe(false);
  });

  it('première visite : ouvert une fois ; déjà vu : rien', async () => {
    await create();
    expect(state.firstVisit()).toBe(true);
    state.showOnFirstVisit();
    expect(state.open()).toBe(true);
    state.hide();
    state.showOnFirstVisit();
    expect(state.open()).toBe(false);

    TestBed.resetTestingModule();
    (fixture.nativeElement as HTMLElement).remove();
    await create(BEGINNER_GUIDE_SEEN);
    state.showOnFirstVisit();
    expect(state.open()).toBe(false);
    expect(store.writes).toEqual([]);
  });

  it('valeur stockée inconnue : considérée comme jamais vue', async () => {
    await create('peut-etre');
    expect(state.firstVisit()).toBe(true);
  });

  it('hide() sans guide ouvert : sans effet', async () => {
    await create();
    expect(() => state.hide()).not.toThrow();
    expect(state.open()).toBe(false);
  });

  it('propose de reprendre le parcours seulement s’il a été masqué (#512)', async () => {
    await create();
    const prefs = TestBed.inject(FirstTankPathPrefs);
    state.show();
    await fixture.whenStable();
    const resume = () =>
      (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-guide-path-resume]');
    expect(resume()).toBeNull();
    prefs.setMode('masque');
    await fixture.whenStable();
    resume()?.click();
    expect(prefs.mode()).toBe('ouvert');
    window.localStorage.removeItem(FIRST_TANK_PATH_STORAGE_KEY);
  });

  it('scénarios pour la classe (#1117) : un bouton par scénario ; lancé, le guide se referme', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    const session = TestBed.inject(ClassroomScenarioSession);
    const launch = vi.spyOn(session, 'launch').mockReturnValueOnce(false).mockReturnValueOnce(true);
    state.show();
    await fixture.whenStable();
    const button = root().querySelector<HTMLButtonElement>('[data-guide-scenario="cycle-azote"]');
    expect(button?.textContent?.trim()).toBe('Lancer « Le cycle de l’azote »');

    button?.click();
    await fixture.whenStable();
    expect(dialog()).not.toBeNull();
    button?.click();
    await fixture.whenStable();
    expect(launch).toHaveBeenCalledWith('cycle-azote');
    expect(dialog()).toBeNull();
  });

  it('aperçu avant lancement (#1213) : un par scénario, le lancement reste au même bouton', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    const session = TestBed.inject(ClassroomScenarioSession);
    const launch = vi.spyOn(session, 'launch').mockReturnValue(true);
    state.show();
    await fixture.whenStable();
    for (const scenario of CLASSROOM_SCENARIOS) {
      const row = root()
        .querySelector(`[data-guide-scenario="${scenario.id}"]`)
        ?.closest('.guide__scenario');
      const preview = row?.querySelector(`[data-scenario-preview="${scenario.id}"]`);
      expect(preview, scenario.id).not.toBeNull();
      expect(preview?.querySelector('[data-scenario-preview-line="steps"]')?.textContent).toContain(
        String(scenario.steps.length),
      );
      expect(preview?.querySelector('button')).toBeNull();
    }
    expect(root().querySelectorAll('[data-scenario-preview]').length).toBe(
      CLASSROOM_SCENARIOS.length,
    );
    expect(launch).not.toHaveBeenCalled();

    root().querySelector<HTMLElement>('[data-scenario-preview="ph-derive"]')?.click();
    await fixture.whenStable();
    expect(launch).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();

    root().querySelector<HTMLButtonElement>('[data-guide-scenario="ph-derive"]')?.click();
    await fixture.whenStable();
    expect(launch).toHaveBeenCalledOnce();
    expect(launch).toHaveBeenCalledWith('ph-derive');
    expect(dialog()).toBeNull();
  });

  it('scénarios réussis (#1135) : « fait » à côté de chacun, rien sur les autres', async () => {
    await create(BEGINNER_GUIDE_SEEN, '["cycle-azote"]');
    state.show();
    await fixture.whenStable();
    const marks = root().querySelectorAll('[data-guide-scenario-done]');
    expect(marks.length).toBe(1);
    expect(marks[0].getAttribute('data-guide-scenario-done')).toBe('cycle-azote');
    expect(marks[0].textContent?.trim()).toBe('fait');

    // Réussi pendant que le guide est ouvert : la marque apparaît.
    TestBed.inject(ScenarioCompletions).markDone('plantes-nitrates');
    await fixture.whenStable();
    expect(root().querySelector('[data-guide-scenario-done="plantes-nitrates"]')).not.toBeNull();
  });

  it('« Effacer ma progression » (#1135) : plus aucune marque, liste vide enregistrée', async () => {
    await create(BEGINNER_GUIDE_SEEN, '["cycle-azote","plantes-nitrates"]');
    state.show();
    await fixture.whenStable();
    const clear = root().querySelector<HTMLButtonElement>('[data-guide-scenarios-clear]');
    expect(clear?.textContent?.trim()).toBe('Effacer ma progression');

    clear?.click();
    await fixture.whenStable();
    expect(root().querySelectorAll('[data-guide-scenario-done]').length).toBe(0);
    expect(completionsStore.values.get(SCENARIO_COMPLETIONS_STORAGE_KEY)).toBe('[]');
    // Rien à effacer : le bouton disparaît.
    expect(root().querySelector('[data-guide-scenarios-clear]')).toBeNull();
  });

  it('niveau et durée (#1147) : affichés pour chaque scénario, en français puis en anglais', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    state.show();
    await fixture.whenStable();
    const metas = root().querySelectorAll('[data-guide-scenario-meta]');
    expect(metas.length).toBe(CLASSROOM_SCENARIOS.length);
    expect(
      root().querySelector('[data-guide-scenario-meta="cycle-azote"]')?.textContent?.trim(),
    ).toBe('Découverte, environ 20 min');
    expect(
      root().querySelector('[data-guide-scenario-meta="poisson-malade"]')?.textContent?.trim(),
    ).toBe('Intermédiaire, environ 25 min');

    TestBed.inject(I18n).setLocale('en');
    await fixture.whenStable();
    expect(
      root().querySelector('[data-guide-scenario-meta="cycle-azote"]')?.textContent?.trim(),
    ).toBe('Discovery, about 20 min');
    expect(root().querySelector('[data-guide-scenario-filter] legend')?.textContent?.trim()).toBe(
      'Level',
    );
    TestBed.inject(I18n).setLocale('fr');
  });

  it('filtre par niveau (#1147) : « Tous » coché à l’ouverture, chaque niveau garde les siens', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    state.show();
    await fixture.whenStable();
    const radio = (value: string): HTMLInputElement =>
      root().querySelector(`[data-guide-scenario-level="${value}"]`) as HTMLInputElement;
    const shown = (): string[] =>
      Array.from(root().querySelectorAll('[data-guide-scenario]')).map(
        (button) => button.getAttribute('data-guide-scenario') ?? '',
      );
    // Ordre du parcours conseillé (#1179) : niveau, puis durée.
    const order = recommendedOrder(CLASSROOM_SCENARIOS);
    expect(radio('tous').checked).toBe(true);
    expect(shown()).toEqual(order.map((scenario) => scenario.id));

    for (const level of ['decouverte', 'intermediaire'] as const) {
      radio(level).click();
      await fixture.whenStable();
      const expected = order.filter((scenario) => scenario.level === level);
      expect(shown(), level).toEqual(expected.map((scenario) => scenario.id));
      expect(radio(level).checked).toBe(true);
    }

    radio('tous').click();
    await fixture.whenStable();
    expect(shown().length).toBe(CLASSROOM_SCENARIOS.length);
  });

  describe('parcours des scénarios (#1179)', () => {
    const order = recommendedOrder(CLASSROOM_SCENARIOS);
    const total = CLASSROOM_SCENARIOS.length;
    const progressText = (): string | undefined =>
      root().querySelector('[data-guide-scenario-progress-text]')?.textContent?.trim();
    const nextIds = (): string[] =>
      Array.from(root().querySelectorAll('[data-guide-scenario-next]')).map(
        (item) => item.getAttribute('data-guide-scenario-next') ?? '',
      );

    it('aucun réussi : « 0 scénario réussi sur N », le premier conseillé mis en avant', async () => {
      await create(BEGINNER_GUIDE_SEEN);
      state.show();
      await fixture.whenStable();
      expect(progressText()).toBe(`0 scénario réussi sur ${total}`);
      const bar = root().querySelector('[data-guide-scenario-progress] [role="progressbar"]');
      expect(bar?.getAttribute('aria-valuenow')).toBe('0');
      expect(bar?.getAttribute('aria-valuemax')).toBe(String(total));
      expect(nextIds()).toEqual([order[0].id]);
      expect(root().querySelector('[data-guide-scenario-next-text]')?.textContent?.trim()).toBe(
        'Prochain conseillé : « Trop de poissons »',
      );
      const next = root().querySelector(`[data-guide-scenario-next="${order[0].id}"]`);
      expect(next?.querySelector('.guide__next')?.textContent?.trim()).toBe('conseillé');
      expect(next?.querySelector('.guide__button--next')?.getAttribute('data-guide-scenario')).toBe(
        order[0].id,
      );
      expect(root().querySelector('[data-guide-scenarios-all-done]')).toBeNull();
    });

    it('réussis : compte accordé en français et en anglais ; le prochain avance', async () => {
      await create(BEGINNER_GUIDE_SEEN, JSON.stringify([order[0].id]));
      state.show();
      await fixture.whenStable();
      expect(progressText()).toBe(`1 scénario réussi sur ${total}`);
      expect(nextIds()).toEqual([order[1].id]);

      TestBed.inject(ScenarioCompletions).markDone(order[1].id);
      await fixture.whenStable();
      expect(progressText()).toBe(`2 scénarios réussis sur ${total}`);
      expect(nextIds()).toEqual([order[2].id]);
      expect(
        root()
          .querySelector('[data-guide-scenario-progress] [role="progressbar"]')
          ?.getAttribute('aria-valuenow'),
      ).toBe('2');

      TestBed.inject(I18n).setLocale('en');
      await fixture.whenStable();
      expect(progressText()).toBe(`2 of ${total} scenarios completed`);
      expect(root().querySelector('[data-guide-scenario-next-text]')?.textContent?.trim()).toMatch(
        /^Suggested next: “.+”$/,
      );
      TestBed.inject(I18n).setLocale('fr');
    });

    it('le prochain reste annoncé quand le filtre masque son niveau', async () => {
      await create(BEGINNER_GUIDE_SEEN);
      state.show();
      await fixture.whenStable();
      (root().querySelector('[data-guide-scenario-level="intermediaire"]') as HTMLElement).click();
      await fixture.whenStable();
      expect(nextIds()).toEqual([]);
      expect(root().querySelector('[data-guide-scenario-next-text]')).not.toBeNull();
      expect(progressText()).toBe(`0 scénario réussi sur ${total}`);
    });

    it('tous réussis : message de fin, plus de prochain, en français et en anglais', async () => {
      await create(BEGINNER_GUIDE_SEEN, JSON.stringify(order.map((scenario) => scenario.id)));
      state.show();
      await fixture.whenStable();
      expect(progressText()).toBe(`${total} scénarios réussis sur ${total}`);
      expect(nextIds()).toEqual([]);
      expect(root().querySelector('[data-guide-scenario-next-text]')).toBeNull();
      const end = (): string | undefined =>
        root().querySelector('[data-guide-scenarios-all-done]')?.textContent?.trim();
      expect(end()).toMatch(/^Tous les scénarios sont réussis, bravo\./);

      TestBed.inject(I18n).setLocale('en');
      await fixture.whenStable();
      expect(end()).toMatch(/^All scenarios completed, well done\./);
      TestBed.inject(I18n).setLocale('fr');
    });

    it('sauvegardes existantes relues telles quelles : inconnus et doublons ignorés', async () => {
      // Format de #1135, inchangé : tableau JSON d'identifiants, dans l'ordre des réussites.
      await create(
        BEGINNER_GUIDE_SEEN,
        JSON.stringify(['cycle-azote', 'disparu', 'cycle-azote', order[0].id]),
      );
      state.show();
      await fixture.whenStable();
      expect(progressText()).toBe(`2 scénarios réussis sur ${total}`);
      expect(nextIds()).toEqual([order.find((s) => s.id !== 'cycle-azote' && s !== order[0])!.id]);
      // Rien n'est réécrit à la lecture.
      expect(completionsStore.writes).toEqual([]);
    });

    it('sauvegarde illisible : aucun réussi, sans erreur', async () => {
      for (const stored of ['{', '"cycle-azote"', '{"cycle-azote":true}', '[1,null]']) {
        TestBed.resetTestingModule();
        await create(BEGINNER_GUIDE_SEEN, stored);
        state.show();
        await fixture.whenStable();
        expect(progressText(), stored).toBe(`0 scénario réussi sur ${total}`);
        expect(nextIds(), stored).toEqual([order[0].id]);
        (fixture.nativeElement as HTMLElement).remove();
      }
    });
  });

  it('aucun scénario réussi : ni marque ni bouton d’effacement', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    state.show();
    await fixture.whenStable();
    expect(root().querySelectorAll('[data-guide-scenario-done]').length).toBe(0);
    expect(root().querySelector('[data-guide-scenarios-clear]')).toBeNull();
  });

  it('« Copier le lien » (#1119) : copie l’adresse avec `?scenario=`, puis le dit', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    const writeText = vi.fn(() => Promise.resolve());
    const original = Object.getOwnPropertyDescriptor(window.navigator, 'clipboard');
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    try {
      state.show();
      await fixture.whenStable();
      const links = root().querySelectorAll<HTMLButtonElement>('[data-guide-scenario-link]');
      expect(links.length).toBe(root().querySelectorAll('[data-guide-scenario]').length);
      const button = root().querySelector<HTMLButtonElement>(
        '[data-guide-scenario-link="trop-de-poissons"]',
      );
      expect(button?.textContent?.trim()).toBe('Copier le lien');
      expect(button?.getAttribute('aria-label')).toBe(
        'Copier le lien qui ouvre « Trop de poissons »',
      );

      button?.click();
      await vi.waitFor(() => expect(button?.getAttribute('data-copied')).toBe('true'));
      await fixture.whenStable();
      const expected = `${window.location.origin}${window.location.pathname}?scenario=trop-de-poissons`;
      expect(writeText).toHaveBeenCalledWith(expected);
      expect(button?.textContent?.trim()).toBe('Lien copié');
      // Les autres boutons ne changent pas, le guide reste ouvert.
      expect(
        root().querySelector('[data-guide-scenario-link="cycle-azote"]')?.textContent?.trim(),
      ).toBe('Copier le lien');
      expect(dialog()).not.toBeNull();
    } finally {
      if (original) {
        Object.defineProperty(window.navigator, 'clipboard', original);
      } else {
        delete (window.navigator as { clipboard?: unknown }).clipboard;
      }
    }
  });

  it('« Copier le lien » refusé (#1119) : le lien est affiché, à copier à la main', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    const original = Object.getOwnPropertyDescriptor(window.navigator, 'clipboard');
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('refusé')) },
      configurable: true,
    });
    try {
      state.show();
      await fixture.whenStable();
      const button = root().querySelector<HTMLButtonElement>(
        '[data-guide-scenario-link="panne-chauffage"]',
      );
      button?.click();
      await vi.waitFor(() => expect(button?.getAttribute('data-copied')).toBe('false'));
      await fixture.whenStable();
      const failed = root().querySelector('[data-guide-scenario-link-failed]');
      expect(failed?.textContent).toContain('Copie refusée. Lien à copier :');
      expect(failed?.textContent).toContain('?scenario=panne-chauffage');
      expect(button?.textContent?.trim()).toBe('Copier le lien');
    } finally {
      if (original) {
        Object.defineProperty(window.navigator, 'clipboard', original);
      } else {
        delete (window.navigator as { clipboard?: unknown }).clipboard;
      }
    }
  });

  it('« Exporter ce scénario » (#1209) : un bouton par scénario, télécharge son JSON', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    state.show();
    await fixture.whenStable();
    const buttons = root().querySelectorAll<HTMLButtonElement>('[data-guide-scenario-export]');
    expect(buttons.length).toBe(CLASSROOM_SCENARIOS.length);
    const button = root().querySelector<HTMLButtonElement>(
      '[data-guide-scenario-export="ph-derive"]',
    )!;
    expect(button.textContent?.trim()).toBe('Exporter ce scénario');
    expect(button.getAttribute('aria-label')).toBe('Exporter « Le pH qui dérive » en fichier JSON');

    const downloads: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });
    const urls = window.URL as unknown as Record<string, unknown>;
    const created = urls['createObjectURL'];
    const revoked = urls['revokeObjectURL'];
    urls['createObjectURL'] = () => 'blob:scenario';
    urls['revokeObjectURL'] = () => undefined;
    try {
      button.click();
      await fixture.whenStable();
      expect(downloads).toEqual(['scenario-ph-derive.json']);
      expect(state.open()).toBe(true);
    } finally {
      click.mockRestore();
      urls['createObjectURL'] = created;
      urls['revokeObjectURL'] = revoked;
    }
  });

  it('« Fiche de l’enseignant » (#1146) : par-dessus le guide, Échap la ferme seule et rend le focus', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    state.show();
    await fixture.whenStable();
    const buttons = root().querySelectorAll<HTMLButtonElement>('[data-guide-scenario-sheet]');
    expect(buttons.length).toBe(CLASSROOM_SCENARIOS.length);
    const button = root().querySelector<HTMLButtonElement>(
      '[data-guide-scenario-sheet="ph-derive"]',
    )!;
    expect(button.textContent?.trim()).toBe('Fiche de l’enseignant');
    expect(button.getAttribute('aria-label')).toBe('Fiche de l’enseignant de « Le pH qui dérive »');

    button.click();
    await fixture.whenStable();
    const sheet = root().querySelector<HTMLElement>('[data-teacher-sheet]');
    expect(sheet?.getAttribute('data-teacher-sheet')).toBe('ph-derive');
    expect(sheet?.hasAttribute('data-scenario-report')).toBe(true);
    expect(root().querySelector('[data-beginner-guide]')?.classList).toContain('guide--behind');
    await vi.waitFor(() =>
      expect(document.activeElement?.hasAttribute('data-teacher-sheet-print')).toBe(true),
    );

    const escape = key(sheet!, 'Escape');
    await fixture.whenStable();
    expect(escape.defaultPrevented).toBe(true);
    expect(root().querySelector('[data-teacher-sheet]')).toBeNull();
    expect(state.open()).toBe(true);
    expect(root().querySelector('[data-beginner-guide]')?.classList).not.toContain('guide--behind');
    await vi.waitFor(() => expect(document.activeElement).toBe(button));
  });

  it('« Bilan de la classe » (#1212) : tous les scénarios, réussites notées, Échap le ferme seul', async () => {
    await create(BEGINNER_GUIDE_SEEN, '["cycle-azote"]');
    state.show();
    await fixture.whenStable();
    const button = root().querySelector<HTMLButtonElement>('[data-guide-class-summary]')!;
    expect(button.textContent?.trim()).toBe('Bilan de la classe');

    button.click();
    await fixture.whenStable();
    const sheet = root().querySelector<HTMLElement>('[data-class-summary]')!;
    expect(sheet.hasAttribute('data-scenario-report')).toBe(true);
    expect(root().querySelector('[data-beginner-guide]')?.classList).toContain('guide--behind');
    const rows = Array.from(sheet.querySelectorAll<HTMLElement>('[data-class-summary-row]'));
    expect(rows.map((row) => row.getAttribute('data-class-summary-row'))).toEqual(
      recommendedOrder(CLASSROOM_SCENARIOS).map((scenario) => scenario.id),
    );
    const done = rows.filter((row) => row.getAttribute('data-status') === 'termine');
    expect(done.map((row) => row.getAttribute('data-class-summary-row'))).toEqual(['cycle-azote']);
    // Réussi avant #1212 : ni date ni indices notés.
    expect(done[0].textContent).toContain('non noté');
    await vi.waitFor(() =>
      expect(document.activeElement?.hasAttribute('data-class-summary-print')).toBe(true),
    );

    const escape = key(sheet, 'Escape');
    await fixture.whenStable();
    expect(escape.defaultPrevented).toBe(true);
    expect(root().querySelector('[data-class-summary]')).toBeNull();
    expect(state.open()).toBe(true);
    await vi.waitFor(() => expect(document.activeElement).toBe(button));
  });

  it('bilan de la classe ouvert, focus hors du bilan : Échap ne ferme que le bilan ; rouvrir le guide ne le montre plus', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    state.show();
    await fixture.whenStable();
    root().querySelector<HTMLButtonElement>('[data-guide-class-summary]')!.click();
    await fixture.whenStable();
    (document.activeElement as HTMLElement | null)?.blur();
    key(document.body, 'Escape');
    await fixture.whenStable();
    expect(root().querySelector('[data-class-summary]')).toBeNull();
    expect(state.open()).toBe(true);

    root().querySelector<HTMLButtonElement>('[data-guide-class-summary]')!.click();
    await fixture.whenStable();
    state.hide();
    await fixture.whenStable();
    state.show();
    await fixture.whenStable();
    expect(root().querySelector('[data-class-summary]')).toBeNull();
  });

  it('fiche de l’enseignant ouverte, focus hors de la fiche : Échap ne ferme que la fiche', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    state.show();
    await fixture.whenStable();
    root().querySelector<HTMLButtonElement>('[data-guide-scenario-sheet="cycle-azote"]')!.click();
    await fixture.whenStable();
    (document.activeElement as HTMLElement | null)?.blur();
    key(document.body, 'Escape');
    await fixture.whenStable();
    expect(root().querySelector('[data-teacher-sheet]')).toBeNull();
    expect(state.open()).toBe(true);
  });

  it('fiche de l’enseignant ouverte : refermer puis rouvrir le guide ne la montre plus', async () => {
    await create(BEGINNER_GUIDE_SEEN);
    state.show();
    await fixture.whenStable();
    root().querySelector<HTMLButtonElement>('[data-guide-scenario-sheet="cycle-azote"]')!.click();
    await fixture.whenStable();
    expect(root().querySelector('[data-teacher-sheet]')).not.toBeNull();
    state.hide();
    await fixture.whenStable();
    state.show();
    await fixture.whenStable();
    expect(root().querySelector('[data-teacher-sheet]')).toBeNull();
    expect(dialog()).not.toBeNull();
  });

  it('magasin par défaut adossé à localStorage', () => {
    const defaultStore = TestBed.inject(BEGINNER_GUIDE_STORE);
    try {
      defaultStore.write(BEGINNER_GUIDE_STORAGE_KEY, BEGINNER_GUIDE_SEEN);
      expect(window.localStorage.getItem(BEGINNER_GUIDE_STORAGE_KEY)).toBe(BEGINNER_GUIDE_SEEN);
    } finally {
      window.localStorage.removeItem(BEGINNER_GUIDE_STORAGE_KEY);
    }
  });
});
