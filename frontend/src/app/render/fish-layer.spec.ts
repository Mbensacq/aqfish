import {
  BackSide,
  Box3,
  Matrix4,
  Mesh,
  Object3D,
  Quaternion,
  ShaderLib,
  Vector3,
  type MeshBasicMaterial,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';

import { CORYDORA, GUPPY, KOI, NEON, speciesVariantIndex } from '../sim/species';
import { createFish, stepFish, swimBounds, type Fish } from '../sim/swimmer';
import { DEFAULT_TANK, waterVolume } from '../sim/tank';
import { TAIL_LAG } from '../sim/undulation';
import { HEALTH_FLOOR } from '../sim/health-scale';
import { createDefaultWorld } from '../sim/world';
import { CAMERA_FOV_DEG, framingDistance } from './camera-presets';
import { FOLLOW_OUTLINE_SCALE } from './fish-outline';
import {
  attributeSlots,
  DULL_SIGN,
  SIGNS_A_ATTRIBUTE,
  SIGNS_B_ATTRIBUTE,
  DULL_DARKENING,
  DULL_DESATURATION,
  FIN_ROT_SIGN,
  FIN_ROT_EDGE,
  FIN_ROT_EDGE_COLOR,
  FIN_ROT_LOSS_SHARE,
  FIN_ROT_MIN,
  finRotFray,
  FISH_RENDER_ORDER,
  FishLayer,
  ICH_SIGN,
  ICH_SPOT_COLOR,
  ICH_SPOT_MIN,
  ICH_SPOT_SHARE,
  ichSpots,
  interpolateFishPose,
  withDullness,
  withFinRot,
  withVelvet,
  velvetVeil,
  withFungus,
  withFryPallor,
  FRY_PALE_SIGN,
  FRY_PALE_COLOR,
  fungusTufts,
  withDropsy,
  dropsyBelly,
  dropsyRaisedScales,
  BODY_HALF_UNIFORM,
  DROPSY_BELLY_SIGN,
  DROPSY_SCALES_SIGN,
  DROPSY_BELLY_SWELL,
  DROPSY_MIN,
  DROPSY_SCALE_COLOR,
  DROPSY_SCALE_LOW,
  DROPSY_SCALE_MIN,
  DROPSY_SCALE_SHARE,
  DROPSY_WIDTH_SWELL,
  FUNGUS_SIGN,
  FUNGUS_COLOR,
  FUNGUS_MIN,
  FUNGUS_PATCH_SHARE,
  FUNGUS_TUFT_SHARE,
  VELVET_SIGN,
  VELVET_COLOR,
  VELVET_DUST_SHARE,
  VELVET_MIN,
  VELVET_SPARED_SATURATION,
  VELVET_VEIL,
  withIchSpots,
  DEAD_DULLNESS,
  DEAD_FLOAT_ROLL,
  type FishPose,
} from './fish-layer';
import { FRAY_ATTRIBUTE, SPOT_ATTRIBUTE, UNFRAYED_RANK, UNSPOTTED_RANK } from './fish-model';
import { createFishGeometry } from './fish-geometry';
import { FIN_ROT_MAX, FIN_ROT_VISIBLE_AT } from '../sim/fin-rot';
import { VELVET_MAX, VELVET_VISIBLE_AT } from '../sim/velvet';
import { FUNGUS_MAX, FUNGUS_VISIBLE_AT } from '../sim/fungus';
import { FRY_GROWTH_TIME, FRY_PALLORS, FRY_SCALES, FRY_STAGES } from '../sim/fry';
import { GROWTH_SECONDS, JUVENILE_START_SCALE } from '../sim/fish-growth';
import { DROPSY_ADVANCED_AT, DROPSY_MAX, DROPSY_VISIBLE_AT } from '../sim/dropsy';
import { PALETTE } from './palette';
import { ICH_AGGRAVATED_AT, ICH_VISIBLE_AT } from '../sim/disease';
import { PIXEL_SIZE } from './pixel-art';

const BOUNDS = swimBounds(NEON, waterVolume());

function fishAfterSteps(id: number, steps: number): Fish {
  const fish = createFish(42, id, 'neon', BOUNDS) as { -readonly [K in keyof Fish]: Fish[K] };
  for (let i = 0; i < steps; i++) {
    stepFish(fish, 1 / 60, BOUNDS);
  }
  return fish;
}

function pose(): FishPose {
  return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, phase: 0 };
}

describe('interpolateFishPose', () => {
  const fish: Fish = {
    ...fishAfterSteps(0, 0),
    px: 0,
    x: 1,
    py: 2,
    y: 4,
    pz: -1,
    z: 1,
    pyaw: 3,
    yaw: -3, // passage par ±π : le plus court chemin fait ~0,28 rad, pas ~6 rad
    ppitch: 0,
    pitch: 0.2,
    pphase: 6,
    phase: 0.2, // phase repassée par 0
  };

  it('alpha = 0 : pas précédent ; alpha = 1 : pas courant', () => {
    expect(interpolateFishPose(fish, 0, pose())).toMatchObject({ x: 0, y: 2, z: -1, yaw: 3 });
    const end = interpolateFishPose(fish, 1, pose());
    expect(end.x).toBe(1);
    expect(end.y).toBe(4);
    expect(end.pitch).toBeCloseTo(0.2, 12);
  });

  it('alpha = 0,5 : milieu, angles par le plus court chemin', () => {
    const mid = interpolateFishPose(fish, 0.5, pose());
    expect(mid.x).toBeCloseTo(0.5, 12);
    expect(Math.abs(Math.abs(mid.yaw) - Math.PI)).toBeLessThan(0.15);
    expect(mid.phase).toBeGreaterThan(6);
    expect(mid.phase).toBeLessThan(2 * Math.PI + 0.2);
  });

  it('alpha hors de [0, 1] est borné', () => {
    expect(interpolateFishPose(fish, -1, pose()).x).toBe(0);
    expect(interpolateFishPose(fish, 2, pose()).x).toBe(1);
  });

  it('écrit dans out et le renvoie (aucune allocation)', () => {
    const out = pose();
    expect(interpolateFishPose(fish, 0.3, out)).toBe(out);
  });
});

