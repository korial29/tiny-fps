// The gun and the katana: the triggers, shared by the host and the client's prediction (a shot's
// plasma ball is plasma.ts's, the katana's strike test blade.ts's). No DOM, no Node API.
//
// `step()` is move() plus the weapons, one call per input on both sides, so the own ammo, cool, shots
// and swing are predicted exactly. Health and the packs are the host's: they never feed back into movement.
// A player who is down is moved with no keys (`down` is in the snapshot), so the predictor replays
// a fall and a respawn the way the host plays them.
import { cutOf, swingOf } from './blade';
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
  HEAT_COOL,
  HEAT_LOCK,
  HEAT_MAX,
  RAIL_SPEND,
  RAIL_RELOAD,
  RIFLE_RELOAD,
  BURST,
  BURST_GAP,
  RING_COST,
} from './constants/guns';
import { wireAt } from './assault/wire';
import { FFA } from './deathmatch';
import { FLAK_LOAD, FLAK_RELOAD } from './flak/constants';
import { CUTS, HEAVY_MAX, HEAVY_TAP, LOCK_CALM, LOCK_REST, LOCK_TICKS } from './constants/blade';
import {
  EXEC,
  GLORY_DASH,
  GLORY_TICKS,
  BLOW,
  PUNCHES,
  TAILS,
  TAIL_LEAP,
  STING,
} from './constants/health';
import { KITS } from './kit';
import type { Kit } from './kit';
import { ARROW, BOMB_RELOAD, NOCK_TICKS, SHURIKEN_HAND, SHURIKEN_RELOAD } from './ninja/constants';
import { onChain, unhook } from './ninja/grapple';
import { HAND, dropThrow, throwing } from './ninja/throw';
import { coast, move, respawn } from './physics';
import { tackling } from './tackle';
import type { Body } from './physics';
import { CUT, EV, KEY, MODE, SPECIAL_CUT } from './types';
import type { Input, PlayerState } from './types';
import type { World } from './world';
import { STRIKE } from './gun/strike';
import type { Strike } from './gun/strike';
import { beast, duel, sabering } from './gun/melee';
import { launch } from './gun/lunge';
import { drawOf, powerOf } from './gun/maths';
import { loosen } from './gun/spread';
import { FIRED, pull } from './flak/trigger';
import { pulse } from './repeater/trigger';
import { feed, unload, wait } from './rocket/trigger';
import { restock } from './gun/racks';
import { holstered, stowOn } from './gun/stow';

export { drawOf, felled, powerOf, within } from './gun/maths';

export { STRIKE } from './gun/strike';
export type { Strike } from './gun/strike';

