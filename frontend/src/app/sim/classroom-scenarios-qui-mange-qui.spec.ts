import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  WHO_EATS_FISH,
  WHO_EATS_FISH_START,
  WHO_EATS_NEIGHBOUR,
  WHO_EATS_PREDATOR,
  WHO_EATS_PREY,
  WHO_EATS_PREY_START,
  WHO_EATS_SCENARIO,
  WHO_EATS_SPECIES,
} from './classroom-scenario-who-eats-whom';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { addWarnings } from './add-warnings';
import { compatibility, eaterOf } from './compatibility';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { ENVIRONMENT_IDS, environmentById, livesIn } from './environment';
import { SPECIES_IDS, setPopulationInPlace } from './population';
import { careUnreachable } from './scenario-care-conditions';
import {
  NEIGHBOURS_COUNT_BOUNDS,
  neighbourFacts,
  neighboursCompatible,
} from './scenario-neighbours';
import { validateScenario } from './scenario-validation';
import { SPECIES, type SpeciesId } from './species';
import { speciesSheet } from './species-sheet';
import { advanceInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins (`SIM_DT`) d'une seconde de jeu. */
const SECOND_STEPS = 60;

/** Délai des tests qui simulent un jour de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

const STEPS = WHO_EATS_SCENARIO.steps.length;

/** Platys ajoutés par le bon geste : le groupe minimal de leur fiche. */
const NEIGHBOUR_GROUP = speciesSheet(WHO_EATS_NEIGHBOUR).minGroup.value;

/** Partie simulée. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(WHO_EATS_SCENARIO);
  return { world, progress: startScenario(WHO_EATS_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(WHO_EATS_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** Repas du bouton « Nourrir » : le compteur de granulés avance (`docs/PIEGES.md`, cycle 445). */
function feed(run: Run): number {
  feedAnimalsInPlace(run.world);
  run.world.nextFoodId += 1;
  return follow(run);
}

/** Effectif de `species` porté à `count`, comme « Ajouter au bac » ou le panneau Population. */
function setCount(run: Run, species: SpeciesId, count: number): number {
  setPopulationInPlace(run.world, species, count);
  return follow(run);
}

/** Fait avancer `run` à gros pas pendant `seconds` secondes simulées, en suivant les consignes. */
function runFor(run: Run, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds && run.progress.done < STEPS; elapsed += BIG_STEP) {
    advanceEcosystemInPlace(run.world, BIG_STEP);
    follow(run);
  }
}

/** Nombre d'animaux de `species` dans `run`. */
function countOf(run: Run, species: SpeciesId): number {
  return run.world.entities.filter((animal) => animal.species === species).length;
}

