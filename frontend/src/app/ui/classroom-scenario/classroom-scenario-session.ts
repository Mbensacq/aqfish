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
import { createDayClock } from '../../sim/daylight';
import { quarantineFacts, type QuarantineView } from '../../sim/quarantine';
import { serializeWorld } from '../../sim/save';
import { startCurve, updateCurve, type ScenarioCurve } from '../../sim/scenario-curve';
import {
  scenarioReport,
  startPeaks,
  updatePeaks,
  type ScenarioPeaks,
  type ScenarioReport,
} from '../../sim/scenario-report';
import { autoHintDue } from '../../sim/scenario-hint';
import { parseScenarioLink, type ScenarioLink } from '../../sim/scenario-link';
import { DEFAULT_SAVE_SETTINGS, type SaveSettings } from '../../sim/save-settings';
import type { World } from '../../sim/world-types';
import { ScenarioCompletions } from './scenario-completions';

/** Vitesse de départ d'un scénario : le cycle de l'azote dure des jours de jeu. */
const SCENARIO_SETTINGS: SaveSettings = { ...DEFAULT_SAVE_SETTINGS, speed: 4 };

/**
 * Réglages du bac de départ de `scenario` : ceux des scénarios, horloge en marche à l'heure de
 * départ demandée (#1276), midi sinon.
 */
function scenarioSettings(scenario: ClassroomScenario): SaveSettings {
  const hour = scenario.start.startHour;
  return hour === undefined
    ? SCENARIO_SETTINGS
    : { ...SCENARIO_SETTINGS, clock: createDayClock(hour) };
}

/** Mesure d'un composé suivi par une consigne, en mg/L. */
export interface ScenarioMeasure {
  readonly compound: ScenarioCompound;
  readonly value: number;
  readonly target: number;
}

/**
 * Ce dont la session a besoin de l'hôte du bac (`AquariumHost` le fournit tel quel) : couper (ou
 * rétablir, si le bac de départ est refusé) la sauvegarde automatique, installer le bac de départ, lire le bac affiché et ses relevés.
 */
export interface ScenarioHost {
  readonly saves: { suspendAutosave(): void; resumeAutosave(): void };
  importSave(text: string): boolean;
  readonly world: World | null;
  /** Relevés suivis : chacun change quand le bac avance ou qu'un geste est fait. */
  water(): unknown;
  population(): unknown;
  maintenance(): unknown;
  /**
   * Bacs de quarantaine de la pièce, vus depuis le bac affiché (#1177) : lus par les consignes de
   * quarantaine. Absent : aucune quarantaine.
   */
  quarantine?(): QuarantineView;
  /**
   * Heure de la journée affichée, dans [0, 24) (`null` avant le démarrage, #1276) : lue par les
   * consignes du repos de nuit. Absente : plein jour.
   */
  readonly hour?: number | null;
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
  private readonly completions = inject(ScenarioCompletions);
  private host: () => ScenarioHost | undefined = () => undefined;
  private readonly scenario = signal<ClassroomScenario | null>(null);
  private readonly progress = signal<ScenarioProgress | null>(null);

  private readonly compounds = signal<ScenarioFacts['compounds'] | null>(null);
  /** Pics relevés depuis le lancement, et temps simulé du dernier relevé (#1134). */
  private readonly peaks = signal<ScenarioPeaks | null>(null);
  /** Courbe de la grandeur suivie par le scénario, depuis le lancement (#1148). */
  private readonly curve = signal<ScenarioCurve | null>(null);
  private readonly lastTime = signal(0);
  /** Temps simulé du dernier progrès : lancement ou consigne cochée (#1180, indice automatique). */
  private readonly progressAt = signal(0);
  /** Indice de la consigne en cours demandé par « Un indice » (#1180) ; oublié au progrès suivant. */
  private readonly hintAsked = signal(false);
  /** Consignes cochées alors que leur indice était affiché, depuis le lancement (#1212). */
  private readonly hintCount = signal(0);
  private readonly launches = signal(0);
  private readonly importedScenario = signal(false);
  /** Scénario demandé par le lien de la page (#1119), lancé dès que le bac est prêt. */
  private pendingLink: string | null = null;
  private readonly unknownLink = signal<string | null>(null);

