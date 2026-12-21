// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { ENVIRONMENT_IDS, environmentById } from './environment';
import { SPECIES, type SpeciesId } from './species';
import {
  BEHAVIOR_LABEL,
  SHEET_FIELD_LABELS,
  SHEET_FIELDS,
  SPECIES_BEHAVIOR_TEXT,
  speciesSheet,
  statusText,
  type SheetRow,
} from './species-sheet';
import {
  cartelLine,
  matchesWikiSearch,
  searchKey,
  wikiCare,
  wikiLists,
  wikiSheet,
} from './species-wiki';

const IDS = Object.keys(SPECIES) as SpeciesId[];

/** Espèces trouvées par `query`, toutes espèces confondues, dans l'ordre de `SPECIES`. */
const found = (query: string) => IDS.filter((id) => matchesWikiSearch(id, query));

const ids = (entries: readonly { species: SpeciesId }[]) => entries.map((e) => e.species);

describe('wiki des espèces : recherche (#287)', () => {
  it('clé de recherche : minuscules, sans accents, blancs et tirets resserrés', () => {
    expect(searchKey('  Koï  ')).toBe('koi');
    expect(searchKey('Poissons-Clowns')).toBe('poissons clowns');
    expect(searchKey('Triton à   ventre de FEU')).toBe('triton a ventre de feu');
    expect(searchKey('d’axolotls')).toBe('d axolotls');
    expect(searchKey('ÉCHAP')).toBe('echap');
    expect(searchKey('')).toBe('');
  });

  it('sans tenir compte de la casse ni des accents', () => {
    expect(found('koi')).toEqual(['koi']);
    expect(found('KOÏ')).toEqual(['koi']);
    expect(found('néon')).toEqual(['neon']);
    expect(found('NEON')).toEqual(['neon']);
    expect(found('triton a ventre')).toEqual(['triton']);
  });

  it('par nom scientifique, entier ou partiel', () => {
    expect(found('Ambystoma mexicanum')).toEqual(['axolotl']);
    expect(found('paracheirodon')).toEqual(['neon']);
    expect(found('bombina')).toEqual(['grenouille']);
    expect(found('hepatus')).toEqual(['chirurgien']);
  });

  it('par le singulier et le pluriel du catalogue', () => {
    expect(found('sonneurs orientaux')).toEqual(['grenouille']);
    expect(found('poisson clown')).toEqual(['clown']);
    expect(found('chirurgiens bleus')).toEqual(['chirurgien']);
  });

  it('aucun résultat : liste vide, dans les deux parties', () => {
    expect(found('requin')).toEqual([]);
    const lists = wikiLists('tropical', { neon: 12 }, 'requin');
    expect(lists.present).toEqual([]);
    expect(lists.addable).toEqual([]);
  });

  it('chaîne vide ou faite de blancs : toutes les espèces', () => {
    expect(found('')).toEqual(IDS);
    expect(found('   ')).toEqual(IDS);
    expect(wikiLists('tropical', {}, '')).toEqual(wikiLists('tropical', {}));
  });
});

