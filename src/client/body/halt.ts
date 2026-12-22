// The own strike's hold at a landed hit (Body.halt(); melee/ HOLD; the user, 2026-12-22, after a
// Cyberpunk 2077 reference): what is drawn from the host's swing ticks, drawn `lag` seconds behind.
import { TICK_HZ } from '../../shared/constants/core';
import type { PlayerState } from '../../shared/types';

/** `p` as it was `lag` seconds ago through its swing: the ticks it counts down, that many more. */
export const behind = <P extends Pick<PlayerState, 'swing'>>(p: P, lag: number): P =>
  lag > 0 && p.swing ? { ...p, swing: p.swing + lag * TICK_HZ } : p;
