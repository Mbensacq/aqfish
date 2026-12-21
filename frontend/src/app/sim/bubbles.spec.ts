// @vitest-environment node
import { createPrng, deriveSeed, MAX_SEED } from '../core/random/prng';
import {
  BUBBLE_EMIT_PERIOD,
  BUBBLE_LARGE_RATIO,
  BUBBLE_MAX_DRIFT,
  BUBBLE_MAX_JITTER,
  BUBBLE_MAX_LIFETIME,
  BUBBLE_MAX_SPEED,
  BUBBLE_MAX_SPREAD,
  BUBBLE_MAX_WOBBLE,
  BUBBLE_MAX_WOBBLE_RATE,
  BUBBLE_MIN_SPEED,
  BUBBLE_MIN_WOBBLE,
  BUBBLE_MIN_WOBBLE_RATE,
  BUBBLE_START_Y,
  BUBBLE_STREAM,
  bubblePosition,
  bubbleSourceFor,
  bubbleTraits,
  createBubbleBuffer,
  DEFAULT_BUBBLE_SOURCE,
  fillBubbles,
  MAX_BUBBLES,
  type BubbleBuffer,
  type BubbleTraits,
} from './bubbles';
import { MAX_TANK, waterVolume, type TankDimensions } from './tank';
import { CURRENT_SPEEDS } from './water-current';
import { advance, createDefaultWorld, worldBubbles } from './world';

const WATER = waterVolume();

function traits(seed: number, index: number): BubbleTraits {
  return bubbleTraits(seed, index, {
    speed: 0,
    wobble: 0,
    wobbleRate: 0,
    driftX: 0,
    driftZ: 0,
    jitterX: 0,
    jitterZ: 0,
    size: 1,
  });
}

function snapshot(buffer: BubbleBuffer): number[] {
  return Array.from(buffer.positions.subarray(0, buffer.count * 3));
}

describe('bulles : paramètres tirés', () => {
  it('même graine et même numéro ⇒ mêmes paramètres ; numéros voisins ⇒ différents', () => {
    expect(traits(42, 7)).toEqual(traits(42, 7));
    expect(traits(42, 7)).not.toEqual(traits(42, 8));
    expect(traits(42, 7)).not.toEqual(traits(43, 7));
  });

  it('restent dans leurs intervalles, sur toutes les graines extrêmes', () => {
    let large = 0;
    const n = 2000;
    for (const seed of [0, 1, 42, MAX_SEED]) {
      for (let k = 0; k < n / 4; k++) {
        const t = traits(seed, k);
        expect(t.speed).toBeGreaterThanOrEqual(BUBBLE_MIN_SPEED);
        expect(t.speed).toBeLessThan(BUBBLE_MAX_SPEED);
        expect([1, 2]).toContain(t.size);
        large += t.size === 2 ? 1 : 0;
      }
    }
    // Environ 30 % de grosses bulles.
    expect(large / n).toBeGreaterThan(BUBBLE_LARGE_RATIO - 0.05);
    expect(large / n).toBeLessThan(BUBBLE_LARGE_RATIO + 0.05);
  });

  it('refuse un numéro ou une graine invalides', () => {
    expect(() => traits(42, -1)).toThrow(RangeError);
    expect(() => traits(42, 0.5)).toThrow(RangeError);
    expect(() => traits(-1, 0)).toThrow(RangeError);
  });
});

