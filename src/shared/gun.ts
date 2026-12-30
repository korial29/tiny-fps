// The gun and the katana: the triggers, shared by the host and the client's prediction (a shot's
// plasma ball is plasma.ts's, the katana's strike test blade.ts's). No DOM, no Node API.
//
// `step()` is move() plus the weapons, one call per input on both sides, so the own ammo, cool, shots
// and swing are predicted exactly. Health and the packs are the host's: they never feed back into movement.
// A player who is down is moved with no keys (`down` is in the snapshot), so the predictor replays
// a fall and a respawn the way the host plays them.
import { HEAT_COOL, HEAT_LOCK } from './constants/guns';
import { FFA } from './deathmatch';
import { progress } from './caves/step';
import { steady } from './halberd';
import { LOCK_CALM, LOCK_REST, LOCK_TICKS } from './constants/blade';
import { EXEC, GLORY_DASH, GLORY_TICKS } from './constants/health';
import { KITS } from './kit';
import type { Kit } from './kit';
import { onChain, unhook } from './ninja/grapple';
import { dropThrow } from './ninja/throw';
import { coast, move, respawn } from './physics';
import type { Body } from './physics';
import { EV, KEY, MODE } from './types';
import type { Input, PlayerState } from './types';
import type { World } from './world';
import { STRIKE } from './gun/strike';
import type { Strike } from './gun/strike';
import { duel, sabering } from './gun/melee';
import { unload, wait } from './rocket/trigger';
import { restock } from './gun/racks';
import { holstered, stowOn } from './gun/stow';
import { wind } from './gun/swing';
import { inHand } from './gun/hands';
import { trigger } from './gun/trigger';

export { drawOf, felled, powerOf, within } from './gun/maths';

export { STRIKE } from './gun/strike';
export type { Strike } from './gun/strike';

/**
 * One input: the move, then the weapons. Returns what struck on this step (STRIKE), for the host to
 * resolve it: a shot, or a cut, which is not a shot.
 * - Down: the keys are dropped, and when `down` runs out the player is back at a spawn. In deathmatch,
 *   in capture the flag and on the landing's map it stops at 1: the host alone knows where he comes back, and puts him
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
  if (kit.halberd || p.halberd) {
    p.halberd = kit.halberd;
  }
  const s = act(p, steady(p, i), w, team, armed, bodies, kit);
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
  // Capture the flag's fall into the void laid him down in this step (sink()): no more of it.
  if (!down && p.down) {
    return STRIKE.NONE;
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
    [p.burst, p.chain, p.guard] = [0, false, 0];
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
    // seat of the rear a defender comes back at (assault/rear.ts). So does capture the flag's, for the
    // point of the camp (World.camps, respawn/).
    const floor = team < FFA && !w.def.assault && !w.camps ? 0 : 1;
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
  // The caves' finds and parts (caves/): his alone, not the brood's.
  if (kit.captive && w.caves && armed) {
    progress(p, w.caves, kit);
  }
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
    [p.charge, p.swing, p.heavy, p.burst, p.chain, p.guard] = [0, 0, false, 0, false, 0];
    unload(p);
    return STRIKE.NONE;
  }
  // The swing runs down, or waits at the top of its wind-up while it charges (gun/swing.ts).
  const top = wind(w, p, i, kit, armed && !busy);
  // The battery holds no more than the player carries, and nothing without the gun: a shot never
  // spends more than he has.
  p.mag = Math.min(p.mag ?? 0, Math.max(p.ammo, 0));
  const hand = inHand(p, i, kit);
  // A volley is dropped, unspent, by a switch of weapon, the launcher put away or the end of the match.
  if (hand != 6 || away || !armed) {
    unload(p);
  }
  // From here the Hunter's pistol in hand is the gun (sideSwap()); his harpoon is the gun otherwise.
  if (hand == 4) {
    sideSwap(p);
    swapped = true;
  }
  return trigger(p, i, w, bodies, kit, { hand, armed, busy, away, top, fresh });
};

export * from './gun/aim';
export { sabering } from './gun/melee';
