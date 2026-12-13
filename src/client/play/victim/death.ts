// A death by a survival crawler as its victim watches it (the user, 2026-12-13): in third person from
// the latch's first frame, a cut, to his respawn. One camera: close on his face while it holds him,
// easing back to his whole body as he falls and lies, then after the zombie his body rises as. It
// holds on the last of him when that zombie is put down, or when there is none. Pure, no DOM.
import { GLORY_TICKS } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { ground } from '../../../shared/relief';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import type { PlayerState } from '../../../shared/types';
import { damp } from '../../gait/spring';
import { ease } from '../../shape/ease';
import type { Vec3 } from '../../mesh';
import { crawled, zombieOf } from '../../survival/crawler/kin';
import { takenBy } from '../../survival/rise/taken';
import { KILLCAM } from '../killcam';
import type { Kill } from '../killcam';
import { CLOSE, EASES, LOW, OVER, WALLS, WIDE } from './data';
import { faceYaw } from './victim';

/** What the camera reads of the bodies as last drawn (Renderer): his head, and a body's middle. */
export interface Bodies {
  head(id: number): Vec3 | undefined;
  middle(id: number): Vec3 | undefined;
}

export interface DeathCam {
  /** Advances dt seconds; nothing unless `me` is dying, or lies dead, by a crawler. */
  frame(
    me: PlayerState | undefined,
    others: readonly PlayerState[],
    drawn: Bodies | undefined,
    dt: number,
  ): Kill | undefined;
}

/** Seconds the close shot turns over. */
const SPAN = GLORY_TICKS / TICK_HZ;

export const createDeathCam = (world: World): DeathCam => {
  let on = false;
  /** Seconds into the latch, the way his face turned and the side it is watched from (±1). */
  let [t, base, side] = [0, 0, 0];
  /** [value, speed] each: the pivot's x, y and z, the angle round it, the way back and up, the free length's share. */
  const s = Array.from({ length: 14 }, () => 0);
  const [ANGLE, BACK, RISE, FREE] = [6, 8, 10, 12];
  /** The angle it goes round to. */
  let to = 0;
  /** The zombie his body rose as, from the frame after it is seen: drawn until then where its crawler was. */
  let risen: number | undefined;

  /** The share of the line from the pivot along angle `a` that is free of the brushes, KILLCAM.PAD short of them. */
  const free = (a: number, back: number, rise: number): number => {
    const d: Vec3 = [Math.sin(a) * back, rise, Math.cos(a) * back];
    const len = Math.hypot(...d);
    const dir = d.map(c => c / len) as Vec3;
    return Math.min(1, ray(world, [s[0], s[2], s[4]], dir, len, KILLCAM.PAD) / len);
  };

  /** The nearest angle to `a` with room for the wide shot, or the one with the most. */
  const clear = (a: number): number => {
    let [best, most] = [a, 0];
    for (let i = 0; i <= 2 * WALLS.TURNS; i++) {
      const b = a + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / WALLS.TURNS;
      const f = free(b, WIDE.BACK, WIDE.RISE);
      if (f >= WALLS.CLEAR) {
        return b;
      }
      if (f > most) {
        [best, most] = [b, f];
      }
    }
    return best;
  };

  /** The latch: close on his face. */
  const latched = (me: PlayerState, others: readonly PlayerState[], head: Vec3, dt: number) => {
    if (!on) {
      const foe = others.find(q => q.id === me.foe);
      const feet: Vec3 = [me.x, me.y, me.z];
      base = faceYaw([foe ? [foe.x, foe.y, foe.z] : feet, feet], me.yaw) + Math.PI;
      s.fill(0);
      [s[0], s[2], s[4], s[BACK], s[RISE], s[FREE]] = [...head, CLOSE.BACK, CLOSE.RISE, 1];
      const [l, r] = [-1, 1].map(i => free(base + i * CLOSE.FROM, CLOSE.BACK, CLOSE.RISE));
      [on, t, side] = [true, 0, r >= l ? 1 : -1];
    }
    t += dt;
    head.forEach((v, i) => {
      // Eased after his head, so its jerks never shake the view.
      s[2 * i] += (v - s[2 * i]) * (1 - Math.exp(-dt * CLOSE.FOLLOW));
    });
    s[ANGLE] = base + side * (CLOSE.FROM + CLOSE.SWEEP * ease(Math.min(t / SPAN, 1)));
    to = s[ANGLE];
  };

  /** After it: on his body, or the zombie it rose as, as long as either is drawn. */
  const lying = (middle: Vec3 | undefined, feet: number, dt: number) => {
    // No body drawn any more: it stays where it last was.
    middle?.forEach((v, i) =>
      damp(s, 2 * i, i === 1 ? Math.max(v + OVER, feet + LOW) : v, EASES.AFTER, dt),
    );
    damp(s, BACK, WIDE.BACK, EASES.OUT, dt);
    damp(s, RISE, WIDE.RISE, EASES.OUT, dt);
    if (free(to, WIDE.BACK, WIDE.RISE) < WALLS.ROOM) {
      to = clear(to);
    }
    damp(s, ANGLE, to, EASES.ROUND, dt);
  };

  return {
    frame(me, others, drawn, dt) {
      const zombie = me && takenBy(me, others);
      const held = !!me && !me.down && crawled(me);
      if (!me || (!held && !(on && me.down))) {
        on = false;
        return undefined;
      }
      if (held) {
        latched(me, others, drawn?.head(me.id) ?? [me.x, me.y + CLOSE.EYES, me.z], dt);
      } else {
        // The next wave makes his zombie a plain xenomorph again: it is nothing of his any more.
        const his = zombie === undefined || zombieOf(me.id) === zombie;
        const body = others.find(q => q.id === risen) ?? me;
        lying(his ? drawn?.middle(body.id) : undefined, body.y, dt);
      }
      risen = zombie;
      // Off a wall at once, back out softly.
      const f = free(s[ANGLE], s[BACK], s[RISE]);
      damp(s, FREE, f, EASES.CLEAR, dt);
      if (s[FREE] > f) {
        [s[FREE], s[FREE + 1]] = [f, 0];
      }
      const [back, rise] = [s[BACK] * s[FREE], s[RISE] * s[FREE]];
      const at: Vec3 = [
        s[0] + Math.sin(s[ANGLE]) * back,
        s[2] + rise,
        s[4] + Math.cos(s[ANGLE]) * back,
      ];
      at[1] = Math.max(at[1], ground(world, at[0], at[2]) + KILLCAM.PAD);
      return {
        at,
        // Looking at the pivot: forward(yaw) is (-sin yaw, -cos yaw).
        yaw: s[ANGLE],
        pitch: Math.atan2(s[2] - at[1], back || 1),
        k: 1,
      };
    },
  };
};
