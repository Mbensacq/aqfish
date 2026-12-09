import type { CameraPreset } from '../capture/capture-params';

/**
 * Source unique des commandes de l'application (issue #74, ADR 0020) : chaque raccourci
 * clavier et chaque geste de la caméra orbitale est déclaré ici, une seule fois. Les
 * gestionnaires clavier (`ui/view-presets-bar`, `ui/commands-help`) lisent leurs touches
 * dans `KEY_COMMANDS`, la vue (`render/aquarium-view.ts`) règle `OrbitControls` d'après
 * `ORBIT_MOUSE_BUTTONS` et `ORBIT_TOUCHES`, et l'aide-mémoire est généré à partir de ces
 * déclarations. Module pur : ni Angular, ni Three.js.
 */

/** Groupe de l'aide-mémoire, dans l'ordre d'affichage. */
export type CommandGroupId =
  'vues' | 'affichage' | 'heure' | 'nourriture' | 'souris' | 'tactile' | 'aide';

/**
 * Groupes de l'aide-mémoire, dans l'ordre d'affichage. Leurs titres, comme les effets des
 * touches et les gestes, vivent dans le catalogue de l'interface (#1092, ADR 0212) : ce module
 * ne déclare que des identifiants, que `ui/commands-help/command-texts.ts` traduit.
 */
export const COMMAND_GROUPS: readonly CommandGroupId[] = [
  'vues',
  'affichage',
  'heure',
  'nourriture',
  'souris',
  'tactile',
  'aide',
];

export type KeyCommandId =
  | 'vue-dessus'
  | 'vue-dessous'
  | 'vue-face'
  | 'vue-cote'
  | 'vue-trois-quarts'
  | 'camera-libre'
  | 'pixel-art'
  | 'pluie'
  | 'masquer-interface'
  | 'horloge'
  | 'plein-jour'
  | 'nuit'
  | 'nourrir'
  | 'aide';

/** Raccourci clavier ; son effet est un texte du catalogue, choisi par son identifiant. */
export interface KeyCommand {
  readonly id: KeyCommandId;
  /**
   * Valeur de `KeyboardEvent.key` reconnue, en minuscules : la comparaison est insensible à
   * la casse (`p` et `P`).
   */
  readonly key: string;
  /** Touche telle qu'affichée à l'écran (`P`, `?`), identique dans toutes les langues. */
  readonly display: string;
  readonly group: CommandGroupId;
}

/** Tous les raccourcis clavier, dans l'ordre de l'aide-mémoire. */
export const KEY_COMMANDS: readonly KeyCommand[] = [
  { id: 'vue-dessus', key: '1', display: '1', group: 'vues' },
  { id: 'vue-dessous', key: '2', display: '2', group: 'vues' },
  { id: 'vue-face', key: '3', display: '3', group: 'vues' },
  { id: 'vue-cote', key: '4', display: '4', group: 'vues' },
  { id: 'vue-trois-quarts', key: '5', display: '5', group: 'vues' },
  // Caméra libre : son effet résume les touches principales (ZQSD, E/C, ADR 0084).
  { id: 'camera-libre', key: 'l', display: 'L', group: 'vues' },
  { id: 'pixel-art', key: 'p', display: 'P', group: 'affichage' },
  { id: 'pluie', key: 'r', display: 'R', group: 'affichage' },
  // « Masquer l'interface » (#725) : Échap ou un appui long la font aussi revenir.
  { id: 'masquer-interface', key: 'i', display: 'I', group: 'affichage' },
  { id: 'horloge', key: 'h', display: 'H', group: 'heure' },
  { id: 'plein-jour', key: 'j', display: 'J', group: 'heure' },
  { id: 'nuit', key: 'n', display: 'N', group: 'heure' },
  { id: 'nourrir', key: 'g', display: 'G', group: 'nourriture' },
  { id: 'aide', key: '?', display: '?', group: 'aide' },
];

/** Raccourci déclaré pour `id` (lève une erreur si l'identifiant n'est pas déclaré). */
export function keyCommand(id: KeyCommandId): KeyCommand {
  const command = KEY_COMMANDS.find((candidate) => candidate.id === id);
  if (!command) {
    throw new Error(`Commande clavier non déclarée : ${id}`);
  }
  return command;
}

/** Touche (`KeyboardEvent.key`, en minuscules) du raccourci `id`. */
export function commandKey(id: KeyCommandId): string {
  return keyCommand(id).key;
}

/** Raccourci associé à une valeur de `KeyboardEvent.key` (insensible à la casse), `null` sinon. */
export function keyCommandFor(key: string): KeyCommand | null {
  const normalized = key.toLowerCase();
  return KEY_COMMANDS.find((command) => command.key === normalized) ?? null;
}