describe('FishLayer', () => {
  let layer: FishLayer;
  const m = new Matrix4();
  const p = new Vector3();

  beforeEach(() => (layer = new FishLayer(NEON, 4)));
  afterEach(() => layer.dispose());

  it('une instance par poisson, placée à la position interpolée', () => {
    const entities = [fishAfterSteps(0, 10), fishAfterSteps(1, 10)];
    layer.update(entities, 1);
    expect(layer.count).toBe(2);
    p.setFromMatrixPosition(layer.bodyMatrixAt(1, m));
    expect(p.x).toBeCloseTo(entities[1].x, 6);
    expect(p.y).toBeCloseTo(entities[1].y, 6);
    expect(p.z).toBeCloseTo(entities[1].z, 6);
  });

  it('orienté dans le sens de la nage (à l’ondulation près)', () => {
    const fish = {
      ...fishAfterSteps(0, 0),
      yaw: Math.PI / 2,
      pyaw: Math.PI / 2,
      pitch: 0,
      ppitch: 0,
    };
    layer.update([fish], 1);
    const forward = new Vector3(1, 0, 0).transformDirection(layer.bodyMatrixAt(0, m));
    // cap π/2 : nage vers +Z
    expect(forward.z).toBeGreaterThan(0.95);
  });

  it('la queue est accrochée à l’arrière du corps', () => {
    const fish = fishAfterSteps(0, 0);
    layer.update([fish], 1);
    const hinge = new Vector3().setFromMatrixPosition(layer.tailMatrixAt(0, m));
    const center = new Vector3(fish.x, fish.y, fish.z);
    expect(hinge.distanceTo(center)).toBeCloseTo(NEON.bodyLength / 2, 6);
  });

  it('la pose de la queue dépend de la phase (temps simulé), et elle seule', () => {
    const fish = fishAfterSteps(0, 0);
    const phaseA = { ...fish, phase: 0.5, pphase: 0.5 };
    const phaseB = { ...fish, phase: 2.5, pphase: 2.5 };
    layer.update([phaseA], 1);
    const a = layer.tailMatrixAt(0, new Matrix4());
    layer.update([phaseB], 1);
    const b = layer.tailMatrixAt(0, new Matrix4());
    layer.update([phaseA], 1);
    const again = layer.tailMatrixAt(0, new Matrix4());
    expect(b.equals(a)).toBe(false);
    expect(again.equals(a)).toBe(true);
  });

  it('aucune allocation par image : mêmes tampons d’instances, mêmes matrices à entrée égale', () => {
    const entities = [fishAfterSteps(0, 10), fishAfterSteps(1, 10)];
    layer.update(entities, 0.5);
    const bodyArray = layer.object.children.map(
      (c) => (c as unknown as { instanceMatrix: { array: Float32Array } }).instanceMatrix.array,
    );
    const first = layer.tailMatrixAt(1, new Matrix4());
    for (let i = 0; i < 100; i++) {
      layer.update(entities, i / 100);
    }
    layer.update(entities, 0.5);
    const after = layer.object.children.map(
      (c) => (c as unknown as { instanceMatrix: { array: Float32Array } }).instanceMatrix.array,
    );
    expect(after).toHaveLength(2);
    after.forEach((array, i) => expect(array).toBe(bodyArray[i]));
    expect(layer.tailMatrixAt(1, new Matrix4()).equals(first)).toBe(true);
  });

  it('ne dépasse pas sa capacité et ignore les autres espèces', () => {
    const many = Array.from({ length: 10 }, (_, i) => fishAfterSteps(i, 0));
    layer.update(many, 0);
    expect(layer.count).toBe(4);
    layer.update([{ ...many[0], species: 'autre' as Fish['species'] }], 0);
    expect(layer.count).toBe(0);
    layer.update([], 0);
    expect(layer.count).toBe(0);
  });

  it('contour (#919) : posé sur le seul animal désigné, agrandi autour de lui', () => {
    const entities = [fishAfterSteps(0, 10), fishAfterSteps(1, 10)];
    layer.update(entities, 1);
    expect(layer.outlined).toBe(false);
    layer.setOutline(entities[1].id);
    layer.update(entities, 1);
    expect(layer.outlined).toBe(true);
    const outline = layer.object.getObjectByName('contour-suivi')!;
    const hull = outline.children[0] as unknown as { getMatrixAt(i: number, out: Matrix4): void };
    const body = layer.bodyMatrixAt(1, new Matrix4());
    hull.getMatrixAt(0, m);
    p.setFromMatrixPosition(m);
    expect(p.distanceTo(new Vector3().setFromMatrixPosition(body))).toBeCloseTo(0, 6);
    const grown = new Vector3().setFromMatrixScale(m).x;
    const own = new Vector3().setFromMatrixScale(body).x;
    expect(grown / own).toBeCloseTo(FOLLOW_OUTLINE_SCALE, 6);
  });

  it('contour (#991) : même file de dessin et même rang que les poissons, sans fondu', () => {
    const outline = layer.object.getObjectByName('contour-suivi')!;
    const fish = layer.object.children.find(
      (child): child is Mesh => child instanceof Mesh && child.name !== 'contour-suivi',
    )!;
    const fishMaterial = fish.material as MeshBasicMaterial;
    expect(fishMaterial.transparent).toBe(true);
    for (const hull of outline.children as Mesh[]) {
      const material = hull.material as MeshBasicMaterial;
      expect(material.transparent).toBe(fishMaterial.transparent);
      expect(material.opacity).toBe(1);
      expect(material.side).toBe(BackSide);
      expect(hull.renderOrder).toBe(FISH_RENDER_ORDER);
    }
  });

  it('contour (#919) : rien pour un animal absent, d’une autre espèce, ou après « aucun »', () => {
    const entities = [fishAfterSteps(0, 10)];
    layer.setOutline(999);
    layer.update(entities, 1);
    expect(layer.outlined).toBe(false);
    layer.setOutline(entities[0].id);
    layer.update([{ ...entities[0], species: 'guppy' }], 1);
    expect(layer.outlined).toBe(false);
    layer.update(entities, 1);
    expect(layer.outlined).toBe(true);
    layer.setOutline(null);
    layer.update(entities, 1);
    expect(layer.outlined).toBe(false);
  });

  it('dispose retire la couche de la scène', () => {
    const own = new FishLayer(NEON, 1);
    const scene = new Object3D();
    scene.add(own.object);
    own.dispose();
    expect(scene.children).toEqual([]);
  });
});