describe('bulles : trajectoire', () => {
  it('naît exactement sur le point d’émission, puis monte à vitesse constante', () => {
    const t = traits(42, 3);
    const p = bubblePosition(t, 0, DEFAULT_BUBBLE_SOURCE, { x: 0, y: 0, z: 0 });
    expect(p).toEqual({
      x: DEFAULT_BUBBLE_SOURCE.x + t.jitterX,
      y: BUBBLE_START_Y,
      z: DEFAULT_BUBBLE_SOURCE.z + t.jitterZ,
    });
    const q = bubblePosition(t, 2, DEFAULT_BUBBLE_SOURCE, { x: 0, y: 0, z: 0 });
    expect(q.y).toBe(BUBBLE_START_Y + t.speed * 2);
  });

  it('zigzague : l’écart selon X change de signe au cours de la montée', () => {
    const t = traits(42, 5);
    const center = (age: number) => DEFAULT_BUBBLE_SOURCE.x + t.jitterX + t.driftX * age;
    const signs = new Set<number>();
    for (let age = 0.05; age < 2; age += 0.05) {
      const p = bubblePosition(t, age, DEFAULT_BUBBLE_SOURCE, { x: 0, y: 0, z: 0 });
      signs.add(Math.sign(p.x - center(age)));
    }
    expect(signs).toEqual(new Set([-1, 1]));
  });

  it('reste à moins de BUBBLE_MAX_SPREAD de la verticale du diffuseur, et dans l’eau', () => {
    const buffer = createBubbleBuffer();
    for (const seed of [0, 42, MAX_SEED]) {
      for (let time = 0; time < 30; time += 0.37) {
        fillBubbles(seed, time, buffer);
        for (let i = 0; i < buffer.count; i++) {
          const [x, y, z] = buffer.positions.subarray(3 * i, 3 * i + 3);
          expect(Math.abs(x - DEFAULT_BUBBLE_SOURCE.x)).toBeLessThanOrEqual(BUBBLE_MAX_SPREAD);
          expect(Math.abs(z - DEFAULT_BUBBLE_SOURCE.z)).toBeLessThanOrEqual(BUBBLE_MAX_SPREAD);
          expect(y).toBeGreaterThanOrEqual(BUBBLE_START_Y);
          expect(y).toBeLessThan(WATER.maxY);
        }
      }
    }
    // L'écart reste discret : moins de 5 cm.
    expect(BUBBLE_MAX_SPREAD).toBeLessThan(0.05);
  });
});

