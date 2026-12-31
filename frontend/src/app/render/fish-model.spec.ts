import { Color } from 'three';

import {
  AXOLOTL,
  CORYDORA,
  GRENOUILLE,
  GUPPY,
  KOI,
  NEON,
  SILHOUETTE_IDS,
  SPECIES,
  speciesVariants,
} from '../sim/species';
import {
  AXOLOTL_FISH,
  buildVoxelMesh,
  CLOWN_FISH,
  CORYDORA_FISH,
  FROG_FISH,
  GUPPY_FEMALE_FISH,
  GUPPY_MALE_FISH,
  KOI_FISH,
  modelBodyLength,
  SILHOUETTES,
  SLENDER_FISH,
  SPOT_COLOR,
  SPOT_MIN_CONTRAST,
  spotContrasts,
  SURGEON_FISH,
  UNSPOTTED_RANK,
  voxelSize,
  voxelSpotRank,
  type VoxelMeshData,
} from './fish-model';
import { createFishGeometry } from './fish-geometry';
import { ENVIRONMENT_IDS, environmentById } from '../sim/environment';
import {
  ENVIRONMENT_TONE_COLORS,
  ENVIRONMENT_TONE_NAMES,
  ENVIRONMENT_NIGHT_TONE_NAMES,
  ENVIRONMENT_TONES,
  EXTENDED_PALETTE_COLORS,
  PALETTE,
  PALETTE_COLORS,
} from './palette';

const UNIT = { x: 1, y: 1, z: 1 };

describe('couleurs des espèces', () => {
  // Une couleur hors de la palette commune n'est admise que si c'est un ton d'environnement
  // (ADR 0039) déclaré par **chaque** environnement où l'espèce vit : partout où elle nage,
  // la passe palette le propose (poisson-clown, `clownOrange`, #150).
  it.each(Object.values(SPECIES))(
    '$name : toutes ses couleurs appartiennent à la palette (survivent à la quantification)',
    (def) => {
      const homes = ENVIRONMENT_IDS.map(environmentById).filter((env) =>
        env.species.includes(def.id),
      );
      const allowed = [
        ...PALETTE_COLORS,
        ...ENVIRONMENT_TONE_NAMES.filter(
          (name) =>
            // Un ton réservé à la nuit (#164) n'est pas proposé le jour : jamais une robe.
            !ENVIRONMENT_NIGHT_TONE_NAMES.includes(name) &&
            homes.length > 0 &&
            homes.every((env) => env.tones.includes(name)),
        ).map((name) => ENVIRONMENT_TONES[name]),
      ];
      for (const color of Object.values(def.colors)) {
        expect(allowed).toContain(color);
      }
      for (const variant of speciesVariants(def)) {
        for (const color of Object.values(variant.colors)) {
          expect(allowed).toContain(color);
        }
      }
    },
  );
});

describe('poisson-clown (#150)', () => {
  it('trois bandes blanches sur toute la hauteur du flanc, un liseré noir côté queue (#161)', () => {
    const flank = CLOWN_FISH.body[2];
    // Bandes = suites de `a` contiguës sur le flanc (queue → tête).
    const bands = [...flank.matchAll(/a+/g)].map((m) => ({
      start: m.index,
      end: m.index + m[0].length - 1,
    }));
    expect(bands).toHaveLength(3);
    // La bande du milieu (sous la dorsale) est la plus large.
    expect(bands[1].end - bands[1].start).toBeGreaterThan(bands[0].end - bands[0].start);
    for (const { start, end } of bands) {
      // Liseré noir côté queue, orange côté tête : la bande se détache du sable sans que le
      // noir double sa largeur.
      expect(flank[start - 1]).toBe('e');
      expect(flank[end + 1]).toBe('s');
      // La bande traverse le flanc : blanche dans chaque rangée où le corps est plein.
      for (let col = start; col <= end; col++) {
        for (const row of CLOWN_FISH.body) {
          expect(['a', '.']).toContain(row[col]);
        }
      }
    }
    // Vu de dessus, le dos garde au moins deux bandes.
    expect([...CLOWN_FISH.body[0].matchAll(/a/g)].length).toBeGreaterThanOrEqual(2);
    expect(SPECIES.clown.colors.accent).toBe('#f2ead8');
    expect(SPECIES.clown.colors.eye).toBe('#1c1c22');
  });

  it('noir minoritaire : moins de voxels noirs que de blancs, l’orange en tête (#161)', () => {
    const cells = CLOWN_FISH.body.join('');
    const count = (c: string): number => [...cells].filter((x) => x === c).length;
    const black = count('e');
    const white = count('a');
    const orange = count('s') + count('k') + count('b');
    expect(black).toBeLessThan(white);
    expect(orange).toBeGreaterThan(white);
  });

  it('clown agrandi pour la lisibilité, toujours plus petit que le chirurgien (#161)', () => {
    expect(SPECIES.clown.bodyLength).toBeGreaterThan(0.08);
    expect(SPECIES.clown.bodyLength).toBeLessThan(SPECIES.chirurgien.bodyLength);
    const clown = modelBodyLength(SPECIES.clown, CLOWN_FISH);
    expect(clown).toBeCloseTo(SPECIES.clown.bodyLength, 6);
  });

  it('orange du clown distinct des oranges et rouges de la palette commune (coraux compris)', () => {
    // Distance euclidienne en sRGB 8 bits.
    const rgb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const clown = rgb(SPECIES.clown.colors.stripe);
    for (const hex of PALETTE_COLORS) {
      const c = rgb(hex);
      expect(Math.hypot(c[0] - clown[0], c[1] - clown[1], c[2] - clown[2]), hex).toBeGreaterThan(
        40,
      );
    }
  });
});

