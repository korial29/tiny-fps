// How a swing runs, step by step: down, or held at the top of its wind-up while it charges, then let
// go. gun.ts's step() calls it before the triggers. No DOM, no Node API.
import { wireAt } from '../assault/wire';
import { clawing, swingOf } from '../blade';
import { CUTS, HEAVY_MAX, HEAVY_TAP } from '../constants/blade';
import { PUNCHES, STING, TAILS, TAIL_LEAP } from '../constants/health';
import { ATTACKS } from '../halberd/data';
import type { Kit } from '../kit';
import { EV, KEY, MODE } from '../types';
import type { Input, PlayerState } from '../types';
import type { World } from '../world';
import { bound, surge } from './lunge';

/**
 * One step of the swing of `p`, whose hands are `free` or not (busy, or the match over). Returns
 * whether it was at the top of its wind-up as the step began.
 */
export const wind = (w: World, p: PlayerState, i: Input, kit: Kit, free: boolean): boolean => {
  // The katana's swing runs down, but stays at the top of a cut's wind-up while FIRE is held there:
  // a charge. Let go after HEAVY_TAP, the rest of the cut is the heavy release, its own timer; busy
  // hands or the end of the match drop the charge and the cut goes on.
  // The xeno's tail strikes as the katana cuts, from its own table, and charges on the right
  // button (KEY.BLADE) where the katana does on FIRE. Its claws charge on FIRE (the user,
  // 2026-12-22): only a swipe whose press is still held from its start (`charge` 1 through the
  // wind-up, beast()) waits at the top; let go sooner it strikes on its tick, as before the charge.
  // The guards' chief starts his next attack before this one is over (Kit.flow, bot/halberd/chief.ts).
  if (kit.flow !== undefined && p.halberd && p.swing && free && i.keys & KEY.FIRE) {
    const { ticks, strike } = ATTACKS[p.cut ?? 0];
    if (ticks - p.swing >= strike + kit.flow) {
      p.swing = 0;
    }
  }
  const table = kit.xeno ? TAILS : p.halberd ? ATTACKS : CUTS;
  const { ticks, hold } = table[p.cut ?? 0];
  const top = !!p.swing && !p.heavy && ticks - p.swing === hold;
  const claw = kit.xeno && clawing(p);
  const holding = !!(i.keys & (kit.xeno && !claw ? KEY.BLADE : KEY.FIRE));
  const charged = (p.charge ?? 0) > 0;
  // Hands busy, or the claws on a wall it clings to: no charge there.
  const barred = !free || (claw && p.mode === MODE.CLING);
  const poised = claw && !p.heavy && ticks - (p.swing ?? 0) < hold && holding && !barred && charged;
  if (kit.xeno && top && barred && (charged || !claw)) {
    [p.swing, p.charge] = [0, 0];
  } else if (top && free && holding && (claw ? charged : p.wield || kit.xeno)) {
    p.charge = Math.min((p.charge ?? 0) + 1, HEAVY_MAX);
  } else if (top && free && (p.charge ?? 0) >= HEAVY_TAP) {
    // The xeno's release keeps its charge to its end: how hard it strikes (sting()).
    [p.heavy, p.charge] = [true, kit.xeno ? p.charge : 0];
    p.swing = swingOf(p, table).ticks;
    if (claw) {
      bound(p, kit);
    }
  } else if (kit.xeno && top && free && !holding && charged) {
    // A short tap strikes at once from where it is poised (the user, 2026-11-23: one quick blow,
    // not the wind-up over again); while held, the tail stays coiled and the claws raised.
    p.charge = 0;
    p.swing = ticks - hold - 1;
  } else {
    // The xeno's charge is held at the top or let go, or begun by the claws: anywhere else it is gone.
    p.charge = top || (kit.xeno && !p.heavy) ? 0 : p.charge;
    // The katana's cuts go at one speed for all (the user, 2026-12-26: the ninja's went twice as
    // fast). Bare-handed, a hastier class runs the swing down faster, but stops on the tick of the wind-up's top and of
    // the strike (the cut's, or the punch's), so neither is skipped.
    const s = p.swing ?? 0;
    const c = swingOf(p, table);
    const blow = PUNCHES[p.cut ?? 0] ?? PUNCHES[0];
    const stop = (v: number) =>
      v == s - 1 &&
      (v == c.ticks - c.strike || v == blow.ticks - blow.strike || (!p.heavy && v == ticks - hold));
    const haste = p.wield ? 1 : kit.haste;
    p.swing = Math.max(0, haste > 1 && stop(s - 1) ? s - 1 : s - haste);
    if (claw && p.heavy) {
      surge(p, kit, c.ticks - p.swing);
    }
    p.heavy = !!p.swing && !!p.heavy;
    p.charge = kit.xeno && !p.heavy ? +poised : p.charge;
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
  return top;
};