describe('scénario « Qui mange qui » (#1303)', () => {
  it('valide, proposé troisième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(WHO_EATS_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('qui-mange-qui')).toBe(WHO_EATS_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-3)).toBe(WHO_EATS_SCENARIO);
    expect(WHO_EATS_SCENARIO.level).toBe('decouverte');
    expect(WHO_EATS_SCENARIO.durationMinutes).toBe(15);
    expect(WHO_EATS_SCENARIO.steps.map((step) => step.id)).toEqual([
      'observe',
      'choose',
      'wait',
      'check',
    ]);
    expect(WHO_EATS_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'fed' },
      { kind: 'neighbours-compatible', count: WHO_EATS_SPECIES },
      { kind: 'days-elapsed-at-least', days: 1 },
      { kind: 'neighbours-compatible', count: WHO_EATS_SPECIES },
    ]);
    const run = startRun();
    for (const step of WHO_EATS_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });

  it('part d’un bac tropical mûr : un banc de néons et une colonie de crevettes, compatibles', () => {
    const world = scenarioStartWorld(WHO_EATS_SCENARIO);
    expect(world.environment).toBe('tropical');
    expect(world.entities.filter((a) => a.species === WHO_EATS_FISH)).toHaveLength(
      WHO_EATS_FISH_START,
    );
    expect(world.entities.filter((a) => a.species === WHO_EATS_PREY)).toHaveLength(
      WHO_EATS_PREY_START,
    );
    expect(world.entities).toHaveLength(WHO_EATS_FISH_START + WHO_EATS_PREY_START);
    expect(WHO_EATS_SPECIES).toBe(3);
    for (const species of [WHO_EATS_FISH, WHO_EATS_PREY, WHO_EATS_PREDATOR, WHO_EATS_NEIGHBOUR]) {
      expect(livesIn('tropical', species), species).toBe(true);
    }
    expect(compatibility(WHO_EATS_FISH, WHO_EATS_PREY)).toBe('compatible');
    expect(scenarioFacts(world)).toMatchObject({
      speciesPresent: 2,
      incompatiblePairs: 0,
      predatorPairs: 0,
    });
  });

  it('le xipho mange la crevette : avertissement d’ajout « prédateur » et fiche « À éviter avec »', () => {
    expect(eaterOf(WHO_EATS_PREDATOR, WHO_EATS_PREY)).toBe(WHO_EATS_PREDATOR);
    const counts = {
      [WHO_EATS_FISH]: WHO_EATS_FISH_START,
      [WHO_EATS_PREY]: WHO_EATS_PREY_START,
      [WHO_EATS_PREDATOR]: 3,
    };
    const warnings = addWarnings(WHO_EATS_PREDATOR, 3, 200, counts, SPECIES_IDS);
    expect(warnings).toContainEqual({
      kind: 'incompatible',
      species: WHO_EATS_PREDATOR,
      other: WHO_EATS_PREY,
      reason: 'predateur',
    });
    expect(speciesSheet(WHO_EATS_PREDATOR).avoid.value).toContain(WHO_EATS_PREY);
    // Le voisin proposé n'évite ni les néons, ni les crevettes.
    const avoid = speciesSheet(WHO_EATS_NEIGHBOUR).avoid.value;
    expect(avoid).not.toContain(WHO_EATS_FISH);
    expect(avoid).not.toContain(WHO_EATS_PREY);
  });

  it(
    'bon geste : nourrir, ajouter des platys, un jour de jeu, le scénario se termine',
    () => {
      const run = startRun();
      expect(feed(run)).toBe(1);
      expect(setCount(run, WHO_EATS_NEIGHBOUR, NEIGHBOUR_GROUP)).toBe(2);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS * 1.5);
      expect(run.progress.done).toBe(STEPS);
      expect(countOf(run, WHO_EATS_PREY)).toBeGreaterThanOrEqual(WHO_EATS_PREY_START);
    },
    LONG_TEST_MS,
  );

  it('les voisins compatibles nagent et gardent la consigne vraie au pas fin', () => {
    const run = startRun();
    feed(run);
    setCount(run, WHO_EATS_NEIGHBOUR, NEIGHBOUR_GROUP);
    for (let s = 0; s < 30; s++) {
      advanceInPlace(run.world, SECOND_STEPS);
    }
    const facts = scenarioFacts(run.world);
    expect(facts).toMatchObject({ speciesPresent: 3, incompatiblePairs: 0, predatorPairs: 0 });
    expect(conditionMet(WHO_EATS_SCENARIO.steps[3].condition, run.progress, facts)).toBe(true);
  });

  for (const predator of [WHO_EATS_PREDATOR, 'molly'] as const) {
    it(
      `mauvais geste : des ${predator} malgré l’avertissement ne terminent pas le scénario`,
      () => {
        const run = startRun();
        feed(run);
        expect(setCount(run, predator, 3)).toBe(1);
        runFor(run, DEFAULT_DAY_LENGTH_SECONDS * 1.5);
        expect(run.progress.done).toBe(1);
        expect(scenarioFacts(run.world)).toMatchObject({
          speciesPresent: 3,
          incompatiblePairs: 1,
          predatorPairs: 1,
        });
        // Aucune perte exigée : la simulation ne fait pas manger les crevettes.
        expect(countOf(run, WHO_EATS_PREY)).toBeGreaterThanOrEqual(WHO_EATS_PREY_START);
      },
      LONG_TEST_MS,
    );
  }

  it('xiphos puis platys : la paire déconseillée bloque ; retirer les xiphos débloque', () => {
    const run = startRun();
    feed(run);
    expect(setCount(run, WHO_EATS_PREDATOR, 3)).toBe(1);
    expect(setCount(run, WHO_EATS_NEIGHBOUR, NEIGHBOUR_GROUP)).toBe(1);
    expect(scenarioFacts(run.world)).toMatchObject({ speciesPresent: 4, incompatiblePairs: 1 });
    expect(setCount(run, WHO_EATS_PREDATOR, 0)).toBe(2);
  });

  it(
    'deux territoriaux ajoutés l’un après l’autre bloquent la vérification, sans prédateur',
    () => {
      const run = startRun();
      feed(run);
      // Le gourami nain seul est un bon voisin : la consigne « choisir » se coche.
      expect(setCount(run, 'gourami', 2)).toBe(2);
      expect(setCount(run, 'miel', 2)).toBe(2);
      expect(scenarioFacts(run.world)).toMatchObject({
        speciesPresent: 4,
        incompatiblePairs: 1,
        predatorPairs: 0,
      });
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS * 1.5);
      expect(run.progress.done).toBe(3);
      expect(setCount(run, 'miel', 0)).toBe(STEPS);
    },
    LONG_TEST_MS,
  );

  it('un seul platy coche « choisir » : le texte le dit et ne promet aucun effectif (#1312)', () => {
    const run = startRun();
    feed(run);
    expect(setCount(run, WHO_EATS_NEIGHBOUR, 1)).toBe(2);
    const { action } = WHO_EATS_SCENARIO.steps[1];
    expect(action).toContain('dès le premier animal compatible');
    expect(action).toContain('le groupe conseillé par sa fiche');
    expect(action).not.toMatch(/\d/);
  });

  it(
    'crevettes retirées : un xipho et des platys, compatibles avec les néons, terminent (#1312)',
    () => {
      const run = startRun();
      feed(run);
      expect(setCount(run, WHO_EATS_PREY, 0)).toBe(1);
      // Néons et xipho : compatibles, mais deux espèces seulement.
      expect(setCount(run, WHO_EATS_PREDATOR, 1)).toBe(1);
      expect(setCount(run, WHO_EATS_NEIGHBOUR, NEIGHBOUR_GROUP)).toBe(2);
      expect(scenarioFacts(run.world)).toMatchObject({ speciesPresent: 3, incompatiblePairs: 0 });
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS * 1.5);
      expect(run.progress.done).toBe(STEPS);
    },
    LONG_TEST_MS,
  );

  it('retirer les crevettes et garder les néons ne suffit pas : il faut une troisième espèce', () => {
    const run = startRun();
    feed(run);
    expect(setCount(run, WHO_EATS_PREY, 0)).toBe(1);
    expect(scenarioFacts(run.world).speciesPresent).toBe(1);
  });

  it('aucun titre de consigne ne nomme une espèce : le titre ne souffle pas la réponse (#1299)', () => {
    const names = (Object.keys(SPECIES) as SpeciesId[]).flatMap((id) => [
      id,
      SPECIES[id].name.toLowerCase(),
    ]);
    for (const step of WHO_EATS_SCENARIO.steps) {
      const title = step.title.toLowerCase();
      for (const name of names) {
        expect(title.includes(name), `${step.id} : « ${step.title} » contient « ${name} »`).toBe(
          false,
        );
      }
    }
  });
});