  /**
   * Identifiant inconnu donné par le lien de la page (#1119), affiché dans le message du panneau
   * jusqu'à sa fermeture ; `null` sinon.
   */
  readonly unknownLinkId = this.unknownLink.asReadonly();

  /**
   * Vrai si le scénario en cours vient d'un fichier (#1194) : ses textes sont affichés tels quels,
   * sans le catalogue des scénarios proposés.
   */
  readonly imported = this.importedScenario.asReadonly();

  /**
   * Indices affichés depuis le lancement (#1212) : une consigne compte si son indice l'était
   * (demandé ou venu de lui-même) au moment où elle a été cochée, ou l'est encore maintenant.
   */
  readonly hintsUsed = computed(() => this.hintCount() + (this.hintShown() ? 1 : 0));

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
    if (
      (condition?.kind !== 'compound-at-least' && condition?.kind !== 'compound-at-most') ||
      !compounds
    ) {
      return null;
    }
    return {
      compound: condition.compound,
      value: compounds[condition.compound],
      target: condition.mgPerLiter,
    };
  });

  /**
   * Indice de la consigne en cours affiché (#1180) : demandé par « Un indice », ou de lui-même après
   * `AUTO_HINT_DELAY_SECONDS` de jeu sans progrès (`sim/scenario-hint.ts`). Faux sans consigne en
   * cours ; chaque consigne cochée le remet à faux.
   */
  readonly hintShown = computed<boolean>(() => {
    if (!this.view()?.current) {
      return false;
    }
    return this.hintAsked() || autoHintDue(this.progressAt(), this.lastTime());
  });

  /**
   * Bilan imprimable du scénario (#1134) : consignes réussies, durée, pics et courbe (#1148) ;
   * `null` sans scénario ou tant qu'une consigne reste à faire.
   */
  readonly report = computed<ScenarioReport | null>(() => {
    const view = this.view();
    const progress = this.progress();
    const peaks = this.peaks();
    const curve = this.curve();
    if (!view || !progress || !peaks || !curve) {
      return null;
    }
    return scenarioReport({ view, progress, peaks, curve, time: this.lastTime() });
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
      current?.quarantine?.();
      const world = current?.world;
      if (world) {
        untracked(() => {
          this.launchPendingLink();
          // Relu après un éventuel lancement : `world` serait le bac d'avant l'import (#1134).
          this.refresh(current.world ?? world);
        });
      }
    });
  }

  /**
   * Lance le scénario `id` sur son bac de départ. Renvoie `false`, sans rien changer, si le
   * scénario est inconnu ou si l'hôte refuse le bac (capture, avant le démarrage) : la sauvegarde
   * automatique, coupée avant l'import, est alors rétablie (#1126), sauf si un scénario est déjà en
   * cours (son bac ne doit jamais être enregistré).
   */
  launch(id: string): boolean {
    const scenario = classroomScenarioById(id);
    return scenario !== undefined && this.start(scenario, false);
  }

  /**
   * Lance `scenario`, importé d'un fichier et déjà validé (`parseScenario`, #1194), comme un
   * scénario proposé : même bac de départ, même séparation du bac enregistré. Il n'est gardé nulle
   * part (rechargement : il disparaît) et sa réussite n'est pas notée dans la progression.
   */
  launchImported(scenario: ClassroomScenario): boolean {
    return this.start(scenario, true);
  }

  private start(scenario: ClassroomScenario, imported: boolean): boolean {
    const host = this.host();
    if (!host) {
      return false;
    }
    const text = serializeWorld(scenarioStartWorld(scenario), scenarioSettings(scenario));
    const running = this.scenario() !== null;
    host.saves.suspendAutosave();
    if (!host.importSave(text)) {
      if (!running) {
        host.saves.resumeAutosave();
      }
      return false;
    }
    if (!host.world) {
      return false;
    }
    this.scenario.set(scenario);
    this.importedScenario.set(imported);
    const facts = scenarioFacts(host.world, undefined, host.hour ?? null);
    this.progress.set(startScenario(scenario, facts));
    this.compounds.set(facts.compounds);
    this.peaks.set(startPeaks(facts));
    this.curve.set(startCurve(scenario, facts));
    this.lastTime.set(facts.time);
    this.markProgress(facts.time);
    this.hintCount.set(0);
    this.launches.update((count) => count + 1);
    this.noteCompletion();
    return true;
  }

  /**
   * Lien de la page (#1119) : `search` (`location.search`) demande-t-il un scénario ? Connu, il
   * sera lancé dès que l'hôte suivi par `follow` aura son bac (la sauvegarde relue au démarrage
   * est enregistrée telle quelle par `launch`, jamais remplacée) ; inconnu, le message du panneau
   * le dit et le bac habituel reste affiché. Renvoie le résultat de l'analyse.
   */
  openFromLink(search: string): ScenarioLink {
    const link = parseScenarioLink(search);
    if (link.kind === 'ok') {
      this.pendingLink = link.scenario.id;
    } else if (link.kind === 'unknown') {
      this.unknownLink.set(link.id);
    }
    return link;
  }

  /** Ferme le message d'identifiant inconnu (#1119). */
  dismissUnknownLink(): void {
    this.unknownLink.set(null);
  }

  /** Lance une fois le scénario demandé par le lien, si l'hôte a son bac. */
  private launchPendingLink(): void {
    const id = this.pendingLink;
    if (id === null) {
      return;
    }
    this.pendingLink = null;
    this.launch(id);
  }

  /** Avance le scénario en cours d'après `world` ; sans scénario, ne fait rien. */
  refresh(world: World): void {
    const scenario = this.scenario();
    const progress = this.progress();
    if (!scenario || !progress) {
      return;
    }
    // Avant le nouveau relevé : l'indice compte s'il était affiché quand la consigne a été faite.
    const hinted = this.hintShown();
    const host = this.host();
    const view = host?.quarantine?.();
    const quarantine = view === undefined ? undefined : quarantineFacts(view);
    const facts = scenarioFacts(world, quarantine, host?.hour ?? null);
    this.compounds.set(facts.compounds);
    this.peaks.update((peaks) => (peaks ? updatePeaks(peaks, facts) : startPeaks(facts)));
    this.curve.update((curve) =>
      curve ? updateCurve(curve, facts, progress.startedAt) : startCurve(scenario, facts),
    );
    this.lastTime.set(facts.time);
    const next = advanceScenario(scenario, progress, facts);
    if (next !== progress) {
      if (hinted) {
        this.hintCount.update((count) => count + 1);
      }
      this.progress.set(next);
      this.markProgress(facts.time);
      this.noteCompletion();
    }
  }

  /** Affiche l'indice de la consigne en cours (« Un indice », #1180) ; sans consigne, rien. */
  showHint(): void {
    if (this.view()?.current) {
      this.hintAsked.set(true);
    }
  }

  /** Note un progrès au temps `time` : l'indice se cache, le délai de l'automatique repart. */
  private markProgress(time: number): void {
    this.progressAt.set(time);
    this.hintAsked.set(false);
  }

  /**
   * Scénario terminé (toutes les consignes faites, même critère que le bilan, #1134) : le note
   * comme réussi sur ce navigateur (#1135), sauf s'il est importé (#1194) : son identifiant,
   * choisi par le fichier, pourrait être celui d'un scénario proposé.
   */
  private noteCompletion(): void {
    const scenario = this.scenario();
    if (scenario && !this.importedScenario() && this.report() !== null) {
      this.completions.markDone(scenario.id, this.hintCount());
    }
  }

  /** Quitte le scénario : recharge la page sans paramètres, qui relit le bac enregistré. */
  quit(): void {
    const win = this.document.defaultView;
    win?.location.replace(win.location.pathname);
  }
}