describe('chirurgien bleu (#151)', () => {
  /** Distance euclidienne en sRGB 8 bits. */
  const distance = (a: string, b: string): number => {
    const rgb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const [p, q] = [rgb(a), rgb(b)];
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  };
  const blue = SPECIES.chirurgien.colors.stripe;

  it('bleu roi `chirurgienBleu`, ton du récif ; marque noire, caudale jaune', () => {
    expect(blue).toBe(ENVIRONMENT_TONES.chirurgienBleu);
    expect(SPECIES.chirurgien.colors.back).toBe(blue);
    expect(SPECIES.chirurgien.colors.belly).toBe(blue);
    expect(SPECIES.chirurgien.colors.accent).toBe(PALETTE.koiNoir);
    expect(SPECIES.chirurgien.colors.fin).toBe(PALETTE.poissonJaune);
    expect(SPECIES.chirurgien.silhouette).toBe('chirurgien');
    expect(SILHOUETTES.chirurgien).toBe(SURGEON_FISH);
  });

  it('distinct de l’eau du récif et du bleu des néons, de jour comme sous les tons de nuit', () => {
    // Mesures (sRGB 8 bits) : eauRecif ≈ 75, eauRecifClaire ≈ 97, neonBleu ≈ 124.
    expect(distance(blue, ENVIRONMENT_TONES.eauRecif)).toBeGreaterThan(60);
    expect(distance(blue, ENVIRONMENT_TONES.eauRecifClaire)).toBeGreaterThan(80);
    expect(distance(blue, PALETTE.neonBleu)).toBeGreaterThan(100);
    // Aucune couleur de la palette étendue (nuit, crépuscule) ni autre ton n'en est proche :
    // la passe ne peut pas le confondre avec elles.
    for (const hex of [...EXTENDED_PALETTE_COLORS, ...ENVIRONMENT_TONE_COLORS]) {
      // Sa propre version de nuit (#164) en est proche par construction.
      if (hex !== blue && hex !== ENVIRONMENT_TONES.chirurgienBleuNuit) {
        expect(distance(blue, hex), hex).toBeGreaterThan(60);
      }
    }
  });

  it('silhouette : hautes nageoires bleues, marque noire sur le haut du flanc, pédoncule jaune', () => {
    const body = SURGEON_FISH.body;
    const voxels = body.join('').replace(/\./g, '');
    // Nageoires dorsale (rangées du haut) et anale (rangées du bas) bleues : le corps est
    // plus haut que long d'un tiers au moins (7 rangées pour 14 colonnes, voxels de 0,75).
    expect(body[0]).toMatch(/^[.k]+$/);
    expect(body.at(-1)).toMatch(/^[.b]+$/);
    expect(body.length * 0.75).toBeGreaterThanOrEqual(body[0].length / 3);
    // Marque noire présente mais minoritaire (noir dominant sur les clowns, cf. #161).
    const black = [...voxels].filter((c) => c === 'a').length;
    expect(black).toBeGreaterThanOrEqual(8);
    expect(black / voxels.length).toBeLessThan(0.25);
    // Pédoncule et caudale jaunes : premières colonnes du flanc et toute la queue.
    for (const row of [2, 3, 4]) {
      expect(body[row].slice(0, 2)).toBe('ff');
    }
    expect(SURGEON_FISH.tail.join('').replace(/\./g, '')).toMatch(/^f+$/);
    // L'œil, noir, est à l'avant.
    expect(body.some((row) => row.endsWith('e'))).toBe(true);
  });

  it('caudale aussi haute que le corps, en croissant symétrique, attachée au pédoncule (#164)', () => {
    const { body, tail } = SURGEON_FISH;
    // Hauteur : c'est elle qui se voit quand le poisson nage vers la caméra.
    expect(tail).toHaveLength(body.length);
    // Symétrique de haut en bas ; croissant : lobes au bord libre, creux au milieu.
    expect([...tail].reverse()).toEqual(tail);
    const middle = (tail.length - 1) / 2;
    expect(tail[0]).toMatch(/^f/);
    expect(tail[middle]).toMatch(/^\./);
    // Aux rangées jaunes du pédoncule, la caudale touche le pivot (bord droit), sans trou.
    for (const row of [2, 3, 4]) {
      expect(body[row]).toMatch(/^f/);
      expect(tail[row]).toMatch(/f$/);
    }
  });
});

