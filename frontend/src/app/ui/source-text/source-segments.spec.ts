import { ageRows } from '../../sim/aging-text';
import { GUIDE_STEPS, helpStatusText, whyTopics } from '../../sim/beginner-help';
import { GUIDE_PAGES, guideView } from '../../sim/care-guide';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { PROJECT_DOCUMENTATION, statusDocuments } from '../../sim/source-reference';
import { wikiCare, wikiSheet } from '../../sim/species-wiki';
import {
  isSourcingStatus,
  PROJECT_DOCUMENTATION_URL,
  projectDocumentUrl,
  sourceSegments,
  type SourceSegment,
} from './source-segments';

const joined = (segments: readonly SourceSegment[]): string =>
  segments.map((segment) => segment.text).join('');
const mentions = (text: string): number => text.split(PROJECT_DOCUMENTATION).length - 1;
const links = (segments: readonly SourceSegment[]): (string | null)[] =>
  segments.filter((segment) => segment.href !== null).map((segment) => segment.href);

describe('sourceSegments (#922)', () => {
  it('approximation de jeu : un seul morceau, sans lien', () => {
    expect(sourceSegments('Approximation de jeu')).toEqual([
      { text: 'Approximation de jeu', href: null },
    ]);
  });

  it('texte vide : aucun morceau', () => {
    expect(sourceSegments('')).toEqual([]);
  });

  it('adresse web en lien, sans la ponctuation qui la suit', () => {
    const text = 'Source : https://www.fishbase.se/summary/1043, fiche ; suite.';
    const segments = sourceSegments(text);
    expect(joined(segments)).toBe(text);
    expect(links(segments)).toEqual(['https://www.fishbase.se/summary/1043']);
    expect(segments.every((segment) => segment.text !== '')).toBe(true);
  });

  it('adresse entre parenthèses : la parenthèse reste du texte', () => {
    const text = `Source : ${PROJECT_DOCUMENTATION} (https://caudata.org/cc/a.shtml)`;
    const segments = sourceSegments(text);
    expect(joined(segments)).toBe(text);
    expect(links(segments)).toEqual([PROJECT_DOCUMENTATION_URL, 'https://caudata.org/cc/a.shtml']);
    expect(segments.at(-1)).toEqual({ text: ')', href: null });
  });

  it('plusieurs adresses et la documentation du projet, dans l’ordre du texte', () => {
    const text = `Source : ${PROJECT_DOCUMENTATION} ; http://a.org/x et https://b.org/y.`;
    const segments = sourceSegments(text);
    expect(joined(segments)).toBe(text);
    expect(links(segments)).toEqual([
      PROJECT_DOCUMENTATION_URL,
      'http://a.org/x',
      'https://b.org/y',
    ]);
    expect(segments.at(-1)).toEqual({ text: '.', href: null });
  });
});

describe('lien vers le document cité (#993)', () => {
  const blob = 'https://github.com/Mbensacq/aqfish/blob/main/';

  it('adresse d’un document du dépôt, sinon le dossier de la documentation', () => {
    expect(projectDocumentUrl('docs/SOINS.md')).toBe(`${blob}docs/SOINS.md`);
    expect(projectDocumentUrl(undefined)).toBe(PROJECT_DOCUMENTATION_URL);
    expect(projectDocumentUrl('')).toBe(PROJECT_DOCUMENTATION_URL);
    expect(projectDocumentUrl('docs/SOINS.md § 2')).toBe(PROJECT_DOCUMENTATION_URL);
    expect(projectDocumentUrl('../secret.md')).toBe(PROJECT_DOCUMENTATION_URL);
    expect(projectDocumentUrl('https://exemple.org/docs/a.md')).toBe(PROJECT_DOCUMENTATION_URL);
  });

  it('la n-ième « documentation du projet » mène au n-ième document, texte inchangé', () => {
    const text = `Source : ${PROJECT_DOCUMENTATION} (koï) ; ${PROJECT_DOCUMENTATION} (UC Davis)`;
    const segments = sourceSegments(text, ['docs/ESPECES.md', 'docs/SOINS.md']);
    expect(joined(segments)).toBe(text);
    expect(links(segments)).toEqual([`${blob}docs/ESPECES.md`, `${blob}docs/SOINS.md`]);
    expect(segments.some((segment) => segment.text.includes('docs/'))).toBe(false);
  });

  it('documents manquants : les mentions restantes mènent au dossier', () => {
    const text = `Source : ${PROJECT_DOCUMENTATION} ; ${PROJECT_DOCUMENTATION} ; https://a.org/x`;
    expect(links(sourceSegments(text, ['docs/SOINS.md']))).toEqual([
      `${blob}docs/SOINS.md`,
      PROJECT_DOCUMENTATION_URL,
      'https://a.org/x',
    ]);
  });
});

