// @vitest-environment node
import { ICH_VISIBLE_AT } from './disease';
import { TAP_STRESS_COUNT, type GlassTapState } from './glass-tap';
import { HUNGRY_AVERAGE, SICK_HEALTH } from './health-summary';
import {
  MOOD_LABELS,
  MOODS,
  moodBilanInto,
  moodLabel,
  moodOf,
  type MoodBilan,
  type MoodSubject,
} from './mood';
import type { Mutable } from './world-types';
import { createWorld } from './world';

/** Animal en pleine forme, rassasié, sans maladie. */
const CALM: MoodSubject = { id: 7, species: 'neon', hunger: 0, health: 1 };

/** Bac calme : ni tapotement, ni nourriture, ni corps. */
const QUIET: MoodBilan = { time: 100, glassTap: undefined, foodInWater: false, deadInTank: false };

/** Tapotement au temps `at` ; `startled` : animaux qui fuient (identifiant, durée). */
function tap(at: number, startled: readonly [number, number][] = [], recent = [at]): GlassTapState {
  return {
    x: 0,
    y: 0,
    z: 0,
    at,
    startled: startled.map(([id, seconds]) => ({ id, intensity: 1, seconds })),
    recent,
  };
}

const SICK: MoodSubject = { ...CALM, health: SICK_HEALTH };
const HUNGRY: MoodSubject = { ...CALM, hunger: HUNGRY_AVERAGE };
const FED: MoodBilan = { ...QUIET, foodInWater: true };
const MOURNING: MoodBilan = { ...QUIET, deadInTank: true };

describe('humeur de l’animal suivi (#909)', () => {
  it('paisible : rassasié, en bonne santé, bac calme', () => {
    expect(moodOf(CALM, QUIET)).toBe('paisible');
  });

  it('malade : santé au seuil des malades, ou maladie visible malgré une santé pleine', () => {
    expect(moodOf(SICK, QUIET)).toBe('malade');
    expect(moodOf({ ...CALM, health: SICK_HEALTH + 0.01 }, QUIET)).toBe('paisible');
    expect(moodOf({ ...CALM, ich: ICH_VISIBLE_AT }, QUIET)).toBe('malade');
    // Infection pas encore visible : rien ne se voit, rien ne se dit.
    expect(moodOf({ ...CALM, ich: ICH_VISIBLE_AT - 1 }, QUIET)).toBe('paisible');
  });

  it('affamé : faim au seuil de la jauge, pas en dessous', () => {
    expect(moodOf(HUNGRY, QUIET)).toBe('affame');
    expect(moodOf({ ...CALM, hunger: HUNGRY_AVERAGE - 0.01 }, QUIET)).toBe('paisible');
  });

  it('craintif : il fuit un tapotement, seulement pendant sa fuite', () => {
    const bilan = { ...QUIET, glassTap: tap(98, [[7, 3]]) };
    expect(moodOf(CALM, bilan)).toBe('craintif');
    expect(moodOf(CALM, { ...bilan, time: 101 })).toBe('paisible');
    // Un autre animal fuit : celui-ci reste paisible.
    expect(moodOf({ ...CALM, id: 8 }, bilan)).toBe('paisible');
  });

  it('craintif : tapotements répétés (stress du bac) ou corps dans le bac', () => {
    const many = Array.from({ length: TAP_STRESS_COUNT + 1 }, (_, i) => 95 + i * 0.5);
    expect(moodOf(CALM, { ...QUIET, glassTap: tap(97.5, [], many) })).toBe('craintif');
    const few = many.slice(0, TAP_STRESS_COUNT);
    expect(moodOf(CALM, { ...QUIET, glassTap: tap(97, [], few) })).toBe('paisible');
    expect(moodOf(CALM, MOURNING)).toBe('craintif');
  });

  it('curieux : de la nourriture est dans l’eau', () => {
    expect(moodOf(CALM, FED)).toBe('curieux');
  });

  it('ex æquo : malade > affamé > craintif > curieux > paisible', () => {
    const all: MoodBilan = { ...FED, deadInTank: true };
    expect(moodOf({ ...SICK, hunger: 1 }, all)).toBe('malade');
    expect(moodOf(HUNGRY, all)).toBe('affame');
    expect(moodOf(CALM, all)).toBe('craintif');
    expect(moodOf(HUNGRY, FED)).toBe('affame');
    expect(moodOf(SICK, MOURNING)).toBe('malade');
  });

  it('valeurs non finies : lues comme la synthèse de santé (jamais une exception)', () => {
    expect(moodOf({ ...CALM, health: Number.NaN, hunger: Number.NaN }, QUIET)).toBe('paisible');
    expect(moodOf({ ...CALM, hunger: Number.POSITIVE_INFINITY }, QUIET)).toBe('paisible');
    expect(moodOf({ ...CALM, health: Number.NEGATIVE_INFINITY }, QUIET)).toBe('paisible');
    expect(moodOf({ ...CALM, health: -5 }, QUIET)).toBe('malade');
    expect(moodOf({ ...CALM, hunger: 5 }, QUIET)).toBe('affame');
  });

  it('libellés en français, accordés au genre, pour chaque humeur', () => {
    expect(MOODS).toEqual(['malade', 'affame', 'craintif', 'curieux', 'paisible']);
    expect(moodLabel('curieux', false)).toBe('curieux');
    expect(moodLabel('curieux', true)).toBe('curieuse');
    expect(moodLabel('affame', true)).toBe('affamée');
    expect(moodLabel('craintif', true)).toBe('craintive');
    for (const mood of MOODS) {
      expect(MOOD_LABELS[mood].masculine).toMatch(/^[a-zéè]+$/);
      expect(MOOD_LABELS[mood].feminine).toMatch(/^[a-zéè]+$/);
    }
  });

  it('bilan lu du monde, réécrit en place, sans toucher au monde', () => {
    const world = createWorld(42);
    const before = JSON.stringify(world);
    const out: Mutable<MoodBilan> = {
      time: -1,
      glassTap: tap(0),
      foodInWater: true,
      deadInTank: true,
    };
    expect(moodBilanInto(world, out)).toBe(out);
    expect(out).toEqual({
      time: world.time,
      glassTap: undefined,
      foodInWater: false,
      deadInTank: false,
    });
    expect(JSON.stringify(world)).toBe(before);
  });
});
