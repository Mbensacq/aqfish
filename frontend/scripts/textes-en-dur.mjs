// Textes d'interface écrits en dur (#1009, ADR 0212).
//
// Les zones déjà internationalisées ne doivent plus contenir de texte d'interface hors du
// catalogue (`src/app/ui/i18n/catalog-fr.ts`). Pour chaque fichier de PERIMETRE :
//   - gabarit Angular (`template:`) : aucun texte visible, aucun attribut textuel statique
//     (`aria-label="…"`, `title="…"`, `label="…"`…), aucune chaîne dans une expression sauf une
//     clé du catalogue (`{{ t('path.toggle') }}`) ;
//   - code TypeScript : aucune chaîne qui ressemble à une phrase (deux mots, ou une lettre
//     accentuée), hors commentaires et chemins d'import ;
//   - toute chaîne en forme de clé (`zone.element`) doit exister dans le catalogue.
//
//   node scripts/textes-en-dur.mjs   échoue au premier fichier fautif, en citant chaque texte
//
// Le périmètre s'étend zone par zone (partie B, #1010) : ajouter les fichiers à PERIMETRE.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP = join(ROOT, 'src', 'app');

/** Fichiers contrôlés, relatifs à `src/app` : zones extraites dans le catalogue. */
export const PERIMETRE = [
  'ui/first-tank-path/first-tank-path.ts',
  'ui/purchase-verdict/purchase-verdict.ts',
  'ui/purchase-verdict/purchase-lines.ts',
  'ui/purchase-verdict/purchase-forecast.ts',
  'ui/welcome/welcome.ts',
  'ui/welcome/guided-tour.ts',
  'ui/welcome/tour-tips.ts',
  // #1017 : réglages (fenêtre et bouton), aide-mémoire, barre du bas, tableau de bord.
  'ui/settings-window/settings-window.ts',
  'ui/control-panel/control-panel.ts',
  'ui/commands-help/commands-help.ts',
  'ui/view-presets-bar/view-presets-bar.ts',
  'ui/dashboard-frame/dashboard-frame.ts',
  'ui/dashboard-frame/dashboard-status.ts',
  // #1018 : catégories et réglages de la fenêtre « Réglages », « À propos ».
  'ui/settings-window/settings-categories.ts',
  'ui/about-page/about-page.ts',
  'ui/about-page/about-content.ts',
  // #1026 : wiki des espèces, séance d'entretien guidée, éditeur de décor.
  'ui/species-wiki/species-wiki.ts',
  'ui/care-session/care-session.ts',
  'ui/decor-editor/decor-editor.ts',
  // #1030 : pharmacie, album photo, nourriture, cartel et légende, guide, partage, intégrable.
  'ui/pharmacy/pharmacy.ts',
  'ui/photo-album/photo-album.ts',
  'ui/photo-album/photo-album-store.ts',
  'ui/food-kind-picker/food-kind-picker.ts',
  'ui/animal-spot/animal-cartel.ts',
  'ui/animal-spot/species-legend.ts',
  'ui/beginner-guide/beginner-guide.ts',
  'ui/share-offer/share-offer.ts',
  'ui/embed/embed-texts.ts',
  // #1032 : sections « Bacs » et « Produits » du panneau « Réglages ».
  'ui/control-panel/tanks-section.ts',
  'ui/control-panel/products-section.ts',
  // #1036 : sections du panneau, première moitié.
  'ui/control-panel/accessibility-section.ts',
  'ui/control-panel/care-section.ts',
  'ui/control-panel/day-section.ts',
  'ui/control-panel/decor-section.ts',
  'ui/control-panel/display-section.ts',
  'ui/control-panel/simulation-section.ts',
  'ui/control-panel/sound-section.ts',
  'ui/control-panel/save-section.ts',
  'ui/control-panel/water-section.ts',
  // #1037 : sections du panneau, seconde moitié.
  'ui/control-panel/environment-section.ts',
  'ui/control-panel/population-section.ts',
  'ui/control-panel/quarantine-section.ts',
  'ui/control-panel/room-section.ts',
  'ui/control-panel/species-sheet.ts',
  'ui/control-panel/treatment-notice.ts',
  'ui/control-panel/settings-summaries.ts',
];

/**
 * Fichiers du catalogue de référence, relatifs à `src/app` : `catalog-fr.ts` et les parties
 * qu'il fusionne (`...SETTINGS_FR`, `...PANELS_FR`, `...TOOLS_FR`,
 * `...CONTROL_FR`, `...SECTIONS_FR`).
 */