describe('FishLayer : lisibilité du battement de queue (capture top)', () => {
  /**
   * Taille d'un pixel de scène dans le plan du fond, vue `top` du contrat de capture
   * (1280 × 720) : le plan le plus éloigné de la caméra, donc le pire cas.
   */
  const aspect = 1280 / 720;
  const distance = framingDistance(DEFAULT_TANK, CAMERA_FOV_DEG, aspect) + DEFAULT_TANK.height / 2;
  const scenePixel =
    (2 * distance * Math.tan((CAMERA_FOV_DEG * Math.PI) / 360)) / (720 / PIXEL_SIZE);

  const tailGeometry = createFishGeometry(NEON, 'tail');
  tailGeometry.computeBoundingBox();
  const tailTip = new Vector3((tailGeometry.boundingBox as Box3).min.x, 0, 0);
  tailGeometry.dispose();

  let layer: FishLayer;
  const m = new Matrix4();

  beforeEach(() => (layer = new FishLayer(NEON, 32)));
  afterEach(() => layer.dispose());

  /** Poisson au centre, cap 0 (nage vers +X), à plat. */
  function still(phase: number, speed: number): Fish {
    return {
      ...fishAfterSteps(0, 0),
      x: 0,
      px: 0,
      y: 0.2,
      py: 0.2,
      z: 0,
      pz: 0,
      yaw: 0,
      pyaw: 0,
      pitch: 0,
      ppitch: 0,
      phase,
      pphase: phase,
      speed,
    };
  }

  /** Décalage latéral (selon Z, vu de dessus) du bout de la queue de l'instance `index`. */
  function tipOffset(index: number): number {
    return tailTip.clone().applyMatrix4(layer.tailMatrixAt(index, m)).z;
  }

  function peakToPeak(speed: number): number {
    // Battement maximal de la queue d'un côté, puis de l'autre.
    layer.update([still(Math.PI / 2 + TAIL_LAG, speed), still(-Math.PI / 2 + TAIL_LAG, speed)], 1);
    return Math.abs(tipOffset(0) - tipOffset(1));
  }

  it('le pixel de scène de référence est plausible (quelques millimètres)', () => {
    expect(scenePixel).toBeGreaterThan(0.004);
    expect(scenePixel).toBeLessThan(0.012);
  });

  it('bout de queue : ≥ 2 pixels de scène d’un extrême à l’autre à la vitesse de croisière', () => {
    expect(peakToPeak(NEON.cruiseSpeed)).toBeGreaterThanOrEqual(2 * scenePixel);
  });

  it('bout de queue : ≥ 1 pixel de scène même à la vitesse minimale', () => {
    expect(peakToPeak(NEON.minSpeed)).toBeGreaterThanOrEqual(scenePixel);
  });

  it('battement plus ample à vitesse maximale qu’à vitesse minimale', () => {
    expect(peakToPeak(NEON.maxSpeed)).toBeGreaterThan(peakToPeak(NEON.minSpeed));
  });

  it('à pose égale, la queue est décalée selon l’individu (déphasage tiré à la graine)', () => {
    // Néons du monde par défaut (la couche testée est celle du néon).
    const neons = createDefaultWorld(42).entities.filter((f) => f.species === 'neon');
    const aligned = neons.map((f) => ({ ...still(f.phase, f.speed), id: f.id }));
    layer.update(aligned, 1);
    const offsets = aligned.map((_, i) => tipOffset(i));
    expect(new Set(offsets.map((o) => o.toFixed(6))).size).toBe(offsets.length);
    expect(Math.max(...offsets) - Math.min(...offsets)).toBeGreaterThanOrEqual(scenePixel);
  });
});

describe('FishLayer : apparences (guppy mâle et femelle)', () => {
  const world = createDefaultWorld(42);
  const layers: FishLayer[] = [];
  afterEach(() => layers.splice(0).forEach((l) => l.dispose()));

  function layerOf(species = NEON, variantIndex = 0): FishLayer {
    const layer = new FishLayer(species, 64, variantIndex);
    layers.push(layer);
    return layer;
  }

  it('chaque couche ne place que les individus de son espèce et de son apparence', () => {
    const neon = layerOf(NEON);
    const male = layerOf(GUPPY, 0);
    const female = layerOf(GUPPY, 1);
    for (const layer of [neon, male, female]) {
      layer.update(world.entities, 1);
    }
    const guppies = world.entities.filter((e) => e.species === 'guppy');
    const males = guppies.filter((e) => speciesVariantIndex(GUPPY, e.id) === 0);
    expect(neon.count).toBe(NEON.defaultPopulation);
    expect(male.count).toBe(males.length);
    expect(female.count).toBe(guppies.length - males.length);
    expect(male.count).toBeGreaterThan(0);
    expect(female.count).toBeGreaterThan(0);
  });

  it('robes des koïs (#88) : réparties selon la graine du monde passée à update', () => {
    const pond = createDefaultWorld(42, 'bassin');
    const robes = [0, 1, 2].map((i) => layerOf(KOI, i));
    for (const layer of robes) {
      layer.update(pond.entities, 1, pond.seed);
    }
    const expected = [0, 1, 2].map(
      (i) => pond.entities.filter((e) => speciesVariantIndex(KOI, e.id, pond.seed) === i).length,
    );
    expect(robes.map((l) => l.count)).toEqual(expected);
    expect(expected.every((n) => n > 0)).toBe(true);
    expect(expected.reduce((a, b) => a + b, 0)).toBe(KOI.defaultPopulation);
    expect(robes.map((l) => l.object.name)).toEqual([
      'poissons-koi-kohaku',
      'poissons-koi-orenji',
      'poissons-koi-sanke',
    ]);
  });

  it('noms : historique pour une apparence unique, suffixé sinon', () => {
    expect(layerOf(NEON).object.name).toBe('poissons-neon');
    expect(layerOf(GUPPY, 0).object.name).toBe('poissons-guppy-male');
    expect(layerOf(GUPPY, 1).object.name).toBe('poissons-guppy-femelle');
    expect(layerOf(GUPPY, 1).variant.id).toBe('femelle');
  });

  it.each([-1, 1.5, 2])('refuse l’apparence %s', (index) => {
    expect(() => new FishLayer(GUPPY, 8, index)).toThrow(RangeError);
  });

  it('la queue du mâle s’accroche à l’arrière de son corps réduit', () => {
    const male = layerOf(GUPPY, 0);
    const fish = world.entities.find(
      (e) => e.species === 'guppy' && speciesVariantIndex(GUPPY, e.id) === 0,
    ) as Fish;
    const flat = { ...fish, yaw: 0, pyaw: 0, pitch: 0, ppitch: 0, speed: 0 };
    male.update([flat], 1);
    const body = new Vector3().setFromMatrixPosition(male.bodyMatrixAt(0, new Matrix4()));
    const hinge = new Vector3().setFromMatrixPosition(male.tailMatrixAt(0, new Matrix4()));
    const scale = (GUPPY.variants ?? [])[0].scale;
    expect(body.distanceTo(hinge)).toBeCloseTo((GUPPY.bodyLength * scale) / 2, 6);
  });

  it('luminosité : facteur sur la couleur du matériau, exactement blanc à 1 ; valeurs invalides ignorées', () => {
    const layer = new FishLayer(NEON, 4);
    const material = (layer.object.children[0] as Mesh).material as MeshBasicMaterial;
    expect(layer.brightness).toBe(1);
    expect(material.color.getHex()).toBe(0xffffff);
    layer.setBrightness(0.6);
    expect(layer.brightness).toBe(0.6);
    layer.setBrightness(Number.NaN);
    layer.setBrightness(-1);
    expect(layer.brightness).toBe(0.6);
    layer.setBrightness(1);
    expect(material.color.getHex()).toBe(0xffffff);
    layer.dispose();
  });
});

