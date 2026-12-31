// The caves' numbers (Rules.escape, docs/CAVES.md; the main session's proposal of 2026-12-28, to tune by
// the user's play). Metres and host ticks.
import { RISE } from '../survival/crawler/data';
import { TICK_HZ } from '../constants/core';
import type { ClassKey } from '../rank';
import { ROLE } from '../kit';
import type { Kit } from '../kit';
import { WHIRL } from './chief/data';
import type { PlayerInfo } from '../types';
import type { Ambush, Find, SceneDef, Supply } from './types';

/** The arena it is played on (WorldDef.caves), its key in mapOf() (maps.ts). */
export const CAVES_MAP = 'caves';

/** The rank his health comes from, whatever his profile's. */
export const CAVES_RANK = 1;
/** The rank whose weapons an ammunition pack fills, of those he carries: the third's, for the ninja's bow (rank/data.ts UNLOCKS). */
export const FOUND_RANK = 3;

/** The finds that are weapons, and the bit of CavesState.found each sets. */
export type WeaponFind = Extract<Find['kind'], 'first' | 'second' | 'third'>;
export const FOUND: { readonly [K in WeaponFind]: number } = { first: 1, second: 2, third: 4 };
export const isWeapon = (kind: Find['kind']): kind is WeaponFind => kind in FOUND;

/**
 * What each find gives a class, ids of UNLOCKS. The rifle comes with its grenades (rank/index.ts ARMS). The third (the user,
 * 2026-12-31) is for the duel with the guards' chief: the marine's sabre with its shield, the ninja's bow, the Hunter's disc.
 */
export const FIND_ARMS: { readonly [C in ClassKey]: { readonly [K in WeaponFind]: string[] } } = {
  marine: { first: ['pistol'], second: ['rifle'], third: ['sabre'] },
  ninja: { first: ['katana'], second: ['shuriken'], third: ['yumi'] },
  hunter: { first: ['blades', 'pistol'], second: ['laser'], third: ['disc'] },
  xeno: { first: [], second: [], third: [] },
};

/** Health a pack of his gives, three times survival's (constants/guns.ts PACK_HP): he is alone, at the first rank's. */
export const HEAL = 6;
/** And one of those that come back in the guards' arena: under half his health, not a fight's worth. */
export const SUPPLY_HEAL = 3;
/**
 * Ticks after which a pack of the guards' arena is back (the user, 2026-12-30: "put ammunition and health in this arena"): nobody
 * runs dry for good there, nor stands by one to live on it.
 */
export const BACK_IN: { readonly [K in Supply['kind']]: number } = {
  ammo: 22 * TICK_HZ,
  health: 35 * TICK_HZ,
};
/** Metres round a find where he takes it. */
export const FIND_R = 1.2;

/** The brood's level (Rules.botSkill). */
export const CAVES_SKILL = 1;
/** Players the room holds at most, he and the fallen counted, and of the brood after him at once. */
export const CAVES_FIELD = 15;
export const BROOD_UP = 5;
/**
 * Of those, how many of a kind at once for each class, over all the ambushes under way: the rest wait in their lairs or
 * yet to come in (2026-12-29, the caves played by a machine, scripts/caves-report.ts: four xenomorphs at once were his
 * death each time). The marine's rifle holds off two; the Hunter, who had a blade and a slow harpoon at the time, took them one by one.
 */
type AtOnce = Readonly<Record<Exclude<Ambush['kind'], 'guard'>, number>>;
export const AT_ONCE: Readonly<Record<ClassKey, AtOnce>> = {
  marine: { xeno: 2, crawler: 3, zombie: 2 },
  ninja: { xeno: 1, crawler: 2, zombie: 2 },
  hunter: { xeno: 1, crawler: 3, zombie: 2 },
  // Nobody plays one here (FIND_ARMS).
  xeno: { xeno: 2, crawler: 3, zombie: 2 },
};

/** Health of a xenomorph of the brood, in place of survival's 6 (the user, 2026-12-29). A crawler goes down at the first hit (room/harm.ts). */
export const BROOD_HP = 4;