export const CATALOGUES = [
  'ui/i18n/catalog-fr.ts',
  'ui/i18n/catalog-settings-fr.ts',
  'ui/i18n/catalog-panels-fr.ts',
  'ui/i18n/catalog-tools-fr.ts',
  'ui/i18n/catalog-control-fr.ts',
  'ui/i18n/catalog-sections-fr.ts',
];

/** Attributs HTML dont la valeur est lue ou affichée : jamais de texte statique. */
const TEXT_ATTRIBUTES = new Set([
  'aria-label',
  'aria-description',
  'aria-roledescription',
  'aria-placeholder',
  'aria-valuetext',
  'title',
  'alt',
  'placeholder',
  'label',
]);

/** Forme d'une clé du catalogue : segments séparés par des points. */
const KEY_PATTERN = /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)+$/;

/**
 * Vrai si `literal` a la forme d'une clé du catalogue. Les clés du stockage du navigateur
 * (`'aqfish.album.v1'`, préfixe `aqfish.`) ont la même forme mais n'en sont pas (#1030).
 */
function isCatalogKey(literal) {
  return KEY_PATTERN.test(literal) && !literal.startsWith('aqfish.');
}

/** Vrai si `text` ressemble à du texte lisible : deux mots, ou une lettre hors ASCII. */
export function looksLikeProse(text) {
  return /\p{L}\s+\p{L}/u.test(text) || /[^\x00-\x7F]/u.test(text.replace(/[^\p{L}]/gu, ''));
}

/** Clés du catalogue de référence (`'zone.element': …`). */
export function catalogKeys(text) {
  return new Set([...text.matchAll(/^\s*'([\w.]+)':/gm)].map((match) => match[1]));
}

/** Clés de tous les fichiers du catalogue de référence (`CATALOGUES`). */
export function referenceKeys() {
  return new Set(
    CATALOGUES.flatMap((file) => [...catalogKeys(readFileSync(join(APP, file), 'utf8'))]),
  );
}

/** Chaînes littérales d'une expression de gabarit (`t('a.b')`, `x ? 'a' : 'b'`). */
export function expressionLiterals(expression) {
  return [...expression.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g)].map(
    (match) => match[1] ?? match[2],
  );
}

/** Indice juste après la parenthèse fermante qui équilibre celle de `start`. */
function skipParentheses(text, start) {
  let depth = 0;
  for (let index = start; index < text.length; index++) {
    if (text[index] === '(') depth++;
    if (text[index] === ')' && --depth === 0) return index + 1;
  }
  return text.length;
}

/** Fin d'une balise ouverte en `start` (`<…>`), guillemets respectés. */
function tagEnd(text, start) {
  let quote = null;
  for (let index = start; index < text.length; index++) {
    const char = text[index];
    if (quote !== null) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '>') {
      return index + 1;
    }
  }
  return text.length;
}

