import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';

import { GUIDE_STEPS, whyTopics, type WhyTopicId } from '../../sim/beginner-help';
import { CHEVRON_ICON_PIXELS, LEVEL_ICON_GRID } from '../dashboard-frame/level-icons';
import { guideStepView, whyTopicView } from '../help-texts/help-texts';
import { FirstTankPathPrefs } from '../first-tank-path/first-tank-path-prefs';
import { copyText } from '../../core/clipboard/copy-text';
import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { CLASSROOM_SCENARIOS } from '../../sim/classroom-scenarios';
import {
  atLevel,
  completedCount,
  nextRecommended,
  recommendedOrder,
  SCENARIO_LEVELS,
  type ScenarioLevelFilter,
} from '../../sim/scenario-level';
import { scenarioLinkUrl } from '../../sim/scenario-link';
import { fullTankUrl } from '../embed/embed-mode';
import { ClassroomScenarioSession } from '../classroom-scenario/classroom-scenario-session';
import { ScenarioCompletions } from '../classroom-scenario/scenario-completions';
import { downloadScenario } from '../classroom-scenario/scenario-export';
import { ScenarioImport } from '../classroom-scenario/scenario-import';
import { ScenarioPreview } from '../classroom-scenario/scenario-preview';
import { ScenarioTeacherSheet } from '../classroom-scenario/scenario-teacher-sheet';
import { classSummary } from '../classroom-scenario/class-summary';
import {
  ClassSummarySheet,
  type ClassSummaryLine,
} from '../classroom-scenario/class-summary-sheet';
import { SCENARIO_KEYS, SCENARIO_LEVEL_KEYS } from '../classroom-scenario/scenario-texts';
import { I18n } from '../i18n/i18n';
import { PixelIcon } from '../pixel-icon/pixel-icon';
import { SourceText } from '../source-text/source-text';
import { BeginnerGuideState } from './beginner-guide-state';
import { ScenarioProgress } from './scenario-progress';

/** Identifiant du titre du dialogue (cible de `aria-labelledby`). */
export const BEGINNER_GUIDE_TITLE_ID = 'guide-debutant-titre';

/** Identifiant du texte d'une explication (cible de `aria-controls`). */
export function whyTextId(id: WhyTopicId): string {
  return `pourquoi-${id}`;
}

/**
 * Éléments qui peuvent recevoir le focus au clavier, hors champ de fichier caché d'« Importer un
 * scénario » (#1194) : son bouton porte le focus.
 */
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([hidden]), select, textarea, [tabindex="0"]';

/** Choix du filtre par niveau, dans l'ordre d'affichage (#1147). */
const LEVEL_FILTERS: readonly ScenarioLevelFilter[] = ['tous', ...SCENARIO_LEVELS];

/** Issue de la copie du lien d'un scénario (#1119). */
interface ScenarioLinkCopy {
  readonly id: string;
  readonly ok: boolean;
  readonly url: string;
}

/**
 * « Guide du débutant » (issue #240, ADR 0072) : dialogue modal (rôle `dialog`,
 * `aria-modal`, titre par `aria-labelledby`) avec les cinq étapes et les explications
 * « Pourquoi ? » (`sim/beginner-help.ts`), chacune dépliable (`aria-expanded`).
 *
 * Clavier : le focus entre dans le dialogue à l'ouverture (sur l'explication demandée, sinon
 * sur le dialogue), Tab et Maj+Tab y tournent en boucle, Échap ferme ; le focus revient alors
 * à l'élément qui l'avait ouvert (`BeginnerGuideState`). Les touches frappées dans le
 * dialogue ne vont pas aux raccourcis de l'application. Un clic sur le voile ferme aussi.
 *
 * Ouvert par le wiki, par « Pourquoi ? » sous une alerte, et une fois à la première visite
 * (c'est l'application qui le demande, jamais en mode capture, où l'interface est absente).
 */
