// The ninja's own arsenal (the user, 2026-11-30): as the Hunter, he finds his weapons on the racks
// and takes none of the marine's. Each sits in the fields of the marine weapon whose rack gives it,
// so the wire is unchanged:
// - the gun rack: the shuriken, in the Hunter pistol's fields (`side`, `sideMag`, `sided`, KEY.FISTS);
// - the katana rack: the yumi bow, in the gun's (`ammo`, `mag`; no weapon key);
// - the rail gun rack: the kusarigama (the user, 2026-12-03, in place of bo-shuriken), in the rail
//   gun's (`rail`, `cap`, `railed`, KEY.RAIL);
// - the laser rifle rack: explosive bombs (the user, 2026-12-04, in place of the kunai), in the
//   rifle's (`rifle`, `clip`, `rifled`, KEY.RIFLE), and smoke bombs in its grenades (`nades`, `lob`)
//   on G. Both fly as grenades (Ball.power NADE), the smoke bomb with Ball.smoke.
// - the rocket launcher rack: the repeating crossbow (the user, 2026-12-31; crossbow/), in the rocket
//   launcher's (`rockets` its magazine, `rocketed`, KEY.BLADE with KEY.RAIL) and the flak shotgun's
//   `flak`, the bolts carried.
// A projectile's kind is its Ball.power, past the Hunter's (DISK_RETURN) and under bit 6 (a
// grenade's flag on the wire). No DOM, no Node API.
import {
  CROSSBOW_HP,
  CROSSBOW_R,
  CROSSBOW_RANGE,
  CROSSBOW_SPEED,
  QUARREL,
} from '../crossbow/constants';

/** Ball.power of a shuriken. */
export const SHURIKEN = 11;
/** Ball.power of an arrow loosed at a tap, half drawn and fully drawn: ARROW + its draw (0 to 2). */
export const ARROW = 12;
export const ARROW_FULL = ARROW + 2;
/** Whether `power` is an arrow's, at any draw. */
export const arrowKind = (power: number | undefined): boolean =>
  power !== undefined && power >= ARROW && power <= ARROW_FULL;
/** Ball.power of the kusarigama's chain flying out. */
export const HOOK = 15;
/** PlayerState.power of a smoke bomb just thrown; an explosive one's is NADE (throw.ts, plasma.ts's lob()). */
export const SMOKE = 16;
/** Ball.power of the chain coming back with a foe on its hook, and empty (past the flak's). */
export const HOOKED = 19;
export const HOOK_BACK = 20;
/** Ball.power of the chain held by the wall it caught, its ninja on it (grapple.ts). */
export const HOOK_FAST = 21;

/** Whether the flight's power names the kusarigama's chain, going or coming back. */
export const chainKind = (power: number | undefined): boolean =>
  power === HOOK || power === HOOKED || power === HOOK_BACK || power === HOOK_FAST;

/** Whether the flight's power names one of the ninja's projectiles. */
export const ninjaKind = (power: number | undefined): boolean =>
  power !== undefined &&
  ((power >= SHURIKEN && power <= ARROW_FULL) || chainKind(power) || power === QUARREL);

/**
 * The shuriken: SHURIKEN_MAX carried, SHURIKEN_HAND in the hand at a time (a reload takes the next
 * from the pouch), one thrown each SHURIKEN_COOL ticks while FIRE is held; G throws SHURIKEN_FAN of
 * them in a line (FAN_SPREAD). Each takes SHURIKEN_HP
 * (2 before the user, 2026-12-24: the ninjas were too strong).
 */
export const SHURIKEN_MAX = 30;
export const SHURIKEN_HAND = 10;
export const SHURIKEN_COOL = 6;
export const SHURIKEN_FAN = 3;
export const SHURIKEN_RELOAD = 40;
export const SHURIKEN_HP = 1;

/**
 * The yumi: ARROWS carried, one nocked. FIRE held draws it (the gun's `charge`, slowing him to his
 * kit's `slow`), let go looses it: a tap's arrow, a half draw's from CHARGE_TAP, a full draw's at
 * CHARGE_TICKS, each faster and harder (ARROW_HP, ARROW_SPEED). Nocking the next takes NOCK_TICKS.
 */
export const ARROWS = 12;
export const NOCK_TICKS = 30;
/**
 * An arrow hurts less when the bow is not fully drawn (the user, 2026-12-24, in every mode; any draw
 * killed since 2026-12-10): a tap's and a half draw's take these points, whatever the class's share
 * (Kit.damage), the armour first, twice as much on the head. A full draw's still puts any foe down,
 * through any armour (Infinity, harm()); a tactics match holds it to WOUNDS (tactics/data.ts). The
 * arrow that kills takes off the head or the limb it hits, nothing for the chest (pieceOf()).
 */
