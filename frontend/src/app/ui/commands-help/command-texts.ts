import {
  helpSections,
  type CommandGroupId,
  type GestureEffect,
  type GestureId,
  type KeyCommandId,
} from '../../core/commands/commands';
import type { COMMANDS_FR } from '../i18n/catalog-commands-fr';
import type { MessageKey } from '../i18n/catalog-fr';

/**
 * Textes de l'aide-mémoire des commandes (#1092, ADR 0212) : `core/commands` ne déclare que des
 * identifiants, cette table leur associe une clé du catalogue. Chaque table est complète par
 * son type (un identifiant nouveau sans clé ne compile pas).
 */

/** Clé de la partie « commandes » du catalogue (`catalog-commands-fr.ts`). */
export type CommandMessageKey = keyof typeof COMMANDS_FR;

/** Titre de chaque groupe de l'aide-mémoire. */
export const COMMAND_GROUP_KEYS: Readonly<Record<CommandGroupId, CommandMessageKey>> = {
  vues: 'commands.group.vues',
  affichage: 'commands.group.affichage',
  heure: 'commands.group.heure',
  nourriture: 'commands.group.nourriture',
  souris: 'commands.group.souris',
  tactile: 'commands.group.tactile',
  aide: 'commands.group.aide',
};

/** Effet de chaque touche, aussi nom accessible des boutons de la barre des vues. */
export const KEY_COMMAND_KEYS: Readonly<Record<KeyCommandId, CommandMessageKey>> = {
  'vue-dessus': 'commands.key.vueDessus',
  'vue-dessous': 'commands.key.vueDessous',
  'vue-face': 'commands.key.vueFace',
  'vue-cote': 'commands.key.vueCote',
  'vue-trois-quarts': 'commands.key.vueTroisQuarts',
  'camera-libre': 'commands.key.cameraLibre',
  'pixel-art': 'commands.key.pixelArt',
  pluie: 'commands.key.pluie',
  'masquer-interface': 'commands.key.masquerInterface',
  horloge: 'commands.key.horloge',
  'plein-jour': 'commands.key.pleinJour',
  nuit: 'commands.key.nuit',
  nourrir: 'commands.key.nourrir',
  aide: 'commands.key.aide',
};

/** Libellé de chaque geste (`Molette`, `Clic droit + glisser`). */
export const GESTURE_KEYS: Readonly<Record<GestureId, CommandMessageKey>> = {
  'souris-gauche': 'commands.gesture.sourisGauche',
  'souris-molette': 'commands.gesture.sourisMolette',
  'souris-droit': 'commands.gesture.sourisDroit',
  'souris-milieu': 'commands.gesture.sourisMilieu',
  'souris-maj': 'commands.gesture.sourisMaj',
  'souris-clic': 'commands.gesture.sourisClic',
  'souris-raclette': 'commands.gesture.sourisRaclette',
  'souris-secateur': 'commands.gesture.sourisSecateur',
  'souris-animal': 'commands.gesture.sourisAnimal',
  'tactile-toucher': 'commands.gesture.tactileToucher',
  'tactile-secateur': 'commands.gesture.tactileSecateur',
  'tactile-animal': 'commands.gesture.tactileAnimal',
  'tactile-un-doigt': 'commands.gesture.tactileUnDoigt',
  'tactile-deux-doigts': 'commands.gesture.tactileDeuxDoigts',
};

/** Effet de chaque geste. */
export const GESTURE_EFFECT_KEYS: Readonly<Record<GestureEffect, CommandMessageKey>> = {
  rotate: 'commands.effect.rotate',
  dolly: 'commands.effect.dolly',
  pan: 'commands.effect.pan',
  zoom: 'commands.effect.zoom',
  'dolly-pan': 'commands.effect.dollyPan',
  'dolly-rotate': 'commands.effect.dollyRotate',
  feed: 'commands.effect.feed',
  scrape: 'commands.effect.scrape',
  prune: 'commands.effect.prune',
  spot: 'commands.effect.spot',
};

/**
 * Ligne affichée de l'aide-mémoire : la touche telle quelle (`label`, jamais traduite) ou la clé
 * du geste (`gesture`), et la clé de son effet.
 */
export type HelpRow =
  | {
      readonly kind: 'touche';
      readonly id: string;
      readonly label: string;
      readonly text: MessageKey;
    }
  | {
      readonly kind: 'geste';
      readonly id: string;
      readonly gesture: MessageKey;
      readonly text: MessageKey;
    };

/** Section affichée : clé du titre et lignes. */
export interface HelpBlock {
  readonly id: CommandGroupId;
  readonly title: MessageKey;
  readonly rows: readonly HelpRow[];
}

/** Aide-mémoire de `helpSections`, en clés du catalogue (l'ordre et les groupes sont les siens). */
export function helpBlocks(sections = helpSections()): readonly HelpBlock[] {
  return sections.map((section) => ({
    id: section.id,
    title: COMMAND_GROUP_KEYS[section.id],
    rows: section.entries.map((entry): HelpRow =>
      entry.kind === 'touche'
        ? { kind: 'touche', id: entry.id, label: entry.label, text: KEY_COMMAND_KEYS[entry.id] }
        : {
            kind: 'geste',
            id: entry.id,
            gesture: GESTURE_KEYS[entry.id],
            text: GESTURE_EFFECT_KEYS[entry.effect],
          },
    ),
  }));
}
