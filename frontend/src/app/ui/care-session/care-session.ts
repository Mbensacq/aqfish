import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';

import {
  CARE_SESSION_STEPS,
  careSessionSummary,
  describedGlassHint,
  describedPruneHint,
  type CareSession,
  type CareSessionSummaryLine,
} from '../../sim/care-session';
import {
  DESCRIBED_RINSE_TEXT,
  FILTER_RINSE_WATERS,
  SPONGE_AFTER_RINSE,
  describedFilterStepHint,
  describedSpongeBefore,
  type FilterRinseWater,
} from '../../sim/filter-rinse';
import {
  describedFreshWaterHint,
  describedFreshWaterWarnings,
  describedSiphonHint,
  freshWaterWarnings,
  sharePercent,
  siphonWarning,
} from '../../sim/siphon';

import { DASHBOARD_COLORS } from '../dashboard-frame/dashboard-frame';
import { I18n } from '../i18n/i18n';
import { careStepTitle, careStepWhy, careTextIn } from '../tank-texts/tank-texts';

/** Températures proposées pour le seau, en écart avec le bac (°C, #605). */
const BUCKET_GAPS = [
  { gap: -6, label: 'care.bucket.cold' },
  { gap: 0, label: 'care.bucket.same' },
  { gap: 6, label: 'care.bucket.hot' },
] as const;

/**
 * Séance d'entretien guidée (#604, ADR 0138) : étape affichée (numéro, titre court, phrase
 * « pourquoi »), consigne de la raclette à l'étape « vitres », « Étape terminée » ou
 * « Passer », bilan à la fin. Non modale : le bac reste visible et manipulable derrière.
 * Siphon et eau neuve (#605) : jauges de l'eau retirée et versée, conditionneur et température
 * du seau, avertissements. Filtre (#606) : rinçage de l'éponge dans l'eau du bac ou au
 * robinet, avec sa phrase « pourquoi ». Taille (#623) : sécateur en main, un clic ou un toucher
 * sur une tige trop haute la coupe ; la consigne compte les coupes. Bilan (#624) : avant /
 * après du bac sous un curseur glissant, et « Enregistrer la photo ».
 */