describe('bulles : émission et fin à la surface', () => {
  it('t = 0 : une seule bulle, sur le diffuseur', () => {
    const buffer = createBubbleBuffer();
    expect(fillBubbles(42, 0, buffer)).toBe(1);
    const t = traits(42, 0);
    expect(snapshot(buffer)).toEqual([
      DEFAULT_BUBBLE_SOURCE.x + t.jitterX,
      BUBBLE_START_Y,
      DEFAULT_BUBBLE_SOURCE.z + t.jitterZ,
    ]);
    expect(buffer.sizes[0]).toBe(t.size);
  });

  it('cadence fixe : une bulle de plus à chaque période tant qu’aucune n’a éclaté', () => {
    const buffer = createBubbleBuffer();
    for (let k = 0; k < 10; k++) {
      // Juste avant et juste à la k-ième émission (temps exact, puis juste en dessous).
      expect(fillBubbles(42, k * BUBBLE_EMIT_PERIOD, buffer)).toBe(k + 1);
      if (k > 0) {
        expect(fillBubbles(42, k * BUBBLE_EMIT_PERIOD - 1e-6, buffer)).toBe(k);
      }
    }
  });

  it('valeurs exactes à t = 1 s : 5 bulles, de la plus ancienne à la plus récente', () => {
    const buffer = createBubbleBuffer();
    expect(fillBubbles(42, 1, buffer)).toBe(5);
    for (let k = 0; k < 5; k++) {
      const t = traits(42, k);
      const age = 1 - k * BUBBLE_EMIT_PERIOD;
      const p = bubblePosition(t, age, DEFAULT_BUBBLE_SOURCE, { x: 0, y: 0, z: 0 });
      expect(Array.from(buffer.positions.subarray(3 * k, 3 * k + 3))).toEqual([p.x, p.y, p.z]);
      expect(buffer.sizes[k]).toBe(t.size);
    }
  });

  it('une bulle disparaît dès qu’elle atteint la surface', () => {
    const t = traits(42, 0);
    const lifetime = (WATER.maxY - BUBBLE_START_Y) / t.speed;
    const buffer = createBubbleBuffer();
    fillBubbles(42, lifetime - 1e-3, buffer);
    // La bulle 0 est la plus ancienne : en tête de liste, juste sous la surface.
    expect(buffer.positions[1]).toBeLessThan(WATER.maxY);
    expect(buffer.positions[1]).toBeGreaterThan(WATER.maxY - 0.001);
    const before = buffer.count;
    fillBubbles(42, lifetime + 1e-3, buffer);
    const alive = Array.from({ length: buffer.count }, (_, i) => buffer.positions[3 * i + 1]);
    expect(alive.every((y) => y < WATER.maxY)).toBe(true);
    // Une bulle de plus éclatée au moins, une de plus émise au plus.
    expect(buffer.count).toBeLessThanOrEqual(before);
  });

  it('régime établi : le nombre de bulles reste borné par MAX_BUBBLES, sur toutes les graines', () => {
    // Tampon dimensionné pour le plus haut des bacs réglables (#171), donc au moins celui du
    // bac par défaut.
    expect(MAX_BUBBLES).toBe(
      Math.floor(
        (waterVolume(MAX_TANK).maxY - BUBBLE_START_Y) / BUBBLE_MIN_SPEED / BUBBLE_EMIT_PERIOD,
      ) + 1,
    );
    expect(MAX_BUBBLES).toBeGreaterThanOrEqual(
      Math.floor(BUBBLE_MAX_LIFETIME / BUBBLE_EMIT_PERIOD) + 1,
    );
    expect(MAX_BUBBLES).toBeLessThanOrEqual(32);
    const buffer = createBubbleBuffer(MAX_BUBBLES + 10);
    let maxSeen = 0;
    for (const seed of [0, 1, 42, MAX_SEED]) {
      for (let time = 0; time < 120; time += 0.1) {
        maxSeen = Math.max(maxSeen, fillBubbles(seed, time, buffer));
      }
    }
    expect(maxSeen).toBeLessThanOrEqual(MAX_BUBBLES);
    // Débit moyen ÷ vitesse moyenne : une douzaine de bulles en même temps.
    expect(maxSeen).toBeGreaterThanOrEqual(10);
  });

  it('écrit en place dans le tampon fourni, sans le réallouer', () => {
    const buffer = createBubbleBuffer();
    const { positions, sizes } = buffer;
    for (let time = 0; time < 20; time += 0.5) {
      fillBubbles(7, time, buffer);
    }
    expect(buffer.positions).toBe(positions);
    expect(buffer.sizes).toBe(sizes);
    expect(positions.length).toBe(MAX_BUBBLES * 3);
  });

  it('tampon trop petit : tronqué à sa capacité, sans écrire au-delà', () => {
    const buffer = createBubbleBuffer(2);
    expect(fillBubbles(42, 10, buffer)).toBe(2);
    expect(createBubbleBuffer(0).sizes.length).toBe(0);
    expect(fillBubbles(42, 10, createBubbleBuffer(0))).toBe(0);
    expect(() => createBubbleBuffer(-1)).toThrow(RangeError);
    expect(() => createBubbleBuffer(1.5)).toThrow(RangeError);
  });

  it('même graine et même temps ⇒ mêmes bulles ; autre graine ⇒ autres bulles', () => {
    const a = createBubbleBuffer();
    const b = createBubbleBuffer();
    fillBubbles(42, 12.3, a);
    fillBubbles(42, 12.3, b);
    expect(snapshot(a)).toEqual(snapshot(b));
    fillBubbles(43, 12.3, b);
    expect(snapshot(a)).not.toEqual(snapshot(b));
  });

  it('autre diffuseur : même nuage translaté', () => {
    const a = createBubbleBuffer();
    const b = createBubbleBuffer();
    fillBubbles(42, 9, a);
    fillBubbles(42, 9, b, {
      source: { x: DEFAULT_BUBBLE_SOURCE.x + 0.1, z: DEFAULT_BUBBLE_SOURCE.z },
    });
    expect(b.count).toBe(a.count);
    for (let i = 0; i < a.count; i++) {
      expect(b.positions[3 * i]).toBeCloseTo(a.positions[3 * i] + 0.1, 12);
      expect(b.positions[3 * i + 1]).toBe(a.positions[3 * i + 1]);
    }
  });

  it('eau plus basse que le diffuseur : aucune bulle', () => {
    const buffer = createBubbleBuffer();
    const shallow = { ...WATER, maxY: BUBBLE_START_Y };
    expect(fillBubbles(42, 5, buffer, { source: DEFAULT_BUBBLE_SOURCE, water: shallow })).toBe(0);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])('refuse le temps %s', (time) => {
    expect(() => fillBubbles(42, time, createBubbleBuffer())).toThrow(RangeError);
  });

  it('refuse un temps au-delà du dernier numéro de bulle, accepte un temps très long', () => {
    const buffer = createBubbleBuffer();
    expect(fillBubbles(42, 30 * 24 * 3600, buffer)).toBeGreaterThan(0);
    expect(() => fillBubbles(42, (MAX_SEED + 2) * BUBBLE_EMIT_PERIOD, buffer)).toThrow(RangeError);
  });
});

