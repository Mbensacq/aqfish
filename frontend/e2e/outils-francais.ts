import type { Page } from '@playwright/test';

/**
 * Repérage du français dans un texte affiché en anglais (#1083, critère 1 de #1010). Un texte
 * est suspect s'il contient une lettre accentuée du français ou un mot outil français (mots
 * entiers, sans tenir compte de la casse : « la » n'est pas repéré dans « table »). Les noms
 * propres et noms scientifiques qui tomberaient sous ces règles sont retirés du texte avant le
 * contrôle (`ENGLISH_EXCEPTIONS`).
 */

/** Lettres accentuées propres au français (majuscules comprises, drapeau `i`). */
const FRENCH_LETTERS = /[éèêàùç]/iu;

/** Mots outils français, absents d'un texte anglais (comparés en mots entiers). */
const FRENCH_WORDS: ReadonlySet<string> = new Set([
  'le',
  'la',
  'les',
  'des',
  'une',
  'pour',
  'avec',
  // Libellés courts du tableau de bord restés français malgré tout (#1105).
  'bonne',
  'mauvaise',
  'faim',
  'malades',
]);

/**
 * Lignes entières françaises faites d'un mot qui existe aussi en anglais (#1105) : repérées
 * seules sur leur ligne, comme le tableau de bord les affiche (libellé d'une jauge ou d'un
 * niveau), jamais au milieu d'une phrase anglaise. Comparaison exacte, casse comprise.
 */
const FRENCH_LINES: ReadonlySet<string> = new Set(['Bon', 'Critique']);

/**
 * Textes admis dans l'interface anglaise malgré les règles ci-dessus : 20 entrées au plus,
 * chacune justifiée. Comparaison exacte, casse comprise.
 */
export const ENGLISH_EXCEPTIONS: readonly string[] = [
  // Langue « Français » du sélecteur de langue : nom de la langue dans sa propre langue.
  'Français',
  // Verbe anglais « to pour » (pharmacie : « The products you pour into the water »).
  'you pour',
  // Titre officiel d'un texte réglementaire français, cité tel quel par le statut légal des
  // amphibiens dans le wiki (décision de #1094).
  'arrêté du 8 octobre 2018 modifié le 5 septembre 2025',
];

/** Plafond de la liste d'exceptions (critère de #1083). */
export const MAX_EXCEPTIONS = 20;

/**
 * Lacunes connues de la traduction, chacune suivie par une issue ouverte : tolérées tant que
 * l'issue n'est pas traitée. Corriger une lacune, c'est aussi retirer son entrée ici. Une
 * lacune vise des lignes (`line`) ou une zone entière de l'écran (`zone`, sélecteur CSS).
 */
export interface KnownGap {
  readonly issue: number;
  readonly line?: RegExp;
  readonly zone?: string;
}

export const KNOWN_GAPS: readonly KnownGap[] = [
  // Détail d'une ligne de la liste des bacs (`sim/tank-list.ts`, « 24 animaux · 288 L · faim
  // 50 % ») : repéré depuis que « faim » est un mot français du contrôle (#1105).
  { issue: 1110, line: /^(vide|\d+ anima(l|ux)) · \d+ L( · |$)/ },
];

/** Ce qui reste d'une ligne une fois les exceptions retirées. */
function withoutExceptions(line: string, exceptions: readonly string[]): string {
  let rest = line;
  for (const exception of exceptions) {
    rest = rest.split(exception).join(' ');
  }
  return rest;
}

/**
 * Vrai si `line` (exceptions retirées) contient une lettre accentuée ou un mot outil français, ou
 * n'est faite que d'un libellé français ambigu (`FRENCH_LINES`).
 */
export function looksFrench(
  line: string,
  exceptions: readonly string[] = ENGLISH_EXCEPTIONS,
): boolean {
  const rest = withoutExceptions(line, exceptions);
  if (FRENCH_LINES.has(rest.trim()) || FRENCH_LETTERS.test(rest)) {
    return true;
  }
  const words = rest.toLowerCase().match(/\p{L}+/gu) ?? [];
  return words.some((word) => FRENCH_WORDS.has(word));
}

/**
 * Lignes de `text` repérées comme françaises (sans doublon, dans l'ordre), précédées de
 * `screen` pour situer l'écran dans le message d'échec.
 */
export function frenchLines(
  screen: string,
  text: string,
  exceptions: readonly string[] = ENGLISH_EXCEPTIONS,
): string[] {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && looksFrench(line, exceptions));
  return [...new Set(lines)].map((line) => `${screen} : ${line}`);
}

/**
 * Texte visible de la page : `innerText` du document (les éléments masqués n'y sont pas), plus
 * les textes indicatifs (`placeholder`) des champs visibles, affichés sans être du contenu.
 */
export async function visibleText(page: Page): Promise<string> {
  return page.evaluate(() => {
    const placeholders = [...document.querySelectorAll<HTMLElement>('[placeholder]')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => el.getAttribute('placeholder') ?? '');
    return [document.body.innerText, ...placeholders].join('\n');
  });
}

/** Texte visible des zones de `gaps` présentes à l'écran. */
async function zonesText(page: Page, gaps: readonly KnownGap[]): Promise<string> {
  const zones = gaps.flatMap((gap) => (gap.zone ? [gap.zone] : []));
  return page.evaluate(
    (selectors) =>
      selectors
        .flatMap((selector) => [...document.querySelectorAll<HTMLElement>(selector)])
        .map((el) => el.innerText)
        .join('\n'),
    zones,
  );
}

/**
 * Lignes françaises de l'écran affiché, pour `screen` (voir `frenchLines`), hors lacunes
 * connues (`gaps`) : lignes visées par un motif ou présentes dans une zone tolérée.
 */
export async function frenchOnScreen(
  page: Page,
  screen: string,
  gaps: readonly KnownGap[] = KNOWN_GAPS,
): Promise<string[]> {
  const tolerated = new Set(frenchLines(screen, await zonesText(page, gaps)));
  return frenchLines(screen, await visibleText(page)).filter((found) => {
    const line = found.slice(screen.length + ' : '.length);
    return !tolerated.has(found) && !gaps.some((gap) => gap.line?.test(line));
  });
}