describe('silhouettes', () => {
  it('chaque silhouette déclarée a un gabarit', () => {
    expect(Object.keys(SILHOUETTES).sort()).toEqual([...SILHOUETTE_IDS].sort());
  });

  it.each(Object.entries(SILHOUETTES))('%s : corps et queue se construisent', (_id, template) => {
    expect(buildVoxelMesh(template.body, template.bodyDepth, NEON.colors, UNIT, 'center').quads)
      .toBeGreaterThan(0); // prettier-ignore
    expect(buildVoxelMesh(template.tail, template.tailDepth, NEON.colors, UNIT, 'right').quads)
      .toBeGreaterThan(0); // prettier-ignore
  });

  it('le guppy mâle a une caudale plus grande que celle de la femelle', () => {
    const cells = (rows: readonly string[]) => rows.join('').replaceAll('.', '').length;
    expect(cells(GUPPY_MALE_FISH.tail)).toBeGreaterThan(2 * cells(GUPPY_FEMALE_FISH.tail));
    // … et son corps est plus petit (moins de colonnes et d'échelle).
    expect(cells(GUPPY_MALE_FISH.body)).toBeLessThan(cells(GUPPY_FEMALE_FISH.body));
  });
});

describe('modèle du koï (#88)', () => {
  /** Rôle visible de dessus dans chaque colonne : la première case pleine en partant du haut. */
  const topRoles = (rows: readonly string[]) =>
    Array.from(rows[0], (_, col) => rows.map((r) => r[col]).find((c) => c !== '.') ?? '.');

  it('robe lisible de dessus : le dos alterne fond et taches sur toute la longueur', () => {
    const top = topRoles(KOI_FISH.body);
    expect(top).not.toContain('.');
    expect(top).not.toContain('e'); // pas d'œil vu de dessus
    // Au moins trois passages fond ↔ tache : un motif, pas un aplat.
    let changes = 0;
    for (let i = 1; i < top.length; i++) {
      changes += Number((top[i] === 'k') !== (top[i - 1] === 'k'));
    }
    expect(changes).toBeGreaterThanOrEqual(4);
    // Chaque robe montre de dessus au moins deux couleurs (sauf l'orenji, d'un orange uni).
    for (const variant of speciesVariants(KOI)) {
      const roles = { k: 'back', a: 'accent', s: 'stripe' } as const;
      const colors = new Set(top.map((c) => variant.colors[roles[c as keyof typeof roles]]));
      expect(colors.size).toBeGreaterThanOrEqual(variant.id === 'orenji' ? 1 : 2);
    }
  });

  it('effilé vu de dessus : pédoncule et museau plus étroits que le corps', () => {
    const depths = KOI_FISH.bodyColumnDepths!;
    expect(depths).toHaveLength(KOI_FISH.body[0].length);
    expect(depths[0]).toBeLessThan(KOI_FISH.bodyDepth);
    expect(depths.at(-1)).toBeLessThan(KOI_FISH.bodyDepth);
    expect(Math.max(...depths)).toBe(KOI_FISH.bodyDepth);
    // Le maillage effilé a moins de faces que le même gabarit extrudé uniformément.
    const size = voxelSize(KOI, KOI_FISH);
    const tapered = buildVoxelMesh(
      KOI_FISH.body,
      KOI_FISH.bodyDepth,
      KOI.colors,
      size,
      'center',
      depths,
    );
    const full = buildVoxelMesh(KOI_FISH.body, KOI_FISH.bodyDepth, KOI.colors, size, 'center');
    expect(tapered.quads).toBeGreaterThan(0);
    expect(tapered.positions.length).toBeLessThan(full.positions.length);
    // Largeur du pédoncule (sommets des deux premières colonnes, de 2 voxels sur 6) : ±1 voxel.
    let tailMaxZ = 0;
    const halfWidth = KOI_FISH.body[0].length / 2;
    for (let i = 0; i < tapered.positions.length; i += 3) {
      if (tapered.positions[i] <= (-halfWidth + 1) * size.x + 1e-9) {
        tailMaxZ = Math.max(tailMaxZ, Math.abs(tapered.positions[i + 2]));
      }
    }
    expect(tailMaxZ).toBeCloseTo(size.z, 9);
  });

  it('épaisseur par colonne : un voxel de 1 sur 3 donne 6 faces, centré', () => {
    const mesh = buildVoxelMesh(['k'], 3, NEON.colors, UNIT, 'center', [1]);
    expect(mesh.quads).toBe(6);
    const zs = Array.from(mesh.positions).filter((_, i) => i % 3 === 2);
    expect(Math.min(...zs)).toBeCloseTo(-0.5, 9);
    expect(Math.max(...zs)).toBeCloseTo(0.5, 9);
  });

  it('refuse une épaisseur de colonne invalide (longueur, borne, parité)', () => {
    const build = (depths: number[]) => () =>
      buildVoxelMesh(['kk'], 4, NEON.colors, UNIT, 'center', depths);
    expect(build([4])).toThrow(/columnDepths/);
    expect(build([4, 0])).toThrow(/colonne 1/);
    expect(build([4, 6])).toThrow(/colonne 1/);
    expect(build([4, 3])).toThrow(/colonne 1/);
    expect(build([4, 1.5])).toThrow(/colonne 1/);
    expect(build([2, 4])).not.toThrow();
  });
});