describe('bulles du monde', () => {
  it('dépendent du temps du monde, pas du chemin suivi : 600 pas d’un coup ou en 3 fois', () => {
    const world = createDefaultWorld(42);
    const direct = advance(world, 600);
    const stepped = advance(advance(advance(world, 200), 150), 250);
    const a = createBubbleBuffer();
    const b = createBubbleBuffer();
    worldBubbles(direct, a);
    worldBubbles(stepped, b);
    expect(a.count).toBeGreaterThan(0);
    expect(snapshot(a)).toEqual(snapshot(b));
  }, 30_000);

  it('ne changent pas les poissons : le monde est le même avec ou sans lecture des bulles', () => {
    const buffer = createBubbleBuffer();
    const read = createDefaultWorld(42);
    let w = read;
    for (let i = 0; i < 5; i++) {
      w = advance(w, 60);
      worldBubbles(w, buffer);
    }
    expect(w).toEqual(advance(createDefaultWorld(42), 300));
  });
});

describe('bulles emportées par le courant (issue #473)', () => {
  // Petit bac haut : la bulle la plus lente vit ~7,3 s et dérive de ~0,51 m au courant fort,
  // alors que le diffuseur n'est qu'à 0,42 m de la vitre aval.
  const SMALL_TALL: TankDimensions = { width: 0.6, height: 0.9, depth: 0.5 };
  const water = waterVolume(SMALL_TALL);
  const source = bubbleSourceFor(SMALL_TALL);
  const speed = CURRENT_SPEEDS.fort;

  it('aucune bulle ne sort de l’eau sur toute sa vie, courant fort, dans 8 directions', () => {
    const buffer = createBubbleBuffer();
    let touched = 0;
    const outside: string[] = [];
    for (const seed of [0, 42, MAX_SEED]) {
      for (let d = 0; d < 8; d++) {
        const angle = (d * Math.PI) / 4;
        const cx = Math.cos(angle) * speed;
        const cz = Math.sin(angle) * speed;
        // Plus d'une durée de vie maximale, au pas de 0,05 s : chaque bulle de la fenêtre
        // est suivie de sa naissance à son éclatement.
        for (let time = 0; time < 20; time += 0.05) {
          fillBubbles(seed, time, buffer, { source, water, current: { x: cx, z: cz } });
          if (buffer.count === 0) {
            outside.push(`graine ${seed}, direction ${d}, t = ${time.toFixed(2)} : aucune bulle`);
          }
          for (let i = 0; i < buffer.count; i++) {
            const [x, y, z] = buffer.positions.subarray(3 * i, 3 * i + 3);
            const inside =
              x >= water.minX &&
              x <= water.maxX &&
              y >= water.minY &&
              y < water.maxY &&
              z >= water.minZ &&
              z <= water.maxZ;
            if (!inside) {
              outside.push(
                `graine ${seed}, direction ${d}, t = ${time.toFixed(2)} : ${x}, ${y}, ${z}`,
              );
            }
            if (x === water.minX || x === water.maxX || z === water.minZ || z === water.maxZ) {
              touched++;
            }
          }
        }
      }
    }
    expect(outside).toEqual([]);
    // Le cas visé se produit bien : des bulles atteignent la vitre (et la longent).
    expect(touched).toBeGreaterThan(0);
  });

  it('une bulle arrêtée contre la vitre aval la longe en montant jusqu’à la surface', () => {
    const buffer = createBubbleBuffer();
    const seed = 42;
    // Bulle la plus lente parmi les 40 premières : c'est elle qui atteint la vitre.
    let slowest = 0;
    for (let k = 1; k < 40; k++) {
      if (traits(seed, k).speed < traits(seed, slowest).speed) {
        slowest = k;
      }
    }
    const t = traits(seed, slowest);
    const lifetime = (water.maxY - BUBBLE_START_Y) / t.speed;
    const birth = slowest * BUBBLE_EMIT_PERIOD;
    let previousY = -Infinity;
    let atGlass = false;
    let lastX = 0;
    for (let age = 0; age < lifetime - 0.01; age += 0.1) {
      fillBubbles(seed, birth + age, buffer, { source, water, current: { x: speed, z: 0 } });
      // La bulle suivie est la plus ancienne vivante née à `birth` : on la retrouve par son y.
      const expectedY = BUBBLE_START_Y + t.speed * age;
      let found = -1;
      for (let i = 0; i < buffer.count; i++) {
        if (Math.abs(buffer.positions[3 * i + 1] - expectedY) < 1e-9) {
          found = i;
        }
      }
      expect(found).toBeGreaterThanOrEqual(0);
      const y = buffer.positions[3 * found + 1];
      expect(y).toBeGreaterThan(previousY);
      previousY = y;
      lastX = buffer.positions[3 * found];
      if (buffer.positions[3 * found] === water.maxX) {
        atGlass = true;
      }
    }
    expect(atGlass).toBe(true);
    // Juste avant la surface, elle est toujours plaquée contre la vitre.
    expect(lastX).toBe(water.maxX);
  });

  it('courant coupé : sortie identique à l’octet à celle sans courant', () => {
    const plain = createBubbleBuffer();
    const cut = createBubbleBuffer();
    const signedZero = createBubbleBuffer();
    for (const seed of [0, 42, MAX_SEED]) {
      for (let time = 0; time < 30; time += 0.37) {
        fillBubbles(seed, time, plain);
        fillBubbles(seed, time, cut, {
          source: DEFAULT_BUBBLE_SOURCE,
          water: WATER,
          current: { x: 0, z: 0 },
        });
        fillBubbles(seed, time, signedZero, {
          source: DEFAULT_BUBBLE_SOURCE,
          water: WATER,
          current: { x: -0, z: -0 },
        });
        expect(cut.count).toBe(plain.count);
        expect(signedZero.count).toBe(plain.count);
        const bytes = new Uint8Array(plain.positions.buffer, 0, plain.count * 24);
        expect(new Uint8Array(cut.positions.buffer, 0, cut.count * 24)).toEqual(bytes);
        expect(new Uint8Array(signedZero.positions.buffer, 0, signedZero.count * 24)).toEqual(
          bytes,
        );
        expect(cut.sizes.subarray(0, cut.count)).toEqual(plain.sizes.subarray(0, plain.count));
      }
    }
  }, 30_000);
});

