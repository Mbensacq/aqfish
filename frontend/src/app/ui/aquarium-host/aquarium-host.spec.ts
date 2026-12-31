import { WATER_HISTORY_INTERVAL_TICKS } from '../../sim/water-history';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { isCaptureReady, resetCaptureReady } from '../../core/capture/capture-ready';
import { RENDER_FILTER_STORAGE_KEY } from '../../core/render-filter/render-filter';
import { FREE_CAMERA_STORAGE_KEY } from '../../core/free-camera-pref/free-camera-pref';
import { REDUCED_MOTION_STORAGE_KEY } from '../../core/reduced-motion/reduced-motion';
import { AmbientSoundState } from '../ambient-sound/ambient-sound-state';
import { ReducedMotionState } from '../reduced-motion/reduced-motion-state';
import {
  LEGACY_SAVE_STORAGE_KEY,
  SAVE_STORAGE_KEY,
  type SaveStorage,
} from '../../core/save-storage/save-storage';
import { createDayClock, type DayClock } from '../../sim/daylight';
import { parseSaveWorlds, serializeRoom } from '../../sim/room-save';
import { createRoom } from '../../sim/room-state';
import { DEFAULT_SAVE_SETTINGS, serializeWorld } from '../../sim/save';
import { DEFAULT_ROOM } from '../../sim/room';
import type { AquariumRenderer, AquariumView } from '../../render/aquarium-view';
import { OVERCAST_FADE_SECONDS, RAIN_OVERCAST_BRIGHTNESS } from '../../render/overcast';
import {
  PHOTO_FAILED_MESSAGE,
  PHOTO_NOTICE_MS,
  sideBySidePhotos,
} from '../../render/photo-capture';
import { DASHBOARD_COLORS } from '../dashboard-frame/dashboard-frame';
import { MAX_STEPS_PER_FRAME } from '../../sim/constants';
import { DEFAULT_SIM_SPEED } from '../../sim/sim-speed';
import {
  AXOLOTL,
  CHIRURGIEN,
  CLOWN,
  CORYDORA,
  GRENOUILLE,
  GUPPY,
  KOI,
  NEON,
  TRITON,
  GOURAMI,
  KUHLI,
  RASBORA,
  TETRA,
  PLATY,
  DANIO,
  ANCISTRUS,
  OTOCINCLUS,
  BRAISE,
  MOLLY,
  MIEL,
  BLENNIE,
  CHROMIS,
  CREVETTE,
  GOBIE,
  GRAMMA,
  XIPHO,
  CERISE,
  NERITINE,
  ROUGE,
  NUAGE,
} from '../../sim/species';
import { expiryAge, FOOD_PER_DROP } from '../../sim/food';
import { capTotalPopulation, setPopulation, type PopulationCounts } from '../../sim/population';
import { environmentById } from '../../sim/environment';
import { populationOf } from '../../sim/tank-capacity';
import { capacityLimits, tankCapacity } from '../../sim/tank-capacity-limits';
import { ROOM_ANIMAL_CAP } from '../../sim/room-limits';
import {
  advance,
  advanceToWithFeedings,
  changeWorldWater,
  createDefaultWorld,
  setWorldHeater,
  worldAlgaePatches,
} from '../../sim/world';
import { freshWater } from '../../sim/water';
import { phBands } from '../../sim/water-ph';
import { sampleWater } from '../../sim/water-quality';
import { MAX_DECOR_SCALE, MIN_DECOR_SCALE, withElevation, type DecorItem } from '../../sim/decor';
import { TROPICAL_DECOR } from '../../sim/tropical-decor';
import {
  DECOR_ROTATION_STEP,
  DECOR_SCALE_STEP,
  decorFootprint,
  decorItemsOverlap,
} from '../../sim/decor-edit';
import { DEFAULT_TANK } from '../../sim/tank';
import { initDecorPhysics } from '../../core/decor-physics/decor-physics';
import {
  applyCaptureFurniture,
  applyCaptureWoods,
  applyPopulation,
  AQUARIUM_RENDERER_FACTORY,
  AquariumHost,
  DECOR_PHYSICS_LOADER,
  AUTOSAVE_INTERVAL_MS,
  SAVE_FILE_NAME,
  SAVE_STORAGE,
  WATER_READOUT_TICKS,
  formatPopulation,
  initialDayClock,
} from './aquarium-host';
import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { ROOM_LAYOUT_MESSAGE_KEYS, supportPlaceLabel } from './room-layout-controller';
import {
  CAMERA_ATTRIBUTE,
  CAMERA_TARGET_ATTRIBUTE,
  DECOR_ATTRIBUTE,
  DECOR_COUNT_ATTRIBUTE,
  DECOR_PHYSICS_ATTRIBUTE,
  DECOR_SELECTION_ATTRIBUTE,
  EDITING_ATTRIBUTE,
  ENVIRONMENT_ATTRIBUTE,
  FILTER_ATTRIBUTE,
  FOOD_ATTRIBUTE,
  FOOD_STYLE_ATTRIBUTE,
  FREE_CAMERA_ATTRIBUTE,
  HOUR_ATTRIBUTE,
  HOUR_FROZEN_ATTRIBUTE,
  PH_ATTRIBUTE,
  POPULATION_ATTRIBUTE,
  RAIN_ATTRIBUTE,
  REDUCED_MOTION_ATTRIBUTE,
  ROOM_ATTRIBUTE,
  ROOM_COUNT_ATTRIBUTE,
  ROOM_SELECTION_ATTRIBUTE,
  ROOM_SUPPORTS_ATTRIBUTE,
  ROOM_TANKS_ATTRIBUTE,
  SAVE_ATTRIBUTE,
  SEED_ATTRIBUTE,
  SELECTED_TANK_ATTRIBUTE,
  SPEED_ATTRIBUTE,
  TANK_ATTRIBUTE,
  TICK_ATTRIBUTE,
  WALLPAPER_ATTRIBUTE,
  WALLPAPER_PAUSED_ATTRIBUTE,
  WATER_ATTRIBUTE,
} from './aquarium-attributes';
import { COMPARISON_BACKGROUND } from '../care-session/care-session-controller';
import type { JournalLine } from '../../sim/journal';
import { frenchJournalText } from '../../sim/journal-text';

/**
 * Lignes sans leur texte décrit (#1054), après avoir vérifié que chacune le compose en français
 * mot pour mot : les comparaisons d'objets ci-dessous restent celles d'avant la traduction.
 */
function plainLines(lines: readonly JournalLine[]): Omit<JournalLine, 'texts'>[] {
  return lines.map(({ texts, ...line }) => {
    expect(frenchJournalText(texts)).toBe(line.text);
    return line;
  });
}

/** Traduction française, sans service : le catalogue de référence (#1038). */
const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);

/** Message français de chaque refus du catalogue « Bacs et meubles ». */
const ROOM_LAYOUT_MESSAGES = Object.fromEntries(
  Object.entries(ROOM_LAYOUT_MESSAGE_KEYS).map(([reason, key]) => [reason, FR[key]]),
) as Record<keyof typeof ROOM_LAYOUT_MESSAGE_KEYS, string>;

/** Double du renderer WebGL (jsdom n'a pas WebGL). */
class FakeRenderer implements AquariumRenderer {
  readonly canvas: HTMLCanvasElement;
  pixelRatio = 0;
  size: [number, number] = [0, 0];
  renders = 0;
  disposed = false;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }
  setPixelRatio(ratio: number): void {
    this.pixelRatio = ratio;
  }
  setSize(width: number, height: number): void {
    this.size = [width, height];
  }
  /** Cible courante : la scène va dans la cible basse résolution, l'image à l'écran (`null`). */
  target: unknown = null;
  setRenderTarget(target: unknown): void {
    this.target = target;
  }
  /** Ne compte que les images affichées (rendu à l'écran, après la passe palette). */
  render(): void {
    if (this.target === null) {
      this.renders++;
    }
  }
  dispose(): void {
    this.disposed = true;
  }
}

/** Stockage en mémoire (sauvegarde automatique, #70), avec quota optionnel et compteurs. */
class MemoryStorage implements SaveStorage {
  readonly data = new Map<string, string>();
  reads = 0;
  writes = 0;
  constructor(private readonly quota = Number.POSITIVE_INFINITY) {}
  getItem(key: string): string | null {
    this.reads++;
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.writes++;
    if (value.length > this.quota) {
      throw new DOMException('quota', 'QuotaExceededError');
    }
    this.data.set(key, value);
  }
}

/** File d'attente manuelle pour `requestAnimationFrame`. */
class FrameQueue {
  private nextId = 1;
  readonly pending = new Map<number, FrameRequestCallback>();
  request = (callback: FrameRequestCallback): number => {
    const id = this.nextId++;
    this.pending.set(id, callback);
    return id;
  };
  cancel = (id: number): void => {
    this.pending.delete(id);
  };
  /** Exécute les rappels en attente (une « image ») avec l'horodatage donné, en ms. */
  flush(timestamp = 0): void {
    const callbacks = [...this.pending.values()];
    this.pending.clear();
    callbacks.forEach((cb) => cb(timestamp));
  }
}

