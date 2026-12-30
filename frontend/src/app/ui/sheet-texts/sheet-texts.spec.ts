import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { SPECIES, type SpeciesId } from '../../sim/species';
import {
  detailRows,
  SPECIES_BEHAVIOR_TEXT,
  sheetNotes,
  sheetRows,
  speciesSheet,
} from '../../sim/species-sheet';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { SHEET_EN } from '../i18n/catalog-sheet-en';
import { SHEET_FR } from '../i18n/catalog-sheet-fr';
import type { Translate } from '../i18n/i18n';
import {
  BEHAVIOR_KEYS,
  detailRowsIn,
  sheetNotesIn,
  sheetNumber,
  sheetRowsIn,
  sheetStatusText,
} from './sheet-texts';

const fr: Translate = (key, params) => formatMessage(FR[key], params);
const en: Translate = (key, params) => formatMessage(EN[key], params);

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

/** Traduction française qui note chaque clé lue. */
function recording(): { readonly t: Translate; readonly keys: Set<MessageKey> } {
  const keys = new Set<MessageKey>();
  const t = (key: MessageKey, params?: MessageParams): string => {
    keys.add(key);
    return fr(key, params);
  };
  return { t, keys };
}

/** Tous les textes de la fiche de `id` composés par `t`. */
function allTexts(t: Translate, id: SpeciesId): readonly string[] {
  return [
    ...sheetRowsIn(t, id).flatMap((row) => [row.label, row.value, row.status]),
    ...detailRowsIn(t, id).flatMap((row) => [row.label, row.value, row.status]),
    ...sheetNotesIn(t, id).flatMap((note) => [note.text, note.status]),
  ];
}

