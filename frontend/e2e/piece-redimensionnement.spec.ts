import { expect, test, type Page } from '@playwright/test';

import { SAVE_STORAGE_KEY } from '../src/app/core/save-storage/save-storage';
import { DEFAULT_ROOM, type RoomItem } from '../src/app/sim/room';
import { refitRoom } from '../src/app/sim/room-refit';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { DEFAULT_TANK } from '../src/app/sim/tank';
import { createDefaultWorld } from '../src/app/sim/world';
import { host, openScene, projectToScreen, startEditing } from './outils-decor';

/**
 * Meubles de la pièce au redimensionnement du bac (#200, ADR 0234) : une table posée contre
 * le meuble du bac, avec son pot, s'écarte quand le bac s'allonge ; un canapé plus loin ne
 * bouge pas. Les nouvelles places se voient sans recharger, et se relisent à l'identique.
 */

const TABLE: RoomItem = { kind: 'table-basse', x: 1.12, z: 0.1, quarter: 0 };
const PLANT: RoomItem = { kind: 'plante-pot', x: 1.4, z: 0.1, quarter: 0, elevation: 0.4 };
const SOFA: RoomItem = { kind: 'canape', x: -2.2, z: 1.4, quarter: 1 };
const ROOM = { ...DEFAULT_ROOM, shown: true, items: [TABLE, PLANT, SOFA] };
const LONG_TANK = { ...DEFAULT_TANK, width: 2 };

async function savedItems(page: Page): Promise<RoomItem[]> {
  const text = await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  const data = JSON.parse(text!) as { settings: { room?: { items?: RoomItem[] } } };
  return data.settings.room?.items ?? [];
}

test.describe('Meubles de la pièce au redimensionnement du bac (#200)', () => {
  // Chaque vue recréée coûte une vingtaine de secondes en rendu logiciel.
  test.setTimeout(300_000);

  test('bac allongé : la table gênée s’écarte avec son pot, puis le rechargement la retrouve', async ({
    page,
  }) => {
    const save = serializeWorld(createDefaultWorld(42), { ...DEFAULT_SAVE_SETTINGS, room: ROOM });
    await page.addInitScript(
      ([key, text]) => {
        // Au premier chargement seulement : le rechargement relit la sauvegarde de la page.
        if (localStorage.getItem(key) === null) {
          localStorage.setItem(key, text);
        }
      },
      [SAVE_STORAGE_KEY, save],
    );
    const errors = await openScene(page);
    await expect(host(page)).toHaveAttribute('data-aqfish-room-count', '3');
    await startEditing(page);
    await page.locator('[data-dimension="width"]').fill('200');
    await expect(host(page)).toHaveAttribute('data-aqfish-tank', '2:0.6:0.5');

    const moved = await savedItems(page);
    expect(moved).toEqual([{ ...TABLE, x: 1.52 }, { ...PLANT, x: 1.8 }, SOFA]);
    expect(moved).toEqual(refitRoom(ROOM, LONG_TANK).items);

    // Affichée à sa nouvelle place : un clic sur le bout droit du plateau, hors de l'ancienne
    // emprise (x ≤ 1,62 m), choisit la table.
    await page.locator('[data-preset="front"]').click();
    await page.mouse.move(1000, 300);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, 600);
    }
    await page.waitForTimeout(500); // Recul amorti de la caméra, au temps réel.
    const corner = [1.98, -DEFAULT_ROOM.cabinetHeight + 0.39, 0.35];
    const [x, y] = await projectToScreen(page, corner);
    await page.mouse.click(x, y);
    await expect(host(page)).toHaveAttribute('data-aqfish-room-selected', '0');

    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(host(page)).toHaveAttribute('data-aqfish-tank', '2:0.6:0.5');
    await expect(host(page)).toHaveAttribute('data-aqfish-room-count', '3');
    expect(await savedItems(page)).toEqual(moved);
    expect(errors).toEqual([]);
  });
});