/**
 * One input: the move, then the weapons. Returns what struck on this step (STRIKE), for the host to
 * resolve it: a shot, or a cut, which is not a shot.
 * - Down: the keys are dropped, and when `down` runs out the player is back at a spawn. In deathmatch
 *   and on the landing's map it stops at 1: the host alone knows where he comes back, and puts him
 *   there (room/haven.ts, room/assault.ts).
 * - Either team's rack fills the gun when the player steps into its circle (`rack` tells he is in it),
 *   and again each time he comes back; staying gives nothing. The katana rack gives the katana,
 *   once and for good: it stays until he goes down.
 * - The rail rack fills the rail gun with RAIL_MAX ticks of lightning on arrival, as the gun's does.
 * - In hand is the weapon he wants (KEY.BLADE the katana, KEY.RAIL the rail gun, neither the gun)
 *   when he has it, else the first he has of the gun, the katana and the rail gun; the katana
 *   stays in hand for the length of a swing. `wield` is the katana in hand, `railed` the rail gun.
 * - The gun fires from its battery (`mag`), the rail gun from its capsule (`cap`). An empty one, or
 *   KEY.RELOAD with room in it, swaps it for a full one from what he carries: `reload` ticks
 *   without firing, then it holds the kit's `mag` (`cap`, `clip`) or what is left. A switch of weapon drops it.
 *   The racks fill both.
 * - The rail gun throws its bolt on every step FIRE is held, spending a tick of it (`zapping`),
 *   unless it is `hot`: its `heat` rises while it fires and falls when it does not (HEAT_MAX).
 * - The laser rifle (KEY.RIFLE, `rifled`), filled at its rack on arrival, fires a round from its
 *   cell (`clip`) each RIFLE_COOL ticks while FIRE is held (STRIKE.LASER). Its rack loads NADE_MAX
 *   grenades too: SPECIAL (G) launches one (STRIKE.NADE) when `lob` is 0, even during
 *   a swap of the cell, then `lob` runs NADE_COOL ticks and the rifle holds its fire NADE_HOLD.
 * - The flak shotgun (KEY.RAIL with KEY.RIFLE, `flaked`; flak/), loaded at its rack on arrival
 *   for a class whose kit takes it: FIRE fires a barrel of shards (STRIKE.FLAK), SPECIAL both of
 *   pellets (STRIKE.BUCK), from its two `shells`, broken open as the others are swapped.
 *   The Hunter's wrist laser takes its fields, its rack and its keys (repeater/): FIRE held fires
 *   salvos of shots (STRIKE.PULSE), from the rounds carried, never swapped.
 * - The rocket launcher (KEY.BLADE with KEY.RAIL, `rocketed`; rocket/): FIRE held loads rockets,
 *   SPECIAL grenades, let go launches them all (STRIKE.ROCKETS, STRIKE.BOUNCERS).
 * - The trigger: `cool` and `swing` run down, and at 0 a held FIRE charges the gun, with ammo, and
 *   letting it go fires a ball as strong as the charge (powerOf()), spending as many shots; or it
 *   starts the katana's swing (`cut` from the keys), unless the hands are busy (a hang, a climb).
 *   The katana in hand, busy hands or no shot left drop the charge.
 *   SPECIAL (G or the right button) with the katana in hand and no swing starts the special of
 *   that cut instead, FIRE or not. The cut strikes `CUTS[cut].strike` ticks into
 *   its swing. The look is the input's, so both go where the player sees.
 * `armed` is false while the match is over: no weapon, no rack. `bodies` are move()'s.
 */
export const step = (
  p: PlayerState,
  i: Input,
  w: World,
  team: number,
  armed = true,
  bodies: readonly Body[] = [],
  kit: Kit = KITS[0],
): Strike => {
  swapped = false;
  const s = act(p, i, w, team, armed, bodies, kit);
  if (swapped) {
    sideSwap(p);
  }
  return s;
};

/**
 * Whether act() put the Hunter's pistol in the gun's fields this step (sideSwap()): step() puts
 * them back once it returns.
 */
let swapped = false;

/**
 * Swaps the Hunter's pistol (`side`, `sideMag`) with his harpoon (`ammo`, `mag`): while the pistol
 * is in hand, the step fires, charges, bursts and reloads it as the gun, with the gun's code.
 */
const sideSwap = (p: PlayerState) => {
  [p.ammo, p.side, p.mag, p.sideMag] = [p.side ?? -1, p.ammo, p.sideMag ?? 0, p.mag ?? 0];
};

