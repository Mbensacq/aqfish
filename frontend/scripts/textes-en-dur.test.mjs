import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  PERIMETRE,
  isControlled,
  catalogKeys,
  referenceKeys,
  fileProblems,
  looksLikeProse,
  templateProblems,
} from './textes-en-dur.mjs';

const ts = createRequire(import.meta.url)('typescript');
const APP = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'app');
const KEYS = new Set(['path.toggle', 'tour.next', 'tour.finish']);

/** Composant minimal dont le gabarit est `template`. */
function component(template, extra = '') {
  return `import { Component } from '@angular/core';
@Component({ selector: 'app-x', template: \`${template}\` })
export class X { ${extra} }`;
}

describe('textes-en-dur : gabarits', () => {
  it('accepte un gabarit dont les textes passent par le catalogue', () => {
    const template = `@if (shown(); as path) {
      <button type="button" [attr.aria-label]="t('path.toggle')" data-x (click)="go()">
        {{ t('path.toggle') }} <span>{{ path.done }}/{{ path.total }}</span>
      </button>
    } @else {
      <p>{{ t(last ? 'tour.finish' : 'tour.next') }}</p>
    }`;
    assert.deepEqual(templateProblems(template).problems, []);
    assert.deepEqual([...templateProblems(template).keys].sort(), [
      'path.toggle',
      'path.toggle',
      'tour.finish',
      'tour.next',
    ]);
  });

  it('signale un texte visible, même coupé sur deux lignes', () => {
    const { problems } = templateProblems(`<p>\n  Votre bac\n  tourne.\n</p>`);
    assert.deepEqual(problems, ['texte « Votre bac »', 'texte « tourne. »']);
  });

  it('signale un attribut textuel statique, pas un attribut technique', () => {
    const { problems } = templateProblems(
      `<aside class="path" aria-label="Parcours" data-step="fin" title="Aide"></aside>`,
    );
    assert.deepEqual(problems, ['attribut aria-label="Parcours"', 'attribut title="Aide"']);
  });

  it('signale une entrée « label » statique d’un composant enfant', () => {
    const { problems } = templateProblems(`<app-lines [lines]="l" label="Lignes du verdict" />`);
    assert.deepEqual(problems, ['attribut label="Lignes du verdict"']);
  });

  it('signale une chaîne affichée qui n’est pas une clé', () => {
    const { problems } = templateProblems(`<b>{{ last ? 'Terminer' : 'Suivant' }}</b>`);
    assert.deepEqual(problems, ["chaîne 'Terminer'", "chaîne 'Suivant'"]);
  });

  it('ignore les commentaires, la ponctuation et les classes calculées', () => {
    const template = `<!-- Un commentaire en français. -->
      <li [class]="'buy__line buy__line--' + line.level">{{ n }}. {{ title }} · {{ x }}</li>`;
    assert.deepEqual(templateProblems(template).problems, []);
  });

  it('lit `@let` comme une expression, pas comme un texte (#1026)', () => {
    const ok = templateProblems(`@let parts = lists();\n<h3>{{ t('wiki.present') }}</h3>`);
    assert.deepEqual(ok.problems, []);
    const { problems } = templateProblems(`@let titre = 'Dans le bac';<h3>{{ titre }}</h3>`);
    assert.deepEqual(problems, ["chaîne 'Dans le bac'"]);
  });
});

