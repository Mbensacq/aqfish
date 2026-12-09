import { TestBed } from '@angular/core/testing';

import { GESTURE_COMMANDS, KEY_COMMANDS } from '../../core/commands/commands';
import { catalogIssues } from '../../core/i18n/i18n';
import {
  COMMAND_GROUP_KEYS,
  GESTURE_EFFECT_KEYS,
  GESTURE_KEYS,
  helpBlocks,
  KEY_COMMAND_KEYS,
} from '../commands-help/command-texts';
import { CommandsHelp } from '../commands-help/commands-help';
import {
  COMMANDS_HELP_DEFAULT_OPEN,
  COMMANDS_HELP_STORE,
  createFallbackStore,
} from '../commands-help/commands-help-store';
import { ViewPresetsBar } from '../view-presets-bar/view-presets-bar';
import { COMMANDS_EN } from './catalog-commands-en';
import { COMMANDS_FR } from './catalog-commands-fr';
import { TOOLS_EN } from './catalog-tools-en';
import { TOOLS_FR } from './catalog-tools-fr';
import { I18n, LOCALE_STORE } from './i18n';

type Locale = 'fr' | 'en';
const CATALOGS = { fr: COMMANDS_FR, en: COMMANDS_EN } as const;
const TOOLS = { fr: TOOLS_FR, en: TOOLS_EN } as const;

/** Textes des éléments `selector` de `root`, blancs réduits. */
function texts(root: HTMLElement, selector: string, attribute?: string): string[] {
  return [...root.querySelectorAll(selector)].map((el) =>
    ((attribute ? el.getAttribute(attribute) : el.textContent) ?? '').replace(/\s+/g, ' ').trim(),
  );
}

