import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import type { DayPhase } from '../../sim/daylight';
import { SPONGE_CLOGGED_ALERT } from '../../sim/sponge-clogging';
import type { EnvironmentId } from '../../sim/environment';
import { NO_FISH, type PopulationCounts } from '../../sim/population';
import { EMPTY_HEALTH_SUMMARY, healthSummary, type HealthSummary } from '../../sim/health-summary';
import { DEFAULT_WATER_SAMPLE, type WaterSample } from '../../sim/water-dashboard';
import { DEFAULT_WATER_READOUT } from '../../sim/water-quality';
import { HEALTH_FLOOR } from '../../sim/health-scale';
import { DASHBOARD_COLORS, DashboardFrame } from './dashboard-frame';
import { ALERT_TOPICS } from '../../sim/beginner-help';
import { BeginnerGuideState } from '../beginner-guide/beginner-guide-state';
import {
  alertDetailId,
  DashboardStatus,
  SEVERITY_LEVELS,
  STATUS_HEIGHT_PROPERTY,
} from './dashboard-status';
import {
  initialMaintenance,
  MAINTENANCE_DAY_SECONDS,
  maintenanceDone,
  maintenanceReadout,
  type MaintenanceReadout,
  type MaintenanceTask,
} from '../../sim/maintenance';
import type { ReviewPoint } from '../../sim/bilan';
import { lampReadout, type LampReadout } from '../../sim/lamp';
import { feederReadout, type FeederReadout } from '../../sim/auto-feeder';
import type { JournalLine } from '../../sim/journal';
import {
  JOURNAL_FILTER_STORAGE,
  JOURNAL_FILTER_STORAGE_KEY,
  type JournalFilterStorage,
} from './journal-filter-store';
import { NO_ALERT_TARGETS, type AlertTargets } from '../../sim/alert-animals';
import type { GuidePage } from '../../sim/care-guide';
import { ICH_AGGRAVATED_AT } from '../../sim/disease';
import { rawJournalText } from '../../sim/journal-text';