@Component({
  selector: 'app-beginner-guide',
  template: `@if (state.open()) {
    <div class="guide__backdrop" data-guide-backdrop aria-hidden="true"></div>
    <div
      class="guide"
      [class.guide--behind]="teacherSheet() !== null || classSummaryOpen()"
      role="dialog"
      aria-modal="true"
      [attr.aria-labelledby]="titleId"
      tabindex="-1"
      data-beginner-guide
      (keydown)="onKeydown($event)"
    >
      <div class="guide__header">
        <h2 class="guide__title" [id]="titleId">{{ t('guide.title') }}</h2>
        <button type="button" class="guide__button" data-guide-close (click)="state.hide()">
          {{ t('guide.close') }}
        </button>
      </div>
      <p class="guide__intro">{{ t('guide.intro') }}</p>
      <ol class="guide__steps">
        @for (step of steps(); track step.id) {
          <li class="guide__step" [attr.data-guide-step]="step.id">
            <h3 class="guide__step-title">{{ step.title }}</h3>
            <p>{{ step.text }}</p>
            <p class="guide__in-game">
              <b>{{ t('guide.inGame') }}</b> {{ step.inGame }}
            </p>
            <small class="guide__status"
              ><app-source-text [text]="step.status" [documents]="step.documents"
            /></small>
          </li>
        }
      </ol>
      <h3 class="guide__group">{{ t('guide.why') }}</h3>
      <ul class="guide__topics">
        @for (topic of topics(); track topic.id) {
          <li [attr.data-why]="topic.id">
            <button
              type="button"
              class="guide__why"
              [attr.aria-expanded]="expanded() === topic.id"
              [attr.aria-controls]="textId(topic.id)"
              [attr.data-why-toggle]="topic.id"
              (click)="toggle(topic.id)"
            >
              <app-pixel-icon
                class="guide__chevron"
                [class.guide__chevron--open]="expanded() === topic.id"
                [pixels]="chevron"
                [grid]="chevronGrid"
              />
              {{ topic.title }}
            </button>
            @if (expanded() === topic.id) {
              <div class="guide__why-text" [id]="textId(topic.id)" data-why-text>
                @for (paragraph of topic.paragraphs; track $index) {
                  <p>{{ paragraph }}</p>
                }
                <small class="guide__status"
                  ><app-source-text [text]="topic.status" [documents]="topic.documents"
                /></small>
              </div>
            }
          </li>
        }
      </ul>
      @if (pathPrefs.mode() === 'masque') {
        <button
          type="button"
          class="guide__button"
          data-guide-path-resume
          (click)="pathPrefs.setMode('ouvert')"
        >
          {{ t('guide.resumePath') }}
        </button>
      }
      <h3 class="guide__group">{{ t('guide.scenarios') }}</h3>
      @if (progress(); as progress) {
        <app-scenario-progress
          [done]="progress.done"
          [total]="progress.total"
          [nextTitle]="progress.nextTitle"
        />
      }
      <button
        type="button"
        class="guide__button guide__class-summary"
        data-guide-class-summary
        (click)="classSummaryOpen.set(true)"
      >
        {{ t('scenario.class.open') }}
      </button>
      <fieldset class="guide__filter" data-guide-scenario-filter>
        <legend class="guide__filter-legend">{{ t('guide.scenarioFilter') }}</legend>
        @for (option of levelOptions(); track option.value) {
          <label class="guide__filter-option">
            <input
              type="radio"
              name="guide-scenario-level"
              [value]="option.value"
              [checked]="levelFilter() === option.value"
              [attr.data-guide-scenario-level]="option.value"
              (change)="levelFilter.set(option.value)"
            />
            {{ option.label }}
          </label>
        }
      </fieldset>
      @for (scenario of scenarios(); track scenario.id) {
        <div
          class="guide__scenario"
          [class.guide__scenario--next]="scenario.next"
          [attr.data-guide-scenario-next]="scenario.next ? scenario.id : null"
        >
          <button
            type="button"
            class="guide__button"
            [class.guide__button--next]="scenario.next"
            [attr.data-guide-scenario]="scenario.id"
            (click)="launchScenario(scenario.id)"
          >
            {{ scenario.label }}
          </button>
          <button
            type="button"
            class="guide__button"
            [attr.data-guide-scenario-link]="scenario.id"
            [attr.data-copied]="linkCopy()?.id === scenario.id ? linkCopy()?.ok : null"
            [attr.aria-label]="scenario.copyLabel"
            (click)="copyScenarioLink(scenario.id)"
          >
            {{
              linkCopy()?.id === scenario.id && linkCopy()?.ok
                ? t('guide.scenarioCopied')
                : t('guide.scenarioCopy')
            }}
          </button>
          <button
            type="button"
            class="guide__button"
            [attr.data-guide-scenario-sheet]="scenario.id"
            [attr.aria-label]="scenario.sheetLabel"
            (click)="openTeacherSheet(scenario.id)"
          >
            {{ t('scenario.teacher.open') }}
          </button>
          <button
            type="button"
            class="guide__button"
            [attr.data-guide-scenario-export]="scenario.id"
            [attr.aria-label]="scenario.exportLabel"
            (click)="exportScenario(scenario.id)"
          >
            {{ t('scenario.export.open') }}
          </button>
          @if (scenario.next) {
            <span class="guide__next">{{ t('guide.scenarioNext') }}</span>
          }
          @if (scenario.done) {
            <span class="guide__done" [attr.data-guide-scenario-done]="scenario.id">{{
              t('guide.scenarioDone')
            }}</span>
          }
          <span class="guide__meta" [attr.data-guide-scenario-meta]="scenario.id">{{
            scenario.meta
          }}</span>
          <app-scenario-preview [scenario]="scenario.scenario" />
        </div>
        @if (linkCopy(); as copy) {
          @if (copy.id === scenario.id && !copy.ok) {
            <p class="guide__link" data-guide-scenario-link-failed role="status">
              {{ t('guide.scenarioCopyFailed', { url: copy.url }) }}
            </p>
          }
        }
      }
      <app-scenario-import (launched)="state.hide()" />
      @if (completions.done().length > 0) {
        <button
          type="button"
          class="guide__button guide__clear"
          data-guide-scenarios-clear
          (click)="completions.clear()"
        >
          {{ t('guide.scenariosClear') }}
        </button>
      }
      <p class="guide__disclaimer">{{ t('guide.disclaimer') }}</p>
    </div>
    @if (teacherSheet(); as scenario) {
      <app-scenario-teacher-sheet [scenario]="scenario" (closed)="closeTeacherSheet(scenario.id)" />
    }
    @if (classSummaryOpen()) {
      <app-class-summary-sheet [lines]="classLines()" (closed)="closeClassSummary()" />
    }
  }`,
  imports: [
    PixelIcon,
    SourceText,
    ScenarioTeacherSheet,
    ClassSummarySheet,
    ScenarioProgress,
    ScenarioImport,
    ScenarioPreview,
  ],
  styleUrl: './beginner-guide.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onDocumentEscape($event)',
    '(click)': 'onClick($event)',
  },
})
export class BeginnerGuide {
  /** Chevron dessiné (#724), à la place des flèches de texte ▸ ▾. */
  protected readonly chevron = CHEVRON_ICON_PIXELS;
  protected readonly chevronGrid = LEVEL_ICON_GRID;

