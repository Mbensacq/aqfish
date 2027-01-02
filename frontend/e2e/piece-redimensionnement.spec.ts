import { expect, test, type Page } from '@playwright/test';

import { SAVE_STORAGE_KEY } from '../src/app/core/save-storage/save-storage';
import { DEFAULT_ROOM, type RoomItem } from '../src/app/sim/room';
import { roomArea } from '../src/app/sim/room-furniture';
import { refitRoom } from '../src/app/sim/room-refit';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { DEFAULT_TANK, TANK_LIMITS } from '../src/app/sim/tank';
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

/** Sauvegarde du bac tropical avec la pièce `room`, posée au premier chargement seulement. */
async function preloadRoom(page: Page, room: typeof ROOM): Promise<void> {
  const save = serializeWorld(createDefaultWorld(42), { ...DEFAULT_SAVE_SETTINGS, room });
  await page.addInitScript(
    ([key, text]) => {
      // Au premier chargement seulement : le rechargement relit la sauvegarde de la page.
      if (localStorage.getItem(key) === null) {
        localStorage.setItem(key, text);
      }
    },
    [SAVE_STORAGE_KEY, save],
  );
}

test.describe('Meubles de la pièce au redimensionnement du bac (#200)', () => {
  // Chaque vue recréée coûte une vingtaine de secondes en rendu logiciel.
  test.setTimeout(300_000);

  test('bac allongé : la table gênée s’écarte avec son pot, puis le rechargement la retrouve', async ({
    page,
  }) => {
    await preloadRoom(page, ROOM);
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

  test('bac rétréci, pièce masquée : le canapé quitte le mur et y reste ensuite', async ({
    page,
  }) => {
    // Canapé contre le mur de gauche du bac par défaut : le bac rétréci rapproche ce mur.
    const againstWall: RoomItem = {
      ...SOFA,
      x: Math.round((roomArea(DEFAULT_TANK).minX + 0.45) * 100) / 100,
    };
    const hidden = { ...ROOM, shown: false, items: [againstWall] };
    const narrow = { ...DEFAULT_TANK, width: TANK_LIMITS.width.min };
    const expected = refitRoom(hidden, narrow).items;
    expect(expected).not.toEqual(hidden.items);

    await preloadRoom(page, hidden);
    const errors = await openScene(page);
    await startEditing(page);
    const width = page.locator('[data-dimension="width"]');
    await width.fill(String(Math.round(TANK_LIMITS.width.min * 100)));
    await expect(host(page)).toHaveAttribute(
      'data-aqfish-tank',
      `${TANK_LIMITS.width.min}:0.6:0.5`,
    );
    expect(await savedItems(page)).toEqual(expected);

    // Le bac reprend sa taille : le canapé ne revient pas au mur (ADR 0234).
    await width.fill(String(Math.round(DEFAULT_TANK.width * 100)));
    await expect(host(page)).toHaveAttribute('data-aqfish-tank', `${DEFAULT_TANK.width}:0.6:0.5`);
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    expect(await savedItems(page)).toEqual(expected);
    expect(errors).toEqual([]);
  });
});