/** Préréglage de vue de chaque raccourci de vue (touches `1` à `5`). */
export const VIEW_COMMAND_PRESETS: Readonly<
  Record<'vue-dessus' | 'vue-dessous' | 'vue-face' | 'vue-cote' | 'vue-trois-quarts', CameraPreset>
> = {
  'vue-dessus': 'top',
  'vue-dessous': 'bottom',
  'vue-face': 'front',
  'vue-cote': 'side',
  'vue-trois-quarts': 'three-quarter',
};

/** Action de la caméra orbitale (`OrbitControls`). */
export type OrbitAction = 'rotate' | 'dolly' | 'pan';

/** Action de chaque bouton de la souris (appliquée telle quelle par `AquariumView`). */
export const ORBIT_MOUSE_BUTTONS: Readonly<Record<'left' | 'middle' | 'right', OrbitAction>> = {
  left: 'rotate',
  middle: 'dolly',
  right: 'pan',
};

/** Action tactile à un doigt et à deux doigts (appliquée telle quelle par `AquariumView`). */
export const ORBIT_TOUCHES: Readonly<{ one: 'rotate' | 'pan'; two: 'dolly-pan' | 'dolly-rotate' }> =
  {
    one: 'rotate',
    two: 'dolly-pan',
  };

/**
 * Effet d'un geste dans l'aide-mémoire : une action de la caméra orbitale, ou `zoom` (molette),
 * `dolly-pan` et `dolly-rotate` (deux doigts), `feed` (granulés, #67), `scrape` (raclette, #476),
 * `prune` (sécateur, #477) et `spot` (cartel d'un animal, #919).
 */
export type GestureEffect =
  OrbitAction | 'zoom' | 'dolly-pan' | 'dolly-rotate' | 'feed' | 'scrape' | 'prune' | 'spot';

/** Geste de la souris ou de l'écran tactile ; son libellé se déduit de l'identifiant. */
export type GestureId =
  | 'souris-gauche'
  | 'souris-molette'
  | 'souris-droit'
  | 'souris-milieu'
  | 'souris-maj'
  | 'souris-clic'
  | 'souris-raclette'
  | 'souris-secateur'
  | 'souris-animal'
  | 'tactile-toucher'
  | 'tactile-secateur'
  | 'tactile-animal'
  | 'tactile-un-doigt'
  | 'tactile-deux-doigts';

/** Geste de la souris ou de l'écran tactile, tel qu'affiché dans l'aide-mémoire. */
export interface GestureCommand {
  readonly id: GestureId;
  readonly effect: GestureEffect;
  readonly group: 'souris' | 'tactile';
}

/** Gestes des outils à la souris (nourrir, raclette, sécateur) et repérage des animaux. */
const MOUSE_TOOL_GESTURES: readonly GestureCommand[] = [
  { id: 'souris-clic', effect: 'feed', group: 'souris' },
  { id: 'souris-raclette', effect: 'scrape', group: 'souris' },
  { id: 'souris-secateur', effect: 'prune', group: 'souris' },
  { id: 'souris-animal', effect: 'spot', group: 'souris' },
];

/** Gestes des outils au doigt, avant ceux de la caméra (un et deux doigts). */
const TOUCH_TOOL_GESTURES: readonly GestureCommand[] = [
  { id: 'tactile-toucher', effect: 'feed', group: 'tactile' },
  { id: 'tactile-secateur', effect: 'prune', group: 'tactile' },
  { id: 'tactile-animal', effect: 'spot', group: 'tactile' },
];

/** Axe de déplacement de la caméra libre (#343) et sens. */
export type FreeMoveId = 'avancer' | 'reculer' | 'gauche' | 'droite' | 'monter' | 'descendre';

/** Touches de déplacement de la caméra libre, actives seulement dans ce mode (#343). */
export interface FreeMoveCommand {
  readonly id: FreeMoveId;
  /** Valeurs de `KeyboardEvent.key` reconnues, en minuscules (AZERTY, QWERTY, flèches). */
  readonly keys: readonly string[];
}

/** Déplacements de la caméra libre (résumés dans la description de la touche `L`). */
export const FREE_MOVE_COMMANDS: readonly FreeMoveCommand[] = [
  { id: 'avancer', keys: ['z', 'w', 'arrowup'] },
  { id: 'reculer', keys: ['s', 'arrowdown'] },
  { id: 'gauche', keys: ['q', 'a', 'arrowleft'] },
  { id: 'droite', keys: ['d', 'arrowright'] },
  { id: 'monter', keys: ['e', 'pageup'] },
  { id: 'descendre', keys: ['c', 'pagedown'] },
];

/** Déplacement de la caméra libre associé à une valeur de `KeyboardEvent.key`, `null` sinon. */
export function freeMoveFor(key: string): FreeMoveId | null {
  const normalized = key.toLowerCase();
  return FREE_MOVE_COMMANDS.find((command) => command.keys.includes(normalized))?.id ?? null;
}

