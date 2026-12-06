import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { DASHBOARD_COLORS } from '../dashboard-frame/dashboard-frame';
import { I18n } from '../i18n/i18n';
import { followingText } from './follow-label';
import { MOOD_ICON_SIZE, moodView } from './follow-mood';
import { FollowStore } from './follow-store';

/**
 * Indicateur du suivi d'un animal (#893), sous le cadre haut du tableau de bord tant que la
 * caméra suit : quel animal, son humeur (#909 : icône en pixels et mot, toujours ensemble) et
 * « Arrêter de suivre ». Échap arrête aussi le suivi, où que soit le focus. Rien n'est affiché
 * sans suivi.
 */
@Component({
  selector: 'app-follow-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (text(); as line) {
      <p class="follow-badge" role="status" data-follow-badge [attr.data-follow-id]="id()">
        <span class="follow-badge__text">{{ line }}</span>
        @if (mood(); as shown) {
          <span
            [class]="'follow-badge__mood follow-badge__mood--' + shown.mood"
            data-follow-mood
            [attr.data-mood]="shown.mood"
          >
            <svg
              class="follow-badge__icon"
              role="img"
              [attr.aria-label]="t('follow.mood', { mood: shown.label })"
              [attr.viewBox]="viewBox"
              shape-rendering="crispEdges"
            >
              <path [attr.d]="shown.path" fill="currentColor" />
            </svg>
            {{ t('follow.mood', { mood: shown.label }) }}
          </span>
        }
        <button
          type="button"
          class="follow-badge__stop"
          data-action="arreter-suivi"
          (click)="store.stop()"
        >
          {{ t('follow.stop') }}
        </button>
      </p>
    }
  `,
  styleUrl: './follow-badge.scss',
  host: {
    '[style.--dashboard-background]': 'colors.background',
    '[style.--dashboard-ink]': 'colors.ink',
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class FollowBadge {
  protected readonly store = inject(FollowStore);
  protected readonly t = inject(I18n).t;
  protected readonly colors = DASHBOARD_COLORS;
  protected readonly viewBox = `0 0 ${MOOD_ICON_SIZE} ${MOOD_ICON_SIZE}`;
  /** Texte affiché, `null` sans suivi. */
  protected readonly text = computed(() => {
    const request = this.store.request();
    return request === null ? null : followingText(request.species, this.t);
  });
  /** Identifiant de l'animal suivi (tests de bout en bout), absent avant son choix. */
  protected readonly id = computed(() => this.store.request()?.id ?? null);
  /** Humeur affichée (#909), `null` avant le choix de l'animal. */
  protected readonly mood = computed(() => {
    const request = this.store.request();
    const mood = this.store.mood();
    return request === null || mood === null ? null : moodView(mood, request.species);
  });

  /** Échap : arrête le suivi s'il y en a un. */
  protected onEscape(): void {
    if (this.store.request() !== null) {
      this.store.stop();
    }
  }
}
