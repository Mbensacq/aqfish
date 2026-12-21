// @vitest-environment node
import type { Egg } from './eggs';
import {
  JOURNAL_CAPACITY,
  JOURNAL_ALERT_REPEAT_SECONDS,
  JOURNAL_EMPTY_TEXT,
  JOURNAL_FILTERS,
  JOURNAL_KINDS,
  JOURNAL_KIND_GROUPS,
  JOURNAL_VERSION,
  addJournalEntry,
  addPruneEntry,
  careSessionEntry,
  carryJournalWatches,
  copySavedJournal,
  createJournal,
  filterJournalLines,
  freshWaterEntry,
  journalDay,
  journalLines,
  journalText,
  observeJournal,
  readJournal,
  restoreJournal,
  savedJournal,
  tankWorldPairs,
  treatmentEntry,
  watchJournal,
  waterChangeEntry,
  type JournalAlert,
  type JournalEntry,
  type JournalLine,
  type JournalSubject,
  type JournalWatch,
} from './journal';
import { frenchJournalText } from './journal-text';
import type { Fish } from './swimmer';
import { createDefaultWorld } from './world';

/**
 * Lignes sans leur texte décrit (#1054), après avoir vérifié que chacune le compose en français
 * mot pour mot : les comparaisons d'objets ci-dessous restent celles d'avant la traduction.
 */
function plainLines(lines: readonly JournalLine[]): Omit<JournalLine, 'texts'>[] {
  return lines.map(({ texts, ...line }) => {
    expect(frenchJournalText(texts)).toBe(line.text);
    return line;
  });
}

const fishes = (): Fish[] => createDefaultWorld(42).entities.map((fish) => ({ ...fish }));

function subject(entities: Fish[], time = 0, eggs?: Egg[]): JournalSubject {
  return { time, entities, ...(eggs === undefined ? {} : { eggs }) };
}

const egg = (species: Egg['species'] = 'corydora'): Egg => ({
  species,
  x: 0,
  y: 0.05,
  z: 0,
  age: 0,
  surface: 'vitre',
});

