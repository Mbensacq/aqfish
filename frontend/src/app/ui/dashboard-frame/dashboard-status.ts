import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { ALERT_TOPICS } from '../../sim/beginner-help';

import {
  alertAnimalsText,
  NO_ALERT_TARGETS,
  targetOfAlert,
  type AlertTargets,
} from '../../sim/alert-animals';
import {
  dashboardAlerts,
  shownAlerts,
  type AlertId,
  type AlertSeverity,
  type DashboardAlert,
} from '../../sim/dashboard-alerts';
import type { GuidePage } from '../../sim/care-guide';
import { mixWarnings } from '../../sim/compatibility';
import type { CapacityText } from '../../sim/capacity-text';
import { environmentById, DEFAULT_ENVIRONMENT_ID, type EnvironmentId } from '../../sim/environment';
import { NO_FISH, type PopulationCounts } from '../../sim/population';
import { EMPTY_HEALTH_SUMMARY, type HealthSummary } from '../../sim/health-summary';
import { DEFAULT_WATER_SAMPLE, type GaugeLevel, type WaterSample } from '../../sim/water-dashboard';
import type { LampAdvice, LampReadout } from '../../sim/lamp';
import type { FeederReadout } from '../../sim/auto-feeder';
import { hasFeederEaters } from '../../sim/world-feeder';
import type { TreatmentReadout } from '../../sim/treatment-text';
import { DEFAULT_WATER_READOUT, type WaterReadout } from '../../sim/water-quality';
import { spongeDirtPercent } from '../../sim/filter-rinse';
import { isSpongeClogged } from '../../sim/sponge-clogging';
import { DASHBOARD_COLORS } from './dashboard-frame';
import { FeederPanel } from './feeder-panel';
import { JournalPanel } from './journal-panel';
import { BeginnerGuideState } from '../beginner-guide/beginner-guide-state';
import { I18n } from '../i18n/i18n';
import { capacityTextIn } from '../tank-texts/tank-texts';
import { lampAdviceText } from '../equipment-texts/equipment-texts';
import { healthItemsIn } from '../gauge-texts/gauge-texts';
import { publishHostHeight } from '../publish-host-height';
import { reviewPointView, whyTopicTitle } from '../help-texts/help-texts';
import { guideTitleKey } from '../species-wiki/guide-texts';
import {
  levelIconPixels,
  LEVEL_ICON_GRID,
  MAINTENANCE_ICON_PIXELS,
  REVIEW_ICON_PIXELS,
} from './level-icons';
import type { ReviewPoint } from '../../sim/bilan';
import type { JournalFilter, JournalLine } from '../../sim/journal';
import type { JournalView } from '../../sim/journal-days';
import {
  JOURNAL_FILTER_STORAGE,
  readJournalFilter,
  writeJournalFilter,
} from './journal-filter-store';
import type { MaintenanceItem, MaintenanceReadout, MaintenanceTask } from '../../sim/maintenance';
import type { AlertText } from '../../sim/alert-text';
import {
  alertsAnnouncementText,
  alertTextIn,
  animalCountLabel,
  maintenanceItemText,
  maintenanceSummaryText,
  maintenanceTaskLabel,
  severityLabel,
} from '../dashboard-texts/dashboard-texts';

/** Identifiant du détail d'une alerte (cible de `aria-controls`). */
export function alertDetailId(id: AlertId): string {
  return `alerte-${id}`;
}

/**
 * Propriété CSS de la racine du document qui porte la hauteur du bandeau replié, en pixels
 * (#610) : l'aide-mémoire « Commandes », sous 1100 px, s'arrête au-dessus (commands-help.scss).
 */
export const STATUS_HEIGHT_PROPERTY = '--aqfish-status-height';

/** Niveau (icône et couleur) de chaque gravité d'alerte. */
export const SEVERITY_LEVELS: Readonly<Record<AlertSeverity, GaugeLevel>> = {
  critique: 'rouge',
  attention: 'orange',
};

