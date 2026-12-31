// A frame of the runner: a played move, a key script or straight on.
import { TICK_HZ } from '../../src/shared/constants/core';
import { move as physics } from '../../src/shared/physics';
import { onWire } from '../../src/shared/protocol/input';
import { step as weapon } from '../../src/shared/gun';
import type { PlayerState } from '../../src/shared/types';
import { tumbling } from '../../src/client/ninja/bomb/fuse';
import { createRocketFx } from '../../src/client/rocket/fx';
import type { Vec3 } from '../shots-types';
import { duelTick, keysAt } from '../shots-duel';
import { lockTick } from '../shots-lock';
import { cfg, foeRole } from './config';
import { st } from './state';
import { played, world, rd, kitOf } from './scene';

/** The runner a frame on: a played move by the physics' ticks up to the frame's time, else straight on. */
export const advance = () => {
  if (!st.me) {
    return;
  }
  if (cfg.duel && st.foe && !played) {
    st.frames++;
    const pair: [PlayerState, PlayerState] = [st.me, st.foe];
    const evs = [0, 0];
    for (; st.tick < st.frames * TICK_HZ * st.dt - 1e-9; st.tick++) {
      const t = st.tick / TICK_HZ;
      duelTick(
        pair,
        [keysAt(cfg.keys ?? [], t), keysAt(cfg.duel.keys, t)],
        st.tick,
        [st.role!, foeRole],
        world,
        (who, met) => {
          if (who === st.me) {
            st.own?.parried(met);
          }
          rd.parried(who.id, 0, met);
          if (met === 'block') {
            // A ref from before has neither.
            const by = who === st.me ? st.foe! : st.me!;
            (rd as Partial<typeof rd>).blocked?.(by.id);
            if (by === st.me) {
              (st.own as Partial<NonNullable<typeof st.own>> | undefined)?.blocked?.();
            }
          }
        },
      );
      if (cfg.duel.lock) {
        lockTick(pair, st.tick, cfg.duel.lock);
      }
      pair.forEach((p, k) => (evs[k] |= p.ev));
    }
    pair.forEach((p, k) => (p.ev = evs[k]));
    return;
  }
  if (cfg.keys && !played) {
    // The key script by the game's ticks, on the spot: the weapon's own state (charge, loose,
    // nock), the runner held where he hangs over the map.
    st.frames++;
    let ev = 0;
    for (; st.tick < st.frames * TICK_HZ * st.dt - 1e-9; st.tick++) {
      const t = st.tick / TICK_HZ;
      const keys = keysAt(cfg.keys, t);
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
