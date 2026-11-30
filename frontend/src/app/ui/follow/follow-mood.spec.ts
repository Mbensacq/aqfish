import { MOODS } from '../../sim/mood';
import { MOOD_ICON_PATHS, MOOD_ICON_SIZE, MOOD_TONES, moodView, pixelPath } from './follow-mood';

describe('affichage de l’humeur de l’animal suivi (#909)', () => {
  it('pixelPath : un carré d’unité par pixel plein, rien pour une grille vide', () => {
    expect(pixelPath(['#.', '.#'])).toBe('M0 0h1v1h-1zM1 1h1v1h-1z');
    expect(pixelPath(['...', '...'])).toBe('');
    expect(pixelPath([])).toBe('');
  });

  it('chaque humeur a une icône distincte, dans la grille de 7 × 7, et une couleur', () => {
    const paths = MOODS.map((mood) => MOOD_ICON_PATHS[mood]);
    expect(new Set(paths).size).toBe(MOODS.length);
    for (const path of paths) {
      expect(path).not.toBe('');
      for (const [, x, y] of path.matchAll(/M(\d+) (\d+)/g)) {
        expect(Number(x)).toBeLessThan(MOOD_ICON_SIZE);
        expect(Number(y)).toBeLessThan(MOOD_ICON_SIZE);
      }
    }
    for (const mood of MOODS) {
      expect(MOOD_TONES[mood]).toBeTruthy();
    }
  });

  it('moodView : mot accordé au genre de l’espèce', () => {
    expect(moodView('curieux', 'neon')).toEqual({
      mood: 'curieux',
      label: 'curieux',
      path: MOOD_ICON_PATHS.curieux,
    });
    expect(moodView('curieux', 'kuhli').label).toBe('curieuse');
  });
});