const ICONS: Readonly<Record<GaugeLevel, readonly (readonly [number, number])[]>> = {
  vert: levelIconPixels('vert'),
  orange: levelIconPixels('orange'),
  rouge: levelIconPixels('rouge'),
};

/**
 * Bandeau bas du tableau de bord (issue #260, addendum de l'ADR 0059) : synthèse de la santé
 * des animaux (santé et faim moyennes, malades, détresse) et alertes de l'eau et des
 * animaux, au-dessus de la barre des vues, jamais au centre du bac. Chaque alerte porte une
 * icône, sa gravité en texte et un message ; elle se déplie (souris, clavier) sur sa cause
 * probable, l'action conseillée et un bouton « Pourquoi ? » qui ouvre le guide du débutant
 * sur l'explication liée (#240) ; une alerte qui renvoie au wiki (points blancs, #366) y
 * ajoute un bouton vers la page concernée (`wikiPageRequested`). Au plus trois alertes, les autres comptées (« +N »).
 * Une région `role="status"` annonce les alertes ; son texte ne change qu'avec elles (sujets
 * et gravités), donc rien n'est relu à chaque relevé. Aucune logique de simulation : il lit
 * les relevés de l'hôte (eau, santé) et en dérive les alertes par fonctions pures
 * (`sim/health-summary.ts`, `sim/dashboard-alerts.ts`). Mêmes couleurs que le cadre haut.
 */
