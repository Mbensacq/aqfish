import { computed, DOCUMENT, effect, inject, Injectable, signal, untracked } from '@angular/core';

import {
  advanceScenario,
  scenarioFacts,
  scenarioStartWorld,
  scenarioView,
  startScenario,
  type ClassroomScenario,
  type ScenarioCompound,
  type ScenarioFacts,
  type ScenarioProgress,
  type ScenarioView,
} from '../../sim/classroom-scenario';
import { classroomScenarioById } from '../../sim/classroom-scenarios';
import { serializeWorld } from '../../sim/save';
import { DEFAULT_SAVE_SETTINGS, type SaveSettings } from '../../sim/save-settings';
import type { World } from '../../sim/world-types';

/** Vitesse de départ d'un scénario : le cycle de l'azote dure des jours de jeu. */
const SCENARIO_SETTINGS: SaveSettings = { ...DEFAULT_SAVE_SETTINGS, speed: 4 };

/** Mesure d'un composé suivi par une consigne, en mg/L. */
export interface ScenarioMeasure {
  readonly compound: ScenarioCompound;
  readonly value: number;
  readonly target: number;
}

/**
 * Ce dont la session a besoin de l'hôte du bac (`AquariumHost` le fournit tel quel) : couper la
 * sauvegarde automatique, installer le bac de départ, lire le bac affiché et ses relevés.
 */
export interface ScenarioHost {
  readonly saves: { suspendAutosave(): void };
  importSave(text: string): boolean;
  readonly world: World | null;
  /** Relevés suivis : chacun change quand le bac avance ou qu'un geste est fait. */
  water(): unknown;
  population(): unknown;
  maintenance(): unknown;
}

/**
 * Session de scénario guidé (#1117, ADR 0214) : lance un scénario sur son bac de départ, suit
 * l'avancement au rythme des relevés du bac, et rend le bac enregistré en quittant.
 *
 * Séparation du bac enregistré : au lancement, le bac en cours est enregistré une dernière fois,
 * puis la sauvegarde automatique est coupée jusqu'au rechargement de la page. Le bac du scénario
 * n'est donc jamais écrit ; « Quitter le scénario » recharge la page, qui relit le bac enregistré.
 */
@Injectable({ providedIn: 'root' })
export class ClassroomScenarioSession {
  private readonly document = inject(DOCUMENT);
  private host: () => ScenarioHost | undefined = () => undefined;
  private readonly scenario = signal<ClassroomScenario | null>(null);
  private readonly progress = signal<ScenarioProgress | null>(null);

  private readonly compounds = signal<ScenarioFacts['compounds'] | null>(null);
  private readonly launches = signal(0);

  /** Nombre de scénarios lancés depuis l'ouverture de la page (l'application referme le wiki). */
  readonly launched = this.launches.asReadonly();

  /** Scénario en cours (`null` : aucun). */
  readonly view = computed<ScenarioView | null>(() => {
    const scenario = this.scenario();
    const progress = this.progress();
    return scenario && progress ? scenarioView(scenario, progress) : null;
  });

  /**
   * Mesure du composé suivi par la consigne en cours, en mg/L, avec son objectif ; `null` si la
   * consigne ne porte pas sur un composé.
   */
  readonly measure = computed<ScenarioMeasure | null>(() => {
    const condition = this.view()?.current?.condition;
    const compounds = this.compounds();
    if (condition?.kind !== 'compound-at-least' || !compounds) {
      return null;
    }
    return {
      compound: condition.compound,
      value: compounds[condition.compound],
      target: condition.mgPerLiter,
    };
  });

  /**
   * Suit l'hôte du bac : à chaque relevé nouveau, avance le scénario en cours. À appeler dans un
   * contexte d'injection (constructeur du composant racine).
   */
  follow(host: () => ScenarioHost | undefined): void {
    this.host = host;
    effect(() => {
      const current = host();
      current?.water();
      current?.population();
      current?.maintenance();
      const world = current?.world;
      if (world) {
        untracked(() => this.refresh(world));
      }
    });
  }

  /**
   * Lance le scénario `id` sur son bac de départ. Renvoie `false`, sans rien changer, si le
   * scénario est inconnu ou si l'hôte refuse le bac (capture, avant le démarrage).
   */
  launch(id: string): boolean {
    const scenario = classroomScenarioById(id);
    const host = this.host();
    if (!scenario || !host) {
      return false;
    }
    const text = serializeWorld(scenarioStartWorld(scenario), SCENARIO_SETTINGS);
    host.saves.suspendAutosave();
    if (!host.importSave(text) || !host.world) {
      return false;
    }
    this.scenario.set(scenario);
    const facts = scenarioFacts(host.world);
    this.progress.set(startScenario(scenario, facts));
    this.compounds.set(facts.compounds);
    this.launches.update((count) => count + 1);
    return true;
  }

  /** Avance le scénario en cours d'après `world` ; sans scénario, ne fait rien. */
  refresh(world: World): void {
    const scenario = this.scenario();
    const progress = this.progress();
    if (!scenario || !progress) {
      return;
    }
    const facts = scenarioFacts(world);
    this.compounds.set(facts.compounds);
    const next = advanceScenario(scenario, progress, facts);
    if (next !== progress) {
      this.progress.set(next);
    }
  }

  /** Quitte le scénario : recharge la page sans paramètres, qui relit le bac enregistré. */
  quit(): void {
    const win = this.document.defaultView;
    win?.location.replace(win.location.pathname);
  }
}
