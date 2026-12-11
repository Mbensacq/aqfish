import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { SAVE_STORAGE_KEY, type SaveStorage } from '../../core/save-storage/save-storage';
import { parseSaveWorlds, serializeRoom } from '../../sim/room-save';
import { createRoom } from '../../sim/room-state';
import { DEFAULT_SAVE_SETTINGS } from '../../sim/save';
import { createDefaultWorld } from '../../sim/world';
import type { World } from '../../sim/world-types';
import {
  AUTOSAVE_INTERVAL_MS,
  SaveShareController,
  shareBase,
  type ImportedSave,
} from './save-share-controller';

/** Traduction française, sans service : le catalogue de référence (#1038). */
const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);

/** Stockage en mémoire, qui peut refuser l'écriture. */
class MemoryStorage implements SaveStorage {
  readonly data = new Map<string, string>();
  refuse = false;
  removeItem(key: string): void {
    this.data.delete(key);
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.refuse) {
      throw new DOMException('quota', 'QuotaExceededError');
    }
    this.data.set(key, value);
  }
}

describe('SaveShareController (#696)', () => {
  let storage: MemoryStorage | null;
  let world: World | null;
  let capture: boolean;
  let loaded: ImportedSave[];
  let published: (string | null)[];
  let autosaves: number;
  let cleanups: (() => void)[];
  let saves: SaveShareController;

  const text = (w: World) =>
    serializeRoom(createRoom(1, [w.environment]), 0, DEFAULT_SAVE_SETTINGS);

  function create(): void {
    saves = new SaveShareController(
      {
        document,
        storage,
        world: () => world,
        hasView: () => true,
        isCapture: () => capture,
        isStopped: () => false,
        settings: () => DEFAULT_SAVE_SETTINGS,
        saveText: (w) => text(w),
        beforeExport: () => undefined,
        beforeAutosave: () => {
          autosaves += 1;
        },
        load: (result) => loaded.push(result),
        tankCount: () => 1,
        publishSave: (status) => published.push(status),
        onCleanup: (cleanup) => cleanups.push(cleanup),
      },
      fr,
    );
  }

  beforeEach(() => {
    storage = new MemoryStorage();
    world = createDefaultWorld(3);
    capture = false;
    loaded = [];
    published = [];
    autosaves = 0;
    cleanups = [];
    create();
  });

  afterEach(() => {
    cleanups.forEach((cleanup) => cleanup());
    vi.restoreAllMocks();
  });

  it('saveNow : écrit le texte de l’hôte et publie l’état', () => {
    expect(saves.saveNow()).toBe('active');
    expect(storage!.data.has(SAVE_STORAGE_KEY)).toBe(true);
    expect(saves.status()).toBe('active');
    expect(published).toEqual(['active']);
  });

  it('saveNow : rien avant le démarrage ni en capture', () => {
    world = null;
    expect(saves.saveNow()).toBeNull();
    world = createDefaultWorld(3);
    capture = true;
    expect(saves.saveNow()).toBeNull();
    expect(published).toEqual([]);
  });

  it('stockage plein ou absent : signalé, jamais d’exception', () => {
    storage!.refuse = true;
    expect(saves.saveNow()).toBe('plein');
    storage = null;
    create();
    expect(saves.saveNow()).toBe('indisponible');
  });

  it('readStored : sauvegarde relue, absente (null) ou illisible (null et message)', () => {
    expect(saves.readStored()).toBeNull();
    storage!.data.set(SAVE_STORAGE_KEY, text(createDefaultWorld(5, 'bassin')));
    expect(saves.readStored()?.world.environment).toBe('bassin');
    storage!.data.set(SAVE_STORAGE_KEY, 'pas du json');
    expect(saves.readStored()).toBeNull();
    expect(saves.message()?.text).toMatch(/^Sauvegarde précédente illisible, aquarium neuf/);
  });

  it('importSave : charge par l’hôte puis enregistre ; refus lisible sinon', () => {
    expect(saves.importSave('{}')).toBe(false);
    expect(saves.message()?.text).toMatch(/^Import refusé : /);
    expect(saves.importSave(text(createDefaultWorld(8, 'bassin')))).toBe(true);
    expect(loaded).toHaveLength(1);
    expect(loaded[0]!.world.environment).toBe('bassin');
    expect(saves.message()).toEqual({ kind: 'info', text: 'Aquarium importé.' });
    const saved = parseSaveWorlds(storage!.data.get(SAVE_STORAGE_KEY)!);
    expect(saved.ok).toBe(true);
    saves.rejectImport('fichier trop volumineux');
    expect(saves.message()?.text).toBe('Import refusé : fichier trop volumineux.');
  });

  it('activate : sauvegarde à intervalle et à pagehide, désabonnée au nettoyage', () => {
    const interval = vi.spyOn(window, 'setInterval');
    saves.activate(window);
    expect(saves.status()).toBe('active');
    const call = interval.mock.calls.find(([, delay]) => delay === AUTOSAVE_INTERVAL_MS);
    (call![0] as () => void)();
    window.dispatchEvent(new Event('pagehide'));
    expect(autosaves).toBe(2);
    cleanups.splice(0).forEach((cleanup) => cleanup());
    window.dispatchEvent(new Event('pagehide'));
    expect(autosaves).toBe(2);
  });

  it('suspendAutosave : dernière sauvegarde complète, puis plus aucune écriture, import compris (#1117)', () => {
    saves.activate(window);
    const before = text(world!);
    saves.suspendAutosave();
    expect(autosaves).toBe(1);
    expect(storage!.data.get(SAVE_STORAGE_KEY)).toBe(before);

    world = createDefaultWorld(9, 'bassin');
    expect(saves.saveNow()).toBeNull();
    window.dispatchEvent(new Event('pagehide'));
    expect(saves.importSave(text(createDefaultWorld(8, 'bassin')))).toBe(true);
    expect(storage!.data.get(SAVE_STORAGE_KEY)).toBe(before);
  });

  it('resumeAutosave : les écritures reprennent après une coupure (#1126)', () => {
    saves.activate(window);
    saves.suspendAutosave();
    expect(saves.saveNow()).toBeNull();
    saves.resumeAutosave();
    world = createDefaultWorld(9, 'bassin');
    expect(saves.saveNow()).toBe('active');
    expect(storage!.data.get(SAVE_STORAGE_KEY)).toBe(text(world!));
  });

  it('suspendAutosave avant activation : rien n’est écrit, les écritures suivantes sont coupées', () => {
    saves.suspendAutosave();
    expect(autosaves).toBe(0);
    expect(saves.saveNow()).toBeNull();
    expect(storage!.data.has(SAVE_STORAGE_KEY)).toBe(false);
  });

  it('shareBase : sans requête ni fragment', () => {
    expect(shareBase('https://a.test/x/?seed=1#partage=z.A')).toBe('https://a.test/x/');
  });
  describe('restart (« Recommencer à zéro »)', () => {
    let replace: ReturnType<typeof vi.fn>;

    function createWithLocation(): void {
      replace = vi.fn();
      const fakeDocument = {
        defaultView: { location: { pathname: '/aqfish/', replace } },
      } as unknown as Document;
      saves = new SaveShareController(
        {
          document: fakeDocument,
          storage,
          world: () => world,
          hasView: () => true,
          isCapture: () => capture,
          isStopped: () => false,
          settings: () => DEFAULT_SAVE_SETTINGS,
          saveText: (w) => text(w),
          beforeExport: () => undefined,
          beforeAutosave: () => undefined,
          load: (result) => loaded.push(result),
          tankCount: () => 1,
          publishSave: (status) => published.push(status),
          onCleanup: (cleanup) => cleanups.push(cleanup),
        },
        fr,
      );
    }

    it('efface la sauvegarde, coupe les suivantes et recharge sans paramètres', () => {
      createWithLocation();
      expect(saves.saveNow()).toBe('active');
      saves.restart();
      expect(storage?.getItem(SAVE_STORAGE_KEY)).toBeNull();
      expect(replace).toHaveBeenCalledWith('/aqfish/');
      // La page qui se recharge ne réécrit pas l'aquarium effacé (pagehide, onglet masqué).
      expect(saves.saveNow()).toBeNull();
      expect(storage?.getItem(SAVE_STORAGE_KEY)).toBeNull();
    });

    it('sans effacement possible, garde l’aquarium et le dit', () => {
      // Stockage sans effacement (double minimal, comme certains anciens navigateurs).
      const memory = storage!;
      memory.removeItem = () => undefined;
      memory.setItem(SAVE_STORAGE_KEY, 'texte');
      createWithLocation();
      saves.restart();
      expect(replace).not.toHaveBeenCalled();
      expect(saves.message()?.kind).toBe('erreur');
      expect(saves.saveNow()).toBe('active');
    });

    it('ne fait rien en mode capture', () => {
      capture = true;
      createWithLocation();
      saves.restart();
      expect(replace).not.toHaveBeenCalled();
    });
  });
});
