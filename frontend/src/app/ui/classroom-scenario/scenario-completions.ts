import { DOCUMENT, Injectable, InjectionToken, inject, signal } from '@angular/core';

import { classroomScenarioById } from '../../sim/classroom-scenarios';
import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';

/**
 * Clé des scénarios réussis (#1135), hors de la sauvegarde du bac : l'avancement d'un scénario
 * vit dans la session (ADR 0214), seule la liste des scénarios terminés survit au rechargement.
 */
export const SCENARIO_COMPLETIONS_STORAGE_KEY = 'aqfish.scenarios-reussis.v1';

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
  private readonly ids = signal<readonly string[]>(
    parseCompletions(this.store.read(SCENARIO_COMPLETIONS_STORAGE_KEY)),
  );

  /** Identifiants des scénarios réussis, dans l'ordre où ils l'ont été. */
  readonly done = this.ids.asReadonly();

  /** Le scénario `id` a-t-il déjà été réussi ? */
  has(id: string): boolean {
    return this.ids().includes(id);
  }

  /** Note le scénario `id` comme réussi (sans effet s'il l'est déjà ou s'il est inconnu). */
  markDone(id: string): void {
    if (this.has(id) || classroomScenarioById(id) === undefined) {
      return;
    }
    this.save([...this.ids(), id]);
  }

  /** « Effacer ma progression » : plus aucun scénario réussi. */
  clear(): void {
    this.save([]);
  }

  private save(ids: readonly string[]): void {
    this.ids.set(ids);
    this.store.write(SCENARIO_COMPLETIONS_STORAGE_KEY, JSON.stringify(ids));
  }
}
