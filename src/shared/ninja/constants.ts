// The ninja's own arsenal (the user, 2026-11-30): as the Hunter, he finds his weapons on the racks
// and takes none of the marine's. Each sits in the fields of the marine weapon whose rack gives it,
// so the wire is unchanged:
// - the gun rack: the shuriken, in the Hunter pistol's fields (`side`, `sideMag`, `sided`, KEY.FISTS);
// - the katana rack: the yumi bow, in the gun's (`ammo`, `mag`; no weapon key);
// - the rail gun rack: bo-shuriken (the user, 2026-12-01, in place of a blowgun), in the rail
//   gun's (`rail`, `cap`, `railed`, KEY.RAIL);
// - the laser rifle rack: the kunai, in the rifle's (`rifle`, `clip`, `rifled`, KEY.RIFLE), and
//   smoke bombs in its grenades (`nades`, `lob`) on G.
// A projectile's kind is its Ball.power, past the Hunter's (DISK_RETURN) and under bit 6 (a
// grenade's flag on the wire). No DOM, no Node API.
import { HP_MAX } from '../constants/health';

/** Ball.power of a shuriken. */
export const SHURIKEN = 11;
/** Ball.power of an arrow loosed at a tap, half drawn and fully drawn: ARROW + its draw (0 to 2). */
export const ARROW = 12;
export const ARROW_FULL = ARROW + 2;
/** Ball.power of a bo-shuriken. */
export const SPIKE = 15;
/** Ball.power of a kunai. */
export const KUNAI = 16;

/** Whether the flight's power names one of the ninja's projectiles. */
export const ninjaKind = (power: number | undefined): boolean =>
  power !== undefined && power >= SHURIKEN && power <= KUNAI;

/**
 * The shuriken: SHURIKEN_MAX carried, SHURIKEN_HAND in the hand at a time (a reload takes the next
 * from the pouch), one thrown each SHURIKEN_COOL ticks while FIRE is held; G throws SHURIKEN_FAN of
 * them half as far apart (the pistol's burst). Each takes SHURIKEN_HP.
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
export const ARROW_HP: readonly number[] = [2, 4, HP_MAX];
export const ARROW_SPEED: readonly number[] = [70, 110, 160];
export const ARROW_RANGE = 120;

/**
 * The bo-shuriken, poisoned steel spikes: SPIKES carried, a volley of SPIKE_VOLLEY in the hand
 * (`cap`), all thrown on a click, one each SPIKE_GAP ticks (the pistol's `burst`), fanned
 * SPIKE_SPREAD rad apart; the next volley in hand SPIKE_RELOAD ticks later. Each takes SPIKE_HP and
 * poisons: the foe it reaches is dazed VENOM_TICKS (`daze`, past a blow's DAZE_TICKS: held at
 * DAZE_SPEED until the last DAZE_TICKS), his view dimmed meanwhile.
 */
export const SPIKES = 18;
export const SPIKE_VOLLEY = 3;
export const SPIKE_GAP = 3;
export const SPIKE_SPREAD = 0.035;
export const SPIKE_RELOAD = 36;
export const SPIKE_HP = 1;
export const VENOM_TICKS = 150;

/**
 * The kunai: KUNAIS carried, KUNAI_HAND in the hand, one thrown each KUNAI_COOL ticks (`cool` has 4
 * bits), KUNAI_HP each. SMOKES smoke bombs come with them (the rifle's grenades, `nades`): a burst
 * of smoke SMOKE_R metres wide for SMOKE_TICKS, which hurts no one.
 */
export const KUNAIS = 8;
export const KUNAI_HAND = 4;
export const KUNAI_COOL = 15;
export const KUNAI_RELOAD = 54;
export const KUNAI_HP = 3;
export const SMOKES = 2;
export const SMOKE_R = 5;
export const SMOKE_TICKS = 8 * 60;

/**
 * The wind-up of each throw, ticks from the click to the release (the user, 2026-12-03: a throw
 * that looks human, with room to breathe, not one that leaves on the click): the hand gathers back
 * and whips forward, and the projectile leaves at the end, aimed where the look is then (throw.ts).
 * The ammunition is spent at the release; a swap, a reload, busy hands, a lock or a down before it
 * cancel the throw.
 * - the kunai, a full overhand throw: KUNAI_WIND (0.25 s), as long as KUNAI_COOL, so that held
 *   the next winds up as the last leaves;
 * - the shuriken, a flick of the wrist: SHURIKEN_WIND for the first of a stream; held, each next
 *   one winds up as the last leaves, in SHURIKEN_STREAM (SHURIKEN_COOL), and keeps its cadence;
 * - the bo-shuriken, a short snap: SPIKE_WIND, then the volley SPIKE_GAP apart;
 * - the smoke bomb, an underhand toss: SMOKE_WIND.
 * Held, the kunai and the shuriken still release one each KUNAI_COOL (SHURIKEN_COOL) ticks.
 */
export const KUNAI_WIND = 15;
export const SHURIKEN_WIND = 10;
export const SHURIKEN_STREAM = SHURIKEN_COOL;
export const SPIKE_WIND = 13;
export const SMOKE_WIND = 16;

/** Each projectile's speed (m/s), its radius against the map and bodies, and its range (m). */
export const FLIGHT: Readonly<Record<number, readonly [number, number, number]>> = {
  [SHURIKEN]: [90, 0.12, 45],
  [ARROW]: [ARROW_SPEED[0], 0.06, ARROW_RANGE],
  [ARROW + 1]: [ARROW_SPEED[1], 0.06, ARROW_RANGE],
  [ARROW_FULL]: [ARROW_SPEED[2], 0.06, ARROW_RANGE],
  [SPIKE]: [70, 0.05, 40],
  [KUNAI]: [55, 0.1, 40],
};

/** What a hit of the projectile `power` takes. */
export const hpOf = (power: number): number =>
  power === SHURIKEN
    ? SHURIKEN_HP
    : power === SPIKE
      ? SPIKE_HP
      : power === KUNAI
        ? KUNAI_HP
        : ARROW_HP[power - ARROW];