@Component({
  selector: 'app-dashboard-status',
  template: `<section class="status" [attr.aria-label]="t('status.label')" data-dashboard-status>
    <ul class="status__health" [attr.aria-label]="t('status.health')">
      @for (item of items(); track item.id) {
        <li
          class="status__item"
          [attr.data-health]="item.id"
          [attr.data-level]="item.level"
          [attr.title]="item.spoken"
        >
          <svg
            class="status__icon"
            aria-hidden="true"
            [attr.viewBox]="'0 0 ' + iconGrid + ' ' + iconGrid"
            shape-rendering="crispEdges"
          >
            @for (pixel of icons[item.level]; track $index) {
              <rect [attr.x]="pixel[0]" [attr.y]="pixel[1]" width="1" height="1" />
            }
          </svg>
          <span class="status__name" aria-hidden="true">{{ item.label }}</span>
          <span class="status__value" aria-hidden="true" [attr.data-health-value]="item.id">{{
            item.value
          }}</span>
          <span class="visually-hidden">{{ item.spoken }}</span>
        </li>
      }
      @if (maintenance(); as calendar) {
        <li class="status__item status__maintenance-item">
          <button
            type="button"
            class="status__chip status__maintenance"
            data-maintenance
            [attr.data-maintenance-due]="calendar.due.length"
            [attr.aria-controls]="maintenanceOpen() ? 'entretien-detail' : null"
            [attr.aria-expanded]="maintenanceOpen()"
            (click)="toggleMaintenance()"
          >
            <svg
              class="status__icon"
              aria-hidden="true"
              [attr.viewBox]="'0 0 ' + iconGrid + ' ' + iconGrid"
              shape-rendering="crispEdges"
            >
              @for (pixel of maintenanceIcon; track $index) {
                <rect [attr.x]="pixel[0]" [attr.y]="pixel[1]" width="1" height="1" />
              }
            </svg>
            <span class="status__maintenance-name">{{ t('status.maintenance') }}</span>
            <span class="status__message" data-maintenance-summary>{{ summary(calendar) }}</span>
            @if (calendar.due.length > 0) {
              <span class="status__maintenance-count" aria-hidden="true">{{
                calendar.due.length
              }}</span>
            }
          </button>
        </li>
      }
      @if (reviewOf()) {
        <li class="status__item status__review-item">
          <button
            type="button"
            class="status__chip status__review"
            data-review
            [attr.aria-controls]="reviewOpen() ? 'bilan-detail' : null"
            [attr.aria-expanded]="reviewOpen()"
            (click)="toggleReview()"
          >
            <svg
              class="status__icon"
              aria-hidden="true"
              [attr.viewBox]="'0 0 ' + iconGrid + ' ' + iconGrid"
              shape-rendering="crispEdges"
            >
              @for (pixel of reviewIcon; track $index) {
                <rect [attr.x]="pixel[0]" [attr.y]="pixel[1]" width="1" height="1" />
              }
            </svg>
            <span class="status__review-name">{{ t('status.review') }}</span>
          </button>
        </li>
      }
    </ul>
    <p class="visually-hidden" role="status" data-alerts-announcement>{{ announcement() }}</p>
    <p class="visually-hidden" aria-live="polite" data-alert-highlight-announcement>
      {{ highlightAnnouncement() }}
    </p>
    <ul class="status__alerts" [attr.aria-label]="t('status.alerts')">
      @for (alert of visible().shown; track alert.id) {
        <li
          class="status__alert"
          [attr.data-alert]="alert.id"
          [attr.data-severity]="alert.severity"
        >
          <button
            type="button"
            class="status__chip"
            [attr.data-level]="levels[alert.severity]"
            [attr.aria-expanded]="expanded() === alert.id"
            [attr.aria-controls]="expanded() === alert.id ? detailId(alert.id) : null"
            (click)="toggle(alert.id)"
          >
            <svg
              class="status__icon"
              aria-hidden="true"
              [attr.viewBox]="'0 0 ' + iconGrid + ' ' + iconGrid"
              shape-rendering="crispEdges"
            >
              @for (pixel of icons[levels[alert.severity]]; track $index) {
                <rect [attr.x]="pixel[0]" [attr.y]="pixel[1]" width="1" height="1" />
              }
            </svg>
            <span class="status__severity">{{ severity(alert.severity) }}</span>
            <span class="status__message">{{ text(alert.texts.message) }}</span>
          </button>
        </li>
      } @empty {
        <li class="status__alert status__none" data-level="vert" data-alert-none>
          <svg
            class="status__icon"
            aria-hidden="true"
            [attr.viewBox]="'0 0 ' + iconGrid + ' ' + iconGrid"
            shape-rendering="crispEdges"
          >
            @for (pixel of icons.vert; track $index) {
              <rect [attr.x]="pixel[0]" [attr.y]="pixel[1]" width="1" height="1" />
            }
          </svg>
          {{ t('status.noAlert') }}
        </li>
      }
      @if (visible().hidden > 0) {
        <li class="status__more" data-alerts-more [attr.title]="hiddenLabel()">
          <span aria-hidden="true">+{{ visible().hidden }}</span>
          <span class="visually-hidden">{{ hiddenLabel() }}</span>
        </li>
      }
    </ul>
    @if (maintenanceDetail(); as calendar) {
      <div class="status__calendar" id="entretien-detail" data-maintenance-detail>
        <ul class="status__tasks" [attr.aria-label]="t('status.tasks')">
          @for (item of calendar.items; track item.task) {
            <li [attr.data-maintenance-task]="item.task" [attr.data-overdue]="item.overdue">
              <span
                >{{ t('maintenance.item', { task: taskLabel(item.task) }) }}
                <b>{{ itemText(item) }}</b></span
              >
              @if (manual(item.task)) {
                <button
                  type="button"
                  class="status__why"
                  [attr.aria-label]="t('status.doneLabel', { task: taskLabel(item.task) })"
                  [attr.data-maintenance-done]="item.task"
                  (click)="maintenanceDone.emit(item.task)"
                >
                  {{ t('status.done') }}
                </button>
              }
              @if (item.task === 'filter' && spongeClogged(); as percent) {
                <!-- Éponge encrassée (#1164) : le geste à faire, sous l'échéance du filtre. -->
                <span class="status__sponge" data-level="orange" data-maintenance-sponge>{{
                  t('maintenance.spongeClogged', { percent })
                }}</span>
              }
            </li>
          }
        </ul>
        @if (lamp(); as l) {
          <p class="status__lamp" data-lamp [attr.data-lamp-advice]="l.advice">
            {{ t('status.lamp') }} <b>{{ t('status.lampHours', { hours: l.hours }) }}</b
            >, {{ l.schedule }} — {{ lampAdvice(l.advice) }}
          </p>
        }
        @if (feederAvailable()) {
          <!-- Distributeur automatique (#583) : réserve, heures des rations, remplissage. -->
          <app-feeder-panel
            class="status__feeder"
            role="group"
            [attr.aria-label]="t('status.feeder')"
            data-feeder-panel
            [feeder]="feeder()"
            [idle]="feederIdle()"
            (changed)="feederChanged.emit($event)"
            (refilled)="feederRefilled.emit()"
          />
        }
        <div>
          <b>{{ t('status.lastActions') }}</b>
          @if (calendar.log.length > 0) {
            <ol class="status__log" data-maintenance-log>
              @for (line of calendar.log; track $index) {
                <li>{{ t('status.logLine', { day: line.day, label: taskLabel(line.task) }) }}</li>
              }
            </ol>
          } @else {
            <p class="status__log" data-maintenance-log>{{ t('status.noAction') }}</p>
          }
        </div>
        <!-- Séance guidée (#604) : dans le détail déjà déplié, pas dans le bandeau (PIEGES). -->
        <button
          type="button"
          class="status__why status__session"
          data-care-session-open
          (click)="openCareSession()"
        >
          {{ t('status.careSession') }}
        </button>
      </div>
    }
    @if (review(); as points) {
      <div
        class="status__review-detail"
        id="bilan-detail"
        role="group"
        [attr.aria-label]="t(journalShown() === null ? 'status.review' : 'status.journalLabel')"
        data-review-detail
      >
        @if (journal() !== null) {
          <p class="status__tabs">
            <button
              type="button"
              class="status__why"
              data-review-tab
              [attr.aria-pressed]="journalShown() === null"
              (click)="journalTab.set(false)"
            >
              {{ t('status.reviewTab') }}
            </button>
            <button
              type="button"
              class="status__why"
              data-journal
              [attr.aria-pressed]="journalShown() !== null"
              (click)="journalTab.set(true)"
            >
              {{ t('status.journalTab') }}
            </button>
          </p>
        }
        @if (journalShown(); as lines) {
          <!-- Journal (#581) : présentation, filtre et lignes (#655, #894). -->
          <app-journal-panel
            data-journal-detail
            [lines]="lines"
            [filter]="journalFilter()"
            [view]="journalView()"
            [reproduction]="reproduction()"
            (filterChosen)="chooseJournalFilter($event)"
            (viewChosen)="journalView.set($event)"
          />
        } @else {
          <!-- Occupation du bac (#809, ADR 0172), en tête des points. -->
          @if (capacityLine(); as line) {
            <p class="status__review-empty" data-review-capacity>{{ capacityText(line) }}</p>
          }
          <!-- Doyen du bac (#877) : animal vivant le plus âgé. -->
          @if (eldest(); as line) {
            <p class="status__review-empty" data-review-eldest>{{ line }}</p>
          }
          <!-- Bilan de reproduction des derniers jours (#677), lu dans le journal. -->
          @if (reproduction(); as line) {
            <p class="status__review-empty" data-reproduction-summary>{{ line }}</p>
          }
          @if (points.length > 0) {
            <ol class="status__review-list">
              @for (point of points; track point.id) {
                <li [attr.data-review-point]="point.id" [attr.data-severity]="point.severity">
                  <b>{{ severity(point.severity) }} : {{ point.title }}.</b>
                  {{ point.measure }}. <b>{{ t('status.todo') }}</b> {{ point.action }}.
                </li>
              }
            </ol>
          } @else {
            <p class="status__review-empty" data-review-empty>{{ t('status.reviewEmpty') }}</p>
          }
        }
      </div>
    }
    @if (detail(); as open) {
      <p class="status__detail" [id]="detailId(open.id)" [attr.data-alert-detail]="open.id">
        <span
          ><b>{{ t('status.cause') }}</b> {{ text(open.texts.cause) }}.</span
        >
        <span
          ><b>{{ t('status.todo') }}</b> {{ text(open.texts.action) }}.</span
        >
        @if (openTarget(); as target) {
          <span [attr.data-alert-animals]="open.id"
            ><b>{{ t('status.animals') }}</b> {{ animalsText(target.groups) }}.</span
          >
          @if (target.ids.length > 0) {
            <button
              type="button"
              class="status__why"
              [attr.data-alert-show]="open.id"
              (click)="showAnimalsRequested.emit(target.ids)"
            >
              {{ t('status.showAnimals') }}
            </button>
          }
        }
        <button
          type="button"
          class="status__why"
          aria-haspopup="dialog"
          [attr.aria-label]="whyLabel(open.id)"
          [attr.data-alert-why]="open.id"
          (click)="guide.show(alertTopics[open.id])"
        >
          {{ t('status.why') }}
        </button>
        @if (open.wiki; as page) {
          <button
            type="button"
            class="status__why"
            [attr.aria-label]="wikiLabel(page)"
            [attr.data-alert-wiki]="page"
            (click)="wikiPageRequested.emit(page)"
          >
            {{ t('status.wiki', { page: t(pageTitle(page)) }) }}
          </button>
        }
      </p>
    }
  </section>`,
  imports: [FeederPanel, JournalPanel],
  styleUrl: './dashboard-status.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--dashboard-background]': 'colors.background',
    '[style.--dashboard-ink]': 'colors.ink',
    '[style.--dashboard-vert]': 'colors.vert',
    '[style.--dashboard-orange]': 'colors.orange',
    '[style.--dashboard-rouge]': 'colors.rouge',
    '[style.--dashboard-ink-muted]': 'colors.inkMuted',
  },
})
export class DashboardStatus {
  /** Relevé exact de l'eau (fourni par l'hôte, au plus 4 fois par seconde). */
  readonly sample = input<WaterSample>(DEFAULT_WATER_SAMPLE);
  /** Relevé arrondi de l'eau (fourni par l'hôte) : zones du pH des espèces présentes. */
  readonly readout = input<WaterReadout>(DEFAULT_WATER_READOUT);
  /** Synthèse de la santé des animaux (fournie par l'hôte, au rythme des relevés de l'eau). */
  readonly health = input<HealthSummary>(EMPTY_HEALTH_SUMMARY);
  /** Environnement affiché (fourni par l'hôte) : ordre de ses espèces pour les mélanges. */
  readonly environment = input<EnvironmentId>(DEFAULT_ENVIRONMENT_ID);
  /** Effectif de chaque espèce (fourni par l'hôte) : mélanges déconseillés (#271). */
  readonly population = input<PopulationCounts>(NO_FISH);
  /** Traitement des points blancs en cours (fourni par l'hôte, #361) ; `null` : aucun. */
  readonly treatment = input<TreatmentReadout | null>(null);