describe('journal du bac (#581)', () => {
  describe('ajout', () => {
    it('journal vide : aucune ligne', () => {
      expect(journalLines(createJournal())).toEqual([]);
    });

    it('range les entrées par temps, même ajoutées dans le désordre', () => {
      const journal = createJournal();
      addJournalEntry(journal, waterChangeEntry(300));
      addJournalEntry(journal, waterChangeEntry(100));
      addJournalEntry(journal, waterChangeEntry(200));
      expect(journal.entries.map((entry) => entry.time)).toEqual([100, 200, 300]);
    });

    it('temps égaux : l’ordre d’ajout départage', () => {
      const journal = createJournal();
      addJournalEntry(journal, treatmentEntry(50, 'sel'));
      addJournalEntry(journal, waterChangeEntry(50));
      addJournalEntry(journal, treatmentEntry(50, 'chaleur'));
      addJournalEntry(journal, waterChangeEntry(10));
      expect(journal.entries.map((entry) => entry.detail ?? entry.kind)).toEqual([
        'changementEau',
        'sel',
        'changementEau',
        'chaleur',
      ]);
    });

    it(`plafond de ${JOURNAL_CAPACITY} entrées : les plus anciennes partent`, () => {
      const journal = createJournal();
      for (let i = 0; i < JOURNAL_CAPACITY + 5; i++) {
        addJournalEntry(journal, waterChangeEntry(i));
      }
      expect(journal.entries).toHaveLength(JOURNAL_CAPACITY);
      expect(journal.entries[0]!.time).toBe(5);
      expect(journal.entries.at(-1)!.time).toBe(JOURNAL_CAPACITY + 4);
    });

    it('plein, une entrée plus ancienne que toutes ressort aussitôt', () => {
      const journal = createJournal();
      for (let i = 0; i < JOURNAL_CAPACITY; i++) {
        addJournalEntry(journal, waterChangeEntry(100 + i));
      }
      addJournalEntry(journal, waterChangeEntry(0));
      expect(journal.entries).toHaveLength(JOURNAL_CAPACITY);
      expect(journal.entries[0]!.time).toBe(100);
    });

    it('ignore une entrée invalide sans changer de version', () => {
      const journal = createJournal();
      const bad: JournalEntry[] = [
        waterChangeEntry(-1),
        waterChangeEntry(Number.NaN),
        waterChangeEntry(Number.POSITIVE_INFINITY),
        { time: 1, kind: 'inconnu' as JournalEntry['kind'] },
        { time: 1, kind: 'traitement', detail: 'tisane' },
        { time: 1, kind: 'maladie', detail: 'ich', count: 0 },
        { time: 1, kind: 'ponte', detail: 'licorne', count: 2 },
        { time: 1, kind: 'changementEau', detail: 'ich' },
      ];
      for (const entry of bad) {
        expect(addJournalEntry(journal, entry)).toBe(false);
      }
      expect(journal.entries).toEqual([]);
      expect(journal.version).toBe(0);
    });

    it('copie l’entrée : la modifier ensuite ne change pas le journal', () => {
      const journal = createJournal();
      const entry = { ...waterChangeEntry(1) } as { time: number };
      addJournalEntry(journal, entry as JournalEntry);
      entry.time = 99;
      expect(journal.entries[0]!.time).toBe(1);
    });
  });

  describe('sources', () => {
    it('changement d’eau et traitement : entrées datées', () => {
      expect(waterChangeEntry(42)).toEqual({ time: 42, kind: 'changementEau' });
      expect(treatmentEntry(7, 'medicament')).toEqual({
        time: 7,
        kind: 'traitement',
        detail: 'medicament',
      });
      expect(journalText(treatmentEntry(7, 'sel'))).toBe('Traitement : sel');
      expect(journalText(waterChangeEntry(7))).toBe('Changement d’eau');
    });

    it('premier regard : rien n’est écrit, même un bac déjà malade', () => {
      const entities = fishes();
      entities[0] = { ...entities[0]!, ich: 400 };
      const watch = watchJournal(subject(entities, 0, [egg()]));
      expect(observeJournal(watch, subject(entities, 10, [egg()]))).toEqual([]);
    });

    it('maladie déclarée puis guérie, comptée par maladie', () => {
      const entities = fishes();
      const watch = watchJournal(subject(entities));
      entities[0] = { ...entities[0]!, ich: 1 };
      entities[1] = { ...entities[1]!, ich: 1 };
      entities[2] = { ...entities[2]!, finRot: 1 };
      expect(observeJournal(watch, subject(entities, 60))).toEqual([
        { time: 60, kind: 'maladie', detail: 'ich', count: 2 },
        { time: 60, kind: 'maladie', detail: 'finRot', count: 1 },
      ]);
      // Une maladie qui progresse n'écrit rien de plus.
      entities[0] = { ...entities[0]!, ich: 500 };
      expect(observeJournal(watch, subject(entities, 70))).toEqual([]);
      const healed: Record<string, unknown> = { ...entities[0]! };
      delete healed['ich'];
      entities[0] = healed as unknown as Fish;
      expect(observeJournal(watch, subject(entities, 80))).toEqual([
        { time: 80, kind: 'guerison', detail: 'ich', count: 1 },
      ]);
    });

    it('un animal malade qui meurt ou quitte le bac n’est pas une guérison', () => {
      const entities = fishes();
      entities[0] = { ...entities[0]!, velvet: 1 };
      const watch = watchJournal(subject(entities));
      expect(observeJournal(watch, subject(entities.slice(1), 5))).toEqual([]);
      expect(watch.diseases.has(entities[0]!.id)).toBe(false);
    });

    it('un animal arrivé malade (transfert) déclare sa maladie ; adulte sain : rien', () => {
      const entities = fishes();
      const [first, ...rest] = entities;
      const watch = watchJournal(subject(rest));
      expect(observeJournal(watch, subject([...rest, first!], 1))).toEqual([]);
      const watch2 = watchJournal(subject(rest));
      expect(observeJournal(watch2, subject([...rest, { ...first!, dropsy: 1 }], 2))).toEqual([
        { time: 2, kind: 'maladie', detail: 'dropsy', count: 1 },
      ]);
    });

    it('ponte : œufs nouveaux par espèce ; éclosion ou œufs mangés : pas de ponte', () => {
      const entities = fishes();
      const watch = watchJournal(subject(entities));
      expect(observeJournal(watch, subject(entities, 30, [egg(), egg(), egg()]))).toEqual([
        { time: 30, kind: 'ponte', detail: 'corydora', count: 3 },
      ]);
      expect(observeJournal(watch, subject(entities, 40, [egg()]))).toEqual([]);
      expect(observeJournal(watch, subject(entities, 50, [egg(), egg()]))).toEqual([
        { time: 50, kind: 'ponte', detail: 'corydora', count: 1 },
      ]);
      expect(observeJournal(watch, subject(entities, 60))).toEqual([]);
    });

    it('éclosion : alevins nouveaux, comptés par espèce', () => {
      const entities = fishes();
      const watch = watchJournal(subject(entities));
      const fry = (id: number): Fish => ({ ...entities[0]!, id, growth: 0 });
      expect(observeJournal(watch, subject([...entities, fry(900), fry(901)], 90))).toEqual([
        { time: 90, kind: 'eclosion', detail: entities[0]!.species, count: 2 },
      ]);
      expect(observeJournal(watch, subject([...entities, fry(900), fry(901)], 95))).toEqual([]);
    });
  });

  describe('alertes franchies (#592)', () => {
    const at = (time: number, alerts: JournalAlert[]): JournalSubject => ({
      time,
      entities: [],
      alerts,
    });

    it('premier regard : une alerte déjà présente n’est pas écrite', () => {
      const watch = watchJournal(at(0, [{ id: 'ammonia', severity: 'critique' }]));
      expect(observeJournal(watch, at(5, [{ id: 'ammonia', severity: 'critique' }]))).toEqual([]);
    });

    it('apparition, puis aggravation attention → critique ; apaisement : rien', () => {
      const watch = watchJournal(at(0, []));
      expect(observeJournal(watch, at(10, [{ id: 'nitrite', severity: 'attention' }]))).toEqual([
        { time: 10, kind: 'alerte', detail: 'nitrite', severity: 'attention' },
      ]);
      expect(observeJournal(watch, at(20, [{ id: 'nitrite', severity: 'critique' }]))).toEqual([
        { time: 20, kind: 'alerte', detail: 'nitrite', severity: 'critique' },
      ]);
      expect(observeJournal(watch, at(30, [{ id: 'nitrite', severity: 'attention' }]))).toEqual([]);
      expect(observeJournal(watch, at(40, []))).toEqual([]);
      // Revenue le même jour après avoir disparu : pas renotée (#599).
      expect(observeJournal(watch, at(50, [{ id: 'nitrite', severity: 'attention' }]))).toEqual([]);
      expect(observeJournal(watch, at(60, []))).toEqual([]);
      // Revenue un jour simulé après sa dernière entrée : notée de nouveau.
      const later = 10 + JOURNAL_ALERT_REPEAT_SECONDS;
      expect(observeJournal(watch, at(later, [{ id: 'nitrite', severity: 'attention' }]))).toEqual([
        { time: later, kind: 'alerte', detail: 'nitrite', severity: 'attention' },
      ]);
    });

    describe('hystérésis des alertes qui oscillent (#599)', () => {
      it('oscillation rapide sur trois jours : une entrée par jour simulé, au plus', () => {
        const watch = watchJournal(at(0, []));
        const journal = createJournal();
        const days = 3;
        const end = days * JOURNAL_ALERT_REPEAT_SECONDS;
        for (let time = 1, on = true; time < end; time += 30, on = !on) {
          const alerts: JournalAlert[] = on ? [{ id: 'hunger', severity: 'attention' }] : [];
          for (const entry of observeJournal(watch, at(time, alerts))) {
            addJournalEntry(journal, entry);
          }
        }
        expect(journal.entries.length).toBe(days);
        const perDay = new Map<number, number>();
        for (const entry of journal.entries) {
          const day = journalDay(entry.time);
          perDay.set(day, (perDay.get(day) ?? 0) + 1);
        }
        expect([...perDay.values()].every((n) => n <= 1)).toBe(true);
      });

      it('gravités distinctes : l’aggravation reste notée le jour même, une seule fois', () => {
        const watch = watchJournal(at(0, []));
        const attention: JournalAlert[] = [{ id: 'temperature', severity: 'attention' }];
        const critique: JournalAlert[] = [{ id: 'temperature', severity: 'critique' }];
        expect(observeJournal(watch, at(1, attention)).map((e) => e.severity)).toEqual([
          'attention',
        ]);
        expect(observeJournal(watch, at(2, critique)).map((e) => e.severity)).toEqual(['critique']);
        expect(observeJournal(watch, at(3, attention))).toEqual([]);
        expect(observeJournal(watch, at(4, critique))).toEqual([]);
        expect(observeJournal(watch, at(5, []))).toEqual([]);
        expect(observeJournal(watch, at(6, critique))).toEqual([]);
      });

      it('alertes distinctes : chacune a son propre délai', () => {
        const watch = watchJournal(at(0, []));
        expect(observeJournal(watch, at(1, [{ id: 'ph', severity: 'attention' }]))).toHaveLength(1);
        expect(observeJournal(watch, at(2, []))).toEqual([]);
        expect(
          observeJournal(watch, at(3, [{ id: 'nitrate', severity: 'attention' }])),
        ).toHaveLength(1);
      });

      it('cas limites : pile un jour après, notée ; temps revenu en arrière, notée', () => {
        const watch = watchJournal(at(0, []));
        const alert: JournalAlert[] = [{ id: 'algae', severity: 'attention' }];
        const t0 = 100;
        expect(observeJournal(watch, at(t0, alert))).toHaveLength(1);
        expect(observeJournal(watch, at(t0 + 1, []))).toEqual([]);
        expect(observeJournal(watch, at(t0 + JOURNAL_ALERT_REPEAT_SECONDS - 1, alert))).toEqual([]);
        // Dernière entrée à t0 : un jour plein est passé depuis.
        const back = watchJournal(at(0, []));
        expect(observeJournal(back, at(t0, alert))).toHaveLength(1);
        expect(observeJournal(back, at(t0 + 1, []))).toEqual([]);
        expect(observeJournal(back, at(t0 + JOURNAL_ALERT_REPEAT_SECONDS, alert))).toHaveLength(1);
        expect(observeJournal(back, at(t0 + JOURNAL_ALERT_REPEAT_SECONDS + 1, []))).toEqual([]);
        expect(observeJournal(back, at(5, alert))).toHaveLength(1);
      });
    });

    it('alertes de maladie, de traitement et de santé : déjà au journal autrement', () => {
      const watch = watchJournal(at(0, []));
      const others: JournalAlert[] = [
        { id: 'ich', severity: 'critique' },
        { id: 'treatment', severity: 'attention' },
        { id: 'health', severity: 'critique' },
      ];
      expect(observeJournal(watch, at(1, others))).toEqual([]);
    });

    it('plusieurs alertes : ordre stable de JOURNAL_ALERT_LABELS, après les autres événements', () => {
      const entities = fishes();
      const watch = watchJournal(subject(entities));
      entities[0] = { ...entities[0]!, ich: 1 };
      const events = observeJournal(watch, {
        time: 3,
        entities,
        alerts: [
          { id: 'algae', severity: 'attention' },
          { id: 'chlorine', severity: 'critique' },
        ],
      });
      expect(events.map((e) => [e.kind, e.detail])).toEqual([
        ['maladie', 'ich'],
        ['alerte', 'chlorine'],
        ['alerte', 'algae'],
      ]);
    });

    it('textes, et refus des entrées d’alerte mal formées à la relecture', () => {
      expect(
        journalText({ time: 0, kind: 'alerte', detail: 'ammonia', severity: 'critique' }),
      ).toBe('Alerte critique : ammoniaque');
      expect(
        journalText({ time: 0, kind: 'alerte', detail: 'feeder', severity: 'attention' }),
      ).toBe('Alerte attention : distributeur vide');
      const journal = createJournal();
      expect(
        addJournalEntry(journal, { time: 0, kind: 'alerte', detail: 'ich', severity: 'critique' }),
      ).toBe(false);
      expect(addJournalEntry(journal, { time: 0, kind: 'alerte', detail: 'ph' })).toBe(false);
      expect(
        addJournalEntry(journal, {
          time: 0,
          kind: 'alerte',
          detail: 'ph',
          severity: 'attention',
          count: 2,
        }),
      ).toBe(false);
      expect(
        addJournalEntry(journal, { time: 0, kind: 'changementEau', severity: 'attention' }),
      ).toBe(false);
      expect(
        addJournalEntry(journal, { time: 0, kind: 'alerte', detail: 'ph', severity: 'critique' }),
      ).toBe(true);
      const problems: string[] = [];
      expect(readJournal(savedJournal(journal), problems)?.entries).toEqual([
        { time: 0, kind: 'alerte', detail: 'ph', severity: 'critique' },
      ]);
      expect(problems).toEqual([]);
      expect(
        readJournal(
          {
            version: JOURNAL_VERSION,
            entries: [{ time: 0, kind: 'alerte', detail: 'ph', severity: 'grave' }],
          },
          problems,
        ),
      ).toBeNull();
    });
  });

  describe('bac rangé puis retrouvé (#592)', () => {
    it('observation reportée : la maladie déclarée pendant l’absence est notée au retour', () => {
      const watches = new WeakMap<object, JournalWatch>();
      const shown = { id: 'avant' };
      const back = { id: 'après' };
      const entities = fishes();
      watches.set(shown, watchJournal(subject(entities, 0)));
      carryJournalWatches(watches, [[shown, back]]);
      expect(watches.has(shown)).toBe(false);
      const watch = watches.get(back);
      expect(watch).toBeDefined();
      entities[1] = { ...entities[1]!, velvet: 1 };
      expect(observeJournal(watch!, subject(entities, 600, [egg()]))).toEqual([
        { time: 600, kind: 'maladie', detail: 'velvet', count: 1 },
        { time: 600, kind: 'ponte', detail: 'corydora', count: 1 },
      ]);
    });

    it('appariement par identifiant de bac (#599) : ordre changé, bac retiré ou ajouté', () => {
      const [a, b, c, d] = [{}, {}, {}, {}];
      const [a2, b2, d2] = [{}, {}, {}];
      const pairs = tankWorldPairs(
        [
          { id: 0, world: a },
          { id: 1, world: b },
          { id: 2, world: c },
        ],
        [
          { id: 1, world: b2 },
          { id: 0, world: a2 },
          { id: 3, world: d2 },
        ],
      );
      // Mondes factices vides, donc égaux entre eux : seule l'identité prouve l'appariement (#602).
      expect(pairs).toHaveLength(2);
      expect(pairs[0]![0]).toBe(a);
      expect(pairs[0]![1]).toBe(a2);
      expect(pairs[1]![0]).toBe(b);
      expect(pairs[1]![1]).toBe(b2);
      expect(tankWorldPairs([], [{ id: 0, world: d }])).toEqual([]);
      const watches = new WeakMap<object, JournalWatch>();
      const watch = watchJournal(subject(fishes()));
      watches.set(b, watch);
      carryJournalWatches(watches, pairs);
      expect(watches.get(b2)).toBe(watch);
      expect(watches.has(a2)).toBe(false);
    });

    it('cas limite, premier affichage : aucun report, le bac reste à un premier regard muet', () => {
      const watches = new WeakMap<object, JournalWatch>();
      const before = {};
      const after = {};
      carryJournalWatches(watches, [[before, after]]);
      expect(watches.has(after)).toBe(false);
    });

    it('même monde des deux côtés (bac affiché non avancé) : l’observation reste en place', () => {
      const watches = new WeakMap<object, JournalWatch>();
      const world = {};
      const watch = watchJournal(subject(fishes()));
      watches.set(world, watch);
      carryJournalWatches(watches, [[world, world]]);
      expect(watches.get(world)).toBe(watch);
    });
  });

  describe('lignes', () => {
    it('de la plus récente à la plus ancienne, avec le jour simulé', () => {
      const journal = createJournal();
      addJournalEntry(journal, waterChangeEntry(10));
      addJournalEntry(journal, { time: 1300, kind: 'ponte', detail: 'corydora', count: 1 });
      expect(plainLines(journalLines(journal))).toEqual([
        { kind: 'ponte', group: 'reproduction', day: 2, text: 'Ponte : 1 œuf (Corydora)' },
        { kind: 'changementEau', group: 'entretien', day: 1, text: 'Changement d’eau' },
      ]);
    });

    it('jours : 1 au départ, 2 après une journée de 1200 s', () => {
      expect(journalDay(0)).toBe(1);
      expect(journalDay(1199.9)).toBe(1);
      expect(journalDay(1200)).toBe(2);
    });

    it('textes au pluriel et au singulier', () => {
      expect(journalText({ time: 0, kind: 'maladie', detail: 'ich', count: 1 })).toBe(
        'Maladie déclarée : points blancs (1 animal)',
      );
      expect(journalText({ time: 0, kind: 'guerison', detail: 'velvet', count: 3 })).toBe(
        'Guérison : velours (3 animaux)',
      );
      expect(journalText({ time: 0, kind: 'eclosion', detail: 'corydora', count: 4 })).toBe(
        'Éclosion : 4 alevins (Corydora)',
      );
    });
  });

  describe('sauvegarde', () => {
    function filled(): ReturnType<typeof createJournal> {
      const journal = createJournal();
      addJournalEntry(journal, waterChangeEntry(5));
      addJournalEntry(journal, treatmentEntry(6, 'chaleur'));
      addJournalEntry(journal, { time: 7, kind: 'maladie', detail: 'fungus', count: 2 });
      return journal;
    }

    it('aller-retour sans perte, via JSON', () => {
      const journal = filled();
      const saved = JSON.parse(JSON.stringify(savedJournal(journal))) as unknown;
      const problems: string[] = [];
      const read = readJournal(saved, problems);
      expect(problems).toEqual([]);
      expect(restoreJournal(read!).entries).toEqual(journal.entries);
    });

    it('la forme sauvegardée et ses copies ne partagent rien avec le journal', () => {
      const journal = filled();
      const saved = savedJournal(journal);
      const copy = copySavedJournal(saved);
      addJournalEntry(journal, waterChangeEntry(8));
      expect(saved.entries).toHaveLength(3);
      expect(copy).toEqual(saved);
      expect(copy.entries).not.toBe(saved.entries);
    });

    it.each<[string, unknown]>([
      ['pas un objet', 3],
      ['liste', []],
      ['version inconnue', { version: 2, entries: [] }],
      ['entrées absentes', { version: JOURNAL_VERSION }],
      ['entrée invalide', { version: JOURNAL_VERSION, entries: [{ time: 1, kind: 'x' }] }],
      [
        'désordre',
        {
          version: JOURNAL_VERSION,
          entries: [waterChangeEntry(5), waterChangeEntry(2)],
        },
      ],
      [
        'trop d’entrées',
        {
          version: JOURNAL_VERSION,
          entries: Array.from({ length: JOURNAL_CAPACITY + 1 }, () => waterChangeEntry(0)),
        },
      ],
    ])('refuse un journal invalide (%s)', (_name, value) => {
      const problems: string[] = [];
      expect(readJournal(value, problems)).toBeNull();
      expect(problems).toHaveLength(1);
    });

    it('relit un journal vide et un journal plein', () => {
      const problems: string[] = [];
      expect(readJournal({ version: JOURNAL_VERSION, entries: [] }, problems)).toEqual({
        version: JOURNAL_VERSION,
        entries: [],
      });
      const full = Array.from({ length: JOURNAL_CAPACITY }, (_, i) => waterChangeEntry(i));
      expect(
        readJournal({ version: JOURNAL_VERSION, entries: full }, problems)?.entries,
      ).toHaveLength(JOURNAL_CAPACITY);
      expect(problems).toEqual([]);
    });
  });
});

