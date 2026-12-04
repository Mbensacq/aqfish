import { CAMERA_PRESETS } from '../capture/capture-params';
import {
  COMMAND_GROUPS,
  FREE_MOVE_COMMANDS,
  GESTURE_COMMANDS,
  KEY_COMMANDS,
  ORBIT_MOUSE_BUTTONS,
  VIEW_COMMAND_PRESETS,
  commandKey,
  freeMoveAxes,
  freeMoveAxesInto,
  freeMoveFor,
  helpSections,
  keyCommand,
  keyCommandFor,
  orbitGestures,
  type KeyCommandId,
} from './commands';

describe('commandes (#74)', () => {
  it('déclare chaque raccourci attendu, une seule fois, avec sa touche', () => {
    expect(KEY_COMMANDS.map((command) => [command.id, command.key])).toEqual([
      ['vue-dessus', '1'],
      ['vue-dessous', '2'],
      ['vue-face', '3'],
      ['vue-cote', '4'],
      ['vue-trois-quarts', '5'],
      ['camera-libre', 'l'],
      ['pixel-art', 'p'],
      ['pluie', 'r'],
      ['masquer-interface', 'i'],
      ['horloge', 'h'],
      ['plein-jour', 'j'],
      ['nuit', 'n'],
      ['nourrir', 'g'],
      ['aide', '?'],
    ]);
  });

  it('identifiants et touches uniques ; touches en minuscules, une seule touche chacune', () => {
    const ids = KEY_COMMANDS.map((command) => command.id);
    const keys = KEY_COMMANDS.map((command) => command.key);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(keys).size).toBe(keys.length);
    for (const command of KEY_COMMANDS) {
      expect(command.key).toBe(command.key.toLowerCase());
      expect([...command.key]).toHaveLength(1);
      expect(command.display.toLowerCase()).toBe(command.key);
      expect(command.description.trim()).not.toBe('');
    }
  });

  it('jamais deux commandes sur la même touche : P reste le pixel art, R la pluie (#106)', () => {
    const byKey = new Map<string, string[]>();
    for (const command of KEY_COMMANDS) {
      byKey.set(command.key, [...(byKey.get(command.key) ?? []), command.id]);
    }
    const shared = [...byKey].filter(([, ids]) => ids.length > 1);
    expect(shared).toEqual([]);
    expect(keyCommandFor('P')?.id).toBe('pixel-art');
    expect(keyCommandFor('r')?.id).toBe('pluie');
    expect(keyCommandFor('R')?.group).toBe('affichage');
  });

  it('chaque commande appartient à un groupe déclaré ; aucun groupe orphelin', () => {
    const groups = new Set(COMMAND_GROUPS.map((group) => group.id));
    expect(groups.size).toBe(COMMAND_GROUPS.length);
    for (const command of [...KEY_COMMANDS, ...GESTURE_COMMANDS]) {
      expect(groups.has(command.group)).toBe(true);
    }
    expect(helpSections().map((section) => section.id)).toEqual(
      COMMAND_GROUPS.map((group) => group.id),
    );
  });

  it('keyCommandFor : insensible à la casse, null pour une touche non déclarée', () => {
    expect(keyCommandFor('p')?.id).toBe('pixel-art');
    expect(keyCommandFor('P')?.id).toBe('pixel-art');
    expect(keyCommandFor('N')?.id).toBe('nuit');
    expect(keyCommandFor('?')?.id).toBe('aide');
    expect(keyCommandFor('3')?.id).toBe('vue-face');
    for (const key of ['', 'x', '6', '0', ',', 'Escape', 'F1', 'pp', ' ']) {
      expect(keyCommandFor(key)).toBeNull();
    }
  });

  it('keyCommand / commandKey : lève une erreur pour un identifiant non déclaré', () => {
    expect(commandKey('horloge')).toBe('h');
    expect(keyCommand('aide').display).toBe('?');
    expect(() => keyCommand('inconnue' as KeyCommandId)).toThrow(/non déclarée/);
  });

  it('les 5 vues couvrent exactement les préréglages du contrat de capture', () => {
    expect(Object.values(VIEW_COMMAND_PRESETS).sort()).toEqual([...CAMERA_PRESETS].sort());
    for (const id of Object.keys(VIEW_COMMAND_PRESETS)) {
      expect(keyCommand(id as KeyCommandId).group).toBe('vues');
    }
  });

  describe('gestes de la caméra orbitale', () => {
    it('réglage actuel : gauche tourne, molette (milieu) zoome, droit déplace', () => {
      expect(ORBIT_MOUSE_BUTTONS).toEqual({ left: 'rotate', middle: 'dolly', right: 'pan' });
      const byId = new Map(GESTURE_COMMANDS.map((gesture) => [gesture.id, gesture]));
      expect(byId.get('souris-gauche')?.description).toBe('Tourner autour du bac');
      expect(byId.get('souris-molette')?.description).toBe('Zoomer');
      expect(byId.get('souris-droit')?.description).toBe('Déplacer la vue');
      expect(byId.get('souris-milieu')?.description).toBe('Rapprocher ou éloigner');
      expect(byId.get('souris-maj')?.description).toBe('Déplacer la vue');
      expect(byId.get('tactile-un-doigt')?.description).toBe('Tourner autour du bac');
      expect(byId.get('tactile-deux-doigts')?.description).toMatch(/zoomer.*déplacer/);
    });

    it('nourrissage (#67) : un clic ou un toucher sur l’eau dépose des granulés, touche G', () => {
      const byId = new Map(GESTURE_COMMANDS.map((gesture) => [gesture.id, gesture]));
      expect(byId.get('souris-clic')?.description).toMatch(/granulés/);
      expect(byId.get('tactile-toucher')?.description).toMatch(/granulés/);
      expect(keyCommandFor('G')?.id).toBe('nourrir');
      expect(keyCommand('nourrir').group).toBe('nourriture');
    });

    it('raclette (#476, #488) : un clic sur le bac, raclette en main, gratte les algues', () => {
      const byId = new Map(GESTURE_COMMANDS.map((gesture) => [gesture.id, gesture]));
      const scrape = byId.get('souris-raclette');
      expect(scrape?.group).toBe('souris');
      expect(scrape?.gesture).toBe('Clic sur le bac');
      expect(scrape?.description).toMatch(/raclette en main/i);
      expect(scrape?.description).toMatch(/algues/);
      // Une ligne de l'aide-mémoire, comme les autres descriptions.
      expect(scrape?.description.length).toBeLessThanOrEqual(38);
      const souris = helpSections().find((section) => section.id === 'souris');
      const ids = souris?.entries.map((entry) => entry.id) ?? [];
      expect(ids.indexOf('souris-raclette')).toBe(ids.indexOf('souris-clic') + 1);
    });

    it('sécateur (#477, #494) : un clic ou un toucher sur une plante la taille au sécateur', () => {
      const byId = new Map(GESTURE_COMMANDS.map((gesture) => [gesture.id, gesture]));
      const mouse = byId.get('souris-secateur');
      const touch = byId.get('tactile-secateur');
      expect(mouse?.group).toBe('souris');
      expect(mouse?.gesture).toBe('Clic sur une plante');
      expect(touch?.group).toBe('tactile');
      expect(touch?.gesture).toBe('Toucher une plante');
      for (const gesture of [mouse, touch]) {
        expect(gesture?.description).toBe('Tailler au sécateur');
      }
      const sections = helpSections();
      const souris = sections.find((section) => section.id === 'souris');
      const ids = souris?.entries.map((entry) => entry.id) ?? [];
      expect(ids.indexOf('souris-secateur')).toBe(ids.indexOf('souris-raclette') + 1);
      const tactile = sections.find((section) => section.id === 'tactile');
      const touchIds = tactile?.entries.map((entry) => entry.id) ?? [];
      expect(touchIds.indexOf('tactile-secateur')).toBe(touchIds.indexOf('tactile-toucher') + 1);
    });

    it('repérer les animaux (#919, #991) : survol à la souris, toucher bref, après le sécateur', () => {
      const byId = new Map(GESTURE_COMMANDS.map((gesture) => [gesture.id, gesture]));
      const mouse = byId.get('souris-animal');
      const touch = byId.get('tactile-animal');
      expect(mouse?.group).toBe('souris');
      expect(mouse?.gesture).toBe('Survoler un animal');
      expect(touch?.group).toBe('tactile');
      expect(touch?.gesture).toBe('Toucher un animal');
      for (const gesture of [mouse, touch]) {
        expect(gesture?.description).toBe('Cartel : nom et fiche');
      }
      const ids = GESTURE_COMMANDS.map((gesture) => gesture.id);
      expect(ids.indexOf('souris-animal')).toBe(ids.indexOf('souris-secateur') + 1);
      expect(ids.indexOf('tactile-animal')).toBe(ids.indexOf('tactile-secateur') + 1);
      // Les gestes de la caméra au doigt restent les derniers.
      expect(ids.at(-1)).toBe('tactile-deux-doigts');
    });

    it('les libellés suivent le réglage des boutons (pas de description en dur)', () => {
      const swapped = orbitGestures(
        { left: 'pan', middle: 'dolly', right: 'rotate' },
        { one: 'pan', two: 'dolly-rotate' },
      );
      const byId = new Map(swapped.map((gesture) => [gesture.id, gesture]));
      expect(byId.get('souris-gauche')?.description).toBe('Déplacer la vue');
      expect(byId.get('souris-droit')?.description).toBe('Tourner autour du bac');
      expect(byId.has('souris-maj')).toBe(false);
      expect(byId.get('tactile-un-doigt')?.description).toBe('Déplacer la vue');
      expect(byId.get('tactile-deux-doigts')?.description).toMatch(/tourner/);
    });

    it('identifiants uniques, gestes non vides', () => {
      const ids = GESTURE_COMMANDS.map((gesture) => gesture.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const gesture of GESTURE_COMMANDS) {
        expect(gesture.gesture.trim()).not.toBe('');
      }
    });
  });

  describe('caméra libre (#343)', () => {
    it('touche L, sur une ligne du groupe « Vues », qui résume les déplacements', () => {
      expect(keyCommandFor('L')?.id).toBe('camera-libre');
      const command = keyCommand('camera-libre');
      expect(command.group).toBe('vues');
      // Tient sur une ligne de l'aide-mémoire, comme la plus longue description existante.
      expect(command.description.length).toBeLessThanOrEqual(38);
      const vues = helpSections().find((section) => section.id === 'vues');
      expect(vues?.entries.map((entry) => entry.label)).toEqual(['1', '2', '3', '4', '5', 'L']);
      // Chaque déplacement y est nommé par sa touche AZERTY ; l'orientation par le geste.
      const text = command.description.toLowerCase();
      expect(text).toContain('zqsd');
      expect(text).toContain('e/c');
      expect(text).toContain('glisser');
      for (const move of FREE_MOVE_COMMANDS) {
        expect('zqsdec', move.id).toContain(move.keys[0]);
      }
    });

    it('déplacements : AZERTY, QWERTY et flèches, insensibles à la casse', () => {
      expect(freeMoveFor('z')).toBe('avancer');
      expect(freeMoveFor('W')).toBe('avancer');
      expect(freeMoveFor('ArrowUp')).toBe('avancer');
      expect(freeMoveFor('q')).toBe('gauche');
      expect(freeMoveFor('A')).toBe('gauche');
      expect(freeMoveFor('ArrowRight')).toBe('droite');
      expect(freeMoveFor('PageUp')).toBe('monter');
      expect(freeMoveFor('c')).toBe('descendre');
      for (const key of ['', 'x', 'l', 'p', ' ', 'Escape', 'zz']) {
        expect(freeMoveFor(key)).toBeNull();
      }
    });

    it('aucune touche de déplacement ne reprend un raccourci, ni deux déplacements une touche', () => {
      const moveKeys = FREE_MOVE_COMMANDS.flatMap((command) => command.keys);
      expect(new Set(moveKeys).size).toBe(moveKeys.length);
      for (const key of moveKeys) {
        expect(key).toBe(key.toLowerCase());
        expect(keyCommandFor(key), key).toBeNull();
      }
    });

    it('freeMoveAxesInto : même consigne, écrite dans le tampon fourni (#352)', () => {
      const out = { forward: 9, strafe: 9, vertical: 9 };
      expect(freeMoveAxesInto(new Set(['avancer', 'gauche', 'monter']), out)).toBe(out);
      expect(out).toEqual({ forward: 1, strafe: -1, vertical: 1 });
      expect(freeMoveAxesInto(new Set(['avancer', 'reculer']), out)).toBe(out);
      expect(out).toEqual(freeMoveAxes(new Set(['avancer', 'reculer'])));
    });

    it('freeMoveAxes : chaque axe, sens opposés annulés, aucune touche au repos', () => {
      expect(freeMoveAxes(new Set())).toEqual({ forward: 0, strafe: 0, vertical: 0 });
      expect(freeMoveAxes(new Set(['avancer', 'droite', 'descendre']))).toEqual({
        forward: 1,
        strafe: 1,
        vertical: -1,
      });
      expect(freeMoveAxes(new Set(['reculer', 'gauche', 'monter']))).toEqual({
        forward: -1,
        strafe: -1,
        vertical: 1,
      });
      expect(freeMoveAxes(new Set(['avancer', 'reculer']))).toEqual({
        forward: 0,
        strafe: 0,
        vertical: 0,
      });
    });
  });

  describe('helpSections', () => {
    it('contient chaque touche et chaque geste exactement une fois', () => {
      const entries = helpSections().flatMap((section) => section.entries);
      expect(entries.filter((entry) => entry.kind === 'touche').map((entry) => entry.id)).toEqual(
        KEY_COMMANDS.map((command) => command.id),
      );
      expect(entries.filter((entry) => entry.kind === 'geste').map((entry) => entry.id)).toEqual(
        GESTURE_COMMANDS.map((gesture) => gesture.id),
      );
    });

    it('affiche la touche telle que déclarée (majuscule) et l’ordre des groupes', () => {
      const sections = helpSections();
      expect(sections.map((section) => section.title)).toEqual([
        'Vues',
        'Affichage',
        'Heure',
        'Nourriture',
        'Souris',
        'Écran tactile',
        'Aide',
      ]);
      expect(sections[2].entries.map((entry) => entry.label)).toEqual(['H', 'J', 'N']);
    });

    it('omet les groupes vides', () => {
      expect(helpSections([], [])).toEqual([]);
      expect(helpSections([keyCommand('aide')], []).map((section) => section.id)).toEqual(['aide']);
    });
  });
});