describe('wiki des espèces : présentes et ajoutables (#287)', () => {
  it('bac tropical : présentes avec leur effectif, puis ajoutables, sans doublon', () => {
    const lists = wikiLists('tropical', { neon: 12, guppy: 0, corydora: 4 });
    expect(lists.present.map((e) => [e.species, e.count])).toEqual([
      ['neon', 12],
      ['corydora', 4],
    ]);
    // Lot 1 d'eau douce (#238) : proposé au bac tropical, jamais peuplé d'office.
    expect(ids(lists.addable)).toEqual([
      'guppy',
      'rasbora',
      'tetra',
      'kuhli',
      'gourami',
      'platy',
      'danio',
      'ancistrus',
      'otocinclus',
      'braise',
      'molly',
      'miel',
      'xipho',
      'cerise',
      'neritine',
    ]);
    expect(lists.addable[0]).toEqual({
      species: 'guppy',
      name: SPECIES.guppy.name,
      scientificName: SPECIES.guppy.scientificName,
      count: 0,
    });
  });

  it('bac vide : rien de présent, toutes les espèces de l’environnement ajoutables', () => {
    for (const env of ENVIRONMENT_IDS) {
      const lists = wikiLists(env, {});
      expect(lists.present, env).toEqual([]);
      expect(ids(lists.addable), env).toEqual(environmentById(env).species);
    }
  });

  it('espèce hors environnement : jamais ajoutable ; présente seulement si le bac en contient', () => {
    expect(ids(wikiLists('tropical', {}).addable)).not.toContain('koi');
    expect(ids(wikiLists('tropical', { koi: 0 }).present)).toEqual([]);
    // Cas anormal (sauvegarde altérée) : montré tel quel, après les espèces du lieu.
    const lists = wikiLists('tropical', { koi: 2, neon: 3 });
    expect(lists.present.map((e) => [e.species, e.count])).toEqual([
      ['neon', 3],
      ['koi', 2],
    ]);
    expect(ids(lists.addable)).toEqual([
      'guppy',
      'corydora',
      'rasbora',
      'tetra',
      'kuhli',
      'gourami',
      'platy',
      'danio',
      'ancistrus',
      'otocinclus',
      'braise',
      'molly',
      'miel',
      'xipho',
      'cerise',
      'neritine',
    ]);
  });

  it('effectifs invalides comptés comme nuls ; clés inconnues ignorées', () => {
    const lists = wikiLists('paludarium', {
      axolotl: Number.NaN,
      grenouille: -2,
      triton: Number.POSITIVE_INFINITY,
      requin: 5,
      toString: 3,
    } as Record<string, number>);
    expect(lists.present).toEqual([]);
    expect(ids(lists.addable)).toEqual(['axolotl', 'grenouille', 'triton']);
  });

  it('recherche appliquée aux deux parties', () => {
    const lists = wikiLists('paludarium', { axolotl: 1 }, 'TRITON');
    expect(lists.present).toEqual([]);
    expect(ids(lists.addable)).toEqual(['triton']);
    expect(ids(wikiLists('paludarium', { axolotl: 1 }, 'ambystoma').present)).toEqual(['axolotl']);
  });

  it('environnement inconnu : erreur', () => {
    expect(() => wikiLists('lune' as never, {})).toThrow(RangeError);
  });
});

describe('wiki des espèces : modèle de vue d’une fiche (#287)', () => {
  it.each(IDS)('%s : chaque champ de la fiche, dans l’ordre, avec son statut', (id) => {
    const view = wikiSheet(id);
    const sheet = speciesSheet(id);
    expect(view.species).toBe(id);
    expect(view.name).toBe(SPECIES[id].name);
    expect(view.scientificName).toBe(SPECIES[id].scientificName);
    // Ligne « Comportement » en dernier pour les espèces qui en ont un (#427).
    const behavior = SPECIES_BEHAVIOR_TEXT[id];
    expect(view.rows.map((row) => row.field)).toEqual(
      behavior === undefined ? [...SHEET_FIELDS] : [...SHEET_FIELDS, 'behavior'],
    );
    for (const row of view.rows) {
      expect(row.value.trim(), `${id}.${row.field}`).not.toBe('');
      if (row.field === 'behavior') {
        expect(row.label).toBe(BEHAVIOR_LABEL);
        expect(row.status).toBe(statusText(behavior!.status));
        continue;
      }
      expect(row.label).toBe(SHEET_FIELD_LABELS[row.field]);
      // Le statut affiché est celui de la fiche (source avec référence, ou approximation).
      expect(row.status.startsWith(statusText(sheet[row.field].status)), row.field).toBe(true);
    }
    expect(view.notes.map((n) => n.text)).toEqual(sheet.notes.map((n) => n.text));
    expect(view.notes.map((n) => n.status)).toEqual(sheet.notes.map((n) => statusText(n.status)));
  });

  it('valeurs lues dans la fiche, pas recopiées : la taille et le volume suivent la donnée', () => {
    const neon = wikiSheet('neon');
    const size = neon.rows.find((row) => row.field === 'adultSize');
    const liters = neon.rows.find((row) => row.field === 'minLiters');
    expect(size?.value).toBe(`${speciesSheet('neon').adultSize.value} cm`);
    expect(liters?.value).toBe(`${speciesSheet('neon').minLiters.value} L`);
    // Source citée : le statut porte la référence de la fiche.
    const triton = wikiSheet('triton').rows.find((row) => row.field === 'adultSize');
    const status = speciesSheet('triton').adultSize.status;
    expect(status.kind).toBe('source');
    expect(triton?.status).toBe(statusText(status));
  });
});

