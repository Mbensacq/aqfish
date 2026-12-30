import { describe, expect, it } from 'vitest';

import { GAME_APPROXIMATION_LABEL } from './purchase-line';
import { APPROXIMATION } from './sheet-field';
import {
  composePurchaseText,
  joinPurchaseTexts,
  loadPercentText,
  percentText,
  purchaseText,
  rawText,
  sourceText,
} from './purchase-text';
import { CAUSE_KEYS, CAUSE_TEXT, describedReason, reasonText } from './verdict-matrix';
import type { VerdictReason } from './verdict';

describe('textes décrits du verdict « avant d’acheter » (#1053)', () => {
  it('compose en français, valeurs décrites comprises', () => {
    const text = purchaseText('capacity.head', {
      liters: purchaseText('liters', { value: '12,5' }),
      need: purchaseText('liters', { value: '40' }),
      percent: purchaseText('percent.over'),
    });
    expect(composePurchaseText(text)).toBe(
      '12,5 L : la population demande 40 L, soit plus de 100 % de la capacité',
    );
  });

  it('lie les textes dans l’ordre ; un seul texte reste seul ; aucun : erreur', () => {
    const [a, b, c] = ['un', 'deux', 'trois'].map(rawText);
    expect(composePurchaseText(joinPurchaseTexts([a, b, c], 'join.comma'))).toBe('un, deux, trois');
    expect(composePurchaseText(joinPurchaseTexts([a, b], 'join.semicolon'))).toBe('un ; deux');
    expect(joinPurchaseTexts([a], 'join.comma')).toBe(a);
    expect(() => joinPurchaseTexts([], 'join.comma')).toThrow(RangeError);
  });

  it('source : approximation reconnue, référence gardée telle quelle', () => {
    expect(sourceText(GAME_APPROXIMATION_LABEL)).toEqual({ key: 'source.approximation' });
    expect(composePurchaseText(sourceText('OATA (2017)'))).toBe('OATA (2017)');
  });

  it('pourcentage arrondi, bornes comprises', () => {
    expect(composePurchaseText(percentText(0))).toBe('0 %');
    expect(composePurchaseText(percentText(0.345))).toBe('35 %');
    expect(composePurchaseText(percentText(1))).toBe('100 %');
  });

  it('occupation : au-delà de la capacité, jamais moins de 101 % (#1331)', () => {
    expect(composePurchaseText(loadPercentText(0))).toBe('0 %');
    expect(composePurchaseText(loadPercentText(0.996))).toBe('100 %');
    expect(composePurchaseText(loadPercentText(1))).toBe('100 %');
    expect(composePurchaseText(loadPercentText(1.0001))).toBe('101 %');
    expect(composePurchaseText(loadPercentText(1.004))).toBe('101 %');
    expect(composePurchaseText(loadPercentText(1.5))).toBe('150 %');
  });

  it('raison d’un verdict par paire : avec ou sans espèce qui agit', () => {
    const water: VerdictReason = {
      axis: 'eau',
      cause: 'salinite',
      level: 'incompatible',
      actor: null,
      status: APPROXIMATION,
    };
    expect(reasonText(water)).toBe('eau douce et eau de mer (incompatible)');
    expect(describedReason(water).key).toBe('reason.plain');
    const eats: VerdictReason = {
      ...water,
      cause: 'nageoires',
      level: 'precautions',
      actor: 'neon',
    };
    expect(reasonText(eats)).toBe('néon : mordille les longues nageoires (précautions)');
  });

  it('texte de chaque cause : celui de sa clé', () => {
    expect(Object.keys(CAUSE_TEXT).sort()).toEqual(Object.keys(CAUSE_KEYS).sort());
    expect(CAUSE_TEXT['mange-jeunes']).toBe('mange les jeunes');
  });
});