  /** Animaux désignés par chaque alerte (fournis par l'hôte, #483). */
  readonly targets = input<AlertTargets>(NO_ALERT_TARGETS);
  /** Nombre d'animaux mis en évidence dans la scène (fourni par l'hôte, #483). */
  readonly highlighted = input(0);

  /** Bouton « Montrer les animaux » (#483) : l'application les met en évidence dans la scène. */
  readonly showAnimalsRequested = output<readonly number[]>();

  /** Bouton « Wiki » d'une alerte (#366) : l'application ouvre le wiki sur cette page. */
  readonly wikiPageRequested = output<GuidePage>();

  /** Calendrier d'entretien du bac (fourni par l'hôte, #513) ; `null` : pas de rappel. */
  readonly maintenance = input<MaintenanceReadout | null>(null);

  /**
   * Lampe du bac (fournie par l'hôte, #584) : durée, plage et avis, lus dans le calendrier
   * d'entretien déplié ; `null` : bac sans lampe réglable.
   */
  readonly lamp = input<LampReadout | null>(null);

  /** Distributeur automatique du bac (fourni par l'hôte, #583) ; `null` : aucun posé. */
  readonly feeder = input<FeederReadout | null>(null);
  /** Vrai si un distributeur peut être posé dans ce bac (#583) : sinon, rien n'est affiché. */
  readonly feederAvailable = input(false);
  /** Pose (heures), change les heures ou retire (`null`) le distributeur (#583). */
  readonly feederChanged = output<readonly number[] | null>();
  /** Bouton « Remplir » du distributeur (#583). */
  readonly feederRefilled = output<void>();

