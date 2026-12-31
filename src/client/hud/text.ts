import { PARRY, PARRY_WIDE } from '../../shared/constants/blade';
import { RULES, TICK_HZ } from '../../shared/constants/core';
import { NADE_R } from '../../shared/constants/guns';
import { DEATHMATCH_TIME, FRAG_LIMIT } from '../../shared/deathmatch';
import { ASSASSINATION_TIME, OFFICER_DOWNS } from '../../shared/assassination/data';
import { ESCORT_R, ESCORT_TIME, VIP_DOWNS } from '../../shared/vip/data';
import { BOSS_TIME, WAVES } from '../../shared/boss/data';
import { BOSSES } from '../../shared/boss/kinds';
import type { BossKind } from '../../shared/boss/kinds';
import { HOLD, ONLY_ROUND, ROUND, TAKE, WAVE } from '../../shared/assault/data';
import type { Told } from '../survival/look';
import { ZONE_SCORE, ZONE_TIME } from '../../shared/zone/data';
import { XENO_HP } from '../../shared/constants/health';
import {
  BOMB_CHARGE,
  GRAPPLE,
  HOOK_CUT,
  HOOK_HP,
  HOOK_RANGE,
  REAP,
  SHURIKEN_FAN,
  SHURIKEN_HP,
  BOMB_HP,
} from '../../shared/ninja/constants';

/** The menu of a game paused by Escape (the user, 2026-11-12): play on, then the two parts of the title screen it opens, then leave. */
export const PAUSE = ['Resume', 'Controls', 'Character', 'Options', 'Quit'];

/** The tabs of the title screen's menu, the first one shown first. */
export const TABS = ['Game', 'Controls', 'Options'];
/** The Options tab's two sub-menus (the user, 2026-12-16): the mix, then the pixel-art display. */
export const OPTION_TABS = ['Sound', 'Display'];
/** The Options tab's Volume sliders (the user, 2026-11-20): a name, and its bus in LEVELS (audio.ts); the master (2026-12-16) first. */
export const MIXES: [name: string, bus: number][] = [
  ['Master', 7],
  ['Music', 6],
  ['Voices', 0],
  ['Movement', 1],
  ['Weapons', 2],
  ['Vehicles', 3],
  ['Breathing', 4],
  ['Game events', 5],
];

/** The characters' first names (the user, 2026-11-11: names, not "man" and "woman"), in BODY's order, and the size of the character's picture in pixels. */
export const CAST = ['Kai', 'Nova'];
export const SHOT = [480, 640];
/** The size of a haircut's picture, pixels. */
export const HEAD_PX = 112;

/** The haircuts of each body, in HAIRS_N's order: the man's painted (LENGTHS, soldier/data/runner.ts) or shaped (CUT, hair/constants.ts), the woman's STYLE (hair.ts). */
export const HAIR_NAMES = [
  ['Shaved', 'Buzz', 'Short', 'Full'],
  ['Ponytail', 'Bob', 'Bun', 'Braid', 'Undercut'],
];

/**
 * The classes, in ROLE's order (kit.ts): the name, what it is good at, what it pays for it, and where
 * it plays. `ranked` (conquest's rooms; the user, 2026-12-16): the rank gives the weapons the racks
 * give elsewhere.
 */
