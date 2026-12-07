import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import {
  filterJournalLines,
  JOURNAL_FILTERS,
  type JournalFilter,
  type JournalLine,
} from '../../sim/journal';
import {
  journalDays,
  JOURNAL_VIEWS,
  type JournalDay,
  type JournalView,
} from '../../sim/journal-days';
import { I18n } from '../i18n/i18n';
import {
  journalDayHeadingIn,
  journalEmptyText,
  journalFilterLabel,
  journalLineText,
  journalViewLabel,
} from '../tank-texts/tank-texts';
import { JOURNAL_ICON_PIXELS, LEVEL_ICON_GRID } from './level-icons';

/**
 * Journal du bac déplié dans le bilan (#581) : présentation (liste datée ou par jour, #894),
 * filtre par famille (#655), bilan de reproduction sous « Reproduction » (#677) et lignes avec
 * leur icône. Sorti de `DashboardStatus` (#894), qui garde le filtre et la présentation choisis
 * (ils survivent au repli du bilan) et pose sur l'hôte l'attribut `data-journal-detail`.
 */
@Component({
  selector: 'app-journal-panel',
  imports: [NgTemplateOutlet],
  template: `<div class="journal__toolbar">
      <!-- Présentation (#894) puis filtre par famille (#655) : boutons à bascule, un seul enfoncé. -->
      <p class="journal__choices" role="group" [attr.aria-label]="t('journal.views')">
        @for (option of views; track option) {
          <button
            type="button"
            class="journal__button"
            [attr.data-journal-view]="option"
            [attr.aria-pressed]="view() === option"
            (click)="viewChosen.emit(option)"
          >
            {{ viewLabel(option) }}
          </button>
        }
      </p>
      <p class="journal__choices" role="group" [attr.aria-label]="t('journal.filters')">
        @for (option of filters; track option) {
          <button
            type="button"
            class="journal__button"
            [attr.data-journal-filter]="option"
            [attr.aria-pressed]="filter() === option"
            (click)="filterChosen.emit(option)"
          >
            {{ filterLabel(option) }}
          </button>
        }
      </p>
    </div>
    <!-- Bilan de reproduction (#677), en tête de la famille « Reproduction ». -->
    @if (filter() === 'reproduction' && reproduction(); as line) {
      <p class="journal__note" data-reproduction-summary>{{ line }}</p>
    }
    @if (shown().length === 0) {
      <p class="journal__note" data-journal-empty>{{ empty() }}</p>
    } @else if (view() === 'jours') {
      <!-- Par jour (#894) : un en-tête par jour de jeu, ses lignes sans date répétée. -->
      <div class="journal__scroll" data-journal-days>
        @for (group of days(); track $index) {
          <div
            class="journal__day"
            role="group"
            [attr.aria-label]="headingOf(group)"
            [attr.data-journal-day]="group.day"
            [attr.data-journal-season]="group.season"
          >
            <p class="journal__day-head" data-journal-day-head>{{ headingOf(group) }}</p>
            <ng-container
              [ngTemplateOutlet]="list"
              [ngTemplateOutletContext]="{ $implicit: group.lines, dated: false }"
            />
          </div>
        }
      </div>
    } @else {
      <!-- Sans numéro (#592) : la liste va du plus récent au plus ancien, le jour date. -->
      <ng-container
        [ngTemplateOutlet]="list"
        [ngTemplateOutletContext]="{ $implicit: shown(), dated: true, scroll: true }"
      />
    }
    <ng-template #list let-lines let-dated="dated" let-scroll="scroll">
      <ul class="journal__list" [class.journal__scroll]="scroll">
        @for (line of lines; track $index) {
          <li
            class="journal__line"
            [attr.data-journal-kind]="line.kind"
            [attr.data-journal-group]="line.group"
          >
            <svg
              class="journal__icon"
              aria-hidden="true"
              [attr.viewBox]="'0 0 ' + iconGrid + ' ' + iconGrid"
              shape-rendering="crispEdges"
            >
              @for (pixel of pixelsOf(line); track $index) {
                <rect [attr.x]="pixel[0]" [attr.y]="pixel[1]" width="1" height="1" />
              }
            </svg>
            @if (dated) {
              <span
                ><b>{{ t('journal.day', { day: line.day }) }}</b> {{ textOf(line) }}</span
              >
            } @else {
              <span>{{ textOf(line) }}</span>
            }
          </li>
        }
      </ul>
    </ng-template>`,
  styleUrl: './journal-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JournalPanel {
  protected readonly t = inject(I18n).t;
  /** Lignes du journal, de la plus récente à la plus ancienne (fournies par le bandeau). */
  readonly lines = input.required<readonly JournalLine[]>();
  /** Famille gardée par le filtre (#655). */
  readonly filter = input<JournalFilter>('tout');
  /** Présentation choisie (#894). */
  readonly view = input<JournalView>('liste');
  /** Bilan de reproduction des derniers jours (#677) ; `null` : rien à afficher. */
  readonly reproduction = input<string | null>(null);

  /** Bouton du filtre choisi (#655). */
  readonly filterChosen = output<JournalFilter>();
  /** Bouton de présentation choisi (#894). */
  readonly viewChosen = output<JournalView>();

  protected readonly views = JOURNAL_VIEWS;
  protected readonly filters = JOURNAL_FILTERS;
  protected readonly iconGrid = LEVEL_ICON_GRID;
  /** Journal vide, dans la langue de l'interface (#1054). */
  protected readonly empty = computed(() => journalEmptyText(this.t));

  /** Libellé du bouton de présentation `view` (#1054). */
  protected viewLabel(view: JournalView): string {
    return journalViewLabel(this.t, view);
  }

  /** Libellé du bouton de filtre `filter` (#1054). */
  protected filterLabel(filter: JournalFilter): string {
    return journalFilterLabel(this.t, filter);
  }

  /** En-tête d'un jour de la vue « Par jour » (#1054). */
  protected headingOf(group: JournalDay): string {
    return journalDayHeadingIn(this.t, group);
  }

  /** Texte d'une ligne, dans la langue de l'interface (#1054). */
  protected textOf(line: JournalLine): string {
    return journalLineText(this.t, line);
  }

  /**
   * Pixels de l'icône d'une ligne (simple lecture de table) : les variables d'un `ng-template` ne
   * sont pas typées, la méthode rend son type à la ligne.
   */
  protected pixelsOf(line: JournalLine): readonly (readonly [number, number])[] {
    return JOURNAL_ICON_PIXELS[line.group];
  }

  /** Lignes gardées par le filtre. */
  protected readonly shown = computed(() => filterJournalLines(this.lines(), this.filter()));
  /** Jours de la vue « Par jour » ; aucun en liste (rien à regrouper). */
  protected readonly days = computed(() =>
    this.view() === 'jours' ? journalDays(this.shown()) : [],
  );
}
