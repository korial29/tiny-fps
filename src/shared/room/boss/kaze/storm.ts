// What Kazehime throws and blows, each tick, whatever her act (docs/KAZEHIME.md): her blades over the floor, her gust's
// clock, and the cyclone, its eye and its updrafts. The wind on the bodies is boss/kaze/wind.ts's, run after
// each one's step (room/step.ts).
import { lairOf } from '../../../boss';
import { cm, cutOf, galeMeets, spanOf, stops } from '../../../boss/kaze/gales';
import { DRAFT, EYE } from '../../../boss/kaze/data';
import { passed } from '../../../boss/kaze/wind';
import { inside } from '../../../boss/jarl/ground';
import type { Lair } from '../../../boss/data';
import type { Throne } from '../../../boss/match';
import { STEP_H, TICK_HZ } from '../../../constants/core';
import { hash } from '../../../maths/hash';
import { canStand, floorAt } from '../../../physics/collision';
import { heightOf } from '../../../physics/state';
import { ARM } from '../../../protocol/arm';
import { FRAG } from '../../../protocol/text';
import type { PlayerState } from '../../../types';
import type { World } from '../../../world';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { wound } from '../body';

/** One tick of her blades: whoever one meets, no box between, is hurt. */
export const gales = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): void => {
  const k = throne.kaze;
  const floor = lairOf(room.mapName, room.world.def, throne.kind).arena[1];
  k.gales.forEach(g => g.t++);
  k.gales = k.gales.filter(g => g.t < spanOf(g.kind));
  for (const g of k.gales) {
    for (const foe of up) {
      const q = foe.state;
      if (
        !q.down &&
        galeMeets(g, g.t, floor, q, heightOf(q)) &&
        !stops(room.world, g, floor, q.x, q.z)
      ) {
        const d = Math.hypot(q.x - g.x, q.z - g.z) || 1;
        const [dx, dz] = [(q.x - g.x) / d, (q.z - g.z) / d];
        wound(room, boss, foe, cutOf(g.kind).hit, FRAG.BLADE, dx, dz, ARM.KATANA);
      }
    }
  }
};

/** One tick of her gust's and her updrafts' clocks. */
export const winds = (throne: Throne): void => {
  const k = throne.kaze;
  const next = passed(k);
  [k.gust, k.drafts] = [next.gust, next.drafts];
};

/** Whether a floor is under the whole circle of `r` metres at (x, z), its middle clear of any box; the covers in it are no hole. */
export const firm = (w: World, lair: Lair, x: number, z: number, r: number): boolean => {
  const y = lair.arena[1];
  return Array.from({ length: 16 }, (_, k): [number, number] => {
    const a = (k * Math.PI) / 8;
    return [x + Math.cos(a) * r, z + Math.sin(a) * r];
  }).every(([px, pz]) => inside(lair, px, pz) && floorAt(w, px, pz, y + STEP_H) > y - STEP_H);
};

/** Where an updraft may stand: a man stands there, on the floor of the arena. */
const free = (w: World, lair: Lair, x: number, z: number): boolean => {
  const y = lair.arena[1];
  return (
    inside(lair, x, z) &&
    Math.abs(floorAt(w, x, z, y + STEP_H) - y) < STEP_H &&
    canStand({ x, y, z } as PlayerState, w)
  );
};

/** Two updrafts told, either side of the eye's middle, on the first line through it that has room for both. */
const raise = (room: Room, throne: Throne, lair: Lair): void => {
  const { eye, drafts } = throne.kaze;
  const from = hash(throne.seed, throne.now, 31) * Math.PI;
  for (let k = 0; k < 12; k++) {
    const a = from + (k * Math.PI) / 12;
    const at = Array.from({ length: DRAFT.n }, (_, i) => {
      const b = a + (2 * Math.PI * i) / DRAFT.n;
      return { x: cm(eye!.x + Math.cos(b) * DRAFT.off), z: cm(eye!.z + Math.sin(b) * DRAFT.off) };
    });
    if (at.every(({ x, z }) => free(room.world, lair, x, z))) {
      drafts.push(...at.map(o => ({ ...o, t: 0 })));
      return;
    }
  }
};

/** The next place of the eye, `near` to `far` off, on firm ground all round; where it is when it finds none. */
const next = (room: Room, throne: Throne, lair: Lair): [x: number, z: number] => {
  const { x, z } = throne.kaze.eye!;
  for (let k = 0; k < 24; k++) {
    const a = 2 * Math.PI * hash(throne.seed, throne.now, 40 + k);
    const r = EYE.near + (EYE.far - EYE.near) * hash(throne.seed, throne.now, 80 + k);
    const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
    // The straight way there too.
    if (
      [0.25, 0.5, 0.75, 1].every(u =>
        firm(room.world, lair, x + (px - x) * u, z + (pz - z) * u, EYE.r),
      )
    ) {
      return [px, pz];
    }
  }
  return [x, z];
};

/** One tick of the cyclone: the eye closes, rests with its updrafts, glides on; outside it the storm hurts. */
export const cyclone = (room: Room, throne: Throne, reds: readonly Player[]): void => {
  const k = throne.kaze;
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  const eye = (k.eye ??= { x: lair.arena[0], z: lair.arena[2], r: EYE.from });
  const want = throne.enraged() ? EYE.low : EYE.r;
  if (eye.r > want) {
    // Under half her bar it draws in slowly: nobody is left out at once.
    eye.r = Math.max(want, eye.r - (eye.r > EYE.r ? EYE.close : 1) / TICK_HZ);
    k.still = eye.r > EYE.r ? 0 : k.still;
  }
  if (eye.r <= EYE.r) {
    const [dx, dz] = [k.to[0] - eye.x, k.to[1] - eye.z];
    const d = Math.hypot(dx, dz);
    const step = EYE.glide / TICK_HZ;
    if (k.still > 0) {
      if (!--k.still) {
        k.to = next(room, throne, lair);
      }
    } else if (!k.settled || d <= step) {
      // There, or closed in for the first time: it rests, and the wind rises.
      [eye.x, eye.z] = k.settled ? k.to : [eye.x, eye.z];
      [k.settled, k.still] = [true, EYE.still];
      raise(room, throne, lair);
    } else {
      [eye.x, eye.z] = [eye.x + (dx / d) * step, eye.z + (dz / d) * step];
    }
  }
  for (const foe of reds) {
    const [q, id] = [foe.state, foe.info.id];
    if (q.down) {
      k.out.set(id, -EYE.spare);
      continue;
    }
    const n = Math.hypot(q.x - eye.x, q.z - eye.z) > eye.r ? (k.out.get(id) ?? 0) + 1 : 0;
    k.out.set(id, n);
    if (n > 0 && n % EYE.every === 0) {
      // Nobody's hit: it neither spares nor is spared by her blows.
      room.harm(foe, EYE.hit);
    }
  }
};