describe('modèle de l’axolotl (#130)', () => {
  const size = voxelSize(AXOLOTL, AXOLOTL_FISH);
  const mesh = buildVoxelMesh(
    AXOLOTL_FISH.body,
    AXOLOTL_FISH.bodyDepth,
    AXOLOTL.colors,
    size,
    'center',
    AXOLOTL_FISH.bodyColumnDepths,
    AXOLOTL_FISH.paired,
  );
  const bodyOnly = buildVoxelMesh(
    AXOLOTL_FISH.body,
    AXOLOTL_FISH.bodyDepth,
    AXOLOTL.colors,
    size,
    'center',
    AXOLOTL_FISH.bodyColumnDepths,
  );
  const extent = (data: { positions: Float32Array }, axis: 0 | 1 | 2) => {
    let min = Infinity;
    let max = -Infinity;
    for (let i = axis; i < data.positions.length; i += 3) {
      min = Math.min(min, data.positions[i]);
      max = Math.max(max, data.positions[i]);
    }
    return [min, max];
  };
  const gillColor = new Color(AXOLOTL.colors.accent);

  it('trois branchies de chaque côté de la tête, en rose soutenu', () => {
    // Trois branchies par côté, chacune d'une base (couche 0) et d'une pointe (couche 1).
    const gills = AXOLOTL_FISH.paired!.map(
      (layer) =>
        layer
          .join('')
          .split('')
          .filter((c) => c === 'a').length,
    );
    expect(gills).toEqual([3, 3]);
    // Branchies visibles des deux côtés : des sommets à la couleur des branchies en z > 0 et z < 0.
    let plus = 0;
    let minus = 0;
    for (let v = 0; v < mesh.colors.length / 3; v++) {
      const isGill =
        Math.abs(mesh.colors[3 * v] - gillColor.r) < 1e-6 &&
        Math.abs(mesh.colors[3 * v + 1] - gillColor.g) < 1e-6 &&
        Math.abs(mesh.colors[3 * v + 2] - gillColor.b) < 1e-6;
      if (isGill) {
        if (mesh.positions[3 * v + 2] > 0) plus++;
        else minus++;
      }
    }
    expect(plus).toBeGreaterThan(0);
    expect(plus).toBe(minus);
  });

  it('vu de dessus, branchies et pattes dépassent des flancs (plus large que le corps seul)', () => {
    const [bodyMin, bodyMax] = extent(bodyOnly, 2);
    const [min, max] = extent(mesh, 2);
    expect(max - min).toBeCloseTo(bodyMax - bodyMin + 4 * size.z, 6);
    expect(min).toBeCloseTo(-max, 6);
  });

  it('pattes au sol et branchies sous la surface : hauteur dans les marges de la marche', () => {
    const [minY, maxY] = extent(mesh, 1);
    expect(-minY).toBeLessThanOrEqual(AXOLOTL.walker!.clearance + 1e-6);
    expect(maxY).toBeLessThanOrEqual(AXOLOTL.walker!.surfaceMargin + 1e-6);
  });

  it('sans parties paires, le maillage du corps est celui d’avant (autres espèces inchangées)', () => {
    const koi = buildVoxelMesh(KOI_FISH.body, KOI_FISH.bodyDepth, KOI.colors, UNIT, 'center');
    const koiPaired = buildVoxelMesh(
      KOI_FISH.body,
      KOI_FISH.bodyDepth,
      KOI.colors,
      UNIT,
      'center',
      undefined,
      [],
    );
    expect(koiPaired).toEqual(koi);
    expect(mesh.quads).toBeGreaterThan(bodyOnly.quads);
    // Le corps est émis d'abord, à l'identique.
    expect(Array.from(mesh.positions.slice(0, bodyOnly.positions.length))).toEqual(
      Array.from(bodyOnly.positions),
    );
  });

  it('refuse une couche paire de mauvaises dimensions ou à caractère inconnu', () => {
    const build = (paired: string[][]) => () =>
      buildVoxelMesh(['ss', 'ss'], 2, AXOLOTL.colors, UNIT, 'center', undefined, paired);
    expect(build([['s.']])).toThrow();
    expect(build([['s..', '...']])).toThrow();
    expect(build([['x.', '..']])).toThrow();
    expect(build([['s.', '..']])).not.toThrow();
  });

  it('une partie paire n’émet pas sa face contre le corps', () => {
    // Un voxel de corps et un voxel pair de chaque côté : le corps garde ses 6 faces (maillage
    // du corps inchangé), chaque voxel pair n'en émet que 5.
    const data = buildVoxelMesh(['s'], 1, AXOLOTL.colors, UNIT, 'center', undefined, [['f']]);
    expect(data.quads).toBe(6 + 2 * 5);
  });
});