describe('journal : reproduction et entretien (#655)', () => {
  /** Une entrée de chaque sorte de reproduction et d'entretien, temps croissants. */
  const careAndBreeding = (): JournalEntry[] => [
    { time: 100, kind: 'ponte', detail: 'corydora', count: 4 },
    { time: 1300, kind: 'eclosion', detail: 'corydora', count: 3 },
    { time: 2500, kind: 'naissance', detail: 'guppy', count: 2 },
    careSessionEntry(3700),
    { time: 4900, kind: 'taille', count: 2 },
    freshWaterEntry(6100),
    waterChangeEntry(7300),
  ];

  it('chaque sorte produit une ligne datée, du plus récent au plus ancien', () => {
    const journal = createJournal();
    // Ajoutées dans le désordre : l'ordre chronologique est rétabli.
    for (const entry of careAndBreeding().reverse()) {
      expect(addJournalEntry(journal, entry)).toBe(true);
    }
    expect(plainLines(journalLines(journal))).toEqual([
      { kind: 'changementEau', group: 'entretien', day: 7, text: 'Changement d’eau' },
      { kind: 'eauNeuve', group: 'entretien', day: 6, text: 'Eau neuve versée' },
      { kind: 'taille', group: 'entretien', day: 5, text: 'Taille des plantes (2 coupes)' },
      { kind: 'seance', group: 'entretien', day: 4, text: 'Séance d’entretien terminée' },
      { kind: 'naissance', group: 'reproduction', day: 3, text: 'Naissance : 2 alevins (Guppy)' },
      {
        kind: 'eclosion',
        group: 'reproduction',
        day: 2,
        text: 'Éclosion : 3 alevins (Corydora)',
      },
      { kind: 'ponte', group: 'reproduction', day: 1, text: 'Ponte : 4 œufs (Corydora)' },
    ]);
  });

  it('chaque sorte a une famille, et chaque famille un bouton de filtre', () => {
    for (const kind of JOURNAL_KINDS) {
      expect(JOURNAL_FILTERS).toContain(JOURNAL_KIND_GROUPS[kind]);
    }
    expect(JOURNAL_FILTERS[0]).toBe('tout');
  });

  it('journal vide : aucune ligne, texte « rien à signaler », filtre sans erreur', () => {
    const lines = journalLines(createJournal());
    expect(lines).toEqual([]);
    for (const filter of JOURNAL_FILTERS) {
      expect(filterJournalLines(lines, filter)).toEqual([]);
    }
    expect(JOURNAL_EMPTY_TEXT).toBe('Rien à signaler.');
  });

  it('naissance : alevins d’une espèce vivipare ; éclosion : espèce qui pond', () => {
    const entities = fishes();
    const watch = watchJournal(subject(entities));
    const young = (id: number, species: Fish['species']): Fish => ({
      ...entities[0]!,
      id,
      species,
      growth: 0,
    });
    expect(
      observeJournal(
        watch,
        subject([...entities, young(900, 'guppy'), young(901, 'guppy'), young(902, 'corydora')], 9),
      ),
    ).toEqual([
      { time: 9, kind: 'naissance', detail: 'guppy', count: 2 },
      { time: 9, kind: 'eclosion', detail: 'corydora', count: 1 },
    ]);
  });

  describe('filtre par type', () => {
    const journal = createJournal();
    for (const entry of careAndBreeding()) {
      addJournalEntry(journal, entry);
    }
    addJournalEntry(journal, treatmentEntry(8000, 'sel'));
    const lines = journalLines(journal);
    const kinds = (shown: readonly JournalLine[]): string[] => shown.map((line) => line.kind);

    it('tout : rien n’est masqué', () => {
      expect(filterJournalLines(lines, 'tout')).toEqual(lines);
    });

    it('reproduction et entretien : les autres familles sont masquées', () => {
      expect(kinds(filterJournalLines(lines, 'reproduction'))).toEqual([
        'naissance',
        'eclosion',
        'ponte',
      ]);
      expect(kinds(filterJournalLines(lines, 'entretien'))).toEqual([
        'changementEau',
        'eauNeuve',
        'taille',
        'seance',
      ]);
      expect(kinds(filterJournalLines(lines, 'sante'))).toEqual(['traitement']);
    });

    it('aucun événement du type : liste vide', () => {
      expect(filterJournalLines(lines, 'alertes')).toEqual([]);
      const breeding = journalLines(createJournal());
      expect(filterJournalLines(breeding, 'reproduction')).toEqual([]);
    });

    it('chaque filtre de JOURNAL_FILTERS : les familles partitionnent les lignes (#667)', () => {
      const groups = JOURNAL_FILTERS.filter((filter) => filter !== 'tout');
      const shown = groups.flatMap((filter) => filterJournalLines(lines, filter));
      expect(shown).toHaveLength(lines.length);
      expect(new Set(shown)).toEqual(new Set(lines));
      for (const filter of groups) {
        expect(filterJournalLines(lines, filter).every((line) => line.group === filter)).toBe(true);
      }
    });
  });

  describe('taille : une ligne par jour qui compte les coupes', () => {
    it('coupes du même jour regroupées, nouvelle ligne le lendemain', () => {
      const journal = createJournal();
      expect(addPruneEntry(journal, 10)).toBe(true);
      expect(addPruneEntry(journal, 20)).toBe(true);
      expect(addPruneEntry(journal, 1199)).toBe(true);
      expect(journal.entries).toEqual([{ time: 10, kind: 'taille', count: 3 }]);
      expect(journal.version).toBe(3);
      addPruneEntry(journal, 1200);
      expect(journal.entries).toEqual([
        { time: 10, kind: 'taille', count: 3 },
        { time: 1200, kind: 'taille', count: 1 },
      ]);
    });

    it('un autre événement entre deux coupes : nouvelle ligne', () => {
      const journal = createJournal();
      addPruneEntry(journal, 10);
      addJournalEntry(journal, waterChangeEntry(20));
      addPruneEntry(journal, 30);
      expect(journal.entries.map((entry) => entry.kind)).toEqual([
        'taille',
        'changementEau',
        'taille',
      ]);
    });

    it('temps invalide ou revenu en arrière : pas de regroupement', () => {
      const journal = createJournal();
      addPruneEntry(journal, 500);
      expect(addPruneEntry(journal, Number.NaN)).toBe(false);
      expect(addPruneEntry(journal, -1)).toBe(false);
      expect(addPruneEntry(journal, 400)).toBe(true);
      expect(journal.entries).toEqual([
        { time: 400, kind: 'taille', count: 1 },
        { time: 500, kind: 'taille', count: 1 },
      ]);
    });

    it('compte plafonné : la ligne reste valide', () => {
      const journal = createJournal();
      addJournalEntry(journal, { time: 0, kind: 'taille', count: 10_000 });
      addPruneEntry(journal, 1);
      expect(journal.entries).toEqual([{ time: 0, kind: 'taille', count: 10_000 }]);
      const problems: string[] = [];
      expect(readJournal(savedJournal(journal), problems)).not.toBeNull();
    });
  });

  it(`journal borné : au plus ${JOURNAL_CAPACITY} lignes, les plus anciennes partent`, () => {
    const journal = createJournal();
    for (let day = 0; day < JOURNAL_CAPACITY + 10; day++) {
      addPruneEntry(journal, day * 1200);
      addJournalEntry(journal, careSessionEntry(day * 1200 + 1));
    }
    expect(journal.entries).toHaveLength(JOURNAL_CAPACITY);
    expect(journalLines(journal)).toHaveLength(JOURNAL_CAPACITY);
    // Les plus récentes restent : la dernière séance, la plus ancienne gardée est récente.
    const last = (JOURNAL_CAPACITY + 9) * 1200 + 1;
    expect(journal.entries[JOURNAL_CAPACITY - 1]).toEqual(careSessionEntry(last));
    expect(journal.entries[0]!.time).toBe((JOURNAL_CAPACITY / 2 + 10) * 1200);
  });

  it('sauvegarde : les nouvelles sortes sont relues ; précision ou effectif en trop refusés', () => {
    const problems: string[] = [];
    const entries = careAndBreeding();
    expect(readJournal({ version: JOURNAL_VERSION, entries }, problems)?.entries).toEqual(entries);
    expect(problems).toEqual([]);
    for (const bad of [
      { time: 0, kind: 'seance', count: 2 },
      { time: 0, kind: 'eauNeuve', detail: 'guppy' },
      { time: 0, kind: 'taille', detail: 'guppy' },
      { time: 0, kind: 'naissance', detail: 'inconnue', count: 1 },
      { time: 0, kind: 'naissance', count: 1 },
    ]) {
      expect(addJournalEntry(createJournal(), bad as JournalEntry)).toBe(false);
    }
  });
});