describe('Fiche des espèces traduite (#1068)', () => {
  it.each(SPECIES_IDS)('%s : en français, lignes identiques mot pour mot à sim/', (id) => {
    expect(sheetRowsIn(fr, id)).toEqual(sheetRows(id));
    expect(detailRowsIn(fr, id)).toEqual(detailRows(id));
    expect(sheetNotesIn(fr, id)).toEqual(sheetNotes(id));
  });

  it('chaque clé du catalogue de la fiche est lue, hors deux branches que le jeu n’atteint pas', () => {
    const { t, keys } = recording();
    for (const id of SPECIES_IDS) {
      allTexts(t, id);
    }
    const unread = Object.keys(SHEET_FR).filter((key) => !keys.has(key as MessageKey));
    // Branches de sim/ que les données du jeu n'atteignent pas (aucune espèce sans voisin à
    // éviter, aucune durée de vie d'une seule valeur) : leur français est vérifié ici.
    expect(unread.sort()).toEqual(['sheetText.value.avoidNone', 'sheetText.value.lifespan']);
    expect(fr('sheetText.value.avoidNone')).toBe('aucune espèce du jeu');
    expect(fr('sheetText.value.lifespan', { years: '3' })).toBe('3 ans');
  });

  it('chaque mise en garde de sim/ a sa clé : aucune ne retombe sur le texte de sim/', () => {
    const { t, keys } = recording();
    for (const id of SPECIES_IDS) {
      sheetNotesIn(t, id);
    }
    const notes = SPECIES_IDS.reduce((sum, id) => sum + speciesSheet(id).notes.length, 0);
    const milieu = SPECIES_IDS.filter((id) =>
      speciesSheet(id).notes.some((n) => n.text.startsWith('Volume compté')),
    ).length;
    const noteKeys = [...keys].filter(
      (key) => key.startsWith('sheetText.note.') && key !== 'sheetText.note.milieu',
    );
    expect(noteKeys).toHaveLength(notes - milieu);
    expect(milieu).toBe(2);
  });

  it('comportement : une clé pour chaque espèce qui en a un, et pour elles seules', () => {
    expect(Object.keys(BEHAVIOR_KEYS).sort()).toEqual(Object.keys(SPECIES_BEHAVIOR_TEXT).sort());
  });

  it('mêmes clés en anglais : catalogIssues vide', () => {
    expect(catalogIssues(SHEET_FR, SHEET_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('nombres et statuts selon la langue', () => {
    expect(sheetNumber(fr, 37.9)).toBe('37,9');
    expect(sheetNumber(en, 37.9)).toBe('37.9');
    const status = { kind: 'source', reference: 'docs/SOINS.md § 11 (FishBase)' } as const;
    expect(sheetStatusText(fr, status)).toBe('Source : documentation du projet (FishBase)');
    expect(sheetStatusText(en, status)).toBe('Source: project documentation (FishBase)');
    expect(sheetStatusText(en, { kind: 'approximation' })).toBe('Game approximation');
  });

  it('en anglais : fiche de la grenouille, volumes du milieu et mise en garde', () => {
    const rows = sheetRowsIn(en, 'grenouille');
    expect(rows.find((row) => row.field === 'minLiters')).toMatchObject({
      label: 'Recommended volume',
      value: '37.9 L of habitat',
    });
    expect(sheetNotesIn(en, 'grenouille')[0]?.text).toBe(
      'Volume counted over the whole habitat, bank included: 18.9 L for one adult, 18.9 L per extra adult, 37.9 L at least',
    );
    expect(detailRowsIn(en, 'grenouille')[1]).toMatchObject({
      label: 'Lifespan',
      value: '10 to 15 years',
    });
  });

  /**
   * Parties fixes (hors valeurs insérées) des textes français du catalogue de la fiche qui
   * changent en anglais.
   */
  const FRENCH_PARTS = Object.entries(SHEET_FR).flatMap(([key, text]) => {
    const english = SHEET_EN[key as keyof typeof SHEET_EN];
    return text
      .split(/\{\w+\}/)
      .map((part) => part.trim())
      .filter((part) => part.length > 3 && !english.includes(part));
  });

  it.each(SPECIES_IDS)('%s : en anglais, aucun texte français du catalogue', (id) => {
    // Valeurs venues d'autres fichiers de sim/ (noms d'espèces, statut légal) et références des
    // sources (statuts) : hors tranche, insérées telles quelles.
    const kept = new Set(
      sheetRows(id)
        .filter((row) => row.field === 'avoid' || row.field === 'legal')
        .map((row) => row.value),
    );
    const texts = [
      ...sheetRowsIn(en, id).flatMap((row) => [row.label, row.value]),
      ...detailRowsIn(en, id).flatMap((row) => [row.label, row.value]),
      ...sheetNotesIn(en, id).map((note) => note.text),
    ].filter((text) => !kept.has(text));
    const found = FRENCH_PARTS.filter((part) => texts.some((text) => text.includes(part)));
    expect(found, id).toEqual([]);
    const statuses = [...sheetRowsIn(en, id), ...detailRowsIn(en, id), ...sheetNotesIn(en, id)].map(
      (row) => row.status,
    );
    for (const status of statuses) {
      expect(status, id).toMatch(/^(Source: |Game approximation)/);
      expect(status, id).not.toContain('documentation du projet');
    }
  });
});

describe('Fiche du néon : sujets d’élevage et sauvages (#1426)', () => {
  it.each([
    ['français', fr, /d’élevage s’adaptent mieux.*sauvages/, 'Source : documentation du projet'],
    ['anglais', en, /Farmed neons are more adaptable than wild/, 'Source: project documentation'],
  ] as const)('en %s, la nuance est affichée avec sa source', (_, t, text, status) => {
    const notes = sheetNotesIn(t, 'neon');
    expect(notes).toHaveLength(1);
    expect(notes[0].text).toMatch(text);
    expect(notes[0].status).toContain(status);
  });
});

describe('Fiche du corydora : la remontée d’air (#1324)', () => {
  it.each([
    ['français', fr, 'Approximation de jeu'],
    ['anglais', en, 'Game approximation'],
  ] as const)('en %s, mentionnée et notée approximation de jeu', (_, t, status) => {
    const note = sheetNotesIn(t, 'corydora').find((row) =>
      /surface.*air|air.*surface/.test(row.text),
    );
    expect(note).toBeDefined();
    expect(note!.status).toBe(status);
  });
});

describe('Fiches des gouramis : la montée à l’air (#1325)', () => {
  it.each([
    ['français', fr, 'gourami', 'Approximation de jeu'],
    ['français', fr, 'miel', 'Approximation de jeu'],
    ['anglais', en, 'gourami', 'Game approximation'],
    ['anglais', en, 'miel', 'Game approximation'],
  ] as const)('en %s, %s : mentionnée et notée approximation de jeu', (_, t, species, status) => {
    const note = sheetNotesIn(t, species).find((row) => /labyrinth.*surface/.test(row.text));
    expect(note).toBeDefined();
    expect(note!.status).toBe(status);
  });
});