/**
 * The Dictator's guards in the clearing (the user, 2026-12-29: "guards of the Dictator come to kill us"): men of the
 * marines' class with a halberd alone (halberd/; the rifle they had went the same day). Their look goes by KIND.GUARD.
 */
export const GUARD: { hp: Readonly<Record<ClassKey, number>>; name: string } & Pick<
  PlayerInfo,
  'role'
> = {
  role: ROLE.MARINE,
  // By the class they are met with (the user, 2026-12-30: "too easy to beat, add hp to them"; 3 before).
  hp: { marine: 6, ninja: 5, hunter: 6, xeno: 5 },
  name: 'Guard',
};

/**
 * Their chief (the user, 2026-12-30: he was "too easy to beat; he should hang back and send his troops, then be the boss
 * to beat last"; then "like a boss with a visible health bar in yellow and special attacks": chief/data.ts). Tuned by
 * scripts/caves-report.ts, the same day: docs/CAVES.md "The chief".
 */
export const CHIEF = {
  /** His health, by the class he is met with, so that he lasts as long for each: 255 at most on the wire (protocol/chief.ts). */
  hp: { marine: 240, ninja: 130, hunter: 255, xeno: 130 } as Readonly<Record<ClassKey, number>>,
  /** What a cut or a shot takes from him, times itself, while a parry has him stumble or he gets over a special attack. */
  open: 2,
  /** The most one hit takes from him: no charged shot nor cut ends him in one go. */
  most: 4,
  /** How much faster than his men he goes. */
  pace: 1.35,
  /** Ticks after a strike from which he may start the next attack (Kit.flow): his men finish theirs, 27 or 33 ticks. */
  flow: 12,
  /** Ticks after a stumble during which no cut nor shove makes him stumble again: only a parry does. */
  firm: 45,
  /** Ticks at least between two blocks told of. */
  tell: 8,
};

/**
 * A man up on a fallen trunk (1.1 m) or a step of the guards' plain (room/caves/perch.ts; the user, 2026-12-31: "you can climb on
 * a rock and kill everyone without doing anything"). `step`: metres over the guard's feet from which he is up on something, no less than the height
 * of the chief's ring (chief/data.ts RING.h). A blow that lands throws him down at `push` m/s, by the first of `asides` (radians off straight
 * away from the guard) whose floor `far` metres off is `step` lower and has nothing up to `over` metres over his feet in the way.
 */
export const PERCH = {
  ...{ step: 0.5, push: 8, far: 1.2, over: 1.8 },
  asides: [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6],
};

/**
 * How he and his men keep to their arena (room/caves/), as shares of the way from its centre to its edge: they go no further than
 * `edge`, and nothing takes them past `hard`; they turn to a player nearer than `heed`; when he is outside, those who fight wait for
 * him on `line`, `apart` radians from each other; the chief starts a special attack within `home` of the centre, or
 * anywhere when it is long overdue (chief/data.ts EVERY.most). `back`: metres from the centre at which he is
 * back there between two attacks. `near`: metres within which one who stands by joins the fight.
 */
export const KEEPS = {
  edge: 0.92,
  hard: 0.95,
  heed: 1.4,
  line: 0.72,
  apart: 0.3,
  home: 0.4,
  back: 1.5,
  near: 4,
};

/**
 * His last man down, the third weapon lies there to be taken (the user, 2026-12-31): he stays at the centre so many ticks at
 * most, till it is found or he has lost `hurt` health, more than the end of a burst meant for his man takes.
 */
export const LULL = { ticks: 12 * TICK_HZ, hurt: 8 };

/** The kit of the guards' chief over his men's, whose class's kit is `kit`, met by the class `his`; at his whirl's own pace while he is `whirling`; `hp` the place's own. */
export const chiefKit = (
  { run, sprint }: Pick<Kit, 'run' | 'sprint'>,
  his: ClassKey,
  whirling = false,
  hp = CHIEF.hp,
): Partial<Kit> => ({
  hp: hp[his],
  parry: 0,
  run: whirling ? WHIRL.pace : run * CHIEF.pace,
  sprint: whirling ? WHIRL.pace : sprint * CHIEF.pace,
  flow: CHIEF.flow,
});

