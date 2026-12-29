// `latched` (docs/CAVES.md "Scenes"): the marine across the chasm, the crawler that climbs him, until he is the room's own zombie,
// played as the survival's own are: fighters no room has (ids under zero), their gait, latch, fall and rise the game's.
import { TAKEN } from '../../../shared/caves/data';
import { ROLE } from '../../../shared/kit';
import { RISE } from '../../../shared/survival/crawler/data';
import { MODE } from '../../../shared/types';
import type { Choice, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { basis, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { CLOSE, NEAR } from '../../render/constants';
import { LIGHT } from '../../render/lights';
import { rackWeapon } from '../../render/props';
import { axis, mul } from '../../rig';
import type { Quat } from '../../rig';
import type { Runner } from '../../soldier/types';
import { ease, span } from '../../shape/ease';
import { castKin, victimOf } from '../../survival/crawler/kin';
import { leaveBody } from '../../survival/rise/rouse';
import { brood, landed } from '../../survival/kit';
import { arms } from '../../weapons/kit';
import { BOLT, CLIMB, FALLING, GAZE, LEAP, MAN, RUN, SHOTS, T, TORCH } from './latched.data';
import { HOST, HOST_LOOK, KIN, LEECH, RISER, hostAt, latchedOn, left, on, pinAt } from './host';
import { onHim } from './on-him';
import { through } from './track';
import type { Act, Show } from './types';

/** The crawler while it is the horde's to draw: on the ground, in its leap at `to`, on his face. */
const leechAt = (t: number, man: PlayerState, to: Vec3): PlayerState | undefined => {
  if (t < RUN[0][0] || t >= T.rise) {
    return undefined;
  }
  if (t >= T.latch) {
    return latchedOn(man);
  }
  const p = on(LEECH, RUN, Math.min(t, T.leap));
  const u = Math.max(0, (t - T.leap) / (T.grab - T.leap));
  const [dx, dz] = u ? [to[0] - p.x, to[2] - p.z] : [p.vx, p.vz];
  p.yaw = Math.atan2(-dx, -dz);
  if (u) {
    const rise = 4 * LEAP * u * (1 - u);
    Object.assign(p, {
      x: p.x + dx * u,
      y: p.y + (to[1] - 0.15 - p.y) * u + rise,
      z: p.z + dz * u,
    });
    Object.assign(p, { mode: MODE.AIR, ground: false });
  }
  return p;
};

/** The zombie getting up in the man's place: the page's own until it has the room's (shared/room/caves/riser.ts). */
const riserAt = (t: number): PlayerState | undefined => {
  if (t < T.rise) {
    return undefined;
  }
  return { ...on(RISER, MAN, t), fists: true, rise: left(T.rise, RISE, t) };
};

/** Metres a second a second, a body's and a dropped weapon's. */
const GRAVITY = 9.8;

const RGB = [1, 1, 1];

export const createLatched = (world: World): Act => {
  castKin(KIN);
  leaveBody(TAKEN.body, {});
  const looks = new Map<number, Choice>([
    [HOST, HOST_LOOK],
    [RISER, HOST_LOOK],
    [LEECH, { ...HOST_LOOK, role: ROLE.XENO }],
  ]);
  const book = new Map<number, Runner>();
  const hordeOf = landed(() => brood.createHorde?.(world));
  let was = 0;
  /** His joints as last drawn, and where his weapon left his hands. */
  let bones: Vec3[] | undefined;
  let dropped: Vec3 | undefined;

  /** The shots since the last frame: the muzzle's flash, the bolt, where it strikes the floor beyond it. */
  const fire = (
    man: PlayerState,
    t: number,
    prey: PlayerState | undefined,
    tracer: Show['tracer'],
  ) => {
    SHOTS.forEach((at, i) => {
      const tip = book.get(HOST)?.tip;
      if (at <= was || at > t || !tracer || !tip) {
        return;
      }
      const from: Vec3 = [man.x + tip[0], man.y + tip[1], man.z + tip[2]];
      const [, , f] = basis(man.yaw, man.pitch);
      const wide = (k: number) => BOLT.off * Math.sin(i * 2.4 + 1.9 * k);
      const to: Vec3 = prey
        ? [prey.x + wide(0), prey.y, prey.z + wide(1)]
        : ([0, 1, 2].map(k => from[k] + f[k] * BOLT.reach) as Vec3);
      tracer.flash(from, false, -1);
      tracer.streak(from, to);
      if (prey) {
        tracer.burst(to, true, false, { p: to, n: [0, 1, 0] });
      }
    });
  };

  return {
    light(t) {
      const k = through(TORCH.power, t)[0];
      if (k <= 0) {
        return undefined;
      }
      const man = hostAt(t);
      // Down, it is on the ground with him.
      const [ahead, up] = [TORCH.at[0], TORCH.at[1] - 0.8 * ease(span(t, T.dead, T.dead + 0.7))];
      const [, , f] = basis(man.yaw, 0);
      const flicker = 1 + 0.1 * Math.sin(23 * t) * Math.sin(8.7 * t + 1) + 0.06 * Math.sin(41 * t);
      return {
        kind: LIGHT.POINT,
        p: [man.x + ahead * f[0], man.y + up, man.z + ahead * f[2]],
        d: [0, -1, 0],
        cone: 0,
        range: TORCH.range,
        color: TORCH.color.map(v => v * k * flicker) as Vec3,
        shadow: false,
      };
    },
    lens(t, { at, yaw, pitch }, speed) {
      const man = riserAt(t) ?? hostAt(t);
      const [, , f] = basis(yaw, pitch);
      const off = Math.acos(
        Math.min(1, dot(f, unit([man.x - at[0], man.y + 1 - at[1], man.z - at[2]]))),
      );
      const [near, far] = GAZE.within;
      return (
        GAZE.fov *
        ease(span(t, GAZE.in[0], GAZE.in[1])) *
        (1 - ease(span(t, GAZE.out[0], GAZE.out[1]))) *
        (1 - ease(span(off, near, far))) *
        (1 - ease(span(speed, GAZE.speed[0], GAZE.speed[1])))
      );
    },
    draw({ v, pieces, eye, t, dt, tracer, others = [] }) {
      if (others.some(p => victimOf(p.id) === TAKEN.body)) {
        // The room's own lies there, and is drawn as every other.
        was = t;
        return;
      }
      const man = hostAt(t);
      const c = through(CLIMB, t)[0];
      const spot = () => bones && onHim(bones, man.yaw, c);
      const leech = leechAt(t, man, spot()?.at ?? [man.x, man.y + 0.4, man.z]);
      const riser = riserAt(t);
      const crowd = [man, ...(leech ? [leech] : []), ...(riser ? [riser] : [])];
      arms.animate(book, crowd, dt, world, undefined, [], undefined, looks);
      const r = book.get(HOST)!;
      r.pin = pinAt(t);
      // Cut while he still stands, the room's own falls from there.
      leaveBody(TAKEN.body, r.laid ? { laid: r.laid } : { stood: r.stood });
      fire(man, t, leech, tracer);
      const climbs = t >= T.grab && t < T.latch;
      const horde = hordeOf();
      horde?.begin(crowd, undefined, eye);
      for (const p of crowd) {
        if (p === leech && climbs) {
          continue;
        }
        if (horde?.takes(v, p)) {
          continue;
        }
        const d = Math.hypot(p.x - eye[0], p.z - eye[2]);
        const lod = d < CLOSE ? 3 : +(d < NEAR);
        const s = arms.soldier(
          v,
          book.get(p.id)!,
          RGB,
          lod,
          world.def.helmets,
          !!world.def.armor,
          pieces,
        );
        horde?.wears(p, s, book.get(p.id)!, pieces);
        if (p === man) {
          bones = s?.pos as Vec3[] | undefined;
        }
      }
      if (climbs && bones) {
        const [here, next] = [onHim(bones, man.yaw, c), onHim(bones, man.yaw, c + 0.06)];
        const up = unit(here.up);
        const to = sub(next.at, here.at);
        const f = unit(sub(to, up.map(a => a * dot(to, up)) as Vec3));
        brood.clinging?.(
          v,
          1 + +(Math.hypot(man.x - eye[0], man.z - eye[2]) < CLOSE),
          here.at,
          up,
          f,
          c * 2,
        );
      }
      horde?.end(v, dt);
      horde?.solids(v);
      if (t >= T.drop) {
        weapon(
          pieces,
          t - T.drop,
          (dropped ??= [
            man.x + (r.tip?.[0] ?? 0) * 0.5,
            man.y + 1.2,
            man.z + (r.tip?.[2] ?? 0) * 0.5,
          ]),
          man,
        );
      }
      was = t;
    },
  };
};

/** His weapon out of his hands, `u` seconds ago, turning over the ledge's lip into the dark. */
const weapon = (pieces: Show['pieces'], u: number, from: Vec3, man: PlayerState): void => {
  const { v, spin, axis: about, to } = FALLING;
  const y = from[1] + v[1] * u - (GRAVITY / 2) * u * u;
  if (y < to) {
    return;
  }
  const q: Quat = mul(axis(unit(about as Vec3), spin * u), axis([0, 1, 0], man.yaw));
  pieces.push({ m: rackWeapon(3), q, t: [from[0] + v[0] * u, y, from[2] + v[2] * u], k: 1 });
};