describe('wiki des espèces : cartel de la fiche (#724)', () => {
  /** Lignes minimales d'une fiche, valeurs choisies par le test. */
  const rows = (group: string): SheetRow[] =>
    (
      [
        ['adultSize', '4 cm'],
        ['temperaturePreferred', '22 – 26 °C'],
        ['phPreferred', '6 – 7,5'],
        ['minGroup', group],
        ['minLiters', '60 L'],
      ] as const
    ).map(([field, value]) => ({ field, value, label: field, status: '', documents: [] }));

  it('taille, eau, groupe et volume avec leurs unités, sans point d’exclamation', () => {
    expect(cartelLine(rows('6 individus'))).toBe(
      'Adulte : 4 cm. Eau à 22 – 26 °C, pH 6 – 7,5. En groupe de 6 individus au moins, 60 L conseillés.',
    );
  });

  it('espèce qui peut vivre seule : pas de groupe minimal écrit', () => {
    expect(cartelLine(rows('peut vivre seul'))).toBe(
      'Adulte : 4 cm. Eau à 22 – 26 °C, pH 6 – 7,5. Peut vivre seul, 60 L conseillés.',
    );
  });

  it('ligne manquante : erreur qui la nomme', () => {
    expect(() => cartelLine([])).toThrow(/adultSize/);
  });

  it.each(IDS)('%s : cartel tiré des lignes de la fiche', (id) => {
    const view = wikiSheet(id);
    expect(view.cartel).toBe(cartelLine(view.rows));
    const size = view.rows.find((row) => row.field === 'adultSize')!.value;
    expect(view.cartel).toContain(size);
    expect(view.cartel).not.toMatch(/[!▸▾]/);
  });
});

describe('wiki des espèces : soins de la fiche (#291)', () => {
  it('chaque espèce : alimentation non vide, cohabitation en trois groupes disjoints', () => {
    for (const id of IDS) {
      const care = wikiCare(id);
      expect(care.feeding.length, id).toBe(4);
      const { avoid, together, elsewhere, status } = care.cohabitation;
      expect(avoid.length + together.length + elsewhere.length, id).toBe(IDS.length - 1);
      expect(ids(avoid), id).toEqual(speciesSheet(id).avoid.value);
      for (const item of [...avoid, ...together]) {
        expect(item.reason.trim(), `${id}/${item.species}`).not.toBe('');
        expect(item.name).toBe(SPECIES[item.species].name);
      }
      expect(status).toBe('Approximation de jeu');
    }
  });

  it('néon : déconseillé avec koï et axolotl, avec guppy et corydoras dans le bac tropical', () => {
    const { avoid, together, elsewhere } = wikiCare('neon').cohabitation;
    expect(ids(avoid)).toEqual(['koi', 'axolotl', 'rouge', 'nuage']);
    expect(ids(together)).toEqual([
      'guppy',
      'corydora',
      'rasbora',
      'tetra',
      'kuhli',
      'gourami',
      'platy',
      'danio',
      'ancistrus',
      'otocinclus',
      'braise',
      'molly',
      'miel',
      'xipho',
      'cerise',
      'neritine',
    ]);
    expect(elsewhere).toEqual(
      [
        'grenouille',
        'triton',
        'clown',
        'chirurgien',
        'chromis',
        'gobie',
        'gramma',
        'crevette',
        'blennie',
      ].map((id) => SPECIES[id as SpeciesId].name),
    );
  });
});
