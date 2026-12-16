import { DOCUMENT, Injectable, InjectionToken, inject, signal } from '@angular/core';

import { classroomScenarioById } from '../../sim/classroom-scenarios';
import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import { localIsoDate, parseCompletionDetails, type CompletionDetails } from './class-summary';

/**
 * Clé des scénarios réussis (#1135), hors de la sauvegarde du bac : l'avancement d'un scénario
 * vit dans la session (ADR 0214), seule la liste des scénarios terminés survit au rechargement.
 */
export const SCENARIO_COMPLETIONS_STORAGE_KEY = 'aqfish.scenarios-reussis.v1';

/**
 * Clé des détails des réussites (#1212, bilan de la classe) : date de fin et indices affichés,
 * par scénario. À part de la liste des réussites, dont le format reste celui de #1135.
 */
export const SCENARIO_DETAILS_STORAGE_KEY = 'aqfish.scenarios-details.v1';

/** Horloge du calendrier (remplaçable dans les tests) : date de fin d'un scénario réussi. */
export const SCENARIO_COMPLETIONS_CLOCK = new InjectionToken<() => Date>(
  'SCENARIO_COMPLETIONS_CLOCK',
  { providedIn: 'root', factory: () => () => new Date() },
);

/**
 * Identifiants lus dans `text` : tableau JSON de chaînes, réduit aux scénarios connus, sans
 * doublon, dans l'ordre d'enregistrement. Valeur absente, illisible ou d'une autre forme : liste
 * vide.
 */
export function parseCompletions(text: string | null): readonly string[] {
  if (text === null) {
    return [];
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) {
    return [];
  }
  const ids = value.filter(
    (id): id is string => typeof id === 'string' && classroomScenarioById(id) !== undefined,
  );
  return [...new Set(ids)];
}

/** `localStorage` de la fenêtre, `null` s'il est inaccessible (l'accès lui-même peut lever). */
function windowStorage(): Storage | null {
  try {
    return inject(DOCUMENT).defaultView?.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Magasin des scénarios réussis (remplaçable dans les tests), repli en mémoire : stockage
 * absent ou plein, la liste tient le temps de la session, sans erreur.
 */
export const SCENARIO_COMPLETIONS_STORE = new InjectionToken<KeyValueStore>(
  'SCENARIO_COMPLETIONS_STORE',
  {
    providedIn: 'root',
    factory: () => createFallbackStore(windowStorage()),
  },
);

/**
 * Scénarios réussis sur ce navigateur (#1135) : notés quand toutes les consignes sont faites
 * (même critère que le bilan imprimable, #1134), affichés « fait » dans le guide du débutant, et
 * remis à zéro par « Effacer ma progression ». Rien n'est envoyé sur le réseau.
 */
@Injectable({ providedIn: 'root' })
export class ScenarioCompletions {
  private readonly store = inject(SCENARIO_COMPLETIONS_STORE);
  private readonly clock = inject(SCENARIO_COMPLETIONS_CLOCK);
  private readonly ids = signal<readonly string[]>(
    parseCompletions(this.store.read(SCENARIO_COMPLETIONS_STORAGE_KEY)),
  );
  private readonly detailsById = signal<CompletionDetails>(
    parseCompletionDetails(this.store.read(SCENARIO_DETAILS_STORAGE_KEY)),
  );

  /** Identifiants des scénarios réussis, dans l'ordre où ils l'ont été. */
  readonly done = this.ids.asReadonly();

  /**
   * Date de fin et indices de chaque réussite (#1212) ; absents pour une réussite notée avant
   * #1212. Un scénario réussi de nouveau garde les détails de sa dernière réussite.
   */
  readonly details = this.detailsById.asReadonly();

  /** Le scénario `id` a-t-il déjà été réussi ? */
  has(id: string): boolean {
    return this.ids().includes(id);
  }

  /**
   * Note le scénario `id` comme réussi aujourd'hui, avec `hints` indices affichés (sans effet s'il
   * est inconnu). Déjà réussi : la liste ne change pas, les détails prennent cette réussite.
   */
  markDone(id: string, hints = 0): void {
    if (classroomScenarioById(id) === undefined) {
      return;
    }
    if (!this.has(id)) {
      this.save([...this.ids(), id]);
    }
    const count = Number.isInteger(hints) && hints > 0 ? hints : 0;
    this.saveDetails({
      ...this.detailsById(),
      [id]: { date: localIsoDate(this.clock()), hints: count },
    });
  }

  /** « Effacer ma progression » : plus aucun scénario réussi, plus aucun détail. */
  clear(): void {
    this.save([]);
    this.saveDetails({});
  }

  private saveDetails(details: CompletionDetails): void {
    this.detailsById.set(details);
    this.store.write(SCENARIO_DETAILS_STORAGE_KEY, JSON.stringify(details));
  }

  private save(ids: readonly string[]): void {
    this.ids.set(ids);
    this.store.write(SCENARIO_COMPLETIONS_STORAGE_KEY, JSON.stringify(ids));
  }
}
