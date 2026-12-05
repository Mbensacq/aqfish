import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';

import { EmbedPage } from './embed-page';
import { FR } from '../i18n/catalog-fr';
import { EMBED_TEXTS } from './embed-texts';

function setup() {
  const fixture = TestBed.createComponent(EmbedPage);
  fixture.detectChanges();
  return { fixture, root: fixture.nativeElement as HTMLElement };
}

describe('EmbedPage (#918)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('n’affiche que le verdict, sans « Fermer » ni « Voir ce bac »', () => {
    const { root } = setup();

    expect(root.querySelector('[data-purchase-verdict]')).not.toBeNull();
    expect(root.querySelector('[data-purchase-close]')).toBeNull();
    expect(root.querySelector('app-purchase-verdict')?.classList).toContain('buy-host--embedded');
  });

  it('« Ouvrir dans aqfish » : nouvel onglet, sans accès à la page d’origine', () => {
    const { root } = setup();
    const link = root.querySelector<HTMLAnchorElement>('[data-embed-open]');
    const location = TestBed.inject(DOCUMENT).defaultView?.location;

    expect(link?.textContent).toContain(FR[EMBED_TEXTS.openFull]);
    expect(link?.target).toBe('_blank');
    expect(link?.rel).toBe('noopener');
    expect(link?.getAttribute('href')).toBe(`${location?.origin}${location?.pathname}`);
  });

  it('ne prend pas le focus et nomme le document', async () => {
    const { fixture, root } = setup();
    await fixture.whenStable();

    expect(root.contains(document.activeElement)).toBe(false);
    expect(TestBed.inject(DOCUMENT).title).toBe(FR[EMBED_TEXTS.documentTitle]);
    expect(root.querySelector('[data-embed-privacy]')?.textContent).toContain('aucun cookie');
  });
});