export const rolesOf = (
  ranked: boolean,
): [name: string, pros: string, cons: string, where: string][] => [
  [
    'Marine',
    'Full ammo, magazines, rate of fire and damage with every gun.',
    'The standard moves: one dash, normal speed and jumps.',
    'City maps',
  ],
  [
    'Ninja',
    `20 % faster, higher jumps, 2× wall-run time, 3 dashes. Slot 1 is his katana; between swings it parries ${Math.round(PARRY * 100)} % of frontal shots, not at a sprint, deflecting ${Math.round(PARRY_WIDE * 100)} % of parries sideways and the rest toward the aim. ${ranked ? 'His rank gives him his own weapons' : 'He finds his own weapons on the racks'}: slot 2 shuriken (${SHURIKEN_HP} HP each, hold to throw a stream, G throws ${SHURIKEN_FAN} in a line), slot 3 a yumi bow (hold to draw: any arrow puts a foe down and severs the head or limb it hits, a fuller draw flies faster; hold G or right click to zoom), slot 4 a kusarigama (a chain sickle: hold to whirl it round him, ${REAP.hp} HP at once, then each ${REAP.ticks / TICK_HZ} s, to every enemy within ${REAP.reach} m; G or right click hooks the first enemy within ${HOOK_RANGE} m, ${HOOK_HP} HP, makes him drop the flag and pulls him onto the sickle, ${HOOK_CUT.hp} HP; a wall or a roof within ${GRAPPLE.range} m pulls him there instead, each ${GRAPPLE.cool / TICK_HZ} s, not with the flag: jump to let go), slot 5 bombs that explode on impact (${BOMB_HP} HP at the centre, less up to ${NADE_R} m away, the thrower too; a click throws one, hold to throw it further, up to ${BOMB_CHARGE / TICK_HZ} s; G throws a smoke bomb that hides everyone inside, from the bots too, held the same way).`,
    `Takes none of the marine’s guns. No fists. Drawing the bow slows him down.`,
    'City maps',
  ],
  [
    'Astronaut',
    'The marine’s full firepower, in a suit made for the moon’s low gravity.',
    'The standard moves; plays nowhere but the moon.',
    'Moon only',
  ],
  [
    'Xeno',
    `${XENO_HP} health, slightly faster, double jump height, runs up walls. Chains 3 longer dashes that pin foes. A head bite heals it. Chargeable claws and tail, acid blood and vision through walls.`,
    'Melee only. No armour or vehicles.',
    'Every map',
  ],
  [
    'Hunter',
    `Slot 1 has twin wrist blades, which slash and never thrust. Slot 2 is his pistol, as the marine's gun. Slot 3 is his wrist laser: hold left click to fire salvos; G or right click launches a rocket${ranked ? ', from rank 7' : ''}. Slot 4 unfolds the shoulder cannon: each click fires a beam for 3 HP; keep a foe in its sight for 3 seconds to lock on and its shots home in. Slot 5 is his disc: left click throws it (3 HP) and it comes back like a boomerang. Slot 6 unfolds the harpoon rifle: hold right click or G to zoom through its scope, left click fires. Each bolt puts any foe down, severs the head or limb it hits, and reloads in 1.3 seconds. ${ranked ? 'He spawns with the blades, and the rest as his rank grows.' : 'He spawns with the blades alone and finds the rest on the racks.'} No fists.`,
    'Press V to cycle thermal vision and alien detection.',
    'Every map',
  ],
];

/** The classes as every room but conquest's tells them (rolesOf()). */
export const ROLES = rolesOf(false);

/** A skin tone (TONES, linear) as a CSS colour. */
export const swatch = (t: number[]) =>
  `rgb(${t.map(v => Math.round(255 * Math.min(1, v) ** (1 / 2.2))).join()})`;

/** Capture the flag in a few lines, with the room's default rules. */
/** The title screen's words on survival, in place of GOAL's. */
export const SURVIVAL_GOAL = [
  'Everyone on one team against waves of xenos, stronger with each wave.',
  'Hold out 5 minutes. The match is lost if everyone is down at once.',
  'Shots burst their limbs, and their acid blood burns: kill them at range.',
];

/** The title screen's words on deathmatch, in place of GOAL's; `ranked` as rolesOf()'s. */
export const deathmatchGoal = (ranked: boolean): string[] => [
  'Everyone for himself: no teams, no flag. Every other player is a foe.',
  `First to ${FRAG_LIMIT} frags wins, or the most after ${DEATHMATCH_TIME / 60} minutes. A tie at the top is a draw.`,
  'Everyone has his own colour on his body, his name and the ranking.',
  ranked
    ? 'You come in far from the others, with the weapons of your rank.'
    : 'You come in far from the others. The marine has his pistol; the other weapons are on the racks.',
];

export const GOAL = [
  'Two teams, two flags. Take the enemy flag from its base and run it home.',
  'A capture counts only while your own flag is at home.',
  `First team to ${RULES.scoreLimit} captures wins, or the one ahead after ${RULES.timeLimit / 60} minutes.`,
  'Find basic weapons near your spawn and heavier weapons along the routes.',
];

/** The title screen's words on king of the hill, in place of GOAL's. */
export const ZONE_GOAL = [
  'Two teams, one zone in the middle of the map. Stand in it with no foe to hold it.',
  `First team to hold it ${ZONE_SCORE} seconds wins, or the longer holder after ${ZONE_TIME / 60} minutes.`,
  'With both teams inside, the zone is contested: nobody scores.',
];

