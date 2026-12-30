import { SAVE_STORAGE_KEY } from '../../core/save-storage/save-storage';
import { serializeWorld } from '../../sim/save';
import { createWorld } from '../../sim/world';
import { loadWallpaperConfig, readLocalText } from './wallpaper-config';

/** Fenêtre minimale : protocole et `fetch` choisis par le test. */
function fakeWindow(protocol: string, fetch: (url: string) => Promise<Response>): Window {
  return { location: { protocol }, fetch } as unknown as Window;
}

/**
 * Fenêtre d'une page `file://` : `files` donne le texte de chaque adresse lisible, toute autre
 * lecture échoue ; `opened` reçoit les adresses demandées, dans l'ordre.
 */
function fileWindow(files: Readonly<Record<string, string>>, opened: string[]): Window {
  class FakeXhr {
    status = 0;
    responseText = '';
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private url = '';
    open(_method: string, url: string): void {
      this.url = url;
      opened.push(url);
    }
    overrideMimeType = vi.fn();
    send(): void {
      const text = files[this.url];
      if (text === undefined) {
        this.onerror?.();
        return;
      }
      this.responseText = text;
      this.onload?.();
    }
  }
  return { location: { protocol: 'file:' }, XMLHttpRequest: FakeXhr } as unknown as Window;
}

const ok = (text: string) => Promise.resolve(new Response(text, { status: 200 }));

describe('configuration du fond d’écran (#279, #696)', () => {
  const save = serializeWorld(createWorld(9, [{ species: 'neon', count: 1 }]));

  it('readLocalText en http : texte de la réponse', async () => {
    await expect(
      readLocalText(
        fakeWindow('http:', () => ok('{"a":1}')),
        'x.json',
      ),
    ).resolves.toBe('{"a":1}');
  });

  it('readLocalText : `null` pour une réponse en erreur ou un fetch qui échoue', async () => {
    const missing = fakeWindow('http:', () => Promise.resolve(new Response('', { status: 404 })));
    const failing = fakeWindow('http:', () => Promise.reject(new TypeError('réseau')));
    await expect(readLocalText(missing, 'x.json')).resolves.toBeNull();
    await expect(readLocalText(failing, 'x.json')).resolves.toBeNull();
  });

  it('en ligne sans globale : le fichier n’est pas lu, la sauvegarde locale sert', async () => {
    const fetch = vi.fn(() => ok(save));
    const storage = {
      getItem: (key: string) => (key === SAVE_STORAGE_KEY ? save : null),
      setItem: vi.fn(),
    };
    const choice = await loadWallpaperConfig(fakeWindow('https:', fetch), null, storage);
    expect(fetch).not.toHaveBeenCalled();
    expect(choice.source).toBe('sauvegarde');
    expect(choice.value?.world.seed).toBe(9);
  });

  it('paquet : le fichier prime sur la globale et la sauvegarde', async () => {
    const global = { config: null, fps: null };
    const choice = await loadWallpaperConfig(
      fakeWindow('https:', () => ok(save)),
      global,
      null,
    );
    expect(choice.source).toBe('fichier');
  });

  it('file:// sans fichier : absent de la liste du dossier, il n’est pas demandé (#349)', async () => {
    const opened: string[] = [];
    const win = fileWindow({ './': 'addRow("index.html","index.html")' }, opened);
    const choice = await loadWallpaperConfig(win, { config: null, fps: 30 }, null);
    expect(opened).toEqual(['./']);
    expect(choice.source).toBe('defaut');
  });

  it('file:// avec le fichier de l’utilisateur : lu en priorité sur le script (#349)', async () => {
    const files = {
      './': 'addRow("aqfish-fond.json","aqfish-fond.json")',
      'aqfish-fond.json': save,
    };
    const other = serializeWorld(createWorld(5, [{ species: 'neon', count: 1 }]));
    const choice = await loadWallpaperConfig(
      fileWindow(files, []),
      { config: other, fps: 30 },
      null,
    );
    expect(choice.source).toBe('fichier');
    expect(choice.value?.world.seed).toBe(9);
  });

  it('file:// sans liste de dossier : le fichier est lu directement (#349)', async () => {
    const opened: string[] = [];
    const win = fileWindow({ 'aqfish-fond.json': save }, opened);
    const choice = await loadWallpaperConfig(win, null, null);
    expect(opened).toEqual(['./', 'aqfish-fond.json']);
    expect(choice.source).toBe('fichier');
  });

  it('aucune source lisible : scène par défaut', async () => {
    const global = { config: null, fps: null };
    const choice = await loadWallpaperConfig(
      fakeWindow('https:', () => ok('illisible')),
      global,
      null,
    );
    expect(choice.value).toBeNull();
  });
});
