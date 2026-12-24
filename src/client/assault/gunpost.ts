// The bunkers' and the nests' laser machine guns on the client (issue #961), a chunk of its own loaded on a map
// with the landing's places (play/match.ts): each gun drawn at its pivot, turned to its gunner's
// look (the own predicted, the others as interpolated) or drooping in its seat's middle when nobody
// holds it, its emitters and vents glowing with its heat (the model of #963, gun/); its gunners
// drawn round it, their hands on its grips, and the own eye behind its slot (gun/rider.ts); the
// prompt of E at a gun; the held gun's heat bar.
import { GUN_HEAT } from '../../shared/assault/data';
import { gunsOf } from '../../shared/assault/gun';
import type { Seat } from '../../shared/assault/types';
import { NOBODY } from '../../shared/types';
import type { AssaultState, PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Tracer } from '../beams/types';
import { glow } from '../flag/flag';
import { basis, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { OUT_HINT } from '../hud/text';
import type { Out } from '../verts';
import { ORIGIN, mesh } from '../render/store';
import type { Pieces } from '../render/store';
import type { Audio } from '../sfx/audio';
import { quatOf } from '../shape/vec';
import { DROOP, FAR, GLOW_COLD, GLOW_HOT, SHAKE } from './data';
import { NEAR, VENT_COLD, VENT_HOT } from './gun/data';
import { gunModel } from './gun/model';
import { redden } from './gun/redden';
import { gunEye, mounted } from './gun/rider';
import { createHeatBar } from './heat';
import { LEAVE_ACT, gunAct } from './hint';
import { muzzles } from './muzzle';
import type { Firing } from './muzzle';
import { createReport } from './report';
import { createReticle } from './reticle';
import { createShake } from './shake';
import type { Shake } from './shake';

/** The predictor's view of the gun the own player holds (Predictor.gunning()). */
type Held = { k: number; heat: number; hot: boolean } | undefined;

export interface GunPost {
  /**
   * What E does at a gun for `me` of `team` at `now` ms: LEAVE_ACT for OUT_HINT seconds after he
   * mounts one, the prompt to man one within reach (hint.ts; none for a `xeno`), else ''.
   */
  act(
    me: PlayerState | undefined,
    a: AssaultState | undefined,
    team: number,
    held: Held,
    now: number,
    xeno?: boolean,
  ): string;
  /** The held gun's heat bar and its reticle, `zoom` (0 to 1) of the way in; hidden off a gun. */
  heat(held: Held, zoom?: number): void;
  /**
   * `bodies` as drawn: each gunner (AssaultState.guns' `gunner`) round his gun's pivot, his
   * hands on its grips and nothing else in them (gun/rider.ts); the others as they are. The own
   * player `you` goes by the gun he holds as predicted (`held`), not by the snapshot's.
   */
  mount(
    bodies: PlayerState[],
    a: AssaultState | undefined,
    you?: number,
    held?: Held,
  ): PlayerState[];
  /**
   * Every gun's kick this frame (shake.ts), `dt` s after the last, the held one's as predicted: draw()
   * recoils them by it. Returns the held one's for the camera, `zoom` (0 to 1) in; undefined off a gun.
   */
  shake(held: Held, a: AssaultState | undefined, dt: number, zoom: number): Shake | undefined;
  /** After shake(): the guns that fired are heard (report.ts), their muzzles flash, and the bolts leave them (muzzle.ts); `bodies` with the own one, `you`, on his live look. */
  fire(
    tracer: Pick<Tracer, 'flash' | 'guns'>,
    bodies: readonly PlayerState[],
    a: AssaultState | undefined,
    you?: number,
    held?: Held,
  ): void;
  /** The own eye as drawn on the gun he holds (`held`), looking `yaw`, `pitch`; undefined off a gun. */
  eye(held: Held, yaw: number, pitch: number): Vec3 | undefined;
  /**
   * Each gun near `eye`, turned to its gunner among `bodies` (the own one first): its rigid parts as
   * `pieces` of the store when given (store.ts), its emitters and vents into `o`, glowing with its heat.
   */
  draw(
    o: Out,
    eye: Vec3,
    bodies: readonly PlayerState[],
    a: AssaultState | undefined,
    pieces?: Pieces,
  ): void;
}

/** The model's axes as the world's: place() into the store's frame unturned. */
const STRAIGHT: [Vec3, Vec3, Vec3] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];

/** A seat's pivot. */
const at = ([x, y, z]: Seat): Vec3 => [x, y, z];

/** `at`, `d` metres back along the unit look `ahead`. */
const behind = (at: Vec3, ahead: Vec3, d: number): Vec3 => [
  at[0] - ahead[0] * d,
  at[1] - ahead[1] * d,
  at[2] - ahead[2] * d,
];