/** The title screen's words on assassination, in place of GOAL's. */
export const ASSASSINATION_GOAL = [
  'Red hunts the blue officer, drawn in gold with his health over his head.',
  `Red wins once he is down ${OFFICER_DOWNS} times; blue, if he holds out ${ASSASSINATION_TIME / 60} minutes.`,
  'Other kills score nothing.',
];

/** The title screen's words on the conquest's caves (docs/CAVES.md, 2026-12-28), in place of GOAL's. */
export const ESCAPE_GOAL = [
  'The Dictator had you thrown into the caves. Climb back to the surface: follow the light.',
  'You start with your bare hands. Your weapons lie on dead soldiers along the way, with ammunition and bandages.',
  'Xenomorphs wait in ambush, on the walls too. Spiders leap at the face: when you are weak, one takes your head and your body rises against you.',
  'No time limit and no lives: a death puts you back at the last place reached, with the weapons found.',
];

/** The title screen's words on escort, in place of GOAL's. */
export const ESCORT_GOAL = [
  "Red escorts its VIP from its flag stand to blue's. He walks on only with a red player within " +
    `${ESCORT_R} m of him; alone, he stops and crouches. He never fights back.`,
  `Red wins when he gets there; blue, once he is down ${VIP_DOWNS} times or after ${ESCORT_TIME / 60} minutes.`,
  'He has double health, shown under his name, and comes back where he fell.',
];

/** The title screen's words on the Dictator's fight (boss/), in place of GOAL's. */
export const BOSS_GOAL = [
  `The Dictator watches from his throne while his guards attack in ${WAVES.length} waves.`,
  'Then he hunts you with the saber, calls lightning from the air, and throws balls of energy from a shell of stone.',
  'Break his sight to escape him, and shoot the shell while he gathers his energy. Hits in a row bring him to one knee; execute him when a bar is empty.',
  `Beat his three bars within ${BOSS_TIME / 60} minutes. His guards and he never come back.`,
];

/** The title screen's words on the Jarl's fight (docs/JARL.md), in place of BOSS_GOAL. */
export const JARL_GOAL = [
  'The Jarl hunts you with a great axe: step back from the sweep, aside from the throw, off the mark of his leap.',
  'While his axe is out his hands are empty: strike. When he lifts a mate, shoot him till he lets go.',
  'His first bar empty, he fights with his claws: each cut that lands gives him health back.',
  `Hits in a row bring him to one knee; execute him when a bar is empty. Beat his two bars within ${BOSSES.jarl.time / 60} minutes.`,
];

/** The title screen's words on the Dreadnought's fight (docs/DREADNOUGHT.md), in place of BOSS_GOAL. */
export const DREAD_GOAL = [
  'The Dreadnought is armoured in front: get behind it, its reactor glows in its back.',
  'Take cover from its gun, leave the marks of its missiles, and do not stay at its feet.',
  'After three attacks it overheats and stands still: strike from anywhere.',
  'Its first bar empty, it charges, strikes the floor, and turns a laser: step aside, jump the wave, crouch under the beam.',
  `Execute it when a bar is empty. Beat its two bars within ${BOSSES.dreadnought.time / 60} minutes.`,
];

/** The title screen's words on Kazehime's fight (docs/KAZEHIME.md), in place of BOSS_GOAL. */
export const KAZE_GOAL = [
  'Kazehime hangs out of reach while a shrine stands: put its priest down, then break it.',
  'With the last shrine broken she falls: strike before the priests come back.',
  'Jump the flat blades of wind, step aside from the upright ones, and take cover from her gusts.',
  'Her first bar empty, a cyclone closes in: stay in its eye, and ride the updrafts to strike her in the air.',
  `Execute her when a bar is empty. Beat her two bars within ${BOSSES.kazehime.time / 60} minutes.`,
];

/** Each boss's box on the title screen. */
const FOES: Readonly<Record<BossKind, [abbr: string, name: string, lines: string[]]>> = {
  dictator: ['DIC', 'The Dictator', BOSS_GOAL],
  jarl: ['JRL', 'The Jarl', JARL_GOAL],
  dreadnought: ['DRD', 'The Dreadnought', DREAD_GOAL],
  kazehime: ['KAZ', 'Kazehime', KAZE_GOAL],
};