describe('FishLayer : corps des animaux morts (#582)', () => {
  it('après les vivants : grisés, sans autre signe, ventre en l’air, queue droite', () => {
    const layer = new FishLayer(NEON, 4);
    const alive = fishAfterSteps(0, 1);
    const dead: Fish = { ...fishAfterSteps(1, 1), ich: ICH_AGGRAVATED_AT, pitch: 0, ppitch: 0 };
    layer.update([alive], 1, 0, null, [dead]);
    expect(layer.count).toBe(2);
    expect(layer.dullnessAt(0)).toBe(0);
    expect(layer.dullnessAt(1)).toBe(DEAD_DULLNESS);
    expect(layer.ichSpotsAt(1)).toBe(0);
    expect(DEAD_DULLNESS * DULL_DESATURATION).toBeLessThanOrEqual(1);
    const m = layer.bodyMatrixAt(1, new Matrix4());
    const position = new Vector3();
    const rotation = new Quaternion();
    m.decompose(position, rotation, new Vector3());
    expect(position.x).toBeCloseTo(dead.x, 6);
    expect(position.y).toBeCloseTo(dead.y, 6);
    // Ventre en l'air : le haut du modèle (+Y) pointe vers le bas.
    const up = new Vector3(0, 1, 0).applyQuaternion(rotation);
    expect(up.y).toBeCloseTo(Math.cos(DEAD_FLOAT_ROLL), 6);
    layer.dispose();
  });

  it('sans corps : exactement les vivants, comme avant', () => {
    const layer = new FishLayer(NEON, 4);
    layer.update([fishAfterSteps(0, 1)], 1, 0, null, []);
    expect(layer.count).toBe(1);
    layer.update([fishAfterSteps(0, 1)], 1);
    expect(layer.count).toBe(1);
    layer.dispose();
  });

  it('capacité : les corps ne dépassent pas le nombre d’instances', () => {
    const layer = new FishLayer(NEON, 1);
    layer.update([fishAfterSteps(0, 1)], 1, 0, null, [fishAfterSteps(1, 1)]);
    expect(layer.count).toBe(1);
    layer.dispose();
  });
});

describe('FishLayer : couleurs ternies par la santé (#208)', () => {
  it('ternissement par instance : 0 à santé pleine, 1 au plancher, dans l’ordre des instances', () => {
    const layer = new FishLayer(NEON, 4);
    const healthy = fishAfterSteps(0, 1);
    const sick: Fish = { ...fishAfterSteps(1, 1), health: HEALTH_FLOOR };
    const half: Fish = { ...fishAfterSteps(2, 1), health: (1 + HEALTH_FLOOR) / 2 };
    layer.update([healthy, sick, half], 1);
    expect(layer.dullnessAt(0)).toBe(0);
    expect(layer.dullnessAt(1)).toBe(1);
    expect(layer.dullnessAt(2)).toBeCloseTo(0.5, 6);
    layer.update([sick, healthy], 1);
    expect(layer.dullnessAt(0)).toBe(1);
    expect(layer.dullnessAt(1)).toBe(0);
    layer.dispose();
  });

  it('corps et queue partagent l’attribut groupé du ternissement', () => {
    const layer = new FishLayer(NEON, 4);
    const [body, tail] = layer.object.children as Mesh[];
    expect(body.geometry.getAttribute(SIGNS_A_ATTRIBUTE)).toBe(
      tail.geometry.getAttribute(SIGNS_A_ATTRIBUTE),
    );
    expect(body.geometry.getAttribute(SIGNS_A_ATTRIBUTE).count).toBe(4);
    expect(body.geometry.getAttribute(SIGNS_A_ATTRIBUTE).itemSize).toBe(4);
    expect(DULL_SIGN).toBe(`${SIGNS_A_ATTRIBUTE}.x`);
    layer.dispose();
  });

  it('le matériau ajoute le ternissement à la compilation, après le calcul de vColor', () => {
    const layer = new FishLayer(NEON, 4);
    const material = (layer.object.children[0] as Mesh).material as MeshBasicMaterial;
    const shader = {
      vertexShader: ShaderLib.basic.vertexShader,
      uniforms: {},
    } as unknown as WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, null as unknown as WebGLRenderer);
    expect(shader.vertexShader).toBe(
      withFryPallor(
        withDullness(
          withIchSpots(
            withVelvet(withFinRot(withFungus(withDropsy(ShaderLib.basic.vertexShader)))),
          ),
        ),
      ),
    );
    expect(shader.uniforms[BODY_HALF_UNIFORM].value).toBeGreaterThan(0);
    expect(shader.vertexShader).toContain(`attribute vec4 ${SIGNS_A_ATTRIBUTE};`);
    const color = shader.vertexShader.indexOf('#include <color_vertex>');
    expect(shader.vertexShader.indexOf('vColor.xyz = mix(', color)).toBeGreaterThan(color);
    expect(shader.vertexShader).toContain(DULL_DESATURATION.toFixed(4));
    expect(shader.vertexShader).toContain(DULL_DARKENING.toFixed(4));
    layer.dispose();
  });

  it('le shader complet reste sous la limite WebGL de 16 attributs de sommet (#578)', () => {
    const layer = new FishLayer(NEON, 4);
    const material = (layer.object.children[0] as Mesh).material as MeshBasicMaterial;
    const shader = {
      vertexShader: ShaderLib.basic.vertexShader,
      uniforms: {},
    } as unknown as WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, null as unknown as WebGLRenderer);
    // Attributs actifs déclarés par three.js hors du chunk : position, couleur de sommet et
    // matrice d'instance (4 emplacements). Le reste est déclaré par nos ajouts.
    const builtIns = 1 + 1 + 4;
    const slots = builtIns + attributeSlots(shader.vertexShader);
    // Limite WebGL : 16. Mais 15 emplacements ainsi comptés (un attribut par maladie, avant
    // #578) échouaient déjà sous Chromium (« Too many attributes ») : garder une marge.
    expect(slots).toBeLessThanOrEqual(12);
    // Chaque attribut propre aux poissons posé sur les maillages est bien compté.
    for (const mesh of layer.object.children as Mesh[]) {
      for (const name of Object.keys(mesh.geometry.attributes)) {
        if (name === 'position' || name === 'color' || name === 'normal') {
          continue;
        }
        expect(shader.vertexShader, name).toMatch(new RegExp(`^attribute \\w+ ${name};`, 'm'));
      }
    }
    layer.dispose();
  });

  it('attributeSlots compte 1 par float ou vecN et 4 par mat4', () => {
    expect(attributeSlots('void main() {}')).toBe(0);
    expect(
      attributeSlots('attribute float a;\nattribute vec4 b;\n  attribute mat4 c;\n// attribute x'),
    ).toBe(6);
  });

  it('withDullness refuse un shader sans point d’insertion', () => {
    expect(() => withDullness('void main() {}')).toThrow(/color_vertex/);
  });
});