/** Seconds he lies before he is back: half the survival's, alone with nobody to hold the line (survival/ SURVIVAL_DOWN). */
export const CAVES_DOWN = 4;

/**
 * The marine taken in `latched`: the ticks into the scene at which he starts to rise, from then on a real zombie of the
 * room (room/caves/riser.ts), at the first place of the scene's `path`, facing `yaw`; how near his place a man
 * brings that end on at once, metres, and the ticks the scene then lasts, for the page to have him before it lets its own
 * go. `body` is the id his body goes by in the roster (PlayerInfo.of): nobody's.
 */
export const TAKEN = {
  rise: 8.1 * TICK_HZ,
  yaw: -1,
  near: 6,
  over: TICK_HZ / 4,
  body: -34,
} as const;

/** Ticks at the start of `threat` in which the rock comes down behind him (rockfall.ts; the user, 2026-12-31), before the guards' part. */
export const BLAST = 2.2 * TICK_HZ;
/**
 * Ticks each scene lasts, and those at the start of a cinematic when a key does not skip it yet: he was fighting.
 * `latched` goes on until the risen man is up.
 */
export const SCENE_TICKS: { readonly [K in SceneDef['kind']]: number } = {
  latched: TAKEN.rise + RISE * TICK_HZ,
  ceiling: 5 * TICK_HZ,
  threat: BLAST + 9.1 * TICK_HZ,
  // He says his last line, is gone at 6.15 s, and the empty place is seen (client/caves/cast/escape.data.ts; the user, 2026-12-31).
  escape: 7.6 * TICK_HZ,
  leave: 5 * TICK_HZ,
};
export const SKIP_AFTER = TICK_HZ / 2;

/** The looks of the lost squad's men, the ambushes' zombies, in turn. */
export const SQUAD: readonly Pick<PlayerInfo, 'body' | 'tone' | 'hair' | 'role'>[] = [
  { role: ROLE.MARINE, tone: 0, hair: 0 },
  { role: ROLE.MARINE, body: 1, tone: 2, hair: 1 },
  { role: ROLE.MARINE, tone: 3, hair: 2 },
  { role: ROLE.MARINE, body: 1, tone: 1, hair: 0 },
];

/**
 * The brood on the walls and the ceiling (docs/CAVES.md "Walls and ceiling"). SHARE of its xenomorphs up are
 * there or on their way at once, one at least. WARN ticks before it comes off the ceiling the page is told;
 * GAP ticks at least between two that come down on him, off a ceiling or a wall.
 */
export const ALOFT = { SHARE: 1 / 3, WARN: TICK_HZ / 2, GAP: 1.5 * TICK_HZ };
/** Those that wait still in the lairs of ambushes yet to start: how many at once, and how near he is, metres. */
export const LAIN = { MOST: 4, NEAR: 45 };
/**
 * One of the brood he has not had in sight for TICKS is lost (room/caves/lost.ts): it is gone. Looked at every
 * EVERY ticks. No way on waits for a death any more (the user, 2026-12-29: the wall of eggs, wall.ts).
 */
export const LOST = { TICKS: 20 * TICK_HZ, EVERY: 15 };

/**
 * The evacuation ship's landing, in ticks since the call (the user, 2026-12-29: he sees it land just as he arrives;
 * 2026-12-30: slower, a heavy machine): its feet touch, its ramp starts down, he may board. LONG: it has stood there long enough, the count stops.
 */
export const LAND = {
  TOUCH: 8 * TICK_HZ,
  RAMP: 8.8 * TICK_HZ,
  OPEN: 10.5 * TICK_HZ,
  LONG: 15 * TICK_HZ,
} as const;
/**
 * Its rotors' wind until then: nobody gets nearer its middle than R metres (its ramp's lip is 6.9 m off, a rotor's far
 * corner 6.6), and one at `d` metres comes in at K * (d - R) m/s at most: from 11.6 m on a marine at a sprint feels it.
 */
export const WASH = { R: 8, K: 2.5 } as const;