describe('voisins du bac : faits et condition (#1303)', () => {
  const animals = (...species: SpeciesId[]) => species.map((id) => ({ species: id }));

  it('aucun animal : zéro partout ; doublons comptés une fois', () => {
    expect(neighbourFacts([])).toEqual({
      speciesPresent: 0,
      incompatiblePairs: 0,
      predatorPairs: 0,
    });
    expect(neighbourFacts(animals('neon', 'neon', 'neon'))).toEqual({
      speciesPresent: 1,
      incompatiblePairs: 0,
      predatorPairs: 0,
    });
  });

  it('compte chaque raison : prédateur, territorial, température', () => {
    expect(neighbourFacts(animals('cerise', 'xipho', 'molly'))).toEqual({
      speciesPresent: 3,
      incompatiblePairs: 2,
      predatorPairs: 2,
    });
    expect(neighbourFacts(animals('gourami', 'miel'))).toEqual({
      speciesPresent: 2,
      incompatiblePairs: 1,
      predatorPairs: 0,
    });
    // Poisson rouge (eau froide) et néon (tropical) : température, pas prédateur.
    expect(neighbourFacts(animals('rouge', 'neon'))).toEqual({
      speciesPresent: 2,
      incompatiblePairs: 1,
      predatorPairs: 0,
    });
    // Koï et néon : prédateur (le verdict prédateur passe avant la température).
    expect(neighbourFacts(animals('koi', 'neon'))).toMatchObject({ predatorPairs: 1 });
    // Proie épargnée : la koï ne chasse pas le poisson rouge.
    expect(neighbourFacts(animals('koi', 'rouge')).incompatiblePairs).toBe(0);
  });

  it('les faits suivent mixWarnings : chaque paire de chaque milieu, dans les deux ordres', () => {
    for (const env of ENVIRONMENT_IDS) {
      const species = environmentById(env).species;
      const facts = neighbourFacts(animals(...species));
      const reversed = neighbourFacts(animals(...[...species].reverse()));
      expect(reversed, env).toEqual(facts);
      let pairs = 0;
      for (let i = 0; i < species.length; i++) {
        for (let j = i + 1; j < species.length; j++) {
          pairs += compatibility(species[i], species[j]) === 'compatible' ? 0 : 1;
        }
      }
      expect(facts.incompatiblePairs, env).toBe(pairs);
      expect(facts.speciesPresent, env).toBe(species.length);
    }
  });

  it('condition : seuil atteint sans paire déconseillée ; relevé non fini refusé', () => {
    expect(neighboursCompatible(3, { speciesPresent: 3, incompatiblePairs: 0 })).toBe(true);
    expect(neighboursCompatible(1, { speciesPresent: 4, incompatiblePairs: 0 })).toBe(true);
    expect(neighboursCompatible(3, { speciesPresent: 2, incompatiblePairs: 0 })).toBe(false);
    expect(neighboursCompatible(1, { speciesPresent: 0, incompatiblePairs: 0 })).toBe(false);
    expect(neighboursCompatible(1, { speciesPresent: 5, incompatiblePairs: 1 })).toBe(false);
    expect(neighboursCompatible(1, { speciesPresent: Number.NaN, incompatiblePairs: 0 })).toBe(
      false,
    );
    expect(neighboursCompatible(1, { speciesPresent: Infinity, incompatiblePairs: 0 })).toBe(false);
    expect(neighboursCompatible(1, { speciesPresent: 2, incompatiblePairs: Number.NaN })).toBe(
      false,
    );
  });

  it('nombre d’espèces entier dans [1, nombre d’espèces du catalogue], sinon inatteignable', () => {
    const at = (count: number) => careUnreachable({ kind: 'neighbours-compatible', count });
    const max = SPECIES_IDS.length;
    expect(NEIGHBOURS_COUNT_BOUNDS).toEqual([1, max]);
    expect(at(1)).toBeNull();
    expect(at(max)).toBeNull();
    for (const count of [0, -1, 2.5, max + 1, Number.NaN, Infinity, -Infinity]) {
      expect(at(count), String(count)).not.toBeNull();
    }
  });
});