  /** Bouton « Fait » d'une tâche sans geste dans le jeu (filtre, test de l'eau, #513). */
  readonly maintenanceDone = output<MaintenanceTask>();
  /** « Entretenir le bac » (#604) : ouvre la séance d'entretien guidée. */
  readonly careSessionRequested = output<void>();

  /** Calendrier d'entretien déplié (#513) ; une alerte dépliée le replie, et inversement. */
  readonly maintenanceOpen = signal(false);

  /** Bilan du bac (fourni par l'hôte, #514), lu à la demande ; `null` : pas de bilan. */
  readonly reviewOf = input<(() => readonly ReviewPoint[]) | null>(null);

  /** Occupation du bac (#809, `capacityLine`), en tête du bilan ; `null` : rien à afficher. */
  readonly capacityLine = input<CapacityText | null>(null);

  /** Bilan déplié (#514) : il n'apparaît jamais sans demande. */
  readonly reviewOpen = signal(false);

  /**
   * Journal du bac affiché (fourni par l'hôte, #581), du plus récent au plus ancien, lu dans le
   * bilan déplié (bouton « Journal ») ; `null` : pas de journal. Pas de bouton de plus dans le
   * bandeau : il s'allongerait sur le bac, là où l'on clique (docs/PIEGES.md).
   */
  readonly journal = input<readonly JournalLine[] | null>(null);

