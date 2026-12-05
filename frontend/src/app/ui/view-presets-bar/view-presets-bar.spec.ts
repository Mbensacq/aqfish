import { TestBed, type ComponentFixture } from '@angular/core/testing';

import type { CameraPreset } from '../../core/capture/capture-params';
import { CAMERA_PRESETS } from '../../core/capture/capture-params';
import {
  DAY_KEY,
  fixedHourForKey,
  isClockKey,
  isFeedKey,
  isFreeCameraKey,
  isPixelArtKey,
  isRainKey,
  NIGHT_KEY,
  PHOTO_BUTTON_LABEL,
  presetForKey,
  VIEW_PRESET_BUTTONS,
  ViewPresetsBar,
} from './view-presets-bar';
import { TOOLBAR_ICON_PIXELS } from './toolbar-icons';

describe('ViewPresetsBar', () => {
  let fixture: ComponentFixture<ViewPresetsBar>;
  let emitted: CameraPreset[];

  /** Boutons des préréglages (dans la barre d'outils), hors bascule du filtre. */
  const buttons = (): HTMLButtonElement[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('[role="toolbar"] button'));
  const toggle = (): HTMLButtonElement =>
    (fixture.nativeElement as HTMLElement).querySelector(
      'button[aria-keyshortcuts="P"]',
    ) as HTMLButtonElement;

  function press(key: string, init: KeyboardEventInit = {}, target: EventTarget = document.body) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  }

  beforeEach(async () => {
    emitted = [];
    fixture = TestBed.createComponent(ViewPresetsBar);
    fixture.componentInstance.presetSelected.subscribe((p) => emitted.push(p));
    await fixture.whenStable();
  });

  afterEach(() => {
    document.querySelectorAll('[data-test-field]').forEach((el) => el.remove());
  });

  it('affiche 5 boutons libellés en français, dans l’ordre des touches', () => {
    const list = buttons();
    expect(list).toHaveLength(5);
    expect(list.map((b) => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      '1 Dessus',
      '2 Dessous',
      '3 Face',
      '4 Côté',
      '5 3/4',
    ]);
    expect(list.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Vue de dessus (touche 1)',
      'Vue de dessous (touche 2)',
      'Vue de face (touche 3)',
      'Vue de côté (touche 4)',
      'Vue trois-quarts (touche 5)',
    ]);
    list.forEach((b, i) => {
      expect(b.type).toBe('button');
      expect(b.getAttribute('aria-keyshortcuts')).toBe(String(i + 1));
    });
    const toolbar = (fixture.nativeElement as HTMLElement).querySelector('[role="toolbar"]');
    expect(toolbar?.getAttribute('aria-label')).toBe('Préréglages de vue');
  });

  it('couvre exactement les 5 préréglages du contrat de capture', () => {
    expect(VIEW_PRESET_BUTTONS.map((b) => b.preset).sort()).toEqual([...CAMERA_PRESETS].sort());
  });

  const pressed = () => buttons().map((b) => b.getAttribute('aria-pressed'));

  it('émet le préréglage au clic, sans marquer le bouton elle-même (#23)', async () => {
    buttons()[3].click();
    await fixture.whenStable();
    expect(emitted).toEqual(['side']);
    // L'état actif vient de l'hôte (entrée `activePreset`), pas du clic.
    expect(pressed()).toEqual(['false', 'false', 'false', 'false', 'false']);
  });

  it('marque le bouton du préréglage actif fourni par l’hôte, aucun si null (#23)', async () => {
    fixture.componentRef.setInput('activePreset', 'side');
    await fixture.whenStable();
    expect(pressed()).toEqual(['false', 'false', 'false', 'true', 'false']);
    expect(buttons()[3].classList).toContain('view-presets-bar__button--active');

    fixture.componentRef.setInput('activePreset', 'top');
    await fixture.whenStable();
    expect(pressed()).toEqual(['true', 'false', 'false', 'false', 'false']);

    fixture.componentRef.setInput('activePreset', null);
    await fixture.whenStable();
    expect(pressed()).toEqual(['false', 'false', 'false', 'false', 'false']);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '[role="toolbar"] .view-presets-bar__button--active',
      ),
    ).toBeNull();
  });

  describe('bascule pixel art (#33)', () => {
    let toggles: number;

    beforeEach(() => {
      toggles = 0;
      fixture.componentInstance.pixelArtToggled.subscribe(() => toggles++);
    });

    it('bouton « Pixel art » hors de la barre des préréglages, accessible', () => {
      const button = toggle();
      expect(button).not.toBeNull();
      expect(button.closest('[role="toolbar"]')).toBeNull();
      expect(button.type).toBe('button');
      expect(button.textContent?.replace(/\s+/g, ' ').trim()).toBe('P Pixel art');
      expect(button.getAttribute('aria-label')).toBe('Filtre pixel art (touche P)');
    });

    it('aria-pressed reflète l’état fourni par l’hôte (vrai par défaut)', async () => {
      expect(toggle().getAttribute('aria-pressed')).toBe('true');
      expect(toggle().classList).toContain('view-presets-bar__button--active');
      fixture.componentRef.setInput('pixelArt', false);
      await fixture.whenStable();
      expect(toggle().getAttribute('aria-pressed')).toBe('false');
      expect(toggle().classList).not.toContain('view-presets-bar__button--active');
    });

    it('le clic émet une demande de bascule, sans changer l’état lui-même', async () => {
      toggle().click();
      await fixture.whenStable();
      expect(toggles).toBe(1);
      expect(toggle().getAttribute('aria-pressed')).toBe('true');
      expect(emitted).toEqual([]);
    });

    it('les touches p et P émettent la bascule et sont consommées', () => {
      expect(press('p').defaultPrevented).toBe(true);
      expect(press('P').defaultPrevented).toBe(true);
      expect(toggles).toBe(2);
      expect(emitted).toEqual([]);
    });

    it('P ignorée avec Ctrl, dans un champ de saisie ou déjà traitée', () => {
      press('p', { ctrlKey: true });
      const field = document.createElement('input');
      field.setAttribute('data-test-field', '');
      document.body.appendChild(field);
      press('p', {}, field);
      const handled = new KeyboardEvent('keydown', { key: 'p', bubbles: true, cancelable: true });
      handled.preventDefault();
      document.body.dispatchEvent(handled);
      expect(toggles).toBe(0);
    });

    it('isPixelArtKey : p et P seulement', () => {
      expect(isPixelArtKey('p')).toBe(true);
      expect(isPixelArtKey('P')).toBe(true);
      for (const key of ['o', '1', 'Pause', 'PageUp', '']) {
        expect(isPixelArtKey(key)).toBe(false);
      }
    });
  });

  describe('heure figée (#51)', () => {
    let clockToggles: number;
    beforeEach(() => {
      clockToggles = 0;
      fixture.componentInstance.clockToggled.subscribe(() => clockToggles++);
    });

    it('les touches h et H émettent la bascule de l’horloge et sont consommées', () => {
      expect(press('h').defaultPrevented).toBe(true);
      expect(press('H').defaultPrevented).toBe(true);
      expect(clockToggles).toBe(2);
      expect(emitted).toEqual([]);
    });

    it('H ignorée avec Ctrl ou dans un champ de saisie', () => {
      press('h', { ctrlKey: true });
      const field = document.createElement('input');
      field.setAttribute('data-test-field', '');
      document.body.appendChild(field);
      press('h', {}, field);
      expect(clockToggles).toBe(0);
    });

    it('isClockKey : h et H seulement', () => {
      expect(isClockKey('h')).toBe(true);
      expect(isClockKey('H')).toBe(true);
      for (const key of ['g', 'p', 'Home', '']) {
        expect(isClockKey(key)).toBe(false);
      }
    });
  });

  describe('nourrissage (#67)', () => {
    let feeds: number;
    const feedButton = (): HTMLButtonElement =>
      (fixture.nativeElement as HTMLElement).querySelector(
        'button[data-action="nourrir"]',
      ) as HTMLButtonElement;

    beforeEach(() => {
      feeds = 0;
      fixture.componentInstance.fed.subscribe(() => feeds++);
    });

    it('bouton « Nourrir » nommé pour les lecteurs d’écran, touche G affichée', () => {
      const button = feedButton();
      expect(button.textContent?.replace(/\s+/g, ' ').trim()).toBe('G Nourrir');
      expect(button.getAttribute('aria-label')).toBe(
        'Nourrir : granulés au centre du bac (touche G)',
      );
      expect(button.getAttribute('aria-keyshortcuts')).toBe('G');
      button.click();
      expect(feeds).toBe(1);
    });

    it('G et g nourrissent (touche consommée) ; ignorée avec Ctrl ou dans un champ', () => {
      expect(press('g').defaultPrevented).toBe(true);
      expect(press('G').defaultPrevented).toBe(true);
      press('g', { ctrlKey: true });
      const field = document.createElement('input');
      field.setAttribute('data-test-field', '');
      document.body.appendChild(field);
      press('g', {}, field);
      expect(feeds).toBe(2);
      expect(emitted).toEqual([]);
    });

    it('isFeedKey : g et G seulement', () => {
      expect(isFeedKey('g')).toBe(true);
      expect(isFeedKey('G')).toBe(true);
      for (const key of ['h', 'n', 'f', '']) {
        expect(isFeedKey(key)).toBe(false);
      }
    });
  });

  describe('photo (#479)', () => {
    const photoButton = (): HTMLButtonElement =>
      (fixture.nativeElement as HTMLElement).querySelector(
        'button[data-action="photo"]',
      ) as HTMLButtonElement;

    it('bouton « Photo » nommé, sans touche, hors de la barre des préréglages', () => {
      let photos = 0;
      fixture.componentInstance.photoRequested.subscribe(() => photos++);
      const button = photoButton();
      expect(button.type).toBe('button');
      expect(button.textContent?.trim()).toBe('Photo');
      expect(PHOTO_BUTTON_LABEL).toBe('toolbar.photoLabel');
      expect(button.getAttribute('aria-label')).toBe(
        'Photo du bac : télécharger une image PNG de la vue',
      );
      expect(button.hasAttribute('aria-keyshortcuts')).toBe(false);
      expect(button.closest('[role="toolbar"]')).toBeNull();
      button.click();
      expect(photos).toBe(1);
      expect(emitted).toEqual([]);
    });

    it('message de la photo (#503) : région annoncée toujours présente, vide sans message', async () => {
      const notice = (): HTMLElement =>
        (fixture.nativeElement as HTMLElement).querySelector('[data-photo-notice]') as HTMLElement;
      expect(notice().getAttribute('role')).toBe('status');
      expect(notice().textContent?.trim()).toBe('');
      expect(notice().classList).not.toContain('view-presets-bar__notice--shown');
      fixture.componentRef.setInput('photoNotice', 'Photo impossible');
      await fixture.whenStable();
      expect(notice().textContent?.trim()).toBe('Photo impossible');
      expect(notice().classList).toContain('view-presets-bar__notice--shown');
      fixture.componentRef.setInput('photoNotice', null);
      await fixture.whenStable();
      expect(notice().textContent?.trim()).toBe('');
      expect(notice().classList).not.toContain('view-presets-bar__notice--shown');
    });
  });

  describe('album (#860)', () => {
    const albumButton = (): HTMLButtonElement =>
      (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
        '[data-album-toggle]',
      )!;

    it('bouton « Album » après « Photo », sans touche ; son état vient de l’application', async () => {
      let toggles = 0;
      fixture.componentInstance.albumToggled.subscribe(() => toggles++);
      const button = albumButton();
      expect(button.textContent?.trim()).toBe('Album');
      expect(button.previousElementSibling?.getAttribute('data-action')).toBe('photo');
      expect(button.hasAttribute('aria-keyshortcuts')).toBe(false);
      expect(button.getAttribute('aria-expanded')).toBe('false');
      button.click();
      expect(toggles).toBe(1);
      expect(emitted).toEqual([]);
      fixture.componentRef.setInput('albumOpen', true);
      await fixture.whenStable();
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(button.classList).toContain('view-presets-bar__button--active');
    });
  });

  describe('raclette et sécateur (#476, #477 ; dans la barre depuis #722)', () => {
    const bar = () => fixture.nativeElement as HTMLElement;
    const scraper = () => bar().querySelector<HTMLButtonElement>('[data-scraper]')!;
    const pruner = () => bar().querySelector<HTMLButtonElement>('[data-pruner]')!;

    it('après « Nourrir », avant « Photo », groupés « Outils d’entretien », hors des vues', () => {
      const id = (button: HTMLButtonElement): string | null =>
        button.getAttribute('data-action') ??
        (button.hasAttribute('data-scraper') ? 'raclette' : null) ??
        (button.hasAttribute('data-pruner') ? 'secateur' : null);
      const order = [...bar().querySelectorAll('button')].map(id);
      expect(order.filter((id) => id !== null)).toEqual([
        'nourrir',
        'raclette',
        'secateur',
        'photo',
      ]);
      expect(scraper().parentElement).toBe(pruner().parentElement);
      expect(scraper().parentElement?.getAttribute('role')).toBe('group');
      expect(scraper().parentElement?.getAttribute('aria-label')).toBe('Outils d’entretien');
      expect(scraper().closest('[role="toolbar"]')).toBeNull();
      // Mêmes noms qu'avant dans la fenêtre des réglages, sans touche (aucune n'existait).
      expect(scraper().textContent?.trim()).toBe('Raclette');
      expect(scraper().getAttribute('aria-label')).toBe('Raclette : cliquer sur les algues');
      expect(pruner().textContent?.trim()).toBe('Sécateur');
      expect(pruner().getAttribute('aria-label')).toBe('Sécateur : cliquer sur une plante haute');
      for (const button of [scraper(), pruner()]) {
        expect(button.type).toBe('button');
        expect(button.getAttribute('aria-pressed')).toBe('false');
        expect(button.hasAttribute('aria-keyshortcuts')).toBe(false);
      }
    });

    it('chaque bouton émet sa demande, sans préréglage', () => {
      const toggles: string[] = [];
      fixture.componentInstance.scraperToggled.subscribe(() => toggles.push('raclette'));
      fixture.componentInstance.prunerToggled.subscribe(() => toggles.push('secateur'));
      scraper().click();
      pruner().click();
      scraper().click();
      expect(toggles).toEqual(['raclette', 'secateur', 'raclette']);
      expect(emitted).toEqual([]);
    });

    it('outil en main (état de l’hôte) : pressé, actif, « Poser … »', async () => {
      fixture.componentRef.setInput('scraping', true);
      await fixture.whenStable();
      expect(scraper().getAttribute('aria-pressed')).toBe('true');
      expect(scraper().classList).toContain('view-presets-bar__button--active');
      expect(scraper().textContent?.trim()).toBe('Poser la raclette');
      expect(scraper().getAttribute('aria-label')).toBe('Poser la raclette');
      expect(pruner().getAttribute('aria-pressed')).toBe('false');
      fixture.componentRef.setInput('scraping', false);
      fixture.componentRef.setInput('pruning', true);
      await fixture.whenStable();
      expect(scraper().getAttribute('aria-pressed')).toBe('false');
      expect(scraper().classList).not.toContain('view-presets-bar__button--active');
      expect(pruner().getAttribute('aria-pressed')).toBe('true');
      expect(pruner().textContent?.trim()).toBe('Poser le sécateur');
      expect(pruner().getAttribute('aria-label')).toBe('Poser le sécateur');
    });
  });

  describe('pluie (#106)', () => {
    let toggles: number;

    beforeEach(() => {
      toggles = 0;
      fixture.componentInstance.rainToggled.subscribe(() => toggles++);
    });

    it('R et r demandent la pluie (touche consommée) ; ignorée avec Ctrl ou dans un champ', () => {
      expect(press('r').defaultPrevented).toBe(true);
      expect(press('R').defaultPrevented).toBe(true);
      press('r', { ctrlKey: true });
      const field = document.createElement('input');
      document.body.appendChild(field);
      press('r', {}, field);
      field.remove();
      expect(toggles).toBe(2);
      expect(emitted).toEqual([]);
    });

    it('isRainKey : r et R seulement ; P reste le filtre pixel art', () => {
      expect(isRainKey('r')).toBe(true);
      expect(isRainKey('R')).toBe(true);
      for (const key of ['p', 'P', 'g', '']) {
        expect(isRainKey(key)).toBe(false);
      }
      expect(isPixelArtKey('p')).toBe(true);
    });
  });

  describe('caméra libre (#343)', () => {
    let toggles: number;
    const freeButton = (): HTMLButtonElement | null =>
      (fixture.nativeElement as HTMLElement).querySelector('[data-action="camera-libre"]');

    beforeEach(() => {
      toggles = 0;
      fixture.componentInstance.freeCameraToggled.subscribe(() => toggles++);
    });

    it('sans pièce : pas de bouton ; la touche L reste une demande (refusée par l’hôte)', () => {
      expect(freeButton()).toBeNull();
      expect(press('l').defaultPrevented).toBe(true);
      expect(toggles).toBe(1);
    });

    it('pièce affichée : bouton « Libre » et touche L, état reçu de l’hôte', async () => {
      fixture.componentRef.setInput('freeCameraAvailable', true);
      await fixture.whenStable();
      const button = freeButton()!;
      expect(button.textContent?.replace(/\s+/g, ' ').trim()).toBe('L Libre');
      expect(button.getAttribute('aria-pressed')).toBe('false');
      expect(button.getAttribute('aria-label')).toContain('(touche L)');
      button.click();
      expect(press('L').defaultPrevented).toBe(true);
      press('l', { ctrlKey: true });
      expect(toggles).toBe(2);
      fixture.componentRef.setInput('freeCamera', true);
      await fixture.whenStable();
      expect(freeButton()!.getAttribute('aria-pressed')).toBe('true');
      expect(emitted).toEqual([]);
    });

    it('isFreeCameraKey : l et L seulement', () => {
      expect(isFreeCameraKey('l')).toBe(true);
      expect(isFreeCameraKey('L')).toBe(true);
      for (const key of ['1', 'p', 'z', '']) {
        expect(isFreeCameraKey(key)).toBe(false);
      }
    });
  });

  describe('plein jour et nuit (#75)', () => {
    let hours: number[];
    let clockToggles: number;
    beforeEach(() => {
      hours = [];
      clockToggles = 0;
      fixture.componentInstance.clockFrozenAt.subscribe((h) => hours.push(h));
      fixture.componentInstance.clockToggled.subscribe(() => clockToggles++);
    });

    it('J fige à midi, N à minuit (insensible à la casse), touches consommées', () => {
      for (const key of ['j', 'J', 'n', 'N']) {
        expect(press(key).defaultPrevented).toBe(true);
      }
      expect(hours).toEqual([12, 12, 0, 0]);
      expect(clockToggles).toBe(0);
      expect(emitted).toEqual([]);
    });

    it('J et N ignorées avec Ctrl, Alt, Meta, dans un champ de saisie ou déjà traitées', () => {
      press('j', { ctrlKey: true });
      press('n', { altKey: true });
      press('n', { metaKey: true });
      const field = document.createElement('input');
      field.setAttribute('data-test-field', '');
      document.body.appendChild(field);
      press('j', {}, field);
      const handled = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
      handled.preventDefault();
      document.body.dispatchEvent(handled);
      expect(hours).toEqual([]);
    });

    it('fixedHourForKey : j/J ⇒ 12, n/N ⇒ 0, sinon null ; touches distinctes de H, P et 1 à 5', () => {
      expect(DAY_KEY).toBe('j');
      expect(NIGHT_KEY).toBe('n');
      expect(fixedHourForKey('j')).toBe(12);
      expect(fixedHourForKey('J')).toBe(12);
      expect(fixedHourForKey('n')).toBe(0);
      expect(fixedHourForKey('N')).toBe(0);
      for (const key of ['h', 'H', 'p', '1', '5', 'k', 'm', 'Enter', '']) {
        expect(fixedHourForKey(key)).toBeNull();
      }
      for (const key of [DAY_KEY, NIGHT_KEY]) {
        expect(isClockKey(key)).toBe(false);
        expect(isPixelArtKey(key)).toBe(false);
        expect(presetForKey(key)).toBeNull();
      }
    });
  });

  it('les touches 1 à 5 émettent les 5 préréglages', () => {
    for (const key of ['1', '2', '3', '4', '5']) {
      expect(press(key).defaultPrevented).toBe(true);
    }
    expect(emitted).toEqual(['top', 'bottom', 'front', 'side', 'three-quarter']);
  });

  it('ignore les autres touches', () => {
    for (const key of ['0', '6', 'a', 'Enter', ' ']) {
      expect(press(key).defaultPrevented).toBe(false);
    }
    expect(emitted).toEqual([]);
  });

  it('ignore les touches avec Ctrl, Alt ou Meta', () => {
    press('1', { ctrlKey: true });
    press('2', { altKey: true });
    press('3', { metaKey: true });
    expect(emitted).toEqual([]);
  });

  it('ignore les touches tapées dans un champ de saisie', () => {
    for (const html of [
      '<input>',
      '<textarea></textarea>',
      '<select><option>a</option></select>',
      '<div contenteditable="true"><span>texte</span></div>',
    ]) {
      const wrapper = document.createElement('div');
      wrapper.setAttribute('data-test-field', '');
      wrapper.innerHTML = html;
      document.body.appendChild(wrapper);
      const field = wrapper.querySelector('span') ?? wrapper.firstElementChild!;
      expect(press('1', {}, field).defaultPrevented).toBe(false);
    }
    expect(emitted).toEqual([]);
  });

  it('ignore une touche déjà traitée ailleurs', () => {
    const event = new KeyboardEvent('keydown', { key: '1', bubbles: true, cancelable: true });
    event.preventDefault();
    document.body.dispatchEvent(event);
    expect(emitted).toEqual([]);
  });

  it('ne réagit plus après destruction', () => {
    fixture.destroy();
    press('1');
    expect(emitted).toEqual([]);
  });

  it('icônes pixel sur la grille de 12 pour nourrir, raclette, sécateur et photo (#724)', () => {
    const root = fixture.nativeElement as HTMLElement;
    const iconOf = (selector: string) => root.querySelector(`${selector} [data-pixel-icon]`);
    for (const [selector, icon] of [
      ['[data-action="nourrir"]', 'nourrir'],
      ['[data-scraper]', 'raclette'],
      ['[data-pruner]', 'secateur'],
      ['[data-action="photo"]', 'photo'],
    ] as const) {
      const element = iconOf(selector);
      expect(element?.getAttribute('aria-hidden'), selector).toBe('true');
      expect(element?.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 12 12');
      expect(element?.querySelectorAll('rect').length).toBe(TOOLBAR_ICON_PIXELS[icon].length);
    }
    // Les vues gardent leur libellé et leur touche, sans icône.
    expect(root.querySelectorAll('[role="toolbar"] [data-pixel-icon]').length).toBe(0);
  });
});

describe('presetForKey', () => {
  it('associe les touches 1 à 5, rien d’autre', () => {
    expect(presetForKey('1')).toBe('top');
    expect(presetForKey('5')).toBe('three-quarter');
    expect(presetForKey('')).toBeNull();
    expect(presetForKey('12')).toBeNull();
  });
});