@Component({
  selector: 'app-care-session',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (session(); as current) {
      <section
        class="care-session"
        role="dialog"
        aria-modal="false"
        aria-labelledby="care-session-title"
        data-care-session
        [attr.data-step]="current.step"
      >
        <p class="care-session__count">{{ count() }}</p>
        <h2 id="care-session-title" class="care-session__title">{{ text().title }}</h2>
        <p class="care-session__why">{{ text().why }}</p>
        @if (current.step === 'vitres') {
          <p class="care-session__hint" data-care-hint aria-live="polite">{{ hint() }}</p>
        } @else if (current.step === 'siphon') {
          <div
            class="care-session__gauge"
            role="progressbar"
            [attr.aria-label]="t('care.siphonGauge')"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="siphonPercent()"
            [class.care-session__gauge--warning]="siphonTooMuch()"
            [attr.data-care-siphon]="siphonPercent()"
          >
            <span [style.width.%]="siphonPercent()"></span>
          </div>
          <p
            class="care-session__hint"
            data-care-hint
            aria-live="polite"
            [attr.data-warning]="siphonTooMuch() || null"
          >
            {{ siphonHint() }}
          </p>
        } @else if (current.step === 'filtre') {
          <p class="care-session__hint" data-care-hint>{{ filterHint() }}</p>
          <!-- État de l'éponge avant et après le rinçage (#1164). -->
          <p class="care-session__hint" data-care-sponge-before>{{ spongeBefore() }}</p>
          <div class="care-session__choices" role="group" [attr.aria-label]="t('care.rinseGroup')">
            @for (rinse of rinseWaters; track rinse) {
              <button
                type="button"
                class="care-session__button care-session__choice"
                [attr.data-care-rinse]="rinse"
                [attr.aria-pressed]="current.rinse === rinse"
                (click)="rinseChosen.emit(rinse)"
              >
                {{ rinseLabel(rinse) }}
              </button>
            }
          </div>
          @if (current.rinse; as rinse) {
            <p
              class="care-session__hint"
              data-care-rinse-why
              aria-live="polite"
              [attr.data-warning]="rinse === 'robinet' || null"
            >
              {{ rinseWhy(rinse) }}
            </p>
            <p class="care-session__hint" data-care-sponge-after>{{ spongeAfter() }}</p>
          }
        } @else if (current.step === 'eau') {
          <div
            class="care-session__gauge"
            role="progressbar"
            [attr.aria-label]="t('care.freshGauge')"
            aria-valuemin="0"
            [attr.aria-valuemax]="siphonPercent()"
            [attr.aria-valuenow]="pouredPercent()"
            [attr.data-care-poured]="pouredPercent()"
          >
            <span [style.width.%]="fillPercent()"></span>
          </div>
          <p class="care-session__hint" data-care-hint aria-live="polite">{{ freshHint() }}</p>
          @if (siphonPercent() > 0) {
            <label class="care-session__field">
              <input
                type="checkbox"
                data-care-conditioner
                [checked]="conditioner()"
                (change)="conditionerChanged.emit($any($event.target).checked)"
              />
              {{ t('care.conditioner') }}
            </label>
            <label class="care-session__field">
              {{ t('care.bucket') }}
              <select data-care-bucket (change)="bucketGapChanged.emit(+$any($event.target).value)">
                @for (option of bucketGaps; track option.gap) {
                  <option [value]="option.gap" [selected]="option.gap === bucketGap()">
                    {{ t(option.label) }}
                  </option>
                }
              </select>
            </label>
            @for (warning of freshWarnings(); track warning) {
              <p class="care-session__warning" data-care-warning>{{ warning }}</p>
            }
          }
        } @else if (current.step === 'taille') {
          <p class="care-session__hint" data-care-hint aria-live="polite">{{ pruneHint() }}</p>
        } @else if (current.step === 'bilan') {
          <ul class="care-session__summary" data-care-summary>
            @for (line of summary(); track line.step) {
              <li [attr.data-outcome]="line.outcome">
                {{ outcomeText(line) }}
              </li>
            }
          </ul>
          @if (comparison(); as images) {
            <figure class="care-session__compare" data-care-compare>
              <div class="care-session__frames" [style.--care-split.%]="split()">
                <img [src]="images.before" [alt]="t('care.before')" data-care-before />
                <img
                  class="care-session__after"
                  [src]="images.after"
                  [alt]="t('care.after')"
                  data-care-after
                />
                <span class="care-session__divider" aria-hidden="true"></span>
              </div>
              <figcaption class="care-session__legend" aria-hidden="true">
                <span>{{ t('care.legendBefore') }}</span
                ><span>{{ t('care.legendAfter') }}</span>
              </figcaption>
              <input
                class="care-session__slider"
                type="range"
                min="0"
                max="100"
                step="5"
                [attr.aria-label]="t('care.slider')"
                [attr.aria-valuetext]="splitText()"
                [value]="split()"
                [attr.data-care-split]="split()"
                (input)="split.set(+$any($event.target).value)"
              />
            </figure>
          }
        }
        <div class="care-session__buttons">
          @if (current.step === 'bilan') {
            @if (comparison()) {
              <button
                type="button"
                class="care-session__button"
                data-care-save-compare
                (click)="comparisonSaved.emit()"
              >
                {{ t('care.savePhoto') }}
              </button>
            }
            <button
              type="button"
              class="care-session__button"
              data-care-close
              (click)="closed.emit()"
            >
              {{ t('care.finish') }}
            </button>
          } @else {
            @if (current.step === 'eau' && poured() < siphoned()) {
              <button
                type="button"
                class="care-session__button"
                data-care-pour
                (click)="bucketPoured.emit()"
              >
                {{ t('care.pour') }}
              </button>
            }
            @if (canComplete()) {
              <button
                type="button"
                class="care-session__button"
                data-care-done
                (click)="completed.emit()"
              >
                {{ t('care.done') }}
              </button>
            }
            <button
              type="button"
              class="care-session__button"
              data-care-skip
              (click)="skipped.emit()"
            >
              {{ t('care.skip') }}
            </button>
            <button
              type="button"
              class="care-session__button care-session__button--quiet"
              data-care-close
              [attr.aria-label]="t('care.laterLabel')"
              (click)="closed.emit()"
            >
              {{ t('care.later') }}
            </button>
          }
        </div>
      </section>
    }
  `,
  styleUrl: './care-session.scss',
  host: {
    '[style.--dashboard-background]': 'colors.background',
    '[style.--dashboard-ink]': 'colors.ink',
    '[style.--dashboard-vert]': 'colors.vert',
    '[style.--dashboard-orange]': 'colors.orange',
  },
})
export class CareSessionPanel {
  /** Séance affichée ; `null` : rien. */
  readonly session = input<CareSession | null>(null);
  /** Plaques d'algues visibles (consigne des vitres). */
  readonly visibleAlgae = input(0);
  /** Conditionneur versé dans le seau (eau neuve, #605). */
  readonly conditioner = input(true);
  /** Écart de température du seau avec le bac, en °C (eau neuve, #605). */
  readonly bucketGap = input(0);
  /** Efficacité du filtre du bac, 0 à 1 (consigne du filtre, #606). */
  readonly filterEfficiency = input(1);
  /** Encrassement de l'éponge du filtre, 0 à 1 (état avant / après du filtre, #1164). */
  readonly spongeDirt = input(0);
  /** Le bac a une plante à tailler (#623) : sinon, pas de ligne « taille » au bilan. */
  readonly prunable = input(true);
  /** Une plante a une pousse à couper (#644) : sinon, consigne « rien à tailler ». */
  readonly cuttable = input(true);
  /** Avant / après du bilan (#624) ; `null` : pas de comparaison (tout sauté, image absente). */
  readonly comparison = input<{ readonly before: string; readonly after: string } | null>(null);
  /** « Enregistrer la photo » de l'avant / après (#624). */
  readonly comparisonSaved = output<void>();
  /** Choix de l'eau de rinçage de l'éponge (#606). */
  readonly rinseChosen = output<FilterRinseWater>();
  /** « Verser un seau ». */
  readonly bucketPoured = output<void>();
  /** Case du conditionneur. */
  readonly conditionerChanged = output<boolean>();
  /** Choix de la température du seau (écart en °C). */
  readonly bucketGapChanged = output<number>();
  /** « Étape terminée ». */
  readonly completed = output<void>();
  /** « Passer ». */
  readonly skipped = output<void>();
  /** « Plus tard » (interruption) ou « Terminer la séance » (bilan). */
  readonly closed = output<void>();

  protected readonly colors = DASHBOARD_COLORS;
  /** Textes du panneau (#1026, ADR 0212) ; consignes et étapes décrites par `sim/` (#1054). */
  protected readonly t = inject(I18n).t;
  /**
   * Curseur de l'avant / après (#624), en % de la largeur : à gauche l'avant, à droite l'après.
   * Flèches, Début et Fin au clavier, glissé ou clic à la souris (`input type="range"`).
   */
  protected readonly split = linkedSignal({ source: this.comparison, computation: () => 50 });
  protected readonly splitText = computed(() => {
    const split = this.split();
    if (split <= 0) {
      return this.t('care.split.after');
    }
    return split >= 100
      ? this.t('care.split.before')
      : this.t('care.split.both', { before: split, after: 100 - split });
  });
  /** Titre et « pourquoi » de l'étape affichée, dans la langue de l'interface (#1054). */
  protected readonly text = computed(() => {
    const step = this.session()?.step ?? 'vitres';
    return { title: careStepTitle(this.t, step), why: careStepWhy(this.t, step) };
  });
  protected readonly count = computed(() => {
    const step = this.session()?.step ?? 'vitres';
    const index = CARE_SESSION_STEPS.indexOf(step);
    return step === 'bilan'
      ? this.t('care.count.end')
      : this.t('care.count.step', { step: index + 1, total: CARE_SESSION_STEPS.length - 1 });
  });
  protected readonly hint = computed(() =>
    careTextIn(this.t, describedGlassHint(this.visibleAlgae())),
  );
  protected readonly bucketGaps = BUCKET_GAPS;
  protected readonly rinseWaters = FILTER_RINSE_WATERS;
  /** Libellé d'une eau de rinçage dans la langue de l'interface (#1164). */
  protected rinseLabel(rinse: FilterRinseWater): string {
    return careTextIn(this.t, DESCRIBED_RINSE_TEXT[rinse].label);
  }
  /** Phrase « pourquoi » d'une eau de rinçage dans la langue de l'interface (#1164). */
  protected rinseWhy(rinse: FilterRinseWater): string {
    return careTextIn(this.t, DESCRIBED_RINSE_TEXT[rinse].why);
  }
  protected readonly filterHint = computed(() =>
    careTextIn(this.t, describedFilterStepHint({ filter: this.filterEfficiency() })),
  );
  protected readonly spongeBefore = computed(() =>
    careTextIn(this.t, describedSpongeBefore({ spongeDirt: this.spongeDirt() })),
  );
  protected readonly spongeAfter = computed(() => careTextIn(this.t, SPONGE_AFTER_RINSE));
  protected readonly siphoned = computed(() => this.session()?.siphoned ?? 0);
  protected readonly poured = computed(() => this.session()?.poured ?? 0);
  protected readonly siphonPercent = computed(() => sharePercent(this.siphoned()));
  protected readonly pouredPercent = computed(() => sharePercent(this.poured()));
  /** Remplissage de la jauge d'eau neuve : part versée sur l'eau retirée. */
  protected readonly fillPercent = computed(() =>
    this.siphoned() > 0 ? Math.round((this.poured() / this.siphoned()) * 100) : 0,
  );
  protected readonly pruneHint = computed(() =>
    careTextIn(this.t, describedPruneHint(this.session()?.cuts ?? 0, this.cuttable())),
  );
  protected readonly siphonTooMuch = computed(() => siphonWarning(this.siphoned()));
  protected readonly siphonHint = computed(() =>
    careTextIn(this.t, describedSiphonHint(this.siphoned())),
  );
  protected readonly freshHint = computed(() =>
    careTextIn(this.t, describedFreshWaterHint(this.poured(), this.siphoned())),
  );
  protected readonly freshWarnings = computed(() =>
    describedFreshWaterWarnings(freshWaterWarnings(this.conditioner(), this.bucketGap(), 0)).map(
      (text) => careTextIn(this.t, text),
    ),
  );
  /**
   * « Étape terminée » : vitres toujours ; siphon et eau neuve dès qu'il y a eu un geste ; filtre
   * dès que l'eau de rinçage est choisie ; taille dès la première coupe (#623).
   */
  protected readonly canComplete = computed(() => {
    switch (this.session()?.step) {
      case 'vitres':
        return true;
      case 'siphon':
        return this.siphoned() > 0;
      case 'eau':
        return this.poured() > 0;
      case 'filtre':
        return this.session()?.rinse !== undefined;
      case 'taille':
        return (this.session()?.cuts ?? 0) > 0;
      default:
        return false;
    }
  });
  /** Ligne du bilan : titre de l'étape et « fait » ou « passé ». */
  protected outcomeText(line: CareSessionSummaryLine): string {
    const key = line.outcome === 'fait' ? 'care.summary.done' : 'care.summary.skipped';
    return this.t(key, { step: careStepTitle(this.t, line.step) });
  }
  protected readonly summary = computed(() => {
    const session = this.session();
    return session ? careSessionSummary(session, this.prunable()) : [];
  });
}
