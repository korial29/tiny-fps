// The triggers of the weapon in hand (hands.ts): its reload, its charge, its shots, cuts and blows; the last
// part of a step's weapons, moved out of gun.ts as it was (a pure move). No DOM, no Node API.
import { chained, cutOf, swingOf } from '../blade';
import {
  GUN_MAG,
  CHARGE_TICKS,
  DISK_LOST,
  HUNTER_CELL_TICKS,
  HUNTER_LASER_COOL,
  GUN_RELOAD,
  HARPOON_RELOAD,
  GUN_TAP,
  PISTOL_BLOOM,
  RIFLE_BLOOM,
  NADE_COOL,
  NADE_HOLD,
  HEAT_MAX,
  RAIL_SPEND,
  RAIL_RELOAD,
  RIFLE_RELOAD,
  BURST,
  BURST_GAP,
  RING_COST,
} from '../constants/guns';
import { CROSSBOW_MAG, CROSSBOW_RELOAD } from '../crossbow/constants';
import { shootBolt } from '../crossbow/trigger';
import { FLAK_LOAD, FLAK_RELOAD } from '../flak/constants';
import { attackOf } from '../halberd';
import { CUTS } from '../constants/blade';
import { BLOW, PUNCHES, TAILS } from '../constants/health';
import type { Kit } from '../kit';
import { ARROW, BOMB_RELOAD, NOCK_TICKS, SHURIKEN_HAND, SHURIKEN_RELOAD } from '../ninja/constants';
import { HAND, throwing } from '../ninja/throw';
import { ROCKET_TUBES } from '../rocket/constants';
import { tackling } from '../tackle';
import type { Body } from '../physics';
import { CUT, KEY, MODE, SPECIAL_CUT } from '../types';
import type { Input, PlayerState } from '../types';
import type { World } from '../world';
import { STRIKE } from './strike';
import type { Strike } from './strike';
import { beast } from './melee';
import { guard, guardKey, guarding } from './guard';
import { launch, stepIn } from './lunge';
import { drawOf, powerOf } from './maths';
import { loosen } from './spread';
import { FIRED, pull } from '../flak/trigger';
import { pulse } from '../repeater/trigger';
import { feed } from '../rocket/trigger';

/** What the step has settled before the trigger. */
interface Grip {
  /** The weapon in hand (inHand()). */
  hand: number;
  /** False while the match is over. */
  armed: boolean;
  /** His hands are full: a hang, a climb, a roll, a vault, a swim. */
  busy: boolean;
  /** The same, or his weapon is stowed (gun/stow.ts). */
  away: boolean;
  /** The swing waits at the top of its wind-up (gun/swing.ts wind()). */
  top: boolean;
  /** FIRE pressed on this step and not on the last. */
  fresh: boolean;
}

