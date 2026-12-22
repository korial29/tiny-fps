// How a swing runs, step by step: down, or held at the top of its wind-up while it charges, then let
// go. gun.ts's step() calls it before the triggers. No DOM, no Node API.
import { swingOf } from '../blade';
import { CUTS, HEAVY_MAX, HEAVY_TAP } from '../constants/blade';
import { PUNCHES, STING, TAILS, TAIL_LEAP } from '../constants/health';
import type { Kit } from '../kit';
import { EV, KEY, MODE } from '../types';
import type { Input, PlayerState } from '../types';

/**
 * One step of the swing of `p`, whose hands are `free` or not (busy, or the match over). Returns
 * whether it was at the top of its wind-up as the step began.
 */
export const wind = (p: PlayerState, i: Input, kit: Kit, free: boolean): boolean => {
  // The katana's swing runs down, but stays at the top of a cut's wind-up while FIRE is held there:
  // a charge. Let go after HEAVY_TAP, the rest of the cut is the heavy release, its own timer; busy
  // hands or the end of the match drop the charge and the cut goes on.
  // The xeno's tail strikes as the katana cuts, from its own table, and charges on the right
  // button (KEY.BLADE) where the katana does on FIRE; its claws never hold.
  const table = kit.xeno ? TAILS : CUTS;
  const { ticks, hold } = table[p.cut ?? 0];
  const top = !!p.swing && !p.heavy && ticks - p.swing === hold;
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
    p.mode === MODE.GROUND
  ) {
    p.vy = TAIL_LEAP;
    p.ev |= EV.JUMP;
  }
  return top;
};