  protected readonly state = inject(BeginnerGuideState);
  protected readonly pathPrefs = inject(FirstTankPathPrefs);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly t = inject(I18n).t;

  protected readonly titleId = BEGINNER_GUIDE_TITLE_ID;
  protected readonly textId = whyTextId;
  /** Étapes et explications dans la langue de l'interface (#1052). */
  protected readonly steps = computed(() => GUIDE_STEPS.map((step) => guideStepView(this.t, step)));
  protected readonly topics = computed(() =>
    whyTopics().map((topic) => whyTopicView(this.t, topic)),
  );

  private readonly scenarioSession = inject(ClassroomScenarioSession);
  /** Scénarios déjà réussis sur ce navigateur (#1135). */
  protected readonly completions = inject(ScenarioCompletions);
  private readonly document = inject(DOCUMENT);
  /** Niveau des scénarios affichés (#1147) : tous à l'ouverture. */
  protected readonly levelFilter = signal<ScenarioLevelFilter>('tous');
  /** Choix du filtre par niveau, avec leur libellé (#1147). */
  protected readonly levelOptions = computed(() =>
    LEVEL_FILTERS.map((value) => ({
      value,
      label: this.t(value === 'tous' ? 'guide.scenarioFilterAll' : SCENARIO_LEVEL_KEYS[value]),
    })),
  );
  /**
   * Scénarios guidés pour la classe (#1117) au niveau choisi (#1147), avec le libellé de leur
   * bouton de lancement et celui, lu par les lecteurs d'écran, de leur bouton « Copier le lien »
   * (#1119), leur niveau et leur durée estimée (#1147), et la marque « fait » s'ils ont déjà été
   * réussis (#1135), dans l'ordre du parcours conseillé, le prochain à faire mis en avant (#1179),
   * et le scénario lui-même pour son aperçu avant lancement (#1213).
   */
  protected readonly scenarios = computed(() => {
    const done = this.completions.done();
    const nextId = nextRecommended(CLASSROOM_SCENARIOS, done)?.id;
    return atLevel(recommendedOrder(CLASSROOM_SCENARIOS), this.levelFilter()).map((scenario) => {
      const title = this.t(SCENARIO_KEYS[scenario.id].title);
      return {
        id: scenario.id,
        scenario,
        label: this.t('guide.scenarioLaunch', { title }),
        copyLabel: this.t('guide.scenarioCopyLabel', { title }),
        sheetLabel: this.t('scenario.teacher.openLabel', { title }),
        exportLabel: this.t('scenario.export.openLabel', { title }),
        meta: this.t('guide.scenarioMeta', {
          level: this.t(SCENARIO_LEVEL_KEYS[scenario.level]),
          minutes: scenario.durationMinutes,
        }),
        done: done.includes(scenario.id),
        next: scenario.id === nextId,
      };
    });
  });
  /**
   * Avancement dans le parcours (#1179), sur tous les scénarios quel que soit le filtre : réussis,
   * total, titre du prochain conseillé (`null` : tous réussis).
   */
  protected readonly progress = computed(() => {
    const done = this.completions.done();
    const next = nextRecommended(CLASSROOM_SCENARIOS, done);
    return {
      done: completedCount(CLASSROOM_SCENARIOS, done),
      total: CLASSROOM_SCENARIOS.length,
      nextTitle: next ? this.t(SCENARIO_KEYS[next.id].title) : null,
    };
  });
  /** Fiche de l'enseignant ouverte (#1146), par-dessus le guide ; `null` : aucune. */
  protected readonly teacherSheet = signal<ClassroomScenario | null>(null);
  /** Bilan de la classe ouvert (#1212), par-dessus le guide. */
  protected readonly classSummaryOpen = signal(false);
  /**
   * Lignes du bilan de la classe (#1212) : tous les scénarios proposés dans l'ordre du parcours,
   * d'après les réussites notées et le scénario proposé en cours (un scénario importé n'y est pas).
   */
  protected readonly classLines = computed<readonly ClassSummaryLine[]>(() => {
    const view = this.scenarioSession.view();
    const running =
      view?.current && !this.scenarioSession.imported()
        ? { id: view.scenario.id, hints: this.scenarioSession.hintsUsed() }
        : null;
    const rows = classSummary({
      scenarios: recommendedOrder(CLASSROOM_SCENARIOS),
      done: this.completions.done(),
      details: this.completions.details(),
      running,
    });
    return rows.map((row) => ({ ...row, title: this.t(SCENARIO_KEYS[row.id].title) }));
  });
  /** Dernière copie du lien d'un scénario (#1119) : scénario, réussite, lien ; `null` : aucune. */
  protected readonly linkCopy = signal<ScenarioLinkCopy | null>(null);

