// Simulations longues de `quarantine.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { BACTERIA_STARTER_SECONDS } from './bacteria-starter';
import { SIM_DT } from './constants';
import { doseTankStarter, QUARANTINE_TANK_SIZE } from './quarantine';
import { addTank, createRoom, findTank, type RoomState } from './room-state';
import { advance } from './world';
import type { World } from './world-types';

function worldOf(room: RoomState, id: number): World {
  return (findTank(room, id) as { world: World }).world;
}

/**
 * Pièce de test : bac 0 tropical peuplé (bac principal), bac 1 petit bac tropical posé au sol,
 * vide (la quarantaine).
 */
function roomWithQuarantine(): RoomState {
  const room = createRoom(42, ['tropical']);
  const added = addTank(room, {
    environment: 'tropical',
    size: QUARANTINE_TANK_SIZE,
    placement: { supportId: null, x: 2.5, z: 2, quarter: 0 },
    name: 'Quarantaine',
  });
  if (!added.ok) {
    throw new Error(`pose refusée : ${added.reason}`);
  }
  return added.room;
}

describe('amorce de bactéries d’un bac posé (#553)', () => {
  it('le filtre amorcé mûrit plus vite que sans amorce', () => {
    const room = roomWithQuarantine();
    const dosed = doseTankStarter(room, 1);
    if (!dosed.ok) throw new Error(dosed.message);
    const steps = Math.round(BACTERIA_STARTER_SECONDS / 4 / SIM_DT);
    const plain = advance(worldOf(room, 1), steps);
    const helped = advance(worldOf(dosed.room, 1), steps);
    expect(helped.water.filter).toBeGreaterThan(plain.water.filter + 0.05);
  }, 30_000);
});
