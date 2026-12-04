import type { FirstTankStepId } from '../../sim/first-tank-path';
import type { MessageKey } from '../i18n/catalog-fr';

/** Clés des textes d'une étape du parcours. */
export interface FirstTankStepKeys {
  readonly title: MessageKey;
  readonly action: MessageKey;
  readonly why: MessageKey;
  readonly link: MessageKey;
}

/**
 * Textes de chaque étape du parcours « Mon premier aquarium » (#1010, ADR 0212) : la simulation
 * décrit l'étape (`sim/first-tank-path.ts`, en français), l'interface l'affiche par ces clés,
 * dans la langue choisie. En français, les textes du catalogue sont ceux de la simulation
 * (vérifié par `step-texts.spec.ts`).
 */
export const FIRST_TANK_STEP_KEYS: Readonly<Record<FirstTankStepId, FirstTankStepKeys>> = {
  cycle: {
    title: 'path.step.cycle.title',
    action: 'path.step.cycle.action',
    why: 'path.step.cycle.why',
    link: 'path.step.cycle.link',
  },
  'first-fish': {
    title: 'path.step.firstFish.title',
    action: 'path.step.firstFish.action',
    why: 'path.step.firstFish.why',
    link: 'path.step.firstFish.link',
  },
  feed: {
    title: 'path.step.feed.title',
    action: 'path.step.feed.action',
    why: 'path.step.feed.why',
    link: 'path.step.feed.link',
  },
  'test-water': {
    title: 'path.step.testWater.title',
    action: 'path.step.testWater.action',
    why: 'path.step.testWater.why',
    link: 'path.step.testWater.link',
  },
  'change-water': {
    title: 'path.step.changeWater.title',
    action: 'path.step.changeWater.action',
    why: 'path.step.changeWater.why',
    link: 'path.step.changeWater.link',
  },
};