/** One step of the trigger; the Hunter's pistol in hand is already in the gun's fields (gun.ts sideSwap()). */
export const trigger = (
  p: PlayerState,
  i: Input,
  w: World,
  bodies: readonly Body[],
  kit: Kit,
  { hand, armed, busy, away, top, fresh }: Grip,
): Strike => {
  const ninja = !!kit.ninja;
  const own = kit.hunter || ninja;
  const sideMag = ninja ? SHURIKEN_HAND : GUN_MAG;
  const harpoon = !!kit.hunter && hand == 0;
  // The ninja's shuriken (the pistol's slot) and yumi (the gun's).
  const shuriken = ninja && hand == 4;
  const bow = ninja && hand == 0;
  if (!armed) {
    p.guard = 0;
    [p.charge, p.reload] = [kit.xeno ? p.charge : 0, 0];
    p.burst = ninja || p.flaked ? 0 : p.burst;
    return STRIKE.NONE;
  }
  // The battery, the capsule or the cell of the gun in hand: swapped when empty or on KEY.RELOAD,
  // then full.
  const [key, size, carried, ticks2] =
    hand == 6
      ? ninja
        ? (['rockets', CROSSBOW_MAG, p.flak!, CROSSBOW_RELOAD] as const)
        : (['tubes', ROCKET_TUBES, p.rockets!, 0] as const)
      : hand == 5
        ? (['shells', FLAK_LOAD, p.flak!, FLAK_RELOAD] as const)
        : hand == 3
          ? (['clip', kit.clip, p.rifle!, ninja ? BOMB_RELOAD : RIFLE_RELOAD] as const)
          : hand == 2
            ? (['cap', kit.cap, p.rail!, RAIL_RELOAD] as const)
            : ([
                'mag',
                hand == 4 ? sideMag : kit.mag,
                p.ammo,
                shuriken
                  ? SHURIKEN_RELOAD
                  : bow
                    ? NOCK_TICKS
                    : harpoon
                      ? HARPOON_RELOAD
                      : GUN_RELOAD,
              ] as const);
  const [load, full] = [p[key] ?? 0, Math.min(size, carried)];
  if (p.reload) {
    if (!--p.reload) {
      p[key] = full;
    }
  } else if (
    hand >= 0 &&
    hand != 1 &&
    // The rocket launcher's barrels load as it fires (rocket/trigger.ts); the ninja's crossbow
    // swaps its magazine (`rockets`, of the bolts carried in `flak`).
    !(hand == 6 && !ninja) &&
    !(own && hand == 2) &&
    !(kit.hunter && hand == 5) &&
    !away &&
    load < full &&
    (!load || i.keys & KEY.RELOAD)
  ) {
    // The Hunter's cannon and the ninja's kusarigama are never swapped: they come back on their own (racks.ts).
    // Nor is his wrist laser, which fires all it carries.
    [p.reload, p.charge] = [ticks2, 0];
  }
  // With no weapon at all the swing is a punch (PUNCHES, by its blow), not a cut.
  const bare = hand < 0;
  const c = kit.xeno ? swingOf(p, TAILS) : bare ? (PUNCHES[p.cut ?? 0] ?? PUNCHES[0]) : swingOf(p);
  // A press once the katana's cut is on its way down asks for the next (chained()), which starts as
  // this one ends: no faster than two cuts apart. Not the Hunter's blades, nor a guard's halberd,
  // which has its two attacks alone (halberd/): no chain, no guard, no special, no step in.
  const sword = hand == 1 && !kit.hunter && !kit.halberd;
  const next = !!p.chain && !p.swing;
  p.chain =
    sword &&
    !busy &&
    !!p.swing &&
    (!!p.chain || (fresh && c.ticks - p.swing > (p.heavy ? 0 : CUTS[p.cut ?? 0].hold)));
  // The guard: the katana in hand and no cut under way or asked for (gun/guard.ts).
  const able = sword && !busy && !p.swing && !next && !p.stun;
  guard(p, guardKey(i.keys), able);
  if (p.swing && c.ticks - p.swing === c.strike) {
    return STRIKE.CUT;
  }
  if (kit.xeno) {
    beast(p, i, fresh, busy, kit);
    return STRIKE.NONE;
  }
  // The ninja's shuriken, kusarigama, bombs and smoke bombs are wound up, then thrown.
  if (ninja && hand >= HAND.HOOK && hand <= HAND.SHURIKEN) {
    return throwing(p, i, hand, kit, hand == HAND.HOOK ? busy : away, w);
  }
  // The gun's charge goes with the katana in hand and not charging, the rail gun, the hands busy,
  // or no shot left.
  if (
    bare ||
    (p.wield && !top) ||
    p.railed ||
    p.rifled ||
    p.flaked ||
    p.rocketed ||
    (p.wield ? busy : away) ||
    p.reload ||
    (!p.wield && !p.mag)
  ) {
    p.charge = 0;
  }
  // The Hunter's wrist laser keeps its salvo in `burst`, which the pistol's burst below would clear.
  if (p.flaked && kit.hunter) {
    return pulse(p, i, away);
  }
  // G with the pistol in hand: a burst of BURST plain shots (the kit's `burst` if set), BURST_GAP ticks apart, then twice its
  // cooldown. A swap, a reload, busy hands, a charge or an empty battery end it.
  // The Hunter's harpoon has no burst: its special is the scope, the client's alone (input.ts).
  const pistol = (hand == 0 || hand == 4) && !harpoon && !away && !p.reload && !p.charge && !!p.mag;
  p.burst = pistol ? (p.burst ?? 0) : 0;
  // The ninja's bow has none either (his shuriken throw a fan: ninja/throw.ts).
  if (pistol && !bow && !p.cool && (p.burst || i.keys & KEY.SPECIAL)) {
    p.burst = (p.burst || (kit.burst ?? BURST)) - 1;
    p.power = 1;
    p.ammo--;
    p.mag!--;
    p.shots = (p.shots + 1) & 255;
    p.cool = p.burst ? BURST_GAP : Math.min(15, kit.cool * 2);
    return STRIKE.SHOT;
  }
  // The flak shotgun in hand: FIRE one barrel of shards, SPECIAL both barrels of pellets (pull()).
  if (p.flaked) {
    const fired = pull(p, i, away);
    return fired === FIRED.SHARDS
      ? STRIKE.FLAK
      : fired === FIRED.PELLETS
        ? STRIKE.BUCK
        : STRIKE.NONE;
  }
  if (p.rocketed && ninja) {
    return shootBolt(p, i, away);
  }
  if (p.rocketed) {
    return away ? STRIKE.NONE : feed(p, i.keys);
  }
  // G with the rail gun in hand: a discharge all round him (the host's ring()), RING_COST of the
  // capsule, which overheats the gun: it cools 2 s before it fires again.
  if (
    p.railed &&
    !own &&
    i.keys & KEY.SPECIAL &&
    !away &&
    !p.reload &&
    !p.hot &&
    p.cap! >= RING_COST
  ) {
    p.rail! -= RING_COST;
    p.cap! -= RING_COST;
    [p.heat, p.hot] = [HEAT_MAX, true];
    p.shots = (p.shots + 1) & 255;
    return STRIKE.RING;
  }
  // G with the rifle in hand (SPECIAL, with or without FIRE): a grenade from its launcher.
  if (p.rifled && i.keys & KEY.SPECIAL && !away && p.nades && !p.lob) {
    p.nades--;
    [p.lob, p.cool] = [NADE_COOL, NADE_HOLD];
    p.shots = (p.shots + 1) & 255;
    return STRIKE.NADE;
  }
  if (p.wield && next && !busy) {
    p.cut = chained(p.cut ?? 0);
    [p.swing, p.charge, p.guard] = [CUTS[p.cut].ticks, 0, 0];
    stepIn(p, w, bodies, !!(i.keys & KEY.BACK));
    return STRIKE.NONE;
  }
  // With the katana in hand and no swing, G or the right button (SPECIAL alone) cuts the ARC, from
  // the left with LEFT alone held, else from the right; a double click (SPECIAL with FIRE) cuts the
  // special of the cut the keys give.
  if (p.wield && !kit.halberd && i.keys & KEY.SPECIAL && !busy && !p.swing) {
    p.cut =
      i.keys & KEY.FIRE
        ? cutOf(i.keys, !kit.hunter) + SPECIAL_CUT
        : (i.keys & (KEY.LEFT | KEY.RIGHT)) === KEY.LEFT
          ? CUT.ARC_L
          : CUT.ARC_R;
    [p.swing, p.charge, p.guard] = [CUTS[p.cut].ticks, 0, 0];
    launch(p);
    return STRIKE.NONE;
  }
  if (i.keys & KEY.FIRE && (bare || p.wield ? !busy : !away)) {
    if (bare) {
      // A punch, and the next when it is over while FIRE is held: a jab, or a lunge on the run. A
      // fresh press after the strike chains the next blow (BLOW).
      if (!p.swing) {
        const run =
          tackling(p) ||
          (p.mode === MODE.GROUND &&
            !!(i.keys & KEY.SPRINT) &&
            p.vx * p.vx + p.vz * p.vz > kit.run * kit.run);
        p.cut = run ? BLOW.LUNGE : BLOW.JAB;
        [p.heavy, p.swing] = [false, PUNCHES[p.cut].ticks];
      } else if (fresh && p.cut! < BLOW.HOOK && c.ticks - p.swing > c.strike) {
        p.cut!++;
        p.swing = PUNCHES[p.cut!].ticks;
      }
    } else if (p.wield && !p.swing && (fresh || !guarding(p))) {
      // Out of the guard only a fresh press cuts: FIRE still held from before leaves it up.
      p.cut = kit.halberd ? attackOf(i.keys) : cutOf(i.keys, !kit.hunter);
      [p.swing, p.charge, p.guard] = [swingOf(p).ticks, 0, 0];
      if (sword) {
        stepIn(p, w, bodies, !!(i.keys & KEY.BACK));
      }
    } else if (p.rifled && kit.hunter) {
      // The Hunter's disc (the user, 2026-11-23: a weapon of its own, on key 4): thrown on FIRE,
      // it comes back like a boomerang (Room.fly()); thrown again only once it is back in the hand.
      if (!p.clip) {
        p.clip = DISK_LOST;
        p.shots = (p.shots + 1) & 255;
        return STRIKE.DISK;
      }
    } else if (p.rifled) {
      if (!p.cool && p.clip && !p.reload) {
        p.rifle!--;
        p.clip--;
        p.cool = kit.rifleCool;
        loosen(p, RIFLE_BLOOM);
        p.shots = (p.shots + 1) & 255;
        return STRIKE.LASER;
      }
    } else if (p.railed && kit.hunter) {
      // The Hunter's shoulder cannon fires on the click, one shot each HUNTER_LASER_COOL ticks while
      // held (the user, 2026-11-23): down the look, or at the foe it has locked on (Room.shoulder()).
      if (!p.cool && p.cap) {
        p.cool = HUNTER_LASER_COOL;
        p.cap--;
        p.rail = HUNTER_CELL_TICKS;
        p.shots = (p.shots + 1) & 255;
        return STRIKE.RAIL;
      }
    } else if (p.railed) {
      if (p.cap && !p.reload && !p.hot) {
        // The bolt goes out every step; `cool` makes it spend a tick each RAIL_SPEND of them. It
        // heats the gun, which overheats at HEAT_MAX.
        p.heat = (p.heat ?? 0) + 1;
        p.hot = p.heat >= HEAT_MAX;
        if (!p.cool) {
          p.rail!--;
          p.cap--;
          p.cool = RAIL_SPEND;
        }
        p.zapping = true;
        return STRIKE.RAIL;
      }
    } else if (!p.wield && !p.cool && p.mag && !p.reload) {
      if (harpoon) {
        // A harpoon's bolt: one on each cooldown while FIRE is held, no charge.
        p.power = 1;
        p.ammo--;
        p.mag--;
        p.charge = 0;
        p.cool = kit.cool;
        p.shots = (p.shots + 1) & 255;
        return STRIKE.SHOT;
      }
      // The pistol fires on the press (the user, 2026-12-12); held on, it charges the next shot, let
      // go below. The ninja's bow only draws.
      const shot = !bow && !p.charge;
      if (shot) {
        p.power = 1;
        p.ammo--;
        p.mag--;
        p.shots = (p.shots + 1) & 255;
        p.cool = GUN_TAP;
        loosen(p, PISTOL_BLOOM);
      }
      p.charge = p.mag ? Math.min((p.charge ?? 0) + 1, CHARGE_TICKS) : 0;
      if (shot) {
        return STRIKE.SHOT;
      }
    }
  } else if (p.charge && bow) {
    // Let go, the bow looses one arrow, as fast and hard as it was drawn.
    p.power = ARROW + drawOf(p.charge);
    p.charge = 0;
    p.ammo--;
    p.mag!--;
    p.shots = (p.shots + 1) & 255;
    p.cool = kit.cool;
    return STRIKE.SHOT;
  } else if (p.charge) {
    // Let go: one ball as strong as the charge, spending as many shots. Under two shots' worth it
    // was a click, which has fired on its press.
    const power = powerOf(p.charge);
    p.charge = 0;
    if (power < 2) {
      return STRIKE.NONE;
    }
    p.power = Math.min(power, p.mag!);
    p.ammo -= p.power;
    p.mag = p.mag! - p.power;
    p.shots = (p.shots + 1) & 255;
    p.cool = kit.cool;
    return STRIKE.SHOT;
  }
  return STRIKE.NONE;
};