export const ARROW_HP: readonly number[] = [2, 4, Infinity];
/**
 * About twice a real war bow's 60 m/s at full draw: this is a game (the user, 2026-12-14; 70, 110
 * and 160 before, flying straight).
 */
export const ARROW_SPEED: readonly number[] = [55, 90, 130];
/**
 * How hard an arrow falls, as a share of the map's gravity (the user, 2026-12-14: its flight curves).
 * The players' GRAVITY is twice the Earth's for the sake of the jumps; an arrow
 * falls as a real one does, 9.8 m/s² on Earth (plasma.ts loft()).
 */
export const ARROW_FALL = 0.49;
/** 300 m since the user, 2026-12-14, about the most a strong war bow shoots (250 since 2026-12-10, 120 before). */
export const ARROW_RANGE = 300;

/**
 * The kusarigama's hook, on SPECIAL (hook.ts, room/hook.ts). Its weighted chain flies HOOK_RANGE
 * metres at HOOK_OUT m/s and takes HOOK_HP from the foe it hooks, then comes back at HOOK_SPEED with
 * him, for HOOK_HOLD ticks at most, until he is HOOK_NEAR metres from the ninja (HOOK_TOUCH off the
 * ground), centre to centre. Hooked, he stumbles HOOK_GRIP ticks (the wire's most), and HOOK_STUN
 * once he is let go: he can fight back almost at once (the user, 2026-12-03). HOOK_COOL after a throw
 * the next winds up: 2 s between two, with HOOK_WIND. HOOK_AWAY after it the chain is back in hand,
 * but for a foe caught on something on the way. HOOK_HP was 2 before the user, 2026-12-24.
 */
export const HOOK_RANGE = 12;
export const HOOK_OUT = 40;
export const HOOK_HP = 1;
export const HOOK_SPEED = 18;
export const HOOK_HOLD = 42;
export const HOOK_NEAR = 1.6;
export const HOOK_TOUCH = 0.9;
export const HOOK_GRIP = 63;
export const HOOK_STUN = 6;
export const HOOK_COOL = 105;
export const HOOK_AWAY = 62;

/**
 * The grapple (the user, 2026-12-04; grapple.ts, physics/tow.ts): the same throw at a wall or a roof
 * of the map pulls the ninja to the point it caught. GRAPPLE.range: how far from his eye, m; under 20
 * so that a tower of 26 m takes two throws, a double jump before the first included. `cool`: the ticks from
 * the start of a pull before a throw can catch a wall again. He flies at `speed` m/s, for `most` ticks
 * at most, then hangs there `hang` ticks by the chain, his feet `arms` m under it, or takes hold of a
 * ledge up to `lip` m higher than his hands reach on their own. Let go, he keeps `keep` of his speed, and
 * rises at `up` m/s at most: a jump gives him `hop` at least. That jump is his air jump: the pull takes
 * it, or a throw at the top of a double jump, then both again off the wall, would clear the tower.
 */
export const GRAPPLE = {
  range: 18,
  cool: 210,
  speed: 20,
  most: 90,
  hang: 30,
  arms: 2.6,
  lip: 1.2,
  keep: 0.5,
  up: 8,
  hop: 6,
} as const;
/** `tow` while the chain flies to the point it will catch: more than GRAPPLE.cool. */
export const TOW_OUT = 255;

/** The sickle's own strike on the foe the chain has pulled in, as he is let go: its reach (as a cut's) and its hp (4 before the user, 2026-12-24). */
export const HOOK_CUT = { reach: 2, arc: Math.PI, hp: 3 } as const;

/**
 * The kusarigama's reaping, on FIRE (the user, 2026-12-03): damage all round the ninja, the sickle
 * flying at the end of its chain, a turn each `turn` ticks. It takes `hp` from every foe within
 * `reach` (as a cut's: strike(), blade.ts) on the click's own step, then each `ticks` (0.8 s) while
 * FIRE is held. `cool`: the ticks after a strike before a new reaping can start, so that swapping
 * weapons does not strike faster (`cool` has 4 bits on the wire). `hp` was 2 before the user,
 * 2026-12-24; its half point is kept toward the next (Room.tally()).
 */
export const REAP = { ticks: 48, turn: 24, cool: 15, reach: 3.5, arc: Math.PI, hp: 1.5 } as const;

/**
 * G's volley of shuriken (the user, 2026-12-03: in a line, to cover more ground and
 * reach several foes): FAN_GAP ticks apart, so they fly abreast, the first down the look and one
 * each side of it, FAN_SPREAD rad off: a metre at 10 m. All three reach one man within 4 m or so.
 */