/** Stockage en mémoire, à la façon de `localStorage`. */
function memoryStorage(data = new Map<string, string>()): JournalFilterStorage & {
  readonly data: Map<string, string>;
} {
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

const STARVED: HealthSummary = healthSummary(
  Array.from({ length: 4 }, () => ({ species: 'neon' as const, health: HEALTH_FLOOR, hunger: 1 })),
);

/** `alarm()` : bac tropical à cinq alertes (ammoniaque, faim, nitrates, santé, nitrites). */
@Component({
  imports: [DashboardStatus],
  template: `<app-dashboard-status
    [sample]="sample()"
    [readout]="readout"
    [health]="health()"
    [environment]="environment()"
    [population]="population()"
    [targets]="targets()"
    [highlighted]="highlighted()"
    [maintenance]="maintenance()"
    [lamp]="lamp()"
    [feeder]="feeder()"
    [feederAvailable]="feederAvailable()"
    [reviewOf]="reviewOf()"
    [journal]="journal()"
    [reproduction]="reproduction()"
    [eldest]="eldest()"
    (maintenanceDone)="done.push($event)"
    (feederChanged)="feederChanges.push($event)"
    (feederRefilled)="refills = refills + 1"
    (showAnimalsRequested)="shown.push($event)"
    (wikiPageRequested)="wikiPages.push($event)"
  />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Filtre du journal retenu (#677) : un stockage neuf par hôte, rien ne passe d'un test à l'autre.
  providers: [{ provide: JOURNAL_FILTER_STORAGE, useFactory: memoryStorage }],
})
class StatusHost {
  /** Pages du wiki demandées par les alertes (#366). */
  readonly wikiPages: GuidePage[] = [];
  /** Animaux dont la mise en évidence a été demandée (#483). */
  readonly shown: (readonly number[])[] = [];
  readonly done: MaintenanceTask[] = [];
  readonly maintenance = signal<MaintenanceReadout | null>(null);
  readonly lamp = signal<LampReadout | null>(null);
  readonly feeder = signal<FeederReadout | null>(null);
  readonly feederAvailable = signal(false);
  readonly feederChanges: (readonly number[] | null)[] = [];
  refills = 0;
  readonly reviewOf = signal<(() => readonly ReviewPoint[]) | null>(null);
  readonly journal = signal<readonly JournalLine[] | null>(null);
  readonly reproduction = signal<string | null>(null);
  readonly eldest = signal<string | null>(null);
  readonly targets = signal<AlertTargets>(NO_ALERT_TARGETS);
  readonly highlighted = signal(0);
  readonly sample = signal<WaterSample>(DEFAULT_WATER_SAMPLE);
  readonly readout = DEFAULT_WATER_READOUT;
  readonly health = signal<HealthSummary>(EMPTY_HEALTH_SUMMARY);
  readonly environment = signal<EnvironmentId>('tropical');
  readonly population = signal<PopulationCounts>(NO_FISH);

  /** Bac à cinq alertes, valeurs de l'eau décalées de `shift`. */
  alarm(shift = 0): void {
    this.sample.set({
      ...DEFAULT_WATER_SAMPLE,
      ammonia: 6 + shift,
      nitrite: 2.5 + shift,
      nitrate: 50 + shift,
    });
    this.health.set(STARVED);
  }
}

describe('rappel d’entretien (#513)', () => {
  const DAY = MAINTENANCE_DAY_SECONDS;

  function mount(): {
    host: StatusHost;
    root: HTMLElement;
    flush: () => void;
    status: () => DashboardStatus;
  } {
    const fixture = TestBed.createComponent(StatusHost);
    const flush = (): void => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    };
    flush();
    const status = (): DashboardStatus =>
      fixture.debugElement.query(By.directive(DashboardStatus))
        .componentInstance as DashboardStatus;
    return {
      host: fixture.componentInstance,
      root: fixture.nativeElement as HTMLElement,
      flush,
      status,
    };
  }

  it('sans calendrier (capture), aucun rappel', () => {
    const { root } = mount();
    expect(root.querySelector('[data-maintenance]')).toBeNull();
  });

  it('affiche un rappel en texte et icône, sans créer d’alerte', () => {
    const { host, root, flush } = mount();
    host.maintenance.set(maintenanceReadout(initialMaintenance(0), 7 * DAY, ['waterChange']));
    flush();
    const chip = root.querySelector('[data-maintenance]')!;
    expect(chip.textContent).toContain('changement d’eau');
    expect(chip.querySelector('svg')).not.toBeNull();
    expect(chip.getAttribute('data-level')).toBeNull();
    expect(root.querySelector('[data-alert-none]')).not.toBeNull();
  });

  it('déplie tâches et journal ; « Fait » seulement sans geste dans le jeu', () => {
    const { host, root, flush } = mount();
    const state = maintenanceDone(initialMaintenance(0), 'waterChange', DAY);
    host.maintenance.set(maintenanceReadout(state, 2 * DAY));
    flush();
    root.querySelector<HTMLElement>('[data-maintenance]')!.click();
    flush();
    expect(root.querySelector('[data-maintenance-log]')!.textContent).toContain(
      'Jour 2 : Changement d’eau',
    );
    expect(root.querySelector('[data-maintenance-done="waterChange"]')).toBeNull();
    root.querySelector<HTMLElement>('[data-maintenance-done="filter"]')!.click();
    expect(host.done).toEqual(['filter']);
  });

  it('éponge encrassée (#1164) : alerte et geste sous l’échéance du filtre, au seuil seulement', () => {
    const { host, root, flush } = mount();
    host.maintenance.set(maintenanceReadout(initialMaintenance(0), DAY));
    host.sample.set({ ...DEFAULT_WATER_SAMPLE, spongeDirt: SPONGE_CLOGGED_ALERT - 0.01 });
    flush();
    root.querySelector<HTMLElement>('[data-maintenance]')!.click();
    flush();
    expect(root.querySelector('[data-maintenance-sponge]')).toBeNull();
    expect(root.querySelector('[data-alert="sponge"]')).toBeNull();

    host.sample.set({ ...DEFAULT_WATER_SAMPLE, spongeDirt: 0.62 });
    flush();
    const line = root.querySelector('[data-maintenance-task="filter"] [data-maintenance-sponge]');
    expect(line?.textContent?.trim()).toBe(
      'Éponge encrassée à 62 % : la rincer dans l’eau du bac.',
    );
    expect(root.querySelectorAll('[data-maintenance-sponge]')).toHaveLength(1);
    expect(root.querySelector('[data-alert="sponge"]')?.textContent).toContain('Filtre encrassé');
  });

  it('lampe (#584) : durée, plage et conseil dans le calendrier déplié', () => {
    const { host, root, flush } = mount();
    host.maintenance.set(maintenanceReadout(initialMaintenance(0), DAY));
    flush();
    root.querySelector<HTMLElement>('[data-maintenance]')!.click();
    flush();
    expect(root.querySelector('[data-lamp]')).toBeNull();
    host.lamp.set(lampReadout({ lighting: 12, lampOn: 20 }));
    flush();
    const line = root.querySelector('[data-lamp]')!;
    expect(line.getAttribute('data-lamp-advice')).toBe('longue');
    expect(line.textContent).toContain('12 h par jour');
    expect(line.textContent).toContain('20:00 → 08:00');
    expect(line.textContent).toContain('conseillé : 8 à 10 h, approximation de jeu');
  });

  it('distributeur (#583) : poser, régler, remplir, retirer depuis le calendrier', () => {
    const { host, root, flush } = mount();
    host.maintenance.set(maintenanceReadout(initialMaintenance(0), DAY));
    flush();
    root.querySelector<HTMLElement>('[data-maintenance]')!.click();
    flush();
    // Bac sans distributeur possible : rien.
    expect(root.querySelector('[data-feeder-panel]')).toBeNull();
    host.feederAvailable.set(true);
    flush();
    expect(root.querySelector('[data-feeder]')!.textContent).toContain('aucun');
    root.querySelector<HTMLElement>('[data-feeder-install]')!.click();
    expect(host.feederChanges).toEqual([[9]]);
    host.feeder.set(feederReadout({ hours: [9, 18], stock: 12 }));
    flush();
    expect(root.querySelector('[data-feeder]')!.textContent).toContain('12 / 14 rations');
    const count = root.querySelector<HTMLSelectElement>('[data-feeder-count]')!;
    expect(count.value).toBe('2');
    count.value = '3';
    count.dispatchEvent(new Event('change'));
    expect(host.feederChanges.at(-1)).toEqual([8, 13, 18]);
    const second = root.querySelector<HTMLSelectElement>('[data-feeder-hour="1"]')!;
    expect(second.value).toBe('18');
    second.value = '20';
    second.dispatchEvent(new Event('change'));
    expect(host.feederChanges.at(-1)).toEqual([9, 20]);
    root.querySelector<HTMLElement>('[data-feeder-refill]')!.click();
    expect(host.refills).toBe(1);
    root.querySelector<HTMLElement>('[data-feeder-remove]')!.click();
    expect(host.feederChanges.at(-1)).toBeNull();
  });

  it('distributeur sans mangeur de granulés (#1333) : le panneau explique qu’il ne lâche rien', () => {
    const { host, root, flush } = mount();
    host.maintenance.set(maintenanceReadout(initialMaintenance(0), DAY));
    host.feederAvailable.set(true);
    host.population.set({ ...NO_FISH, grenouille: 2 });
    flush();
    root.querySelector<HTMLElement>('[data-maintenance]')!.click();
    flush();
    const idle = root.querySelector('[data-feeder-idle]');
    expect(idle!.textContent).toContain('Aucun animal du bac ne mange les granulés');
    host.feeder.set(feederReadout({ hours: [9], stock: 14 }));
    flush();
    expect(root.querySelector('[data-feeder-idle]')).not.toBeNull();
    // L'axolotl aspire les granulés du fond (#1395) : plus d'explication.
    host.population.set({ ...NO_FISH, grenouille: 2, axolotl: 1 });
    flush();
    expect(root.querySelector('[data-feeder-idle]')).toBeNull();
  });

  it('distributeur vide (#583) : alerte « Distributeur vide »', () => {
    const { host, root, flush } = mount();
    host.feederAvailable.set(true);
    host.feeder.set(feederReadout({ hours: [9], stock: 3 }));
    flush();
    expect(root.querySelector('[data-alert="feeder"]')).toBeNull();
    host.feeder.set(feederReadout({ hours: [9], stock: 0 }));
    flush();
    expect(root.querySelector('[data-alert="feeder"]')!.textContent).toContain('Distributeur vide');
  });

  it('bilan du bac (#514) : absent sans source, jamais déplié sans demande', () => {
    const { host, root, flush } = mount();
    expect(root.querySelector('[data-review]')).toBeNull();
    let calls = 0;
    const point: ReviewPoint = {
      id: 'density',
      severity: 'attention',
      title: 'Trop d’animaux pour ce bac',
      measure: '60 animaux dans 288 L',
      action: 'Retirer des animaux',
    };
    host.reviewOf.set(() => {
      calls++;
      return [point];
    });
    flush();
    const button = root.querySelector<HTMLElement>('[data-review]')!;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('[data-review-detail]')).toBeNull();
    expect(calls).toBe(0);
    button.click();
    flush();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe('bilan-detail');
    const detail = root.querySelector('#bilan-detail')!;
    expect(detail.getAttribute('role')).toBe('group');
    expect(detail.textContent).toContain('60 animaux dans 288 L');
    expect(detail.textContent).toContain('À faire');
    button.click();
    flush();
    expect(root.querySelector('[data-review-detail]')).toBeNull();
  });

  it('doyen du bac (#877) : en tête du bilan déplié, absent sans doyen', () => {
    const { host, root, flush } = mount();
    host.reviewOf.set(() => []);
    flush();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    expect(root.querySelector('[data-review-eldest]')).toBeNull();
    host.eldest.set('Doyen du bac : Néon, 2 ans et 3 jours.');
    flush();
    expect(root.querySelector('[data-review-eldest]')!.textContent!.trim()).toBe(
      'Doyen du bac : Néon, 2 ans et 3 jours.',
    );
  });

  it('journal (#581) : dans le bilan déplié ; vide, le dit ; rempli, liste datée', () => {
    const { host, root, flush } = mount();
    host.reviewOf.set(() => []);
    flush();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    // Sans journal : bilan seul, sans bouton.
    expect(root.querySelector('[data-journal]')).toBeNull();
    host.journal.set([]);
    flush();
    const tab = root.querySelector<HTMLElement>('[data-journal]')!;
    expect(tab.getAttribute('aria-pressed')).toBe('false');
    expect(root.querySelector('[data-review-empty]')).not.toBeNull();
    tab.click();
    flush();
    expect(tab.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('[data-review-detail]')!.getAttribute('aria-label')).toBe(
      'Journal du bac',
    );
    expect(root.querySelector('[data-journal-empty]')).not.toBeNull();
    expect(root.querySelector('[data-review-empty]')).toBeNull();
    host.journal.set([
      {
        kind: 'ponte',
        group: 'reproduction',
        day: 2,
        text: 'Ponte : 3 œufs (Corydora)',
        texts: rawJournalText('Ponte : 3 œufs (Corydora)'),
      },
      {
        kind: 'changementEau',
        group: 'entretien',
        day: 1,
        text: 'Changement d’eau',
        texts: rawJournalText('Changement d’eau'),
      },
    ]);
    flush();
    const items = [...root.querySelectorAll('[data-journal-detail] li')];
    expect(items.map((item) => item.textContent!.trim())).toEqual([
      'Jour 2 : Ponte : 3 œufs (Corydora)',
      'Jour 1 : Changement d’eau',
    ]);
    // Liste sans numéro (#592) : 1 ne désigne pas le premier événement.
    expect(root.querySelector('[data-journal-detail] ol')).toBeNull();
    expect(root.querySelector('[data-journal-detail] ul')).not.toBeNull();
    root.querySelector<HTMLElement>('[data-review-tab]')!.click();
    flush();
    expect(root.querySelector('[data-journal-detail]')).toBeNull();
    expect(root.querySelector('[data-review-empty]')).not.toBeNull();
    // Replié puis rouvert : le bilan d'abord.
    root.querySelector<HTMLElement>('[data-journal]')!.click();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    expect(root.querySelector('[data-review-detail]')).toBeNull();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    expect(root.querySelector('[data-journal-detail]')).toBeNull();
    expect(root.querySelector('[data-journal]')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('journal (#655) : icône par famille, filtre par type, « rien à signaler »', () => {
    const { host, root, flush } = mount();
    host.reviewOf.set(() => []);
    host.journal.set([]);
    flush();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    root.querySelector<HTMLElement>('[data-journal]')!.click();
    flush();
    const empty = (): string | null =>
      root.querySelector('[data-journal-empty]')?.textContent?.trim() ?? null;
    expect(empty()).toBe('Rien à signaler.');
    const filters = [...root.querySelectorAll<HTMLElement>('[data-journal-filter]')];
    expect(filters.map((button) => button.textContent!.trim())).toEqual([
      'Tout',
      'Santé',
      'Reproduction',
      'Entretien',
      'Alertes',
    ]);
    expect(filters.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false',
      'false',
    ]);
    host.journal.set([
      {
        kind: 'naissance',
        group: 'reproduction',
        day: 3,
        text: 'Naissance : 2 alevins (Guppy)',
        texts: rawJournalText('Naissance : 2 alevins (Guppy)'),
      },
      {
        kind: 'seance',
        group: 'entretien',
        day: 2,
        text: 'Séance d’entretien terminée',
        texts: rawJournalText('Séance d’entretien terminée'),
      },
      {
        kind: 'ponte',
        group: 'reproduction',
        day: 1,
        text: 'Ponte : 3 œufs (Corydora)',
        texts: rawJournalText('Ponte : 3 œufs (Corydora)'),
      },
    ]);
    flush();
    const kinds = (): (string | null)[] =>
      [...root.querySelectorAll('[data-journal-detail] li')].map((item) =>
        item.getAttribute('data-journal-kind'),
      );
    expect(kinds()).toEqual(['naissance', 'seance', 'ponte']);
    // Une icône pixel art par ligne, décorative.
    const icons = root.querySelectorAll('[data-journal-detail] li svg[aria-hidden="true"]');
    expect(icons).toHaveLength(3);
    expect(icons[0]!.querySelectorAll('rect').length).toBeGreaterThan(0);
    root.querySelector<HTMLElement>('[data-journal-filter="reproduction"]')!.click();
    flush();
    expect(kinds()).toEqual(['naissance', 'ponte']);
    expect(
      root.querySelector('[data-journal-filter="reproduction"]')!.getAttribute('aria-pressed'),
    ).toBe('true');
    root.querySelector<HTMLElement>('[data-journal-filter="entretien"]')!.click();
    flush();
    expect(kinds()).toEqual(['seance']);
    // Aucune ligne du type : la liste se vide, le message le dit.
    root.querySelector<HTMLElement>('[data-journal-filter="sante"]')!.click();
    flush();
    expect(kinds()).toEqual([]);
    expect(empty()).toBe('Rien à signaler.');
    // Bilan replié puis rouvert : le filtre garde sa sélection (#677, auparavant « Tout »).
    root.querySelector<HTMLElement>('[data-review]')!.click();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    root.querySelector<HTMLElement>('[data-journal]')!.click();
    flush();
    expect(kinds()).toEqual([]);
    root.querySelector<HTMLElement>('[data-journal-filter="tout"]')!.click();
    flush();
    expect(kinds()).toEqual(['naissance', 'seance', 'ponte']);
  });

  it('journal par jour (#894) : en-tête par jour, filtre appliqué, présentation gardée', () => {
    const { host, root, flush } = mount();
    host.reviewOf.set(() => []);
    host.journal.set([
      {
        kind: 'naissance',
        group: 'reproduction',
        day: 14,
        text: 'Naissance : 2 alevins (Guppy)',
        texts: rawJournalText('Naissance : 2 alevins (Guppy)'),
      },
      {
        kind: 'seance',
        group: 'entretien',
        day: 14,
        text: 'Séance d’entretien terminée',
        texts: rawJournalText('Séance d’entretien terminée'),
      },
      {
        kind: 'ponte',
        group: 'reproduction',
        day: 2,
        text: 'Ponte : 3 œufs (Corydora)',
        texts: rawJournalText('Ponte : 3 œufs (Corydora)'),
      },
    ]);
    flush();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    root.querySelector<HTMLElement>('[data-journal]')!.click();
    flush();
    const views = [...root.querySelectorAll<HTMLElement>('[data-journal-view]')];
    expect(views.map((button) => button.textContent!.trim())).toEqual(['Liste', 'Par jour']);
    expect(views.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(root.querySelector('[data-journal-days]')).toBeNull();
    views[1]!.click();
    flush();
    const heads = (): string[] =>
      [...root.querySelectorAll('[data-journal-day-head]')].map((head) => head.textContent!.trim());
    expect(heads()).toEqual(['Jour 14 · été · 2 événements', 'Jour 2 · printemps · 1 événement']);
    const day = root.querySelector('[data-journal-day="14"]')!;
    expect(day.getAttribute('role')).toBe('group');
    expect(day.getAttribute('aria-label')).toBe('Jour 14 · été · 2 événements');
    expect(day.getAttribute('data-journal-season')).toBe('ete');
    // Le jour est dans l'en-tête : les lignes ne le répètent pas.
    expect([...day.querySelectorAll('li')].map((item) => item.textContent!.trim())).toEqual([
      'Naissance : 2 alevins (Guppy)',
      'Séance d’entretien terminée',
    ]);
    root.querySelector<HTMLElement>('[data-journal-filter="entretien"]')!.click();
    flush();
    expect(heads()).toEqual(['Jour 14 · été · 1 événement']);
    // Aucune ligne de la famille : pas d'en-tête, « rien à signaler ».
    root.querySelector<HTMLElement>('[data-journal-filter="alertes"]')!.click();
    flush();
    expect(heads()).toEqual([]);
    expect(root.querySelector('[data-journal-empty]')?.textContent?.trim()).toBe(
      'Rien à signaler.',
    );
    // Bilan replié puis rouvert : la présentation reste « Par jour ».
    root.querySelector<HTMLElement>('[data-journal-filter="tout"]')!.click();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    root.querySelector<HTMLElement>('[data-journal]')!.click();
    flush();
    expect(root.querySelector('[data-journal-view="jours"]')!.getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(heads()).toHaveLength(2);
    root.querySelector<HTMLElement>('[data-journal-view="liste"]')!.click();
    flush();
    expect(root.querySelector('[data-journal-days]')).toBeNull();
    expect(root.querySelectorAll('[data-journal-detail] li')).toHaveLength(3);
  });

  it('filtre du journal (#677) : retenu au rechargement ; valeur inconnue : « Tout »', () => {
    const storage = memoryStorage();
    TestBed.overrideComponent(StatusHost, {
      set: { providers: [{ provide: JOURNAL_FILTER_STORAGE, useValue: storage }] },
    });
    const pressed = (root: HTMLElement): string[] =>
      [...root.querySelectorAll('[data-journal-filter][aria-pressed="true"]')].map((button) =>
        button.getAttribute('data-journal-filter')!,
      );
    const open = (): HTMLElement => {
      const { host, root, flush } = mount();
      host.reviewOf.set(() => []);
      host.journal.set([]);
      flush();
      root.querySelector<HTMLElement>('[data-review]')!.click();
      flush();
      root.querySelector<HTMLElement>('[data-journal]')!.click();
      flush();
      return root;
    };
    const first = open();
    expect(pressed(first)).toEqual(['tout']);
    first.querySelector<HTMLElement>('[data-journal-filter="entretien"]')!.click();
    expect(storage.data.get(JOURNAL_FILTER_STORAGE_KEY)).toBe('entretien');
    // Page rechargée : un nouveau composant relit le filtre retenu.
    expect(pressed(open())).toEqual(['entretien']);
    storage.data.set(JOURNAL_FILTER_STORAGE_KEY, 'licornes');
    expect(pressed(open())).toEqual(['tout']);
  });

  it('bilan de reproduction (#677) : « rien de nouveau » sans événement, compte sinon', () => {
    const { host, root, flush } = mount();
    host.reviewOf.set(() => []);
    host.journal.set([]);
    host.reproduction.set('Reproduction, 7 derniers jours : rien de nouveau.');
    flush();
    const summary = (): string | null =>
      root.querySelector('[data-reproduction-summary]')?.textContent?.trim() ?? null;
    expect(summary()).toBeNull();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    // Dans le bilan, sous ses points.
    expect(summary()).toBe('Reproduction, 7 derniers jours : rien de nouveau.');
    expect(root.querySelector('[data-review-empty]')).not.toBeNull();
    host.reproduction.set(
      'Reproduction, 7 derniers jours : Guppy, 1 naissance (2 alevins) ; Corydora, 1 ponte (4 œufs).',
    );
    flush();
    expect(summary()).toContain('Guppy, 1 naissance (2 alevins)');
    // Dans le journal : seulement sous le filtre « Reproduction ».
    root.querySelector<HTMLElement>('[data-journal]')!.click();
    flush();
    expect(summary()).toBeNull();
    root.querySelector<HTMLElement>('[data-journal-filter="reproduction"]')!.click();
    flush();
    expect(summary()).toContain('Corydora, 1 ponte (4 œufs)');
    expect(root.querySelector('[data-journal-empty]')!.textContent!.trim()).toBe(
      'Rien à signaler.',
    );
    // Sans bilan fourni (capture) : rien.
    host.reproduction.set(null);
    flush();
    expect(summary()).toBeNull();
  });

  it('detailOpen (#592) : vrai tant qu’une alerte, le calendrier ou le bilan est déplié', () => {
    const { host, root, flush, status } = mount();
    host.maintenance.set(maintenanceReadout(initialMaintenance(0), DAY));
    host.reviewOf.set(() => []);
    flush();
    expect(status().detailOpen()).toBe(false);
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    expect(status().detailOpen()).toBe(true);
    root.querySelector<HTMLElement>('[data-maintenance]')!.click();
    flush();
    expect(status().detailOpen()).toBe(true);
    root.querySelector<HTMLElement>('[data-maintenance]')!.click();
    flush();
    expect(status().detailOpen()).toBe(false);
  });

  it('bilan vide : le dit ; le déplier replie le calendrier', () => {
    const { host, root, flush } = mount();
    host.maintenance.set(maintenanceReadout(initialMaintenance(0), DAY));
    host.reviewOf.set(() => []);
    flush();
    root.querySelector<HTMLElement>('[data-maintenance]')!.click();
    flush();
    root.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    expect(root.querySelector('[data-review-empty]')).not.toBeNull();
    expect(root.querySelector('[data-maintenance-detail]')).toBeNull();
  });
});

describe('DashboardStatus (#260)', () => {
  let fixture: ComponentFixture<StatusHost>;
  const root = () => fixture.nativeElement as HTMLElement;
  const chips = () => [...root().querySelectorAll<HTMLButtonElement>('.status__chip')];
  const announcement = () => root().querySelector('[role="status"]')!.textContent!.trim();

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [StatusHost] });
    fixture = TestBed.createComponent(StatusHost);
    await fixture.whenStable();
  });

  it('alerte de faim dépliée : espèces nommées, bouton qui demande la mise en évidence (#483)', async () => {
    const host = fixture.componentInstance;
    host.alarm();
    host.targets.set({
      ...NO_ALERT_TARGETS,
      hunger: { ids: [1, 2, 7], groups: [{ species: 'neon', count: 3 }] },
    });
    await fixture.whenStable();
    root().querySelector<HTMLButtonElement>('[data-alert="hunger"] .status__chip')!.click();
    await fixture.whenStable();
    expect(root().querySelector('[data-alert-animals="hunger"]')!.textContent).toContain('3 néons');
    root().querySelector<HTMLButtonElement>('[data-alert-show="hunger"]')!.click();
    expect(host.shown).toEqual([[1, 2, 7]]);
    host.highlighted.set(3);
    await fixture.whenStable();
    expect(root().querySelector('[data-alert-highlight-announcement]')!.textContent).toContain(
      '3 animaux mis en évidence',
    );
  });

  it('alerte sans animal désigné : pas de bouton ; composé de l’eau : pas de ligne (#483)', async () => {
    const host = fixture.componentInstance;
    host.alarm();
    await fixture.whenStable();
    root().querySelector<HTMLButtonElement>('[data-alert="hunger"] .status__chip')!.click();
    await fixture.whenStable();
    expect(root().querySelector('[data-alert-animals="hunger"]')!.textContent).toContain('aucun');
    expect(root().querySelector('[data-alert-show]')).toBeNull();
    root().querySelector<HTMLButtonElement>('[data-alert="ammonia"] .status__chip')!.click();
    await fixture.whenStable();
    expect(root().querySelector('[data-alert-animals]')).toBeNull();
  });

  it('bac sans alerte : « Aucune alerte » avec icône, annoncé sobrement', () => {
    const none = root().querySelector('[data-alert-none]')!;
    expect(none.textContent).toContain('Aucune alerte');
    expect(none.querySelectorAll('svg rect').length).toBeGreaterThan(0);
    expect(chips()).toHaveLength(0);
    expect(announcement()).toBe('Aucune alerte.');
  });

  it('santé : quatre lignes en texte et icône, texte lu complet', async () => {
    fixture.componentInstance.health.set(STARVED);
    await fixture.whenStable();
    const items = [...root().querySelectorAll<HTMLElement>('[data-health]')];
    expect(items.map((i) => i.dataset['health'])).toEqual([
      'health',
      'hunger',
      'sick',
      'distressed',
    ]);
    const value = (id: string) =>
      root().querySelector(`[data-health-value="${id}"]`)!.textContent!.trim();
    expect(value('health')).toBe('20 %');
    expect(value('hunger')).toBe('100 %');
    expect(value('sick')).toBe('4');
    expect(value('distressed')).toBe('4');
    for (const item of items) {
      expect(item.querySelectorAll('svg rect').length).toBeGreaterThan(0);
      expect(item.querySelector('.visually-hidden')!.textContent!.trim()).toBe(item.title);
    }
    expect(items[0]!.dataset['level']).toBe('rouge');
  });

  it('au plus trois alertes, icône + gravité + message, et un compteur « +N »', async () => {
    fixture.componentInstance.alarm();
    await fixture.whenStable();
    expect(chips()).toHaveLength(3);
    const first = chips()[0]!;
    expect(first.querySelector('.status__severity')!.textContent!.trim()).toBe('Critique');
    expect(first.querySelector('.status__message')!.textContent!.trim()).toBe(
      'Ammoniaque trop haute',
    );
    expect(first.querySelectorAll('svg rect').length).toBeGreaterThan(0);
    expect(first.dataset['level']).toBe(SEVERITY_LEVELS.critique);
    const more = root().querySelector('[data-alerts-more]')!;
    expect(more.textContent).toContain('+2');
    expect(more.textContent).toContain('2 autres alertes');
    expect(announcement()).toMatch(/^5 alertes : Ammoniaque trop haute \(critique\)/);
  });

  it('une alerte se déplie (une à la fois) sur sa cause et son action, `aria-expanded`', async () => {
    fixture.componentInstance.alarm();
    await fixture.whenStable();
    const [first, second] = chips();
    expect(first!.getAttribute('aria-expanded')).toBe('false');
    expect(first!.hasAttribute('aria-controls')).toBe(false);
    expect(root().querySelector('[data-alert-detail]')).toBeNull();

    first!.click();
    await fixture.whenStable();
    expect(first!.getAttribute('aria-expanded')).toBe('true');
    expect(first!.getAttribute('aria-controls')).toBe(alertDetailId('ammonia'));
    const detail = root().querySelector(`#${alertDetailId('ammonia')}`)!;
    expect(detail.textContent).toContain('Cause probable : déchets des animaux');
    expect(detail.textContent).toContain('À faire : Changer l’eau');

    second!.click();
    await fixture.whenStable();
    expect(first!.getAttribute('aria-expanded')).toBe('false');
    expect(second!.getAttribute('aria-expanded')).toBe('true');
    expect(root().querySelectorAll('[data-alert-detail]')).toHaveLength(1);
    second!.click();
    await fixture.whenStable();
    expect(root().querySelector('[data-alert-detail]')).toBeNull();
  });

  it('« Pourquoi ? » sous une alerte dépliée : ouvre le guide sur l’explication liée (#240)', async () => {
    const guide = TestBed.inject(BeginnerGuideState);
    const show = vi.spyOn(guide, 'show');
    fixture.componentInstance.alarm();
    await fixture.whenStable();
    chips()[0]!.click();
    await fixture.whenStable();
    const why = root().querySelector<HTMLButtonElement>('[data-alert-why="ammonia"]')!;
    expect(why.textContent?.trim()).toBe('Pourquoi ?');
    expect(why.getAttribute('aria-haspopup')).toBe('dialog');
    expect(why.getAttribute('aria-label')).toBe('Pourquoi ? Le cycle de l’azote');
    why.click();
    expect(show).toHaveBeenCalledWith(ALERT_TOPICS.ammonia);
    expect(guide.topic()).toBe('azote');
    guide.hide();
  });

  it('points blancs : alerte avec un bouton « Wiki : Maladies » qui demande la page (#366)', async () => {
    fixture.componentInstance.health.set(
      healthSummary([
        { species: 'neon', health: 1, hunger: 0.2, ich: ICH_AGGRAVATED_AT },
        { species: 'neon', health: 1, hunger: 0.2 },
      ]),
    );
    await fixture.whenStable();
    expect(chips()).toHaveLength(1);
    expect(chips()[0]!.textContent).toContain('Points blancs');
    expect(root().querySelector('[data-alert="ich"]')?.getAttribute('data-severity')).toBe(
      'critique',
    );
    expect(announcement()).toBe('1 alerte : Points blancs (critique).');
    chips()[0]!.click();
    await fixture.whenStable();
    const link = root().querySelector<HTMLButtonElement>('[data-alert-wiki="maladies"]')!;
    expect(link.textContent?.trim()).toBe('Wiki : Maladies');
    expect(link.getAttribute('aria-label')).toBe('Ouvrir le wiki : page « Maladies »');
    link.click();
    expect(fixture.componentInstance.wikiPages).toEqual(['maladies']);
    const sick = root().querySelector('[data-health="sick"]')!;
    expect(sick.getAttribute('title')).toContain('dont 1 avec des points blancs');
  });

  it('alertes sans lien vers le wiki : aucun bouton « Wiki »', async () => {
    fixture.componentInstance.alarm();
    await fixture.whenStable();
    const alertIds = [...root().querySelectorAll<HTMLElement>('[data-alert]')].map(
      (alert) => alert.dataset['alert']!,
    );
    expect(alertIds.length).toBeGreaterThan(0);
    for (const id of alertIds) {
      root().querySelector<HTMLButtonElement>(`[data-alert="${id}"] .status__chip`)!.click();
      await fixture.whenStable();
      expect(root().querySelector('[data-alert-wiki]')).toBeNull();
    }
  });

  it('alertes calculées depuis l’eau et la santé reçues, ordonnées par gravité', async () => {
    fixture.componentInstance.sample.set({ ...DEFAULT_WATER_SAMPLE, nitrite: 6 });
    fixture.componentInstance.health.set(STARVED);
    await fixture.whenStable();
    const ids = [...root().querySelectorAll<HTMLElement>('[data-alert]')].map(
      (el) => el.dataset['alert'],
    );
    expect(ids).toEqual(['nitrite', 'hunger', 'health']);
  });

  it('mélange déconseillé de la population reçue : alerte « attention », retirée avec l’espèce (#271)', async () => {
    const host = fixture.componentInstance;
    host.environment.set('paludarium');
    host.population.set({ ...NO_FISH, axolotl: 2, grenouille: 3, triton: 2 });
    await fixture.whenStable();
    const alert = root().querySelector<HTMLElement>('[data-alert="mix"]');
    expect(alert?.dataset['severity']).toBe('attention');
    expect(alert?.textContent).toContain('Mélange déconseillé');
    expect(announcement()).toBe('1 alerte : Mélange déconseillé (attention).');

    host.population.set({ ...NO_FISH, grenouille: 3, triton: 2 });
    await fixture.whenStable();
    expect(root().querySelector('[data-alert="mix"]')).toBeNull();
  });

  it('couleurs du cadre posées en variables CSS sur l’hôte (même test de contraste)', () => {
    const host = root().querySelector<HTMLElement>('app-dashboard-status')!;
    expect(host.style.getPropertyValue('--dashboard-ink')).toBe(DASHBOARD_COLORS.ink);
    expect(host.style.getPropertyValue('--dashboard-ink-muted')).toBe(DASHBOARD_COLORS.inkMuted);
    expect(host.style.getPropertyValue('--dashboard-rest-opacity')).toBe('');
  });

  it('alerte dépliée qui disparaît : le détail se referme', async () => {
    fixture.componentInstance.alarm();
    await fixture.whenStable();
    chips()[0]!.click();
    await fixture.whenStable();
    fixture.componentInstance.sample.set(DEFAULT_WATER_SAMPLE);
    fixture.componentInstance.health.set(EMPTY_HEALTH_SUMMARY);
    await fixture.whenStable();
    expect(root().querySelector('[data-alert-detail]')).toBeNull();
  });

  it('annonce non répétée : même liste d’alertes recalculée, aucun changement du texte annoncé', async () => {
    fixture.componentInstance.alarm();
    await fixture.whenStable();
    const status = root().querySelector('[role="status"]')!;
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => changes.push(...records));
    observer.observe(status, { childList: true, characterData: true, subtree: true });
    for (let i = 0; i < 5; i++) {
      // Nouveau relevé, nouvelles valeurs, mêmes sujets et gravités.
      fixture.componentInstance.alarm(i / 10);
      fixture.componentInstance.health.set(
        healthSummary([{ species: 'neon', health: 0.21 + i / 100, hunger: 1 }]),
      );
      await fixture.whenStable();
    }
    observer.disconnect();
    expect(changes).toEqual([]);
  });
});

