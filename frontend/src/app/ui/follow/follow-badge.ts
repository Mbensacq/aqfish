import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { DASHBOARD_COLORS } from '../dashboard-frame/dashboard-frame';
import { followingText } from './follow-label';
import { FollowStore } from './follow-store';

/**
 * Indicateur du suivi d'un animal (#893), sous le cadre haut du tableau de bord tant que la
 * caméra suit : quel animal, et « Arrêter de suivre ». Échap arrête aussi le suivi, où que
 * soit le focus. Rien n'est affiché sans suivi.
 */
@Component({
  selector: 'app-follow-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (text(); as line) {
      <p class="follow-badge" role="status" data-follow-badge [attr.data-follow-id]="id()">
        {{ line }}
        <button
          type="button"
          class="follow-badge__stop"
          data-action="arreter-suivi"
          (click)="store.stop()"
        >
          Arrêter de suivre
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
  protected readonly colors = DASHBOARD_COLORS;
  /** Texte affiché, `null` sans suivi. */
  protected readonly text = computed(() => {
    const request = this.store.request();
    return request === null ? null : followingText(request.species);
  });
  /** Identifiant de l'animal suivi (tests de bout en bout), absent avant son choix. */
  protected readonly id = computed(() => this.store.request()?.id ?? null);

  /** Échap : arrête le suivi s'il y en a un. */
  protected onEscape(): void {
    if (this.store.request() !== null) {
      this.store.stop();
    }
  }
}
