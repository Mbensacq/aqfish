import { waterVolume } from '../sim/tank';
import { glassEntryPoint } from './glass-pick';

const WATER = waterVolume({ width: 0.6, height: 0.36, depth: 0.3 });
const MID_Y = (WATER.minY + WATER.maxY) / 2;

describe('glassEntryPoint : entrée du rayon par une vitre (#905)', () => {
  it('rayon de face : entre par la vitre avant, au z maximal', () => {
    const point = glassEntryPoint([0.1, MID_Y, 2], [0, 0, -1], WATER);
    expect(point).not.toBeNull();
    expect(point!.z).toBeCloseTo(WATER.maxZ, 12);
    expect(point!.x).toBeCloseTo(0.1, 12);
    expect(point!.y).toBeCloseTo(MID_Y, 12);
  });

  it('rayon de côté : entre par la vitre latérale', () => {
    const point = glassEntryPoint([-2, MID_Y, 0], [1, 0, 0], WATER);
    expect(point!.x).toBeCloseTo(WATER.minX, 12);
  });

  it('rayon de dessus : entre par la surface, pas une vitre', () => {
    expect(glassEntryPoint([0, 2, 0], [0, -1, 0], WATER)).toBeNull();
  });

  it('rayon de dessous : entre par le fond, pas une vitre', () => {
    expect(glassEntryPoint([0, -2, 0], [0, 1, 0], WATER)).toBeNull();
  });

  it('rayon au-dessus de l’eau : manque le volume', () => {
    expect(glassEntryPoint([0, WATER.maxY + 0.1, 2], [0, 0, -1], WATER)).toBeNull();
  });

  it('rayon qui s’éloigne du bac : aucun point', () => {
    expect(glassEntryPoint([0, MID_Y, 2], [0, 0, 1], WATER)).toBeNull();
  });

  it('origine dans l’eau : aucun point', () => {
    expect(glassEntryPoint([0, MID_Y, 0], [0, 0, 1], WATER)).toBeNull();
  });

  it('entrées non finies : aucun point', () => {
    expect(glassEntryPoint([Number.NaN, MID_Y, 2], [0, 0, -1], WATER)).toBeNull();
    expect(glassEntryPoint([0, MID_Y, 2], [0, 0, Number.NaN], WATER)).toBeNull();
  });
});