/** Consigne de la caméra libre, chaque axe dans [−1, 1] (`render/free-camera.ts`). */
export interface FreeMoveAxes {
  readonly forward: number;
  readonly strafe: number;
  readonly vertical: number;
}

/**
 * Consigne de la caméra libre pour les déplacements enfoncés : deux sens opposés s'annulent.
 * Fonction pure.
 */
export function freeMoveAxes(pressed: ReadonlySet<FreeMoveId>): FreeMoveAxes {
  return freeMoveAxesInto(pressed, { forward: 0, strafe: 0, vertical: 0 });
}

/** Consigne modifiable, remplie par `freeMoveAxesInto`. */
export interface MutableFreeMoveAxes {
  forward: number;
  strafe: number;
  vertical: number;
}

/**
 * Comme `freeMoveAxes`, mais écrit la consigne dans `out` et le renvoie : aucune allocation,
 * pour la boucle d'affichage (#352).
 */
export function freeMoveAxesInto(
  pressed: ReadonlySet<FreeMoveId>,
  out: MutableFreeMoveAxes,
): MutableFreeMoveAxes {
  out.forward = moveAxis(pressed, 'avancer', 'reculer');
  out.strafe = moveAxis(pressed, 'droite', 'gauche');
  out.vertical = moveAxis(pressed, 'monter', 'descendre');
  return out;
}

function moveAxis(pressed: ReadonlySet<FreeMoveId>, plus: FreeMoveId, minus: FreeMoveId): number {
  return (pressed.has(plus) ? 1 : 0) - (pressed.has(minus) ? 1 : 0);
}

/**
 * Gestes réellement gérés par la caméra orbitale, déduits de `ORBIT_MOUSE_BUTTONS` et
 * `ORBIT_TOUCHES`. La molette zoome toujours. `OrbitControls` transforme en déplacement un
 * glisser de rotation fait avec Maj, Ctrl ou Cmd enfoncée : ce geste n'est listé que si le
 * clic gauche tourne.
 */
export function orbitGestures(
  buttons: typeof ORBIT_MOUSE_BUTTONS = ORBIT_MOUSE_BUTTONS,
  touches: typeof ORBIT_TOUCHES = ORBIT_TOUCHES,
): readonly GestureCommand[] {
  const mouse: GestureCommand[] = [
    { id: 'souris-gauche', effect: buttons.left, group: 'souris' },
    { id: 'souris-molette', effect: 'zoom', group: 'souris' },
    { id: 'souris-droit', effect: buttons.right, group: 'souris' },
    { id: 'souris-milieu', effect: buttons.middle, group: 'souris' },
  ];
  if (buttons.left === 'rotate') {
    mouse.push({ id: 'souris-maj', effect: 'pan', group: 'souris' });
  }
  return [
    ...mouse,
    ...MOUSE_TOOL_GESTURES,
    ...TOUCH_TOOL_GESTURES,
    { id: 'tactile-un-doigt', effect: touches.one, group: 'tactile' },
    { id: 'tactile-deux-doigts', effect: touches.two, group: 'tactile' },
  ];
}

/** Gestes de la caméra orbitale telle que réglée par `AquariumView`. */
export const GESTURE_COMMANDS: readonly GestureCommand[] = orbitGestures();

/** Ligne de l'aide-mémoire : une touche (affichée telle quelle) ou un geste, et son effet. */
export type HelpEntry =
  | { readonly kind: 'touche'; readonly id: KeyCommandId; readonly label: string }
  | { readonly kind: 'geste'; readonly id: GestureId; readonly effect: GestureEffect };

/** Section de l'aide-mémoire. */
export interface HelpSection {
  readonly id: CommandGroupId;
  readonly entries: readonly HelpEntry[];
}

/**
 * Aide-mémoire complet : les groupes dans l'ordre de `COMMAND_GROUPS`, chacun avec ses
 * touches puis ses gestes ; les groupes vides sont omis.
 */
export function helpSections(
  keys: readonly KeyCommand[] = KEY_COMMANDS,
  gestures: readonly GestureCommand[] = GESTURE_COMMANDS,
): readonly HelpSection[] {
  return COMMAND_GROUPS.map((group) => ({
    id: group,
    entries: [
      ...keys
        .filter((command) => command.group === group)
        .map((command): HelpEntry => ({ kind: 'touche', id: command.id, label: command.display })),
      ...gestures
        .filter((gesture) => gesture.group === group)
        .map((gesture): HelpEntry => ({ kind: 'geste', id: gesture.id, effect: gesture.effect })),
    ],
  })).filter((section) => section.entries.length > 0);
}
