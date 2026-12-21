// @vitest-environment node
import { freshWater, type WaterState } from './water';
import {
  WATER_HISTORY_INTERVAL_TICKS as INTERVAL,
  createWaterHistory,
  markWaterChange,
  recordWaterHistory,
  waterHistoryView,
  type WaterHistoryView,
} from './water-history';
import {
  csvField,
  waterCsvFileName,
  waterHistoryCsv,
  type WaterCsvTexts,
} from './water-history-csv';

const FR_TEXTS: WaterCsvTexts = {
  headers: {
    time: 'Temps de jeu (h)',
    temperature: 'Température (°C)',
    ammonia: 'NH₃/NH₄⁺ (mg/L)',
    nitrite: 'Nitrite (mg/L)',
    nitrate: 'Nitrate (mg/L)',
    ph: 'pH',
    event: 'Évènement',
  },
  waterChange: 'Changement d’eau',
};

const EN_TEXTS: WaterCsvTexts = {
  headers: {
    time: 'Game time (h)',
    temperature: 'Temperature (°C)',
    ammonia: 'NH3/NH4+ (mg/L)',
    nitrite: 'Nitrite (mg/L)',
    nitrate: 'Nitrate (mg/L)',
    ph: 'pH',
    event: 'Event',
  },
  waterChange: 'Water change',
};

/** Historique de 3 relevés (tranches 4, 5, 6), changement d'eau marqué sur le deuxième. */
function threeSamples(): WaterHistoryView {
  const history = createWaterHistory();
  const water: WaterState = {
    ...freshWater('tropical'),
    temperature: 25.5,
    ammonia: 0.25,
    nitrite: 0,
    nitrate: 12.3456,
    ph: 7,
  };
  recordWaterHistory(history, water, 4 * INTERVAL);
  recordWaterHistory(history, { ...water, nitrate: 20 }, 5 * INTERVAL);
  markWaterChange(history, { ...water, nitrate: 20 }, 5 * INTERVAL);
  recordWaterHistory(history, { ...water, nitrate: 8, ph: 6.8 }, 6 * INTERVAL);
  return waterHistoryView(history);
}

describe('mesures de l’eau en CSV (#1116)', () => {
  it('français : séparateur « ; », virgule décimale, changement d’eau mentionné', () => {
    const lines = waterHistoryCsv(threeSamples(), 'fr', FR_TEXTS).split('\r\n');
    expect(lines).toEqual([
      'Temps de jeu (h);Température (°C);NH₃/NH₄⁺ (mg/L);Nitrite (mg/L);Nitrate (mg/L);pH;Évènement',
      '1;25,5;0,25;0;12,346;7;',
      '1,25;25,5;0,25;0;20;7;Changement d’eau',
      '1,5;25,5;0,25;0;8;6,8;',
      '',
    ]);
  });

  it('anglais : séparateur « , », point décimal', () => {
    const lines = waterHistoryCsv(threeSamples(), 'en', EN_TEXTS).split('\r\n');
    expect(lines).toEqual([
      'Game time (h),Temperature (°C),NH3/NH4+ (mg/L),Nitrite (mg/L),Nitrate (mg/L),pH,Event',
      '1,25.5,0.25,0,12.346,7,',
      '1.25,25.5,0.25,0,20,7,Water change',
      '1.5,25.5,0.25,0,8,6.8,',
      '',
    ]);
  });

  it('historique vide : l’en-tête seul, sans erreur', () => {
    const empty = waterHistoryView(createWaterHistory());
    expect(waterHistoryCsv(empty, 'fr', FR_TEXTS)).toBe(
      'Temps de jeu (h);Température (°C);NH₃/NH₄⁺ (mg/L);Nitrite (mg/L);Nitrate (mg/L);pH;Évènement\r\n',
    );
  });

  it('valeur absente (trou, valeur non finie) : cellule vide', () => {
    const history = createWaterHistory();
    const water = freshWater('tropical');
    recordWaterHistory(history, { ...water, nitrate: Number.NaN }, 0);
    // Tranche 1 sautée : un trou entre les deux relevés.
    recordWaterHistory(history, { ...water, ph: Number.POSITIVE_INFINITY }, 2 * INTERVAL);
    const lines = waterHistoryCsv(waterHistoryView(history), 'en', EN_TEXTS).split('\r\n');
    expect(lines[1]!.split(',')[4]).toBe('');
    expect(lines[2]).toBe('0.25,,,,,,');
    expect(lines[3]!.split(',')[5]).toBe('');
    expect(lines[3]!.startsWith('0.5,')).toBe(true);
  });

  it('libellé contenant le séparateur ou un guillemet : champ entre guillemets', () => {
    const texts: WaterCsvTexts = {
      headers: { ...EN_TEXTS.headers, event: 'Event, "note"' },
      waterChange: 'Change; partial',
    };
    const csv = waterHistoryCsv(threeSamples(), 'en', texts);
    expect(csv.split('\r\n')[0]!.endsWith(',"Event, ""note"""')).toBe(true);
    // « ; » n'est pas le séparateur anglais : gardé tel quel.
    expect(csv.split('\r\n')[2]!.endsWith(',Change; partial')).toBe(true);
    expect(waterHistoryCsv(threeSamples(), 'fr', texts).split('\r\n')[2]).toMatch(
      /;"Change; partial"$/,
    );
  });

  it('échappement d’un champ : fins de ligne et guillemets', () => {
    expect(csvField('a\nb', ';')).toBe('"a\nb"');
    expect(csvField('dit "oui"', ';')).toBe('"dit ""oui"""');
    expect(csvField('simple', ';')).toBe('simple');
  });

  it('historique plein après des jours de jeu : heures croissantes, au quart d’heure', () => {
    const history = createWaterHistory();
    const water = freshWater('tropical');
    for (let slot = 0; slot < 300; slot++) {
      recordWaterHistory(history, water, slot * INTERVAL);
    }
    const lines = waterHistoryCsv(waterHistoryView(history), 'en', EN_TEXTS)
      .trimEnd()
      .split('\r\n');
    expect(lines).toHaveLength(97);
    expect(lines[1]!.split(',')[0]).toBe('51');
    expect(lines[96]!.split(',')[0]).toBe('74.75');
  });

  it('valeur négative minuscule : écrite 0, jamais -0 ni en exposant', () => {
    const history = createWaterHistory();
    recordWaterHistory(history, { ...freshWater('tropical'), nitrite: -1e-9 }, 0);
    const row = waterHistoryCsv(waterHistoryView(history), 'en', EN_TEXTS).split('\r\n')[1]!;
    expect(row.split(',')[3]).toBe('0');
  });
});

describe('nom du fichier des mesures (#1116)', () => {
  it('reprend le nom du bac, sans accent ni caractère spécial', () => {
    expect(waterCsvFileName('Bac tropical', 'fr')).toBe('aqfish-mesures-bac-tropical.csv');
    expect(waterCsvFileName('Récif / n°2 ; « test »', 'fr')).toBe(
      'aqfish-mesures-recif-n-2-test.csv',
    );
    expect(waterCsvFileName('Koi pond', 'en')).toBe('aqfish-measurements-koi-pond.csv');
  });

  it('nom vide ou sans lettre : nom de repli ; nom très long : tronqué', () => {
    expect(waterCsvFileName('', 'fr')).toBe('aqfish-mesures-bac.csv');
    expect(waterCsvFileName('« »', 'en')).toBe('aqfish-measurements-tank.csv');
    const long = waterCsvFileName('a'.repeat(100), 'fr');
    expect(long).toBe(`aqfish-mesures-${'a'.repeat(40)}.csv`);
  });
});