export const FAN_GAP = 1;
export const FAN_SPREAD = 0.1;

/**
 * The explosive bombs: BOMBS carried, BOMB_HAND in the hand, the next taken from the pouch in
 * BOMB_RELOAD ticks: one a second while FIRE is held, the wind-up (BOMB_WIND) included. Each flies and
 * bursts as the rifle's grenade (NADE_SPEED, NADE_R), its thrower hurt too, but takes BOMB_HP at its
 * centre (NADE_HP before the user, 2026-12-24). SMOKES smoke
 * bombs come with them (the rifle's grenades, `nades`): a burst of smoke SMOKE_R metres wide for
 * SMOKE_TICKS, which hurts no one and blinds the bots too (clouds.ts).
 */
export const BOMBS = 4;
export const BOMB_HP = 4;
export const BOMB_HAND = 1;
export const BOMB_RELOAD = 39;
export const SMOKES = 2;
export const SMOKE_R = 5;
export const SMOKE_TICKS = 8 * 60;

/**
 * The wind-up of each throw, ticks from the click to the release (the user, 2026-12-03: a throw
 * that looks human, with room to breathe, not one that leaves on the click): the hand gathers back
 * and whips forward, and the projectile leaves at the end, aimed where the look is then (throw.ts).
 * The ammunition is spent at the release; a swap, a reload, busy hands, a lock or a down before it
 * cancel the throw.
 * - the bomb, a full overhand throw: BOMB_WIND (0.33 s, the user, 2026-12-04: long enough to
 *   read the effort);
 * - the shuriken, a flick of the wrist: SHURIKEN_WIND for the first of a stream; held, each next
 *   one winds up as the last leaves, in SHURIKEN_STREAM (SHURIKEN_COOL), and keeps its cadence;
 * - the kusarigama, the chain swung once round: HOOK_WIND;
 * - the smoke bomb, an underhand toss: SMOKE_WIND.
 */
export const BOMB_WIND = 20;
export const SHURIKEN_WIND = 10;
export const SHURIKEN_STREAM = SHURIKEN_COOL;
export const HOOK_WIND = 15;
export const SMOKE_WIND = 16;

/**
 * The charged throw of the bombs and the smoke bomb (the user, 2026-12-10, issue #693): a tap
 * throws at NADE_SPEED; held, the arm stays cocked and the throw charges linearly, to BOMB_FLING
 * m/s once the key has been held BOMB_CHARGE ticks from the click (0.8 s); letting go throws.
 * - BOMB_WHIP and SMOKE_WHIP: the ticks of each wind-up's whip, from the cocked arm to the release,
 *   so the cock is at the wind minus the whip; `cool` counts the whip down (3 bits: 7 at most);
 * - BOMB_CHARGE: ticks from the click to the full charge, within the 6 bits of `charge`.
 * The bots let go at the cock and throw at NADE_SPEED, as before (bot/combat.ts).
 */
export const BOMB_FLING = 54;
export const BOMB_CHARGE = 48;
export const BOMB_WHIP = 7;
export const SMOKE_WHIP = 6;

/** Each projectile's speed (m/s), its radius against the map and bodies, and its range (m). */
export const FLIGHT: Readonly<Record<number, readonly [number, number, number]>> = {
  [SHURIKEN]: [90, 0.12, 45],
  [ARROW]: [ARROW_SPEED[0], 0.06, ARROW_RANGE],
  [ARROW + 1]: [ARROW_SPEED[1], 0.06, ARROW_RANGE],
  [ARROW_FULL]: [ARROW_SPEED[2], 0.06, ARROW_RANGE],
  [HOOK]: [HOOK_OUT, 0.15, HOOK_RANGE],
  [HOOKED]: [HOOK_SPEED, 0.15, HOOK_RANGE],
  [HOOK_BACK]: [HOOK_SPEED, 0.15, HOOK_RANGE],
  [HOOK_FAST]: [HOOK_OUT, 0.15, HOOK_RANGE],
  [QUARREL]: [CROSSBOW_SPEED, CROSSBOW_R, CROSSBOW_RANGE],
};

/**
 * What a hit of the projectile `power` takes. The thrown ones hit harder since the user, 2026-12-03
 * (1, 1 and 3 before): they ask him to be close and fire no steady stream. Back down since the user,
 * 2026-12-24, but for the arrows: the ninjas were too strong.
 */
export const hpOf = (power: number): number =>
  power === SHURIKEN
    ? SHURIKEN_HP
    : power === HOOK
      ? HOOK_HP
      : power === QUARREL
        ? CROSSBOW_HP
        : ARROW_HP[power - ARROW];
