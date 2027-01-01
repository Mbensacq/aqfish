import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  EXCLUSIVE_CURVE,
  EXCLUSIVE_CURVE_MAX_WIDTH,
  EXCLUSIVE_PANELS,
  EXCLUSIVE_PANELS_MAX_WIDTH,
  exclusivePanelsQuery,
  firstTankPathVisible,
  matchesQuery,
} from './exclusive-panels';

/** Fenêtre factice dont `matchMedia` évalue `(max-width: Npx)` pour une largeur donnée. */
function fakeWindow(width: { value: number }): Pick<Window, 'matchMedia'> {
  return {
    matchMedia: (query: string) => {
      const max = Number(/\(max-width: (\d+)px\)/.exec(query)?.[1] ?? NaN);
      return { matches: width.value <= max } as MediaQueryList;
    },
  };
}

describe('panneaux exclusifs (#136)', () => {
  it('seuil : 640 px exclu, au-dessus des 631 px où les panneaux se recouvrent', () => {
    expect(EXCLUSIVE_PANELS_MAX_WIDTH).toBe(639);
    // « Réglages » : 59 + 260 px à gauche ; « Commandes » : 12 + 300 px à droite.
    expect(EXCLUSIVE_PANELS_MAX_WIDTH + 1).toBeGreaterThanOrEqual(59 + 260 + 12 + 300);
    expect(exclusivePanelsQuery()).toBe('(max-width: 639px)');
    expect(exclusivePanelsQuery(480)).toBe('(max-width: 480px)');
  });

  it.each([
    [320, true],
    [568, true],
    [639, true],
    [640, false],
    [800, false],
    [1280, false],
  ])('largeur %i px : exclusifs = %s', (value, expected) => {
    expect(matchesQuery(fakeWindow({ value }), exclusivePanelsQuery())).toBe(expected);
  });

  it('languette du parcours : masquée tant que « Réglages » est ouvert (#527)', () => {
    expect(firstTankPathVisible(false)).toBe(true);
    expect(firstTankPathVisible(true)).toBe(false);
    // Détail du bandeau santé et alertes déplié (#592) : masquée aussi.
    expect(firstTankPathVisible(false, true)).toBe(false);
    expect(firstTankPathVisible(true, true)).toBe(false);
    expect(firstTankPathVisible(false, false)).toBe(true);
  });

  it('sans fenêtre ou sans matchMedia : jamais exclusifs', () => {
    expect(matchesQuery(null, exclusivePanelsQuery())).toBe(false);
    expect(matchesQuery(undefined, exclusivePanelsQuery())).toBe(false);
    expect(matchesQuery({} as Pick<Window, 'matchMedia'>, exclusivePanelsQuery())).toBe(false);
  });

  it('jeton : réévalué à chaque appel (rotation du téléphone)', () => {
    const width = { value: 1280 };
    const win = fakeWindow(width);
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { defaultView: win } }],
    });
    const exclusive = TestBed.inject(EXCLUSIVE_PANELS);
    expect(exclusive()).toBe(false);
    width.value = 568;
    expect(exclusive()).toBe(true);
    width.value = 844;
    expect(exclusive()).toBe(false);
  });

  it('courbe d’une jauge : exclusive tant qu’elle ne tient pas entre ses voisins (#1480)', () => {
    // Courbe centrée de 308 px ; 12 + 300 px de chaque côté.
    expect(EXCLUSIVE_CURVE_MAX_WIDTH + 1).toBe(308 + 2 * (12 + 300));
    const width = { value: EXCLUSIVE_CURVE_MAX_WIDTH };
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { defaultView: fakeWindow(width) } }],
    });
    const exclusive = TestBed.inject(EXCLUSIVE_CURVE);
    expect(exclusive()).toBe(true);
    width.value += 1;
    expect(exclusive()).toBe(false);
  });
});
