import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';

import { DEFAULT_START_HOUR, formatHour, type DayPhase } from '../../sim/daylight';
import { dashboardSeason } from '../../sim/pond-season';
import { DEFAULT_SIM_SPEED, speedLabel } from '../../sim/sim-speed';
import { MAX_HEATER_TEMPERATURE, MIN_HEATER_TEMPERATURE } from '../../sim/water';
import {
  DEFAULT_WATER_SAMPLE,
  EMPTY_TREND_STATE,
  QUALITY_LEVELS,
  dashboardGauges,
  gaugeTrends,
  nextTrendState,
  phFill,
  type DashboardGaugeId,
  type GaugeLevel,
  type Trend,
  type TrendState,
  type WaterSample,
} from '../../sim/water-dashboard';
import type { WaterHistoryView } from '../../sim/water-history';
import { MAX_PH, MIN_PH, type PhBands } from '../../sim/water-ph';
import { I18n } from '../i18n/i18n';
import { DAY_PHASE_KEYS, dayIconPixels, DAY_ICON_GRID } from '../day-indicator/day-indicator';
import { CHEVRON_ICON_PIXELS, LEVEL_ICON_GRID, levelIconPixels } from './level-icons';
import { PixelIcon } from '../pixel-icon/pixel-icon';
import { seasonTextIn } from './season-text';
import { WaterHistoryChart } from './water-history-chart';
import { publishHostHeight } from '../publish-host-height';
import { DEFAULT_WATER_READOUT, GAUGE_MAX, type WaterReadout } from '../../sim/water-quality';
import { gaugeIn, waterQualityLabelIn } from '../gauge-texts/gauge-texts';

export { LEVEL_ICON_GRID, levelIconPixels } from './level-icons';

/** Identifiant de la liste des jauges (cible de `aria-controls`). */
export const DASHBOARD_GAUGES_ID = 'tableau-de-bord-jauges';
/** Identifiant de la courbe dépliée d'une jauge (cible de `aria-controls`). */
export const DASHBOARD_CURVE_ID = 'tableau-de-bord-courbe';

/**
 * Propriété CSS de la racine du document qui porte la hauteur du cadre du tableau de bord,
 * en pixels (#773) : l'offre de partage se place sous lui (share-offer.scss).
 */
export const FRAME_HEIGHT_PROPERTY = '--aqfish-frame-height';

/**
 * Couleurs du cadre, celles de la charte (`ui/_panel-layout.scss`, #721) : panneau plein,
 * encre, encre secondaire (noms des jauges, #724) et les trois couleurs d'état pour les
 * niveaux de l'indicateur de qualité (ADR 0053), toujours doublées d'un mot ou d'un symbole.
 * Posées en variables CSS par le composant, pour que le test de contraste porte sur les
 * valeurs réellement affichées. Aucune opacité : le cadre est plein, au repos comme au
 * survol (#724).
 */
export const DASHBOARD_COLORS = {
  background: '#1b1f23',
  ink: '#ebe7de',
  inkMuted: '#a9b1b5',
  vert: '#7db88c',
  orange: '#e8955f',
  rouge: '#ec6a5c',
} as const satisfies Record<'background' | 'ink' | 'inkMuted' | GaugeLevel, string>;

/** Flèche affichée de chaque tendance (le texte lu est dans `aria-valuetext`). */
export const TREND_ARROWS: Readonly<Record<Trend, string>> = {
  hausse: '↑',
  stable: '→',
  baisse: '↓',
};

/** Bornes lues de chaque jauge (`aria-valuemin`, `aria-valuemax`). */
export const GAUGE_BOUNDS: Readonly<
  Record<DashboardGaugeId, { readonly min: number; readonly max: number }>
> = {
  temperature: { min: MIN_HEATER_TEMPERATURE, max: MAX_HEATER_TEMPERATURE },
  ammonia: { min: 0, max: GAUGE_MAX.ammonia },
  nitrite: { min: 0, max: GAUGE_MAX.nitrite },
  nitrate: { min: 0, max: GAUGE_MAX.nitrate },
  ph: { min: MIN_PH, max: MAX_PH },
};

/** Couleurs des zones de la jauge pH (#236), celles des niveaux du cadre. */
export const PH_ZONE_COLORS = {
  ideal: DASHBOARD_COLORS.vert,
  tolere: DASHBOARD_COLORS.orange,
  horsPlage: DASHBOARD_COLORS.rouge,
} as const;

/**
 * Position d'un pH sur la jauge, en pourcentage au dixième : `phFill` (la part de la barre,
 * seule formule, #259) ramenée à [0, 100].
 */
export function phPercent(ph: number): number {
  return Math.round(phFill(ph) * 1000) / 10;
}