@Component({
  imports: [DashboardFrame],
  template: `<app-dashboard-frame
    [sample]="sample()"
    [readout]="readout"
    [phase]="phase()"
    [hour]="hour()"
    [speed]="speed()"
  />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class FrameHost {
  readonly sample = signal<WaterSample>(DEFAULT_WATER_SAMPLE);
  readonly readout = DEFAULT_WATER_READOUT;
  readonly phase = signal<DayPhase>('jour');
  readonly hour = signal(12);
  readonly speed = signal(1);
}

describe('DashboardFrame : simulation et alertes (#260)', () => {
  let fixture: ComponentFixture<FrameHost>;
  const root = () => fixture.nativeElement as HTMLElement;
  const sim = () => root().querySelector<HTMLElement>('[data-dashboard-sim]')!;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [FrameHost] });
    fixture = TestBed.createComponent(FrameHost);
    await fixture.whenStable();
  });

  it('moment de la journée (icône et texte), heure et vitesse', async () => {
    expect(sim().textContent).toContain('Jour');
    expect(sim().querySelector('[data-dashboard-hour]')!.textContent!.trim()).toBe('12:00');
    expect(sim().querySelector('[data-dashboard-speed]')!.textContent).toContain('×1');
    expect(sim().querySelectorAll('svg rect').length).toBeGreaterThan(0);
    expect(sim().title).toBe('Simulation : jour, 12:00, vitesse ×1');
    fixture.componentInstance.phase.set('nuit');
    fixture.componentInstance.hour.set(22.5);
    fixture.componentInstance.speed.set(0);
    await fixture.whenStable();
    expect(sim().dataset['phase']).toBe('nuit');
    expect(sim().textContent).toContain('Nuit');
    expect(sim().textContent).toContain('22:30');
    expect(sim().textContent).toContain('Pause');
    expect(sim().title).toBe('Simulation : nuit, 22:30, en pause');
    fixture.componentInstance.hour.set(Number.NaN);
    await fixture.whenStable();
    expect(sim().querySelector('[data-dashboard-hour]')!.textContent!.trim()).toBe('–');
  });
});

describe('hauteur du bandeau publiée pour « Commandes » (#610)', () => {
  /** Observateur factice : jsdom n'a pas de `ResizeObserver` ; le rappel est appelé à la main. */
  class FakeObserver {
    static last: FakeObserver | null = null;
    readonly observed: Element[] = [];
    disconnected = false;
    constructor(readonly callback: () => void) {
      FakeObserver.last = this;
    }
    observe(target: Element): void {
      this.observed.push(target);
    }
    disconnect(): void {
      this.disconnected = true;
    }
  }

  const root = (): CSSStyleDeclaration => document.documentElement.style;

  afterEach(() => {
    vi.unstubAllGlobals();
    FakeObserver.last = null;
    root().removeProperty(STATUS_HEIGHT_PROPERTY);
  });

  async function mount(): Promise<{
    fixture: ComponentFixture<StatusHost>;
    element: HTMLElement;
    flush: () => void;
  }> {
    const fixture = TestBed.createComponent(StatusHost);
    const flush = (): void => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    };
    flush();
    await fixture.whenStable();
    const element = fixture.debugElement.query(By.directive(DashboardStatus))
      .nativeElement as HTMLElement;
    return { fixture, element, flush };
  }

  it('publie la hauteur du bandeau replié à la racine, et la retire à la destruction', async () => {
    vi.stubGlobal('ResizeObserver', FakeObserver);
    const { fixture, element } = await mount();
    const observer = FakeObserver.last!;
    expect(observer.observed).toEqual([element]);
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(12, 602, 876, 34));
    observer.callback();
    expect(root().getPropertyValue(STATUS_HEIGHT_PROPERTY)).toBe('34px');
    // Deux lignes (largeur plus petite, police plus large) : la valeur suit.
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(12, 574, 876, 62));
    observer.callback();
    expect(root().getPropertyValue(STATUS_HEIGHT_PROPERTY)).toBe('62px');
    fixture.destroy();
    expect(observer.disconnected).toBe(true);
    expect(root().getPropertyValue(STATUS_HEIGHT_PROPERTY)).toBe('');
  });

  it('un détail déplié (bilan) ne change pas la hauteur publiée', async () => {
    vi.stubGlobal('ResizeObserver', FakeObserver);
    const { fixture, element, flush } = await mount();
    const observer = FakeObserver.last!;
    const rect = vi.spyOn(element, 'getBoundingClientRect');
    rect.mockReturnValue(new DOMRect(12, 602, 876, 34));
    observer.callback();
    fixture.componentInstance.reviewOf.set(() => []);
    flush();
    element.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    rect.mockReturnValue(new DOMRect(12, 300, 876, 336));
    observer.callback();
    expect(root().getPropertyValue(STATUS_HEIGHT_PROPERTY)).toBe('34px');
    element.querySelector<HTMLElement>('[data-review]')!.click();
    flush();
    rect.mockReturnValue(new DOMRect(12, 574, 876, 62));
    observer.callback();
    expect(root().getPropertyValue(STATUS_HEIGHT_PROPERTY)).toBe('62px');
  });

  it('sans ResizeObserver (jsdom), rien n’est publié ni levé', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { fixture } = await mount();
    expect(root().getPropertyValue(STATUS_HEIGHT_PROPERTY)).toBe('');
    fixture.destroy();
    expect(root().getPropertyValue(STATUS_HEIGHT_PROPERTY)).toBe('');
  });
});
