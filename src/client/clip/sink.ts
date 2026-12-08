// How far a vault (MODE.VAULT) draws the body under its feet: the sim lifts the feet over the
// obstacle's top at once (shared/physics/vault.ts), a vaulter's hips and eye rise far less, the
// legs tucked over it. Shared by the third person's pelvis (gait/vault.ts) and the first person's
// eye (play/effects.ts), so that the own body and the view sink alike. Visual only.
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';

/** The share of the feet's rise over the take-off's floor that the body does not follow. */
export const SINK = 0.6;
/** How fast (1/s) what is left of the sink goes once the vault is over (onto a deep top). */
export const SINK_BACK = 12;

export interface Sink {
  /** The feet's height before the vault (NaN before any frame), and in it the take-off's. */
  y: number;
  y0: number;
  /** Whether the last frame was in a vault, and the sink then, metres. */
  on: boolean;
  s: number;
}

export const sink = (): Sink => ({ y: NaN, y0: 0, on: false, s: 0 });

/** One frame on for the player `p` (none: nothing sinks): the sink now, metres. */
export const sinkOn = (k: Sink, p: Pick<PlayerState, 'mode' | 'y'> | undefined, dt: number) => {
  if (p?.mode == MODE.VAULT) {
    // Seen first in the vault (a runner come into view): its feet now.
    k.y0 = k.on ? k.y0 : Number.isNaN(k.y) ? p.y : Math.min(k.y, p.y);
    k.on = true;
    k.s = SINK * Math.max(0, p.y - k.y0);
  } else {
    k.on = false;
    k.s *= Math.exp(-dt * SINK_BACK);
    k.y = p?.y ?? NaN;
  }
  return k.s;
};