  /** Explication dépliée (une à la fois) : celle demandée à l'ouverture, puis au choix. */
  readonly expanded = linkedSignal<WhyTopicId | null>(() => this.state.topic());

  constructor() {
    effect(() => {
      if (this.state.open()) {
        untracked(() => {
          this.teacherSheet.set(null);
          this.classSummaryOpen.set(false);
        });
        const topic = untracked(() => this.state.topic());
        this.focusOnOpen(topic);
      }
    });
  }

  /** Lance le scénario `id` (#1117) et referme le guide s'il a démarré. */
  protected launchScenario(id: string): void {
    if (this.scenarioSession.launch(id)) {
      this.state.hide();
    }
  }

  /** « Fiche de l'enseignant » (#1146) : ouvre la fiche du scénario `id` par-dessus le guide. */
  protected openTeacherSheet(id: string): void {
    this.teacherSheet.set(CLASSROOM_SCENARIOS.find((scenario) => scenario.id === id) ?? null);
  }

  /**
   * « Exporter ce scénario » (#1209) : télécharge le scénario `id` en JSON, textes dans la
   * langue de l'interface, comme modèle pour en écrire un et l'importer.
   */
  protected exportScenario(id: string): void {
    const scenario = CLASSROOM_SCENARIOS.find((candidate) => candidate.id === id);
    if (scenario) {
      downloadScenario(this.document, scenario, this.t);
    }
  }

