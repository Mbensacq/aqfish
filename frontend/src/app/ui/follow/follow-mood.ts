import { moodLabel, type Mood } from '../../sim/mood';
import type { SpeciesId } from '../../sim/species';
import { SPECIES_LABELS } from '../../sim/species-catalog';

/**
 * Affichage de l'humeur de l'animal suivi (#909) : icône en pixels (7 × 7) et couleur de la
 * charte (`docs/INTERFACE.md`), toujours accompagnées du mot. Données pures.
 */

/** Jeton de couleur de `_panel-layout.scss` de chaque humeur (contraste : `panel-contrast.spec.ts`). */
export const MOOD_TONES: Readonly<
  Record<Mood, 'state-danger' | 'state-watch' | 'state-good' | 'panel-ink'>
> = {
  malade: 'state-danger',
  affame: 'state-watch',
  craintif: 'state-watch',
  curieux: 'panel-ink',
  paisible: 'state-good',
};

/** Icônes en pixels, rangée par rangée (`#` : pixel plein). */
const MOOD_PIXELS: Readonly<Record<Mood, readonly string[]>> = {
  // Croix de soin.
  malade: ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..'],
  // Écuelle vide.
  affame: ['.......', '.......', '#.....#', '#.....#', '.#...#.', '..###..', '.......'],
  // Point d'exclamation.
  craintif: ['..##...', '..##...', '..##...', '..##...', '.......', '..##...', '..##...'],
  // Point d'interrogation.
  curieux: ['.####..', '#....#.', '.....#.', '...##..', '..#....', '.......', '..#....'],
  // Vaguelettes.
  paisible: ['.......', '.##..##', '#..##..', '.......', '.##..##', '#..##..', '.......'],
};

/** Côté des icônes, en pixels de l'icône. */
export const MOOD_ICON_SIZE = 7;

/** Tracé SVG (`d`) d'une grille de pixels : un carré d'unité par `#`. */
export function pixelPath(rows: readonly string[]): string {
  const parts: string[] = [];
  rows.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === '#') {
        parts.push(`M${x} ${y}h1v1h-1z`);
      }
    });
  });
  return parts.join('');
}

/** Tracé de l'icône de chaque humeur, calculé une fois. */
export const MOOD_ICON_PATHS: Readonly<Record<Mood, string>> = {
  malade: pixelPath(MOOD_PIXELS.malade),
  affame: pixelPath(MOOD_PIXELS.affame),
  craintif: pixelPath(MOOD_PIXELS.craintif),
  curieux: pixelPath(MOOD_PIXELS.curieux),
  paisible: pixelPath(MOOD_PIXELS.paisible),
};

/** Ce que la fiche de l'animal suivi affiche de son humeur. */
export interface MoodView {
  readonly mood: Mood;
  /** Mot accordé au genre de l'espèce : « curieuse ». */
  readonly label: string;
  /** Tracé de l'icône. */
  readonly path: string;
}

/** Humeur affichée de l'animal suivi de l'espèce `species`. */
export function moodView(mood: Mood, species: SpeciesId): MoodView {
  return {
    mood,
    label: moodLabel(mood, SPECIES_LABELS[species].feminine),
    path: MOOD_ICON_PATHS[mood],
  };
}