/** The title screen's words on the landing (assault/), in place of GOAL's; `ranked`, the conquest's one round (Rules.landOnce). */
export const assaultGoal = (ranked: boolean): string[] => [
  `The attackers land from the sea in barges, a wave every ${WAVE} s, and climb the hill.`,
  `Hold a bunker's zone alone for ${TAKE} s to take it: that unlocks the summit, and the next waves come back there. Hold the summit ${HOLD} s to win the round.`,
  ranked
    ? `One round of ${ONLY_ROUND / 60} minutes: the attackers win with the summit, the defenders if they hold it.`
    : `Two rounds of ${ROUND / 60} minutes, the sides swapped: the faster to the summit wins.`,
];

/** The title screen's words on tactics (the title page's Battle, 2026-12-21), in place of GOAL's. */
export const TACTICS_GOAL = [
  'Hold the majority of the 3 strategic points: the relay, the generator and the landing pad.',
  'Command your squads from above: select a squad, send it to a point or at the enemy.',
  'Tab takes the hero, who fights in his squad; Tab again goes back above.',
];

/**
 * Each game mode's box on the title screen: its short name, its name and its rules in a few lines (the conquest's caves have their own);
 * `ranked` as rolesOf()'s, `boss` who is fought in mode 'boss'. A Record over GameMode, so that a new mode fails to compile until it has
 * its own.
 */
export const modeGoal = (
  mode: Told,
  ranked = false,
  boss: BossKind = 'dictator',
): [abbr: string, name: string, lines: string[]] =>
  (
    {
      ctf: ['CTF', 'Capture the flag', GOAL],
      survival: ['SRV', 'Survival', SURVIVAL_GOAL],
      deathmatch: ['DM', 'Deathmatch', deathmatchGoal(ranked)],
      zone: ['KOH', 'King of the hill', ZONE_GOAL],
      assassination: ['ASN', 'Assassination', ASSASSINATION_GOAL],
      escort: ['ESC', 'Escort', ESCORT_GOAL],
      boss: FOES[boss],
      assault: ['LND', 'The landing', assaultGoal(ranked)],
      tactics: ['TAC', 'Tactics', TACTICS_GOAL],
      escape: ['OUT', 'The caves', ESCAPE_GOAL],
    } satisfies Record<Told, [string, string, string[]]>
  )[mode];

/**
 * The controls of the title screen, a group each: the caps of a row split by `|` (a `+`, `/`, `or`
 * or `twice` between them stays text), what they do, and the KeyboardEvent.codes the row tells,
 * which together must be all of input.ts's CODES.
 */
