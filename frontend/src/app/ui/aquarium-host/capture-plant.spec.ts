import { parseCaptureParams } from '../../core/capture/capture-params';
import { decorElevation, rockSpheres } from '../../sim/decor';
import { DEFAULT_ROOM } from '../../sim/room';
import { SAND_THICKNESS } from '../../sim/tank';
import { createDefaultWorld } from '../../sim/world';
import { CAPTURE_PLANT_SCALE } from './capture-plant';
import { createStartupWorld } from './startup-world';

describe('plante seule de capture, plante= (#968)', () => {
  const start = (search: string) =>
    createStartupWorld(parseCaptureParams(search), DEFAULT_ROOM).world;

  it('plante de sol : seule dans le décor, au milieu, sur le sable', () => {
    const { decor } = start('?capture=1&plante=sagittaire');
    expect(decor).toHaveLength(1);
    expect(decor[0]).toMatchObject({
      kind: 'plant',
      form: 'tuft',
      species: 'sagittaire',
      x: 0,
      scale: CAPTURE_PLANT_SCALE,
    });
    expect(decorElevation(decor[0])).toBe(0);
  });

  it('épiphyte : posée sur une roche, au haut de la roche à sa verticale', () => {
    const { decor } = start('?capture=1&plante=anubias-nana');
    expect(decor.map((d) => d.kind)).toEqual(['rock', 'plant']);
    const [rock, plant] = decor;
    expect(plant.species).toBe('anubias-nana');
    const elevation = decorElevation(plant);
    expect(elevation).toBeGreaterThan(0);
    const top = Math.max(
      ...rockSpheres(rock)
        .filter((s) => Math.hypot(s.x - plant.x, s.z - plant.z) < s.radius)
        .map((s) => s.y + Math.sqrt(s.radius ** 2 - (s.x - plant.x) ** 2 - (s.z - plant.z) ** 2)),
    );
    expect(SAND_THICKNESS + elevation).toBeCloseTo(top, 5);
  });

  it('plante flottante : son espèce, seule', () => {
    const { decor } = start('?capture=1&plante=salvinia');
    expect(decor).toHaveLength(1);
    expect(decor[0].form).toBe('floating');
  });

  it('espèce inconnue ou hors capture : décor par défaut', () => {
    expect(start('?capture=1&plante=rose').decor).toEqual(createDefaultWorld(42).decor);
    expect(start('?plante=anubias-nana').decor).toEqual(createDefaultWorld(42).decor);
  });
});