describe('isSourcingStatus (#922)', () => {
  it('accepte une source non vide ou une approximation de jeu', () => {
    expect(isSourcingStatus('Approximation de jeu')).toBe(true);
    expect(isSourcingStatus('Approximation de jeu (ADR 0055)')).toBe(true);
    expect(isSourcingStatus('Source : FishBase')).toBe(true);
  });

  it('refuse une source vide ou un texte sans statut', () => {
    expect(isSourcingStatus('Source : ')).toBe(false);
    expect(isSourcingStatus('Source :    ')).toBe(false);
    expect(isSourcingStatus('')).toBe(false);
    expect(isSourcingStatus('FishBase')).toBe(false);
  });
});

/**
 * Critère d'acceptation de #922 : toute fiche affichée a une source ou la mention
 * « approximation de jeu ». Parcourt tout le catalogue, chaque ligne de la fiche du wiki
 * (besoins, détails, mises en garde, alimentation, cohabitation, durée de vie), puis les pages
 * « Produits et traitements » et « Maladies » et le « Guide du débutant ». Seul « Âge dans le
 * bac » en est exclu : c'est une mesure de la simulation (jours de jeu), pas une valeur
 * biologique.
 */
describe('sources de toute fiche affichée (#922)', () => {
  const ids = Object.keys(SPECIES) as SpeciesId[];

  it('le catalogue n’est pas vide', () => {
    expect(ids.length).toBeGreaterThan(20);
  });

  it.each(ids)('fiche de %s : chaque ligne sourcée ou approximation de jeu', (id) => {
    const sheet = wikiSheet(id);
    const care = wikiCare(id);
    const statuses = [
      ...sheet.rows.map((row) => row.status),
      ...sheet.details.map((row) => row.status),
      ...sheet.notes.map((item) => item.status),
      ...care.feeding.map((row) => row.status),
      care.cohabitation.status,
      ...ageRows(id, undefined)
        .filter((row) => row.field !== 'age')
        .map((row) => row.status),
    ];
    expect(sheet.rows.length).toBeGreaterThan(0);
    const unsourced = statuses.filter((status) => !isSourcingStatus(status));
    expect(unsourced).toEqual([]);
  });

  it.each(ids)('fiche de %s : un document cité par « documentation du projet »', (id) => {
    const sheet = wikiSheet(id);
    const items = [
      ...sheet.rows,
      ...sheet.details,
      ...sheet.notes,
      ...wikiCare(id).feeding,
      ...ageRows(id, undefined),
    ];
    for (const item of items) {
      expect(item.documents.length, item.status).toBe(mentions(item.status));
    }
  });

  it.each(GUIDE_PAGES)('page « %s » : chaque entrée sourcée ou approximation de jeu', (page) => {
    const entries = guideView(page);
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.map((entry) => entry.status).filter((s) => !isSourcingStatus(s))).toEqual([]);
    for (const entry of entries) {
      expect(entry.documents.length, entry.status).toBe(mentions(entry.status));
    }
  });

  it('guide du débutant : étapes et « Pourquoi ? » sourcés ou approximation de jeu', () => {
    const items = [...GUIDE_STEPS, ...whyTopics()];
    const statuses = items.map((item) => helpStatusText(item.status));
    expect(statuses.filter((status) => !isSourcingStatus(status))).toEqual([]);
    for (const item of items) {
      const status = helpStatusText(item.status);
      expect(statusDocuments(item.status).length, status).toBe(mentions(status));
    }
  });
});
