import { composeDescribed, frenchOf } from './described-text';
import { environmentWater } from './environment';
import { parseExuviaList } from './save-exuviae';
import { SAVE_PROBLEM_TEXTS, type SaveProblem, type SaveProblemKey } from './save-problem-text';
import { MAX_EXUVIAE, type Exuvia } from './shrimp-molt';

const french = frenchOf<SaveProblemKey>(SAVE_PROBLEM_TEXTS);
const WATER = environmentWater('tropical');

/** Exuvie valide du bac tropical, au milieu de l'eau. */
const SHELL: Exuvia = {
  species: 'cerise',
  x: (WATER.minX + WATER.maxX) / 2,
  y: (WATER.minY + WATER.maxY) / 2,
  z: (WATER.minZ + WATER.maxZ) / 2,
  yaw: 1.25,
  size: 0.5,
  time: 120,
};

/** Exuvies relues de `value`, et problèmes composés en français. */
function parse(value: unknown): { shells: Exuvia[]; problems: string[] } {
  const problems: SaveProblem[] = [];
  const shells = parseExuviaList(value, 'tropical', problems);
  return {
    shells,
    problems: problems.map((p) => (typeof p === 'string' ? p : composeDescribed(p, french))),
  };
}

describe('exuvies d’une sauvegarde : valeurs relues et refus précis (#26)', () => {
  it('liste absente ou vide : aucune exuvie, aucun problème', () => {
    expect(parse(undefined)).toEqual({ shells: [], problems: [] });
    expect(parse([])).toEqual({ shells: [], problems: [] });
  });

  it('une exuvie valide est copiée champ par champ, sans les champs inconnus', () => {
    const { shells, problems } = parse([{ ...SHELL, inconnu: 1 }]);

    expect(problems).toEqual([]);
    expect(shells).toStrictEqual([SHELL]);
    expect(shells[0]).not.toBe(SHELL);
  });

  it.each<[string, unknown]>([
    ['un texte', 'exuvies'],
    ['null', null],
    ['un objet', { 0: SHELL, length: 1 }],
  ])('%s à la place de la liste : aucune exuvie, un seul problème', (_, value) => {
    expect(parse(value)).toEqual({ shells: [], problems: ['exuviae doit être une liste'] });
  });

  it('MAX_EXUVIAE exuvies sont acceptées, une de plus refuse toute la liste', () => {
    const full = Array.from({ length: MAX_EXUVIAE }, () => SHELL);

    expect(parse(full)).toEqual({ shells: full, problems: [] });
    expect(parse([...full, SHELL])).toEqual({
      shells: [],
      problems: ['trop d’exuvies (33, 32 au plus)'],
    });
  });

  it.each<[string, unknown, string]>([
    ['élément nul', null, 'doit être un objet'],
    ['élément liste', [], 'doit être un objet'],
    ['espèce sans mue', { ...SHELL, species: 'neon' }, 'espèce sans mue (« neon »)'],
    ['espèce inconnue', { ...SHELL, species: 'licorne' }, 'espèce sans mue (« licorne »)'],
    ['espèce absente', { ...SHELL, species: undefined }, 'espèce sans mue (absente)'],
    ['x hors de l’eau', { ...SHELL, x: WATER.maxX + 0.01 }, 'position hors de l’eau'],
    ['y hors de l’eau', { ...SHELL, y: WATER.maxY + 0.01 }, 'position hors de l’eau'],
    ['z hors de l’eau', { ...SHELL, z: WATER.minZ - 0.01 }, 'position hors de l’eau'],
    ['x texte', { ...SHELL, x: '0' }, 'position hors de l’eau'],
    ['y non fini', { ...SHELL, y: Number.NaN }, 'position hors de l’eau'],
    ['z absent', { ...SHELL, z: undefined }, 'position hors de l’eau'],
    ['cap texte', { ...SHELL, yaw: 'nord' }, 'cap invalide'],
    ['cap NaN', { ...SHELL, yaw: Number.NaN }, 'cap invalide'],
    ['cap infini', { ...SHELL, yaw: Number.POSITIVE_INFINITY }, 'cap invalide'],
    ['taille nulle', { ...SHELL, size: 0 }, 'taille hors de ]0, 1]'],
    ['taille trop grande', { ...SHELL, size: 1.001 }, 'taille hors de ]0, 1]'],
    ['temps négatif', { ...SHELL, time: -1 }, 'temps de mue invalide'],
    ['temps infini', { ...SHELL, time: Number.POSITIVE_INFINITY }, 'temps de mue invalide'],
  ])('%s : exuvie écartée, problème cité avec son rang', (_, item, problem) => {
    expect(parse([SHELL, item, SHELL])).toEqual({
      shells: [SHELL, SHELL],
      problems: [`exuvie 1 : ${problem}`],
    });
  });

  it('les bornes sont acceptées : bords de l’eau, plus petite et plus grande taille, temps nul', () => {
    const corners: Exuvia[] = [
      { ...SHELL, x: WATER.minX, y: WATER.minY, z: WATER.minZ, size: Number.MIN_VALUE, time: 0 },
      { ...SHELL, x: WATER.maxX, y: WATER.maxY, z: WATER.maxZ, size: 1, yaw: -10 },
    ];

    expect(parse(corners)).toEqual({ shells: corners, problems: [] });
  });

  it('plusieurs champs invalides : seul le premier est cité, dans l’ordre des règles', () => {
    const { problems } = parse([
      { ...SHELL, size: 2, yaw: null, time: -1 },
      { ...SHELL, species: 3, x: 99 },
    ]);

    expect(problems).toEqual(['exuvie 0 : cap invalide', 'exuvie 1 : espèce sans mue (3)']);
  });
});
