import { describe, expect, it } from 'vitest';

import {
  EMBED_HEIGHT_MESSAGE,
  embedHeightMessage,
  fullTankUrl,
  isEmbedFragment,
} from './embed-mode';

describe('module intégrable : mode (#918)', () => {
  it('ne s’ouvre que sur le fragment exact #integrer', () => {
    expect(isEmbedFragment('#integrer')).toBe(true);
    expect(isEmbedFragment('')).toBe(false);
    expect(isEmbedFragment('#')).toBe(false);
    expect(isEmbedFragment('#integrer-plus')).toBe(false);
    expect(isEmbedFragment('#INTEGRER')).toBe(false);
    expect(isEmbedFragment('#bac=abc')).toBe(false);
  });

  it('mène au bac complet : adresse du site sans requête ni fragment', () => {
    expect(fullTankUrl({ origin: 'https://exemple.org', pathname: '/aqfish/' })).toBe(
      'https://exemple.org/aqfish/',
    );
    expect(fullTankUrl({ origin: 'http://localhost:4300', pathname: '/' })).toBe(
      'http://localhost:4300/',
    );
  });

  it('message de hauteur : seulement le type et la hauteur entière, jamais négative', () => {
    expect(embedHeightMessage(812.2)).toEqual({ type: EMBED_HEIGHT_MESSAGE, hauteur: 813 });
    expect(embedHeightMessage(600)).toEqual({ type: 'aqfish:hauteur', hauteur: 600 });
    expect(embedHeightMessage(0).hauteur).toBe(0);
    expect(embedHeightMessage(-4).hauteur).toBe(0);
    expect(Object.keys(embedHeightMessage(10))).toEqual(['type', 'hauteur']);
  });
});
