import { formatMessage } from '../../core/i18n/i18n';
import type { WaterHistoryView } from '../../sim/water-history';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { downloadWaterCsv, waterCsvTextsIn } from './water-csv-download';

const fr: Translate = (key, params) => formatMessage(FR[key], params);
const en: Translate = (key: MessageKey, params) => formatMessage(EN[key] ?? FR[key], params);

const VIEW: WaterHistoryView = {
  count: 2,
  series: {
    temperature: [25, 25.5],
    ammonia: [0, 0.25],
    nitrite: [0, 0],
    nitrate: [10, 12.5],
    ph: [7, 6.8],
  },
  marks: [1],
  lastSlot: 3,
};

/** Document jsdom dont la fenêtre crée de faux liens de fichier et note les clics. */
function fakeDocument() {
  const blobs: Blob[] = [];
  const clicked: { href: string; download: string }[] = [];
  const revoked: string[] = [];
  const doc = document.implementation.createHTMLDocument('export');
  const win = {
    URL: {
      createObjectURL: (blob: Blob) => {
        blobs.push(blob);
        return `blob:mesures-${blobs.length}`;
      },
      revokeObjectURL: (url: string) => revoked.push(url),
    },
    setTimeout: (run: () => void) => run(),
  };
  Object.defineProperty(doc, 'defaultView', { value: win });
  const createElement = doc.createElement.bind(doc);
  doc.createElement = ((tag: string) => {
    const element = createElement(tag);
    if (element instanceof HTMLAnchorElement) {
      element.click = () => clicked.push({ href: element.href, download: element.download });
    }
    return element;
  }) as typeof doc.createElement;
  return { doc, blobs, clicked, revoked };
}

describe('export des mesures : libellés (#1116)', () => {
  it('reprend les en-têtes du catalogue dans chaque langue', () => {
    expect(waterCsvTextsIn(fr).headers.temperature).toBe('Température (°C)');
    expect(waterCsvTextsIn(fr).waterChange).toBe('Changement d’eau');
    expect(waterCsvTextsIn(en).headers.time).toBe('Game time (h)');
    expect(waterCsvTextsIn(en).headers.event).toBe('Event');
  });
});

describe('export des mesures : téléchargement (#1116)', () => {
  it('télécharge un CSV UTF-8 avec marque d’ordre, nommé d’après le bac', async () => {
    const { doc, blobs, clicked, revoked } = fakeDocument();
    expect(downloadWaterCsv(doc, { view: VIEW, tankName: 'Bac du CM2', locale: 'fr', t: fr })).toBe(
      true,
    );
    expect(clicked).toEqual([
      { href: 'blob:mesures-1', download: 'aqfish-mesures-bac-du-cm2.csv' },
    ]);
    expect(revoked).toEqual(['blob:mesures-1']);
    expect(blobs[0]!.type).toBe('text/csv;charset=utf-8');
    const bytes = new Uint8Array(await blobs[0]!.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes.slice(3));
    expect(text.split('\r\n')[2]).toBe('0,75;25,5;0,25;0;12,5;6,8;Changement d’eau');
  });

  it('en anglais : nom et format anglais', async () => {
    const { doc, blobs, clicked } = fakeDocument();
    downloadWaterCsv(doc, { view: VIEW, tankName: 'Reef', locale: 'en', t: en });
    expect(clicked[0]!.download).toBe('aqfish-measurements-reef.csv');
    const text = new TextDecoder().decode(new Uint8Array(await blobs[0]!.arrayBuffer()).slice(3));
    expect(text.split('\r\n')[1]).toBe('0.5,25,0,0,10,7,');
  });

  it('sans fenêtre ou si le fichier ne peut être créé : faux, sans lever', () => {
    const detached = document.implementation.createHTMLDocument('sans fenêtre');
    Object.defineProperty(detached, 'defaultView', { value: null });
    expect(downloadWaterCsv(detached, { view: VIEW, tankName: 'x', locale: 'fr', t: fr })).toBe(
      false,
    );
    const { doc } = fakeDocument();
    (doc.defaultView as unknown as { URL: { createObjectURL: () => never } }).URL.createObjectURL =
      () => {
        throw new Error('mémoire');
      };
    expect(downloadWaterCsv(doc, { view: VIEW, tankName: 'x', locale: 'fr', t: fr })).toBe(false);
  });
});
