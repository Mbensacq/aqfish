import { TestBed } from '@angular/core/testing';

import { GUIDE_STEPS, whyTopic, WHY_TOPIC_ORDER } from '../../sim/beginner-help';
import { BeginnerGuide } from '../beginner-guide/beginner-guide';
import { BEGINNER_GUIDE_STORE, BeginnerGuideState } from '../beginner-guide/beginner-guide-state';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { HELP_EN } from './catalog-help-en';
import { HELP_FR } from './catalog-help-fr';
import { I18n, LOCALE_STORE } from './i18n';

/** Textes français du catalogue de l'aide qui changent en anglais (#1052). */
const FRENCH = Object.entries(HELP_FR)
  .filter(([key, text]) => text !== HELP_EN[key as keyof typeof HELP_EN])
  .map(([, text]) => text);

/** Textes des éléments `selector` de `root`, blancs réduits. */
function texts(root: HTMLElement, selector: string): string[] {
  return [...root.querySelectorAll(selector)].map(
    (el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  );
}

/** Guide du débutant ouvert dans la langue `locale`, l'explication `topic` dépliée. */
function openGuide(locale: 'fr' | 'en', topic: (typeof WHY_TOPIC_ORDER)[number]): HTMLElement {
  TestBed.inject(I18n).setLocale(locale);
  const fixture = TestBed.createComponent(BeginnerGuide);
  TestBed.inject(BeginnerGuideState).show(topic);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

/** « Guide du débutant » (#1052) : en anglais par le catalogue, en français ceux de `sim/`. */
describe('Interface en anglais : guide du débutant (#1052)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_STORE, useValue: createFallbackStore(null) },
        { provide: BEGINNER_GUIDE_STORE, useValue: createFallbackStore(null) },
      ],
    });
  });

  it('en français : étapes et explications de sim/', () => {
    const root = openGuide('fr', 'azote');
    expect(texts(root, '.guide__step-title')).toEqual(GUIDE_STEPS.map((step) => step.title));
    expect(texts(root, '[data-why-toggle]')).toEqual(
      WHY_TOPIC_ORDER.map((id) => whyTopic(id).title),
    );
    expect(texts(root, '[data-why-text] p')).toEqual(whyTopic('azote').paragraphs);
  });

  it.each(WHY_TOPIC_ORDER)('en anglais, « %s » déplié : aucun libellé français', (topic) => {
    const root = openGuide('en', topic);
    const shown = root.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(FRENCH.filter((french) => shown.includes(french))).toEqual([]);
    expect(texts(root, '.guide__step-title')[0]).toBe('Set up the tank');
    expect(shown).toContain(HELP_EN['help.approximation']);
  });
});
