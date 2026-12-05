import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ControlPanel } from '../control-panel/control-panel';
import { EN } from '../i18n/catalog-en';
import { FR } from '../i18n/catalog-fr';
import {
  categoriesOf,
  categoryKey,
  groupKey,
  settingKey,
  DEFAULT_SETTINGS_CATEGORY,
  neighbourCategory,
  SETTINGS_CATEGORIES,
  SETTINGS_GROUPS,
  settingsCategory,
  type SettingId,
  type SettingsCategoryId,
} from './settings-categories';

/** Titre français d'une catégorie (catalogue de référence). */
const title = (id: SettingsCategoryId) => FR[categoryKey(id, 'title')];

/** Panneau actuel avec toutes ses sections : pièce affichée, points blancs visibles. */
@Component({
  imports: [ControlPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-control-panel [roomShown]="true" [ichCount]="1" />`,
})
class FullPanelHost {}

/** Sections du panneau actuel, par leur attribut `data-section`, dans l'ordre du document. */
async function panelSections(): Promise<string[]> {
  TestBed.configureTestingModule({ imports: [FullPanelHost] });
  const fixture = TestBed.createComponent(FullPanelHost);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  root.querySelector<HTMLButtonElement>('.control-panel__toggle')!.click();
  await fixture.whenStable();
  return [...root.querySelectorAll('[data-section]')].map((el) => el.getAttribute('data-section')!);
}

describe('catégories des réglages (#722)', () => {
  it('chaque section du panneau actuel est dans une et une seule catégorie', async () => {
    const sections = await panelSections();
    expect(sections.length).toBe(14);
    const declared = SETTINGS_CATEGORIES.flatMap((category) => category.sections);
    expect(new Set(declared).size).toBe(declared.length);
    expect([...declared].sort()).toEqual([...sections].sort());
  });

  it('groupes dans l’ordre de docs/INTERFACE.md, chacun non vide, catégories regroupées', () => {
    expect(SETTINGS_GROUPS.map((group) => FR[groupKey(group)])).toEqual([
      'Le bac',
      'Simulation',
      'Préférences',
      'Données',
    ]);
    const ordered = SETTINGS_GROUPS.flatMap((group) => categoriesOf(group));
    expect(ordered).toEqual([...SETTINGS_CATEGORIES]);
    for (const group of SETTINGS_GROUPS) {
      expect(categoriesOf(group).length).toBeGreaterThan(0);
    }
    expect(categoriesOf('tank').map((category) => title(category.id))).toEqual([
      'Bac et milieu',
      'Population',
      'Eau et matériel',
      'Soins et produits',
      'Décor',
    ]);
  });

  it('produits dans « Soins et produits », « Pluie » dans « Affichage » (#762)', () => {
    expect(categoriesOf('preferences').map((category) => title(category.id))).toEqual([
      'Affichage',
      'Son',
      'Accessibilité',
    ]);
    const owner = (id: SettingId) =>
      SETTINGS_CATEGORIES.find((category) => category.controls.some((control) => control.id === id))
        ?.id;
    for (const id of [
      'bacteria',
      'tap',
      'dechlorinate',
      'binder',
      'carbon',
      'phDown',
      'phUp',
      'catappa',
    ] as const) {
      expect(owner(id), id).toBe('soins');
    }
    expect(owner('rain')).toBe('affichage');
    const name = (id: SettingId) => FR[settingKey(id, 'name')];
    expect(settingsCategory('eau').controls.map((control) => name(control.id))).toEqual([
      'Courant',
      'Changer l’eau',
      'Chauffage',
      'Éclairage',
      'Lampe',
    ]);
  });

  it('identifiants et titres uniques, explication et contrôles renseignés', () => {
    const ids = SETTINGS_CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const catalog of [FR, EN]) {
      const titles = ids.map((id) => catalog[categoryKey(id, 'title')]);
      expect(new Set(titles).size).toBe(titles.length);
    }
    for (const category of SETTINGS_CATEGORIES) {
      for (const catalog of [FR, EN]) {
        const explanation = catalog[categoryKey(category.id, 'text')];
        expect(explanation.trim()).not.toBe('');
        expect(explanation.endsWith('.'), explanation).toBe(true);
      }
      expect(category.sections.length).toBeGreaterThan(0);
      expect(category.controls.length).toBeGreaterThan(0);
    }
  });

  it('settingsCategory : la catégorie de chaque identifiant ; inconnu ⇒ RangeError', () => {
    for (const category of SETTINGS_CATEGORIES) {
      expect(settingsCategory(category.id)).toBe(category);
    }
    expect(title(settingsCategory(DEFAULT_SETTINGS_CATEGORY).id)).toBe('Bac et milieu');
    expect(() => settingsCategory('inconnue' as SettingsCategoryId)).toThrow(RangeError);
  });

  it('chaque réglage du catalogue est déclaré une fois, avec nom, explication et mots voisins (#1018)', () => {
    const declared = SETTINGS_CATEGORIES.flatMap((category) => category.controls.map((c) => c.id));
    expect(new Set(declared).size).toBe(declared.length);
    const inCatalog = Object.keys(FR).filter((key) => /^setting\.\w+\.name$/.test(key));
    expect(declared.length).toBe(inCatalog.length);
    for (const id of declared) {
      for (const catalog of [FR, EN]) {
        expect(catalog[settingKey(id, 'name')].trim(), id).not.toBe('');
        expect(catalog[settingKey(id, 'text')].endsWith('.'), id).toBe(true);
        expect(catalog[settingKey(id, 'words')].split(',').length, id).toBeGreaterThan(0);
      }
    }
  });

  it('neighbourCategory : suivante et précédente, en boucle aux deux bouts', () => {
    const ids = SETTINGS_CATEGORIES.map((category) => category.id);
    const last = ids[ids.length - 1];
    expect(neighbourCategory(ids[0], 1)).toBe(ids[1]);
    expect(neighbourCategory(ids[1], -1)).toBe(ids[0]);
    expect(neighbourCategory(last, 1)).toBe(ids[0]);
    expect(neighbourCategory(ids[0], -1)).toBe(last);
    // Un tour complet revient au départ, groupes enchaînés.
    const tour = ids.reduce((id) => neighbourCategory(id, 1), ids[0]);
    expect(tour).toBe(ids[0]);
  });
});