export const CONTROLS: [group: string, rows: [keys: string, does: string, codes?: string][]][] = [
  [
    'Movement',
    [
      ['Mouse', 'look'],
      [
        'W|A|S|D|or|Arrows',
        'move (ZQSD on AZERTY)',
        'KeyW KeyA KeyS KeyD ArrowUp ArrowDown ArrowLeft ArrowRight',
      ],
      ['Shift', 'sprint', 'ShiftLeft ShiftRight'],
      ['Space', 'jump, again in the air', 'Space'],
      ['Q', 'dash toward the keys held (A on AZERTY)', 'KeyQ'],
      ['Move key|twice', 'dash that way'],
      ['C', 'crouch, slide when fast', 'KeyC'],
    ],
  ],
  [
    'Combat',
    [
      ['Left click', 'fire, hold to charge; bare hands: punch'],
      ['Click|again', 'bare hands, as a punch lands: cross, then hook'],
      ['Shift|+|Left click', 'bare hands, at a sprint: lunge'],
      ['R', 'swap the battery', 'KeyR'],
      [
        '1|2|3|4|5|6|7',
        'fists, laser sabre, gun, laser rifle, rail gun, flak shotgun, rocket launcher',
        'Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7',
      ],
      [
        'Numpad 1|Numpad 2|Numpad 3|Numpad 4|Numpad 5|Numpad 6|Numpad 7',
        'fists, laser sabre, gun, laser rifle, rail gun, flak shotgun, rocket launcher',
        'Numpad1 Numpad2 Numpad3 Numpad4 Numpad5 Numpad6 Numpad7',
      ],
      ['Wheel', 'next weapon'],
      [
        'G|or|Right click',
        'gun: burst of 3; rail gun: shock ring; rifle: grenade; flak: both barrels; rocket launcher: hold to load grenades that bounce',
        'KeyG',
      ],
    ],
  ],
  [
    'Ninja',
    [
      ['1', 'katana'],
      ['2', 'shuriken: hold to throw a stream, G a fan'],
      ['3', 'yumi: hold to draw, let go to loose the arrow; hold G or right click to zoom'],
      [
        '4',
        'kusarigama: hold to whirl the sickle round you; G or right click hooks an enemy onto it, or a wall to fly to',
      ],
      ['5', 'bombs: they explode on impact, hold to throw further; G throws a smoke bomb'],
      ['6', 'repeating crossbow: hold to shoot; hold G or right click to zoom through its scope'],
    ],
  ],
  [
    'Hunter',
    [
      ['1', 'wrist blades, no thrust'],
      ['2', "pistol, as the marine's gun"],
      [
        '3',
        'wrist laser: hold to fire a stream; it locks on as the cannon does; G launches a rocket (conquest: from rank 7)',
      ],
      ['4', 'shoulder cannon: click fires (3 HP); 3 seconds on a target locks its aim'],
      ['5', 'disc: click throws it (3 HP), it comes back like a boomerang'],
      ['6', 'harpoon; hold G or right click to zoom through its scope, left click fires'],
      ['V', 'cycle normal, thermal and alien scan', 'KeyV'],
    ],
  ],
  [
    'Xeno',
    [
      ['Shift|+|W', 'facing a wall: cling to it, then W goes where you look on it, A and D across'],
      ['Space', 'on a wall: leap off along the look'],
      ['C', 'on a wall: let go'],
      [
        'Q|or|W A S D twice',
        'dash, three in a row and further than a man: it pins whoever it reaches',
      ],
      ['Left click', 'claws, left then right: one swipe a click'],
      ['Hold left click', 'charge the claws: a harder swipe and a short lunge on release'],
      ['Right click|or|G', 'tail: slow; W stab, A or D sweep, else lash'],
      ['Hold right click|or|G', 'hold to charge range, arc and damage. Release to strike.'],
      ['Right click|or|G|twice', 'release to spin or leap and strike'],
    ],
  ],
  [
    'Katana, laser sabre',
    [
      ['Left click', 'slash'],
      ['W|+|Left click', 'thrust'],
      ['A|or|D|+|Left click', 'cut across'],
      [
        'Hold right click|or|G',
        'guard: stops cuts from ahead, not charged ones; raised just in time, it parries',
      ],
      [
        'Hold right click|or|G',
        'sabre: its arm shield also stops shots from ahead; raised just in time, it sends them back',
      ],
      ['Right click|or|G|twice', 'energy arc'],
      ['Double click', 'special: lunge, energy arc, leap'],
      ['Blades locked', 'click fast; step aside to break'],
    ],
  ],
  [
    'Rover',
    [
      ['E', 'get in, get out', 'KeyE'],
      ['W|S', 'drive toward the look'],
      ['Shift', 'boost'],
      ['Space', 'handbrake'],
      ['Left click', 'lasers'],
    ],
  ],
  [
    'Bunker gun',
    [
      ['E', 'man the gun, leave it'],
      ['Mouse', 'aim, 100° across'],
      ['Left click', 'laser bolts, till it overheats'],
      ['G|or|Right click', 'zoom, while held'],
    ],
  ],
  [
    'Ship',
    [
      ['E', 'board, get out'],
      ['Mouse', 'aim the nose'],
      ['W|S', 'thrust, brake'],
      ['A|D', 'slide'],
      ['Space|C', 'climb, sink'],
      ['Shift', 'boost'],
      ['Left click', 'lasers'],
      ['G|or|Right click', 'missiles'],
    ],
  ],
  [
    'Game',
    [
      ['M', 'mute', 'KeyM'],
      ['P', 'render: Classic or Pixel, in turn', 'KeyP'],
      ['B', 'see through a bot’s eyes: its way, its goal; again for the next'],
      ['Esc', 'this screen'],
    ],
  ],
];

/** Seconds the way out is shown after sitting down. */
export const OUT_HINT = 4;
/** The prompt of a glory kill on offer, drawn pulsing. */
export const GLORY_ACT = 'glory kill';