/** step() but for putting the Hunter's pistol back in its own fields. */
const act = (
  p: PlayerState,
  i: Input,
  w: World,
  team: number,
  armed: boolean,
  bodies: readonly Body[],
  kit: Kit,
): Strike => {
  const down = p.down > 0;
  const locked = !down && (p.lock ?? 0) > 0;
  if (down || locked) {
    unhook(p);
  }
  // A glory kill, the xeno's or an execution: it dashes to its prey over the lock's
  // first GLORY_DASH ticks (feast() in room.ts gives it the speed), then stays. The two of a saber
  // lock close in on each other the same way (close() in room/melee.ts).
  const saber = sabering(p) && !!p.wield;
  const all = p.exec ? EXEC.TICKS : saber ? LOCK_TICKS : GLORY_TICKS;
  const killer = saber || !p.wield || p.exec === EXEC.KILLER;
  if (locked && killer && p.lock! > all - GLORY_DASH && (p.vx || p.vz)) {
    coast(p, w, bodies);
    p.ev = p.lock == all && !saber ? EV.DASH : 0;
    if (p.lock! <= all - GLORY_DASH + 1) {
      p.vx = p.vz = 0;
    }
  } else {
    move(p, down || locked ? { ...i, keys: 0 } : i, w, team, bodies, kit);
  }
  // A class's own health at a spawn, and never more than it has (a change of class).
  p.hp = Math.min(p.ev & EV.RESPAWN ? kit.hp : p.hp, kit.hp);
  // The rail gun cools on each step its bolt did not go out, slower while it is hot.
  p.heat = Math.max(0, (p.heat ?? 0) - (p.zapping ? 0 : p.hot ? 1 : HEAT_COOL));
  p.hot = !!p.hot && p.heat > HEAT_LOCK;
  [p.bloom, p.stray] = [Math.max(0, (p.bloom ?? 0) - 1), 0];
  p.zapping = false;
  p.zap = !!p.stun && !!p.zap;
  p.bump = !!p.stun && !!p.bump;
  p.ram = Math.max(0, (p.ram ?? 0) - 1);
  p.rest = Math.max(0, (p.rest ?? 0) - 1);
  wait(p);
  if (down || locked) {
    p.burst = 0;
    unload(p);
    // A throw of the ninja's being wound up is dropped (ninja/throw.ts).
    if (kit.ninja && (p.sided || p.railed || p.rifled)) {
      dropThrow(p);
    }
  }
  if (down) {
    // A fall under the kill floor has already put him back, and cleared `down`. Seraphfall's
    // bonus (kit.early) cuts the count's last ticks: down to its floor at once, 0 or deathmatch's 1
    // (the host brings him back there, room/step.ts). The landing's too: the host alone draws the
    // seat of the rear a defender comes back at (assault/rear.ts).
    const floor = team < FFA && !w.def.assault ? 0 : 1;
    if (p.down > floor) {
      p.down = p.down - 1 > floor + (kit.early ?? 0) ? p.down - 1 : floor;
      if (!p.down) {
        respawn(p, w, team, kit);
      }
    }
    return STRIKE.NONE;
  }
  if (locked) {
    return duel(p, i);
  }
  // FIRE pressed now and not at the last step: the fists chain their blows on a press.
  const fresh = !!(i.keys & KEY.FIRE) && !p.pressed;
  p.pressed = !!(i.keys & KEY.FIRE);
  // The racks, and nothing carried past the kit (gun/racks.ts).
  restock(p, w, kit, armed);
  const gear = kit.gear;
  const ninja = !!kit.ninja;
  const own = kit.hunter || ninja;
  const sideMag = ninja ? SHURIKEN_HAND : GUN_MAG;
  p.cool = Math.max(0, p.cool - 1);
  p.lob = Math.max(0, (p.lob ?? 0) - 1);
  // The xeno fights in the water as on a wall (the user, 2026-12-06: it swims out to a swimmer
  // and kills him); a man swimming has his hands full.
  const busy =
    p.mode === MODE.HANG ||
    p.mode === MODE.CLIMB ||
    p.mode === MODE.ROLL ||
    p.mode === MODE.VAULT ||
    (p.mode === MODE.SWIM && !kit.xeno) ||
    onChain(p.mode);
  // The user, 2026-12-08: no shot while the weapon is stowed for a parkour move (a wall-run, a
  // hang, a climb, a roll, a hard landing, a wall jump's push), nor before it is drawn back
  // (gun/stow.ts). The guns, the grenades and the ninja's throws wait; no reload starts, one under
  // way goes on; a charge is dropped, and FIRE held fires once the draw is over. The katana and
  // the fists are not put away: `busy` alone holds them. The kusarigama's grapple is movement,
  // thrown as before; the xeno has no weapon to put away (beast()).
  stowOn(p);
  const away = busy || holstered(p);
  // 2026-12-11, the user: the bump. While a bump's stumble runs his hands stop: no shot, reload,
  // swing, switch of weapon, throw or charge. A charge, a swing, a burst, a volley and a throw
  // under way are dropped; a reload under way waits; FIRE held starts afresh once it is over.
  // The user, 2026-12-18: so do they over the first LOCK_CALM ticks after a saber lock (`rest`).
  if (p.bump || (p.rest ?? 0) > LOCK_REST - LOCK_CALM) {
    // `charge` and `burst` hold the ninja's throw too (dropThrow()).
    [p.charge, p.swing, p.heavy, p.burst] = [0, 0, false, 0];
    unload(p);
    return STRIKE.NONE;
  }
  // The katana's swing runs down, but stays at the top of a cut's wind-up while FIRE is held there:
  // a charge. Let go after HEAVY_TAP, the rest of the cut is the heavy release, its own timer; busy
  // hands or the end of the match drop the charge and the cut goes on.
  // The xeno's tail strikes as the katana cuts, from its own table, and charges on the right
  // button (KEY.BLADE) where the katana does on FIRE; its claws never hold.
  const table = kit.xeno ? TAILS : CUTS;
  const { ticks, hold } = table[p.cut ?? 0];
  const top = !!p.swing && !p.heavy && ticks - p.swing === hold;
  const free = armed && !busy;
  const holding = !!(i.keys & (kit.xeno ? KEY.BLADE : KEY.FIRE));
  if (kit.xeno && top && !free) {
    [p.swing, p.charge] = [0, 0];
  } else if (top && free && holding && (p.wield || kit.xeno)) {
    p.charge = Math.min((p.charge ?? 0) + 1, HEAVY_MAX);
  } else if (top && free && (p.charge ?? 0) >= HEAVY_TAP) {
    // The tail's release keeps its charge to its end: how hard it strikes (sting()).
    [p.heavy, p.charge] = [true, kit.xeno ? p.charge : 0];
    p.swing = swingOf(p, table).ticks;
  } else if (kit.xeno && top && free && !holding && (p.charge ?? 0) > 0) {
    // A short tap strikes at once from where it is poised (the user, 2026-11-23: one quick blow,
    // not the wind-up over again); while held, the tail stays coiled.
    p.charge = 0;
    p.swing = ticks - hold - 1;
  } else {
    // The xeno's charge is its tail's alone, held at the top or let go: anywhere else it is gone.
    p.charge = top || (kit.xeno && !p.heavy) ? 0 : p.charge;
    // A hastier class runs the swing down faster, but stops on the tick of the wind-up's top and of
    // the strike (the cut's, or the punch's), so neither is skipped.
    const s = p.swing ?? 0;
    const c = swingOf(p, table);
    const blow = PUNCHES[p.cut ?? 0] ?? PUNCHES[0];
    const stop = (v: number) =>
      v == s - 1 &&
      (v == c.ticks - c.strike || v == blow.ticks - blow.strike || (!p.heavy && v == ticks - hold));
    p.swing = Math.max(0, kit.haste > 1 && stop(s - 1) ? s - 1 : s - kit.haste);
    p.heavy = !!p.swing && !!p.heavy;
    p.charge = kit.xeno && !p.heavy ? 0 : p.charge;
  }
  if (
    kit.xeno &&
    top &&
    free &&
    !holding &&
    p.heavy &&
    p.cut === STING.LEAP &&
    p.mode === MODE.GROUND &&
    // No leap out of the landing's barbed wire.
    !wireAt(w, p)
  ) {
    p.vy = TAIL_LEAP;
    p.ev |= EV.JUMP;
  }
  // The battery holds no more than the player carries, and nothing without the gun: a shot never
  // spends more than he has.
  p.mag = Math.min(p.mag ?? 0, Math.max(p.ammo, 0));
  // The hands: 0 the gun (the Hunter's harpoon), 1 the katana (his blades), 2 the rail gun (his
  // cannon), 3 the laser rifle (his disc), 4 the Hunter's pistol, 5 the flak shotgun (his wrist laser),
  // 6 the rocket launcher, -1 the fists.
  const has = [
    p.ammo >= 0,
    !!p.blade,
    (p.rail ?? -1) >= 0,
    (p.rifle ?? -1) >= 0,
    // restock() has set both.
    p.side! >= 0,
    p.flak! >= 0,
    p.rockets! >= 0,
  ];
  // The Hunter has no fists (the user, 2026-11-23): KEY.FISTS picks his pistol instead
  // (the user, 2026-11-26), and his blades come first when the choice is not his. RAIL and RIFLE
  // together ask for the flak shotgun (KEY.RAIL), BLADE and RAIL without RIFLE for the rocket launcher.
  const want =
    own && i.keys & KEY.FISTS
      ? 4
      : (i.keys & (KEY.BLADE | KEY.RAIL | KEY.RIFLE)) === (KEY.BLADE | KEY.RAIL)
        ? 6
        : i.keys & KEY.BLADE
          ? 1
          : (i.keys & (KEY.RAIL | KEY.RIFLE)) === (KEY.RAIL | KEY.RIFLE)
            ? 5
            : i.keys & KEY.RAIL
              ? 2
              : i.keys & KEY.RIFLE
                ? 3
                : 0;
  const fists = gear && !own && !!(i.keys & KEY.FISTS) && !(p.swing && p.wield);
  const first = own && has[1] ? 1 : has.indexOf(true);
  const hand = p.swing && p.wield ? 1 : fists ? -1 : has[want] ? want : first;
  // A switch of weapon drops the swap under way.
  const held = p.fists
    ? -1
    : p.rocketed
      ? 6
      : p.flaked
        ? 5
        : p.sided
          ? 4
          : p.rifled
            ? 3
            : p.railed
              ? 2
              : +!!p.wield;
  if (hand != held) {
    p.reload = 0;
    // And the salvo of the Hunter's wrist laser: his pistol would fire the rest of it.
    if (held == 5) {
      p.burst = 0;
    }
    // And the ninja's wind-up, or his bow's draw (ninja/throw.ts).
    if (ninja) {
      dropThrow(p);
      unhook(p);
    }
  }
  // A punch under way ends when a weapon comes to hand.
  if (p.swing && hand >= 0 && !p.wield) {
    p.swing = 0;
  }
  [p.wield, p.railed, p.rifled, p.fists, p.sided, p.flaked, p.rocketed] = [
    hand == 1,
    hand == 2,
    hand == 3,
    fists,
    hand == 4,
    hand == 5,
    hand == 6,
  ];
  // A volley is dropped, unspent, by a switch of weapon, the launcher put away or the end of the match.
  if (hand != 6 || away || !armed) {
    unload(p);
  }
  // From here the Hunter's pistol in hand is the gun (sideSwap()); his harpoon is the gun otherwise.
  if (hand == 4) {
    sideSwap(p);
    swapped = true;
  }
  const harpoon = !!kit.hunter && hand == 0;
  // The ninja's shuriken (the pistol's slot) and yumi (the gun's).
  const shuriken = ninja && hand == 4;
  const bow = ninja && hand == 0;
  if (!armed) {
    [p.charge, p.reload] = [kit.xeno ? p.charge : 0, 0];
    p.burst = ninja || p.flaked ? 0 : p.burst;
    return STRIKE.NONE;
  }
  // The battery, the capsule or the cell of the gun in hand: swapped when empty or on KEY.RELOAD,
  // then full.
  const [key, size, carried, ticks2] =
    hand == 5
      ? (['shells', FLAK_LOAD, p.flak!, FLAK_RELOAD] as const)
      : hand == 3
        ? (['clip', kit.clip, p.rifle!, ninja ? BOMB_RELOAD : RIFLE_RELOAD] as const)
        : hand == 2
          ? (['cap', kit.cap, p.rail!, RAIL_RELOAD] as const)
          : ([
              'mag',
              hand == 4 ? sideMag : kit.mag,
              p.ammo,
              shuriken ? SHURIKEN_RELOAD : bow ? NOCK_TICKS : harpoon ? HARPOON_RELOAD : GUN_RELOAD,
            ] as const);
  const [load, full] = [p[key] ?? 0, Math.min(size, carried)];
  if (p.reload) {
    if (!--p.reload) {
      p[key] = full;
    }
  } else if (
    hand >= 0 &&
    hand != 1 &&
    // The rocket launcher's barrels load as it fires (rocket/trigger.ts).
    hand != 6 &&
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
  if (p.swing && c.ticks - p.swing === c.strike) {
    return STRIKE.CUT;
  }
  if (kit.xeno) {
    beast(p, i, fresh, busy);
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
  // With the katana in hand and no swing, G or the right button (SPECIAL alone) cuts the ARC, from
  // the left with LEFT alone held, else from the right; a double click (SPECIAL with FIRE) cuts the
  // special of the cut the keys give.
  if (p.wield && i.keys & KEY.SPECIAL && !busy && !p.swing) {
    p.cut =
      i.keys & KEY.FIRE
        ? cutOf(i.keys, !kit.hunter) + SPECIAL_CUT
        : (i.keys & (KEY.LEFT | KEY.RIGHT)) === KEY.LEFT
          ? CUT.ARC_L
          : CUT.ARC_R;
    [p.swing, p.charge] = [CUTS[p.cut].ticks, 0];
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
    } else if (p.wield && !p.swing) {
      p.cut = cutOf(i.keys, !kit.hunter);
      [p.swing, p.charge] = [CUTS[p.cut].ticks, 0];
      launch(p);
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

export * from './gun/aim';
export { sabering } from './gun/melee';