describe('bulles : cas construits (issue #475)', () => {
  /** Tirage de référence, réécrit d'après la documentation : ordre et intervalles. */
  function referenceTraits(seed: number, index: number): BubbleTraits {
    const rng = createPrng(deriveSeed(deriveSeed(seed, BUBBLE_STREAM), index));
    const between = (a: number, b: number) => a + (b - a) * rng.next();
    const speed = between(BUBBLE_MIN_SPEED, BUBBLE_MAX_SPEED);
    const amplitude = between(BUBBLE_MIN_WOBBLE, BUBBLE_MAX_WOBBLE);
    const wobble = rng.next() < 0.5 ? -amplitude : amplitude;
    return {
      speed,
      wobble,
      wobbleRate: between(BUBBLE_MIN_WOBBLE_RATE, BUBBLE_MAX_WOBBLE_RATE),
      driftX: between(-BUBBLE_MAX_DRIFT, BUBBLE_MAX_DRIFT),
      driftZ: between(-BUBBLE_MAX_DRIFT, BUBBLE_MAX_DRIFT),
      jitterX: between(-BUBBLE_MAX_JITTER, BUBBLE_MAX_JITTER),
      jitterZ: between(-BUBBLE_MAX_JITTER, BUBBLE_MAX_JITTER),
      size: rng.next() < BUBBLE_LARGE_RATIO ? 2 : 1,
    };
  }

  it('paramètres : identiques au tirage de référence, sur des graines extrêmes', () => {
    for (const seed of [0, 1, 42, MAX_SEED]) {
      for (const k of [0, 1, 2, 3, 17, 1000, MAX_SEED]) {
        expect(traits(seed, k)).toEqual(referenceTraits(seed, k));
      }
    }
  });

  it('paramètres : dérive, émission et zigzag couvrent leur intervalle, des deux signes', () => {
    const n = 2000;
    let negativeWobble = 0;
    const range = { driftX: [0, 0], driftZ: [0, 0], jitterX: [0, 0], jitterZ: [0, 0] };
    for (let k = 0; k < n; k++) {
      const t = traits(42, k);
      expect(Math.abs(t.wobble)).toBeGreaterThanOrEqual(BUBBLE_MIN_WOBBLE);
      expect(Math.abs(t.wobble)).toBeLessThan(BUBBLE_MAX_WOBBLE);
      expect(t.wobbleRate).toBeGreaterThanOrEqual(BUBBLE_MIN_WOBBLE_RATE);
      expect(t.wobbleRate).toBeLessThan(BUBBLE_MAX_WOBBLE_RATE);
      negativeWobble += t.wobble < 0 ? 1 : 0;
      for (const key of ['driftX', 'driftZ', 'jitterX', 'jitterZ'] as const) {
        range[key][0] = Math.min(range[key][0], t[key]);
        range[key][1] = Math.max(range[key][1], t[key]);
      }
    }
    expect(negativeWobble / n).toBeGreaterThan(0.45);
    expect(negativeWobble / n).toBeLessThan(0.55);
    for (const [key, max] of [
      ['driftX', BUBBLE_MAX_DRIFT],
      ['driftZ', BUBBLE_MAX_DRIFT],
      ['jitterX', BUBBLE_MAX_JITTER],
      ['jitterZ', BUBBLE_MAX_JITTER],
    ] as const) {
      expect(range[key][0]).toBeGreaterThanOrEqual(-max);
      expect(range[key][0]).toBeLessThan(-0.95 * max);
      expect(range[key][1]).toBeLessThan(max);
      expect(range[key][1]).toBeGreaterThan(0.95 * max);
    }
  });

  it('trajectoire : dérive et zigzag signés, valeurs exactes', () => {
    const source = { x: 0.1, z: -0.05 };
    const t: BubbleTraits = {
      speed: 0.12,
      wobble: 0.004,
      wobbleRate: Math.PI / 2,
      driftX: 0.005,
      driftZ: -0.003,
      jitterX: 0.001,
      jitterZ: -0.002,
      size: 1,
    };
    // Âge 1 s : phase π/2, sin = 1 et 1 − cos = 1.
    const p = bubblePosition(t, 1, source, { x: 0, y: 0, z: 0 });
    expect(p.x).toBeCloseTo(0.1 + 0.001 + 0.005 + 0.004, 12);
    expect(p.y).toBeCloseTo(BUBBLE_START_Y + 0.12, 12);
    expect(p.z).toBeCloseTo(-0.05 - 0.002 - 0.003 + 0.002, 12);
    // Âge 4 s : phase 2π, le zigzag est revenu à zéro, seule la dérive compte.
    const q = bubblePosition(t, 4, source, { x: 0, y: 0, z: 0 });
    expect(q.x).toBeCloseTo(0.1 + 0.001 + 0.02, 12);
    expect(q.z).toBeCloseTo(-0.05 - 0.002 - 0.012, 12);
  });

  /** Bulles vivantes de référence, sans fenêtre de numéros : toutes depuis la n° 0. */
  function referenceBubbles(
    seed: number,
    time: number,
    source: { x: number; z: number },
    water: ReturnType<typeof waterVolume>,
    cx: number,
    cz: number,
  ): number[] {
    const out: number[] = [];
    for (let k = 0; k * BUBBLE_EMIT_PERIOD <= time + 1e-12; k++) {
      const age = time - k * BUBBLE_EMIT_PERIOD;
      const p = bubblePosition(traits(seed, k), age, source, { x: 0, y: 0, z: 0 });
      const x = p.x + cx * age;
      const z = p.z + cz * age;
      if (p.y < water.maxY) {
        out.push(
          Math.min(water.maxX, Math.max(water.minX, x)),
          p.y,
          Math.min(water.maxZ, Math.max(water.minZ, z)),
        );
      }
    }
    return out;
  }

  it.each([
    [0, 0.004],
    [0, -0.004],
    [0.004, 0],
    [-0.004, 0],
    [0.003, -0.002],
  ])('courant (%s, %s) m/s : chaque bulle est emportée dans son sens', (cx, cz) => {
    const water = waterVolume(MAX_TANK);
    const source = bubbleSourceFor(MAX_TANK);
    const buffer = createBubbleBuffer();
    const plain = createBubbleBuffer();
    for (const time of [0, 1, 3.3, 12.75]) {
      fillBubbles(42, time, buffer, { source, water, current: { x: cx, z: cz } });
      fillBubbles(42, time, plain, { source, water });
      const expected = referenceBubbles(42, time, source, water, cx, cz);
      const actual = snapshot(buffer);
      expect(actual.length).toBe(expected.length);
      actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 12));
      // Sens du déplacement par rapport aux mêmes bulles sans courant (bac assez grand pour
      // qu'aucune ne touche une vitre).
      expect(buffer.count).toBe(plain.count);
      let moved = 0;
      for (let i = 0; i < buffer.count; i++) {
        const dx = buffer.positions[3 * i] - plain.positions[3 * i];
        const dz = buffer.positions[3 * i + 2] - plain.positions[3 * i + 2];
        expect(cx === 0 ? dx === 0 : dx * cx >= 0).toBe(true);
        expect(cz === 0 ? dz === 0 : dz * cz >= 0).toBe(true);
        moved += Math.abs(dx) + Math.abs(dz) > 1e-6 ? 1 : 0;
      }
      if (time > 0) {
        expect(moved).toBeGreaterThan(0);
      }
    }
  });

  it('dernier numéro de bulle représentable : accepté, la plus récente est sur le diffuseur', () => {
    const buffer = createBubbleBuffer();
    const time = MAX_SEED * BUBBLE_EMIT_PERIOD;
    expect(fillBubbles(42, time, buffer)).toBeGreaterThan(0);
    const newest = buffer.count - 1;
    expect(buffer.positions[3 * newest + 1]).toBe(BUBBLE_START_Y);
    const t = traits(42, MAX_SEED);
    expect(buffer.positions[3 * newest]).toBe(DEFAULT_BUBBLE_SOURCE.x + t.jitterX);
    expect(buffer.sizes[newest]).toBe(t.size);
    expect(() => fillBubbles(42, (MAX_SEED + 1) * BUBBLE_EMIT_PERIOD, buffer)).toThrow(RangeError);
  });

  it('naissance à l’instant exact de son émission, à toute cadence', () => {
    const buffer = createBubbleBuffer();
    for (const k of [1, 3, 7, 40, 123]) {
      fillBubbles(42, k * BUBBLE_EMIT_PERIOD, buffer);
      expect(buffer.positions[3 * (buffer.count - 1) + 1]).toBe(BUBBLE_START_Y);
    }
  });

  it('refus explicites : le message nomme la valeur fautive (pas une erreur de tableau)', () => {
    expect(() => createBubbleBuffer(-1)).toThrow(/capacity doit être un entier/);
    expect(() => createBubbleBuffer(1.5)).toThrow(/capacity doit être un entier/);
    expect(() => fillBubbles(42, -1, createBubbleBuffer())).toThrow(/time doit être un réel/);
    expect(() =>
      fillBubbles(42, (MAX_SEED + 1) * BUBBLE_EMIT_PERIOD, createBubbleBuffer()),
    ).toThrow(/time trop grand/);
  });

  it('diffuseur par défaut au fond à gauche, durée de vie maximale de la bulle la plus lente', () => {
    expect(DEFAULT_BUBBLE_SOURCE.x).toBeLessThan(0);
    expect(DEFAULT_BUBBLE_SOURCE.z).toBeLessThan(0);
    expect(DEFAULT_BUBBLE_SOURCE.x).toBeGreaterThan(WATER.minX);
    expect(DEFAULT_BUBBLE_SOURCE.z).toBeGreaterThan(WATER.minZ);
    // La bulle la plus lente atteint la surface au bout de BUBBLE_MAX_LIFETIME.
    expect(BUBBLE_START_Y + BUBBLE_MIN_SPEED * BUBBLE_MAX_LIFETIME).toBeCloseTo(WATER.maxY, 12);
  });
});