describe('modèle du corydora (#31)', () => {
  const rows = (t: { body: readonly string[] }) => t.body.length;
  const columns = (t: { body: readonly string[] }) => t.body[0].length;

  it('silhouette trapue : plus haute par rapport à sa longueur que le néon et le guppy', () => {
    const ratio = (t: { body: readonly string[] }) => rows(t) / columns(t);
    for (const other of [SLENDER_FISH, GUPPY_FEMALE_FISH, GUPPY_MALE_FISH]) {
      expect(ratio(CORYDORA_FISH)).toBeGreaterThan(ratio(other));
      expect(CORYDORA_FISH.bodyDepth).toBeGreaterThan(other.bodyDepth);
    }
  });

  it('ventre plat : la dernière rangée couvre presque toute la longueur', () => {
    const last = CORYDORA_FISH.body[CORYDORA_FISH.body.length - 1];
    expect(last.replaceAll('.', '').length).toBeGreaterThanOrEqual(columns(CORYDORA_FISH) - 1);
  });

  it('modèle de la longueur du corps de l’espèce', () => {
    const geometry = createFishGeometry(CORYDORA, 'body', speciesVariants(CORYDORA)[0]);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    expect(box.max.x - box.min.x).toBeCloseTo(CORYDORA.bodyLength, 6);
  });
});

describe('modèle du guppy', () => {
  const [male, female] = speciesVariants(GUPPY);
  const width = (geometry: ReturnType<typeof createFishGeometry>) => {
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    return box.max.x - box.min.x;
  };

  it('la longueur du corps suit bodyLength × échelle', () => {
    expect(width(createFishGeometry(GUPPY, 'body', female))).toBeCloseTo(GUPPY.bodyLength, 6);
    expect(width(createFishGeometry(GUPPY, 'body', male))).toBeCloseTo(
      GUPPY.bodyLength * male.scale,
      6, // positions en Float32
    );
    expect(modelBodyLength(GUPPY, GUPPY_MALE_FISH, male.scale)).toBeCloseTo(
      GUPPY.bodyLength * male.scale,
      12,
    );
  });

  it('les couleurs des sommets sont celles de l’apparence', () => {
    const geometry = createFishGeometry(GUPPY, 'tail', male);
    const colors = geometry.getAttribute('color');
    // Caudale du mâle : orange (fin) et rose (accent) seulement.
    const distinct = new Set<string>();
    for (let i = 0; i < colors.count; i++) {
      distinct.add(
        [colors.getX(i), colors.getY(i), colors.getZ(i)].map((c) => c.toFixed(4)).join(),
      );
    }
    expect(distinct.size).toBe(2);
  });

  it('sans apparence précisée : celle par défaut de l’espèce', () => {
    expect(width(createFishGeometry(GUPPY, 'body'))).toBeCloseTo(GUPPY.bodyLength, 6);
  });
});

