import {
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
});
