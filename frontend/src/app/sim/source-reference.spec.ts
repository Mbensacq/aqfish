// @vitest-environment node
import { AGE_STATUS, ageRows } from './aging-text';
import { detailRows } from './species-sheet';
import {
  NO_DOCUMENTS,
  PROJECT_DOCUMENTATION,
  publicReference,
  referenceDocuments,
  statusDocuments,
} from './source-reference';

describe('documents cités par une référence (#993)', () => {
  it.each([
    ['docs/SOINS.md § 11 (FishBase)', ['docs/SOINS.md']],
    ['docs/SOINS.md § 2 et § 14 (UF/IFAS FA16)', ['docs/SOINS.md']],
    [
      'docs/ESPECES.md (koï, USGS) ; docs/SOINS.md § 14 (UC Davis)',
      ['docs/ESPECES.md', 'docs/SOINS.md'],
    ],
    ['arrêté du 8 janvier 2021 (via docs/ESPECES.md)', ['docs/ESPECES.md']],
    ['docs/SOINS.md§2et§14 (X)', ['docs/SOINS.md']],
    ['FishBase', []],
    ['', []],
  ])('%s → %j', (reference, documents) => {
    expect(referenceDocuments(reference)).toEqual(documents);
    // Autant de documents que de « documentation du projet » affichées, dans le même ordre.
    expect(publicReference(reference).split(PROJECT_DOCUMENTATION).length - 1).toBe(
      documents.length,
    );
  });

  it('approximation de jeu : aucun document', () => {
    expect(statusDocuments({ kind: 'approximation' })).toEqual([]);
    expect(statusDocuments({ kind: 'source', reference: 'docs/DA.md (palette)' })).toEqual([
      'docs/DA.md',
    ]);
  });

  it('un seul tableau vide figé pour tous les statuts sans document (#995)', () => {
    expect(Object.isFrozen(NO_DOCUMENTS)).toBe(true);
    expect(NO_DOCUMENTS).toHaveLength(0);
    expect(statusDocuments({ kind: 'approximation' })).toBe(NO_DOCUMENTS);
    expect(statusDocuments({ kind: 'source', reference: 'FishBase' })).not.toBe(NO_DOCUMENTS);
    // Âge dans le bac (simulation) et seuils du jeu : le même tableau partagé.
    const [age] = ageRows('neon', { youngest: 0, oldest: 1 });
    expect(age!.status).toBe(AGE_STATUS);
    expect(age!.documents).toBe(NO_DOCUMENTS);
    const thresholds = detailRows('neon').slice(2);
    expect(thresholds.map((row) => row.field)).toEqual(['ammonia', 'nitrite', 'nitrate']);
    for (const row of thresholds) {
      expect(row.documents).toBe(NO_DOCUMENTS);
    }
  });
});