describe('FishLayer : points blancs (#366)', () => {
  it('intensité : 0 sain, en incubation ou invalide ; du minimum à 1 pendant le stade visible', () => {
    for (const ich of [undefined, 0, ICH_VISIBLE_AT - 1, Number.NaN, -5, ICH_AGGRAVATED_AT + 1]) {
      expect(ichSpots(ich), `ich = ${ich}`).toBe(0);
    }
    expect(ichSpots(ICH_VISIBLE_AT)).toBe(ICH_SPOT_MIN);
    expect(ichSpots(ICH_AGGRAVATED_AT)).toBe(1);
    const mid = ichSpots((ICH_VISIBLE_AT + ICH_AGGRAVATED_AT) / 2);
    expect(mid).toBeCloseTo((1 + ICH_SPOT_MIN) / 2, 9);
  });

  it('intensité par instance, dans l’ordre des instances ; 0 pour un poisson sain', () => {
    const layer = new FishLayer(NEON, 4);
    const healthy = fishAfterSteps(0, 1);
    const sick: Fish = { ...fishAfterSteps(1, 1), ich: ICH_AGGRAVATED_AT };
    layer.update([healthy, sick], 1);
    expect(layer.ichSpotsAt(0)).toBe(0);
    expect(layer.ichSpotsAt(1)).toBe(1);
    layer.update([sick, healthy], 1);
    expect(layer.ichSpotsAt(0)).toBe(1);
    expect(layer.ichSpotsAt(1)).toBe(0);
    layer.dispose();
  });

  it('corps et queue partagent l’attribut d’instance et portent le rang de taché des voxels', () => {
    const layer = new FishLayer(NEON, 4);
    const [body, tail] = layer.object.children as Mesh[];
    expect(body.geometry.getAttribute(SIGNS_A_ATTRIBUTE)).toBe(
      tail.geometry.getAttribute(SIGNS_A_ATTRIBUTE),
    );
    expect(ICH_SIGN).toBe(`${SIGNS_A_ATTRIBUTE}.y`);
    for (const mesh of [body, tail]) {
      const spots = mesh.geometry.getAttribute(SPOT_ATTRIBUTE);
      expect(spots.count).toBe(mesh.geometry.getAttribute('position').count);
    }
    layer.dispose();
  });

  it('shader : points après le ternissement, couleur de la palette, part des voxels', () => {
    const shader = withDullness(withIchSpots(ShaderLib.basic.vertexShader));
    expect(shader).toContain(`attribute vec4 ${SIGNS_A_ATTRIBUTE};`);
    expect(shader).toContain(`${ICH_SIGN} * ${ICH_SPOT_SHARE.toFixed(4)}`);
    expect(shader).toContain(`attribute float ${SPOT_ATTRIBUTE};`);
    const dull = shader.indexOf('vColor.xyz = mix(');
    const spots = shader.indexOf(`if ( ${SPOT_ATTRIBUTE} <`);
    expect(dull).toBeGreaterThan(0);
    expect(spots).toBeGreaterThan(dull);
    expect(shader).toContain(ICH_SPOT_SHARE.toFixed(4));
    expect(() => withIchSpots('void main() {}')).toThrow(/color_vertex/);
  });

  it('un voxel trop pâle n’est jamais taché, même à intensité maximale (#386)', () => {
    // Rang `UNSPOTTED_RANK` contre le seuil `1 × ICH_SPOT_SHARE` : strictement au-dessus.
    expect(ICH_SPOT_SHARE).toBeGreaterThan(0);
    expect(ICH_SPOT_SHARE).toBeLessThan(UNSPOTTED_RANK);
  });
});

