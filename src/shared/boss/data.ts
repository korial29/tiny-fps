// The bosses' numbers: their phases and acts, and the Dictator's own (the Jarl's are in jarl/, the Dreadnought's in dread/, who
// each boss is in kinds.ts). The Dictator (boss/, the conquest's final fight; the phases by the user, 2026-12-19: he
// watches from his throne while his guards attack in waves, comes down to fight with the saber; the
// storm, 2026-12-24; then a shell of stones and balls of energy, 2026-12-25). Those of what he does in
// each (his acts, his hunt, his lightning, his balls) are in acts.ts.
import { ROLE } from '../kit';
import type { ClassKey } from '../rank';
import { PALACE_KEY, SPOTS } from '../palace/data';

/** The players' team (red): the player and his bots. */
export const ATTACKERS = 0;

/** The Dictator's team (blue): he and his guards, bots all. */
export const DICTATOR = 1;

/**
 * The Dictator's phases in order (1 to 4), then the Jarl's (HUNT, RAGE: docs/JARL.md) and the
 * Dreadnought's (FORTRESS, CORE: docs/DREADNOUGHT.md; 7 and 8 are nobody's) and Kazehime's
 * (SUMMONING, EYE: docs/KAZEHIME.md), as
 * Snapshot.boss tells them (15 at most; 0 on the wire is no boss). No two bosses share one, so a
 * phase says whose it is (kinds.ts bossIn()) and nothing of one boss's is drawn for another. STORM
 * (the user, 2026-12-24): he levitates and sends intermittent lightning. SHELL (the user,
 * 2026-12-25: "a mini game where you dodge balls of energy, not rockets", "a stone construction
 * that assembles round him and protects him"): in place of his bunker and its rockets.
 */
export const PHASE = {
  ...{ THRONE: 1, SABER: 2, STORM: 3, SHELL: 4 },
  ...{ HUNT: 5, RAGE: 6 },
  ...{ FORTRESS: 9, CORE: 10 },
  ...{ SUMMONING: 11, EYE: 12 },
} as const;

/**
 * What he is doing, as Snapshot.boss tells it with the ticks left in it (the user, 2026-12-24: he
 * attacked without a pause and to be his target was a sure death; he must pause, kneel under
 * repeated hits, and be stunned as in DOOM for a brutal execution before each next phase). The
 * main session's design:
 *
 * - FIGHT: his phase's plain play. REST: out of breath after an attack, slow, no blow.
 * - WINDUP: his heavy blow told ahead, his aim held at its start; HEAVY: the blow. Dodged, it leaves
 *   him in a long REST.
 * - AIM: his charge told ahead, its way fixed at its start; CHARGE: the straight run; a column or a wall in the way stops it
 *   and puts him on his knee.
 * - KNEEL: one knee down, after hits in a row (his posture broken): he takes more, does nothing.
 * - BROKEN: his phase's bar is empty: on his knees, stunned, flashing: E executes him.
 * - RISE: back up into the next phase, untouchable, throwing back whoever stands near.
 * - HOVER: high over the floor, between two volleys; CAST: arms up, his lightning falling;
 *   SINK: spent, low over the floor, within a blade's reach.
 * - ORBS: in his shell, which takes half of each shot, he throws balls of energy; GATHER: none is
 *   thrown, light runs in to him: shoot (the user, 2026-12-25: "you can shoot calmly when his attack is
 *   over and he recharges his energy").
 *
 * The Jarl's own (docs/JARL.md), beside FIGHT, REST, KNEEL, BROKEN and RISE; the wire carries 63 at most:
 *
 * - ROAR: the fight's start, untouchable.
 * - SWEEP_WIND, SWEEP: the great axe's wide arc told, then the blow (JarlState.back: the other way).
 * - THROW_WIND: the throw told, its way fixed; BARE: the axe is out (JarlState.axe), his hands empty.
 * - LEAP_WIND, LEAP: the leap told by its mark on the floor (JarlState.mark), then in the air; in RAGE,
 *   the pounce.
 * - GRAB_WIND, HOLD: the open hand, then the red he lifts (JarlState.held).
 * - FLURRY: the claws' four cuts, each told by the arm that goes up.
 * - HOWL_WIND, HOWL: the howl told, then heard: it slows.
 *
 * The Dreadnought's own (docs/DREADNOUGHT.md), beside the same five; FIGHT is its walk between two attacks,
 * REST its look round once it has lost its mark:
 *
 * - WAKE: the fight's start, its reactor lights up, untouchable.
 * - SPIN: the rotary gun spins up, its line told (DreadState.line, and the arc it will turn by); SPRAY: the line sweeps.
 * - MISSILES: they leave its shoulders, their marks on the floor (BossState.strikes).
 * - STOMP_WIND, STOMP: the foot up, then down on who stayed by it.
 * - VENT: overheated, still: it takes everything from everywhere.
 * - RAM_WIND, RAM: the charge told along its line, then the run; a wall in the way puts it on its KNEEL.
 * - SLAM_WIND, SLAM: the fist up, then down: a ring runs out on the floor (DreadState.rings).
 * - BEAM_WIND, BEAM: the laser's line told, then it turns (DreadState.line, arc, twin).
 *
 * Kazehime's own (docs/KAZEHIME.md), beside the same five; FIGHT is her drift between two attacks. What she
 * throws and blows (KazeState.gales, gust) runs on its own exact clock, past the act that told it:
 *
 * - SUMMON: the fight's start, she takes shape, untouchable.
 * - CRESCENTS: three blades of wind thrown one after the other, each told where it leaves.
 * - GUST: her fans told the way of the wind (KazeState.gust), then it blows.
 * - FALLEN: her last shrine broken, she is on the floor, whole and touchable.
 * - FEATHERS: a fan of five blades at one red, then at another; WHEEL: a ring of blades with three doors.
 * - DIVE_WIND, DIVE: the lane told on the floor (KazeState.lane), then the crossing; SPENT: it met nobody, she is low.
 *
 * Before the three of them fight (wave.ts; the user, 2027-01-01), untouchable: INTRO, the Jarl's cinematic; ORDER: he
 * sends his guards; WATCH: he stands at his place while they fight.
 */
