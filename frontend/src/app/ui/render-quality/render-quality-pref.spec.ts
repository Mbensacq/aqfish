import { describe, expect, it } from 'vitest';

import {
  COARSE_PIXELS_STORAGE_KEY,
  RENDER_FILTER_STORAGE_KEY,
} from '../../core/render-filter/render-filter';
import { FINE_QUALITY, setRenderQuality, SIMPLE_QUALITY } from '../../render/render-quality';
import {
  defaultRenderFilter,
  LOW_CAPACITY_STORAGE_KEY,
  readStoredLowCapacity,
  renderFilterStorageKey,
  startupQuality,
  writeStoredLowCapacity,
  type LowCapacityStorage,
  type QualityContext,
} from './render-quality-pref';

function memory(): LowCapacityStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

const refusing: LowCapacityStorage = {
  getItem: () => {
    throw new DOMException('refusé', 'SecurityError');
  },
  setItem: () => {
    throw new DOMException('refusé', 'SecurityError');
  },
};

describe('mode faible capacité mémorisé', () => {
  it('relit ce qui a été écrit', () => {
    const storage = memory();
    expect(readStoredLowCapacity(storage)).toBe(false);
    expect(writeStoredLowCapacity(storage, true)).toBe(true);
    expect(storage.data.get(LOW_CAPACITY_STORAGE_KEY)).toBe('active');
    expect(readStoredLowCapacity(storage)).toBe(true);
    writeStoredLowCapacity(storage, false);
    expect(readStoredLowCapacity(storage)).toBe(false);
  });

  it('tolère un stockage absent ou qui refuse', () => {
    expect(readStoredLowCapacity(null)).toBe(false);
    expect(readStoredLowCapacity(refusing)).toBe(false);
    expect(writeStoredLowCapacity(null, true)).toBe(false);
    expect(writeStoredLowCapacity(refusing, true)).toBe(false);
  });
});

describe('startupQuality', () => {
  const base: QualityContext = {
    param: null,
    capture: false,
    automated: false,
    wallpaper: false,
    lowCapacity: false,
  };

  it('qualité fine par défaut, simple en mode faible capacité', () => {
    expect(startupQuality(base)).toBe(FINE_QUALITY);
    expect(startupQuality({ ...base, lowCapacity: true })).toBe(SIMPLE_QUALITY);
  });

  it('captures, automates et fond d’écran gardent le rendu simple', () => {
    expect(startupQuality({ ...base, capture: true })).toBe(SIMPLE_QUALITY);
    expect(startupQuality({ ...base, automated: true })).toBe(SIMPLE_QUALITY);
    expect(startupQuality({ ...base, wallpaper: true })).toBe(SIMPLE_QUALITY);
  });

  it('qualite= prime sur tout le reste', () => {
    expect(startupQuality({ ...base, capture: true, param: 'fine' })).toBe(FINE_QUALITY);
    expect(startupQuality({ ...base, lowCapacity: true, param: 'fine' })).toBe(FINE_QUALITY);
    expect(startupQuality({ ...base, param: 'faible' })).toBe(SIMPLE_QUALITY);
    expect(startupQuality({ ...base, param: 'autre' })).toBe(FINE_QUALITY);
  });
});

describe('choix « Pixel art » selon la qualité (ADR 0195)', () => {
  it('rendu simple : clé et défaut d’avant', () => {
    setRenderQuality(SIMPLE_QUALITY);
    expect(renderFilterStorageKey()).toBe(RENDER_FILTER_STORAGE_KEY);
    expect(defaultRenderFilter()).toBe('pixel');
  });

  it('qualité fine : clé à part, rendu fin par défaut', () => {
    setRenderQuality(FINE_QUALITY);
    expect(renderFilterStorageKey()).toBe(COARSE_PIXELS_STORAGE_KEY);
    expect(defaultRenderFilter()).toBe('aucun');
    setRenderQuality(SIMPLE_QUALITY);
  });
});