describe('textes-en-dur : fichiers', () => {
  it('signale une phrase en TypeScript, pas un identifiant ni un sélecteur', () => {
    const source = component(
      '<p>{{ t(key) }}</p>',
      `private readonly a = '[data-welcome]'; private readonly b = 'aqfish.parcours.v1';
       private readonly c = 'Eau douce et chaude.'; private readonly d = \`Bac (\${x}).\`;`,
    );
    assert.deepEqual(fileProblems(ts, 'x.ts', source, new Set()), [
      "chaîne 'Eau douce et chaude.'",
    ]);
  });

  it('une clé du stockage (`aqfish.…`) n’est pas une clé du catalogue (#1030)', () => {
    const source = component('<p></p>', "k = 'aqfish.album.v1'; j = 'album.gone';");
    assert.deepEqual(fileProblems(ts, 'x.ts', source, KEYS), [
      'clé absente du catalogue : album.gone',
    ]);
  });

  it('un nom de fichier (`sw.js`) n’est pas une clé du catalogue (#1038)', () => {
    const source = component(
      '<p></p>',
      "u = 'sw.js'; m = 'manifest.webmanifest'; j = 'tour.gone';",
    );
    assert.deepEqual(fileProblems(ts, 'x.ts', source, KEYS), [
      'clé absente du catalogue : tour.gone',
    ]);
  });

  it('ignore le message d’une erreur levée, jamais affiché (#1038)', () => {
    const source = `export function f(x: number): void {
      if (x < 0) throw new RangeError(\`Valeur « \${x} » hors bornes\`);
      const shown = 'Valeur hors bornes';
    }`;
    assert.deepEqual(fileProblems(ts, 'x.ts', source, KEYS), ["chaîne 'Valeur hors bornes'"]);
  });

  it('signale une clé absente du catalogue', () => {
    const source = component("<p>{{ t('path.gone') }}</p>", "k = 'tour.missing';");
    assert.deepEqual(fileProblems(ts, 'x.ts', source, KEYS), [
      'clé absente du catalogue : path.gone',
      'clé absente du catalogue : tour.missing',
    ]);
  });

  it('lit les valeurs de « host » comme des expressions de liaison', () => {
    const source = `import { Component } from '@angular/core';
@Component({
  selector: 'app-x',
  template: '',
  host: {
    '[style.--fond]': 'colors.background',
    '(click)': 'toggle($event)',
    '[attr.title]': "t('tour.next')",
    '[attr.aria-label]': "'Fermer la fenêtre'",
  },
})
export class X {}`;
    assert.deepEqual(fileProblems(ts, 'x.ts', source, KEYS), ["hôte : chaîne 'Fermer la fenêtre'"]);
  });

  it('ignore les commentaires et les chemins d’import', () => {
    const source = `import { A } from './un chemin à espaces';
      /** Une phrase de documentation, avec des accents. */
      export const A = 1;`;
    assert.deepEqual(fileProblems(ts, 'x.ts', source, KEYS), []);
  });

  it('phrase : deux mots ou une lettre accentuée', () => {
    assert.equal(looksLikeProse('Fermer la fenêtre'), true);
    assert.equal(looksLikeProse('Réglages'), true);
    assert.equal(looksLikeProse('Fermer'), false);
    assert.equal(looksLikeProse('path__hide'), false);
  });

  it('le périmètre est tout ui/, hors tests et catalogues (#1038)', () => {
    assert.equal(isControlled('ui/aquarium-host/aquarium-host.ts'), true);
    assert.equal(isControlled('ui/i18n/i18n.ts'), true);
    assert.equal(isControlled('ui/i18n/catalog-host-fr.ts'), false);
    assert.equal(isControlled('ui/aquarium-host/aquarium-host.spec.ts'), false);
    assert.equal(isControlled('sim/journal.ts'), false);
    assert.ok(PERIMETRE.includes('ui/aquarium-host/save-share-controller.ts'));
    assert.ok(PERIMETRE.includes('ui/control-panel/population-view.ts'));
    assert.ok(PERIMETRE.includes('ui/control-panel/treatment-notice.ts'));
    assert.equal(isControlled('ui/i18n/catalog-gestures-fr.ts'), false);
    assert.ok(PERIMETRE.length > 100);
  });

  it('le périmètre réel ne contient aucun texte en dur ni clé inconnue', () => {
    const keys = referenceKeys();
    assert.ok(keys.size > 0);
    assert.ok(keys.has('setting.lighting.name'), 'clés des parties fusionnées (#1018)');
    assert.ok(keys.has('treatmentGesture.salt.dose'), 'messages des gestes de soin (#1082)');
    for (const file of PERIMETRE) {
      const source = readFileSync(join(APP, file), 'utf8');
      assert.deepEqual(fileProblems(ts, file, source, keys), [], file);
    }
  });
});