describe('AquariumHost', () => {
  let renderers: FakeRenderer[];
  let frames: FrameQueue;
  let fixture: ComponentFixture<AquariumHost>;
  /** Stockage de la sauvegarde automatique (#70), neuf pour chaque test. */
  let saveStorage: SaveStorage | null;

  function setCanvasSize(width: number, height: number): void {
    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: width });
    Object.defineProperty(canvas, 'clientHeight', { configurable: true, value: height });
  }

  function setSearch(search: string): void {
    window.history.replaceState(null, '', `/${search}`);
  }

  async function create(search = ''): Promise<void> {
    setSearch(search);
    fixture = TestBed.createComponent(AquariumHost);
    await fixture.whenStable();
  }

  beforeEach(() => {
    resetCaptureReady();
    renderers = [];
    frames = new FrameQueue();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(frames.request);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(frames.cancel);
    saveStorage = new MemoryStorage();
    TestBed.configureTestingModule({
      imports: [AquariumHost],
      providers: [
        { provide: SAVE_STORAGE, useFactory: () => saveStorage },
        {
          provide: AQUARIUM_RENDERER_FACTORY,
          useValue: (canvas: HTMLCanvasElement) => {
            const renderer = new FakeRenderer(canvas);
            renderers.push(renderer);
            return renderer;
          },
        },
        // Moteur de chute (#170) : jamais chargé, sauf dans les tests qui le remplacent.
        { provide: DECOR_PHYSICS_LOADER, useValue: () => new Promise<never>(() => undefined) },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetCaptureReady();
    setSearch('');
    window.localStorage.removeItem(RENDER_FILTER_STORAGE_KEY);
    window.localStorage.removeItem(FREE_CAMERA_STORAGE_KEY);
  });

  it('crée un renderer sur son canvas', async () => {
    await create();
    expect(renderers).toHaveLength(1);
    expect(renderers[0].canvas).toBe(fixture.nativeElement.querySelector('canvas'));
  });

  it("n'est pas prêt tant qu'aucune image n'a été rendue (taille nulle)", async () => {
    await create();
    setCanvasSize(0, 0);
    frames.flush();
    frames.flush();
    expect(renderers[0].renders).toBe(0);
    expect(isCaptureReady()).toBe(false);
    expect(frames.pending.size).toBe(1); // réessaie à l'image suivante
  });

  it('signale « prêt » après la première image complète, pas avant', async () => {
    await create();
    expect(isCaptureReady()).toBe(false);
    setCanvasSize(800, 600);
    frames.flush();
    expect(renderers[0].renders).toBe(1);
    expect(renderers[0].size).toEqual([800, 600]);
    expect(isCaptureReady()).toBe(false);
    frames.flush();
    expect(isCaptureReady()).toBe(true);
  });

  it('boucle en continu hors mode capture et suit le redimensionnement', async () => {
    await create();
    setCanvasSize(800, 600);
    frames.flush();
    frames.flush();
    setCanvasSize(400, 300);
    frames.flush();
    expect(renderers[0].renders).toBe(3);
    expect(renderers[0].size).toEqual([400, 300]);
  });

  it('expose la position de la caméra', async () => {
    await create();
    setCanvasSize(800, 600);
    frames.flush();
    const value = (fixture.nativeElement as HTMLElement).getAttribute(CAMERA_ATTRIBUTE);
    expect(value).toMatch(/^-?\d+\.\d{3},-?\d+\.\d{3},-?\d+\.\d{3}$/);
  });

  it('expose la cible de la caméra (centre du bac sur un préréglage)', async () => {
    await create('?camera=front');
    setCanvasSize(800, 600);
    frames.flush();
    const target = (fixture.nativeElement as HTMLElement).getAttribute(CAMERA_TARGET_ATTRIBUTE);
    const [x, y, z] = target!.split(',').map(Number);
    expect(x).toBeCloseTo(0, 3);
    expect(y).toBeGreaterThan(0);
    expect(z).toBeCloseTo(0, 3);
  });

  it('en mode capture : pixel ratio 1, image figée, nouveau rendu au redimensionnement', async () => {
    vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(2);
    await create('?capture=1&camera=top');
    expect(renderers[0].pixelRatio).toBe(1);
    setCanvasSize(800, 600);
    frames.flush();
    frames.flush();
    frames.flush();
    expect(renderers[0].renders).toBe(1);
    expect(isCaptureReady()).toBe(true);

    setCanvasSize(640, 480);
    window.dispatchEvent(new Event('resize'));
    frames.flush();
    expect(renderers[0].renders).toBe(2);
    expect(renderers[0].size).toEqual([640, 480]);
  });

  it('caméra « top » au-dessus du bac en mode capture', async () => {
    await create('?capture=1&camera=top');
    setCanvasSize(800, 600);
    frames.flush();
    const [, y] = (fixture.nativeElement as HTMLElement)
      .getAttribute(CAMERA_ATTRIBUTE)!
      .split(',')
      .map(Number);
    expect(y).toBeGreaterThan(0.6);
  });

  describe('préréglages (goToPreset)', () => {
    const camera = () =>
      (fixture.nativeElement as HTMLElement).getAttribute(CAMERA_ATTRIBUTE)!.split(',').map(Number);

    it('transition courte vers le préréglage, avancée par les images', async () => {
      await create('?camera=front');
      setCanvasSize(800, 600);
      frames.flush(0);
      const start = camera();
      (fixture.componentInstance as AquariumHost).goToPreset('top');
      // Le départ ne bouge pas la caméra ; la transition avance image par image.
      expect(camera()).toEqual(start);
      frames.flush(200);
      const mid = camera();
      expect(mid).not.toEqual(start);
      expect(mid[1]).toBeLessThan(1.5);
      frames.flush(1000); // au-delà de la durée : arrivée
      const end = camera();
      expect(end[0]).toBeCloseTo(0, 3);
      expect(end[1]).toBeGreaterThan(mid[1]);
      // Arrivé : plus de mouvement aux images suivantes.
      frames.flush(1500);
      expect(camera()).toEqual(end);
    });

    it('en mode capture : placement instantané, nouvelle image rendue', async () => {
      await create('?capture=1&camera=front');
      setCanvasSize(800, 600);
      frames.flush();
      frames.flush();
      const renders = renderers[0].renders;
      (fixture.componentInstance as AquariumHost).goToPreset('top');
      expect(camera()[1]).toBeGreaterThan(0.6);
      expect(camera()[0]).toBeCloseTo(0, 3);
      frames.flush();
      expect(renderers[0].renders).toBe(renders + 1);
    });

    it('mouvements réduits (#406) : saut direct sur le préréglage, sans transition', async () => {
      await create('?camera=front');
      setCanvasSize(800, 600);
      frames.flush(0);
      const element = fixture.nativeElement as HTMLElement;
      expect(element.getAttribute(REDUCED_MOTION_ATTRIBUTE)).toBe('false');
      TestBed.inject(ReducedMotionState).setReduced(true);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(element.getAttribute(REDUCED_MOTION_ATTRIBUTE)).toBe('true');
      (fixture.componentInstance as AquariumHost).goToPreset('top');
      // Arrivé tout de suite, avant toute image.
      expect(camera()[0]).toBeCloseTo(0, 3);
      expect(camera()[1]).toBeGreaterThan(0.6);
      localStorage.removeItem(REDUCED_MOTION_STORAGE_KEY);
    });

    it('capture : le choix mémorisé est ignoré (images reproductibles, #406)', async () => {
      localStorage.setItem(REDUCED_MOTION_STORAGE_KEY, 'reduits');
      try {
        await create('?capture=1&camera=front');
        setCanvasSize(800, 600);
        frames.flush();
        const element = fixture.nativeElement as HTMLElement;
        expect(element.getAttribute(REDUCED_MOTION_ATTRIBUTE)).toBe('false');
      } finally {
        localStorage.removeItem(REDUCED_MOTION_STORAGE_KEY);
      }
    });

    it('préréglage actif : celui de l’URL, puis celui choisi, null après un geste (#23)', async () => {
      await create('?camera=front');
      setCanvasSize(800, 600);
      frames.flush(0);
      const host = fixture.componentInstance as AquariumHost;
      expect(host.activePreset()).toBe('front');
      host.goToPreset('side');
      // Actif dès le choix, pendant la transition.
      expect(host.activePreset()).toBe('side');
      frames.flush(1000);
      expect(host.activePreset()).toBe('side');
      // OrbitControls émet « start » au début d'un geste (molette ici).
      const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, cancelable: true }));
      expect(host.activePreset()).toBeNull();
      // Les images suivantes ne le rétablissent pas ; un nouveau choix, si.
      frames.flush(1100);
      expect(host.activePreset()).toBeNull();
      host.goToPreset('top');
      expect(host.activePreset()).toBe('top');
    });

    it('plus d’effet des gestes après la destruction (#23)', async () => {
      await create('?camera=front');
      const host = fixture.componentInstance as AquariumHost;
      const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
      fixture.destroy();
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, cancelable: true }));
      expect(host.activePreset()).toBe('front');
    });

    it('sans effet avant le démarrage ou après la destruction', async () => {
      await create();
      fixture.destroy();
      expect(() => (fixture.componentInstance as AquariumHost).goToPreset('top')).not.toThrow();
      expect(frames.pending.size).toBe(0);
    });
  });

  it('utilise le devicePixelRatio de la fenêtre hors mode capture', async () => {
    vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(2);
    await create();
    expect(renderers[0].pixelRatio).toBe(2);
  });

  describe('simulation', () => {
    function host(): AquariumHost {
      return fixture.componentInstance;
    }

    it('crée le monde par défaut (néons compris) avec la graine de l’URL', async () => {
      await create('?seed=7');
      expect(host().world).toEqual(createDefaultWorld(7));
      expect(host().world?.entities.length).toBe(
        NEON.defaultPopulation + GUPPY.defaultPopulation + CORYDORA.defaultPopulation,
      );
    });

    it('en mode capture : avance jusqu’à time par pas fixes avant le premier rendu', async () => {
      await create('?capture=1&seed=42&time=30');
      // Monde avancé avant toute image : 30 s ⇒ round(30 / (1/60)) = 1800 pas.
      expect(renderers[0].renders).toBe(0);
      expect(host().world?.tick).toBe(1800);
      expect(host().world?.seed).toBe(42);
    }, 15_000); // 30 s simulées avant l'assertion (#611, docs/PIEGES.md « Test de performance »)

    it('en mode capture : le monde reste figé quel que soit le temps réel', async () => {
      await create('?capture=1&time=1');
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(5000);
      window.dispatchEvent(new Event('resize'));
      frames.flush(10000);
      expect(host().world?.tick).toBe(60);
      expect(isCaptureReady()).toBe(true);
    });

    it('hors capture : ignore time et avance en temps réel par pas fixes', async () => {
      await create('?time=30');
      setCanvasSize(800, 600);
      expect(host().world?.tick).toBe(0);
      frames.flush(1000); // première image : référence, aucun pas
      expect(host().world?.tick).toBe(0);
      for (let i = 1; i <= 60; i++) {
        frames.flush(1000 + (i * 1000) / 60);
      }
      expect(host().world?.tick).toBe(60);
      expect(host().interpolationAlpha).toBeGreaterThanOrEqual(0);
      expect(host().interpolationAlpha).toBeLessThan(1);
    });

    it('hors capture : vitesse=0 laisse le monde à t = 0 quel que soit le temps réel (#232)', async () => {
      await create('?seed=42&vitesse=0');
      const el = fixture.nativeElement as HTMLElement;
      expect(host().speed()).toBe(0);
      expect(el.getAttribute(SPEED_ATTRIBUTE)).toBe('0');
      setCanvasSize(800, 600);
      frames.flush(0);
      for (let i = 1; i <= 120; i++) {
        frames.flush((i * 1000) / 60);
      }
      frames.flush(60_000);
      expect(host().world?.tick).toBe(0);
      expect(el.getAttribute(TICK_ATTRIBUTE)).toBe('0');
      expect(host().interpolationAlpha).toBe(0);
      // Le curseur reste utilisable : la simulation repart.
      host().setSpeed(1);
      for (let i = 1; i <= 30; i++) {
        frames.flush(60_000 + (i * 1000) / 60);
      }
      expect(host().world?.tick).toBe(30);
    });

    it('hors capture : vitesse= hors des vitesses proposées ignorée (#232)', async () => {
      for (const search of ['?vitesse=3', '?vitesse=x', '?vitesse=-1']) {
        await create(search);
        expect(host().speed()).toBe(DEFAULT_SIM_SPEED);
      }
    });

    it('en capture : vitesse= sans effet, le monde va jusqu’à time (#232)', async () => {
      await create('?capture=1&seed=42&time=1&vitesse=0');
      expect(host().world?.tick).toBe(60);
      expect(host().speed()).toBe(DEFAULT_SIM_SPEED);
    });

    it('hors capture : plafonne les pas après une longue pause (onglet masqué)', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(60_000);
      expect(host().world?.tick).toBe(MAX_STEPS_PER_FRAME);
    });

    it('expose la graine et le tick dans le DOM (data-aqfish-seed, data-aqfish-tick)', async () => {
      await create('?capture=1&seed=42&time=30');
      const el = fixture.nativeElement as HTMLElement;
      expect(el.getAttribute(SEED_ATTRIBUTE)).toBe('42');
      expect(el.getAttribute(TICK_ATTRIBUTE)).toBe('1800');
    }, 15_000); // 30 s simulées avant l'assertion (#611)

    it('hors capture : le tick exposé suit le monde', async () => {
      await create('?seed=5');
      const el = fixture.nativeElement as HTMLElement;
      setCanvasSize(800, 600);
      expect(el.getAttribute(TICK_ATTRIBUTE)).toBe('0');
      frames.flush(0);
      for (let i = 1; i <= 30; i++) {
        frames.flush((i * 1000) / 60);
      }
      expect(el.getAttribute(TICK_ATTRIBUTE)).toBe(String(host().world?.tick));
      expect(host().world?.tick).toBe(30);
    });

    it('hors capture : avance le monde en place et réutilise le même rappel rAF', async () => {
      const raf = vi.mocked(window.requestAnimationFrame);
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      const world = host().world;
      const entities = world?.entities;
      raf.mockClear();
      for (let i = 1; i <= 10; i++) {
        frames.flush((i * 1000) / 60);
      }
      // Même objet monde (aucune copie par image), tick avancé.
      expect(host().world).toBe(world);
      expect(host().world?.entities).toBe(entities);
      expect(world?.tick).toBe(10);
      // Une demande d'image par image, toujours avec le même rappel (créé une seule fois).
      expect(raf).toHaveBeenCalledTimes(10);
      expect(new Set(raf.mock.calls.map(([cb]) => cb)).size).toBe(1);
    });

    it('libère le monde à la destruction', async () => {
      await create();
      fixture.destroy();
      expect(host().world).toBeNull();
    });
  });

  describe('historique de l’eau (#511)', () => {
    const host = (): AquariumHost => fixture.componentInstance;

    /** Fait tourner l'application jusqu'au pas `tick` au moins. */
    function runTo(tick: number): void {
      setCanvasSize(640, 480);
      for (let now = 0; (host().world?.tick ?? 0) < tick && now < 60_000; now += 20) {
        frames.flush(now);
      }
    }

    it('relève aux frontières, hors du monde ; la sauvegarde l’écrit', async () => {
      await create('?seed=42');
      const world = host().world!;
      runTo(WATER_HISTORY_INTERVAL_TICKS + 1);
      expect(host().world).toBe(world);
      expect(world.waterHistory).toBeUndefined();

      host().saveNow();
      const saved = JSON.parse(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.tanks[0].world.waterHistory.samples).toHaveLength(5);
      expect(saved.tanks[0].world.waterHistory.lastSlot).toBe(1);
    }, 30_000);

    it('changement d’eau : marqué dans la vue publiée', async () => {
      await create('?seed=42&vitesse=0');
      setCanvasSize(640, 480);
      frames.flush(0);
      host().settingsCtl.changeWater();
      expect(host().waterHistory()?.marks).toEqual([0]);
    });

    it('en capture : aucun historique', async () => {
      await create('?capture=1&seed=42&time=1');
      setCanvasSize(640, 480);
      frames.flush(0);
      expect(host().waterHistory()).toBeNull();
      expect(host().world?.waterHistory).toBeUndefined();
    });
  });

  describe('journal du bac (#581)', () => {
    const host = (): AquariumHost => fixture.componentInstance;

    it('changement d’eau et traitement écrits, hors du monde jusqu’à la sauvegarde', async () => {
      await create('?seed=42&points-blancs=1&vitesse=0');
      setCanvasSize(640, 480);
      frames.flush(0);
      // Premier regard sur un bac déjà malade : rien d'écrit.
      expect(host().journal()).toEqual([]);
      const before = JSON.stringify(host().world);
      (host() as unknown as { refreshWater: () => void }).refreshWater();
      expect(JSON.stringify(host().world)).toBe(before);
      host().settingsCtl.changeWater();
      host().waterCare.treat('medicament');
      host().waterCare.treat('medicament'); // refusé : rien de plus.
      expect(
        host()
          .journal()
          .map((line) => line.kind),
      ).toEqual(['traitement', 'changementEau']);
      const saved = JSON.parse(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.tanks[0].world.journal.entries).toEqual([
        { time: 0, kind: 'changementEau' },
        { time: 0, kind: 'traitement', detail: 'medicament' },
      ]);
    });

    it('maladie déclarée observée au relevé suivant', async () => {
      await create('?seed=42&vitesse=0');
      setCanvasSize(640, 480);
      frames.flush(0);
      const world = host().world! as unknown as { entities: Record<string, unknown>[] };
      world.entities[0] = { ...world.entities[0], ich: 1 };
      (host() as unknown as { refreshWater: () => void }).refreshWater();
      expect(plainLines(host().journal())).toEqual([
        {
          kind: 'maladie',
          group: 'sante',
          day: 1,
          text: 'Maladie déclarée : points blancs (1 animal)',
        },
      ]);
    });

    it('reproduction et entretien (#655) : taille regroupée, séance faite notée, sautée non', async () => {
      await create('?seed=42&vitesse=0');
      const kinds = () =>
        host()
          .journal()
          .map((line) => line.kind);
      // Séance entièrement sautée : rien au journal.
      host().care.open();
      for (let i = 0; i < 5; i++) {
        host().care.skipStep();
      }
      expect(host().careSession()?.step).toBe('bilan');
      host().care.close();
      expect(kinds()).toEqual([]);
      // Taille hors séance puis dans une séance : une ligne qui compte les coupes du jour.
      const decor = host().world!.decor;
      const tall = decor
        .map((d, i) => (d.kind === 'plant' && d.form === 'tall' ? i : -1))
        .filter((i) => i >= 0);
      const world = host().world! as { water: object };
      world.water = {
        ...world.water,
        plantGrowth: Object.fromEntries(tall.map((i) => [String(decor[i].seed), 9.5])),
      };
      expect(host().prunePlant(tall[0]!)).toBe(true);
      expect(plainLines(host().journal())).toEqual([
        {
          kind: 'taille',
          group: 'entretien',
          day: 1,
          text: 'Taille des plantes (1 coupe)',
        },
      ]);
      host().care.open();
      for (let i = 0; i < 4; i++) {
        host().care.skipStep();
      }
      expect(host().care.cutPlant(tall[1] ?? tall[0]!)).toBe(true);
      host().care.completeStep();
      expect(host().careSession()?.step).toBe('bilan');
      expect(kinds()).toEqual(['seance', 'taille']);
      expect(host().journal()[1]!.text).toBe('Taille des plantes (2 coupes)');
      // Le bilan relu ou la séance refermée n'écrivent pas une seconde séance.
      host().care.completeStep();
      host().care.close();
      expect(kinds()).toEqual(['seance', 'taille']);
    });

    it('en capture : aucun journal', async () => {
      await create('?capture=1&seed=42&time=1');
      setCanvasSize(640, 480);
      frames.flush(0);
      expect(host().journal()).toEqual([]);
      expect(host().world?.journal).toBeUndefined();
    });
  });

  describe('parcours « Mon premier aquarium » (#512)', () => {
    const host = (): AquariumHost => fixture.componentInstance;

    it('valide le poisson déjà là, reste hors du monde ; la sauvegarde l’écrit une fois avancé', async () => {
      await create('?seed=42');
      setCanvasSize(640, 480);
      for (let now = 0; (host().world?.tick ?? 0) < 40 && now < 10_000; now += 20) {
        frames.flush(now);
      }
      expect(host().firstTankPath()?.doneCount).toBe(1);
      expect(host().firstTankPath()?.current?.id).toBe('cycle');
      expect(host().world?.firstTankPath).toBeUndefined();

      window.dispatchEvent(new Event('pagehide'));
      const saved = JSON.parse(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.tanks[0].world.firstTankPath.done).toEqual(['first-fish']);
    }, 30_000);

    it('à monde figé : le bac reste identique, gestes validés aussitôt', async () => {
      await create('?seed=42&vitesse=0');
      setCanvasSize(640, 480);
      frames.flush(0);
      host().feedAtCenter();
      host().settingsCtl.changeWater();
      expect(host().firstTankPath()?.doneCount).toBe(3);
      host().saveNow();
      expect(host().world?.firstTankPath).toBeUndefined();
    });

    it('rien en capture', async () => {
      await create('?capture=1&seed=42&time=1');
      setCanvasSize(640, 480);
      frames.flush(0);
      expect(host().firstTankPath()).toBeNull();
    });

    it('rien pour le récif', async () => {
      await create('?seed=42&environnement=recif&vitesse=0');
      setCanvasSize(640, 480);
      frames.flush(0);
      expect(host().firstTankPath()).toBeNull();
    });
  });

  describe('nourriture (#67)', () => {
    function host(): AquariumHost {
      return fixture.componentInstance;
    }
    const exposedFood = () => fixture.nativeElement.getAttribute(FOOD_ATTRIBUTE);

    it('feed et feedAtCenter déposent des granulés, exposés dans data-aqfish-food', async () => {
      await create('?seed=3');
      expect(exposedFood()).toBe('0');
      host().feed(0.2, 0.1);
      expect(host().world?.food.length).toBe(FOOD_PER_DROP);
      expect(exposedFood()).toBe(String(FOOD_PER_DROP));
      host().feedAtCenter();
      expect(exposedFood()).toBe(String(2 * FOOD_PER_DROP));
      expect(host().world?.food.at(-1)?.x).toBeCloseTo(0, 1);
    });

    it('point hors du bac ou non fini : ignoré', async () => {
      await create();
      host().feed(3, 0);
      host().feed(Number.NaN, 0);
      expect(host().world?.food).toEqual([]);
      expect(exposedFood()).toBe('0');
    });

    it('le nombre exposé suit la disparition des granulés', async () => {
      await create();
      setCanvasSize(800, 600);
      host().feedAtCenter();
      frames.flush(0);
      // Granulés amenés juste avant leur disparition (sans simuler une minute image par image).
      for (const pellet of host().world!.food) {
        (pellet as { age: number }).age = expiryAge(pellet) - 0.001;
      }
      frames.flush(100);
      expect(host().world?.food).toEqual([]);
      expect(exposedFood()).toBe('0');
    });

    it('en capture : feed est sans effet ; nourrir= dépose au temps demandé', async () => {
      await create('?capture=1&seed=42&time=4&nourrir=1,2:0.1:0.1');
      const expected = advanceToWithFeedings(createDefaultWorld(42), 4, [
        { time: 1, x: 0, z: 0 },
        { time: 2, x: 0.1, z: 0.1 },
      ]);
      expect(host().world).toEqual(expected);
      expect(exposedFood()).toBe(String(2 * FOOD_PER_DROP));
      host().feed(0, 0);
      expect(host().world?.food.length).toBe(2 * FOOD_PER_DROP);
    });

    it('sans effet avant le démarrage', () => {
      const instance = TestBed.createComponent(AquariumHost).componentInstance;
      expect(() => instance.feedAtCenter()).not.toThrow();
      expect(instance.world).toBeNull();
    });
  });

  describe('heure de la journée (#51)', () => {
    const host = () => fixture.componentInstance;
    const attr = (name: string) => (fixture.nativeElement as HTMLElement).getAttribute(name);
    /** Avance de `seconds` secondes réelles, image par image à 60 Hz, depuis `from` ms. */
    function run(seconds: number, from = 0): number {
      const frames60 = Math.round(seconds * 60);
      for (let i = 1; i <= frames60; i++) {
        frames.flush(from + (i * 1000) / 60);
      }
      return from + seconds * 1000;
    }

    it('initialDayClock : heure= figée, sinon midi figé en capture, midi en marche hors capture', () => {
      expect(initialDayClock(6.5, false)).toEqual({
        startHour: 6.5,
        dayLengthSeconds: 1200,
        frozen: true,
      });
      expect(initialDayClock(null, true)).toEqual({
        startHour: 12,
        dayLengthSeconds: 1200,
        frozen: true,
      });
      expect(initialDayClock(null, false).frozen).toBe(false);
      expect(initialDayClock(null, false).startHour).toBe(12);
    });

    it('en capture, sans heure= : midi, même après time=90 (heure figée)', async () => {
      await create('?capture=1&time=90');
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(host().hour).toBe(12);
      expect(attr(HOUR_ATTRIBUTE)).toBe('12.00');
      expect(attr(HOUR_FROZEN_ATTRIBUTE)).toBe('true');
    }, 30_000); // 90 s simulées : 5,26 s vues en CI contre 5 s par défaut (#611)

    it('heure= fige l’heure, hors capture comme en capture ; valeur invalide ignorée', async () => {
      await create('?heure=21.5');
      setCanvasSize(800, 600);
      frames.flush(0);
      run(3);
      expect(host().hour).toBe(21.5);
      expect(attr(HOUR_ATTRIBUTE)).toBe('21.50');
      fixture.destroy();
      await create('?capture=1&heure=abc');
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(host().hour).toBe(12);
    });

    // Simulation courte (≤ 9 s simulées par test) : chaque pas fait nager tout le monde par
    // défaut, et jsdom sur la CI est lent (docs/PIEGES.md, « Test de performance »).
    it('hors capture : l’heure avance avec le monde par pas fixes (7,5 s ⇒ 12,15 h)', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(attr(HOUR_FROZEN_ATTRIBUTE)).toBe('false');
      run(7.5);
      expect(host().world?.tick).toBe(450);
      // Journée de 1 200 s : 7,5 s = 0,15 h.
      expect(host().hour).toBeCloseTo(12.15, 2);
      expect(Number(attr(HOUR_ATTRIBUTE))).toBeCloseTo(12.15, 2);
    }, 15_000);

    it('la touche H (toggleClock) fige puis remet en marche l’heure, sans saut', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      let now = run(3);
      host().toggleClock();
      expect(attr(HOUR_FROZEN_ATTRIBUTE)).toBe('true');
      const frozenHour = host().hour!;
      expect(frozenHour).toBeCloseTo(12.06, 2);
      now = run(3, now);
      expect(host().hour).toBe(frozenHour);
      host().toggleClock();
      expect(attr(HOUR_FROZEN_ATTRIBUTE)).toBe('false');
      expect(host().hour).toBeCloseTo(frozenHour, 9);
      run(3, now);
      expect(host().hour).toBeCloseTo(frozenHour + 0.06, 2);
    }, 15_000);

    it('freezeClockAt (touches J et N, #75) : fige à midi ou minuit, puis H reprend sans saut', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      let now = run(1);
      expect(attr(HOUR_FROZEN_ATTRIBUTE)).toBe('false');
      host().freezeClockAt(0);
      expect(attr(HOUR_FROZEN_ATTRIBUTE)).toBe('true');
      now = run(1, now);
      expect(host().hour).toBe(0);
      expect(attr(HOUR_ATTRIBUTE)).toBe('0.00');
      // Déjà figée : on peut passer directement au plein jour.
      host().freezeClockAt(12);
      now = run(1, now);
      expect(host().hour).toBe(12);
      expect(attr(HOUR_ATTRIBUTE)).toBe('12.00');
      // Valeur non finie ignorée.
      host().freezeClockAt(Number.NaN);
      expect(host().hour).toBe(12);
      host().toggleClock();
      expect(attr(HOUR_FROZEN_ATTRIBUTE)).toBe('false');
      expect(host().hour).toBeCloseTo(12, 9);
      run(3, now);
      // Journée de 20 min : 3 s = 0,06 h.
      expect(host().hour).toBeCloseTo(12.06, 2);
    }, 15_000);

    it('dayPhase (indicateur, #73) suit l’heure de l’éclairage', async () => {
      await create();
      setCanvasSize(800, 600);
      expect(host().dayPhase()).toBe('jour');
      frames.flush(0);
      let now = run(1);
      expect(host().dayPhase()).toBe('jour');
      host().freezeClockAt(0);
      now = run(1, now);
      expect(host().dayPhase()).toBe('nuit');
      host().freezeClockAt(18);
      now = run(1, now);
      expect(host().dayPhase()).toBe('crepuscule');
      host().freezeClockAt(6);
      run(1, now);
      expect(host().dayPhase()).toBe('aube');
    }, 15_000);

    it('en capture, freezeClockAt est sans effet ; avant le démarrage aussi', async () => {
      await create('?capture=1&heure=3');
      setCanvasSize(800, 600);
      frames.flush(0);
      const renders = renderers[0].renders;
      host().freezeClockAt(12);
      expect(host().hour).toBe(3);
      frames.flush(1000);
      expect(renderers[0].renders).toBe(renders);
      fixture.destroy();
      host().freezeClockAt(0);
      expect(host().hour).toBeNull();
    });

    it('en capture, toggleClock est sans effet ; avant le démarrage, heure null', async () => {
      await create('?capture=1&heure=3');
      setCanvasSize(800, 600);
      frames.flush(0);
      const renders = renderers[0].renders;
      host().toggleClock();
      expect(host().hour).toBe(3);
      expect(attr(HOUR_FROZEN_ATTRIBUTE)).toBe('true');
      frames.flush(1000);
      expect(renderers[0].renders).toBe(renders);
      fixture.destroy();
      expect(host().hour).toBeNull();
      host().toggleClock();
    });
  });

  describe('environnement (#87)', () => {
    const host = () => fixture.componentInstance;
    const element = () => fixture.nativeElement as HTMLElement;
    const cameraY = () => Number(element().getAttribute(CAMERA_ATTRIBUTE)!.split(',')[1]);

    it('bac tropical par défaut, exposé dans data-aqfish-environment', async () => {
      await create('?seed=3');
      expect(host().environment()).toBe('tropical');
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('tropical');
      expect(host().world).toEqual(createDefaultWorld(3));
      expect(host().activePreset()).toBe('three-quarter');
    });

    it('environnement= : monde du bassin, vu de dessus sans camera= ; inconnu ignoré', async () => {
      await create('?capture=1&seed=5&environnement=bassin');
      expect(host().world).toEqual(createDefaultWorld(5, 'bassin'));
      expect(host().activePreset()).toBe('top');
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('bassin');
      fixture.destroy();
      await create('?capture=1&seed=5&environnement=bassin&camera=side');
      expect(host().activePreset()).toBe('side');
      fixture.destroy();
      await create('?capture=1&seed=5&environnement=lune');
      expect(host().world).toEqual(createDefaultWorld(5));
    });

    it('setEnvironment : nouveau monde (même graine), nouvelle vue, caméra de dessus', async () => {
      await create('?seed=9');
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(500);
      host().feedAtCenter();
      const tropicalY = cameraY();
      host().setDecorVisible(false);
      host().setEnvironment('bassin');
      expect(host().world).toEqual(createDefaultWorld(9, 'bassin'));
      expect(host().environment()).toBe('bassin');
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('bassin');
      expect(element().getAttribute('data-aqfish-food')).toBe('0');
      expect(host().population()).toEqual({
        neon: 0,
        guppy: 0,
        corydora: 0,
        koi: KOI.defaultPopulation,
        axolotl: 0,
        grenouille: 0,
        triton: 0,
        clown: 0,
        chirurgien: 0,
        rasbora: 0,
        tetra: 0,
        kuhli: 0,
        gourami: 0,
        platy: 0,
        danio: 0,
        ancistrus: 0,
        otocinclus: 0,
        braise: 0,
        molly: 0,
        miel: 0,
        chromis: 0,
        gobie: 0,
        gramma: 0,
        crevette: 0,
        blennie: 0,
        xipho: 0,
        cerise: 0,
        neritine: 0,
        rouge: 0,
        nuage: 0,
      });
      expect(element().getAttribute(POPULATION_ATTRIBUTE)).toBe(
        `koi:${KOI.defaultPopulation},rouge:0`,
      );
      expect(host().activePreset()).toBe('top');
      // L'ancienne vue est libérée, une nouvelle est créée ; le décor reste masqué.
      expect(renderers).toHaveLength(2);
      expect(renderers[0].disposed).toBe(true);
      expect(host().decorVisible()).toBe(false);
      frames.flush(1000);
      expect(renderers[1].renders).toBeGreaterThan(0);
      expect(cameraY()).not.toBe(tropicalY);
      // Retour au bac (#277) : le monde quitté, nourri, et non un monde de départ.
      host().setEnvironment('tropical');
      expect(host().world).not.toEqual(createDefaultWorld(9));
      expect(host().world!.food.length).toBeGreaterThan(0);
      expect(renderers).toHaveLength(3);
    });

    it('setEnvironment (#277, #316) : retour au bac quitté, état gardé et avancé, heure sans saut', async () => {
      await create('?seed=9');
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(700);
      host().setPopulation('neon', 3);
      host().feedAtCenter();
      host().setTankDimensions({ width: 1.2, height: 0.5, depth: 0.45 });
      frames.flush(900);
      const tropical = host().world!;
      const snapshot = serializeWorld(tropical);
      const tick = tropical.tick;
      const hour = host().hour!;
      host().setEnvironment('bassin');
      // L'heure continue : le bassin neuf part de t = 0 sans ramener l'heure de départ.
      expect(host().hour!).toBeCloseTo(hour, 6);
      expect(host().world!.tick).toBe(0);
      host().setPopulation('koi', 2);
      frames.flush(1500);
      expect(host().world!.tick).toBeGreaterThan(0);
      const pond = host().world!;
      const pondText = serializeWorld(pond);
      const pondHour = host().hour!;
      const clock = (host() as unknown as { dayClock: DayClock }).dayClock;
      host().setEnvironment('tropical');
      // Fin du gel (#316, ADR 0076) : le bac quitté a avancé d'autant de pas que le bassin,
      // exactement comme s'il avait été avancé seul ; l'objet rangé n'a pas été modifié.
      expect(serializeWorld(tropical)).toBe(snapshot);
      expect(host().world!.tick).toBe(tick + pond.tick);
      expect(serializeWorld(host().world!)).toBe(
        serializeWorld(advance(tropical, pond.tick, clock)),
      );
      expect(host().hour!).toBeCloseTo(pondHour, 6);
      expect(host().population().neon).toBe(3);
      expect(host().tankDimensions()).toEqual({ width: 1.2, height: 0.5, depth: 0.45 });
      expect(element().getAttribute('data-aqfish-food')).toBe(String(host().world!.food.length));
      host().setEnvironment('bassin');
      expect(serializeWorld(host().world!)).toBe(pondText);
      expect(host().population().koi).toBe(2);
    });

    it('setEnvironment (#277) : un environnement jamais visité part de son monde de départ', async () => {
      await create('?seed=4');
      host().setPopulation('guppy', 1);
      host().setEnvironment('recif');
      expect(host().world).toEqual(createDefaultWorld(4, 'recif'));
      host().setEnvironment('paludarium');
      expect(host().world).toEqual(createDefaultWorld(4, 'paludarium'));
      host().setEnvironment('tropical');
      expect(host().population().guppy).toBe(1);
    });

    it('setEnvironment (#396) : bac de départ ramené à la place restante sous le plafond de la pièce', async () => {
      await create('?seed=4&vitesse=0');
      // Le catalogue ne relit le bac affiché qu'aux synchronisations : son effectif vient du monde.
      const roomTotal = () =>
        host()
          .roomCatalog()
          .tanks.reduce(
            (sum, tank) => sum + (tank.shown ? host().world!.entities.length : tank.animals),
            0,
          );
      const fill = () => {
        host().setPopulation('neon', 99);
        host().setPopulation('guppy', 99);
      };
      // Mode décor partout : la capacité du bac (#809) ne borne pas, seul le plafond de la pièce.
      host().setCareMode('decor');
      fill();
      for (const id of ['recif', 'paludarium', 'eaufroide']) {
        host().setEnvironment(id);
        host().setCareMode('decor');
        fill();
      }
      expect(roomTotal()).toBe(ROOM_ANIMAL_CAP);
      // Deux places libérées : le bassin, jamais visité, part avec 2 koïs au lieu de 3.
      host().setPopulation('neon', host().population().neon - 2);
      expect(roomTotal()).toBe(ROOM_ANIMAL_CAP - 2);
      expect(createDefaultWorld(4, 'bassin').entities.length).toBeGreaterThan(2);
      host().setEnvironment('bassin');
      expect(host().world).toEqual(capTotalPopulation(createDefaultWorld(4, 'bassin'), 2));
      expect(host().population().koi).toBe(2);
      expect(roomTotal()).toBe(ROOM_ANIMAL_CAP);
      // Un bac repris garde ses animaux : ce n'est pas un ajout.
      host().setEnvironment('tropical');
      expect(host().population().neon).toBeGreaterThan(0);
      host().setEnvironment('bassin');
      expect(host().population().koi).toBe(2);
    });

    it('setEnvironment (#396) : pièce pleine, le bac de départ d’un environnement neuf est vide', async () => {
      await create('?seed=4&vitesse=0');
      host().setCareMode('decor');
      host().setPopulation('neon', 99);
      host().setPopulation('guppy', 99);
      for (const id of ['recif', 'paludarium', 'eaufroide']) {
        host().setEnvironment(id);
        host().setCareMode('decor');
        host().setPopulation('neon', 99);
        host().setPopulation('guppy', 99);
      }
      host().setEnvironment('bassin');
      expect(host().world!.entities).toHaveLength(0);
      expect(host().world!.decor).toEqual(createDefaultWorld(4, 'bassin').decor);
    });

    it('setEnvironment : inconnu, identique, en capture ou avant le démarrage : sans effet', async () => {
      const instance = TestBed.createComponent(AquariumHost).componentInstance;
      expect(() => instance.setEnvironment('bassin')).not.toThrow();
      await create('?seed=2');
      const world = host().world;
      const created = renderers.length;
      host().setEnvironment('lune');
      host().setEnvironment('constructor');
      host().setEnvironment('tropical');
      expect(host().world).toBe(world);
      expect(renderers).toHaveLength(created);
      fixture.destroy();
      await create('?capture=1&seed=2');
      const captured = host().world;
      host().setEnvironment('bassin');
      expect(host().world).toBe(captured);
    });
  });

  describe('dimensions du bac (#171)', () => {
    const host = () => fixture.componentInstance;
    const element = () => fixture.nativeElement as HTMLElement;
    const SMALL = { width: 0.6, height: 0.5, depth: 0.3 };

    it('setTankDimensions : bornées, décor ramené, vue recréée sur le même préréglage, enregistré', async () => {
      await create('?seed=9');
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(host().tankDimensions()).toEqual(DEFAULT_TANK);
      expect(element().getAttribute(TANK_ATTRIBUTE)).toBe('1.2:0.6:0.5');
      host().goToPreset('side');
      const population = host().population();
      host().setTankDimensions({ width: 0.1, height: 0.5, depth: 0.3 });
      expect(host().world?.dimensions).toEqual(SMALL);
      expect(host().tankDimensions()).toEqual(SMALL);
      expect(element().getAttribute(TANK_ATTRIBUTE)).toBe('0.6:0.5:0.3');
      expect(host().population()).toEqual(population);
      expect(host().world?.decor.every((item) => Math.abs(item.z) < SMALL.depth / 2)).toBe(true);
      expect(renderers).toHaveLength(2);
      expect(renderers[0].disposed).toBe(true);
      expect(host().activePreset()).toBe('side');
      expect(saveStorage?.getItem(SAVE_STORAGE_KEY)).toContain('"dimensions"');
      frames.flush(1000);
      expect(renderers[1].renders).toBeGreaterThan(0);
      // Mêmes dimensions : rien n'est recréé.
      host().setTankDimensions(SMALL);
      expect(renderers).toHaveLength(2);
    });

    it('hors du bac tropical, en capture ou avant le démarrage : sans effet ; bac= en capture', async () => {
      const instance = TestBed.createComponent(AquariumHost).componentInstance;
      expect(() => instance.setTankDimensions(SMALL)).not.toThrow();
      await create('?seed=2');
      host().setEnvironment('bassin');
      expect(host().tankDimensions()).toBeNull();
      const world = host().world;
      host().setTankDimensions(SMALL);
      expect(host().world).toBe(world);
      fixture.destroy();
      await create('?capture=1&seed=2&bac=0.6:0.5:0.3');
      expect(host().world?.dimensions).toEqual(SMALL);
      host().setTankDimensions(DEFAULT_TANK);
      expect(host().world?.dimensions).toEqual(SMALL);
    });
  });

  describe('pluie (#106)', () => {
    const host = () => fixture.componentInstance;
    const rainAttr = () => (fixture.nativeElement as HTMLElement).getAttribute(RAIN_ATTRIBUTE);

    it('bassin : touche R et case, exposée ; jamais dans la sauvegarde ; bac : sans effet', async () => {
      await create('?seed=4');
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(host().rain()).toBe(false);
      expect(rainAttr()).toBe('false');
      // Bac tropical : pas de pluie possible.
      host().toggleRain();
      host().setRain(true);
      expect(host().rain()).toBe(false);
      expect(rainAttr()).toBe('false');
      host().setEnvironment('bassin');
      const world = host().world;
      host().toggleRain();
      expect(host().rain()).toBe(true);
      expect(rainAttr()).toBe('true');
      frames.flush(500);
      // La simulation n'est pas touchée, et rien n'est sauvegardé de la pluie.
      expect(host().world).toBe(world);
      host().saveNow();
      expect(saveStorage?.getItem(SAVE_STORAGE_KEY)).not.toMatch(/pluie|rain/i);
      host().setRain(false);
      expect(rainAttr()).toBe('false');
      host().setRain(true);
      // Retour au bac : la pluie s'arrête.
      host().setEnvironment('tropical');
      expect(host().rain()).toBe(false);
      expect(rainAttr()).toBe('false');
    });

    it('pluie=1 : il pleut dès le départ dans le bassin, pas dans le bac ; capture figée', async () => {
      await create('?capture=1&seed=5&environnement=bassin&pluie=1');
      expect(host().rain()).toBe(true);
      expect(rainAttr()).toBe('true');
      host().setRain(false);
      host().toggleRain();
      expect(host().rain()).toBe(true);
      fixture.destroy();
      await create('?capture=1&seed=5&pluie=1');
      expect(host().rain()).toBe(false);
      expect(rainAttr()).toBe('false');
      fixture.destroy();
      await create('?seed=5&environnement=bassin');
      expect(host().rain()).toBe(false);
    });

    it('ciel couvert en fondu à la bascule (#338), d’un coup au démarrage', async () => {
      await create('?seed=6&environnement=bassin');
      setCanvasSize(800, 600);
      frames.flush(0);
      const view = (fixture.componentInstance as unknown as { view: AquariumView }).view;
      expect(view.overcastFactor).toBe(1);
      host().setRain(true);
      // Bascule : la pluie est là, l'assombrissement suit au fil des images.
      expect(view.overcastFactor).toBe(1);
      frames.flush(16);
      frames.flush(1016);
      expect(view.overcastFactor).toBeLessThan(1);
      expect(view.overcastFactor).toBeGreaterThan(RAIN_OVERCAST_BRIGHTNESS);
      for (let t = 1016; t <= 1016 + (OVERCAST_FADE_SECONDS + 1) * 1000; t += 100) {
        frames.flush(t);
      }
      expect(view.overcastFactor).toBe(RAIN_OVERCAST_BRIGHTNESS);
      host().setRain(false);
      for (let t = 6000; t <= 6000 + (OVERCAST_FADE_SECONDS + 1) * 1000; t += 100) {
        frames.flush(t);
      }
      expect(view.overcastFactor).toBe(1);
      fixture.destroy();
      // pluie=1 en capture : ciel couvert dès la première image, sans fondu.
      await create('?capture=1&seed=5&environnement=bassin&pluie=1');
      const captured = (fixture.componentInstance as unknown as { view: AquariumView }).view;
      expect(captured.overcastFactor).toBe(RAIN_OVERCAST_BRIGHTNESS);
    });

    it('sans effet avant le démarrage', () => {
      const early = TestBed.createComponent(AquariumHost);
      early.componentInstance.setRain(true);
      early.componentInstance.toggleRain();
      expect(early.componentInstance.rain()).toBe(false);
      early.destroy();
    });
  });

  describe('sons d’ambiance (#411)', () => {
    const host = () => fixture.componentInstance;
    const scene = () => TestBed.inject(AmbientSoundState).scene();

    async function settle(): Promise<void> {
      fixture.detectChanges();
      await fixture.whenStable();
    }

    it('scène : environnement, bulleur, pluie, nuit et pause suivis ; vidée à la destruction', async () => {
      await create('?seed=4&heure=12');
      setCanvasSize(800, 600);
      frames.flush(0);
      await settle();
      expect(scene()).toEqual({
        environment: 'tropical',
        phase: 'jour',
        rain: false,
        bubbler: true,
        silenced: false,
      });
      host().setEnvironment('bassin');
      host().setRain(true);
      await settle();
      expect(scene()).toMatchObject({ environment: 'bassin', bubbler: false, rain: true });
      host().freezeClockAt(0);
      frames.flush(16);
      await settle();
      expect(scene()?.phase).toBe('nuit');
      host().setSpeed(0);
      await settle();
      expect(scene()?.silenced).toBe(true);
      host().setSpeed(1);
      await settle();
      expect(scene()?.silenced).toBe(false);
      fixture.destroy();
      expect(scene()).toBeNull();
    });

    it('capture : aucune scène, son interdit pour la session', async () => {
      await create('?capture=1&camera=front');
      setCanvasSize(800, 600);
      frames.flush();
      await settle();
      expect(scene()).toBeNull();
      const state = TestBed.inject(AmbientSoundState);
      state.setEnabled(true);
      expect(state.playing()).toBe(false);
    });

    it('bruitages de la séance (#625) : clic aux étapes faites, rien aux étapes sautées ni au bilan', async () => {
      await create('?seed=42&vitesse=0');
      const play = vi.spyOn(TestBed.inject(AmbientSoundState), 'playCareSound');
      host().care.open();
      host().care.skipStep();
      expect(play).not.toHaveBeenCalled();
      host().care.completeStep();
      expect(play.mock.calls).toEqual([['clic']]);
      // Filtre sans eau de rinçage choisie : l'étape ne se termine pas, pas de clic.
      host().care.completeStep();
      expect(host().careSession()?.step).toBe('filtre');
      expect(play).toHaveBeenCalledTimes(1);
      host().care.skipStep();
      // Eau neuve sans eau retirée : le seau ne verse rien, pas de bruitage.
      host().care.pourBucket();
      expect(play).toHaveBeenCalledTimes(1);
      host().care.skipStep();
      host().care.skipStep();
      expect(host().careSession()?.step).toBe('bilan');
      host().care.completeStep();
      expect(play).toHaveBeenCalledTimes(1);
      host().care.close();
    });

    it('bruitages de la séance (#625) : taille absente (bac sans plante), aucun bruitage', async () => {
      await create('?seed=42&vitesse=0');
      host().setEnvironment('recif');
      const play = vi.spyOn(TestBed.inject(AmbientSoundState), 'playCareSound');
      host().care.open();
      for (let i = 0; i < 4; i++) {
        host().care.skipStep();
      }
      expect(host().careSession()?.outcomes.taille).toBe('saute');
      host().care.completeStep();
      expect(play).not.toHaveBeenCalled();
      host().care.close();
    });
  });

  describe('eau (#207)', () => {
    const host = () => fixture.componentInstance;
    const waterAttr = () => (fixture.nativeElement as HTMLElement).getAttribute(WATER_ATTRIBUTE);
    const phAttr = () => (fixture.nativeElement as HTMLElement).getAttribute(PH_ATTRIBUTE);
    const viewOf = (h: AquariumHost) => (h as unknown as { view: AquariumView }).view;

    it('relevé exposé au démarrage : eau saine, bonne, eau claire', async () => {
      await create('?seed=42');
      expect(host().water()).toEqual({
        quality: 'bonne',
        temperature: 24,
        target: 24,
        ammonia: 0,
        nitrite: 0,
        nitrate: 0,
        ph: 7,
        phZone: 'ideal',
        phBands: phBands(['neon', 'guppy', 'corydora']),
        catappa: 0,
        tea: 0,
        products: { salted: false, medicated: false },
        gh: 10,
        kh: 6,
      });
      expect(waterAttr()).toBe('bonne;24;24;0;0;0');
      expect(phAttr()).toBe('7;ideal');
      expect(viewOf(host()).waterTurbidity).toBe(0);
    });

    it('tableau de bord (#256) : relevé exact exposé, au plus 4 fois par seconde à vitesse 4', async () => {
      await create('?seed=42');
      expect(host().waterSample()).toMatchObject({ tick: 0, environment: 'tropical', ph: 7 });
      host().setSpeed(4);
      setCanvasSize(800, 600);
      const reads: number[] = [];
      let last = host().waterSample();
      frames.flush(0);
      // 3 s de temps réel à 60 images par seconde : 720 pas simulés, soit 24 relevés
      // possibles tous les 30 pas, ramenés à 4 par seconde au plus.
      for (let i = 1; i <= 180; i++) {
        const now = (i * 1000) / 60;
        frames.flush(now);
        if (host().waterSample() !== last) {
          last = host().waterSample();
          reads.push(now);
        }
      }
      expect(host().world?.tick).toBe(720);
      for (const t of reads) {
        expect(reads.filter((u) => u >= t && u < t + 1000).length).toBeLessThanOrEqual(4);
      }
      expect(reads.length).toBeGreaterThanOrEqual(10);
      expect(host().waterSample().tick).toBeGreaterThan(0);
      expect(host().waterSample().tick).toBeLessThanOrEqual(720);
    }, 15_000);

    it('tableau de bord (#260) : santé relevée avec l’eau, au plus 4 fois par seconde', async () => {
      await create('?seed=42');
      expect(host().health()).toMatchObject({ animals: 24, averageHealth: 1, sick: 0 });
      // Animaux à la santé usée : la santé remonte (aucune cause), relevée au rythme de l'eau.
      const fishes = host().world!.entities as unknown as { health: number; hunger: number }[];
      for (const fish of fishes) {
        fish.health = 0.5;
        fish.hunger = 0;
      }
      host().setSpeed(4);
      setCanvasSize(800, 600);
      const reads: number[] = [];
      let last = host().health();
      frames.flush(0);
      for (let i = 1; i <= 180; i++) {
        const now = (i * 1000) / 60;
        frames.flush(now);
        if (host().health() !== last) {
          last = host().health();
          reads.push(now);
        }
      }
      for (const t of reads) {
        expect(reads.filter((u) => u >= t && u < t + 1000).length).toBeLessThanOrEqual(4);
      }
      expect(reads.length).toBeGreaterThanOrEqual(1);
      expect(host().health().sick).toBe(24);
      expect(host().health().averageHealth).toBeGreaterThan(0.5);
    }, 15_000);

    it('pH (#236) : zone selon les espèces présentes, remonte au changement d’eau', async () => {
      await create('?seed=42');
      const world = host().world as unknown as { water: object };
      world.water = { ...freshWater('tropical'), ph: 6 };
      host().settingsCtl.changeWater();
      // 6 + 0,3 × (7 − 6) = 6,3 : sous la tolérance des guppys (6,5).
      expect(host().world!.water.ph).toBeCloseTo(6.3, 12);
      expect(host().water().ph).toBe(6.3);
      expect(host().water().phZone).toBe('hors-plage');
      expect(phAttr()).toBe('6.3;hors-plage');
      host().settingsCtl.changeWater();
      expect(phAttr()).toBe('6.5;tolere');
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world.water.ph).toBeCloseTo(6.51, 12);
    });

    it('changer l’eau : retire une part des nitrates, relevé et sauvegarde suivent', async () => {
      await create('?seed=42');
      const world = host().world as unknown as { water: object };
      world.water = { ...sampleWater('tropical', 'mauvaise') };
      const expected = changeWorldWater(structuredClone(host().world!)).water;
      host().settingsCtl.changeWater();
      expect(host().world!.water).toEqual(expected);
      expect(host().water().nitrate).toBe(35);
      expect(host().water().quality).toBe('a-surveiller');
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world.water.nitrate).toBe(35);
    });

    it('eau mauvaise : l’eau se trouble, puis s’éclaircit après des changements d’eau', async () => {
      await create('?seed=42');
      const world = host().world as unknown as { water: object };
      world.water = { ...sampleWater('tropical', 'mauvaise') };
      host().settingsCtl.changeWater();
      host().settingsCtl.changeWater();
      expect(viewOf(host()).waterTurbidity).toBe(0);
      world.water = { ...sampleWater('tropical', 'mauvaise') };
      host().settingsCtl.changeWater();
      // 50 × 0,7 = 35 : à surveiller, pas de trouble ; remis à 50 sans passer par l'hôte, le
      // relevé suit à la boucle suivante.
      world.water = { ...sampleWater('tropical', 'mauvaise') };
      setCanvasSize(800, 600);
      for (let t = 0; t <= 2000; t += 100) {
        frames.flush(t);
      }
      expect(host().world!.tick).toBeGreaterThanOrEqual(WATER_READOUT_TICKS);
      expect(host().water().quality).toBe('mauvaise');
      expect(viewOf(host()).waterTurbidity).toBe(1);
    });

    it('chauffage : consigne réglée, enregistrée et restaurée ; hors bornes ignorée', async () => {
      await create();
      host().settingsCtl.setHeater(28.04);
      expect(host().world!.water.heater).toBe(28);
      expect(host().water().target).toBe(28);
      host().settingsCtl.setHeater(50);
      host().settingsCtl.setHeater(Number.NaN);
      expect(host().world!.water.heater).toBe(28);
      fixture.destroy();
      await create();
      expect(host().world!.water.heater).toBe(28);
      expect(host().water().target).toBe(28);
      expect(waterAttr()).toBe('bonne;24;28;0;0;0');
    });

    it('éclairage et raclette (#476) : réglage enregistré, plaque raclée, poissons intacts', async () => {
      await create('?seed=42&vitesse=0');
      const algaeAttr = () => fixture.nativeElement.getAttribute('data-aqfish-algae');
      expect(algaeAttr()).toBe('0;0;8');
      host().settingsCtl.setLighting(14);
      expect(host().world!.water.lighting).toBe(14);
      expect(host().lighting()).toBe(14);
      host().settingsCtl.setLighting(30);
      expect(host().world!.water.lighting).toBe(14);
      expect(algaeAttr()).toBe('0;0;14');
      const world = host().world! as { water: object };
      world.water = { ...world.water, algae: [1, 1, 1, 1, 1, 1, 1, 1] };
      const fishes = JSON.stringify(host().world!.entities);
      const patch = worldAlgaePatches(host().world!)[0];
      host().toggleScraper();
      expect(host().scraping()).toBe(true);
      expect(fixture.nativeElement.getAttribute('data-aqfish-scraper')).toBe('true');
      const from: [number, number, number] =
        patch.wall === 'gauche'
          ? [-3, patch.y, patch.z]
          : patch.wall === 'droite'
            ? [3, patch.y, patch.z]
            : [patch.x, patch.y, 3];
      const to: [number, number, number] = [
        patch.x - from[0],
        patch.y - from[1],
        patch.z - from[2],
      ];
      expect(host().scrapeAlong(from, to)).toBeGreaterThanOrEqual(0);
      expect(algaeAttr()).toMatch(/^7;88;14$/);
      expect(JSON.stringify(host().world!.entities)).toBe(fishes);
      expect(host().scrapeAlong([0, 9, 0], [0, 1, 0])).toBe(-1);
      host().toggleScraper();
      expect(host().scraping()).toBe(false);
      fixture.destroy();
      await create();
      expect(host().world!.water.lighting).toBe(14);
      expect(host().world!.water.algae?.filter((c) => c === 0)).toHaveLength(1);
    });

    it('lampe (#584) : allumage enregistré, relevé du tableau de bord, intensité exposée', async () => {
      await create('?seed=42&vitesse=0');
      expect(host().lampOn()).toBe(10);
      expect(host().lampReadout()?.schedule).toBe('10:00 → 18:00');
      host().settingsCtl.setLampOn(20);
      expect(host().world!.water.lampOn).toBe(20);
      expect(host().lampOn()).toBe(20);
      host().settingsCtl.setLampOn(24);
      host().settingsCtl.setLampOn(7.5);
      expect(host().world!.water.lampOn).toBe(20);
      host().settingsCtl.setLighting(12);
      expect(host().lampReadout()?.schedule).toBe('20:00 → 08:00');
      expect(host().lampReadout()?.advice).toBe('longue');
      fixture.destroy();
      await create();
      expect(host().world!.water.lampOn).toBe(20);
      expect(host().lampOn()).toBe(20);
    });

    it('sécateur (#477) : pousse exposée, plante taillée, outil exclusif de la raclette', async () => {
      await create('?seed=42&vitesse=0');
      const plantsAttr = () => fixture.nativeElement.getAttribute('data-aqfish-plants');
      expect(plantsAttr()).toBe('0,0,0;100');
      const decor = host().world!.decor;
      const index = decor.findIndex((d) => d.kind === 'plant' && d.form === 'tall');
      const world = host().world! as { water: object };
      world.water = { ...world.water, plantGrowth: { [String(decor[index].seed)]: 9.5 } };
      expect(host().prunePlant(index)).toBe(true);
      expect(plantsAttr()).toMatch(/^\d+,0,0;100$/);
      const after = Number(plantsAttr()!.split(',')[0]);
      expect(after).toBeLessThan(9);
      expect(host().prunePlant(decor.findIndex((d) => d.kind === 'rock'))).toBe(false);
      host().toggleScraper();
      host().togglePruner();
      expect(host().pruning()).toBe(true);
      expect(host().scraping()).toBe(false);
      expect(fixture.nativeElement.getAttribute('data-aqfish-pruner')).toBe('true');
      host().toggleScraper();
      expect(host().pruning()).toBe(false);
      expect(host().scraping()).toBe(true);
      fixture.destroy();
      await create();
      const saved = host().world!.water.plantGrowth;
      expect(saved?.[String(decor[index].seed)] ?? 0).toBe(after);
    });

    it('séance, taille (#623) : coupe comptée, eau chargée, calendrier à « Étape terminée »', async () => {
      await create('?seed=42&vitesse=0');
      const decor = host().world!.decor;
      const index = decor.findIndex((d) => d.kind === 'plant' && d.form === 'tall');
      const world = host().world! as { water: object };
      world.water = { ...world.water, plantGrowth: { [String(decor[index].seed)]: 9.5 } };
      const pruneDone = () => host().world!.maintenance?.lastDone.prune;
      const before = pruneDone();
      expect(host().care.cutPlant(index)).toBe(false);
      host().care.open();
      for (let i = 0; i < 4; i++) {
        host().care.skipStep();
      }
      expect(host().careSession()?.step).toBe('taille');
      expect(host().pruning()).toBe(true);
      const ammonia = host().world!.water.ammonia;
      expect(host().care.cutPlant(decor.findIndex((d) => d.kind === 'rock'))).toBe(false);
      expect(host().care.cutPlant(index)).toBe(true);
      expect(host().careSession()?.cuts).toBe(1);
      expect(host().world!.water.ammonia).toBeGreaterThan(ammonia);
      expect(pruneDone()).toBe(before);
      host().care.completeStep();
      expect(host().careSession()?.step).toBe('bilan');
      expect(host().pruning()).toBe(false);
      expect(pruneDone()).toBe(host().world!.time);
      host().care.close();
    });

    it('séance, taille (#623) : sautée sans coupe, calendrier et eau inchangés', async () => {
      await create('?seed=42&vitesse=0');
      const pruneDone = () => host().world!.maintenance?.lastDone.prune;
      const before = pruneDone();
      host().care.open();
      for (let i = 0; i < 4; i++) {
        host().care.skipStep();
      }
      const water = JSON.stringify(host().world!.water);
      host().care.completeStep();
      expect(host().careSession()?.step).toBe('bilan');
      expect(pruneDone()).toBe(before);
      expect(JSON.stringify(host().world!.water)).toBe(water);
      expect(host().carePrunable()).toBe(true);
    });

    it('séance, taille (#623) : bac sans plante, étape sautée d’office', async () => {
      await create('?seed=42&vitesse=0');
      host().setEnvironment('recif');
      expect(host().world!.environment).toBe('recif');
      host().care.open();
      for (let i = 0; i < 4; i++) {
        host().care.skipStep();
      }
      expect(host().careSession()?.step).toBe('bilan');
      expect(host().careSession()?.outcomes.taille).toBe('saute');
      expect(host().carePrunable()).toBe(false);
      expect(host().pruning()).toBe(false);
    });

    describe('avant / après de la séance (#624)', () => {
      let reads = 0;
      let getContext: ReturnType<typeof vi.spyOn>;
      let toDataUrl: ReturnType<typeof vi.spyOn>;

      /** Bac prêt à relire sa cible : chaque relevé est rempli d'un gris différent. */
      async function createReadable(search = '?seed=42&vitesse=0'): Promise<void> {
        await create(search);
        setCanvasSize(600, 300);
        frames.flush(0);
        reads = 0;
        const renderer = renderers[renderers.length - 1] as FakeRenderer & {
          readRenderTargetPixels: AquariumRenderer['readRenderTargetPixels'];
        };
        renderer.readRenderTargetPixels = (_t, _x, _y, _w, _h, buffer) => {
          reads++;
          buffer.fill(reads * 10);
        };
      }

      beforeEach(() => {
        getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
          () =>
            ({
              createImageData: (w: number, h: number) => ({
                data: new Uint8ClampedArray(w * h * 4),
              }),
              putImageData: () => undefined,
            }) as unknown as CanvasRenderingContext2D,
        );
        let encoded = 0;
        toDataUrl = vi
          .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
          .mockImplementation(() => `data:image/png;base64,${++encoded}`);
      });

      afterEach(() => {
        getContext.mockRestore();
        toDataUrl.mockRestore();
      });

      const skipToBilan = (done = false) => {
        if (done) {
          host().care.completeStep();
        } else {
          host().care.skipStep();
        }
        while (host().careSession()?.step !== 'bilan') {
          host().care.skipStep();
        }
      };

      it('fond de l’écart lu dans la palette de l’interface (#646)', () => {
        expect(COMPARISON_BACKGROUND).toEqual([0x1b, 0x1f, 0x23]);
        const photo = { width: 1, height: 1, data: new Uint8Array([200, 100, 50, 255]) };
        const pair = sideBySidePhotos(photo, photo, 1, COMPARISON_BACKGROUND);
        // Pixel du milieu (l'écart) : octets du fond `DASHBOARD_COLORS.background`, opaque.
        const hex = DASHBOARD_COLORS.background.slice(1);
        const expected = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
        expect(Array.from(pair.data.slice(4, 8))).toEqual([...expected, 255]);
      });

      it('avant pris au début, après au bilan, tout libéré à la fin', async () => {
        await createReadable();
        const world = structuredClone(host().world);
        expect(host().care.hasBefore()).toBe(false);
        host().care.open();
        expect(reads).toBe(1);
        expect(host().care.hasBefore()).toBe(true);
        expect(host().careComparison()).toBeNull();
        // Rouvrir la séance déjà affichée ne reprend pas d'image.
        host().care.open();
        expect(reads).toBe(1);
        skipToBilan(true);
        expect(reads).toBe(2);
        expect(host().careComparison()).toEqual({
          before: 'data:image/png;base64,1',
          after: 'data:image/png;base64,2',
        });
        // Rien de l'image dans la sauvegarde.
        expect(saveStorage!.getItem(SAVE_STORAGE_KEY)).not.toContain('data:image');
        expect(JSON.stringify(host().world)).not.toContain('data:image');
        host().care.close();
        expect(host().care.hasBefore()).toBe(false);
        expect(host().careComparison()).toBeNull();
        expect(host().care.saveComparison()).toBe(false);
        expect(host().world!.decor).toEqual(world!.decor);
      });

      it('séance interrompue : image « avant » abandonnée, pas de comparaison à la reprise', async () => {
        await createReadable();
        host().care.open();
        host().care.completeStep();
        expect(host().care.hasBefore()).toBe(true);
        // « Plus tard ».
        host().care.close();
        expect(host().care.hasBefore()).toBe(false);
        host().care.open();
        expect(host().careSession()?.step).toBe('siphon');
        expect(host().care.hasBefore()).toBe(false);
        expect(reads).toBe(1);
        skipToBilan();
        expect(host().careSession()?.outcomes.vitres).toBe('fait');
        expect(host().careComparison()).toBeNull();
        expect(reads).toBe(1);
        host().care.close();
      });

      it('séance sautée entièrement : pas de comparaison, image « avant » libérée', async () => {
        await createReadable();
        host().care.open();
        expect(host().care.hasBefore()).toBe(true);
        skipToBilan();
        expect(host().careComparison()).toBeNull();
        expect(host().care.hasBefore()).toBe(false);
        expect(reads).toBe(1);
        expect(host().care.saveComparison()).toBe(false);
        host().care.close();
      });

      it('mode décor : aucune séance, donc aucune image', async () => {
        await createReadable();
        host().setCareMode('decor');
        host().care.open();
        expect(host().careSession()).toBeNull();
        expect(host().care.hasBefore()).toBe(false);
        expect(reads).toBe(0);
        // Passage en mode décor pendant une séance : elle se ferme, l'image est libérée.
        host().setCareMode('soins');
        host().care.open();
        expect(host().care.hasBefore()).toBe(true);
        host().setCareMode('decor');
        expect(host().careSession()).toBeNull();
        expect(host().care.hasBefore()).toBe(false);
      });

      it('relecture impossible : séance normale, sans comparaison', async () => {
        await create('?seed=42&vitesse=0');
        host().care.open();
        expect(host().care.hasBefore()).toBe(false);
        skipToBilan(true);
        expect(host().careSession()?.step).toBe('bilan');
        expect(host().careComparison()).toBeNull();
        host().care.close();
      });

      it('« Enregistrer la photo » : avant et après côte à côte, agrandis, nom daté', async () => {
        await createReadable();
        host().care.open();
        skipToBilan(true);
        let sizes: [number, number] | null = null;
        const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
          this: HTMLCanvasElement,
          cb: BlobCallback,
        ) {
          sizes = [this.width, this.height];
          cb(new Blob(['png'], { type: 'image/png' }));
        });
        Object.assign(window.URL, {
          createObjectURL: vi.fn(() => 'blob:avant-apres'),
          revokeObjectURL: vi.fn(),
        });
        const names: string[] = [];
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
          this: HTMLAnchorElement,
        ) {
          names.push(this.download);
        });
        try {
          expect(host().care.saveComparison()).toBe(true);
          // Deux cibles de 200 × 100 et 2 pixels d'écart : 402 × 100, agrandies par 5.
          expect(sizes).toEqual([2010, 500]);
          expect(names[0]).toMatch(/^aqfish-avant-apres-\d{4}-\d{2}-\d{2}-\d{6}\.png$/);
          expect(host().photoNotice()).toBeNull();
          // Sans canvas 2D : message bref.
          getContext.mockImplementation(() => null);
          expect(host().care.saveComparison()).toBe(false);
          expect(host().photoNotice()).toBe(PHOTO_FAILED_MESSAGE);
        } finally {
          toBlob.mockRestore();
          click.mockRestore();
          delete (window.URL as unknown as Record<string, unknown>)['createObjectURL'];
          delete (window.URL as unknown as Record<string, unknown>)['revokeObjectURL'];
          host().care.close();
        }
      });
    });

    it('pousse des plantes (#494) : data-aqfish-plants réécrit seulement s’il change', async () => {
      await create('?seed=42&vitesse=0');
      const element = fixture.nativeElement as HTMLElement;
      const refreshWater = () => (host() as unknown as { refreshWater: () => void }).refreshWater();
      const setAttribute = vi.spyOn(element, 'setAttribute');
      const plantWrites = () =>
        setAttribute.mock.calls.filter(([name]) => name === 'data-aqfish-plants').length;
      refreshWater();
      refreshWater();
      expect(plantWrites()).toBe(0);
      expect(element.getAttribute('data-aqfish-plants')).toBe('0,0,0;100');
      const decor = host().world!.decor;
      const index = decor.findIndex((d) => d.kind === 'plant' && d.form === 'tall');
      const world = host().world! as { water: object };
      world.water = { ...world.water, plantGrowth: { [String(decor[index].seed)]: 4 } };
      refreshWater();
      refreshWater();
      expect(plantWrites()).toBe(1);
      expect(element.getAttribute('data-aqfish-plants')).toMatch(/^[1-9]\d*,0,0;100$/);
      setAttribute.mockRestore();
    });

    it('soins des points blancs (#361) : geste refusé ou accepté, état exposé et enregistré', async () => {
      await create('?seed=42&points-blancs=1&vitesse=0');
      const attr = () => fixture.nativeElement.getAttribute('data-aqfish-treatment');
      expect(host().treatment()).toBeNull();
      expect(attr()).toBeNull();
      // Néons du bac : le sel est accepté avec une mise en garde, pas encore efficace.
      host().waterCare.treat('sel');
      expect(host().world!.water.salt).toBe(1);
      expect(host().treatmentNotice()).toMatchObject({
        ok: true,
        warning: expect.stringContaining('néons'),
      });
      host().waterCare.treat('medicament');
      expect(host().world!.water.medication).toBe(1);
      expect(host().treatment()).toEqual({
        products: 'médicament 1,0 dose',
        salt: null,
        medication: 1,
        remainingDays: 5,
        medicationDays: 2.3,
      });
      expect(attr()).toBe('5;2.3');
      host().waterCare.treat('medicament');
      expect(host().treatmentNotice()).toMatchObject({ ok: false });
      expect(host().world!.water.medication).toBe(1);
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world.water).toMatchObject({ salt: 1, medication: 1, ichCure: 0 });
      // Traitement inconnu : ignoré.
      host().waterCare.treat('inconnu' as never);
      expect(host().treatmentNotice()).toMatchObject({ ok: false });
    });

    it('pharmacie (#533) : produits en cours, puis terminés, sans rien écrire dans le monde', async () => {
      await create('?seed=42&points-blancs=1&vitesse=0');
      expect(host().pharmacy()).toEqual({ active: [], used: [], filterMature: true });
      host().waterCare.treat('medicament');
      expect(host().pharmacy()).toMatchObject({ active: ['medicament'], used: ['medicament'] });
      // Médicament épuisé (dégradé, ou retiré par les changements d'eau).
      const water: Record<string, unknown> = { ...host().world!.water };
      delete water['medication'];
      (host().world! as { water: object }).water = water;
      const before = JSON.stringify(host().world);
      (host() as unknown as { refreshWater: () => void }).refreshWater();
      expect(host().pharmacy()).toMatchObject({ active: [], used: ['medicament'] });
      expect(JSON.stringify(host().world)).toBe(before);
      // Conditionneur simple : il agit à l'instant, la pharmacie le garde « terminé ».
      host().waterCare.toggleUntreatedTap();
      host().settingsCtl.changeWater();
      host().waterCare.doseConditioner('thiosulfate');
      expect(host().pharmacy().used).toEqual(['conditionneur', 'medicament']);
      expect(host().pharmacy().active).not.toContain('conditionneur');
    });

    it('soins en capture : sans effet', async () => {
      await create('?capture=1&seed=42&points-blancs=1');
      host().waterCare.treat('medicament');
      expect(host().world!.water.medication).toBeUndefined();
      expect(host().treatmentNotice()).toBeNull();
    });

    it('eau= en capture : eau d’exemple, troublée si mauvaise ; boutons sans effet', async () => {
      await create('?capture=1&seed=42&eau=mauvaise');
      expect(host().world!.water.nitrate).toBe(50);
      expect(host().water().quality).toBe('mauvaise');
      expect(viewOf(host()).waterTurbidity).toBe(1);
      host().settingsCtl.changeWater();
      host().settingsCtl.setHeater(30);
      expect(host().world!.water).toEqual(sampleWater('tropical', 'mauvaise'));
      fixture.destroy();
      for (const search of ['?capture=1&seed=42&eau=autre', '?capture=1&seed=42']) {
        await create(search);
        expect(host().world).toEqual(createDefaultWorld(42));
        expect(viewOf(host()).waterTurbidity).toBe(0);
        fixture.destroy();
      }
      // Hors capture, `eau=` est ignoré.
      await create('?seed=42&eau=mauvaise');
      expect(host().water().quality).toBe('bonne');
    });

    it('changer d’environnement : eau saine du nouvel environnement', async () => {
      await create('?seed=42');
      host().settingsCtl.setHeater(30);
      host().setEnvironment('bassin');
      expect(host().water().target).toBe(18);
      expect(host().water().quality).toBe('bonne');
      expect(setWorldHeater(createDefaultWorld(42, 'bassin'), 30).water.heater).toBe(30);
    });

    it('sans effet avant le démarrage', () => {
      const early = TestBed.createComponent(AquariumHost);
      expect(() => early.componentInstance.settingsCtl.changeWater()).not.toThrow();
      expect(() => early.componentInstance.settingsCtl.setHeater(26)).not.toThrow();
      early.destroy();
    });
  });

  describe('pièce autour du bac (#187)', () => {
    const host = () => fixture.componentInstance;
    const roomAttr = () => (fixture.nativeElement as HTMLElement).getAttribute(ROOM_ATTRIBUTE);
    const savedRoom = () => {
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      return saved.ok ? saved.settings.room : null;
    };

    it('case : affichée, enregistrée et restaurée, sans toucher au monde ni recréer la vue', async () => {
      await create('?seed=8');
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(host().room()).toEqual(DEFAULT_ROOM);
      expect(roomAttr()).toBe('false');
      const world = host().world;
      const tick = world!.tick;
      host().setRoomShown(true);
      expect(host().room().shown).toBe(true);
      expect(roomAttr()).toBe('true');
      expect(renderers).toHaveLength(1);
      expect(host().world).toBe(world);
      expect(host().world!.tick).toBe(tick);
      expect(savedRoom()).toEqual({ ...DEFAULT_ROOM, shown: true });
      frames.flush(1000);
      expect(renderers[0].renders).toBeGreaterThan(0);
      fixture.destroy();
      await create();
      expect(host().room().shown).toBe(true);
      expect(roomAttr()).toBe('true');
      host().setRoomShown(false);
      expect(roomAttr()).toBe('false');
      expect(savedRoom()).toEqual(DEFAULT_ROOM);
    });

    it('hors du bac tropical : réglage gardé mais rien n’est dessiné', async () => {
      await create('?seed=8');
      host().setRoomShown(true);
      host().setEnvironment('bassin');
      expect(host().room().shown).toBe(true);
      expect(roomAttr()).toBe('false');
      host().setEnvironment('tropical');
      expect(roomAttr()).toBe('true');
    });

    it('même simulation, pièce affichée ou non', async () => {
      await create('?seed=12');
      host().setRoomShown(true);
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(500);
      const withRoom = host().world;
      fixture.destroy();
      await create('?seed=12');
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(500);
      expect(host().world).toEqual(withRoom);
    });

    it('piece=1 en capture seulement ; case sans effet en capture et avant le démarrage', async () => {
      const early = TestBed.createComponent(AquariumHost);
      expect(() => early.componentInstance.setRoomShown(true)).not.toThrow();
      expect(early.componentInstance.room().shown).toBe(false);
      early.destroy();
      await create('?capture=1&seed=3&piece=1');
      expect(host().room().shown).toBe(true);
      expect(roomAttr()).toBe('true');
      host().setRoomShown(false);
      expect(host().room().shown).toBe(true);
      fixture.destroy();
      await create('?capture=1&seed=3&piece=1&environnement=bassin');
      expect(roomAttr()).toBe('false');
      fixture.destroy();
      await create('?capture=1&seed=3');
      expect(roomAttr()).toBe('false');
      fixture.destroy();
      await create('?seed=3&piece=1');
      expect(host().room().shown).toBe(false);
    });

    it('import : la pièce de la sauvegarde importée est appliquée', async () => {
      await create('?seed=3');
      const text = serializeWorld(createDefaultWorld(5), {
        ...DEFAULT_SAVE_SETTINGS,
        room: { shown: true, cabinetHeight: 0.9 },
      });
      expect(host().importSave(text)).toBe(true);
      expect(host().room()).toEqual({ shown: true, cabinetHeight: 0.9 });
      expect(roomAttr()).toBe('true');
    });
  });

  describe('caméra libre dans la pièce (#343)', () => {
    const host = () => fixture.componentInstance;
    const element = () => fixture.nativeElement as HTMLElement;
    const camera = () => element().getAttribute(CAMERA_ATTRIBUTE)!.split(',').map(Number);
    const press = (type: 'keydown' | 'keyup', key: string, target: EventTarget = document) => {
      const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };

    async function withRoom(): Promise<void> {
      await create('?seed=8&camera=three-quarter');
      setCanvasSize(800, 600);
      frames.flush(0);
      host().setRoomShown(true);
      frames.flush(16);
    }

    it('sans pièce : bascule sans effet, comportement actuel conservé', async () => {
      await create('?seed=8&camera=three-quarter');
      setCanvasSize(800, 600);
      frames.flush(0);
      const before = camera();
      host().toggleFreeCamera();
      expect(host().freeCamera()).toBe(false);
      expect(host().activePreset()).toBe('three-quarter');
      expect(element().getAttribute(FREE_CAMERA_ATTRIBUTE)).toBe('false');
      // Touche d'avance laissée au navigateur.
      expect(press('keydown', 'z').defaultPrevented).toBe(false);
      frames.flush(500);
      expect(camera()).toEqual(before);
    });

    it('entrer, avancer à la touche tenue, s’arrêter, revenir à l’orbite et au préréglage', async () => {
      await withRoom();
      const before = camera();
      host().toggleFreeCamera();
      expect(host().freeCamera()).toBe(true);
      expect(host().activePreset()).toBeNull();
      expect(element().getAttribute(FREE_CAMERA_ATTRIBUTE)).toBe('true');
      expect(press('keydown', 'ArrowUp').defaultPrevented).toBe(true);
      frames.flush(100);
      frames.flush(400);
      const moved = camera();
      expect(moved).not.toEqual(before);
      press('keyup', 'ArrowUp');
      // Ralentit sur quelques images, puis s'arrête.
      for (let t = 516; t <= 2500; t += 16) {
        frames.flush(t);
      }
      const rest = camera();
      frames.flush(3000);
      expect(camera()).toEqual(rest);
      host().toggleFreeCamera();
      expect(host().freeCamera()).toBe(false);
      expect(host().activePreset()).toBe('three-quarter');
      camera().forEach((value, i) => expect(value).toBeCloseTo(before[i], 3));
      // Simulation intacte : la caméra ne touche pas au monde.
      expect(host().world!.entities.length).toBeGreaterThan(0);
    });

    it('touches relâchées à la perte du focus, ignorées dans un champ de saisie', async () => {
      await withRoom();
      host().toggleFreeCamera();
      press('keydown', 'z');
      window.dispatchEvent(new Event('blur'));
      frames.flush(100);
      const still = camera();
      frames.flush(600);
      expect(camera()).toEqual(still);
      const field = document.createElement('input');
      document.body.appendChild(field);
      expect(press('keydown', 'z', field).defaultPrevented).toBe(false);
      frames.flush(1200);
      field.remove();
      expect(camera()).toEqual(still);
    });

    it('un préréglage ou la pièce masquée quittent la caméra libre', async () => {
      await withRoom();
      host().toggleFreeCamera();
      host().goToPreset('top');
      expect(host().freeCamera()).toBe(false);
      expect(host().activePreset()).toBe('top');
      expect(element().getAttribute(FREE_CAMERA_ATTRIBUTE)).toBe('false');
      frames.flush(1000);
      host().toggleFreeCamera();
      expect(host().freeCamera()).toBe(true);
      host().setRoomShown(false);
      expect(host().freeCamera()).toBe(false);
      expect(host().activePreset()).toBe('top');
    });

    it('libre= en capture avec piece=1 : pose libre ; sans pièce ou mal formée : préréglage', async () => {
      await create('?capture=1&seed=3&piece=1&libre=1.5:0.6:1.8:30:-10');
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(camera()).toEqual([1.5, 0.6, 1.8]);
      expect(host().freeCamera()).toBe(false);
      // L'attribut ne reflète que le mode interactif (#352) : `false` sous une pose `libre=`,
      // lue par `data-aqfish-camera` ; aucun préréglage suivi.
      expect(element().getAttribute(FREE_CAMERA_ATTRIBUTE)).toBe('false');
      expect(host().activePreset()).toBeNull();
      host().toggleFreeCamera();
      expect(host().freeCamera()).toBe(false);
      expect(element().getAttribute(FREE_CAMERA_ATTRIBUTE)).toBe('false');
      fixture.destroy();
      await create('?capture=1&seed=3&piece=1&camera=front');
      setCanvasSize(800, 600);
      frames.flush(0);
      const front = camera();
      for (const query of [
        '?capture=1&seed=3&camera=front&libre=1.5:0.6:1.8:30:-10',
        '?capture=1&seed=3&piece=1&camera=front&libre=1.5:0.6',
      ]) {
        fixture.destroy();
        await create(query);
        setCanvasSize(800, 600);
        frames.flush(0);
        expect(camera(), query).not.toEqual([1.5, 0.6, 1.8]);
      }
      expect(front[1]).toBeGreaterThan(0);
    });

    it('boutons « Avancer » / « Reculer » tenus : comme une touche, hors mode sans effet (#344)', async () => {
      await withRoom();
      const before = camera();
      host().setFreeMoveHeld('avancer', true);
      frames.flush(100);
      frames.flush(400);
      expect(camera()).toEqual(before);
      host().toggleFreeCamera();
      host().setFreeMoveHeld('reculer', true);
      frames.flush(500);
      frames.flush(900);
      const moved = camera();
      expect(moved).not.toEqual(before);
      host().setFreeMoveHeld('reculer', false);
      for (let t = 916; t <= 2900; t += 16) {
        frames.flush(t);
      }
      const rest = camera();
      frames.flush(3400);
      expect(camera()).toEqual(rest);
    });

    it('mode libre mémorisé comme préférence d’affichage, repris au chargement (#344)', async () => {
      const stored = () => window.localStorage.getItem(FREE_CAMERA_STORAGE_KEY);
      await withRoom();
      const saveBefore = saveStorage!.getItem(SAVE_STORAGE_KEY);
      host().toggleFreeCamera();
      expect(stored()).toBe('libre');
      // La sauvegarde du monde n'est pas touchée par la bascule (schéma inchangé).
      expect(saveStorage!.getItem(SAVE_STORAGE_KEY)).toBe(saveBefore);
      host().toggleFreeCamera();
      expect(stored()).toBe('orbite');
      // Un préréglage choisi depuis la caméra libre : retour à l'orbite mémorisé.
      host().toggleFreeCamera();
      host().goToPreset('top');
      expect(stored()).toBe('orbite');
      host().toggleFreeCamera();
      // Pièce masquée : orbite, préférence gardée.
      host().setRoomShown(false);
      expect(host().freeCamera()).toBe(false);
      expect(stored()).toBe('libre');
      fixture.destroy();
      // Pièce affichée dans la sauvegarde : le mode libre est repris.
      saveStorage!.setItem(
        SAVE_STORAGE_KEY,
        serializeWorld(createDefaultWorld(8), {
          ...DEFAULT_SAVE_SETTINGS,
          room: { shown: true, cabinetHeight: 0.75 },
        }),
      );
      // Sans `seed=` : la sauvegarde est restaurée.
      await create('?camera=three-quarter');
      expect(host().room().shown).toBe(true);
      expect(host().freeCamera()).toBe(true);
      expect(element().getAttribute(FREE_CAMERA_ATTRIBUTE)).toBe('true');
      fixture.destroy();
      // Capture : jamais repris.
      await create('?capture=1&seed=3&piece=1');
      expect(host().freeCamera()).toBe(false);
      fixture.destroy();
      // Sans pièce : orbite, préférence gardée.
      saveStorage!.setItem(SAVE_STORAGE_KEY, serializeWorld(createDefaultWorld(8)));
      await create('');
      expect(host().room().shown).toBe(false);
      expect(host().freeCamera()).toBe(false);
      expect(stored()).toBe('libre');
    });

    it('libre= dans le bac : position ramenée hors du bac', async () => {
      await create('?capture=1&seed=3&piece=1&libre=0:0.2:0:0:0');
      setCanvasSize(800, 600);
      frames.flush(0);
      // Sortie par la face la plus proche qui reste dans la pièce : l'avant du bac.
      const [x, y, z] = camera();
      expect([x, y]).toEqual([0, 0.2]);
      expect(z).toBeGreaterThan(0.35 / 2);
    });
  });

  describe('bacs et meubles de la pièce (#305)', () => {
    const host = () => fixture.componentInstance;
    const attr = (name: string) => (fixture.nativeElement as HTMLElement).getAttribute(name);
    const saved = () => {
      const result = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      if (!result.ok) {
        throw new Error(result.error);
      }
      return result.room;
    };

    async function withRoom(): Promise<void> {
      await create('?seed=8');
      setCanvasSize(800, 600);
      frames.flush(0);
      host().setRoomShown(true);
    }

    it('commode puis bac posé dessus : catalogue, attributs, sauvegarde ; monde affiché intact', async () => {
      await withRoom();
      const world = host().world;
      expect(
        host()
          .roomCatalog()
          .tanks.map((t) => [t.id, t.shown]),
      ).toEqual([[0, true]]);
      host().roomLayout.addSupport('commode');
      host().roomLayout.addTank('tropical', 'moyen', 0);
      expect(attr(ROOM_TANKS_ATTRIBUTE)).toBe('2');
      expect(attr(ROOM_SUPPORTS_ATTRIBUTE)).toBe('1');
      const catalog = host().roomCatalog();
      expect(catalog.message).toBeNull();
      expect(catalog.tanks[1]).toEqual({
        id: 1,
        name: 'Bac tropical',
        animals: 0,
        shown: false,
        on: 'Commode 1',
      });
      expect(catalog.supports).toEqual([{ id: 0, name: 'Commode 1', occupied: true }]);
      const room = saved();
      expect(room.tanks.map((t) => t.placement?.supportId ?? null)).toEqual([null, 0]);
      expect(host().world).toBe(world);
      // Meuble occupé : refus en clair.
      host().roomLayout.removeSupport(0);
      expect(host().roomCatalog().message).toBe(ROOM_LAYOUT_MESSAGES['support-occupe']);
      expect(attr(ROOM_SUPPORTS_ATTRIBUTE)).toBe('1');
    });

    it('étagère d’animalerie : deux bacs sur deux niveaux, nommés par niveau (#419)', async () => {
      await withRoom();
      host().roomLayout.addSupport('etagere-animalerie');
      host().roomLayout.addTank('tropical', 'moyen', 0);
      host().roomLayout.addTank('tropical', 'moyen', 0);
      expect(host().roomCatalog().message).toBeNull();
      expect(attr(ROOM_TANKS_ATTRIBUTE)).toBe('3');
      expect(
        host()
          .roomCatalog()
          .tanks.map((t) => t.on),
      ).toEqual([null, 'Étagère d’animalerie 1, niveau 1', 'Étagère d’animalerie 1, niveau 2']);
      expect(saved().tanks.map((t) => t.placement?.level ?? null)).toEqual([null, null, 1]);
      expect(supportPlaceLabel({ id: 2, kind: 'commode', x: 0, z: 0, quarter: 0 }, 0, fr)).toBe(
        'Commode 3',
      );
      expect(ROOM_LAYOUT_MESSAGES['trop-haut']).toContain('trop haut');
    });

    it('refus : valeurs inconnues, plus de place, bac affiché ; pièce masquée : sans effet', async () => {
      await withRoom();
      host().roomLayout.addSupport('lit');
      expect(host().roomCatalog().message).toBe(ROOM_LAYOUT_MESSAGES['position-invalide']);
      host().roomLayout.addTank('tropical', 'nano', null);
      expect(host().roomCatalog().message).toBe(ROOM_LAYOUT_MESSAGES['position-invalide']);
      host().roomLayout.addTank('tropical', 'petit', 4);
      expect(host().roomCatalog().message).toBe(ROOM_LAYOUT_MESSAGES['meuble-inconnu']);
      host().roomLayout.removeTank(0);
      expect(attr(ROOM_TANKS_ATTRIBUTE)).toBe('1');
      host().roomLayout.addSupport('commode');
      host().roomLayout.addTank('tropical', 'grand', 0);
      expect(host().roomCatalog().message).toBe(ROOM_LAYOUT_MESSAGES['aucune-place']);
      host().setRoomShown(false);
      host().roomLayout.addSupport('commode');
      expect(attr(ROOM_SUPPORTS_ATTRIBUTE)).toBe('1');
    });

    it('retirer un bac rangé l’enlève aussi des mondes rangés', async () => {
      await withRoom();
      host().setEnvironment('recif');
      host().setEnvironment('tropical');
      expect(attr(ROOM_TANKS_ATTRIBUTE)).toBe('2');
      const reef = host()
        .roomCatalog()
        .tanks.find((t) => !t.shown)!;
      expect(reef.animals).toBeGreaterThan(0);
      host().roomLayout.removeTank(reef.id);
      expect(attr(ROOM_TANKS_ATTRIBUTE)).toBe('1');
      expect(saved().tanks).toHaveLength(1);
      // Revenir au récif crée un bac neuf, d'identifiant nouveau.
      host().setEnvironment('recif');
      expect(
        host()
          .roomCatalog()
          .tanks.map((t) => t.id),
      ).toEqual([0, reef.id + 1]);
    });

    it('agrandir le bac affiché contre la commode est refusé (#311)', async () => {
      await withRoom();
      host().roomLayout.addSupport('commode');
      const before = host().tankDimensions();
      host().setTankDimensions({ width: 2, height: 0.9, depth: 0.9 });
      expect(host().tankDimensions()).toEqual(before);
      expect(host().roomCatalog().message).toBe(ROOM_LAYOUT_MESSAGES.chevauchement);
      host().setTankDimensions({ width: 0.6, height: 0.5, depth: 0.3 });
      expect(host().tankDimensions()).toEqual({ width: 0.6, height: 0.5, depth: 0.3 });
    });
  });

  describe('liste des bacs, sélection et transfert (#306)', () => {
    const host = () => fixture.componentInstance;
    const attr = (name: string) => (fixture.nativeElement as HTMLElement).getAttribute(name);
    const saved = () => {
      const result = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      if (!result.ok) {
        throw new Error(result.error);
      }
      return result;
    };

    async function twoTanks(): Promise<void> {
      await create('?seed=8');
      setCanvasSize(800, 600);
      frames.flush(0);
      host().setEnvironment('recif');
      host().setEnvironment('tropical');
    }

    it('liste les bacs ; sélectionner le récif change le monde affiché et les signaux', async () => {
      await twoTanks();
      const list = host().tankList();
      expect(list.map((t) => [t.id, t.environment, t.selected])).toEqual([
        [0, 'tropical', true],
        [1, 'recif', false],
      ]);
      expect(attr(SELECTED_TANK_ATTRIBUTE)).toBe('0');
      const neons = host().population().neon;
      expect(neons).toBeGreaterThan(0);
      host().tanks.select(1);
      expect(host().environment()).toBe('recif');
      expect(host().population().neon).toBe(0);
      expect(host().population().clown).toBeGreaterThan(0);
      expect(attr(SELECTED_TANK_ATTRIBUTE)).toBe('1');
      expect(
        host()
          .tankList()
          .map((t) => t.selected),
      ).toEqual([false, true]);
      expect(saved().selectedTankId).toBe(1);
      // Bac inconnu ou déjà sélectionné : sans effet.
      host().tanks.select(9);
      host().tanks.select(1);
      expect(host().environment()).toBe('recif');
    });

    it('l’alerte d’un bac non sélectionné reste dans la liste', async () => {
      await twoTanks();
      host().tanks.select(1);
      // Nitrites très hauts dans le récif affiché, puis retour au bac tropical.
      (host().world!.water as { nitrite: number }).nitrite = 50;
      host().tanks.select(0);
      const reef = host()
        .tankList()
        .find((t) => t.id === 1)!;
      expect(reef.selected).toBe(false);
      expect(reef.worst).toBe('critique');
      expect(host().tankList()[0].worst).toBeNull();
    });

    it('transfert refusé vers l’eau de mer : message, rien ne bouge', async () => {
      await twoTanks();
      const before = host().population().neon;
      host().tanks.transferAnimal('neon', 1);
      expect(host().tankNotice()?.kind).toBe('erreur');
      expect(host().tankNotice()?.text).toContain('Les néons ne vivent pas');
      expect(host().population().neon).toBe(before);
      // Espèce absente du bac affiché.
      host().tanks.transferAnimal('clown', 1);
      expect(host().tankNotice()?.text).toBe('Aucun animal de cette espèce ici');
    });

    it('transfert accepté vers un bac posé : départ en place, arrivée enregistrée', async () => {
      await twoTanks();
      host().setRoomShown(true);
      host().roomLayout.addTank('tropical', 'petit', null);
      const posed = host()
        .roomCatalog()
        .tanks.find((t) => t.on !== null)!;
      const world = host().world!;
      const before = host().population().neon;
      host().tanks.transferAnimal('neon', posed.id);
      expect(host().tankNotice()?.kind).toBe('info');
      expect(host().tankNotice()?.text).toContain('Néon transféré dans « Bac tropical »');
      expect(host().world).toBe(world);
      expect(host().population().neon).toBe(before - 1);
      const entry = host()
        .tankList()
        .find((t) => t.id === posed.id)!;
      expect(entry.animals).toBe(1);
      expect(entry.selectable).toBe(false);
      const tank = saved().room.tanks.find((t) => t.id === posed.id)!;
      expect(tank.world.entities.map((e) => e.species)).toEqual(['neon']);
      // Un bac posé ne se sélectionne pas encore (lot 3b).
      host().tanks.select(posed.id);
      expect(host().environment()).toBe('tropical');
      expect(host().tankNotice()?.text).toContain('pas encore sélectionnable');
    });

    it('transfert d’un amphibien vers une eau traitée (#374) : avertissement dans le message', async () => {
      await create('?seed=8');
      setCanvasSize(800, 600);
      frames.flush(0);
      host().setEnvironment('paludarium');
      // Sel resté dans l'eau du paludarium (traitement antérieur), puis bac rangé.
      (host().world!.water as { salt?: number }).salt = 5;
      host().setEnvironment('eaufroide');
      const palu = host()
        .tankList()
        .find((t) => t.environment === 'paludarium')!;
      host().tanks.transferAnimal('axolotl', palu.id);
      expect(host().tankNotice()?.kind).toBe('info');
      expect(host().tankNotice()?.text).toContain(
        'Eau traitée au sel : toxique pour les axolotls (peau qui absorbe les produits)',
      );
    });

    it('transfert vers un bac rangé : l’animal y est au retour, santé gardée', async () => {
      await create('?seed=8');
      setCanvasSize(800, 600);
      frames.flush(0);
      host().setEnvironment('paludarium');
      host().setEnvironment('eaufroide');
      const axolotls = host().population().axolotl;
      expect(axolotls).toBeGreaterThan(0);
      const palu = host()
        .tankList()
        .find((t) => t.environment === 'paludarium')!;
      // Le dernier axolotl est malade : il le reste après le transfert.
      const entities = host().world!.entities as unknown as { species: string; health: number }[];
      const last = entities.filter((e) => e.species === 'axolotl').at(-1)!;
      last.health = 0.3;
      host().tanks.transferAnimal('axolotl', palu.id);
      expect(host().tankNotice()?.kind).toBe('info');
      expect(host().population().axolotl).toBe(axolotls - 1);
      host().tanks.select(palu.id);
      expect(host().environment()).toBe('paludarium');
      expect(host().population().axolotl).toBe(1);
      const arrived = host().world!.entities.find((e) => e.species === 'axolotl')!;
      expect(arrived.health).toBe(0.3);
    });
  });

  describe('tous les bacs vivants et renommage (#316)', () => {
    const host = () => fixture.componentInstance;
    const saved = () => {
      const result = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      if (!result.ok) {
        throw new Error(result.error);
      }
      return result;
    };
    /** `n` images à 60 par seconde à partir de `from` ms ; renvoie l'instant de la dernière. */
    function run(n: number, from = 0): number {
      let now = from;
      for (let i = 1; i <= n; i++) {
        now = from + (i * 1000) / 60;
        frames.flush(now);
      }
      return now;
    }

    async function twoTanks(): Promise<void> {
      await create('?seed=8');
      setCanvasSize(800, 600);
      frames.flush(0);
      host().setEnvironment('recif');
      host().setEnvironment('tropical');
    }

    it('le bac rangé avance avec le bac affiché, par lots, sans toucher au bac affiché', async () => {
      await twoTanks();
      const shown = host().world!;
      run(240);
      expect(host().world).toBe(shown);
      const tick = shown.tick;
      expect(tick).toBeGreaterThan(200);
      // Rattrapé au plus tard au changement de bac : même nombre de pas.
      host().tanks.select(1);
      expect(host().world!.environment).toBe('recif');
      expect(host().world!.tick).toBe(tick);
      expect(saved().room.tanks.map((t) => t.world.tick)).toEqual([tick, tick]);
    }, 15_000);

    it('le bac affiché est identique avec ou sans autres bacs (état haché)', async () => {
      await create('?seed=8');
      setCanvasSize(800, 600);
      frames.flush(0);
      run(240);
      const alone = serializeWorld(host().world!);
      fixture.destroy();
      saveStorage = new MemoryStorage();
      await twoTanks();
      run(240);
      expect(serializeWorld(host().world!)).toBe(alone);
    }, 15_000);

    it('un animal transféré dans un bac posé a faim avec le temps (liste)', async () => {
      await twoTanks();
      host().setRoomShown(true);
      host().roomLayout.addTank('tropical', 'petit', null);
      const posed = host()
        .roomCatalog()
        .tanks.find((t) => t.on !== null)!;
      host().tanks.transferAnimal('neon', posed.id);
      const entry = () =>
        host()
          .tankList()
          .find((t) => t.id === posed.id)!;
      const before = entry().hunger!;
      run(1200);
      expect(entry().hunger!).toBeGreaterThan(before);
      // La sauvegarde rattrape d'abord les autres bacs : le bac posé est à l'heure.
      host().tanks.rename(posed.id, 'Nano');
      const tank = saved().room.tanks.find((t) => t.id === posed.id)!;
      expect(tank.name).toBe('Nano');
      expect(tank.world.tick).toBe(host().world!.tick);
    }, 15_000);

    it('en capture, rien n’avance hors du bac affiché', async () => {
      await create('?seed=8&capture=1&t=2');
      setCanvasSize(800, 600);
      frames.flush(0);
      run(60);
      // Mondes rangés : dans le contrôleur des bacs de la pièce depuis #696.
      const stash = (host() as unknown as { tanks: { stash: Map<string, unknown> } }).tanks.stash;
      expect(stash.size).toBe(0);
    });

    it('renommer un bac : liste, sauvegarde ; nom vide ou trop long refusé', async () => {
      await twoTanks();
      host().tanks.rename(1, '  Récif   du salon ');
      expect(host().tankList()[1].name).toBe('Récif du salon');
      expect(saved().room.tanks[1].name).toBe('Récif du salon');
      host().tanks.rename(1, '   ');
      expect(host().tankNotice()).toEqual({
        kind: 'erreur',
        text: 'Nom refusé : de 1 à 40 caractères',
      });
      host().tanks.rename(1, 'x'.repeat(41));
      expect(host().tankList()[1].name).toBe('Récif du salon');
      host().tanks.rename(9, 'Bac');
      expect(host().tankNotice()?.kind).toBe('erreur');
      // Le nom survit au changement de bac et au rechargement de la sauvegarde.
      host().tanks.select(1);
      host().tanks.select(0);
      expect(host().tankList()[1].name).toBe('Récif du salon');
      fixture.destroy();
      await create();
      expect(host().tankList()[1].name).toBe('Récif du salon');
    });
  });

  describe('population (#69)', () => {
    const host = () => fixture.componentInstance;
    const exposed = () => (fixture.nativeElement as HTMLElement).getAttribute(POPULATION_ATTRIBUTE);

    it('formatPopulation : espece:n, dans l’ordre des espèces', () => {
      const counts = {
        neon: 12,
        guppy: 0,
        corydora: 6,
        koi: 2,
        axolotl: 1,
        grenouille: 3,
        triton: 2,
        clown: 0,
        chirurgien: 0,
        rasbora: 0,
        tetra: 0,
        kuhli: 0,
        gourami: 0,
        platy: 0,
        danio: 0,
        ancistrus: 0,
        otocinclus: 0,
        braise: 0,
        molly: 0,
        miel: 0,
        chromis: 0,
        gobie: 0,
        gramma: 0,
        crevette: 0,
        blennie: 0,
        xipho: 0,
        cerise: 0,
        neritine: 0,
        rouge: 0,
        nuage: 0,
      };
      expect(formatPopulation(counts)).toBe(
        'neon:12,guppy:0,corydora:6,koi:2,axolotl:1,grenouille:3,triton:2,clown:0,chirurgien:0,rasbora:0,tetra:0,kuhli:0,gourami:0,platy:0,danio:0,ancistrus:0,otocinclus:0,braise:0,molly:0,miel:0,chromis:0,gobie:0,gramma:0,crevette:0,blennie:0,xipho:0,cerise:0,neritine:0,rouge:0,nuage:0',
      );
      // Espèces d'un environnement (#88) : seulement elles, dans leur ordre.
      expect(formatPopulation(counts, ['koi'])).toBe('koi:2');
    });

    it('applyPopulation : ordre de l’URL, bornes, espèce inconnue ou hors de l’environnement ignorée', () => {
      const world = createDefaultWorld(42);
      applyPopulation(world, [
        { species: 'koi', count: 3 },
        { species: 'neon', count: 999 },
        { species: 'constructor', count: 1 },
        { species: 'guppy', count: 2 },
      ]);
      expect(world).toEqual(
        setPopulation(setPopulation(createDefaultWorld(42), 'neon', 999), 'guppy', 2),
      );
    });

    it('applyCaptureFurniture : éléments lâchés dans l’ordre, inconnus ou refusés ignorés (#188)', () => {
      const room = { shown: true, cabinetHeight: 0.75 };
      const furnished = applyCaptureFurniture(room, DEFAULT_TANK, [
        { kind: 'etagere', x: -1.25, z: -0.17, quarter: 0 },
        { kind: 'lit', x: -2, z: 1, quarter: 0 }, // type inconnu
        { kind: 'plante-pot', x: 0, z: 0, quarter: 0 }, // sur le meuble du bac
        { kind: 'plante-pot', x: -1.4, z: -0.17, quarter: 0 }, // sur l'étagère
      ]);
      expect(furnished.items).toEqual([
        { kind: 'etagere', x: -1.25, z: -0.17, quarter: 0 },
        { kind: 'plante-pot', x: -1.4, z: -0.17, quarter: 0, elevation: 0.8 },
      ]);
      expect(room).toEqual({ shown: true, cabinetHeight: 0.75 });
      expect(applyCaptureFurniture(room, DEFAULT_TANK, [])).toEqual(room);
    });

    it('applyCaptureWoods : bois valides ajoutés au décor, invalides ignorés (#169)', () => {
      const world = createDefaultWorld(42);
      const before = world.decor.length;
      applyCaptureWoods(world, [
        { x: 0.05, z: 0.1, rotation: 0.3, scale: 1, seed: 7 },
        { x: 9, z: 0, rotation: 0, scale: 1, seed: 1 }, // hors du bac
        { x: 0, z: 0, rotation: 0, scale: 9, seed: 1 }, // échelle hors bornes
        { x: 0, z: 0, rotation: 0, scale: 1, seed: 2 ** 40 }, // graine invalide
      ]);
      expect(world.decor).toHaveLength(before + 1);
      expect(world.decor[before]).toEqual({
        kind: 'wood',
        x: 0.05,
        z: 0.1,
        rotation: 0.3,
        scale: 1,
        seed: 7,
      });
      expect(world.obstacles).toHaveLength(createDefaultWorld(42).obstacles.length + 1);
      // Sans bois valide : monde inchangé.
      const untouched = createDefaultWorld(42);
      applyCaptureWoods(untouched, [{ x: 9, z: 9, rotation: 0, scale: 1, seed: 1 }]);
      expect(untouched).toEqual(createDefaultWorld(42));
    });

    it('expose les effectifs et leurs maximums au démarrage', async () => {
      await create('?seed=3');
      expect(exposed()).toBe(
        `neon:${NEON.defaultPopulation},guppy:${GUPPY.defaultPopulation},corydora:${CORYDORA.defaultPopulation},rasbora:0,tetra:0,kuhli:0,gourami:0,platy:0,danio:0,ancistrus:0,otocinclus:0,braise:0,molly:0,miel:0,xipho:0,cerise:0,neritine:0`,
      );
      expect(host().population()).toEqual({
        neon: NEON.defaultPopulation,
        guppy: GUPPY.defaultPopulation,
        corydora: CORYDORA.defaultPopulation,
        koi: 0,
        axolotl: 0,
        grenouille: 0,
        triton: 0,
        clown: 0,
        chirurgien: 0,
        rasbora: 0,
        tetra: 0,
        kuhli: 0,
        gourami: 0,
        platy: 0,
        danio: 0,
        ancistrus: 0,
        otocinclus: 0,
        braise: 0,
        molly: 0,
        miel: 0,
        chromis: 0,
        gobie: 0,
        gramma: 0,
        crevette: 0,
        blennie: 0,
        xipho: 0,
        cerise: 0,
        neritine: 0,
        rouge: 0,
        nuage: 0,
      });
      // Plafonds techniques, ramenés sous la capacité du bac pour les espèces du milieu (#809).
      const technical: PopulationCounts = {
        neon: NEON.maxPopulation,
        guppy: GUPPY.maxPopulation,
        corydora: CORYDORA.maxPopulation,
        koi: KOI.maxPopulation,
        axolotl: AXOLOTL.maxPopulation,
        grenouille: GRENOUILLE.maxPopulation,
        triton: TRITON.maxPopulation,
        clown: CLOWN.maxPopulation,
        chirurgien: CHIRURGIEN.maxPopulation,
        rasbora: RASBORA.maxPopulation,
        tetra: TETRA.maxPopulation,
        kuhli: KUHLI.maxPopulation,
        gourami: GOURAMI.maxPopulation,
        platy: PLATY.maxPopulation,
        danio: DANIO.maxPopulation,
        ancistrus: ANCISTRUS.maxPopulation,
        otocinclus: OTOCINCLUS.maxPopulation,
        braise: BRAISE.maxPopulation,
        molly: MOLLY.maxPopulation,
        miel: MIEL.maxPopulation,
        chromis: CHROMIS.maxPopulation,
        gobie: GOBIE.maxPopulation,
        gramma: GRAMMA.maxPopulation,
        crevette: CREVETTE.maxPopulation,
        blennie: BLENNIE.maxPopulation,
        xipho: XIPHO.maxPopulation,
        cerise: CERISE.maxPopulation,
        neritine: NERITINE.maxPopulation,
        rouge: ROUGE.maxPopulation,
        nuage: NUAGE.maxPopulation,
      };
      const world = host().world!;
      expect(host().populationMax()).toEqual(
        capacityLimits(
          { liters: tankCapacity(world).liters, population: populationOf(world) },
          environmentById('tropical').species,
          technical,
        ).limits,
      );
    });

    it('setPopulation : ajoute et retire sans remettre la simulation à zéro', async () => {
      await create('?seed=3');
      setCanvasSize(800, 600);
      for (let i = 1; i <= 60; i++) {
        frames.flush((i * 1000) / 60);
      }
      const world = host().world!;
      const tick = world.tick;
      expect(tick).toBeGreaterThan(0);
      const before = structuredClone(world);
      host().setPopulation('neon', 15);
      host().setPopulation('corydora', 0);
      // Même objet monde (avancé en place), même temps, même décor.
      expect(host().world).toBe(world);
      expect(world.tick).toBe(tick);
      expect(world.decor).toEqual(before.decor);
      expect(world).toEqual(setPopulation(setPopulation(before, 'neon', 15), 'corydora', 0));
      expect(exposed()).toBe(
        `neon:15,guppy:${GUPPY.defaultPopulation},corydora:0,rasbora:0,tetra:0,kuhli:0,gourami:0,platy:0,danio:0,ancistrus:0,otocinclus:0,braise:0,molly:0,miel:0,xipho:0,cerise:0,neritine:0`,
      );
      expect(host().population().neon).toBe(15);
    }, 15_000);

    it('setPopulation : effectif invalide ou espèce inconnue ignorés', async () => {
      await create('?seed=3');
      const before = structuredClone(host().world);
      host().setPopulation('neon', 2.5);
      host().setPopulation('neon', -1);
      host().setPopulation('requin' as never, 3);
      // Le koï ne vit pas dans le bac tropical (#88).
      host().setPopulation('koi', 3);
      expect(host().world).toEqual(before);
    });

    it('mode décor (#278) : toute espèce, badge, état de soin en pause puis repris', async () => {
      await create('?seed=3&vitesse=0');
      const element = fixture.nativeElement as HTMLElement;
      expect(host().careMode()).toBe('soins');
      expect(element.getAttribute('data-aqfish-mode')).toBe('soins');
      const water = structuredClone(host().world!.water);
      host().setCareMode('decor');
      expect(host().careMode()).toBe('decor');
      expect(host().world!.careMode).toBe('decor');
      expect(element.getAttribute('data-aqfish-mode')).toBe('decor');
      // Le koï, d’eau froide, s’ajoute au bac tropical en mode décor.
      host().setPopulation('koi', 2);
      expect(host().population().koi).toBe(2);
      expect(exposed()).toContain(',koi:2');
      expect(
        host()
          .tankList()
          .find((tank) => tank.selected)?.mode,
      ).toBe('decor');
      host().setCareMode('soins');
      expect(host().world!.careMode).toBe('soins');
      expect(host().world!.water).toEqual(water);
      // Retour en soins : le koï est gardé (lot 1), mais on n’en ajoute plus.
      host().setPopulation('koi', 4);
      expect(host().population().koi).toBe(2);
      host().setCareMode('aquarium' as never);
      expect(host().world!.careMode).toBe('soins');
    });

    it('retour en soins, « Tout retirer » (#278, lot 2) : seuls les animaux listés partent', async () => {
      await create('?seed=3&vitesse=0');
      host().setCareMode('decor');
      host().setPopulation('koi', 2);
      const kept = host()
        .world!.entities.filter((fish) => fish.species !== 'koi')
        .map((fish) => [fish.id, fish.hunger, fish.health]);
      const water = structuredClone(host().world!.water);
      host().returnToCare(['koi']);
      expect(host().world!.careMode).toBe('soins');
      expect(host().careMode()).toBe('soins');
      expect(host().population().koi).toBe(0);
      expect(exposed()).not.toContain('koi');
      expect(host().world!.entities.map((fish) => [fish.id, fish.hunger, fish.health])).toEqual(
        kept,
      );
      expect(host().world!.water).toEqual(water);
      // En soins, sans effet.
      const before = structuredClone(host().world);
      host().returnToCare(['neon']);
      expect(host().world).toEqual(before);
    });

    it('mode=decor : bac affiché en mode décor, population= admet toute espèce', async () => {
      await create('?capture=1&seed=42&mode=decor&population=koi:2');
      expect(host().world!.careMode).toBe('decor');
      expect(host().population().koi).toBe(2);
      await create('?capture=1&seed=42&population=koi:2');
      expect(host().world!.careMode).toBeUndefined();
      expect(host().population().koi).toBe(0);
    });

    it('population= : appliqué à t = 0, avant d’avancer (capture comme hors capture)', async () => {
      await create('?capture=1&seed=42&time=2&population=neon:3,guppy:0,corydora:1');
      let expected = setPopulation(createDefaultWorld(42), 'neon', 3);
      expected = setPopulation(setPopulation(expected, 'guppy', 0), 'corydora', 1);
      expect(host().world).toEqual(advance(expected, 120));
      expect(exposed()).toBe(
        'neon:3,guppy:0,corydora:1,rasbora:0,tetra:0,kuhli:0,gourami:0,platy:0,danio:0,ancistrus:0,otocinclus:0,braise:0,molly:0,miel:0,xipho:0,cerise:0,neritine:0',
      );
    });

    it('en capture : setPopulation est sans effet ; avant le démarrage aussi', async () => {
      const instance = TestBed.createComponent(AquariumHost).componentInstance;
      expect(() => instance.setPopulation('neon', 3)).not.toThrow();
      await create('?capture=1&seed=42');
      const before = structuredClone(host().world);
      host().setPopulation('neon', 3);
      expect(host().world).toEqual(before);
    });
  });

  describe('panneau de contrôle (#52)', () => {
    const host = () => fixture.componentInstance;
    const attr = (name: string) => (fixture.nativeElement as HTMLElement).getAttribute(name);
    /** Avance de `seconds` secondes réelles, image par image à 60 Hz, depuis `from` ms. */
    function run(seconds: number, from = 0): number {
      const frames60 = Math.round(seconds * 60);
      for (let i = 1; i <= frames60; i++) {
        frames.flush(from + (i * 1000) / 60);
      }
      return from + seconds * 1000;
    }

    it('vitesse 0 : le monde s’arrête, le rendu continue ; ×1 reprend', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(host().speed()).toBe(1);
      expect(attr(SPEED_ATTRIBUTE)).toBe('1');
      let now = run(0.5);
      expect(host().world?.tick).toBe(30);
      host().setSpeed(0);
      expect(attr(SPEED_ATTRIBUTE)).toBe('0');
      const renders = renderers[0].renders;
      const hour = host().hour;
      now = run(1, now);
      expect(host().world?.tick).toBe(30);
      expect(host().hour).toBe(hour);
      expect(renderers[0].renders).toBe(renders + 60);
      host().setSpeed(1);
      run(0.5, now);
      expect(host().world?.tick).toBe(60);
    }, 15_000);

    it('vitesse ×2 et ×0,5 : deux fois plus et deux fois moins de pas, même pas fixe', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      host().setSpeed(2);
      let now = run(1);
      expect(host().world?.tick).toBe(120);
      host().setSpeed(0.5);
      now = run(1, now);
      expect(host().world?.tick).toBe(150);
      // ×4 : la caméra suit toujours le temps réel (transition non accélérée).
      host().setSpeed(4);
      run(0.25, now);
      expect(host().world?.tick).toBe(210);
    }, 15_000);

    it('vitesse invalide, en capture ou avant le démarrage : sans effet', async () => {
      // Avant le démarrage (aucune image encore rendue, pas de monde).
      const early = TestBed.createComponent(AquariumHost);
      early.componentInstance.setSpeed(0);
      early.componentInstance.setDecorVisible(false);
      expect(early.componentInstance.speed()).toBe(1);
      expect(early.componentInstance.decorVisible()).toBe(true);
      early.destroy();
      await create();
      host().setSpeed(3);
      host().setSpeed(Number.NaN);
      expect(host().speed()).toBe(1);
      fixture.destroy();
      await create('?capture=1&time=1');
      host().setSpeed(0);
      expect(host().speed()).toBe(1);
      expect(attr(SPEED_ATTRIBUTE)).toBe('1');
    });

    it('heure du panneau : quart d’heure de l’éclairage, horloge figée puis remise en marche', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(host().clockHour()).toBe(12);
      expect(host().clockFrozen()).toBe(false);
      host().freezeClockAt(14.5);
      const now = run(0.1);
      expect(host().clockHour()).toBe(14.5);
      expect(host().clockFrozen()).toBe(true);
      host().setClockRunning(false); // déjà figée : rien ne change
      expect(host().clockFrozen()).toBe(true);
      host().setClockRunning(true);
      expect(host().clockFrozen()).toBe(false);
      expect(attr('data-aqfish-hour-frozen')).toBe('false');
      host().setClockRunning(true); // déjà en marche
      expect(host().clockFrozen()).toBe(false);
      // 2,5 s réelles à ×4 = 10 s simulées = 0,2 h : 14:42 ⇒ quart d’heure 14:45.
      host().setSpeed(4);
      run(2.5, now);
      expect(host().hour).toBeCloseTo(14.7, 2);
      expect(host().clockHour()).toBe(14.75);
      host().setClockRunning(false);
      expect(host().clockFrozen()).toBe(true);
    }, 15_000);

    it('heure= : clockFrozen vrai dès le démarrage', async () => {
      await create('?heure=6');
      expect(host().clockFrozen()).toBe(true);
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(host().clockHour()).toBe(6);
    });

    it('décor : masqué puis réaffiché, exposé dans data-aqfish-decor ; sans effet en capture', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      expect(attr(DECOR_ATTRIBUTE)).toBe('true');
      const world = host().world;
      host().setDecorVisible(false);
      expect(host().decorVisible()).toBe(false);
      expect(attr(DECOR_ATTRIBUTE)).toBe('false');
      // La simulation n'est pas touchée : le décor reste un obstacle.
      expect(host().world).toBe(world);
      expect(host().world?.obstacles.length).toBeGreaterThan(0);
      host().setDecorVisible(true);
      expect(attr(DECOR_ATTRIBUTE)).toBe('true');
      fixture.destroy();
      await create('?capture=1');
      setCanvasSize(800, 600);
      frames.flush(0);
      const renders = renderers.at(-1)!.renders;
      host().setDecorVisible(false);
      expect(host().decorVisible()).toBe(true);
      frames.flush(1000);
      expect(renderers.at(-1)!.renders).toBe(renders);
    });
  });

  describe('filtre de rendu (#33)', () => {
    const host = () => fixture.componentInstance;
    const exposedFilter = () =>
      (fixture.nativeElement as HTMLElement).getAttribute(FILTER_ATTRIBUTE);
    const stored = () => window.localStorage.getItem(RENDER_FILTER_STORAGE_KEY);

    it('pixel art par défaut, exposé dans data-aqfish-filter', async () => {
      await create();
      expect(host().filter()).toBe('pixel');
      expect(exposedFilter()).toBe('pixel');
    });

    it('reprend le choix mémorisé au démarrage', async () => {
      window.localStorage.setItem(RENDER_FILTER_STORAGE_KEY, 'aucun');
      await create();
      expect(host().filter()).toBe('aucun');
      expect(exposedFilter()).toBe('aucun');
    });

    it('un choix mémorisé invalide est ignoré', async () => {
      window.localStorage.setItem(RENDER_FILTER_STORAGE_KEY, 'flou');
      await create();
      expect(host().filter()).toBe('pixel');
    });

    it('filtre= dans l’URL prime sur le choix mémorisé', async () => {
      window.localStorage.setItem(RENDER_FILTER_STORAGE_KEY, 'aucun');
      await create('?filtre=pixel');
      expect(host().filter()).toBe('pixel');
    });

    it('en capture, le choix mémorisé est ignoré ; filtre=aucun est appliqué', async () => {
      window.localStorage.setItem(RENDER_FILTER_STORAGE_KEY, 'aucun');
      await create('?capture=1');
      expect(host().filter()).toBe('pixel');
      fixture.destroy();
      await create('?capture=1&filtre=aucun');
      expect(host().filter()).toBe('aucun');
    });

    it('bascule à chaud : mémorise, conserve monde et caméra, rend une nouvelle image', async () => {
      await create();
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(100);
      const world = host().world;
      const tick = world!.tick;
      const camera = (fixture.nativeElement as HTMLElement).getAttribute(CAMERA_ATTRIBUTE);

      host().toggleFilter();
      expect(host().filter()).toBe('aucun');
      expect(exposedFilter()).toBe('aucun');
      expect(stored()).toBe('aucun');
      expect(host().world).toBe(world);
      expect(host().world!.tick).toBe(tick);
      expect((fixture.nativeElement as HTMLElement).getAttribute(CAMERA_ATTRIBUTE)).toBe(camera);
      expect(renderers).toHaveLength(1);

      host().toggleFilter();
      expect(host().filter()).toBe('pixel');
      expect(stored()).toBe('pixel');
    });

    it('en capture : la bascule rend une nouvelle image mais ne mémorise rien', async () => {
      await create('?capture=1');
      setCanvasSize(800, 600);
      frames.flush();
      expect(renderers[0].renders).toBe(1);
      expect(frames.pending.size).toBe(1); // signal « prêt »
      frames.flush();
      host().setFilter('aucun');
      frames.flush();
      expect(renderers[0].renders).toBe(2);
      expect(stored()).toBeNull();
    });

    it('stockage indisponible : la bascule fonctionne quand même (repli en mémoire)', async () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Quota dépassé', 'QuotaExceededError');
      });
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('Accès refusé', 'SecurityError');
      });
      await create();
      expect(host().filter()).toBe('pixel');
      expect(() => host().toggleFilter()).not.toThrow();
      expect(host().filter()).toBe('aucun');
    });

    it('sans effet avant le démarrage ou après la destruction', async () => {
      setSearch('');
      fixture = TestBed.createComponent(AquariumHost);
      host().setFilter('aucun'); // avant afterNextRender
      expect(host().filter()).toBe('pixel');
      await fixture.whenStable();
      fixture.destroy();
      host().toggleFilter();
      expect(host().filter()).toBe('pixel');
      expect(stored()).toBeNull();
    });
  });

  it('libère tout à la destruction : boucle annulée, renderer libéré, signal retiré', async () => {
    await create();
    setCanvasSize(800, 600);
    frames.flush();
    frames.flush();
    expect(isCaptureReady()).toBe(true);
    expect(frames.pending.size).toBe(1);

    fixture.destroy();

    expect(frames.pending.size).toBe(0);
    expect(renderers[0].disposed).toBe(true);
    expect(isCaptureReady()).toBe(false);
    window.dispatchEvent(new Event('resize'));
    expect(frames.pending.size).toBe(0);
  });
  describe('sauvegarde (#70)', () => {
    const host = () => fixture.componentInstance;
    const element = () => fixture.nativeElement as HTMLElement;
    const memory = () => saveStorage as MemoryStorage;

    /** Écrit dans le stockage la sauvegarde d'un bassin avancé, à vitesse ×2, figé à 18 h. */
    function storePond(): string {
      const world = setPopulation(advance(createDefaultWorld(11, 'bassin'), 600), 'koi', 3);
      const text = serializeWorld(world, { speed: 2, clock: createDayClock(18, 1200, true) });
      memory().data.set(SAVE_STORAGE_KEY, text);
      return text;
    }

    it('changer d’environnement (#277) : enregistré aussitôt avec le monde quitté, restauré au démarrage', async () => {
      await create();
      host().setPopulation('neon', 2);
      const tropical = serializeWorld(host().world!);
      host().setEnvironment('bassin');
      // Schéma 2 (#264, ADR 0069) : un bac par environnement visité, le bassin sélectionné.
      const stored = JSON.parse(memory().data.get(SAVE_STORAGE_KEY)!) as {
        schema: number;
        selectedTankId: number;
        tanks: { id: number; world: { environment: string } }[];
      };
      expect(stored.schema).toBe(3);
      expect(stored.tanks.map((t) => [t.id, t.world.environment])).toEqual([
        [0, 'tropical'],
        [1, 'bassin'],
      ]);
      expect(stored.selectedTankId).toBe(1);
      host().setPopulation('koi', 1);
      // Sauvegarde automatique (minuterie ou `pagehide` en vrai).
      host().saveNow();
      fixture.destroy();
      // Rechargement : le bassin est affiché, le bac tropical attend tel qu'il a été quitté.
      await create();
      expect(host().environment()).toBe('bassin');
      expect(host().population().koi).toBe(1);
      host().setEnvironment('tropical');
      expect(serializeWorld(host().world!)).toBe(tropical);
      expect(host().population().neon).toBe(2);
    });

    it('schéma 2 (#264) : bac sélectionné affiché, identifiants et noms gardés à la sauvegarde', async () => {
      const room = createRoom(21, ['tropical', 'recif']);
      const named = {
        ...room,
        tanks: [room.tanks[0]!, { ...room.tanks[1]!, name: 'Mon récif' }],
      };
      memory().data.set(SAVE_STORAGE_KEY, serializeRoom(named, 1));
      await create();
      expect(host().environment()).toBe('recif');
      host().setEnvironment('tropical');
      host().setEnvironment('bassin');
      const stored = JSON.parse(memory().data.get(SAVE_STORAGE_KEY)!) as {
        selectedTankId: number;
        nextTankId: number;
        tanks: { id: number; name: string; world: { environment: string; seed: number } }[];
      };
      expect(stored.tanks.map((t) => [t.id, t.name, t.world.environment])).toEqual([
        [0, 'Bac tropical', 'tropical'],
        [1, 'Mon récif', 'recif'],
        [2, 'Bassin', 'bassin'],
      ]);
      expect([stored.selectedTankId, stored.nextTankId]).toEqual([2, 3]);
      // Aucune copie de l'ancien schéma : la sauvegarde lue était déjà au schéma 2.
      expect(memory().data.has(LEGACY_SAVE_STORAGE_KEY)).toBe(false);
    });

    it('schéma 1 restauré (#264) : copie gardée, réécrit au schéma 3 (#793)', async () => {
      const legacy = storePond();
      await create();
      expect(host().environment()).toBe('bassin');
      host().saveNow();
      expect(memory().data.get(LEGACY_SAVE_STORAGE_KEY)).toBe(legacy);
      expect(memory().data.get(SAVE_STORAGE_KEY)).toMatch(/^\{"format":"aqfish","schema":3,/);
    });

    it('import (#277) : remplace aussi les mondes des autres environnements', async () => {
      await create('?seed=6');
      host().setEnvironment('recif');
      host().setEnvironment('tropical');
      const pond = setPopulation(createDefaultWorld(8, 'bassin'), 'koi', 4);
      const text = serializeWorld(createDefaultWorld(8), DEFAULT_SAVE_SETTINGS, [pond]);
      expect(host().importSave(text)).toBe(true);
      host().setEnvironment('bassin');
      expect(host().world).toEqual(pond);
      // Le récif visité avant l'import est oublié : monde de départ de la graine importée.
      host().setEnvironment('recif');
      expect(host().world).toEqual(createDefaultWorld(8, 'recif'));
    });

    it('sans sauvegarde : monde neuf, sauvegarde automatique active', async () => {
      await create();
      expect(host().world).toEqual(createDefaultWorld(42));
      expect(host().saveStatus()).toBe('active');
      expect(element().getAttribute(SAVE_ATTRIBUTE)).toBe('active');
    });

    it('vitesse= prime sur la vitesse de la sauvegarde, le monde restauré est gardé (#232)', async () => {
      const text = storePond();
      await create('?vitesse=0');
      const expected = parseSaveWorlds(text);
      expect(host().world).toEqual(expected.ok ? expected.world : null);
      expect(host().speed()).toBe(0);
      expect(element().getAttribute(SPEED_ATTRIBUTE)).toBe('0');
    });

    const savedSpeed = () => {
      host().saveNow();
      const saved = parseSaveWorlds(memory().data.get(SAVE_STORAGE_KEY)!);
      return saved.ok ? saved.settings.speed : null;
    };

    it('vitesse= : la vitesse de la sauvegarde précédente reste enregistrée (#243)', async () => {
      storePond();
      await create('?vitesse=0');
      expect(savedSpeed()).toBe(2);
      expect(host().speed()).toBe(0);
    });

    it('vitesse= sans sauvegarde : la vitesse par défaut est enregistrée, puis celle choisie (#243)', async () => {
      await create('?vitesse=0');
      expect(savedSpeed()).toBe(DEFAULT_SIM_SPEED);
      host().setSpeed(0);
      expect(savedSpeed()).toBe(0);
    });

    it('vitesse= puis import : la vitesse importée s’applique et s’enregistre (#243)', async () => {
      await create('?vitesse=0');
      const settings = { ...DEFAULT_SAVE_SETTINGS, speed: 0.5 as const };
      expect(host().importSave(serializeWorld(createDefaultWorld(8), settings))).toBe(true);
      expect(host().speed()).toBe(0.5);
      expect(savedSpeed()).toBe(0.5);
    });

    it('restaure au démarrage le monde, la population, la vitesse et l’heure', async () => {
      const text = storePond();
      await create();
      const expected = parseSaveWorlds(text);
      expect(expected.ok).toBe(true);
      expect(host().world).toEqual(expected.ok ? expected.world : null);
      expect(host().environment()).toBe('bassin');
      expect(host().population().koi).toBe(3);
      expect(host().speed()).toBe(2);
      expect(element().getAttribute(SPEED_ATTRIBUTE)).toBe('2');
      expect(host().clockFrozen()).toBe(true);
      expect(host().hour).toBe(18);
      expect(host().activePreset()).toBe('top');
    });

    it('heure= prime sur l’heure sauvegardée ; seed=, environnement= ou population= sur le monde', async () => {
      storePond();
      await create('?heure=6');
      expect(host().environment()).toBe('bassin');
      expect(host().hour).toBe(6);
      fixture.destroy();
      for (const search of ['?seed=11', '?environnement=tropical', '?population=neon:2']) {
        await create(search);
        expect(host().environment()).toBe('tropical');
        expect(host().world!.tick).toBe(0);
        fixture.destroy();
      }
    });

    it('rendu des granulés (#117) : voxels par défaut (#226), bascule enregistrée et restaurée', async () => {
      await create();
      expect(host().foodStyle()).toBe('voxels');
      expect(element().getAttribute(FOOD_STYLE_ATTRIBUTE)).toBe('voxels');
      host().toggleFoodStyle();
      expect(host().foodStyle()).toBe('points');
      expect(element().getAttribute(FOOD_STYLE_ATTRIBUTE)).toBe('points');
      const saved = parseSaveWorlds(memory().data.get(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.settings.foodStyle).toBe('points');
      // Valeur inconnue ignorée.
      host().setFoodStyle('cubes' as never);
      expect(host().foodStyle()).toBe('points');
      fixture.destroy();
      await create();
      expect(host().foodStyle()).toBe('points');
      expect(element().getAttribute(FOOD_STYLE_ATTRIBUTE)).toBe('points');
    });

    it('rendu des granulés : granules= en capture seulement, bouton sans effet', async () => {
      await create('?capture=1&seed=3&granules=points');
      expect(host().foodStyle()).toBe('points');
      host().toggleFoodStyle();
      expect(host().foodStyle()).toBe('points');
      fixture.destroy();
      await create('?granules=points');
      expect(host().foodStyle()).toBe('voxels');
    });

    it('en mode capture : le stockage n’est ni lu ni écrit', async () => {
      storePond();
      const reads = memory().reads;
      await create('?capture=1&seed=3');
      expect(host().world).toEqual(createDefaultWorld(3));
      expect(host().saveNow()).toBeNull();
      host().exportSave();
      expect(host().importSave(serializeWorld(createDefaultWorld(1)))).toBe(false);
      window.dispatchEvent(new Event('pagehide'));
      expect(memory().reads).toBe(reads);
      expect(memory().writes).toBe(0);
      expect(host().saveStatus()).toBeNull();
      expect(element().hasAttribute(SAVE_ATTRIBUTE)).toBe(false);
    });

    it('sauvegarde illisible : monde neuf et message d’erreur', async () => {
      memory().data.set(SAVE_STORAGE_KEY, '{"format":"aqfish","schema":99}');
      await create();
      expect(host().world).toEqual(createDefaultWorld(42));
      expect(host().saveMessage()?.kind).toBe('erreur');
      expect(host().saveMessage()?.text).toMatch(/illisible/);
    });

    it('écrit à intervalle et quand la page est quittée ou masquée', async () => {
      const interval = vi.spyOn(window, 'setInterval');
      await create('');
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(1000);
      const call = interval.mock.calls.find(([, delay]) => delay === AUTOSAVE_INTERVAL_MS);
      expect(call).toBeDefined();
      (call![0] as () => void)();
      const saved = parseSaveWorlds(memory().data.get(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world).toEqual(host().world);
      host().feedAtCenter();
      window.dispatchEvent(new Event('pagehide'));
      const afterPagehide = parseSaveWorlds(memory().data.get(SAVE_STORAGE_KEY)!);
      expect(afterPagehide.ok && afterPagehide.world.food.length).toBe(FOOD_PER_DROP);
      const writes = memory().writes;
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
      delete (document as unknown as Record<string, unknown>)['visibilityState'];
      expect(memory().writes).toBe(writes + 1);
      // Plus aucune écriture après la destruction.
      fixture.destroy();
      window.dispatchEvent(new Event('pagehide'));
      expect(memory().writes).toBe(writes + 1);
    });

    it('stockage indisponible ou plein : l’application continue et le signale', async () => {
      saveStorage = null;
      await create();
      expect(host().saveNow()).toBe('indisponible');
      expect(element().getAttribute(SAVE_ATTRIBUTE)).toBe('indisponible');
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(500);
      expect(host().world!.tick).toBeGreaterThan(0);
      fixture.destroy();
      saveStorage = new MemoryStorage(10);
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [AquariumHost],
        providers: [
          { provide: SAVE_STORAGE, useFactory: () => saveStorage },
          {
            provide: AQUARIUM_RENDERER_FACTORY,
            useValue: (canvas: HTMLCanvasElement) => new FakeRenderer(canvas),
          },
        ],
      });
      await create();
      expect(host().saveNow()).toBe('plein');
      expect(host().saveStatus()).toBe('plein');
    });

    it('importSave : remplace le monde et les réglages, puis enregistre', async () => {
      await create('?seed=4');
      // Bassin à 7 koïs (population de départ d'avant #811) : au-delà de sa capacité.
      const world = advance(setPopulation(createDefaultWorld(8, 'bassin'), 'koi', 7), 300);
      expect(
        host().importSave(
          serializeWorld(world, { speed: 0.5, clock: createDayClock(3, 1200, false) }),
        ),
      ).toBe(true);
      expect(host().world).toEqual(world);
      expect(host().environment()).toBe('bassin');
      expect(host().speed()).toBe(0.5);
      expect(host().clockFrozen()).toBe(false);
      // Bac au-delà de sa capacité (ADR 0172) : signalé, aucun koï retiré (#809).
      expect(host().saveMessage()?.kind).toBe('info');
      expect(host().saveMessage()?.text).toMatch(
        /^Aquarium importé\. Bac au-delà de sa capacité \(\d+ %\).*Aucun animal n’a été retiré/,
      );
      expect(host().world!.entities).toHaveLength(world.entities.length);
      expect(renderers).toHaveLength(2);
      expect(renderers[0].disposed).toBe(true);
      expect(element().getAttribute(TICK_ATTRIBUTE)).toBe('300');
      expect(memory().data.has(SAVE_STORAGE_KEY)).toBe(true);
    });

    it('importSave refusé : le bac en cours est intact et l’erreur est affichée', async () => {
      await create('?seed=4');
      const world = host().world;
      const snapshot = structuredClone(world);
      for (const text of ['pas du json', '{"format":"aqfish","schema":2}', '{"__proto__":{}}']) {
        expect(host().importSave(text)).toBe(false);
        expect(host().saveMessage()?.kind).toBe('erreur');
        expect(host().saveMessage()?.text).toMatch(/^Import refusé : /);
      }
      expect(host().world).toBe(world);
      expect(host().world).toEqual(snapshot);
      expect(renderers).toHaveLength(1);
      host().rejectImport('fichier trop volumineux');
      expect(host().saveMessage()?.text).toBe('Import refusé : fichier trop volumineux.');
    });

    it('exportSave : télécharge la sauvegarde du monde courant', async () => {
      await create('?seed=6');
      host().setSpeed(4);
      let blob: Blob | null = null;
      const createUrl = vi.fn((b: Blob) => {
        blob = b;
        return 'blob:aqfish';
      });
      Object.assign(window.URL, { createObjectURL: createUrl, revokeObjectURL: vi.fn() });
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        expect(this.download).toBe(SAVE_FILE_NAME);
        expect(this.href).toBe('blob:aqfish');
      });
      host().exportSave();
      expect(click).toHaveBeenCalledOnce();
      const result = parseSaveWorlds(await blob!.text());
      expect(result.ok && result.world).toEqual(host().world);
      expect(result.ok && result.settings.speed).toBe(4);
      expect(host().saveMessage()?.kind).toBe('info');
      delete (window.URL as unknown as Record<string, unknown>)['createObjectURL'];
      delete (window.URL as unknown as Record<string, unknown>)['revokeObjectURL'];
      host().exportSave();
      expect(host().saveMessage()?.kind).toBe('erreur');
    });

    it('takePhoto (#479) : PNG agrandi par un entier, monde et horloge inchangés', async () => {
      await create('?seed=6');
      setCanvasSize(600, 300);
      frames.flush(0);
      frames.flush(100);
      const renderer = renderers[renderers.length - 1] as FakeRenderer & {
        readRenderTargetPixels: AquariumRenderer['readRenderTargetPixels'];
      };
      const reads: [number, number][] = [];
      renderer.readRenderTargetPixels = (_t, _x, _y, width, height, buffer) => {
        reads.push([width, height]);
        buffer.fill(200);
      };
      const put = vi.fn();
      let created: [number, number] | null = null;
      const getContext = vi
        .spyOn(HTMLCanvasElement.prototype, 'getContext')
        .mockImplementation(function (this: HTMLCanvasElement) {
          return {
            createImageData: (w: number, h: number) => {
              created = [w, h];
              return { data: new Uint8ClampedArray(w * h * 4) };
            },
            putImageData: put,
          } as unknown as CanvasRenderingContext2D;
        });
      let sizes: [number, number] | null = null;
      const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
        this: HTMLCanvasElement,
        cb: BlobCallback,
        type?: string,
      ) {
        sizes = [this.width, this.height];
        expect(type).toBe('image/png');
        cb(new Blob(['png'], { type: 'image/png' }));
      });
      Object.assign(window.URL, {
        createObjectURL: vi.fn(() => 'blob:photo'),
        revokeObjectURL: vi.fn(),
      });
      const names: string[] = [];
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        names.push(this.download);
      });
      const world = structuredClone(host().world);
      const tick = element().getAttribute(TICK_ATTRIBUTE);
      const clock = host().clockHour();

      expect(host().takePhoto()).toBe(true);

      // Cible 200 × 100 (600 × 300 / PIXEL_SIZE), agrandie par 10 → bornée à 8.
      expect(reads).toEqual([[200, 100]]);
      expect(created).toEqual([1600, 800]);
      expect(sizes).toEqual([1600, 800]);
      expect(put).toHaveBeenCalledOnce();
      expect(click).toHaveBeenCalledOnce();
      expect(names[0]).toMatch(/^aqfish-\d{4}-\d{2}-\d{2}-\d{6}\.png$/);
      expect(host().world).toEqual(world);
      expect(element().getAttribute(TICK_ATTRIBUTE)).toBe(tick);
      expect(host().clockHour()).toBe(clock);
      getContext.mockRestore();
      toBlob.mockRestore();
      click.mockRestore();
      delete (window.URL as unknown as Record<string, unknown>)['createObjectURL'];
      delete (window.URL as unknown as Record<string, unknown>)['revokeObjectURL'];
    });

    it('takePhoto (#503) : encodage refusé (toBlob rend null), message bref puis effacé', async () => {
      await create('?seed=6');
      setCanvasSize(600, 300);
      frames.flush(0);
      const renderer = renderers[renderers.length - 1] as FakeRenderer & {
        readRenderTargetPixels: AquariumRenderer['readRenderTargetPixels'];
      };
      renderer.readRenderTargetPixels = () => undefined;
      const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
        () =>
          ({
            createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
            putImageData: () => undefined,
          }) as unknown as CanvasRenderingContext2D,
      );
      let pending: BlobCallback | null = null;
      const toBlob = vi
        .spyOn(HTMLCanvasElement.prototype, 'toBlob')
        .mockImplementation((cb: BlobCallback) => {
          pending = cb;
        });
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click');
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        expect(host().photoNotice()).toBeNull();
        // La photo est produite ; l'encodage, asynchrone, échoue ensuite.
        expect(host().takePhoto()).toBe(true);
        expect(host().photoNotice()).toBeNull();
        pending!(null);
        expect(host().photoNotice()).toBe(PHOTO_FAILED_MESSAGE);
        expect(click).not.toHaveBeenCalled();
        vi.advanceTimersByTime(PHOTO_NOTICE_MS - 1);
        expect(host().photoNotice()).toBe(PHOTO_FAILED_MESSAGE);
        vi.advanceTimersByTime(1);
        expect(host().photoNotice()).toBeNull();
        // Un nouvel échec, puis une nouvelle photo : le message est effacé dès la demande.
        expect(host().takePhoto()).toBe(true);
        pending!(null);
        expect(host().photoNotice()).toBe(PHOTO_FAILED_MESSAGE);
        expect(host().takePhoto()).toBe(true);
        expect(host().photoNotice()).toBeNull();
        // Hôte détruit avant la fin de l'encodage : aucun message, aucune minuterie.
        fixture.destroy();
        pending!(null);
        expect(vi.getTimerCount()).toBe(0);
      } finally {
        vi.useRealTimers();
        getContext.mockRestore();
        toBlob.mockRestore();
        click.mockRestore();
      }
    });

    it('takePhoto (#503) : relecture qui lève, message bref ; la vue reste utilisable', async () => {
      await create('?seed=6');
      setCanvasSize(600, 300);
      frames.flush(0);
      const renderer = renderers[renderers.length - 1] as FakeRenderer & {
        readRenderTargetPixels: AquariumRenderer['readRenderTargetPixels'];
      };
      renderer.readRenderTargetPixels = () => {
        throw new Error('contexte perdu');
      };
      expect(host().takePhoto()).toBe(false);
      expect(host().photoNotice()).toBe(PHOTO_FAILED_MESSAGE);
      expect(() => frames.flush(100)).not.toThrow();
    });

    it('takePhoto (#479) : refusée sans relecture possible, sans canvas 2D, ou en capture', async () => {
      await create('?seed=6');
      setCanvasSize(600, 300);
      frames.flush(0);
      // Le double de renderer ne sait pas relire une cible.
      expect(host().takePhoto()).toBe(false);
      const renderer = renderers[renderers.length - 1] as FakeRenderer & {
        readRenderTargetPixels: AquariumRenderer['readRenderTargetPixels'];
      };
      renderer.readRenderTargetPixels = () => undefined;
      const getContext = vi
        .spyOn(HTMLCanvasElement.prototype, 'getContext')
        .mockImplementation(() => null);
      expect(host().takePhoto()).toBe(false);
      getContext.mockRestore();
      fixture.destroy();
      await create('?capture=1&seed=6');
      expect(host().takePhoto()).toBe(false);
    });
  });

  describe('édition de la pièce (#188)', () => {
    const host = () => fixture.componentInstance;
    const element = () => fixture.nativeElement as HTMLElement;
    const items = () => host().room().items ?? [];
    const savedItems = () => {
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      return saved.ok ? (saved.settings.room?.items ?? []) : null;
    };
    const SHELF = { kind: 'etagere', x: -1.25, z: -0.17, quarter: 0 } as const;
    const viewOf = (h: AquariumHost) => (h as unknown as { view: AquariumView }).view;

    async function editRoom(): Promise<void> {
      await create('?seed=4');
      host().setRoomShown(true);
      host().decorEdit.setEditing(true);
    }

    it('outils de la pièce seulement pièce dessinée ; masquer la pièce rend la sélection', async () => {
      await create('?seed=4');
      host().decorEdit.setEditing(true);
      expect(host().roomEditable()).toBe(false);
      host().decorEdit.setTool('etagere');
      expect(host().decorTool()).toBe('rock');
      host().setRoomShown(true);
      expect(host().roomEditable()).toBe(true);
      host().decorEdit.setTool('etagere');
      expect(host().decorTool()).toBe('etagere');
      host().decorEdit.editAt({ kind: 'floor', x: SHELF.x, z: SHELF.z });
      expect(host().roomSelection()).toBe(0);
      host().setRoomShown(false);
      expect(host().roomSelection()).toBeNull();
      expect(host().decorTool()).toBe('select');
      expect(element().getAttribute(ROOM_SELECTION_ATTRIBUTE)).toBe('aucun');
    });

    it('pose sur le parquet puis sur l’étagère, sélectionne, enregistre et restitue', async () => {
      await editRoom();
      host().decorEdit.setTool('etagere');
      host().decorEdit.editAt({ kind: 'floor', x: SHELF.x, z: SHELF.z });
      expect(items()).toEqual([SHELF]);
      expect(element().getAttribute(ROOM_COUNT_ATTRIBUTE)).toBe('1');
      expect(element().getAttribute(ROOM_SELECTION_ATTRIBUTE)).toBe('0');
      expect(viewOf(host()).roomSelection).toBe(0);
      host().decorEdit.setTool('plante-pot');
      // Clic sur l'étagère avec la plante : elle se pose dessus.
      host().decorEdit.editAt({ kind: 'room-item', index: 0, x: -1.4, z: -0.17 });
      expect(items()[1]).toEqual({
        kind: 'plante-pot',
        x: -1.4,
        z: -0.17,
        quarter: 0,
        elevation: 0.8,
      });
      expect(host().roomSelection()).toBe(1);
      expect(savedItems()).toEqual(items());
      // Parquet hors de la pièce ou sur le meuble du bac : refus, rien ne change.
      host().decorEdit.editAt({ kind: 'floor', x: 0, z: 0.1 });
      expect(items()).toHaveLength(2);
      expect(host().decorRefused()).toBe(true);
      fixture.destroy();
      await create();
      expect(items()).toHaveLength(2);
      expect(element().getAttribute(ROOM_COUNT_ATTRIBUTE)).toBe('2');
    });

    it('sélection exclusive avec le décor ; le parquet désélectionne', async () => {
      await editRoom();
      host().decorEdit.setTool('etagere');
      host().decorEdit.editAt({ kind: 'floor', x: SHELF.x, z: SHELF.z });
      host().decorEdit.editAt({ kind: 'item', index: 1 });
      expect(host().decorSelection()).toBe(1);
      expect(host().roomSelection()).toBeNull();
      host().decorEdit.setTool('select');
      host().decorEdit.editAt({ kind: 'room-item', index: 0, x: SHELF.x, z: SHELF.z });
      expect(host().roomSelection()).toBe(0);
      expect(host().decorSelection()).toBeNull();
      host().decorEdit.editAt({ kind: 'floor', x: 1.5, z: 1 });
      expect(host().roomSelection()).toBeNull();
      host().roomEdit.select(7);
      expect(host().roomSelection()).toBeNull();
    });

    it('sélectionner un élément de la pièce ne pose sa sélection qu’une fois (#202)', async () => {
      await editRoom();
      host().decorEdit.setTool('etagere');
      host().decorEdit.editAt({ kind: 'floor', x: SHELF.x, z: SHELF.z });
      host().decorEdit.editAt({ kind: 'item', index: 1 });
      expect(host().decorSelection()).toBe(1);
      const view = viewOf(host());
      const setRoomSelection = vi.spyOn(view, 'setRoomSelection');
      host().roomEdit.select(0);
      expect(setRoomSelection.mock.calls).toEqual([[0]]);
      expect(host().decorSelection()).toBeNull();
      expect(view.decorSelection).toBeNull();
      expect(view.roomSelection).toBe(0);
    });

    it('tourne d’un quart de tour, sans changer la taille ; supprimer fait retomber', async () => {
      await editRoom();
      host().decorEdit.setTool('etagere');
      host().decorEdit.editAt({ kind: 'floor', x: SHELF.x, z: SHELF.z });
      host().decorEdit.setTool('plante-pot');
      host().decorEdit.editAt({ kind: 'room-item', index: 0, x: -1.4, z: -0.17 });
      host().roomEdit.select(0);
      expect(host().decorEdit.scaleSelected(1)).toBe(false);
      // Un quart de tour : l'étagère (80 × 30) entrerait dans le mur ; un demi-tour passe.
      expect(host().decorEdit.rotateSelected(1)).toBe(false);
      expect(host().decorRefused()).toBe(true);
      host().roomEdit.select(1);
      expect(host().decorEdit.rotateSelected(-1)).toBe(true);
      expect(items()[1].quarter).toBe(3);
      expect(items()[1].elevation).toBe(0.8);
      host().roomEdit.select(0);
      expect(host().decorEdit.deleteSelected()).toBe(true);
      expect(items()).toEqual([{ kind: 'plante-pot', x: -1.4, z: -0.17, quarter: 3 }]);
      expect(host().roomSelection()).toBeNull();
      expect(savedItems()).toEqual(items());
    });

    it('glisser : aperçu de la pose, appliquée au relâchement, sinon pièce rendue', async () => {
      await editRoom();
      host().decorEdit.setTool('etagere');
      host().decorEdit.editAt({ kind: 'floor', x: SHELF.x, z: SHELF.z });
      host().decorEdit.setTool('plante-pot');
      host().decorEdit.editAt({ kind: 'room-item', index: 0, x: -1.4, z: -0.17 });
      const before = host().room();
      host().roomEdit.startDrag(0);
      host().roomEdit.moveDrag(0, -2.2, 0.6);
      // Pendant le geste, la pièce n'est pas encore changée.
      expect(host().room()).toBe(before);
      host().roomEdit.moveDrag(0, 0, 0); // meuble du bac : refusé, aperçu précédent gardé
      host().roomEdit.endDrag(0, true);
      expect(items()).toEqual([
        { ...SHELF, x: -2.2, z: 0.6 },
        { kind: 'plante-pot', x: -1.4, z: -0.17, quarter: 0 },
      ]);
      expect(host().roomSelection()).toBe(0);
      expect(savedItems()).toEqual(items());
      // Geste sans pose acceptée : rien ne change, refus signalé.
      const after = host().room();
      host().roomEdit.startDrag(1);
      host().roomEdit.moveDrag(1, 0, 0);
      host().roomEdit.endDrag(1, true);
      expect(host().room()).toBe(after);
      expect(host().decorRefused()).toBe(true);
      // Abandon et indice inconnu : sans effet.
      host().roomEdit.startDrag(0);
      host().roomEdit.moveDrag(0, 2, 1);
      host().roomEdit.endDrag(0, false);
      expect(host().room()).toBe(after);
      host().roomEdit.startDrag(9);
      host().roomEdit.moveDrag(9, 1, 1);
      host().roomEdit.endDrag(9, true);
      expect(host().room()).toBe(after);
    });

    it('edition-meuble= en capture : élément de la pièce sélectionné', async () => {
      await create('?capture=1&seed=3&piece=1&meubles=etagere:-1.25:-0.17:0&edition-meuble=0');
      expect(host().decorEditing()).toBe(true);
      expect(host().roomSelection()).toBe(0);
      expect(viewOf(host()).roomSelection).toBe(0);
      fixture.destroy();
      await create('?capture=1&seed=3&piece=1&meubles=etagere:-1.25:-0.17:0&edition-meuble=1');
      expect(host().roomSelection()).toBeNull();
      expect(host().decorEditing()).toBe(false);
      fixture.destroy();
      await create('?capture=1&seed=3&meubles=etagere:-1.25:-0.17:0&edition-meuble=0');
      expect(host().roomSelection()).toBeNull();
    });
  });

  describe('édition du décor (#167)', () => {
    const host = () => fixture.componentInstance;
    const element = () => fixture.nativeElement as HTMLElement;

    it('expose le décor ; entrer et sortir du mode édition', async () => {
      await create('?seed=42');
      expect(element().getAttribute(DECOR_COUNT_ATTRIBUTE)).toBe(String(TROPICAL_DECOR.length));
      expect(element().getAttribute(EDITING_ATTRIBUTE)).toBe('false');
      expect(element().getAttribute(DECOR_SELECTION_ATTRIBUTE)).toBe('aucun');
      expect(host().decorEditable()).toBe(true);
      host().decorEdit.setEditing(true);
      expect(host().decorEditing()).toBe(true);
      expect(element().getAttribute(EDITING_ATTRIBUTE)).toBe('true');
      host().decorEdit.editAt({ kind: 'item', index: 1 });
      expect(host().decorSelection()).toBe(1);
      host().decorEdit.setEditing(false);
      expect(host().decorEditing()).toBe(false);
      expect(host().decorSelection()).toBeNull();
    });

    it('hors édition, un clic n’édite rien ; un indice inexistant n’est pas sélectionné', async () => {
      await create('?seed=42');
      host().decorEdit.editAt({ kind: 'sand', x: 0, z: 0.1 });
      host().decorEdit.select(0);
      expect(host().world!.decor).toEqual(TROPICAL_DECOR);
      expect(host().decorSelection()).toBeNull();
      host().decorEdit.setEditing(true);
      host().decorEdit.select(TROPICAL_DECOR.length);
      host().decorEdit.select(-1);
      host().decorEdit.select(0.5);
      expect(host().decorSelection()).toBeNull();
      expect(host().decorEdit.deleteSelected()).toBe(false);
    });

    it('sable : pose l’élément de l’outil (sélectionné) ; outil Sélection ou hors du bac : désélectionne', async () => {
      await create('?seed=42');
      host().decorEdit.setEditing(true);
      host().decorEdit.editAt({ kind: 'sand', x: 0, z: 0.1 });
      const world = host().world!;
      expect(world.decor.length).toBe(TROPICAL_DECOR.length + 1);
      expect(world.decor.at(-1)).toMatchObject({ kind: 'rock', x: 0, z: 0.1 });
      expect(world.obstacles.length).toBe(TROPICAL_DECOR.length + 1);
      expect(host().decorSelection()).toBe(TROPICAL_DECOR.length);
      expect(element().getAttribute(DECOR_COUNT_ATTRIBUTE)).toBe(String(TROPICAL_DECOR.length + 1));
      host().decorEdit.editAt(null);
      expect(host().decorSelection()).toBeNull();
      host().decorEdit.setTool('tall');
      host().decorEdit.setTool('inconnu');
      expect(host().decorTool()).toBe('tall');
      host().decorEdit.editAt({ kind: 'sand', x: -0.3, z: 0.1 });
      expect(host().world!.decor.at(-1)).toMatchObject({ kind: 'plant', form: 'tall' });
      host().decorEdit.setTool('select');
      host().decorEdit.editAt({ kind: 'sand', x: 0.2, z: 0.1 });
      expect(host().world!.decor.length).toBe(TROPICAL_DECOR.length + 2);
      expect(host().decorSelection()).toBeNull();
      // Hors des bornes : rien n'est posé.
      host().decorEdit.setTool('rock');
      host().decorEdit.editAt({ kind: 'sand', x: 10, z: 0 });
      expect(host().world!.decor.length).toBe(TROPICAL_DECOR.length + 2);
    });

    it('décor masqué : réaffiché en entrant en édition ; masqué pendant l’édition, rien n’est posé (#176)', async () => {
      await create('?seed=42');
      host().setDecorVisible(false);
      host().decorEdit.setEditing(true);
      expect(host().decorVisible()).toBe(true);
      expect(element().getAttribute(DECOR_ATTRIBUTE)).toBe('true');
      host().setDecorVisible(false);
      host().decorEdit.editAt({ kind: 'sand', x: 0, z: 0.1 });
      expect(host().world!.decor).toEqual(TROPICAL_DECOR);
      expect(host().world!.obstacles.length).toBe(TROPICAL_DECOR.length);
      expect(host().decorSelection()).toBeNull();
      host().setDecorVisible(true);
      host().decorEdit.editAt({ kind: 'sand', x: 0, z: 0.1 });
      expect(host().world!.decor.length).toBe(TROPICAL_DECOR.length + 1);
    });

    it('supprime la sélection et enregistre aussitôt le décor édité', async () => {
      await create();
      host().decorEdit.setEditing(true);
      host().decorEdit.editAt({ kind: 'item', index: 2 });
      expect(host().decorEdit.deleteSelected()).toBe(true);
      expect(host().decorSelection()).toBeNull();
      expect(host().world!.decor).toEqual(TROPICAL_DECOR.filter((_, n) => n !== 2));
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world.decor).toEqual(host().world!.decor);
      fixture.destroy();
      await create();
      expect(host().world!.decor).toEqual(TROPICAL_DECOR.filter((_, n) => n !== 2));
    });

    it('environnement non éditable : refusé, et changer d’environnement quitte l’édition', async () => {
      await create('?seed=42');
      host().decorEdit.setEditing(true);
      host().setEnvironment('bassin');
      expect(host().decorEditing()).toBe(false);
      expect(host().decorEditable()).toBe(false);
      host().decorEdit.setEditing(true);
      expect(host().decorEditing()).toBe(false);
    });

    it('tourner et redimensionner la sélection (#168), enregistré aussitôt', async () => {
      await create();
      host().decorEdit.setEditing(true);
      expect(host().decorEdit.rotateSelected(1)).toBe(false);
      host().decorEdit.editAt({ kind: 'item', index: 2 });
      expect(host().decorEdit.rotateSelected(1)).toBe(true);
      expect(host().world!.decor[2].rotation).toBeCloseTo(
        TROPICAL_DECOR[2].rotation + DECOR_ROTATION_STEP,
        12,
      );
      expect(host().decorEdit.scaleSelected(-1)).toBe(true);
      expect(host().world!.decor[2].scale).toBe(TROPICAL_DECOR[2].scale - DECOR_SCALE_STEP);
      // La sélection reste sur l'élément modifié ; les autres sont intacts.
      expect(host().decorSelection()).toBe(2);
      expect(host().world!.decor.filter((_, n) => n !== 2)).toEqual(
        TROPICAL_DECOR.filter((_, n) => n !== 2),
      );
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world.decor[2].scale).toBe(host().world!.decor[2].scale);
      // À la borne d'échelle : rien ne change, et ce n'est pas un refus.
      while (host().decorEdit.scaleSelected(-1)) {
        // jusqu'à MIN_DECOR_SCALE
      }
      expect(host().world!.decor[2].scale).toBe(MIN_DECOR_SCALE);
      expect(host().decorRefused()).toBe(false);
    });

    it('agrandir jusqu’à pénétrer un voisin : refusé, signalé, pose inchangée', async () => {
      await create('?seed=42');
      host().decorEdit.setEditing(true);
      host().decorEdit.editAt({ kind: 'item', index: 1 });
      let n = 0;
      while (host().decorEdit.scaleSelected(1)) {
        n++;
      }
      const decor = host().world!.decor;
      expect(decor[1].scale).toBeLessThan(MAX_DECOR_SCALE);
      expect(host().decorRefused()).toBe(true);
      expect(n).toBeGreaterThan(0);
      // Une sélection efface le refus.
      host().decorEdit.select(1);
      expect(host().decorRefused()).toBe(false);
    });

    it('glisser : aperçu borné au bac, pose enregistrée au lâcher (#168)', async () => {
      await create();
      host().decorEdit.setEditing(true);
      host().decorEdit.startDrag(2);
      expect(host().decorSelection()).toBe(2);
      host().decorEdit.moveDrag(2, 0.35, 10);
      // Pendant le glissement, le monde n'a pas changé.
      expect(host().world!.decor).toEqual(TROPICAL_DECOR);
      host().decorEdit.endDrag(2, true);
      const rock = host().world!.decor[2];
      expect(rock.x).toBe(0.35);
      expect(rock.z).toBeCloseTo(DEFAULT_TANK.depth / 2 - decorFootprint(rock), 12);
      expect(host().world!.obstacles.length).toBe(TROPICAL_DECOR.length);
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world.decor[2]).toEqual(rock);
    });

    it('glisser sur un autre élément : refusé, retour à la dernière pose valide', async () => {
      await create('?seed=42');
      host().decorEdit.setEditing(true);
      host().decorEdit.startDrag(2);
      host().decorEdit.moveDrag(2, TROPICAL_DECOR[1].x, TROPICAL_DECOR[1].z);
      host().decorEdit.endDrag(2, true);
      expect(host().world!.decor).toEqual(TROPICAL_DECOR);
      expect(host().decorRefused()).toBe(true);
      // Geste abandonné (commit faux) : rien n'est enregistré, sans refus.
      host().decorEdit.startDrag(2);
      host().decorEdit.moveDrag(2, 0, 0.15);
      host().decorEdit.endDrag(2, false);
      expect(host().world!.decor).toEqual(TROPICAL_DECOR);
      expect(host().decorRefused()).toBe(false);
      // Hors édition ou indice inexistant : ignoré.
      host().decorEdit.setEditing(false);
      host().decorEdit.startDrag(2);
      host().decorEdit.moveDrag(2, 0, 0.15);
      host().decorEdit.endDrag(2, true);
      host().decorEdit.setEditing(true);
      host().decorEdit.startDrag(99);
      host().decorEdit.moveDrag(99, 0, 0.15);
      host().decorEdit.endDrag(99, true);
      expect(host().world!.decor).toEqual(TROPICAL_DECOR);
    });

    it('glisser pendant qu’un élément est supprimé : le glissement est abandonné', async () => {
      await create('?seed=42');
      host().decorEdit.setEditing(true);
      host().decorEdit.startDrag(2);
      host().decorEdit.moveDrag(2, 0, 0.15);
      expect(host().decorEdit.deleteSelected()).toBe(true);
      host().decorEdit.moveDrag(2, 0, 0.16);
      host().decorEdit.endDrag(2, true);
      expect(host().world!.decor).toEqual(TROPICAL_DECOR.filter((_, n) => n !== 2));
    });

    it('capture : edition=<indice> montre la sélection ; aucune édition possible', async () => {
      await create('?capture=1&seed=42&edition=2');
      expect(host().decorEditing()).toBe(true);
      expect(host().decorSelection()).toBe(2);
      expect(element().getAttribute(DECOR_SELECTION_ATTRIBUTE)).toBe('2');
      fixture.destroy();
      await create('?capture=1&seed=42&edition=99');
      expect(host().decorEditing()).toBe(false);
      expect(host().decorSelection()).toBeNull();
      host().decorEdit.setEditing(true);
      expect(host().decorEditing()).toBe(false);
      fixture.destroy();
      await create('?seed=42&edition=1');
      expect(host().decorEditing()).toBe(false);
    });
  });

  describe('pose par gravité (#170)', () => {
    const host = () => fixture.componentInstance;
    const element = () => fixture.nativeElement as HTMLElement;

    it('charge le moteur une fois, à la première ouverture de l’éditeur seulement', async () => {
      const loader = vi.fn(() => initDecorPhysics());
      TestBed.overrideProvider(DECOR_PHYSICS_LOADER, { useValue: loader });
      await create('?seed=42');
      expect(loader).not.toHaveBeenCalled();
      expect(element().getAttribute(DECOR_PHYSICS_ATTRIBUTE)).toBeNull();
      host().decorEdit.setEditing(true);
      expect(element().getAttribute(DECOR_PHYSICS_ATTRIBUTE)).toBe('chargement');
      await vi.waitFor(() => expect(host().decorPhysics()).toBe('pret'));
      host().decorEdit.setEditing(false);
      host().decorEdit.setEditing(true);
      expect(loader).toHaveBeenCalledTimes(1);
      expect(element().getAttribute(DECOR_PHYSICS_ATTRIBUTE)).toBe('pret');
    });

    it('un rocher lâché sur un autre s’y pose (élévation enregistrée), puis tombe à l’image', async () => {
      TestBed.overrideProvider(DECOR_PHYSICS_LOADER, { useValue: () => initDecorPhysics() });
      await create('?seed=42');
      setCanvasSize(800, 600);
      host().decorEdit.setEditing(true);
      await vi.waitFor(() => expect(host().decorPhysics()).toBe('pret'));
      const target = TROPICAL_DECOR[0];
      host().decorEdit.editAt({ kind: 'sand', x: target.x, z: target.z });
      const world = host().world!;
      const item = world.decor.at(-1)!;
      expect(item.elevation ?? 0).toBeGreaterThan(0.01);
      expect(decorItemsOverlap(item, target)).toBe(false);
      expect(host().decorDropGrounded()).toBe(false);
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world.decor.at(-1)).toEqual(item);
      // Animation de la chute sur plusieurs images : la pose enregistrée ne bouge pas.
      frames.flush(1000);
      frames.flush(1016);
      frames.flush(5000);
      expect(host().world!.decor.at(-1)).toBe(item);
    });

    /** Rocher ajouté sur `TROPICAL_DECOR[0]` (graine 42), moteur prêt, sélectionné. */
    async function stackedRock(): Promise<{ index: number; item: DecorItem }> {
      TestBed.overrideProvider(DECOR_PHYSICS_LOADER, { useValue: () => initDecorPhysics() });
      await create('?seed=42');
      host().decorEdit.setEditing(true);
      await vi.waitFor(() => expect(host().decorPhysics()).toBe('pret'));
      const target = TROPICAL_DECOR[0];
      host().decorEdit.editAt({ kind: 'sand', x: target.x, z: target.z });
      const index = host().world!.decor.length - 1;
      const item = host().world!.decor[index];
      expect(item.elevation ?? 0).toBeGreaterThan(0.01);
      expect(host().decorSelection()).toBe(index);
      return { index, item };
    }

    /** Vrai si `item`, abaissé de `drop` mètres, pénètre un autre élément de `decor`. */
    function restsOnSupport(decor: readonly DecorItem[], index: number, drop: number): boolean {
      const item = decor[index];
      const lowered = withElevation(item, Math.max(0, (item.elevation ?? 0) - drop));
      return decor.some((other, n) => n !== index && decorItemsOverlap(lowered, other));
    }

    it('réduire un rocher posé sur un autre le fait reposer sur son support, sans vide (#183)', async () => {
      const { index, item } = await stackedRock();
      expect(host().decorEdit.scaleSelected(-2)).toBe(true);
      const decor = host().world!.decor;
      const rock = decor[index];
      expect(rock.scale).toBe(item.scale - 2 * DECOR_SCALE_STEP);
      expect(rock.elevation ?? 0).toBeGreaterThan(0);
      // Posé : il ne pénètre rien, mais 3 mm plus bas il pénétrerait son support (contact du
      // moteur à `DROP_SKIN` près).
      expect(decor.every((other, n) => n === index || !decorItemsOverlap(rock, other))).toBe(true);
      expect(restsOnSupport(decor, index, 0.003)).toBe(true);
      expect(rock.elevation!).toBeLessThan(item.elevation!);
      // Sans nouvelle chute, la réduction l'aurait laissé au-dessus d'un vide.
      const kept = decor.map((other, n) =>
        n === index ? { ...rock, elevation: item.elevation } : other,
      );
      expect(restsOnSupport(kept, index, 0.003)).toBe(false);
      // Pose enregistrée telle quelle, puis chute affichée sans la modifier.
      const saved = parseSaveWorlds(saveStorage!.getItem(SAVE_STORAGE_KEY)!);
      expect(saved.ok && saved.world.decor[index]).toEqual(rock);
      frames.flush(1000);
      frames.flush(5000);
      expect(host().world!.decor[index]).toBe(rock);
    });

    it('tourner un élément posé sur un autre : il retombe et reste posé, sans vide (#183)', async () => {
      const { index } = await stackedRock();
      expect(host().decorEdit.rotateSelected(3)).toBe(true);
      const decor = host().world!.decor;
      expect(
        decor.every((other, n) => n === index || !decorItemsOverlap(decor[index], other)),
      ).toBe(true);
      const elevation = decor[index].elevation ?? 0;
      expect(elevation === 0 || restsOnSupport(decor, index, 0.003)).toBe(true);
    });

    it('un élément sur le sable tourné ou redimensionné garde exactement sa pose (#183)', async () => {
      TestBed.overrideProvider(DECOR_PHYSICS_LOADER, { useValue: () => initDecorPhysics() });
      await create('?seed=42');
      host().decorEdit.setEditing(true);
      await vi.waitFor(() => expect(host().decorPhysics()).toBe('pret'));
      host().decorEdit.editAt({ kind: 'item', index: 2 });
      expect(host().decorEdit.rotateSelected(1)).toBe(true);
      expect(host().decorEdit.scaleSelected(-1)).toBe(true);
      const rock = host().world!.decor[2];
      expect(rock).not.toHaveProperty('elevation');
      expect([rock.x, rock.z]).toEqual([TROPICAL_DECOR[2].x, TROPICAL_DECOR[2].z]);
      expect(rock.rotation).toBeCloseTo(TROPICAL_DECOR[2].rotation + DECOR_ROTATION_STEP, 12);
      expect(rock.scale).toBe(TROPICAL_DECOR[2].scale - DECOR_SCALE_STEP);
    });

    it('moteur indisponible : posé sur le sable à la position du lâcher, avec un message', async () => {
      TestBed.overrideProvider(DECOR_PHYSICS_LOADER, {
        useValue: () => Promise.reject(new Error('hors ligne')),
      });
      await create('?seed=42');
      host().decorEdit.setEditing(true);
      await vi.waitFor(() => expect(host().decorPhysics()).toBe('indisponible'));
      expect(element().getAttribute(DECOR_PHYSICS_ATTRIBUTE)).toBe('indisponible');
      host().decorEdit.editAt({ kind: 'sand', x: 0, z: 0.1 });
      expect(host().world!.decor.at(-1)).toMatchObject({ kind: 'rock', x: 0, z: 0.1 });
      expect(host().world!.decor.at(-1)).not.toHaveProperty('elevation');
      expect(host().decorDropGrounded()).toBe(true);
    });
  });

  describe('vue fond d’écran (#279)', () => {
    const element = () => fixture.nativeElement as HTMLElement;
    const host = () => fixture.componentInstance as AquariumHost;
    let fetchMock: ReturnType<typeof vi.fn>;
    const originalFetch = Object.getOwnPropertyDescriptor(window, 'fetch');

    /** `fetch` du fichier de configuration : texte donné (200), ou 404 si `null`. */
    function serveConfig(text: string | null): void {
      fetchMock = vi.fn(async () =>
        text === null
          ? ({ ok: false, text: async () => 'introuvable' } as Response)
          : ({ ok: true, text: async () => text } as Response),
      );
      Object.defineProperty(window, 'fetch', { configurable: true, value: fetchMock });
    }

    /** Laisse le chargement asynchrone de la configuration se terminer. */
    async function settle(): Promise<void> {
      for (let i = 0; i < 5; i++) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }

    afterEach(() => {
      if (originalFetch) {
        Object.defineProperty(window, 'fetch', originalFetch);
      } else {
        delete (window as unknown as Record<string, unknown>)['fetch'];
      }
      delete (window as unknown as Record<string, unknown>)['aqfishFond'];
    });

    /** Globale du paquet (`aqfish-fond.js`) sans configuration embarquée. */
    function packageGlobal(): void {
      (window as unknown as Record<string, unknown>)['aqfishFond'] = { config: null, fps: null };
    }

    it('lit aqfish-fond.json à côté de la page, en priorité sur la sauvegarde locale', async () => {
      serveConfig(serializeWorld(createDefaultWorld(9, 'bassin')));
      saveStorage!.setItem(SAVE_STORAGE_KEY, serializeWorld(createDefaultWorld(3, 'recif')));
      // Dans le paquet (globale présente) : le fichier est lu (#332).
      packageGlobal();
      await create('?fond=1');
      await settle();
      expect(fetchMock).toHaveBeenCalledWith('aqfish-fond.json', { cache: 'no-store' });
      expect(element().getAttribute(WALLPAPER_ATTRIBUTE)).toBe('fichier');
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('bassin');
      expect(renderers).toHaveLength(1);
      expect(renderers[0].pixelRatio).toBe(1);
    });

    it('fichier invalide : la sauvegarde locale', async () => {
      serveConfig('<!doctype html>');
      saveStorage!.setItem(SAVE_STORAGE_KEY, serializeWorld(createDefaultWorld(3, 'bassin')));
      packageGlobal();
      await create('?fond=1');
      await settle();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await settle();
      expect(element().getAttribute(WALLPAPER_ATTRIBUTE)).toBe('sauvegarde');
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('bassin');
    });

    it('fichier absent et sauvegarde illisible : la scène par défaut', async () => {
      serveConfig(null);
      saveStorage!.setItem(SAVE_STORAGE_KEY, '{illisible');
      packageGlobal();
      await create('?fond=1');
      await settle();
      expect(element().getAttribute(WALLPAPER_ATTRIBUTE)).toBe('defaut');
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('tropical');
    });

    it('rien à reprendre : la scène par défaut est en mode décor, sans faim (#1434)', async () => {
      serveConfig(null);
      await create('?fond=1');
      await settle();
      expect(element().getAttribute(WALLPAPER_ATTRIBUTE)).toBe('defaut');
      expect(element().getAttribute('data-aqfish-mode')).toBe('decor');
      expect(host().world!.careMode).toBe('decor');
    });

    it('sauvegarde en mode soins : son mode est gardé (#1434)', async () => {
      serveConfig(null);
      saveStorage!.setItem(SAVE_STORAGE_KEY, serializeWorld(createDefaultWorld(3)));
      await create('?fond=1');
      await settle();
      expect(element().getAttribute(WALLPAPER_ATTRIBUTE)).toBe('sauvegarde');
      expect(element().getAttribute('data-aqfish-mode')).toBe('soins');
    });

    it('hors fond d’écran, la scène par défaut reste en mode soins (#1434)', async () => {
      await create('');
      expect(element().getAttribute('data-aqfish-mode')).toBe('soins');
    });

    it('fond=1 hors du paquet, en http : aucun fichier lu (pas de 404 en console, #332)', async () => {
      serveConfig(serializeWorld(createDefaultWorld(9, 'bassin')));
      saveStorage!.setItem(SAVE_STORAGE_KEY, serializeWorld(createDefaultWorld(3, 'recif')));
      expect(window.location.protocol).not.toBe('file:');
      await create('?fond=1');
      await settle();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(element().getAttribute(WALLPAPER_ATTRIBUTE)).toBe('sauvegarde');
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('recif');
    });

    it('fetch refusé (file://) : la configuration du script aqfish-fond.js', async () => {
      fetchMock = vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      });
      Object.defineProperty(window, 'fetch', { configurable: true, value: fetchMock });
      (window as unknown as Record<string, unknown>)['aqfishFond'] = {
        config: JSON.parse(serializeWorld(createDefaultWorld(5, 'recif'))),
        fps: 24,
      };
      // Sans `fond=1` : la globale du paquet suffit à activer la vue.
      await create('');
      await settle();
      expect(element().getAttribute(WALLPAPER_ATTRIBUTE)).toBe('script');
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('recif');
    });

    it('n’écrit jamais la sauvegarde locale', async () => {
      serveConfig(null);
      await create('?fond=1');
      await settle();
      setCanvasSize(800, 600);
      for (let t = 0; t <= 2000; t += 50) {
        frames.flush(t);
      }
      window.dispatchEvent(new Event('pagehide'));
      expect((saveStorage as MemoryStorage).writes).toBe(0);
    });

    it('caméra automatique : bouge au fil du temps réel, même simulation à l’arrêt', async () => {
      serveConfig(null);
      await create('?fond=1&vitesse=0');
      await settle();
      setCanvasSize(800, 600);
      const cameraAt: Record<number, string | null> = {};
      for (let t = 0; t <= 20_000; t += 1000 / 30) {
        frames.flush(t);
        const second = Math.floor(t / 1000);
        cameraAt[second] = element().getAttribute(CAMERA_ATTRIBUTE);
      }
      expect(cameraAt[10]).not.toBe(cameraAt[0]);
      expect(cameraAt[20]).not.toBe(cameraAt[10]);
      expect(host().world!.tick).toBe(0);
      // La cible reste le centre du bac.
      const [x, , z] = element().getAttribute(CAMERA_TARGET_ATTRIBUTE)!.split(',').map(Number);
      expect(x).toBeCloseTo(0, 3);
      expect(z).toBeCloseTo(0, 3);
      // 600 images rendues : ~5 s sur la CI chargée, au ras du délai par défaut (#987).
    }, 20_000);

    it('limite les images par seconde (fps=, 30 par défaut)', async () => {
      serveConfig(null);
      await create('?fond=1');
      await settle();
      setCanvasSize(800, 600);
      for (let i = 0; i <= 600; i++) {
        frames.flush((i * 1000) / 60);
      }
      // 10 s d'un écran à 60 Hz : 300 images rendues (± la première).
      expect(Math.abs(renderers[0].renders - 300)).toBeLessThanOrEqual(2);
      fixture.destroy();

      serveConfig(null);
      await create('?fond=1&fps=15');
      await settle();
      setCanvasSize(800, 600);
      for (let i = 0; i <= 600; i++) {
        frames.flush((i * 1000) / 60);
      }
      expect(Math.abs(renderers[1].renders - 150)).toBeLessThanOrEqual(2);
      // Deux hôtes et 1 200 images : ~5 s sur la CI, au ras du délai par défaut (#451).
    }, 20_000);

    it('page masquée : aucune image demandée ; visible : la boucle repart', async () => {
      serveConfig(null);
      await create('?fond=1');
      await settle();
      setCanvasSize(800, 600);
      frames.flush(0);
      frames.flush(40);
      expect(frames.pending.size).toBe(1);
      const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(frames.pending.size).toBe(0);
      expect(element().getAttribute(WALLPAPER_PAUSED_ATTRIBUTE)).toBe('1');
      visibility.mockReturnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(frames.pending.size).toBe(1);
      expect(element().getAttribute(WALLPAPER_PAUSED_ATTRIBUTE)).toBe('0');
      // Pas de rattrapage du temps passé masqué : au plus un pas versé à la reprise.
      const tick = host().world!.tick;
      frames.flush(600_000);
      expect(host().world!.tick - tick).toBeLessThanOrEqual(1);
    });

    it('détruit avant la fin du chargement : ne démarre rien', async () => {
      let release: (r: Response) => void = () => undefined;
      fetchMock = vi.fn(() => new Promise<Response>((resolve) => (release = resolve)));
      Object.defineProperty(window, 'fetch', { configurable: true, value: fetchMock });
      // Dans le paquet : le fichier est lu, le démarrage attend sa réponse.
      packageGlobal();
      await create('?fond=1');
      expect(fetchMock).toHaveBeenCalledTimes(1);
      fixture.destroy();
      release({ ok: false, text: async () => '' } as Response);
      await settle();
      expect(renderers).toHaveLength(0);
    });

    it('l’URL qui décrit le monde prime, sans lire de fichier', async () => {
      serveConfig(serializeWorld(createDefaultWorld(9, 'bassin')));
      await create('?fond=1&environnement=recif');
      expect(fetchMock).not.toHaveBeenCalled();
      expect(element().getAttribute(ENVIRONMENT_ATTRIBUTE)).toBe('recif');
    });
  });
});