export const ACT = {
  FIGHT: 0,
  REST: 1,
  WINDUP: 2,
  HEAVY: 3,
  CHARGE: 4,
  KNEEL: 5,
  BROKEN: 6,
  RISE: 7,
  HOVER: 8,
  CAST: 9,
  SINK: 10,
  AIM: 11,
  ORBS: 12,
  GATHER: 13,
  ROAR: 14,
  SWEEP_WIND: 15,
  SWEEP: 16,
  THROW_WIND: 17,
  BARE: 18,
  LEAP_WIND: 19,
  LEAP: 20,
  GRAB_WIND: 21,
  HOLD: 22,
  FLURRY: 23,
  HOWL_WIND: 24,
  HOWL: 25,
  WAKE: 26,
  SPIN: 27,
  SPRAY: 28,
  MISSILES: 29,
  STOMP_WIND: 30,
  STOMP: 31,
  VENT: 32,
  RAM_WIND: 33,
  RAM: 34,
  SLAM_WIND: 35,
  SLAM: 36,
  BEAM_WIND: 37,
  BEAM: 38,
  SUMMON: 39,
  CRESCENTS: 40,
  GUST: 41,
  FALLEN: 42,
  FEATHERS: 43,
  WHEEL: 44,
  DIVE_WIND: 45,
  DIVE: 46,
  SPENT: 47,
  INTRO: 48,
  ORDER: 49,
  WATCH: 50,
} as const;

/**
 * A boss's health by PHASE, a bar each: the Dictator's (the user, 2026-12-24: at each phase its bar must be
 * emptied). One pool of 1,760 before (the user, 2026-12-19: "an enormous lot of health"), which made
 * a long and repetitive fight. It is his own pool (Throne.hp), sent in its own snapshot field (16
 * bits): a PlayerState's 5 bits of health hold no more than 31. Cut from
 * 420 / 300 / 380 on `npm run botmatch` (docs/BOTS.md): 7 minutes a fight before, 6 now, waves included.
 * The shell's from 230 (2026-12-25): that phase took bots 110 s, for 75 aimed at, three or four attacks.
 */
export const BARS: Readonly<Record<number, number>> = {
  [PHASE.SABER]: 360,
  [PHASE.STORM]: 250,
  [PHASE.SHELL]: 155,
  // The Jarl's (docs/JARL.md), from the 320 and 300 first proposed (2026-12-25): bots won in 173 s then,
  // 233 s with these, for the 4 to 5 minutes asked for.
  [PHASE.HUNT]: 440,
  [PHASE.RAGE]: 410,
  // The Dreadnought's (docs/DREADNOUGHT.md), as proposed.
  [PHASE.FORTRESS]: 540,
  [PHASE.CORE]: 480,
  // Kazehime's (docs/KAZEHIME.md), from the 300 and 380 first proposed: bots won one fight in six then, six in
  // six in 283 s with these (docs/BOTS.md).
  [PHASE.SUMMONING]: 230,
  [PHASE.EYE]: 320,
};