  /** Ferme la fiche et rend le focus au bouton qui l'avait ouverte. */
  protected closeTeacherSheet(id: string): void {
    this.teacherSheet.set(null);
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<HTMLElement>(`[data-guide-scenario-sheet="${id}"]`)
          ?.focus(),
      { injector: this.injector },
    );
  }

  /** Ferme le bilan de la classe et rend le focus à son bouton (#1212). */
  protected closeClassSummary(): void {
    this.classSummaryOpen.set(false);
    afterNextRender(
      () =>
        this.host.nativeElement.querySelector<HTMLElement>('[data-guide-class-summary]')?.focus(),
      { injector: this.injector },
    );
  }

  /**
   * « Copier le lien » (#1119) : copie l'adresse du bac complet suivie de `?scenario=<id>`. Copie
   * refusée : le lien est affiché, à copier à la main.
   */
  protected async copyScenarioLink(id: string): Promise<void> {
    const win = this.document.defaultView;
    if (!win) {
      return;
    }
    const url = scenarioLinkUrl(fullTankUrl(win.location), id);
    const ok = await copyText(win, url);
    this.linkCopy.set({ id, ok, url });
  }

  /** Déplie l'explication `id`, ou la replie si elle l'était. */
  toggle(id: WhyTopicId): void {
    this.expanded.update((open) => (open === id ? null : id));
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Dialogue modal : aucune touche ne va aux raccourcis de l'application (vues, `?`, Échap
    // du wiki), qui écoutent le document.
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.state.hide();
    } else if (event.key === 'Tab') {
      this.trapTab(event);
    }
  }

  /** Clic sur le voile (hors du dialogue) : ferme le guide. */
  protected onClick(event: Event): void {
    if (event.target instanceof HTMLElement && event.target.hasAttribute('data-guide-backdrop')) {
      this.state.hide();
    }
  }

  /**
   * Échap alors que le focus a quitté le dialogue (rare : il y est gardé) : ferme aussi, ou ne
   * ferme que la fiche de l'enseignant (#1146) ou le bilan de la classe (#1212) s'il est ouvert.
   */
  protected onDocumentEscape(event: Event): void {
    if (!this.state.open() || event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    const sheet = this.teacherSheet();
    if (sheet) {
      this.closeTeacherSheet(sheet.id);
    } else if (this.classSummaryOpen()) {
      this.closeClassSummary();
    } else {
      this.state.hide();
    }
  }

  /** Tab sur le dernier élément revient au premier, Maj+Tab sur le premier va au dernier. */
  private trapTab(event: KeyboardEvent): void {
    const dialog = this.dialog();
    if (dialog === null) {
      return;
    }
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = this.host.nativeElement.ownerDocument.activeElement;
    if (event.shiftKey && (active === first || active === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  private dialog(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-beginner-guide]');
  }

  /**
   * Focus sur l'explication demandée, déroulée en haut du dialogue pour que son texte se lise
   * sans défiler (téléphone), sinon sur le dialogue.
   */
  private focusOnOpen(topic: WhyTopicId | null): void {
    afterNextRender(
      () => {
        const target =
          topic === null
            ? this.dialog()
            : this.host.nativeElement.querySelector<HTMLElement>(`[data-why-toggle="${topic}"]`);
        target?.focus({ preventScroll: topic === null });
        if (topic !== null) {
          // `scrollIntoView` manque à jsdom.
          target?.scrollIntoView?.({ block: 'start' });
        }
      },
      { injector: this.injector },
    );
  }
}
