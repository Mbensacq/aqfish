import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { EN } from '../i18n/catalog-en';
import { FR } from '../i18n/catalog-fr';
import { ABOUT_SECTIONS, aboutHref, REPOSITORY_URL } from './about-content';
import { AboutPage } from './about-page';
import { AboutState } from './about-state';

describe('ABOUT_SECTIONS (#922)', () => {
  it('couvre ce qu’est aqfish, sa fabrication, ses sources, licence, confidentialité, accessibilité', () => {
    expect(ABOUT_SECTIONS.map((section) => section.id)).toEqual([
      'quoi',
      'fabrication',
      'sources',
      'licence',
      'confidentialite',
      'accessibilite',
    ]);
    for (const section of ABOUT_SECTIONS) {
      expect(FR[section.title]).not.toBe('');
      expect(EN[section.title]).not.toBe('');
      expect(section.paragraphs.length).toBeGreaterThan(0);
    }
  });

  it('licences : AGPL-3.0 pour le code, CC BY-SA 4.0 pour les textes, chacune avec son lien', () => {
    const licence = ABOUT_SECTIONS.find((section) => section.id === 'licence');
    for (const catalog of [FR, EN]) {
      const text = licence?.paragraphs.map((key) => catalog[key]).join(' ') ?? '';
      expect(text).toContain('AGPL-3.0');
      expect(text).toContain('CC BY-SA 4.0');
    }
    expect(licence?.links.map((link) => aboutHref(link, 'fr'))).toEqual([
      `${REPOSITORY_URL}/blob/main/LICENSE`,
      'https://creativecommons.org/licenses/by-sa/4.0/deed.fr',
    ]);
    // Le résumé de la licence suit la langue de l'interface (#1018).
    expect(aboutHref(licence!.links[1], 'en')).toBe(
      'https://creativecommons.org/licenses/by-sa/4.0/deed.en',
    );
  });

  it('accessibilité : ne prétend à aucune conformité non auditée', () => {
    const text =
      ABOUT_SECTIONS.find((section) => section.id === 'accessibilite')
        ?.paragraphs.map((key) => FR[key])
        .join(' ') ?? '';
    expect(text).toContain('n’a pas fait l’objet d’un audit');
    expect(text).not.toMatch(/\b(est|sont) conformes?\b/);
  });

  it('textes au ton de l’interface : ni point d’exclamation, ni flèche décorative', () => {
    const all = ABOUT_SECTIONS.flatMap((section) => [section.title, ...section.paragraphs]);
    for (const text of all) {
      expect(text).not.toMatch(/[!▸▾→]/);
    }
  });

  it('liens en https seulement', () => {
    for (const link of ABOUT_SECTIONS.flatMap((section) => section.links)) {
      expect(link.href).toMatch(/^https:\/\//);
    }
  });
});

describe('AboutPage (#922)', () => {
  let fixture: ComponentFixture<AboutPage>;
  let state: AboutState;
  let opener: HTMLButtonElement;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const dialog = (): HTMLElement | null => element().querySelector('[data-about-page]');

  beforeEach(async () => {
    fixture = TestBed.createComponent(AboutPage);
    state = TestBed.inject(AboutState);
    opener = document.createElement('button');
    document.body.append(opener);
    await fixture.whenStable();
  });

  afterEach(() => {
    opener.remove();
  });

  const openFromOpener = async (): Promise<void> => {
    opener.focus();
    state.show();
    await fixture.whenStable();
  };

  it('fermée par défaut', () => {
    expect(dialog()).toBeNull();
  });

  it('ouverte : dialogue modal nommé, une section par entrée, liens dans un nouvel onglet', async () => {
    await openFromOpener();
    const box = dialog();
    expect(box?.getAttribute('role')).toBe('dialog');
    expect(box?.getAttribute('aria-modal')).toBe('true');
    const title = element().querySelector(`#${box?.getAttribute('aria-labelledby')}`);
    expect(title?.textContent?.trim()).toBe('À propos d’aqfish');
    expect(element().querySelectorAll('[data-about-section]').length).toBe(ABOUT_SECTIONS.length);
    const links = Array.from(element().querySelectorAll<HTMLAnchorElement>('a'));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.target).toBe('_blank');
      expect(link.rel).toBe('noopener noreferrer');
    }
    expect(document.activeElement).toBe(box);
  });

  it('Échap ferme et rend le focus à l’élément qui l’avait ouverte, sans aller plus loin', async () => {
    await openFromOpener();
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    const outside = vi.fn();
    document.addEventListener('keydown', outside);
    dialog()?.dispatchEvent(event);
    document.removeEventListener('keydown', outside);
    await fixture.whenStable();
    expect(dialog()).toBeNull();
    expect(event.defaultPrevented).toBe(true);
    expect(outside).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(opener);
  });

  it('« Fermer » et le voile ferment', async () => {
    await openFromOpener();
    element().querySelector<HTMLButtonElement>('[data-about-close]')?.click();
    await fixture.whenStable();
    expect(dialog()).toBeNull();
    await openFromOpener();
    element().querySelector<HTMLElement>('[data-about-backdrop]')?.click();
    await fixture.whenStable();
    expect(dialog()).toBeNull();
  });

  it('un clic dans le dialogue ne le ferme pas', async () => {
    await openFromOpener();
    element().querySelector<HTMLElement>('[data-about-section="quoi"]')?.click();
    await fixture.whenStable();
    expect(dialog()).not.toBeNull();
  });

  it('Tab sur le dernier lien revient à « Fermer »', async () => {
    await openFromOpener();
    const links = element().querySelectorAll<HTMLElement>('a');
    links[links.length - 1].focus();
    dialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(element().querySelector('[data-about-close]'));
  });

  it('hide sans dialogue ouvert : sans effet', () => {
    opener.focus();
    const other = document.createElement('button');
    document.body.append(other);
    other.focus();
    state.hide();
    expect(document.activeElement).toBe(other);
    other.remove();
  });
});