describe('FishLayer : pourriture des nageoires (#485)', () => {
  it('intensité : 0 sain, au début ou invalide ; du minimum à 1 ensuite', () => {
    for (const finRot of [undefined, 0, FIN_ROT_VISIBLE_AT - 1, Number.NaN, -5, FIN_ROT_MAX + 1]) {
      expect(finRotFray(finRot), `finRot = ${finRot}`).toBe(0);
    }
    expect(finRotFray(FIN_ROT_VISIBLE_AT)).toBe(FIN_ROT_MIN);
    expect(finRotFray(FIN_ROT_MAX)).toBe(1);
  });

  it('intensité par instance, partagée par le corps et la queue', () => {
    const layer = new FishLayer(NEON, 4);
    const healthy = fishAfterSteps(0, 1);
    const sick: Fish = { ...fishAfterSteps(1, 1), finRot: FIN_ROT_MAX };
    layer.update([healthy, sick], 1);
    expect(layer.finRotFrayAt(0)).toBe(0);
    expect(layer.finRotFrayAt(1)).toBe(1);
    const [body, tail] = layer.object.children as Mesh[];
    expect(body.geometry.getAttribute(SIGNS_A_ATTRIBUTE)).toBe(
      tail.geometry.getAttribute(SIGNS_A_ATTRIBUTE),
    );
    expect(FIN_ROT_SIGN).toBe(`${SIGNS_A_ATTRIBUTE}.w`);
    layer.dispose();
  });

  it('rangs d’effilochage : la caudale s’effiloche, le corps hors nageoires jamais', () => {
    const tail = createFishGeometry(NEON, 'tail').getAttribute(FRAY_ATTRIBUTE);
    const body = createFishGeometry(NEON, 'body').getAttribute(FRAY_ATTRIBUTE);
    const tailRanks = Array.from({ length: tail.count }, (_, i) => tail.getX(i));
    const bodyRanks = Array.from({ length: body.count }, (_, i) => body.getX(i));
    // Une part de la caudale disparaît au maximum, pas toute.
    expect(tailRanks.some((r) => r < FIN_ROT_LOSS_SHARE)).toBe(true);
    expect(tailRanks.some((r) => r >= FIN_ROT_LOSS_SHARE)).toBe(true);
    // Le néon n'a pas de voxel `f` dans le corps : aucun voxel du corps ne disparaît.
    expect(bodyRanks.every((r) => r === UNFRAYED_RANK)).toBe(true);
    // Un voxel jamais effiloché reste hors du seuil du liseré, même au maximum.
    expect(FIN_ROT_LOSS_SHARE + FIN_ROT_EDGE).toBeLessThan(UNFRAYED_RANK);
  });

  it('au maximum, le liseré touche aussi le bord des nageoires du corps (#509)', () => {
    // Corydora : voxels de nageoire (`f`) au bord du profil du corps.
    const body = createFishGeometry(CORYDORA, 'body').getAttribute(FRAY_ATTRIBUTE);
    const ranks = Array.from({ length: body.count }, (_, i) => body.getX(i));
    const edge = FIN_ROT_LOSS_SHARE + FIN_ROT_EDGE;
    expect(ranks.some((r) => r < edge)).toBe(true);
    // Le corps n'est jamais troué : la plupart des voxels du corps restent hors du seuil.
    expect(ranks.filter((r) => r < FIN_ROT_LOSS_SHARE).length).toBeLessThan(ranks.length / 10);
  });

  it('shader : voxels perdus et liseré gardés par une intensité non nulle, couleur de la palette', () => {
    const shader = withFinRot(ShaderLib.basic.vertexShader);
    expect(shader).toContain(`attribute vec4 ${SIGNS_A_ATTRIBUTE};`);
    expect(shader).toContain(`attribute float ${FRAY_ATTRIBUTE};`);
    const begin = shader.indexOf('#include <begin_vertex>');
    expect(shader.indexOf('transformed = vec3( 0.0 )', begin)).toBeGreaterThan(begin);
    expect(shader.split(`${FIN_ROT_SIGN} > 0.0`).length - 1).toBe(2);
    expect(shader).toContain(FIN_ROT_LOSS_SHARE.toFixed(4));
    expect(FIN_ROT_EDGE_COLOR).toBe(PALETTE.sableClair);
    expect(() => withFinRot('#include <color_vertex>')).toThrow(/begin_vertex/);
    expect(() => withFinRot('#include <begin_vertex>')).toThrow(/color_vertex/);
  });
});

describe('FishLayer : velours (#532)', () => {
  it('intensité : 0 sain, en incubation ou invalide ; du minimum à 1 ensuite', () => {
    for (const velvet of [undefined, 0, VELVET_VISIBLE_AT - 1, Number.NaN, -5, VELVET_MAX + 1]) {
      expect(velvetVeil(velvet), `velvet = ${velvet}`).toBe(0);
    }
    expect(velvetVeil(VELVET_VISIBLE_AT)).toBe(VELVET_MIN);
    expect(velvetVeil(VELVET_MAX)).toBe(1);
  });

  it('intensité par instance, partagée par le corps et la queue', () => {
    const layer = new FishLayer(NEON, 4);
    const healthy = fishAfterSteps(0, 1);
    const sick: Fish = { ...fishAfterSteps(1, 1), velvet: VELVET_MAX };
    layer.update([healthy, sick], 1);
    expect(layer.velvetVeilAt(0)).toBe(0);
    expect(layer.velvetVeilAt(1)).toBe(1);
    const [body, tail] = layer.object.children as Mesh[];
    expect(body.geometry.getAttribute(SIGNS_A_ATTRIBUTE)).toBe(
      tail.geometry.getAttribute(SIGNS_A_ATTRIBUTE),
    );
    expect(VELVET_SIGN).toBe(`${SIGNS_A_ATTRIBUTE}.z`);
    layer.dispose();
  });

  it('shader : voile gardé par une intensité non nulle, rang de taché déclaré une seule fois', () => {
    const shader = withVelvet(ShaderLib.basic.vertexShader);
    expect(shader).toContain(`attribute vec4 ${SIGNS_A_ATTRIBUTE};`);
    expect(shader.split(`${VELVET_SIGN} > 0.0`).length - 1).toBe(1);
    expect(shader).toContain(VELVET_VEIL.toFixed(4));
    expect(shader).toContain(VELVET_DUST_SHARE.toFixed(4));
    // #556 : la poussière épargne les voxels saturés (rouge et bleu du néon), dans la garde.
    expect(shader).toContain(`< ${VELVET_SPARED_SATURATION.toFixed(4)}`);
    expect(shader.indexOf('aqfishVelvetSat')).toBeGreaterThan(
      shader.indexOf(`${VELVET_SIGN} > 0.0`),
    );
    expect(VELVET_SPARED_SATURATION).toBeGreaterThan(0);
    expect(VELVET_SPARED_SATURATION).toBeLessThan(0.75);
    const both = withIchSpots(withVelvet(ShaderLib.basic.vertexShader));
    expect(both.match(new RegExp(`attribute float ${SPOT_ATTRIBUTE};`, 'g'))?.length).toBe(1);
    expect(() => withVelvet('void main() {}')).toThrow(/color_vertex/);
  });

  it('poussière dorée à l’autre bout du rang que les points blancs ; couleur distincte', () => {
    expect(ICH_SPOT_SHARE).toBeLessThanOrEqual(1 - VELVET_DUST_SHARE);
    expect(VELVET_COLOR).toBe(PALETTE.koiOr);
    expect(VELVET_COLOR).not.toBe(ICH_SPOT_COLOR);
    expect(VELVET_COLOR).not.toBe(FIN_ROT_EDGE_COLOR);
  });
});

