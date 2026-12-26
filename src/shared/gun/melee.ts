// The xeno's blows and the steps of a saber lock or a glory kill, which gun.ts's step() hands
// over to. No DOM, no Node API.
import { clawing, cutOf, swingOf } from '../blade';
import { BLOW, EXEC, STING, TAILS } from '../constants/health';
import { CUTS } from '../constants/blade';
import type { Kit } from '../kit';
import { CUT, KEY, MODE, SPECIAL_CUT } from '../types';
import type { Input, PlayerState } from '../types';
import { surge } from './lunge';
import { STRIKE } from './strike';
import type { Strike } from './strike';

/**
 * The xeno's blows: FIRE swipes the left claws, then the right at the next, a fresh press after a
 * swipe's strike throwing the next at once (BLOW). Held from the press on, it charges the swipe
 * (`charge`, wind() in swing.ts; the user, 2026-12-22): no other starts until it is let go. On a
 * wall (MODE.CLING) the claws charge nothing: each press is a plain swipe. The right button (KEY.BLADE) strikes with
 * the tail as FIRE cuts with the katana (TAILS): by the keys (cutOf()), its special with SPECIAL (a
 * double click), which can replace the first tap before it strikes. All tail attacks pause
 * at their wind-up while the button is held. On a wall the hands are free.
 */
export const beast = (p: PlayerState, i: Input, fresh: boolean, busy: boolean, kit: Kit): void => {
  if (busy) {
    return;
  }
  const c = TAILS[p.cut ?? 0];
  const claw = clawing(p);
  const tail = !!(i.keys & KEY.BLADE);
  const elapsed = c.ticks - (p.swing ?? 0);
  const special =
    tail &&
    !!(i.keys & KEY.SPECIAL) &&
    !!p.swing &&
    !claw &&
    !p.heavy &&
    (p.cut ?? 0) < SPECIAL_CUT &&
    elapsed < c.strike;
  if (tail && ((!p.swing && !p.charge) || special)) {
    const base = cutOf(i.keys);
    p.cut =
      i.keys & KEY.SPECIAL
        ? base === CUT.LEFT || base === CUT.RIGHT
          ? STING.SPIN
          : STING.LEAP
        : base;
    const charging = !(i.keys & KEY.DASH);
    [p.heavy, p.swing, p.charge] = charging
      ? [false, TAILS[p.cut].ticks - TAILS[p.cut].hold, 1]
      : [false, TAILS[p.cut].ticks, 0];
    return;
  }
  const clung = p.mode === MODE.CLING;
  const own = swingOf(p, TAILS);
  const next = p.swing ? fresh && claw && own.ticks - p.swing > own.strike : fresh || !clung;
  if (i.keys & KEY.FIRE && next) {
    // A charged swipe cut short: its bound is over, no speed of it kept.
    if (claw && p.heavy) {
      surge(p, kit, own.ticks);
    }
    p.cut = p.cut === BLOW.CLAW_L ? BLOW.CLAW_R : BLOW.CLAW_L;
    [p.heavy, p.swing, p.charge] = [false, TAILS[p.cut].ticks, +!clung];
  }
};

/**
 * A step in a saber lock: the blade stays in hand and no cut starts. Each FIRE press (FIRE held
 * now, not at the last step) pushes; no key steps out. The lock runs down to 1, where it waits for the host, who parts the two (room.ts).
 */
export const duel = (p: PlayerState, i: Input): Strike => {
  if (p.exec) {
    return execute(p);
  }
  const fire = !!(i.keys & KEY.FIRE);
  p.pushes = ((p.pushes ?? 0) + +(fire && !p.pressed && p.lock! > 1)) & 255;
  p.pressed = fire;
  p.lock = Math.max(1, p.lock! - 1);
  // The katana stays in hand: a glory kill's two (room.ts) hold none.
  [p.wield, p.swing, p.charge, p.chain] = [!!p.blade, 0, 0, false];
  return STRIKE.NONE;
};

/** A lock that is a saber lock, not a glory kill's execution: the blades cross. */
export const sabering = (p: Pick<PlayerState, 'lock' | 'exec'>): boolean => !!p.lock && !p.exec;

/**
 * A step of a glory kill's execution (EXEC), whatever the keys: with the katana in hand at its start
 * (`wield`, kept through it) the swordsman's two cuts start on their ticks of the lock (EXEC.CUTS: a
 * thrust, then a cut down whose strike is the lock's last tick), and strike no one; the fists'
 * start no swing (their blows are drawn). His victim holds no weapon up. Predicted, as a cut is.
 */
export const execute = (p: PlayerState): Strike => {
  p.lock = Math.max(1, p.lock! - 1);
  p.pushes = 0;
  const e = EXEC.TICKS - p.lock;
  const at = (EXEC.CUTS as readonly number[]).indexOf(e);
  const blade = p.exec === EXEC.KILLER && !!p.wield;
  p.cut = blade && at >= 0 ? [CUT.THRUST, CUT.SLASH][at] : p.cut;
  p.swing = blade && at >= 0 ? CUTS[p.cut!].ticks : Math.max(0, (p.swing ?? 0) - 1);
  [p.wield, p.charge, p.heavy, p.chain] = [blade, 0, false, false];
  return STRIKE.NONE;
};
