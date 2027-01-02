/**
 * Nombre de blocs gardés en mémoire : bien plus que les blocs présents dans une pièce pleine.
 * Au-delà, le cache repart de zéro (les permutations sont recalculées, identiques).
 */
export const MAX_CACHED_BLOCKS = 1024;

/** Permutations par (nombre d'apparences, graine), puis par numéro de bloc. */
const PERMUTATIONS = new Map<number, Map<number, readonly number[]>>();
let cachedBlocks = 0;

/**
 * Permutation de `[0, count)` propre au bloc `block` et à la graine `seed` (entier 32 bits non
 * signé) : ordre des apparences dans un groupe de `count` individus (ADR 0027). Calculée une
 * fois puis gardée en cache (#99) : le rendu la lit pour chaque poisson et chaque couche, à
 * chaque image, sans rien allouer.
 */
export function variantPermutation(seed: number, block: number, count: number): readonly number[] {
  // Clé sans collision : la graine tient sur 32 bits.
  const key = count * 2 ** 32 + seed;
  const known = PERMUTATIONS.get(key)?.get(block);
  if (known !== undefined) {
    return known;
  }
  if (cachedBlocks >= MAX_CACHED_BLOCKS) {
    PERMUTATIONS.clear();
    cachedBlocks = 0;
  }
  const permutation = shuffledBlock(seed, block, count);
  let blocks = PERMUTATIONS.get(key);
  if (blocks === undefined) {
    blocks = new Map();
    PERMUTATIONS.set(key, blocks);
  }
  blocks.set(block, permutation);
  cachedBlocks++;
  return permutation;
}

/**
 * Mélange de Fisher-Yates piloté par un hachage entier (variante de « lowbias32 ») de la
 * graine, du bloc et du rang, indépendant du générateur des entités.
 */
function shuffledBlock(seed: number, block: number, count: number): readonly number[] {
  const permutation = Array.from({ length: count }, (_, i) => i);
  let h = hash32(seed ^ hash32(block + 0x9e3779b9));
  for (let i = count - 1; i > 0; i--) {
    h = hash32(h + i);
    const j = h % (i + 1);
    const tmp = permutation[i];
    permutation[i] = permutation[j];
    permutation[j] = tmp;
  }
  return permutation;
}

/** Hachage entier 32 bits non signé (mélange de bits, sans état). */
function hash32(value: number): number {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}
