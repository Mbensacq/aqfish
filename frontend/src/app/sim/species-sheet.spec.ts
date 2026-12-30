import { describe, expect, it } from 'vitest';
import { compatibility, TEMPERAMENTS } from './compatibility';
import { ENVIRONMENT_IDS, environmentById, environmentWater } from './environment';
import { SPECIES, type SpeciesId } from './species';
import { SPECIES_LABELS, speciesCatalog } from './species-catalog';
import {
  frenchNumber,
  publicReference,
  SHEET_FIELD_LABELS,
  SHEET_FIELDS,
  sheetNotes,
  sheetRows,
  speciesSheet,
  statusText,
  type SheetField,
} from './species-sheet';
import { addWarnings, addWarningText, addWarningTextWith } from './add-warnings';
import { NEWT_NEED, SEMI_TERRESTRIAL_NEEDS, TOAD_NEED } from './semi-terrestrial-needs';
import { TANK_LIMITS } from './tank';
import { waterLiters } from './water';
import { SPECIES_PH } from './water-ph';
import { GUIDE_PAGES, guideView } from './care-guide';
import { wikiCare, wikiSheet } from './species-wiki';

const IDS = Object.keys(SPECIES) as SpeciesId[];

describe('fiches d’espèces (#237)', () => {
  it('toute espèce du catalogue a une fiche complète, chaque champ avec un statut valable', () => {
    const catalogued = new Set(ENVIRONMENT_IDS.flatMap((env) => speciesCatalog(env)));
    expect(catalogued.size).toBeGreaterThan(0);
    for (const entry of catalogued) {
      const sheet = speciesSheet(entry.species);
      expect(sheet.species).toBe(entry.species);
      for (const field of SHEET_FIELDS) {
        const value = sheet[field] as SheetField<unknown>;
        expect(value, `${entry.species}.${field}`).toBeDefined();
        expect(value.value, `${entry.species}.${field}`).not.toBeUndefined();
        const status = value.status;
        if (status.kind === 'source') {
          expect(status.reference.trim(), `${entry.species}.${field}`).not.toBe('');
        } else {
          expect(status.kind).toBe('approximation');
        }
      }
    }
  });

  it('chaque espèce connue a une fiche ; valeurs plausibles et cohérentes', () => {
    for (const id of IDS) {
      const s = speciesSheet(id);
      expect(s.adultSize.value).toBeGreaterThan(0);
      expect(s.minGroup.value).toBeGreaterThanOrEqual(1);
      expect(Number.isInteger(s.minGroup.value)).toBe(true);
      expect(s.minLiters.value).toBeGreaterThan(0);
      const tp = s.temperaturePreferred.value;
      const tt = s.temperatureTolerated.value;
      expect(tp.min).toBeLessThanOrEqual(tp.max);
      // La préférée est comprise dans la tolérée.
      expect(tp.min).toBeGreaterThanOrEqual(tt.min);
      expect(tp.max).toBeLessThanOrEqual(tt.max);
    }
  });

  it('pH, caractère et espèces à éviter viennent de la simulation (pas de copie)', () => {
    for (const id of IDS) {
      const s = speciesSheet(id);
      expect(s.phPreferred.value).toBe(SPECIES_PH[id].ideal);
      expect(s.phTolerated.value).toBe(SPECIES_PH[id].tolerated);
      expect(s.phPreferred.status.kind).toBe('approximation');
      expect(s.temperament.value).toBe(TEMPERAMENTS[id]);
      expect(s.avoid.value).toEqual(IDS.filter((o) => compatibility(id, o) !== 'compatible'));
      expect(s.avoid.value).not.toContain(id);
    }
    expect(speciesSheet('axolotl').avoid.value).toContain('triton');
    expect(speciesSheet('neon').avoid.value).toContain('koi');
  });

  it('les plages de température de docs/SOINS.md § 11 portent leur source', () => {
    expect(speciesSheet('neon').temperatureTolerated).toEqual({
      value: { min: 20, max: 26 },
      status: { kind: 'source', reference: 'docs/SOINS.md § 11 (FishBase)' },
    });
    // Sonneur et triton (#270) : plage préférée sourcée (docs/ESPECES.md, anapsid.org), plage
    // tolérée non sourcée, donc approximation.
    expect(speciesSheet('grenouille').temperatureTolerated.status.kind).toBe('approximation');
    expect(speciesSheet('triton').temperatureTolerated.status.kind).toBe('approximation');
    expect(speciesSheet('triton').temperaturePreferred.status.kind).toBe('source');
  });

  it('fiches figées et partagées', () => {
    const s = speciesSheet('guppy');
    expect(speciesSheet('guppy')).toBe(s);
    expect(Object.isFrozen(s)).toBe(true);
    expect(Object.isFrozen(s.avoid.value)).toBe(true);
  });

  it('lignes affichées : un intitulé, une valeur et un statut par champ, à la française', () => {
    const rows = sheetRows('neon');
    expect(rows.map((r) => r.field)).toEqual([...SHEET_FIELDS]);
    expect(rows.map((r) => r.label)).toEqual(SHEET_FIELDS.map((f) => SHEET_FIELD_LABELS[f]));
    const byField = Object.fromEntries(rows.map((r) => [r.field, r]));
    expect(byField['adultSize'].value).toBe('4 cm');
    expect(byField['temperatureTolerated']).toMatchObject({
      value: '20 – 26 °C',
      status: 'Source : documentation du projet (FishBase)',
    });
    expect(byField['phPreferred']).toMatchObject({
      value: '6 – 7,2',
      status: 'Approximation de jeu',
    });
    expect(byField['minGroup'].value).toBe('6 individus');
    expect(byField['minLiters'].value).toBe('60 L');
    expect(byField['avoid'].value).toBe('koïs, axolotls, poissons rouges, white clouds');
    expect(sheetRows('axolotl').find((r) => r.field === 'minGroup')?.value).toBe('peut vivre seul');
    expect(sheetRows('guppy').find((r) => r.field === 'avoid')?.value).toBe(
      'koïs, axolotls, poissons rouges, white clouds',
    );
    expect(sheetRows('chirurgien').find((r) => r.field === 'avoid')?.value).toBe(
      'koïs, axolotls, poissons rouges, white clouds',
    );
    for (const id of IDS) {
      for (const row of sheetRows(id)) {
        expect(row.value, `${id}.${row.field}`).not.toBe('');
        expect(row.value).not.toMatch(/undefined|NaN/);
      }
    }
  });

  it('nombres et statuts écrits à la française', () => {
    expect(frenchNumber(7.2)).toBe('7,2');
    expect(frenchNumber(60)).toBe('60');
    expect(statusText({ kind: 'approximation' })).toBe('Approximation de jeu');
    expect(statusText({ kind: 'source', reference: 'X' })).toBe('Source : X');
  });
});