describe('FishLayer : champignons (#548)', () => {
  it('intensité : 0 sain, au début ou invalide ; du minimum à 1 ensuite', () => {
    for (const fungus of [undefined, 0, FUNGUS_VISIBLE_AT - 1, Number.NaN, -5, FUNGUS_MAX + 1]) {
      expect(fungusTufts(fungus), `fungus = ${fungus}`).toBe(0);
    }
    expect(fungusTufts(FUNGUS_VISIBLE_AT)).toBe(FUNGUS_MIN);
    expect(fungusTufts(FUNGUS_MAX)).toBe(1);
  });

  it('intensité par instance, partagée par le corps et la queue', () => {
    const layer = new FishLayer(NEON, 4);
    const healthy = fishAfterSteps(0, 1);
    const sick: Fish = { ...fishAfterSteps(1, 1), fungus: FUNGUS_MAX };
    layer.update([healthy, sick], 1);
    expect(layer.fungusTuftsAt(0)).toBe(0);
    expect(layer.fungusTuftsAt(1)).toBe(1);
    const [body, tail] = layer.object.children as Mesh[];
    expect(FUNGUS_SIGN).toBe(`${SIGNS_B_ATTRIBUTE}.x`);
    // Champignons aussi sur la queue (tampon à part, même intensité).
    const tailSigns = tail.geometry.getAttribute(SIGNS_B_ATTRIBUTE);
    expect(body.geometry.getAttribute(SIGNS_B_ATTRIBUTE).getX(1)).toBe(1);
    expect(tailSigns.getX(1)).toBe(1);
    expect(tailSigns.getX(0)).toBe(0);
    layer.dispose();
  });

  it('shader : coton gardé par une intensité non nulle, rangs déclarés une seule fois', () => {
    const shader = withFungus(ShaderLib.basic.vertexShader);
    expect(shader).toContain(`attribute vec4 ${SIGNS_B_ATTRIBUTE};`);
    expect(shader.split(`${FUNGUS_SIGN} > 0.0`).length - 1).toBe(1);
    expect(shader).toContain(FUNGUS_TUFT_SHARE.toFixed(4));
    expect(shader).toContain(FUNGUS_PATCH_SHARE.toFixed(4));
    const all = withIchSpots(withVelvet(withFinRot(withFungus(ShaderLib.basic.vertexShader))));
    expect(all.match(new RegExp(`attribute float ${SPOT_ATTRIBUTE};`, 'g'))?.length).toBe(1);
    expect(all.split(`attribute vec4 ${SIGNS_A_ATTRIBUTE};`).length - 1).toBe(1);
    expect(all.split(`attribute vec4 ${SIGNS_B_ATTRIBUTE};`).length - 1).toBe(1);
    expect(all.match(new RegExp(`attribute float ${FRAY_ATTRIBUTE};`, 'g'))?.length).toBe(1);
    expect(() => withFungus('void main() {}')).toThrow(/color_vertex/);
  });

  it('coton juste au-dessus des points blancs dans le rang ; couleur distincte', () => {
    expect(ICH_SPOT_SHARE + FUNGUS_PATCH_SHARE).toBeLessThanOrEqual(1);
    expect(FUNGUS_COLOR).toBe(PALETTE.texteInterface);
    for (const other of [ICH_SPOT_COLOR, FIN_ROT_EDGE_COLOR, VELVET_COLOR]) {
      expect(FUNGUS_COLOR).not.toBe(other);
    }
  });
});

describe('FishLayer : alevins (#459, #566)', () => {
  it('pâleur par instance : alevin pâle qui se colore, adulte à 0 ; échelle par jalon', () => {
    const layer = new FishLayer(NEON, 8);
    const base = fishAfterSteps(0, 1);
    const stage = FRY_GROWTH_TIME / FRY_STAGES;
    const fishes: Fish[] = [
      base,
      ...[0, 1, 2].map((s) => ({ ...fishAfterSteps(s + 1, 1), growth: s * stage })),
    ];
    layer.update(fishes, 1);
    expect(layer.fryPallorAt(0)).toBe(0);
    const pallors = [1, 2, 3].map((i) => layer.fryPallorAt(i));
    expect(pallors).toEqual(FRY_PALLORS.map((p) => Math.fround(p)));
    expect(pallors[0]).toBeGreaterThan(pallors[1]);
    expect(pallors[1]).toBeGreaterThan(pallors[2]);
    const scales = [1, 2, 3].map((i) => {
      const m = layer.bodyMatrixAt(i, new Matrix4());
      return new Vector3().setFromMatrixColumn(m, 0).length();
    });
    scales.forEach((s, i) => expect(s).toBeCloseTo(FRY_SCALES[i], 6));
    const [body, tail] = layer.object.children as Mesh[];
    expect(FRY_PALE_SIGN).toBe(`${SIGNS_B_ATTRIBUTE}.y`);
    // La queue pâlit comme le corps (tampon à part, même pâleur).
    const tailSigns = tail.geometry.getAttribute(SIGNS_B_ATTRIBUTE);
    const bodySigns = body.geometry.getAttribute(SIGNS_B_ATTRIBUTE);
    [0, 1, 2, 3].forEach((i) => expect(tailSigns.getY(i)).toBe(bodySigns.getY(i)));
    layer.dispose();
  });

  it('jeune né au bac (#876) : taille selon l’âge au temps affiché, adulte à 1', () => {
    const layer = new FishLayer(NEON, 8);
    const time = 50_000;
    const ages = [FRY_GROWTH_TIME, (FRY_GROWTH_TIME + GROWTH_SECONDS) / 2, GROWTH_SECONDS];
    const fishes: Fish[] = [
      fishAfterSteps(0, 1),
      ...ages.map((age, i) => ({ ...fishAfterSteps(i + 1, 1), bornAt: time - age })),
    ];
    const frame = { time, landedFood: false, motion: 1 };
    layer.update(fishes, 1, 0, frame);
    const scales = [0, 1, 2, 3].map((i) => {
      const m = layer.bodyMatrixAt(i, new Matrix4());
      return new Vector3().setFromMatrixColumn(m, 0).length();
    });
    expect(scales[0]).toBeCloseTo(1, 6);
    expect(scales[1]).toBeCloseTo(JUVENILE_START_SCALE, 6);
    expect(scales[2]).toBeCloseTo((JUVENILE_START_SCALE + 1) / 2, 6);
    expect(scales[3]).toBeCloseTo(1, 6);
    // Sans temps affiché : taille adulte, comme avant (#459).
    layer.update(fishes, 1);
    const m = layer.bodyMatrixAt(1, new Matrix4());
    expect(new Vector3().setFromMatrixColumn(m, 0).length()).toBeCloseTo(1, 6);
    layer.dispose();
  });

  it('shader : mélange au sable gardé par une pâleur non nulle, exécuté avant le ternissement', () => {
    expect(FRY_PALE_COLOR).toBe(PALETTE.sable);
    const shader = withFryPallor(withDullness(ShaderLib.basic.vertexShader));
    expect(shader).toContain(`attribute vec4 ${SIGNS_B_ATTRIBUTE};`);
    expect(shader.split(`${FRY_PALE_SIGN} > 0.0`).length - 1).toBe(1);
    expect(shader.indexOf(FRY_PALE_SIGN + ' > 0.0')).toBeLessThan(shader.indexOf(`${DULL_SIGN} *`));
    expect(() => withFryPallor('void main() {}')).toThrow(/color_vertex/);
  });
});

