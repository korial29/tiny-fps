// The shape of the helmet's shell round the skull (data/helmet.ts): the visor, the jaw, the temple
// rails and the dreadlocks' roots are all seated on it.
import type { Vec3 } from '../../mesh';
import { ease, span } from '../../shape/ease';
import { HELM_WIDTH } from '../constants';
import { BELT, NAPE_GUARD, SHELL } from '../data/helmet';

/** The height the shell is widest at, at the angle `a`: dips to the bridge of the nose, climbs to the temples. */
export const belt = (a: number) => {
  const by = Math.abs(a);
  const past = Math.min(BELT.over, Math.max(0, by - BELT.level));
  const at = Math.min(by, BELT.level);
  return (
    BELT.front +
    (BELT.climb / 2) *
      (1 - Math.cos(at) + Math.sin(BELT.level) * (past - past ** 2 / (2 * BELT.over))) +
    BELT.bridge * (1 - Math.exp(-((by / BELT.within) ** 2)))
  );
};
/** How far the shell is come down to the nape at `a`, 0 to 1. */
export const down = (a: number) =>
  ease((Math.abs(a) - NAPE_GUARD.from) / (NAPE_GUARD.to - NAPE_GUARD.from));
/** The height of the shell's lower edge at `a`. */
export const edge = (a: number) => belt(a) - NAPE_GUARD.drop * down(a);

/** The shell at the angle `a` and the height `y`, `out` metres off it, level. */
export const shellAt = (a: number, y: number, out = 0): Vec3 => {
  const s = Math.max(-1, Math.min(1, (y - belt(a)) / (SHELL.crown - belt(a))));
  const c = Math.sqrt(1 - s * s);
  const ahead = (1 + Math.cos(a)) / 2;
  const r = s < 0 ? 1 - NAPE_GUARD.tuck * (1 - c) : c ** (1 + SHELL.lean * ahead);
  const deep =
    SHELL.behind +
    (SHELL.ahead - SHELL.behind) * ahead +
    SHELL.tail * Math.max(0, -Math.cos(a)) ** 2;
  return [
    (HELM_WIDTH * SHELL.wide * r + out) * Math.sin(a),
    y,
    SHELL.back * span(s, 0, 1) - (deep * r + out) * Math.cos(a),
  ];
};
/** The shell from its edge (`v` 0) to the crown, evenly round its arc. */
export const shellUp = (a: number, v: number): Vec3 => {
  const high = SHELL.crown - belt(a);
  const from = Math.asin((edge(a) - belt(a)) / high);
  return shellAt(a, belt(a) + high * Math.sin(from + (Math.PI * 0.4999 - from) * v));
};