  /** Journal affiché dans le bilan déplié au lieu de ses points (#581). */
  readonly journalTab = signal(false);

  /**
   * Bilan de reproduction des derniers jours (fourni par l'hôte, #677), dans le bilan et sous le
   * filtre « Reproduction » du journal ; `null` : rien à afficher (capture).
   */
  readonly reproduction = input<string | null>(null);

  /** Doyen du bac (fourni par l'hôte, #877), dans le bilan ; `null` : rien à afficher. */
  readonly eldest = input<string | null>(null);

  /** Stockage du filtre retenu du journal (#677). */
  private readonly journalFilterStorage = inject(JOURNAL_FILTER_STORAGE);

  /**
   * Famille gardée par le filtre du journal (#655), retenue au repli du bilan et au
   * rechargement (#677).
   */
  readonly journalFilter = signal<JournalFilter>(readJournalFilter(this.journalFilterStorage));

  /** Présentation du journal (#894) : liste datée ou par jour, gardée au repli du bilan. */
  readonly journalView = signal<JournalView>('liste');

  /** Alerte dépliée (une à la fois), `null` : aucune. */
  readonly expanded = signal<AlertId | null>(null);

  protected readonly iconGrid = LEVEL_ICON_GRID;
  protected readonly maintenanceIcon = MAINTENANCE_ICON_PIXELS;
  protected readonly reviewIcon = REVIEW_ICON_PIXELS;
  /** Aucun animal du bac ne mange la ration du distributeur (#1333) : le panneau le dit. */
  protected readonly feederIdle = computed(() => !hasFeederEaters(this.population()));
  /** Lignes du journal déplié (filtrées par `JournalPanel`) ; `null` : replié ou sans journal. */
  protected readonly journalShown = computed(() =>
    this.reviewOpen() && this.journalTab() && this.reviewOf() !== null ? this.journal() : null,
  );
  /** Points du bilan déplié, relus à chaque relevé de l'eau ; `null` : replié. */
  protected readonly review = computed(() => {
    this.sample();
    const source = this.reviewOf();
    return this.reviewOpen() && source !== null
      ? source().map((p) => ({ id: p.id, severity: p.severity, ...reviewPointView(this.t, p) }))
      : null;
  });
  /**
   * Encrassement de l'éponge en pour cent quand il atteint le seuil d'alerte (#1164,
   * `SPONGE_CLOGGED_ALERT`), lu dans le relevé de l'eau ; `null` : éponge propre ou absente.
   */
  protected readonly spongeClogged = computed(() => {
    const dirt = this.sample().spongeDirt;
    return dirt !== undefined && isSpongeClogged(dirt) ? spongeDirtPercent(dirt) : null;
  });
  /** Calendrier affiché s'il est déplié et disponible. */
  protected readonly maintenanceDetail = computed(() =>
    this.maintenanceOpen() ? this.maintenance() : null,
  );
  protected readonly icons = ICONS;
  protected readonly levels = SEVERITY_LEVELS;
  protected readonly detailId = alertDetailId;
  protected readonly alertTopics = ALERT_TOPICS;
  /** Clé du titre de la page du wiki d'une alerte (#1046). */
  protected readonly pageTitle = guideTitleKey;
  /** « Pourquoi ? » sous une alerte : ouvre le guide sur l'explication liée (#240). */
  protected readonly guide = inject(BeginnerGuideState);
  protected readonly colors = DASHBOARD_COLORS;
  /** Textes de l'interface (#1017, ADR 0212). */
  protected readonly t = inject(I18n).t;
  /** Ligne d'occupation dans la langue de l'interface (#1054). */
  protected capacityText(text: CapacityText): string {
    return capacityTextIn(this.t, text);
  }
  /** Avis sur la durée d'éclairage dans la langue de l'interface (#1101). */
  protected lampAdvice(advice: LampAdvice): string {
    return lampAdviceText(this.t, advice);
  }