/**
 * The guards of each wave of phase 1, in order: the next comes once the last is all down. The Dictator's
 * halberd guards, as in the caves (halberd/guard.ts; the user, 2026-12-31). Their chief, who got away there, leads the last
 * wave beside its five (CAPTAIN; the user, 2026-12-31, in place of "never their chief: he is the palace's only boss"). Marines, ninjas and Hunters drawn from the seed before. All of a wave attack at once, where the caves' come
 * two at a time (the user, 2026-12-31).
 */
export const WAVES = [3, 4, 5] as const;

/**
 * A palace guard's health, by the class he is met with (the user, 2026-12-31), in place of the caves' 6 and 5 (caves/data.ts
 * GUARD.hp): four guns together shot those down as they crossed the floor, a wave in 6 s and not a wound taken.
 * The xeno's by the caves' ratio, the ninja's. 31 at most on the wire (protocol/, 5 bits).
 */
export const GUARD_HP: Readonly<Record<ClassKey, number>> = {
  marine: 20,
  ninja: 16,
  hunter: 20,
  xeno: 16,
};

/**
 * The guards' chief in the palace (room/boss/captain.ts; the user, 2026-12-31: he is met again there and dies for good). `hp`: his health by the class
 * he is met with, less than the caves' (caves/data.ts CHIEF.hp), 255 at most on the wire (protocol/chief.ts); no more for several people, as the guards' and
 * the Dictator's own. `mate`: what a bot's hit takes of itself, as his posture counts a bot's less (acts.ts POSTURE_BOT): four guns
 * together had him down in 20 s, for the 40 to 70 aimed at (scripts/palace-chief.ts). `keep`: metres nearer another must be for him to leave whom he goes for; `person`: metres nearer a person counts than a bot.
 */
export const CAPTAIN = {
  hp: { marine: 120, ninja: 65, hunter: 128, xeno: 65 } as Readonly<Record<ClassKey, number>>,
  mate: 0.4,
  ...{ keep: 3, person: 4 },
};

/** The Dictator's class: the marine's kit carries the katana. */
export const BOSS_ROLE = ROLE.MARINE;

/** Rules.scoreLimit in this mode: red's score is 1 once the Dictator is beaten, which ends the match. */
export const BOSS_DOWNS = 1;

/**
 * Seconds a fight lasts (Rules.timeLimit in this mode): at the end the Dictator wins. 600, not
 * 480: twelve guards, then his bars take longer than a capture the flag match (the main session's
 * estimate, 2026-12-19).
 */
export const BOSS_TIME = 600;

/** A point of the map, x, y (up), z in metres, and the yaw he faces there. */
export type Seat = [x: number, y: number, z: number, yaw: number];

/** Where a boss stands in each phase on a map. */
export interface Lair {
  /** Phase 1: his throne, raised, where he watches the fight. */
  throne: Seat;
  /** Phase 2: the floor of the arena, where he comes down to fight; the storm hangs over it, the shell stands on it. */
  arena: Seat;
  /** Where the guards' chief stands while his men fight (CAPTAIN); absent: at `arena`. */
  captain?: Seat;
  /** The floor he may stand on, x and z in metres: no step nor leap takes him past it. Absent: the whole map. */
  bounds?: readonly [x0: number, z0: number, x1: number, z1: number];
  /** Kazehime's three shrines, on the floor. */
  shrines?: readonly (readonly [x: number, z: number])[];
  /** Where the guards he sends before he fights come in (wave.ts), beside him, the way to red clear. */
  guards?: readonly (readonly [x: number, z: number])[];
}

/**
 * The map the boss mode plays unless its rules name another (Rules.map): the Dictator's palace
 * (palace/, the user, 2026-12-19: a new throne room), an arena out of the maps' rotation.
 */
export const BOSS_MAP = PALACE_KEY;

/**
 * The Dictator's places by map key (Rules.map): his palace's (palace/data.ts SPOTS), and a map with
 * none takes its teams' points (lairOf()). Placeholders on Highline, checked standing
 * and over a floor by boss.test.ts: the throne on blue's deck behind its flag (26 m), the arena on
 * the plaza by its cells (15 m). He faces south (yaw π), toward red.
 */
export const LAIRS: Record<string, Lair> = {
  [PALACE_KEY]: {
    throne: [...SPOTS.throne, Math.PI],
    arena: [...SPOTS.arena, Math.PI],
    captain: [...SPOTS.captain, Math.PI],
  },
  highline: {
    throne: [32, 26, 12, Math.PI],
    arena: [24, 15, 120, Math.PI],
  },
};