describe('buildVoxelMesh', () => {
  it('un voxel isolé : 6 faces, 36 sommets', () => {
    const data = buildVoxelMesh(['s'], 1, NEON.colors, UNIT, 'center');
    expect(data.quads).toBe(6);
    expect(data.positions.length).toBe(36 * 3);
    expect(data.normals.length).toBe(36 * 3);
    expect(data.colors.length).toBe(36 * 3);
  });

  it('deux voxels voisins : la face commune n’est pas émise (10 faces)', () => {
    expect(buildVoxelMesh(['ss'], 1, NEON.colors, UNIT, 'center').quads).toBe(10);
    expect(buildVoxelMesh(['s', 's'], 1, NEON.colors, UNIT, 'center').quads).toBe(10);
    expect(buildVoxelMesh(['s'], 2, NEON.colors, UNIT, 'center').quads).toBe(10);
  });

  it('les cases vides n’émettent rien', () => {
    expect(buildVoxelMesh(['..'], 1, NEON.colors, UNIT, 'center').quads).toBe(0);
  });

  it('ancrage centré : boîte englobante symétrique', () => {
    const { positions } = buildVoxelMesh(['ss', 'ss'], 2, NEON.colors, UNIT, 'center');
    const xs = positions.filter((_, i) => i % 3 === 0);
    const ys = positions.filter((_, i) => i % 3 === 1);
    const zs = positions.filter((_, i) => i % 3 === 2);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([-1, 1]);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([-1, 1]);
    expect([Math.min(...zs), Math.max(...zs)]).toEqual([-1, 1]);
  });

  it('ancrage à droite : le bord droit est en x = 0 (pivot de la queue)', () => {
    const { positions } = buildVoxelMesh(['ff'], 1, NEON.colors, UNIT, 'right');
    const xs = positions.filter((_, i) => i % 3 === 0);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([-2, 0]);
  });

  it('normales unitaires, faces orientées vers l’extérieur', () => {
    const { positions, normals } = buildVoxelMesh(['s'], 1, NEON.colors, UNIT, 'center');
    for (let t = 0; t < positions.length; t += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.slice(t, t + 9);
      const ux = bx - ax, uy = by - ay, uz = bz - az; // prettier-ignore
      const vx = cx - ax, vy = cy - ay, vz = cz - az; // prettier-ignore
      const cross = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const n = [normals[t], normals[t + 1], normals[t + 2]];
      expect(cross[0] * n[0] + cross[1] * n[1] + cross[2] * n[2]).toBeGreaterThan(0);
      expect(Math.hypot(n[0], n[1], n[2])).toBe(1);
    }
  });

  it('refuse un caractère sans rôle, des rangées inégales, un gabarit vide, une épaisseur nulle', () => {
    expect(() => buildVoxelMesh(['x'], 1, NEON.colors, UNIT, 'center')).toThrow(/rôle/);
    expect(() => buildVoxelMesh(['ss', 's'], 1, NEON.colors, UNIT, 'center')).toThrow();
    expect(() => buildVoxelMesh([], 1, NEON.colors, UNIT, 'center')).toThrow();
    expect(() => buildVoxelMesh(['s'], 0, NEON.colors, UNIT, 'center')).toThrow();
  });
});

describe('modèle du néon', () => {
  it('la longueur du corps du modèle est celle de la définition', () => {
    expect(modelBodyLength(NEON)).toBeCloseTo(NEON.bodyLength, 12);
    expect(voxelSize(NEON).x).toBeCloseTo(NEON.bodyLength / SLENDER_FISH.body[0].length, 12);
  });

  it('géométries du corps et de la queue : attributs position, normale et couleur', () => {
    for (const part of ['body', 'tail'] as const) {
      const geometry = createFishGeometry(NEON, part);
      expect(geometry.getAttribute('position').count).toBeGreaterThan(0);
      expect(geometry.getAttribute('normal').count).toBe(geometry.getAttribute('position').count);
      expect(geometry.getAttribute('color').count).toBe(geometry.getAttribute('position').count);
      geometry.dispose();
    }
  });

  it('le corps tient dans sa longueur et la queue reste derrière le pivot', () => {
    const body = createFishGeometry(NEON, 'body');
    body.computeBoundingBox();
    expect(body.boundingBox!.max.x).toBeCloseTo(NEON.bodyLength / 2, 6);
    expect(body.boundingBox!.min.x).toBeCloseTo(-NEON.bodyLength / 2, 6);
    const tail = createFishGeometry(NEON, 'tail');
    tail.computeBoundingBox();
    expect(tail.boundingBox!.max.x).toBeCloseTo(0, 6);
    expect(tail.boundingBox!.min.x).toBeLessThan(0);
    body.dispose();
    tail.dispose();
  });
});