  /** Alertes de l'eau et des animaux, ordonnées par gravité, recalculées à chaque relevé. */
  readonly alerts = computed<readonly DashboardAlert[]>(() =>
    dashboardAlerts({
      sample: this.sample(),
      phBands: this.readout().phBands,
      health: this.health(),
      mixes: mixWarnings(environmentById(this.environment()).species, this.population()),
      treatment: this.treatment(),
      feederEmpty: this.feeder()?.empty === true,
    }),
  );

  protected readonly items = computed(() => healthItemsIn(this.t, this.health()));
  protected readonly visible = computed(() => shownAlerts(this.alerts()));
  protected readonly announcement = computed(() => alertsAnnouncementText(this.t, this.alerts()));
  /** Alerte dépliée encore affichée (une alerte disparue referme son détail). */
  protected readonly detail = computed(
    () => this.visible().shown.find((alert) => alert.id === this.expanded()) ?? null,
  );
  /**
   * Vrai si un détail est déplié (alerte, calendrier d'entretien ou bilan) : le bandeau monte
   * alors sur la bordure gauche et l'application masque la languette du parcours (#592).
   */
  readonly detailOpen = computed(
    () => this.detail() !== null || this.maintenanceDetail() !== null || this.review() !== null,
  );
  protected readonly animalsText = alertAnimalsText;
  /** Animaux désignés par l'alerte dépliée ; `null` si elle n'en désigne jamais (#483). */
  protected readonly openTarget = computed(() => {
    const open = this.detail();
    return open === null ? null : targetOfAlert(this.targets(), open.id);
  });
  /** Annonce de la mise en évidence ; vide une fois terminée (#483). */
  protected readonly highlightAnnouncement = computed(() => {
    const count = this.highlighted();
    return count > 0
      ? this.t('status.highlighted', { animals: animalCountLabel(this.t, count) })
      : '';
  });
  protected readonly hiddenLabel = computed(() => {
    const hidden = this.visible().hidden;
    return this.t(hidden > 1 ? 'status.moreMany' : 'status.moreOne', { count: hidden });
  });