/**
 * Fond de la jauge pH (#236, ADR 0057) : dégradé à paliers nets, rouge hors de la plage
 * tolérée commune aux espèces présentes, orange entre tolérée et idéale, vert dans l'idéale.
 * Plage vide : tout rouge (tolérée) ou sans vert (idéale).
 */
export function phGaugeBackground(bands: PhBands): string {
  const { ideal, tolere, horsPlage } = PH_ZONE_COLORS;
  const stops: string[] = [];
  const band = (color: string, from: number, to: number) =>
    stops.push(`${color} ${phPercent(from)}%`, `${color} ${phPercent(to)}%`);
  if (bands.tolerated === null) {
    band(horsPlage, MIN_PH, MAX_PH);
  } else {
    band(horsPlage, MIN_PH, bands.tolerated.min);
    if (bands.ideal === null) {
      band(tolere, bands.tolerated.min, bands.tolerated.max);
    } else {
      band(tolere, bands.tolerated.min, bands.ideal.min);
      band(ideal, bands.ideal.min, bands.ideal.max);
      band(tolere, bands.ideal.max, bands.tolerated.max);
    }
    band(horsPlage, bands.tolerated.max, MAX_PH);
  }
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

const ICONS: Readonly<Record<GaugeLevel, readonly (readonly [number, number])[]>> = {
  vert: levelIconPixels('vert'),
  orange: levelIconPixels('orange'),
  rouge: levelIconPixels('rouge'),
};

/**
 * Cadre du tableau de bord (issue #256, ADR 0059) : barre haute sur bureau, bandeau sous
 * les boutons sur tablette et téléphone, qui affiche en permanence les jauges de l'eau
 * (température, ammoniaque, nitrites, nitrates, pH), chacune avec son niveau en texte et en
 * icône et sa tendance. Repliable (bouton « Eau », `aria-expanded`), plein au repos comme au
 * survol (#724). Aucune logique de simulation : il lit les relevés que l'hôte lui donne (au plus
 * 4 fois par seconde) ; seule la mémoire de la tendance vit ici, dérivée de ces relevés.
 * Absent en mode capture (c'est l'application qui ne l'affiche pas).
 */
@Component({
  selector: 'app-dashboard-frame',
  template: `<section
    class="dashboard"
    [class.dashboard--folded]="!expanded()"
    [attr.aria-label]="t('dashboard.label')"
    data-dashboard
  >
    <button
      type="button"
      class="dashboard__toggle"
      [attr.aria-expanded]="expanded()"
      [attr.aria-controls]="gaugesId"
      [attr.aria-label]="toggleLabel()"
      [attr.data-water-quality]="readout().quality"
      (click)="toggle()"
    >
      <span class="dashboard__title"
        >{{ t('dashboard.water') }}
        <app-pixel-icon
          class="dashboard__chevron"
          [class.dashboard__chevron--open]="expanded()"
          [pixels]="chevron"
          [grid]="iconGrid"
      /></span>
      <span class="dashboard__quality" [attr.data-level]="qualityLevel()">
        <app-pixel-icon
          class="dashboard__icon"
          [pixels]="icons[qualityLevel()]"
          [grid]="iconGrid"
        />
        {{ qualityText() }}
      </span>
    </button>
    @if (expanded()) {
      <ul class="dashboard__gauges" [id]="gaugesId">
        @for (gauge of gauges(); track gauge.id) {
          <li
            class="dashboard__gauge"
            [attr.data-gauge]="gauge.id"
            [attr.data-level]="gauge.level"
            [attr.data-trend]="gauge.trend"
            [attr.title]="gauge.spoken"
          >
            <button
              type="button"
              class="dashboard__curve-toggle"
              [attr.aria-label]="t('dashboard.curveLabel', { name: gauge.name })"
              [attr.aria-expanded]="curve() === gauge.id"
              [attr.aria-controls]="curve() === gauge.id ? curveId : null"
              [attr.data-curve-toggle]="gauge.id"
              (click)="toggleCurve(gauge.id)"
            >
              <span class="dashboard__name" aria-hidden="true">{{ gauge.label }}</span>
              <app-pixel-icon
                class="dashboard__chevron"
                [class.dashboard__chevron--open]="curve() === gauge.id"
                [pixels]="chevron"
                [grid]="iconGrid"
              />
            </button>
            <span class="dashboard__reading" aria-hidden="true">
              <span class="dashboard__measure">
                <span class="dashboard__value" [attr.data-gauge-value]="gauge.id">{{
                  gauge.value
                }}</span>
                @if (gauge.unit) {
                  <span class="dashboard__unit">{{ gauge.unit }}</span>
                }
              </span>
              <span class="dashboard__trend" [attr.data-trend-arrow]="gauge.trend">{{
                arrows[gauge.trend]
              }}</span>
            </span>
            <span
              class="dashboard__bar"
              role="meter"
              [attr.aria-label]="gauge.name"
              [attr.aria-valuemin]="bounds[gauge.id].min"
              [attr.aria-valuemax]="bounds[gauge.id].max"
              [attr.aria-valuenow]="valueNow(gauge.id)"
              [attr.aria-valuetext]="gauge.spoken"
            >
              @if (gauge.id === 'ph') {
                <!-- Zones des espèces présentes et repère de la valeur (ADR 0057). -->
                <span class="dashboard__zones" [style.background]="phBackground()"></span>
                <span class="dashboard__mark" [style.left.%]="gauge.fill * 100"></span>
              } @else {
                <span class="dashboard__fill" [style.width.%]="gauge.fill * 100"></span>
              }
            </span>
            <span class="dashboard__level" [attr.data-level-label]="gauge.level" aria-hidden="true">
              <app-pixel-icon
                class="dashboard__icon"
                [pixels]="icons[gauge.level]"
                [grid]="iconGrid"
              />
              {{ gauge.levelLabel }}
            </span>
          </li>
        }
      </ul>
      @if (curve(); as id) {
        <app-water-history-chart
          class="dashboard__curve"
          [id]="curveId"
          [gauge]="id"
          [history]="history()"
          [sample]="sample()"
          [bands]="readout().phBands"
          [tankName]="tankName()"
        />
      }
    }
    <p
      class="dashboard__sim"
      data-dashboard-sim
      [attr.data-phase]="phase()"
      [attr.title]="simSpoken()"
    >
      @if (season(); as s) {
        <!-- Saison du bassin (#858) : mot et flèche de tendance, phrase dans l'infobulle. -->
        <span
          class="dashboard__season"
          data-dashboard-season
          [attr.data-season]="s.season"
          [attr.data-season-trend]="s.trend"
          [attr.title]="s.spoken"
          >{{ s.label }} {{ arrows[s.trend] }}</span
        >
      }
      <svg
        class="dashboard__day"
        aria-hidden="true"
        [attr.viewBox]="'0 0 ' + dayGrid + ' ' + dayGrid"
        shape-rendering="crispEdges"
      >
        @for (pixel of dayPixels(); track $index) {
          <rect
            [attr.x]="pixel.x"
            [attr.y]="pixel.y"
            width="1"
            height="1"
            [attr.fill]="pixel.color"
          />
        }
      </svg>
      <span class="dashboard__phase">{{ phaseText() }}</span>
      <span class="dashboard__clock" data-dashboard-hour>{{ hourText() }}</span>
      <span class="dashboard__speed" data-dashboard-speed
        ><span class="dashboard__name">{{ t('dashboard.speed') }}</span> {{ speedText() }}</span
      >
    </p>
  </section>`,
  styleUrl: './dashboard-frame.scss',
  imports: [PixelIcon, WaterHistoryChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'closeCurve()',
    '[class.curve-open]': 'expanded() && curve() !== null',
    '[style.--dashboard-background]': 'colors.background',
    '[style.--dashboard-ink]': 'colors.ink',
    '[style.--dashboard-vert]': 'colors.vert',
    '[style.--dashboard-orange]': 'colors.orange',
    '[style.--dashboard-rouge]': 'colors.rouge',
    '[style.--dashboard-ink-muted]': 'colors.inkMuted',
  },
})
export class DashboardFrame {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Textes de l'interface (#1017, ADR 0212). */
  protected readonly t = inject(I18n).t;

  /** Relevé exact de l'eau (fourni par l'hôte, au plus 4 fois par seconde). */
  readonly sample = input<WaterSample>(DEFAULT_WATER_SAMPLE);
  /** Relevé arrondi de l'eau (fourni par l'hôte) : indicateur global et zone du pH. */
  readonly readout = input<WaterReadout>(DEFAULT_WATER_READOUT);

  /** Historique de l'eau du bac affiché (#511) ; `null` : aucun. */
  readonly history = input<WaterHistoryView | null>(null);
  /** Nom du bac affiché, pour le fichier des mesures exportées (#1116). */
  readonly tankName = input('');

  /** Moment de la journée (indicateur du jour, #73). */
  readonly phase = input<DayPhase>('jour');
  /** Heure de la journée simulée, arrondie au quart d'heure par l'hôte. */
  readonly hour = input<number>(DEFAULT_START_HOUR);
  /** Vitesse de simulation. */
  readonly speed = input<number>(DEFAULT_SIM_SPEED);

  /** Jauges dépliées (oui au départ : le cadre est fait pour être vu). */
  readonly expanded = signal(true);
  /** Jauge dont la courbe des dernières 24 h est dépliée (#511). */
  readonly curve = signal<DashboardGaugeId | null>(null);

  /** Courbe dépliée par l'utilisateur, pour replier un panneau voisin (#1479, #1480). */
  readonly curveOpened = output<void>();

  protected readonly gaugesId = DASHBOARD_GAUGES_ID;
  protected readonly curveId = DASHBOARD_CURVE_ID;
  protected readonly iconGrid = LEVEL_ICON_GRID;
  protected readonly icons = ICONS;
  protected readonly arrows = TREND_ARROWS;
  protected readonly bounds = GAUGE_BOUNDS;
  protected readonly colors = DASHBOARD_COLORS;
  protected readonly chevron = CHEVRON_ICON_PIXELS;

  /** Mémoire de la tendance, avancée à chaque nouveau relevé (`nextTrendState`). */
  private readonly trendState = linkedSignal<WaterSample, TrendState>({
    source: this.sample,
    computation: (sample, previous) => nextTrendState(previous?.value ?? EMPTY_TREND_STATE, sample),
  });

  /** Jauges, textes dans la langue de l'interface (#1091). */
  protected readonly gauges = computed(() => {
    const sample = this.sample();
    return dashboardGauges(sample, this.readout(), gaugeTrends(this.trendState(), sample)).map(
      (gauge) => gaugeIn(this.t, gauge, sample[gauge.id]),
    );
  });
  protected readonly phBackground = computed(() => phGaugeBackground(this.readout().phBands));
  protected readonly qualityLevel = computed(() => QUALITY_LEVELS[this.readout().quality]);
  protected readonly qualityText = computed(() =>
    waterQualityLabelIn(this.t, this.readout().quality),
  );
  protected readonly toggleLabel = computed(() =>
    this.t(this.expanded() ? 'dashboard.toggleFold' : 'dashboard.toggleUnfold', {
      quality: this.qualityText().toLowerCase(),
    }),
  );

  protected readonly dayGrid = DAY_ICON_GRID;
  protected readonly dayPixels = computed(() => dayIconPixels(this.phase()));
  protected readonly phaseText = computed(() => capitalize(this.t(DAY_PHASE_KEYS[this.phase()])));
  protected readonly hourText = computed(() =>
    Number.isFinite(this.hour()) ? formatHour(this.hour()) : '–',
  );
  protected readonly speedText = computed(() => speedLabel(this.speed()));
  /** Saison du bassin (#858) ; `null` pour un bac intérieur. */
  protected readonly season = computed(() => {
    const season = dashboardSeason(this.sample());
    return season === null ? null : { ...season, ...seasonTextIn(this.t, season) };
  });
  private readonly seasonSpoken = computed(() => {
    const season = this.season();
    return season === null ? '' : `${season.text}, `;
  });
  protected readonly simSpoken = computed(() =>
    this.t('dashboard.simSpoken', {
      season: this.seasonSpoken(),
      phase: this.t(DAY_PHASE_KEYS[this.phase()]),
      hour: this.hourText(),
      speed:
        this.speed() === 0
          ? this.t('dashboard.paused')
          : this.t('dashboard.speedSpoken', { speed: this.speedText() }),
    }),
  );

  constructor() {
    // Hauteur du cadre publiée à la racine (#773) : l'offre de partage se pose dessous
    // (share-offer.scss), jauges dépliées ou non, courbe ouverte comprise.
    publishHostHeight(FRAME_HEIGHT_PROPERTY);
  }

  /** Replie ou déplie les jauges. */
  toggle(): void {
    this.expanded.update((open) => !open);
  }

  /** Déplie la courbe de la jauge `id`, ou la replie si elle est déjà dépliée. */
  toggleCurve(id: DashboardGaugeId): void {
    this.curve.update((open) => (open === id ? null : id));
    if (this.curve() !== null) {
      this.curveOpened.emit();
    }
  }

  /** Replie la courbe pour laisser la place à un autre panneau, sans déplacer le focus (#1479). */
  foldCurve(): void {
    this.curve.set(null);
  }

  /**
   * Échap, écouté sur tout le cadre (#524) : le focus reste sur le bouton de la jauge, hors de
   * la courbe. Replie la courbe, le focus revient ou reste sur ce bouton ; sans courbe, rien.
   */
  protected closeCurve(): void {
    const id = this.curve();
    if (id === null) {
      return;
    }
    this.curve.set(null);
    this.host.nativeElement.querySelector<HTMLElement>(`[data-curve-toggle="${id}"]`)?.focus();
  }

  /** Valeur exacte lue d'une jauge (`aria-valuenow`), absente si elle n'est pas finie. */
  protected valueNow(id: DashboardGaugeId): number | null {
    const value = this.sample()[id];
    return Number.isFinite(value) ? Math.round(value * 10) / 10 : null;
  }
}

/** Première lettre en capitale (« nuit » → « Nuit »). */
function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
