// A rider's eyes on the landing's first crossing (Fly.first with Fly.ride), shaken by the shells that fall in the sea
// round his barge as the game shakes them (src/client/assault/approach/). A module, none in an older tree.
import type { createApproach } from '../src/client/assault/approach';
import { createEffects } from '../src/client/play/effects';
import type { Effects } from '../src/client/play/effects';
import type { LaneState } from '../src/shared/assault/lanes';
import type { PlayerState } from '../src/shared/types';
import type { World } from '../src/shared/world';

const [approach] = Object.values(
  import.meta.glob<{ createApproach: typeof createApproach }>(
    '../src/client/assault/approach/index.ts',
    { eager: true },
  ),
);
let feel: { fx: Effects; go: ReturnType<typeof createApproach>; t: number } | undefined;

/** What his eye is moved by at the round's tick `t`, `at` his feet: metres up, then the pitch and the roll. */
export const shaken = (
  world: World,
  t: number,
  dt: number,
  lanes: readonly LaneState[],
  at: Pick<PlayerState, 'x' | 'y' | 'z'>,
): [number, number, number] => {
  if (!approach) {
    return [0, 0, 0];
  }
  if (!feel || t < feel.t) {
    const fx = createEffects();
    feel = { fx, go: approach.createApproach(world, fx, () => {}), t };
  }
  feel.t = t;
  feel.go.frame(t, lanes, undefined, { ...at, down: 0 } as PlayerState, [at.x, at.y + 1.65, at.z]);
  feel.fx.update(undefined, 0, dt);
  return [feel.fx.dy, feel.fx.pitch, feel.fx.roll];
};
