// The screen of the red the Jarl holds up (Cam's `held`), as a match draws it (play/held/, body/clutch.ts):
// a tree from before them has his own eyes, his arms as they were.
import { had } from './had';
import type * as Disarm from '../src/client/soldier/disarm';
import type * as Held from '../src/client/play/held/view';
import type * as State from '../src/client/jarl/state';
import { eyeHeight } from '../src/shared/physics';
import type { PlayerState } from '../src/shared/types';
import type { Vec3 } from './shots-types';

const { createHeldView } = had(
  import.meta.glob<typeof Held>('../src/client/play/held/view.ts', { eager: true }),
);
const { holderOf } = had(
  import.meta.glob<typeof State>('../src/client/jarl/state.ts', { eager: true }),
);
const { disarmed } = had(
  import.meta.glob<typeof Disarm>('../src/client/soldier/disarm.ts', { eager: true }),
);

const view = createHeldView?.();
/** His look, which the view turns. */
let ctl: { yaw: number; pitch: number } | undefined;

/** `me` as his own body is told of him: nothing in hand while he is held. */
export const bared = (me: PlayerState): PlayerState =>
  view && holderOf?.(me.id) && disarmed ? disarmed(me) : me;

/** The eye, the look and the roll of `me`, whom the Jarl `by` grabs, `dt` seconds on. */
export const heldEye = (
  me: PlayerState,
  by: PlayerState,
  dt: number,
): [Vec3, number, number, number] => {
  const eye: Vec3 = [me.x, me.y + eyeHeight(me), me.z];
  // Not quite at him as he is seized: where a player looks who runs from him.
  ctl ??= { yaw: me.yaw + 0.7, pitch: 0 };
  const hang = view?.frame(holderOf?.(me.id), by, eye, ctl, dt, me.id);
  Object.assign(me, ctl);
  return [eye.map((v, i) => v + (hang?.off[i] ?? 0)) as Vec3, ctl.yaw, ctl.pitch, hang?.roll ?? 0];
};