describe('rang de taché des voxels (points blancs, #366)', () => {
  it('dans [0, 1), déterministe, et varié d’un voxel à l’autre', () => {
    const ranks: number[] = [];
    for (let col = -2; col < 20; col++) {
      for (let row = 0; row < 8; row++) {
        for (let layer = -1; layer < 6; layer++) {
          const rank = voxelSpotRank(col, row, layer);
          expect(rank).toBeGreaterThanOrEqual(0);
          expect(rank).toBeLessThan(1);
          expect(voxelSpotRank(col, row, layer)).toBe(rank);
          ranks.push(rank);
        }
      }
    }
    // Répartition grossièrement uniforme : environ 30 % sous 0,3.
    const share = ranks.filter((r) => r < 0.3).length / ranks.length;
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.4);
  });

  it('un même rang pour les sommets d’un même voxel (faces entières blanchies)', () => {
    const mesh = buildVoxelMesh(
      SLENDER_FISH.body,
      SLENDER_FISH.bodyDepth,
      NEON.colors,
      UNIT,
      'center',
    );
    expect(mesh.spots.length).toBe(mesh.positions.length / 3);
    // Chaque face (6 sommets, deux triangles) a un seul rang.
    const perFace = mesh.spots.length / mesh.quads;
    for (let q = 0; q < mesh.quads; q++) {
      const face = mesh.spots.slice(q * perFace, (q + 1) * perFace);
      expect(new Set(face).size).toBe(1);
    }
    expect(new Set(mesh.spots).size).toBeGreaterThan(5);
  });
});

describe('points blancs réservés aux voxels où ils se voient (#370)', () => {
  it('contraste : la couleur du point et ses voisines pâles exclues, les couleurs vives gardées', () => {
    expect(SPOT_COLOR).toBe(PALETTE.koiBlanc);
    // Ventre du néon (le blanc cassé lui-même), nageoires menthe, crème : pas de point.
    for (const pale of [PALETTE.koiBlanc, '#a8e6cf', '#e3cf9e', '#ffffff']) {
      expect(spotContrasts(pale), pale).toBe(false);
    }
    // Bleu et rouge du néon, orange du guppy, gris, sable (distance 104) : points visibles.
    for (const vivid of ['#3fa9f5', '#e63946', '#f08a2c', '#45423e', '#c9b38a', '#000000']) {
      expect(spotContrasts(vivid), vivid).toBe(true);
    }
    // Seuil inclus : une couleur à exactement SPOT_MIN_CONTRAST du blanc cassé (#f2ead8) sur
    // la composante bleue (0xd8 − 100 = 0x74) porte des points ; une unité de moins, non.
    expect(spotContrasts('#f2ea74')).toBe(true);
    expect(spotContrasts('#f2ea75')).toBe(false);
    expect(SPOT_MIN_CONTRAST).toBe(100);
  });

  it('néon : ventre et nageoires jamais tachés, bande et dos tachés selon leur rang', () => {
    const body = buildVoxelMesh(
      SLENDER_FISH.body,
      SLENDER_FISH.bodyDepth,
      NEON.colors,
      UNIT,
      'center',
    );
    const belly = new Color(NEON.colors.belly);
    let pale = 0;
    let vivid = 0;
    for (let v = 0; v < body.spots.length; v++) {
      // Couleurs stockées en Float32 : comparer aux composantes arrondies de même.
      const isBelly =
        body.colors[v * 3] === Math.fround(belly.r) &&
        body.colors[v * 3 + 1] === Math.fround(belly.g) &&
        body.colors[v * 3 + 2] === Math.fround(belly.b);
      if (isBelly) {
        expect(body.spots[v]).toBe(UNSPOTTED_RANK);
        pale++;
      } else {
        expect(body.spots[v]).toBeGreaterThanOrEqual(0);
        expect(body.spots[v]).toBeLessThan(1);
        vivid++;
      }
    }
    expect(pale).toBeGreaterThan(0);
    expect(vivid).toBeGreaterThan(pale);
    // Caudale menthe (#a8e6cf) : aucun voxel taché.
    const tail = buildVoxelMesh(
      SLENDER_FISH.tail,
      SLENDER_FISH.tailDepth,
      NEON.colors,
      UNIT,
      'right',
    );
    expect(new Set(tail.spots)).toEqual(new Set([UNSPOTTED_RANK]));
  });

  it('rang des voxels pâles hors d’atteinte : au-dessus de toute part tachée (≤ 1)', () => {
    expect(UNSPOTTED_RANK).toBeGreaterThanOrEqual(1);
  });
});