describe('FishLayer : hydropisie (#565)', () => {
  it('gonflement : 0 sain, au début ou invalide ; du minimum à 1 au stade avancé', () => {
    for (const dropsy of [undefined, 0, DROPSY_VISIBLE_AT - 1, Number.NaN, -5, DROPSY_MAX + 1]) {
      expect(dropsyBelly(dropsy), `dropsy = ${dropsy}`).toBe(0);
    }
    expect(dropsyBelly(DROPSY_VISIBLE_AT)).toBe(DROPSY_MIN);
    expect(dropsyBelly(DROPSY_ADVANCED_AT)).toBe(1);
    expect(dropsyBelly(DROPSY_MAX)).toBe(1);
  });

  it('écailles : 0 avant le stade avancé, du minimum à 1 ensuite', () => {
    for (const dropsy of [undefined, 0, DROPSY_ADVANCED_AT - 1, Number.NaN, DROPSY_MAX + 1]) {
      expect(dropsyRaisedScales(dropsy), `dropsy = ${dropsy}`).toBe(0);
    }
    expect(dropsyRaisedScales(DROPSY_ADVANCED_AT)).toBe(DROPSY_SCALE_MIN);
    expect(dropsyRaisedScales(DROPSY_MAX)).toBe(1);
  });

  it('par instance sur le corps ; la queue lit des zéros', () => {
    const layer = new FishLayer(NEON, 4);
    const healthy = fishAfterSteps(0, 1);
    const sick: Fish = { ...fishAfterSteps(1, 1), dropsy: DROPSY_MAX };
    layer.update([healthy, sick], 1);
    expect(layer.dropsyAt(0)).toEqual([0, 0]);
    expect(layer.dropsyAt(1)).toEqual([1, 1]);
    const [body, tail] = layer.object.children as Mesh[];
    const bodyAttr = body.geometry.getAttribute(SIGNS_B_ATTRIBUTE);
    const tailAttr = tail.geometry.getAttribute(SIGNS_B_ATTRIBUTE);
    expect(bodyAttr).not.toBe(tailAttr);
    expect(bodyAttr.itemSize).toBe(4);
    expect([DROPSY_BELLY_SIGN, DROPSY_SCALES_SIGN]).toEqual([
      `${SIGNS_B_ATTRIBUTE}.z`,
      `${SIGNS_B_ATTRIBUTE}.w`,
    ]);
    for (let i = 0; i < 4; i++) {
      expect([tailAttr.getZ(i), tailAttr.getW(i)]).toEqual([0, 0]);
    }
    layer.dispose();
  });

  it('shader : gardes non nulles, ventre et écailles, sans attribut de sommet de plus', () => {
    const shader = withDropsy(ShaderLib.basic.vertexShader);
    expect(shader).toContain(`attribute vec4 ${SIGNS_B_ATTRIBUTE};`);
    expect(shader).toContain(`uniform float ${BODY_HALF_UNIFORM};`);
    expect(shader).toContain(`${DROPSY_BELLY_SIGN} > 0.0`);
    expect(shader).toContain(`${DROPSY_SCALES_SIGN} > 0.0`);
    expect(shader).toContain(DROPSY_BELLY_SWELL.toFixed(4));
    expect(shader).toContain(DROPSY_WIDTH_SWELL.toFixed(4));
    expect(shader).toContain(DROPSY_SCALE_SHARE.toFixed(4));
    // Rang de taché et les deux attributs groupés des signes.
    expect(shader.match(/^attribute /gm)?.length).toBe(
      (ShaderLib.basic.vertexShader.match(/^attribute /gm)?.length ?? 0) + 3,
    );
    expect(() => withDropsy('void main() {}')).toThrow(/color_vertex/);
    expect(() => withDropsy('#include <color_vertex>')).toThrow(/begin_vertex/);
  });

  it('écailles au-dessus des bandes des points blancs et des champignons ; couleur distincte', () => {
    expect(DROPSY_SCALE_LOW).toBe(ICH_SPOT_SHARE + FUNGUS_PATCH_SHARE);
    expect(DROPSY_SCALE_LOW + DROPSY_SCALE_SHARE).toBeLessThanOrEqual(1);
    expect(DROPSY_SCALE_COLOR).toBe(PALETTE.sableSombre);
    for (const other of [ICH_SPOT_COLOR, FIN_ROT_EDGE_COLOR, VELVET_COLOR, FUNGUS_COLOR]) {
      expect(DROPSY_SCALE_COLOR).not.toBe(other);
    }
  });
});