describe('statut légal et corrections de fiches (#269)', () => {
  it('chaque fiche porte le statut légal, sourcé, avec sa confiance et la prudence DDPP', () => {
    for (const id of IDS) {
      const legal = speciesSheet(id).legal;
      expect(legal.status.kind, id).toBe('source');
      const row = sheetRows(id).find((r) => r.field === 'legal');
      expect(row?.label).toBe('Statut légal en France');
      expect(row?.value, id).toContain('à vérifier auprès de la DDPP');
      expect(row?.status, id).toMatch(/^Source : .+ ; (confiance \S+|non vérifié)$/);
    }
    expect(sheetRows('axolotl').find((r) => r.field === 'legal')?.status).toMatch(
      /confiance moyenne$/,
    );
  });

  it('koï : fiche non vérifiée, aucun paramètre chiffré présenté comme sourcé', () => {
    const koi = speciesSheet('koi');
    for (const field of SHEET_FIELDS.filter((f) => f !== 'legal')) {
      expect(koi[field].status.kind, field).toBe('approximation');
    }
    expect(sheetNotes('koi').map((n) => n.text)).toEqual([
      'Fiche non vérifiée : aucun paramètre chiffré confirmé (FishBase et source vétérinaire à consulter)',
    ]);
  });

  it('chirurgien bleu : pas pour débutant, 31 cm et 300 L sourcés', () => {
    const s = speciesSheet('chirurgien');
    expect(s.adultSize).toMatchObject({ value: 31, status: { kind: 'source' } });
    expect(s.minLiters).toMatchObject({ value: 300, status: { kind: 'source' } });
    expect(sheetNotes('chirurgien')[0].text).toMatch(/^Pas pour débutant/);
  });

  it('poisson-clown : vit sans anémone ; mises en garde sourcées', () => {
    expect(sheetNotes('clown')[0].text).toMatch(/^Vit très bien sans anémone/);
    for (const note of [
      ...speciesSheet('clown').notes,
      ...speciesSheet('chirurgien').notes,
      ...speciesSheet('koi').notes,
    ]) {
      expect(note.status).toMatchObject({ kind: 'source' });
      expect(note.status.kind === 'source' && note.status.reference).toMatch(/^docs\/ESPECES\.md/);
    }
    // À l'écran, la même source sans chemin du dépôt (#302).
    for (const note of [
      ...sheetNotes('clown'),
      ...sheetNotes('chirurgien'),
      ...sheetNotes('koi'),
    ]) {
      expect(note.status).toMatch(/^Source : documentation du projet \(/);
    }
  });

  it('néon : les sujets d’élevage plus adaptables que les sauvages, sourcé (#1426)', () => {
    expect(sheetNotes('neon')).toEqual([
      {
        kind: 'information',
        text: 'Les néons d’élevage s’adaptent mieux que les néons sauvages, venus de ruisseaux à l’eau acide et très douce',
        status: 'Source : documentation du projet (néon)',
        documents: ['docs/ESPECES.md'],
      },
    ]);
    expect(Object.isFrozen(speciesSheet('neon').notes)).toBe(true);
  });

  it('notes d’information (#1440) : néon, reproduction et respiration, le reste met en garde', () => {
    const informations = IDS.flatMap((id) =>
      sheetNotes(id)
        .filter((note) => note.kind === 'information')
        .map((note) => `${id} : ${note.text.split(/ [:,]| s’/)[0]}`),
    );
    expect(informations.sort()).toEqual([
      'clown : Reproduction',
      'corydora : Reproduction',
      'corydora : Respiration',
      'gourami : Respiration',
      'guppy : Reproduction',
      'miel : Respiration',
      'molly : Reproduction',
      'neon : Les néons d’élevage',
      'neritine : Reproduction',
      'platy : Reproduction',
      'rouge : Reproduction',
      'triton : Reproduction',
    ]);
  });

  it('une fiche garde ses mises en garde à côté de ses informations (#1440)', () => {
    expect(sheetNotes('clown').map((note) => note.kind)).toEqual(['caution', 'information']);
    expect(sheetNotes('chirurgien').map((note) => note.kind)).toEqual(['caution']);
    expect(sheetNotes('koi').map((note) => note.kind)).toEqual(['caution']);
  });

  it('axolotl : sans mise en garde, liste vide et figée', () => {
    expect(sheetNotes('axolotl')).toEqual([]);
    expect(Object.isFrozen(speciesSheet('axolotl').notes)).toBe(true);
  });

  it('corydoras : Hoplisoma paleatum, nom courant conservé', () => {
    expect(SPECIES.corydora.scientificName).toBe('Hoplisoma paleatum');
    expect(SPECIES.corydora.name).toBe('Corydora');
  });

  it('avertissement d’ajout du chirurgien bleu sous 300 L, absent à 300 L et plus', () => {
    const recif = environmentById('recif').species;
    const kinds = (liters: number) =>
      addWarnings('chirurgien', 1, liters, { chirurgien: 1 }, recif).map((w) => w.kind);
    expect(addWarnings('chirurgien', 1, 299, { chirurgien: 1 }, recif)).toContainEqual({
      kind: 'volume',
      species: 'chirurgien',
      liters: 299,
      minLiters: 300,
    });
    expect(kinds(299.9)).toContain('volume');
    expect(kinds(300)).not.toContain('volume');
    expect(kinds(1000)).not.toContain('volume');
  });
});

describe('avertissement d’ajout (#237)', () => {
  const tropical = environmentById('tropical').species;

  it('population par défaut : ni volume ni groupe (mélanges déjà signalés, #209)', () => {
    for (const env of ENVIRONMENT_IDS) {
      const { population, species } = environmentById(env);
      const liters = waterLiters(environmentWater(env));
      const counts = Object.fromEntries(population.map((p) => [p.species, p.count]));
      for (const { species: id, count } of population) {
        const kinds = addWarnings(id, count, liters, counts, species).map((w) => w.kind);
        expect(kinds, `${env}/${id}`).not.toContain('volume');
        expect(kinds, `${env}/${id}`).not.toContain('groupe');
      }
    }
  });

  it('bac vide : seuls volume et groupe peuvent avertir', () => {
    expect(addWarnings('neon', 1, 288, { neon: 1 }, tropical)).toEqual([
      { kind: 'groupe', species: 'neon', count: 1, minGroup: 6 },
    ]);
    expect(addWarnings('axolotl', 1, 105, { axolotl: 1 }, ['axolotl'])).toEqual([]);
    expect(addWarnings('neon', 6, 288, {}, [])).toEqual([]);
  });

  it('volume : strictement sous le conseil seulement (volume exact : rien)', () => {
    expect(addWarnings('corydora', 6, 100, { corydora: 6 }, tropical)).toEqual([]);
    expect(addWarnings('corydora', 6, 99.9, { corydora: 6 }, tropical)).toEqual([
      { kind: 'volume', species: 'corydora', liters: 99.9, minLiters: 100 },
    ]);
    // Volume inconnu ou invalide : pas d'avertissement de volume.
    for (const liters of [0, -1, Number.NaN, Infinity]) {
      expect(addWarnings('corydora', 6, liters, { corydora: 6 }, tropical)).toEqual([]);
    }
  });

  it('volume : le plus petit bac tropical réglable déclenche l’avertissement des corydoras', () => {
    const small = {
      environment: 'tropical' as const,
      dimensions: {
        width: TANK_LIMITS.width.min,
        height: TANK_LIMITS.height.min,
        depth: TANK_LIMITS.depth.min,
      },
    };
    const liters = waterLiters(environmentWater(small));
    expect(liters).toBeLessThan(100);
    expect(addWarnings('corydora', 6, liters, { corydora: 6 }, tropical)).toEqual([
      { kind: 'volume', species: 'corydora', liters, minLiters: 100 },
    ]);
  });

  it('groupe : strictement sous le minimum seulement', () => {
    expect(addWarnings('neon', 5, 288, { neon: 5 }, tropical)).toEqual([
      { kind: 'groupe', species: 'neon', count: 5, minGroup: 6 },
    ]);
    expect(addWarnings('neon', 6, 288, { neon: 6 }, tropical)).toEqual([]);
  });

  it('rien d’ajouté (effectif nul, négatif ou non fini) : aucun avertissement', () => {
    for (const count of [0, -3, Number.NaN, Infinity]) {
      expect(addWarnings('neon', count, 10, { neon: count, guppy: 3 }, tropical)).toEqual([]);
    }
  });

  it('incompatibilité avec les espèces présentes, dans l’ordre donné', () => {
    const order = ['axolotl', 'grenouille', 'triton'];
    expect(addWarnings('triton', 2, 105, { axolotl: 2, grenouille: 3, triton: 2 }, order)).toEqual([
      { kind: 'incompatible', species: 'triton', other: 'axolotl', reason: 'predateur' },
    ]);
    // Espèce absente (effectif nul) : pas d'avertissement.
    expect(addWarnings('triton', 2, 105, { axolotl: 0, triton: 2 }, order)).toEqual([]);
    // Doublons, inconnues et clés héritées ignorés.
    expect(
      addWarnings('triton', 2, 105, { axolotl: 1 }, ['axolotl', 'axolotl', 'inconnu', 'toString']),
    ).toHaveLength(1);
    // Effectif non fini d'une autre espèce : ignoré.
    expect(addWarnings('triton', 2, 105, { axolotl: Infinity }, order)).toEqual([]);
  });

  it('textes', () => {
    expect(
      addWarningText({ kind: 'volume', species: 'corydora', liters: 80.6, minLiters: 100 }),
    ).toBe('Bac trop petit pour des corydoras : 81 L, 100 L conseillés');
    expect(addWarningText({ kind: 'groupe', species: 'neon', count: 1, minGroup: 6 })).toBe(
      'Groupe trop petit : 1 néon, 6 au moins conseillés',
    );
    expect(addWarningText({ kind: 'groupe', species: 'neon', count: 3, minGroup: 6 })).toBe(
      'Groupe trop petit : 3 néons, 6 au moins conseillés',
    );
    expect(
      addWarningText({
        kind: 'incompatible',
        species: 'triton',
        other: 'axolotl',
        reason: 'predateur',
      }),
    ).toBe('Tritons à ventre de feu déconseillés avec les axolotls (prédateur)');
    expect(
      addWarningText({
        kind: 'incompatible',
        species: 'grenouille',
        other: 'axolotl',
        reason: 'predateur',
      }),
    ).toBe('Sonneurs orientaux déconseillés avec les axolotls (prédateur)');
  });

  it('accord au féminin, sur des libellés factices (#284)', () => {
    // Loche kuhli (#238), crevette nettoyeuse et blennie bicolore (#422) sont au féminin au
    // catalogue ; une donnée factice exerce la branche sur une autre espèce.
    expect(
      Object.entries(SPECIES_LABELS)
        .filter(([, l]) => l.feminine)
        .map(([id]) => id),
    ).toEqual(['kuhli', 'crevette', 'blennie', 'cerise', 'neritine']);
    const labels = {
      ...SPECIES_LABELS,
      neon: { singular: 'raie', plural: 'raies', feminine: true },
    };
    expect(
      addWarningTextWith({ kind: 'groupe', species: 'neon', count: 1, minGroup: 3 }, labels),
    ).toBe('Groupe trop petit : 1 raie, 3 au moins conseillées');
    expect(
      addWarningTextWith(
        { kind: 'incompatible', species: 'neon', other: 'axolotl', reason: 'predateur' },
        labels,
      ),
    ).toBe('Raies déconseillées avec les axolotls (prédateur)');
    // Masculin inchangé avec les mêmes libellés ; l'autre espèce prend aussi les libellés donnés.
    expect(
      addWarningTextWith(
        { kind: 'incompatible', species: 'axolotl', other: 'neon', reason: 'territorial' },
        labels,
      ),
    ).toBe('Axolotls déconseillés avec les raies (deux espèces territoriales)');
    expect(
      addWarningTextWith({ kind: 'volume', species: 'neon', liters: 20, minLiters: 60 }, labels),
    ).toBe('Bac trop petit pour des raies : 20 L, 60 L conseillés');
  });
});

describe('références affichées sans chemin du dépôt (#302)', () => {
  it.each([
    ['docs/SOINS.md § 2 et § 14 (UF/IFAS FA16)', 'documentation du projet (UF/IFAS FA16)'],
    ['docs/SOINS.md § 11 (FishBase)', 'documentation du projet (FishBase)'],
    ['docs/SOINS.md § 1.5 et § 5.6 (Merck)', 'documentation du projet (Merck)'],
    ['docs/ESPECES.md (koï)', 'documentation du projet (koï)'],
    [
      'docs/ESPECES.md (koï, USGS) ; docs/SOINS.md § 14 (UC Davis)',
      'documentation du projet (koï, USGS) ; documentation du projet (UC Davis)',
    ],
    [
      'arrêté du 8 janvier 2021 (via docs/ESPECES.md)',
      'arrêté du 8 janvier 2021 (via la documentation du projet)',
    ],
    ['docs/SOINS.md', 'documentation du projet'],
    // Espacements irréguliers (#304) : aucun, plusieurs, tabulation.
    ['docs/SOINS.md§2 (X)', 'documentation du projet (X)'],
    ['docs/SOINS.md §2 (X)', 'documentation du projet (X)'],
    ['docs/SOINS.md § 2et § 14 (X)', 'documentation du projet (X)'],
    ['docs/SOINS.md § 2 et§ 14 (X)', 'documentation du projet (X)'],
    ['docs/SOINS.md § 2 et §14 (X)', 'documentation du projet (X)'],
    ['docs/SOINS.md§2et§14 (X)', 'documentation du projet (X)'],
    ['docs/SOINS.md  §  2  et  §  14 (X)', 'documentation du projet (X)'],
    ['docs/SOINS.md\t§\t2\tet\t§\t14 (X)', 'documentation du projet (X)'],
    ['FishBase', 'FishBase'],
    ['', ''],
  ])('%s → %s', (reference, shown) => {
    expect(publicReference(reference)).toBe(shown);
  });

  /**
   * Texte des modèles de vue, sans `documents` : les chemins des documents cités servent de
   * cible aux liens et ne sont jamais affichés (#993, vérifié dans `ui/source-text`).
   */
  const displayed = (view: unknown): string =>
    JSON.stringify(view, (key: string, value: unknown) =>
      key === 'documents' ? undefined : value,
    );

  it('les chemins cités ne sont gardés que dans `documents`, en chemins de document seuls', () => {
    const cited = IDS.flatMap((id) => [...sheetRows(id), ...sheetNotes(id)]).flatMap(
      (item) => item.documents,
    );
    expect(cited.length).toBeGreaterThan(0);
    for (const path of cited) {
      expect(path).toMatch(/^docs\/[A-Za-z0-9_-]+\.md$/);
    }
  });

  it('aucun texte des fiches, du wiki ni du guide de soins ne montre « docs/… .md » ou « § »', () => {
    const shown: string[] = [];
    for (const id of IDS) {
      shown.push(...sheetRows(id).flatMap((row) => [row.value, row.status]));
      shown.push(...sheetNotes(id).flatMap((note) => [note.text, note.status]));
      shown.push(displayed(wikiSheet(id)), displayed(wikiCare(id)));
    }
    for (const page of GUIDE_PAGES) {
      shown.push(displayed(guideView(page)));
    }
    for (const text of shown) {
      expect(text).not.toMatch(/docs\/|\.md\b|§/);
    }
  });
});

describe('textes affichés, figés à la lettre (#304)', () => {
  it('intitulés des champs, dans l’ordre des fiches', () => {
    expect(SHEET_FIELDS.map((field) => SHEET_FIELD_LABELS[field])).toEqual([
      'Taille adulte',
      'Température préférée',
      'Température tolérée',
      'pH préféré',
      'pH toléré',
      'Régime',
      'Caractère',
      'Groupe minimal',
      'Volume conseillé',
      'À éviter avec',
      'Statut légal en France',
    ]);
  });

  it('chaque champ affiche sa propre valeur (néon)', () => {
    const values = Object.fromEntries(sheetRows('neon').map((row) => [row.field, row.value]));
    expect(values).toMatchObject({
      adultSize: '4 cm',
      temperaturePreferred: '21 – 25 °C',
      temperatureTolerated: '20 – 26 °C',
      phPreferred: '6 – 7,2',
      phTolerated: '5 – 7,8',
      diet: 'omnivore',
      temperament: 'paisible',
      minGroup: '6 individus',
      minLiters: '60 L',
      avoid: 'koïs, axolotls, poissons rouges, white clouds',
    });
  });

  it('caractère et régime : libellé de chaque valeur présente dans le jeu', () => {
    const value = (id: SpeciesId, field: string): string | undefined =>
      sheetRows(id).find((row) => row.field === field)?.value;
    expect(value('axolotl', 'diet')).toBe('carnivore');
    expect(value('axolotl', 'temperament')).toBe('prédateur des plus petits');
    expect(value('chirurgien', 'temperament')).toBe('paisible');
    expect(value('clown', 'temperament')).toBe('territorial');
  });

  it('mises en garde et leurs sources, à la lettre', () => {
    expect(sheetNotes('grenouille')).toEqual([
      // Besoins du milieu (#846, ADR 0177) : ceux de `semi-terrestrial-needs.ts`.
      {
        kind: 'caution',
        text: 'Volume compté sur le milieu entier, berge comprise : 18,9 L pour un adulte, 18,9 L par adulte en plus, 37,9 L au moins',
        status:
          'Source : https://reptilesmagazine.com/Frog-Amphibian-Species/Oriental-Fire-bellied-Toad/ (10 gallons pour un couple, soit 18,9 L par sonneur ; désaccord : 15 gallons pour cinq adultes selon https://www.amphibiancare.com/frogs/caresheets/firebelliedtoad.html)',
        documents: [],
      },
      {
        kind: 'caution',
        text: 'Semi-aquatique : un quart de berge sèche environ, eau peu profonde (une dizaine de cm)',
        status: 'Source : https://anapsid.org/bombina.html (secondaire) (milieu semi-aquatique)',
        documents: [],
      },
      {
        kind: 'caution',
        text: 'Espèce choisie faute d’anoure vérifié dans la documentation du projet : paramètres à recouper',
        status: 'Source : ADR 0064',
        documents: [],
      },
    ]);
    expect(sheetNotes('triton')).toEqual([
      {
        kind: 'caution',
        text: 'Volume compté sur le milieu entier, berge comprise : 56,8 L pour un adulte, 18,9 L par adulte en plus, 56,8 L au moins',
        status:
          'Source : https://www.petmd.com/exotic/fire-bellied-newt-care-sheet (20 gallons pour deux : 5 gallons par triton de plus, milieu entier)',
        documents: [],
      },
      {
        kind: 'caution',
        text: 'Sans poissons ; éviter au-dessus de 23 °C ; préférer les sujets nés en captivité',
        status: 'Source : documentation du projet (Caudata Culture)',
        documents: ['docs/ESPECES.md'],
      },
      // Ponte (#676) : note ajoutée, source Caudata Culture.
      {
        kind: 'information',
        text: 'Reproduction : de mars à juillet, entre 15 et 23 °C, la femelle pond ses œufs un à un et replie une feuille de plante aquatique sur chacun ; dans le jeu (approximation), un couple nourri pond un œuf à la fois dans une feuille libre d’une plante, et la larve n’est pas simulée',
        status: 'Source : https://caudata.org/cc/species/Cynops/C_orientalis.shtml',
        documents: [],
      },
    ]);
    expect(sheetNotes('kuhli')).toEqual([
      {
        kind: 'caution',
        text: 'Se cache dans le sable et les racines : sol fin et cachettes indispensables',
        status: 'Approximation de jeu',
        documents: [],
      },
    ]);
    expect(sheetNotes('gourami')).toEqual([
      {
        kind: 'caution',
        text: 'Un couple plutôt qu’un groupe ; mâle parfois agressif envers les autres poissons à labyrinthe',
        status: 'Source : https://www.seriouslyfish.com/species/trichogaster-lalius',
        documents: [],
      },
      // Montée à l'air (#1325) : approximation de jeu.
      {
        kind: 'information',
        text: 'Respiration : poisson à labyrinthe, il monte régulièrement toucher la surface pour respirer l’air, puis reprend sa nage',
        status: 'Approximation de jeu',
        documents: [],
      },
    ]);
  });
});

describe('amphibiens semi-terrestres : fiches alignées sur la capacité (#846, ADR 0177)', () => {
  it('volume conseillé du sonneur et du triton : celui du milieu, sourcé, de semi-terrestrial-needs', () => {
    for (const [id, need] of [
      ['grenouille', TOAD_NEED],
      ['triton', NEWT_NEED],
    ] as const) {
      expect(speciesSheet(id).minLiters).toBe(need.minLiters);
      expect(SEMI_TERRESTRIAL_NEEDS[id]).toBe(need);
      expect(speciesSheet(id).minLiters.status.kind).toBe('source');
    }
    const row = (id: SpeciesId): string | undefined =>
      sheetRows(id).find((r) => r.field === 'minLiters')?.value;
    expect(row('grenouille')).toBe('37,9 L de milieu');
    expect(row('triton')).toBe('56,8 L de milieu');
    // Les espèces comptées sur l'eau gardent l'écriture « 60 L ».
    expect(row('neon')).toBe('60 L');
    expect(row('axolotl')).toBe('75 L');
  });

  it('aucun avertissement de volume sur l’eau pour eux : le milieu est contrôlé par la capacité', () => {
    // 45,7 L d'eau réelle au paludarium par défaut, sous les 56,8 L de milieu du triton.
    expect(addWarnings('triton', 1, 45.7, { triton: 1 }, ['triton'])).toEqual([]);
    expect(addWarnings('grenouille', 1, 10, { grenouille: 1 }, ['grenouille'])).toEqual([]);
    // L'axolotl, compté sur l'eau, reste averti.
    expect(addWarnings('axolotl', 1, 45.7, { axolotl: 1 }, ['axolotl'])).toEqual([
      { kind: 'volume', species: 'axolotl', liters: 45.7, minLiters: 75 },
    ]);
  });
});