/** Attributs d'une balise : nom et valeur (`null` sans valeur). */
function tagAttributes(tag) {
  return [...tag.matchAll(/([^\s=<>/"']+)(?:\s*=\s*"([^"]*)")?/g)]
    .slice(1)
    .map((match) => ({ name: match[1], value: match[2] ?? null }));
}

/** Défauts des attributs d'une balise ; `expressions` reçoit les expressions liées. */
function checkTag(tag, problems, expressions) {
  for (const { name, value } of tagAttributes(tag)) {
    if (value === null) continue;
    const bound = /^[[(]/.test(name) || name.startsWith('*');
    const plainName = name.replace(/^\[(attr\.)?|\]$/g, '');
    if (bound) {
      expressions.push({ expression: value, textual: TEXT_ATTRIBUTES.has(plainName) });
    } else if (TEXT_ATTRIBUTES.has(name) && /\p{L}/u.test(value)) {
      problems.push(`attribut ${name}="${value}"`);
    }
  }
}

/**
 * Défauts d'un gabarit Angular : textes visibles hors interpolation, attributs textuels
 * statiques, chaînes d'expression qui ne sont pas des clés. Renvoie aussi les clés citées.
 */
export function templateProblems(template) {
  const problems = [];
  const expressions = [];
  let text = template.replace(/<!--[\s\S]*?-->/g, ' ');
  text = text.replace(/\{\{([\s\S]*?)\}\}/g, (_, expression) => {
    expressions.push({ expression, textual: true });
    return ' ';
  });
  let visible = '';
  for (let index = 0; index < text.length;) {
    const char = text[index];
    if (char === '<') {
      const end = tagEnd(text, index);
      checkTag(text.slice(index, end), problems, expressions);
      index = end;
    } else if (text.startsWith('@let ', index)) {
      // `@let nom = expression;` : une expression, pas un texte visible.
      const end = text.indexOf(';', index);
      const stop = end === -1 ? text.length : end + 1;
      expressions.push({ expression: text.slice(index + 5, stop - 1), textual: true });
      index = stop;
    } else if (char === '@' && /^@[a-z]/.test(text.slice(index, index + 2))) {
      const word = /^@[a-z]+(\s+if)?\s*/.exec(text.slice(index))?.[0] ?? '@';
      index += word.length;
      if (text[index] === '(') index = skipParentheses(text, index);
    } else {
      visible += char === '{' || char === '}' || char === ';' ? ' ' : char;
      index++;
    }
  }
  for (const piece of visible.split(/\s{2,}|\n/)) {
    if (/\p{L}/u.test(piece)) problems.push(`texte « ${piece.trim()} »`);
  }
  const keys = [];
  for (const { expression, textual } of expressions) {
    for (const literal of expressionLiterals(expression)) {
      if (isCatalogKey(literal)) keys.push(literal);
      else if (textual && /\p{L}/u.test(literal)) problems.push(`chaîne '${literal}'`);
    }
  }
  return { problems, keys };
}

/** Texte d'un littéral de gabarit sans substitution, `null` pour tout autre nœud. */
function templateText(ts, node) {
  return ts.isNoSubstitutionTemplateLiteral(node) ? node.text : null;
}

/** Vrai si `node` est la valeur de la propriété `template` d'un objet. */
function isTemplateProperty(ts, node) {
  const parent = node.parent;
  return (
    parent !== undefined &&
    ts.isPropertyAssignment(parent) &&
    parent.initializer === node &&
    parent.name.getText() === 'template'
  );
}

/**
 * Valeurs de l'objet `host` d'un composant (`'[style.--x]': 'colors.ink'`) : des expressions
 * de liaison, lues comme celles d'un gabarit ; `null` pour tout autre nœud.
 */
function hostExpressions(ts, node) {
  if (
    !ts.isPropertyAssignment(node) ||
    node.name.getText() !== 'host' ||
    !ts.isObjectLiteralExpression(node.initializer)
  ) {
    return null;
  }
  return node.initializer.properties
    .filter((property) => ts.isPropertyAssignment(property))
    .map((property) => templateText(ts, property.initializer) ?? literalText(ts, property))
    .filter((expression) => expression !== null);
}

/** Texte d'une valeur de propriété en chaîne simple, `null` sinon. */
function literalText(ts, property) {
  return ts.isStringLiteral(property.initializer) ? property.initializer.text : null;
}

/** Morceaux de texte d'une chaîne TypeScript (un gabarit à substitutions en a plusieurs). */
function literalPieces(ts, node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
  if (ts.isTemplateExpression(node)) {
    return [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
  }
  return [];
}

/** Défauts d'un fichier source : gabarit et chaînes TypeScript, clés inconnues comprises. */
export function fileProblems(ts, fileName, source, keys) {
  const tree = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const problems = [];
  const usedKeys = [];
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    const template = isTemplateProperty(ts, node) ? templateText(ts, node) : null;
    if (template !== null) {
      const result = templateProblems(template);
      problems.push(...result.problems.map((problem) => `gabarit : ${problem}`));
      usedKeys.push(...result.keys);
      return;
    }
    const host = hostExpressions(ts, node);
    if (host !== null) {
      for (const literal of host.flatMap(expressionLiterals)) {
        if (isCatalogKey(literal)) usedKeys.push(literal);
        else if (looksLikeProse(literal)) problems.push(`hôte : chaîne '${literal}'`);
      }
      return;
    }
    for (const piece of literalPieces(ts, node)) {
      if (isCatalogKey(piece)) usedKeys.push(piece);
      else if (looksLikeProse(piece)) problems.push(`chaîne '${piece}'`);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  for (const key of usedKeys) {
    if (!keys.has(key)) problems.push(`clé absente du catalogue : ${key}`);
  }
  return problems;
}

function main() {
  const ts = require('typescript');
  const keys = referenceKeys();
  let failures = 0;
  for (const file of PERIMETRE) {
    const problems = fileProblems(ts, file, readFileSync(join(APP, file), 'utf8'), keys);
    for (const problem of problems) {
      console.error(`${file} : ${problem}`);
    }
    failures += problems.length;
  }
  if (failures > 0) {
    console.error(
      `${failures} texte(s) d'interface en dur : les passer par le catalogue (ADR 0212).`,
    );
    process.exitCode = 1;
    return;
  }
  console.log(
    `Textes en dur : aucun (${PERIMETRE.length} fichiers, ${keys.size} clés au catalogue).`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
