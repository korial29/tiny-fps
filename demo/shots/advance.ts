// A frame of the runner: a played move, a key script or straight on.
import { TICK_HZ } from '../../src/shared/constants/core';
import { move as physics } from '../../src/shared/physics';
import { onWire } from '../../src/shared/protocol/input';
import { step as weapon } from '../../src/shared/gun';
import { KEY } from '../../src/shared/types';
import { tumbling } from '../../src/client/ninja/bomb/fuse';
import { createRocketFx } from '../../src/client/rocket/fx';
import type { Vec3 } from '../shots-types';
import { cfg } from './config';
import { st } from './state';
import { played, world, kitOf } from './scene';

/** The runner a frame on: a played move by the physics' ticks up to the frame's time, else straight on. */
export const advance = () => {
  if (!st.me) {
    return;
  }
  if (cfg.keys && !played) {
    // The key script by the game's ticks, on the spot: the weapon's own state (charge, loose,
    // nock), the runner held where he hangs over the map.
    st.frames++;
    let ev = 0;
    for (; st.tick < st.frames * TICK_HZ * st.dt - 1e-9; st.tick++) {
      const t = st.tick / TICK_HZ;
      const keys = cfg.keys.reduce((k, [name, a, b]) => (t >= a && t < b ? k | KEY[name] : k), 0);
      const [x, y, z] = [st.me.x, st.me.y, st.me.z];
      weapon(
        st.me,
        onWire({ keys, yaw: st.me.yaw, pitch: 0, seq: st.tick }),
        world,
        0,
        true,
        [],
        kitOf(),
      );
      Object.assign(st.me, { x, y, z, vx: 0, vy: 0, vz: 0, ground: true });
      ev |= st.me.ev;
    }
    st.me.ev = ev;
    return;
  }
  if (!played) {
    st.me.x += st.me.vx * st.dt;
    st.me.z += st.me.vz * st.dt;
    return;
  }
  st.frames++;
  let ev = 0;
  for (; st.tick < st.frames * TICK_HZ * st.dt - 1e-9; st.tick++) {
    const keys = played.keys(st.tick);
    physics(st.me, onWire({ keys, yaw: played.yaw, pitch: 0, seq: 0 }), world, 0, [], kitOf());
    played.host?.(st.tick, st.me);
    st.fight?.step(st.tick);
    ev |= st.me.ev;
  }
  st.me.ev = ev;
};

/** A tracer with only a bomb in flight at `fly` (the runner's frame), tumbling on the page's clock. */
export const flying = (fly: Vec3) => ({
  solids: (out: number[]) => {
    const [c, s] = [Math.cos(st.me!.yaw), Math.sin(st.me!.yaw)];
    const p: Vec3 = [
      st.me!.x + c * fly[0] - s * fly[2],
      st.me!.y + fly[1],
      st.me!.z - s * fly[0] - c * fly[2],
    ];
    tumbling(out, p, false, st.now / 1000, 10);
  },
  draw: () => {},
  chain: () => undefined,
  pulled: () => false,
  shock: () => {},
  spit: () => {},
  rockets: createRocketFx(),
});