describe('modèle du sonneur oriental (#468)', () => {
  it('le ventre rouge remonte sur le bas des flancs, taché de noir, au-dessus de la rangée du ventre', () => {
    const rows = FROG_FISH.body;
    const flank = rows[rows.length - 2];
    // Rangée juste au-dessus du ventre : à fleur d'eau quand le sonneur flotte (vue de face).
    expect([...flank].filter((c) => c === 'b').length).toBeGreaterThanOrEqual(4);
    expect(flank).toContain('a');
    expect(GRENOUILLE.colors.belly).toBe('#d94a3a');
    expect(GRENOUILLE.colors.accent).toBe('#1c1c22');
  });

  it('taille adulte réelle : 6 cm', () => {
    expect(GRENOUILLE.bodyLength).toBe(0.06);
    expect(modelBodyLength(GRENOUILLE, FROG_FISH)).toBeCloseTo(0.06, 9);
  });
});

describe('buildVoxelMesh (caractérisation, #698)', () => {
  /** Empreinte FNV-1a 32 bits des octets des tampons d'un maillage. */
  function meshHash(data: VoxelMeshData): number {
    let hash = 0x811c9dc5;
    for (const array of [data.positions, data.normals, data.colors, data.spots, data.frays]) {
      const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
      for (const byte of bytes) {
        hash ^= byte;
        hash = Math.imul(hash, 0x01000193);
      }
    }
    return (hash ^ data.quads) >>> 0;
  }

  /**
   * Empreintes relevées avant le découpage de `buildVoxelMesh` (cycle 260) ; gobie, gramma,
   * crevette et blennie relevées au cycle 569, quand leurs gabarits ont été redessinés (#424) ;
   * caudale du chirurgien relevée au cycle 590 (#164).
   */
  const HASHES: Readonly<Record<string, readonly [number, number]>> = {
    fuseau: [2291985801, 173967005],
    'guppy-male': [2259671733, 1984923827],
    'guppy-femelle': [2061565523, 512644555],
    corydora: [2826748069, 1634369283],
    koi: [1231215791, 3355820661],
    axolotl: [2405374683, 2437424777],
    grenouille: [3634429785, 1328884979],
    triton: [1518219955, 4017862293],
    clown: [3181930785, 1782721199],
    chirurgien: [151192849, 598281311],
    rasbora: [1873779633, 173967005],
    tetra: [2761400497, 512644555],
    kuhli: [95473417, 2312317375],
    gourami: [3853902775, 2671208615],
    platy: [3992172779, 2866739035],
    danio: [122700491, 2467897003],
    ancistrus: [3353071977, 173967005],
    otocinclus: [3836052733, 2575525569],
    braise: [45707149, 512644555],
    molly: [4214135083, 2559963643],
    miel: [1114572177, 2671208615],
    chromis: [1505023467, 726885821],
    gobie: [1912990153, 423820939],
    gramma: [3627464521, 2671208615],
    crevette: [681127913, 3259717617],
    blennie: [2424827417, 476463913],
    xipho: [2816878209, 1287989783],
    cerise: [1509765299, 173967005],
    neritine: [3431558567, 2235164533],
    rouge: [1930561911, 2316556299],
    nuage: [3979259849, 2858581103],
  };

  it.each(SILHOUETTE_IDS)('même maillage, corps et queue : %s', (id) => {
    const template = SILHOUETTES[id];
    const size = { x: 0.01, y: 0.0075, z: 0.007 };
    const colors = NEON.colors;
    const body = buildVoxelMesh(
      template.body,
      template.bodyDepth,
      colors,
      size,
      'center',
      template.bodyColumnDepths,
      template.paired,
    );
    const tail = buildVoxelMesh(template.tail, template.tailDepth, colors, size, 'right');
    expect([meshHash(body), meshHash(tail)]).toEqual(HASHES[id]);
  });
});