export const createGunPost = (
  screen: HTMLElement,
  world: World,
  audio?: Pick<Audio, 'play' | 'bank'>,
): GunPost => {
  const def = world.def.assault!;
  const guns = gunsOf(def);
  // Near and far (gun/model.ts), built with the chunk.
  const models = [gunModel(0), gunModel(2)];
  // The left barrel's vertices first, then the right's, as many.
  const half = (v: number[]) => [v.slice(0, v.length / 2), v.slice(v.length / 2)];
  const halves = models.map(m => ({ emitters: half(m.emitters), muzzles: half(m.muzzles) }));
  /** A rigid part written to the store once, under `key`. */
  const stored = (key: string, src: number[]) =>
    mesh(`gun ${key}`, m => place(m, src, ORIGIN, STRAIGHT, [0, 0, 0], 1));
  // Written now, with the chunk, never in the frame a gun first shows (the 2026-12-19 rule).
  models.forEach((m, lod) =>
    (['mount', 'stand', 'yoke', 'cradle'] as const).forEach(part =>
      stored(`${part} ${lod}`, m[part]),
    ),
  );
  /** A rigid part at `at` turned to `axes`: a piece of the store, or vertices into `o`. */
  const put = (
    o: Out,
    pieces: Pieces | undefined,
    key: string,
    src: number[],
    at: Vec3,
    axes: [Vec3, Vec3, Vec3],
  ) =>
    pieces
      ? pieces.push({ m: stored(key, src), q: quatOf(axes), t: at, k: 1 })
      : place(o, src, at, axes, [0, 0, 0], 1);
  const bar = createHeatBar(screen);
  const reticle = createReticle(screen);
  /** The guns heard (report.ts); none on a page without sound. */
  const report = audio && createReport(audio);
  /** The seconds the last shake() moved on by. */
  let step = 0;
  /** When the own player mounted the gun he holds, ms; -1 off a gun. */
  let since = -1;
  /** Each gun's kick, and what it is now. */
  const shakes = guns.map(() => createShake());
  const kicks: (Shake | undefined)[] = guns.map(() => undefined);
  return {
    act(me, a, team, held, now, xeno) {
      if (held) {
        since = since < 0 ? now : since;
        return now - since < OUT_HINT * 1000 ? LEAVE_ACT : '';
      }
      since = -1;
      return gunAct(me, def, a, team, xeno);
    },
    heat(held, zoom) {
      bar.show(held);
      reticle.show(held, zoom);
    },
    mount(bodies, a, you, held) {
      if (!held && !a?.guns.some(g => g.gunner !== NOBODY)) {
        return bodies;
      }
      return bodies.map(p => {
        const k =
          p.id === you ? (held?.k ?? -1) : (a?.guns.findIndex(g => g.gunner === p.id) ?? -1);
        const warmth = (p.id === you ? held?.heat : a?.guns[k]?.heat) ?? 0;
        return k < 0 || p.down ? p : mounted(p, k, guns[k].gun, warmth);
      });
    },
    shake(held, a, dt, zoom) {
      step = dt;
      shakes.forEach((shake, k) => {
        const g = a?.guns[k];
        kicks[k] =
          held?.k === k
            ? shake(held, dt, zoom)
            : shake(g && g.gunner !== NOBODY ? g : undefined, dt, 0, SHAKE.far);
      });
      return held && kicks[held.k];
    },
    fire(tracer, bodies, a, you, held) {
      const firing: Firing[] = [];
      guns.forEach(({ gun: seat }, k) => {
        const by = held?.k === k ? you : a?.guns[k]?.gunner;
        const kick = kicks[k];
        const p = by === undefined || by === NOBODY ? undefined : bodies.find(q => q.id === by);
        // Off his gun as predicted, the own one is not the snapshot's gunner any more.
        if (p && kick && (p.id !== you || held?.k === k)) {
          firing.push({ seat, by: p.id, yaw: p.yaw, pitch: p.pitch, kick });
          const own = p.id === you;
          report?.gun(k, kick.shot, step, own ? undefined : at(seat), own && held?.hot);
        } else {
          report?.gun(k, false, step, at(seat));
        }
      });
      muzzles(tracer, firing);
    },
    eye: (held, yaw, pitch) => held && gunEye(guns[held.k].gun, yaw, pitch),
    draw(o, eye, bodies, a, pieces) {
      guns.forEach(({ gun, nest }, k) => {
        const [x, y, z, yaw] = gun;
        if (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) > FAR) {
          return;
        }
        const state = a?.guns[k];
        const by =
          state && state.gunner !== NOBODY ? bodies.find(p => p.id === state.gunner) : undefined;
        const [turn, tilt] = by ? [by.yaw, by.pitch] : [yaw, DROOP];
        const at: Vec3 = [x, y, z];
        const lod = +(Math.hypot(x - eye[0], y - eye[1], z - eye[2]) < NEAR);
        const model = models[lod];
        const cradle = basis(turn, tilt);
        // Driven back along the aim by its last bolts, each barrel's muzzle into its jacket (shake.ts).
        const kick = kicks[k];
        const gone = behind(at, cradle[2], kick?.back ?? 0);
        const each = [0, 1].map(i => behind(gone, cradle[2], kick?.barrels[i] ?? 0));
        // Bolted to a casemate's sill, or on a tripod in an open nest.
        const foot = nest ? 'stand' : 'mount';
        put(o, pieces, `${foot} ${lod}`, model[foot], at, basis(yaw, 0));
        put(o, pieces, `yoke ${lod}`, model.yoke, at, basis(turn, 0));
        put(o, pieces, `cradle ${lod}`, model.cradle, gone, cradle);
        const heat = (state?.heat ?? 0) / GUN_HEAT;
        let from = o.length;
        halves[lod].emitters.forEach((half, i) => place(o, half, each[i], cradle, [0, 0, 0], 1));
        glow(o, from, GLOW_COLD + GLOW_HOT * heat);
        from = o.length;
        place(o, model.vents, gone, cradle, [0, 0, 0], 1);
        glow(o, from, VENT_COLD + VENT_HOT * heat);
        from = o.length;
        halves[lod].muzzles.forEach((half, i) => place(o, half, each[i], cradle, [0, 0, 0], 1));
        redden(o, from, model.muzzles, heat);
      });
    },
  };
};