  /** Libellé accessible du bouton « Pourquoi ? » d'une alerte (#240). */
  protected whyLabel(id: AlertId): string {
    return this.t('status.whyLabel', { topic: whyTopicTitle(this.t, ALERT_TOPICS[id]) });
  }

  /** Libellé accessible du bouton « Wiki » d'une alerte (#366). */
  protected wikiLabel(page: GuidePage): string {
    return this.t('status.wikiLabel', { page: this.t(guideTitleKey(page)) });
  }

  constructor() {
    // Hauteur du bandeau publiée à la racine (#610) : elle varie avec la largeur (une à trois
    // lignes entre 640 et 1099 px) et la police, que le CSS de l'aide-mémoire ne connaît pas.
    // Un détail déplié (alerte, bilan, calendrier) n'est pas compté : il passe sous les
    // panneaux, comme ailleurs, et l'aide-mémoire ne rétrécit pas à chaque dépliage.
    publishHostHeight(STATUS_HEIGHT_PROPERTY, () => this.detailOpen());
  }

  /** Déplie l'alerte `id` (repliant l'autre), ou la replie si elle l'était. */
  toggle(id: AlertId): void {
    this.expanded.update((open) => (open === id ? null : id));
    this.maintenanceOpen.set(false);
    this.reviewOpen.set(false);
  }

  /** « Entretenir le bac » (#604) : replie le calendrier pour laisser voir le bac. */
  openCareSession(): void {
    this.maintenanceOpen.set(false);
    this.careSessionRequested.emit();
  }

  /** Déplie ou replie le calendrier d'entretien. */
  toggleMaintenance(): void {
    this.maintenanceOpen.update((open) => !open);
    this.expanded.set(null);
    this.reviewOpen.set(false);
  }

  /** Déplie ou replie le bilan du bac (#514). */
  toggleReview(): void {
    this.reviewOpen.update((open) => !open);
    this.journalTab.set(false);
    this.expanded.set(null);
    this.maintenanceOpen.set(false);
  }

  /** Choisit la famille du filtre du journal et la retient (#677). */
  chooseJournalFilter(filter: JournalFilter): void {
    this.journalFilter.set(filter);
    writeJournalFilter(this.journalFilterStorage, filter);
  }

  /** Texte d'alerte décrit, dans la langue de l'interface (#1051). */
  protected text(text: AlertText): string {
    return alertTextIn(this.t, text);
  }

  /** Libellé d'une gravité (#1051). */
  protected severity(severity: AlertSeverity): string {
    return severityLabel(this.t, severity);
  }

  /** Libellé d'une tâche d'entretien (#1051). */
  protected taskLabel(task: MaintenanceTask): string {
    return maintenanceTaskLabel(this.t, task);
  }

  /** Échéance d'une tâche d'entretien (#1051). */
  protected itemText(item: MaintenanceItem): string {
    return maintenanceItemText(this.t, item);
  }

  /** Résumé du bouton d'entretien (#1051). */
  protected summary(readout: MaintenanceReadout): string {
    return maintenanceSummaryText(this.t, readout);
  }

  /** Vrai pour une tâche sans geste dans le jeu, marquée à la main (#513). */
  protected manual(task: MaintenanceTask): boolean {
    return task === 'filter' || task === 'waterTest';
  }
}
