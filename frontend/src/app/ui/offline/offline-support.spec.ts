import { describe, expect, it, vi } from 'vitest';

import {
  loadedResourceUrls,
  OFFLINE_READY_ATTRIBUTE,
  OFFLINE_READY_VALUE,
  PRECACHE_MESSAGE,
  registerOfflineSupport,
  SERVICE_WORKER_URL,
  SETTLE_STEP_MS,
  startOfflineSupport,
  type OfflineEnvironment,
  type WorkerContainer,
  type WorkerTarget,
} from './offline-support';

/** Worker factice qui répond aussitôt sur le port reçu, et garde les messages. */
function fakeWorker(): WorkerTarget & { readonly messages: unknown[] } {
  const messages: unknown[] = [];
  return {
    messages,
    postMessage(message: unknown, transfer: Transferable[]) {
      messages.push(message);
      const port = transfer[0];
      if (port instanceof MessagePort) port.postMessage({ type: 'aqfish-precache-fait' });
    },
  };
}

type Registration = Pick<WorkerContainer, 'register' | 'ready'>;

/** Conteneur dont la page est déjà contrôlée par un worker. */
function controlled(registration: Registration): WorkerContainer {
  return { ...registration, controller: {}, addEventListener: () => undefined };
}

function env(overrides: Partial<OfflineEnvironment> = {}): OfflineEnvironment {
  const worker = fakeWorker();
  return {
    container: controlled({
      register: () => Promise.resolve({}),
      ready: Promise.resolve({ active: worker }),
    }),
    loadedResources: () => ['http://localhost/main.js', 'http://localhost/styles.css'],
    onReady: vi.fn(),
    wait: () => Promise.resolve(),
    ...overrides,
  };
}

describe('Hors ligne : enregistrement du worker (ADR 0213)', () => {
  it('enregistre sw.js, envoie les fichiers chargés et signale la fin', async () => {
    const worker = fakeWorker();
    const register = vi.fn(() => Promise.resolve({}));
    const onReady = vi.fn();
    const ok = await registerOfflineSupport(
      env({
        container: controlled({ register, ready: Promise.resolve({ active: worker }) }),
        onReady,
      }),
    );
    expect(ok).toBe(true);
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL);
    expect(worker.messages).toEqual([
      {
        type: PRECACHE_MESSAGE,
        urls: ['http://localhost/main.js', 'http://localhost/styles.css'],
      },
    ]);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('sans service worker (navigateur ancien, http) : rien, sans erreur', async () => {
    const onReady = vi.fn();
    expect(await registerOfflineSupport(env({ container: null, onReady }))).toBe(false);
    expect(onReady).not.toHaveBeenCalled();
  });

  it('enregistrement refusé : rien, sans erreur', async () => {
    const onReady = vi.fn();
    const container = controlled({
      register: () => Promise.reject(new Error('refusé')),
      ready: new Promise<{ active: WorkerTarget | null }>(() => undefined),
    });
    expect(await registerOfflineSupport(env({ container, onReady }))).toBe(false);
    expect(onReady).not.toHaveBeenCalled();
  });

  it('aucun worker actif : rien', async () => {
    const onReady = vi.fn();
    const container = controlled({
      register: () => Promise.resolve({}),
      ready: Promise.resolve({ active: null }),
    });
    expect(await registerOfflineSupport(env({ container, onReady }))).toBe(false);
    expect(onReady).not.toHaveBeenCalled();
  });

  it('première visite : attend que le worker prenne la page avant de relever les fichiers', async () => {
    const worker = fakeWorker();
    let take: () => void = () => undefined;
    const loadedResources = vi.fn(() => ['http://localhost/main.js']);
    const pending = registerOfflineSupport(
      env({
        container: {
          register: () => Promise.resolve({}),
          ready: Promise.resolve({ active: worker }),
          controller: null,
          addEventListener: (_type, listener) => (take = listener),
        },
        loadedResources,
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(loadedResources).not.toHaveBeenCalled();
    expect(worker.messages).toEqual([]);
    take();
    expect(await pending).toBe(true);
    expect(worker.messages).toHaveLength(1);
  });

  it('attend la fin des chargements en cours avant d’envoyer la liste', async () => {
    const worker = fakeWorker();
    const snapshots = [
      ['a.js'],
      ['a.js', 'b.js'],
      ['a.js', 'b.js', 'c.js'],
      ['a.js', 'b.js', 'c.js'],
    ];
    let call = 0;
    const wait = vi.fn(() => Promise.resolve());
    const ok = await registerOfflineSupport(
      env({
        container: controlled({
          register: () => Promise.resolve({}),
          ready: Promise.resolve({ active: worker }),
        }),
        loadedResources: () => snapshots[Math.min(call++, snapshots.length - 1)],
        wait,
      }),
    );
    expect(ok).toBe(true);
    expect(wait).toHaveBeenCalledTimes(3);
    expect(wait).toHaveBeenCalledWith(SETTLE_STEP_MS);
    expect(worker.messages).toEqual([{ type: PRECACHE_MESSAGE, urls: ['a.js', 'b.js', 'c.js'] }]);
  });

  it('page qui charge sans fin : la liste part au bout de 30 relevés', async () => {
    const worker = fakeWorker();
    let call = 0;
    const wait = vi.fn(() => Promise.resolve());
    await registerOfflineSupport(
      env({
        container: controlled({
          register: () => Promise.resolve({}),
          ready: Promise.resolve({ active: worker }),
        }),
        loadedResources: () => Array.from({ length: ++call }, (_, i) => `f${i}.js`),
        wait,
      }),
    );
    expect(wait).toHaveBeenCalledTimes(30);
    expect(worker.messages).toHaveLength(1);
  });

  it('lit les ressources chargées dans performance', () => {
    const performance = {
      getEntriesByType: (type: string) =>
        type === 'resource'
          ? [{ name: 'http://localhost/a.js' }, { name: 'http://localhost/b.css' }]
          : [],
    } as unknown as Pick<Performance, 'getEntriesByType'>; // double minimal de Performance
    expect(loadedResourceUrls(performance)).toEqual([
      'http://localhost/a.js',
      'http://localhost/b.css',
    ]);
  });

  it('sans service worker dans le navigateur de test : la page ne porte pas l’attribut', async () => {
    startOfflineSupport(window);
    await Promise.resolve();
    expect(document.documentElement.getAttribute(OFFLINE_READY_ATTRIBUTE)).not.toBe(
      OFFLINE_READY_VALUE,
    );
  });
});