/** Aide-mémoire déplié, dans la langue `locale`. */
async function openHelp(locale: Locale): Promise<HTMLElement> {
  TestBed.inject(I18n).setLocale(locale);
  const fixture = TestBed.createComponent(CommandsHelp);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

/** Barre des vues (caméra libre proposée), dans la langue `locale`. */
async function openToolbar(locale: Locale): Promise<HTMLElement> {
  TestBed.inject(I18n).setLocale(locale);
  const fixture = TestBed.createComponent(ViewPresetsBar);
  fixture.componentRef.setInput('freeCameraAvailable', true);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

/** Aide-mémoire des commandes et noms accessibles de la barre des vues (#1092). */
describe('Interface en anglais : aide-mémoire des commandes (#1092)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_STORE, useValue: createFallbackStore(null) },
        { provide: COMMANDS_HELP_STORE, useValue: createFallbackStore(null) },
        { provide: COMMANDS_HELP_DEFAULT_OPEN, useValue: true },
      ],
    });
  });

  it('catalogue anglais : mêmes clés, mêmes valeurs à insérer', () => {
    expect(catalogIssues(COMMANDS_FR, COMMANDS_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('chaque clé des tables existe au catalogue, et chaque clé du catalogue sert', () => {
    const used = new Set<string>([
      ...Object.values(COMMAND_GROUP_KEYS),
      ...Object.values(KEY_COMMAND_KEYS),
      ...Object.values(GESTURE_KEYS),
      ...Object.values(GESTURE_EFFECT_KEYS),
    ]);
    expect([...used].sort()).toEqual(Object.keys(COMMANDS_FR).sort());
  });

  it.each(['fr', 'en'] as const)('en %s : chaque effet de touche tient sur une ligne', (locale) => {
    // 38 caractères : la plus longue description française, qui tient à 1280 × 720 (#79).
    for (const command of KEY_COMMANDS) {
      const text = CATALOGS[locale][KEY_COMMAND_KEYS[command.id]];
      expect(text.length, `${locale} ${command.id}`).toBeLessThanOrEqual(38);
    }
    expect(CATALOGS[locale]['commands.effect.scrape'].length).toBeLessThanOrEqual(38);
  });

  it.each(['fr', 'en'] as const)(
    'en %s : le geste « spot » nomme le cartel et son bouton de fiche, sur une ligne',
    (locale) => {
      // #1099 : « Species card » (nom anglais du cartel, #919) et « Sheet », son bouton.
      const text = CATALOGS[locale]['commands.effect.spot'];
      expect(text.length).toBeLessThanOrEqual(38);
      expect(text.toLowerCase()).toContain(TOOLS[locale]['cartel.sheet'].toLowerCase());
      expect(text).toMatch(locale === 'en' ? /^Species card: / : /^Cartel : /);
    },
  );

  it('caméra libre : les touches de déplacement de chaque disposition, et le glisser', () => {
    expect(COMMANDS_FR['commands.key.cameraLibre']).toBe('Caméra libre : ZQSD, E/C, glisser');
    expect(COMMANDS_EN['commands.key.cameraLibre']).toBe('Free camera: WASD, E/C, drag');
  });

  it('en anglais : titres des groupes, touches, gestes et effets traduits', async () => {
    const root = await openHelp('en');
    expect(texts(root, 'h3')).toEqual([
      'Views',
      'Display',
      'Time',
      'Food',
      'Mouse',
      'Touch screen',
      'Help',
    ]);
    for (const command of KEY_COMMANDS) {
      const row = root.querySelector(`[data-command="${command.id}"]`) as HTMLElement;
      expect(texts(row, 'kbd'), command.id).toEqual([command.display]);
      expect(texts(row, 'dd'), command.id).toEqual([COMMANDS_EN[KEY_COMMAND_KEYS[command.id]]]);
    }
    for (const gesture of GESTURE_COMMANDS) {
      const row = root.querySelector(`[data-command="${gesture.id}"]`) as HTMLElement;
      expect(texts(row, 'dt'), gesture.id).toEqual([COMMANDS_EN[GESTURE_KEYS[gesture.id]]]);
      expect(texts(row, 'dd'), gesture.id).toEqual([
        COMMANDS_EN[GESTURE_EFFECT_KEYS[gesture.effect]],
      ]);
    }
    expect(texts(root, '[data-command="vue-cote"] dd')).toEqual(['Side view']);
    expect(texts(root, '[data-command="souris-molette"] dt')).toEqual(['Scroll wheel']);
    // Aucune lettre accentuée du français dans le panneau.
    expect(root.textContent).not.toMatch(/[éèêàùç]/iu);
  });

  it('en français : mêmes lignes qu’avant le catalogue, mot pour mot', async () => {
    const root = await openHelp('fr');
    expect(texts(root, 'h3')).toEqual([
      'Vues',
      'Affichage',
      'Heure',
      'Nourriture',
      'Souris',
      'Écran tactile',
      'Aide',
    ]);
    expect(texts(root, '[data-command="vue-cote"] dd')).toEqual(['Vue de côté']);
    expect(texts(root, '[data-command="nourrir"] dd')).toEqual([
      'Nourrir : granulés au centre du bac',
    ]);
    expect(
      texts(
        root,
        '[data-command="tactile-deux-doigts"] dt, [data-command="tactile-deux-doigts"] dd',
      ),
    ).toEqual(['Deux doigts', 'Pincer pour zoomer, glisser pour déplacer']);
    expect(texts(root, '[data-command="souris-raclette"] dd')).toEqual([
      'Raclette en main : gratter les algues',
    ]);
  });

  it('suit un changement de langue sans recréer le panneau', async () => {
    const root = await openHelp('fr');
    TestBed.inject(I18n).setLocale('en');
    TestBed.tick();
    expect(texts(root, '[data-command="aide"] dd')).toEqual(['Show or fold this reminder']);
  });

  it('helpBlocks : une ligne par touche et par geste, groupes de l’aide-mémoire', () => {
    const blocks = helpBlocks();
    expect(blocks.map((block) => block.title)).toEqual(
      blocks.map((block) => COMMAND_GROUP_KEYS[block.id]),
    );
    expect(blocks.flatMap((block) => block.rows).length).toBe(
      KEY_COMMANDS.length + GESTURE_COMMANDS.length,
    );
    expect(helpBlocks([])).toEqual([]);
  });

  it('en anglais : noms accessibles de la barre des vues, caméra libre et nourrissage', async () => {
    const root = await openToolbar('en');
    expect(texts(root, '[data-preset]', 'aria-label')).toEqual([
      'Top view (1 key)',
      'Bottom view (2 key)',
      'Front view (3 key)',
      'Side view (4 key)',
      'Three-quarter view (5 key)',
    ]);
    expect(texts(root, '[data-action="camera-libre"]', 'aria-label')).toEqual([
      'Free camera: WASD, E/C, drag (L key)',
    ]);
    expect(texts(root, '[data-action="nourrir"]', 'aria-label')).toEqual([
      'Feed: pellets at the tank centre (G key)',
    ]);
  });

  it('en français : noms accessibles de la barre inchangés', async () => {
    const root = await openToolbar('fr');
    expect(texts(root, '[data-preset]', 'aria-label')[3]).toBe('Vue de côté (touche 4)');
    expect(texts(root, '[data-action="camera-libre"]', 'aria-label')).toEqual([
      'Caméra libre : ZQSD, E/C, glisser (touche L)',
    ]);
  });
});
