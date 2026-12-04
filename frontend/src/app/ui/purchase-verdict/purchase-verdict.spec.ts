import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { boundedInteger, PurchaseVerdict } from './purchase-verdict';

function setup() {
  const fixture = TestBed.createComponent(PurchaseVerdict);
  let closed = 0;
  fixture.componentInstance.closed.subscribe(() => closed++);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const q = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector);
  const change = (selector: string, value: string) => {
    const input = q<HTMLInputElement | HTMLSelectElement>(selector);
    if (input === null) {
      throw new Error(`champ absent : ${selector}`);
    }
    input.value = value;
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  return { fixture, root, q, change, closedCount: () => closed };
}

describe('boundedInteger (#981)', () => {
  it('borne, tronque et remplace l’illisible par le minimum', () => {
    expect(boundedInteger('120', 1, 2000)).toBe(120);
    expect(boundedInteger('12.9', 1, 2000)).toBe(12);
    expect(boundedInteger('-5', 0, 99)).toBe(0);
    expect(boundedInteger('5000', 1, 2000)).toBe(2000);
    expect(boundedInteger('abc', 1, 2000)).toBe(1);
    expect(boundedInteger('', 0, 99)).toBe(0);
  });
});

describe('PurchaseVerdict (#981)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('s’ouvre sans animal : invitation à choisir, verdict favorable', () => {
    const { q } = setup();

    expect(q('[data-purchase-summary]')?.textContent).toContain('Verdict : Favorable');
    expect(q('.buy__empty')?.textContent).toContain('Choisissez au moins un animal');
    expect(q('[data-purchase-liters]')?.getAttribute('min')).toBe('1');
  });

  it('bocal de 10 L et un poisson rouge en eau froide : défavorable, raison et source par ligne', () => {
    const { q, root, change } = setup();

    change('[data-purchase-milieu]', 'eaufroide');
    change('[data-purchase-liters]', '10');
    change('[data-purchase-count="rouge"]', '1');

    expect(q('[data-purchase-verdict]')?.getAttribute('data-level')).toBe('defavorable');
    expect(q('[data-purchase-summary]')?.textContent).toContain('Défavorable');
    const minimal = q('[data-topic="volume-minimal"]');
    expect(minimal?.textContent).toContain('un poisson rouge demande un bac d’au moins 100 L');
    expect(minimal?.textContent).toContain('Source : OATA');
    const lines = [...root.querySelectorAll('.buy__lines li')];
    expect(lines.length).toBeGreaterThan(3);
    for (const line of lines) {
      expect(line.querySelector('.buy__source')?.textContent?.trim()).not.toBe('');
    }
  });

  it('plantes du milieu seulement, cochées et décochées', () => {
    const { q, change, fixture } = setup();

    expect(q('[data-purchase-plant="anubias-nana"]')).not.toBeNull();
    q('[data-purchase-plant="anubias-nana"]')?.click();
    fixture.detectChanges();
    expect(q('[data-topic="plante"]')?.textContent).toContain('pousse dans ce milieu');
    q('[data-purchase-plant="anubias-nana"]')?.click();
    fixture.detectChanges();
    expect(q('[data-topic="plante"]')).toBeNull();
    change('[data-purchase-milieu]', 'eaufroide');
    expect(q('[data-purchase-plant="anubias-nana"]')).toBeNull();
  });

  it('milieu inconnu ignoré', () => {
    const { q, change } = setup();

    change('[data-purchase-milieu]', 'lune');

    expect(q('[data-purchase-count="neon"]')).not.toBeNull();
  });

  it('Échap et « Fermer » demandent la fermeture', () => {
    const { q, root, closedCount } = setup();

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    q('[data-purchase-close]')?.click();

    expect(closedCount()).toBe(2);
  });

  it('difficulté, entretien et matériel parmi les lignes du verdict (#996)', () => {
    const { q, change } = setup();

    change('[data-purchase-count="neon"]', '6');

    expect(q('[data-topic="difficulte"]')?.textContent).toContain('difficulté facile');
    expect(q('[data-topic="entretien"]')?.textContent).toContain('min par semaine');
    expect(q('[data-topic="materiel"]')?.textContent).toContain('chauffage à thermostat');
  });

  it('trois mois en accéléré au clic, résumé effacé quand le plan change (#996)', () => {
    const { q, root, change, fixture } = setup();
    change('[data-purchase-count="neon"]', '6');

    q('[data-purchase-forecast-run]')?.click();
    fixture.detectChanges();

    expect(q('[data-purchase-forecast-summary]')?.textContent).toContain('Après trois mois');
    const topics = [...root.querySelectorAll('[data-purchase-forecast] li')].map((li) =>
      li.getAttribute('data-topic'),
    );
    expect(topics).toEqual(['cycle-azote', 'eau', 'sante', 'algues']);
    change('[data-purchase-count="neon"]', '7');
    expect(q('[data-purchase-forecast-summary]')).toBeNull();
  });

  it('mode intégré (#918) : ni « Fermer » ni « Voir ce bac », les trois mois tournent', () => {
    const fixture = TestBed.createComponent(PurchaseVerdict);
    fixture.componentRef.setInput('embedded', true);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const count = root.querySelector<HTMLInputElement>('[data-purchase-count="neon"]');
    if (count === null) {
      throw new Error('compteur des néons absent');
    }
    count.value = '6';
    count.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(root.querySelector('[data-purchase-close]')).toBeNull();
    expect(root.querySelector('[data-purchase-view]')).toBeNull();
    root.querySelector<HTMLElement>('[data-purchase-forecast-run]')?.click();
    fixture.detectChanges();
    expect(root.querySelector('[data-purchase-forecast-summary]')?.textContent).toContain(
      'Après trois mois',
    );
  });
});
