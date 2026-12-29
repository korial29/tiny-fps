// The caves' two scenes (docs/CAVES.md "Scenes") on the real map: who is where, with no jump, and seen in time.
import { beforeAll, describe, expect, it } from 'vitest';
import { CAVES_MAP, SCENE_TICKS, TAKEN } from '../../../shared/caves/data';
import { loadCaves } from '../../../shared/caves/load';
import { CEILING } from '../../../shared/constants/health';
import { mapOf } from '../../../shared/maps';
import { underside } from '../../../shared/physics/mount';
import { build } from '../../../shared/world';
import type { World } from '../../../shared/world';
import type { PlayerState } from '../../../shared/types';
import { KIND } from '../../../shared/survival/crawler/data';
import type { Vec3 } from '../../mesh';
import type { Runner } from '../../soldier/types';
import { setKin } from '../../survival/crawler/kin';
import { rouse } from '../../survival/rise/rouse';
import { JOINT as J } from '../../rig';
import { arms, loadWeapons } from '../../weapons/kit';
import { loadCavesKit } from '../kit';
import { cameraAt, crosserAt, roofOf } from './ceiling';
import { BROOD } from './ceiling.data';
import { HOST, RISER, hostAt } from './host';
import { MAN, T } from './latched.data';
import { through } from './track';
import { castOf } from './index';

const FPS = 60;
/** The kinds' length, seconds. */
const LONG = { latched: SCENE_TICKS.latched / 60, ceiling: SCENE_TICKS.ceiling / 60 };
let world: World;
beforeAll(async () => {
  await loadCaves();
  await loadWeapons();
  await loadCavesKit();
  world = build(mapOf(CAVES_MAP));
});

/** The scene `kind` played through: at each frame, the joints of each one drawn by the soldiers' code. */
const played = (kind: 'latched' | 'ceiling', eye: Vec3) => {
  const act = castOf(
    world.def.caves!.scenes.find(s => s.kind === kind)!,
    world,
  );
  const real = arms.soldier;
  const frames: { t: number; on: Map<number, Vec3[]> }[] = [];
  let on = new Map<number, Vec3[]>();
  arms.soldier = (...a) => {
    const s = real(...a);
    on.set(a[1].p.id, (s?.pos ?? []).map(p => [...p]) as Vec3[]);
    return s;
  };
  try {
    for (let t = 0; t < LONG[kind]; t += 1 / FPS) {
      on = new Map();
      act.draw({ v: [], pieces: [], eye, t, dt: 1 / FPS });
      frames.push({ t, on });
    }
  } finally {
    arms.soldier = real;
  }
  return { act, frames };
};

/** The furthest a body's middle goes in a frame, metres, and when. */
const jump = (frames: ReturnType<typeof played>['frames'], id: number) => {
  let [most, at] = [0, 0];
  frames.forEach(({ t, on }, i) => {
    const [a, b] = [frames[i - 1]?.on.get(id)?.[J.PELVIS], on.get(id)?.[J.PELVIS]];
    const d = a && b ? Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) : 0;
    [most, at] = d > most ? [d, t] : [most, at];
  });
  return [most, at];
};

describe('the marine across the chasm', () => {
  it('falls, lies and rises where he was, with no jump', { timeout: 60_000 }, () => {
    const { frames } = played('latched', [-5, 5.4, 22.4]);
    const [most, at] = jump(frames, HOST);
    expect(most, `at ${at.toFixed(2)} s`).toBeLessThan(0.16);
    const lying = frames.find(f => f.t > T.rise - 0.4)!.on.get(HOST)!;
    expect(lying[J.HEAD][1]).toBeLessThan(5);
    // Up by the end, at the very place where the room has its own zombie.
    const risen = frames.filter(f => f.on.has(RISER));
    expect(risen.length).toBeGreaterThan(170);
    const [x, y, z] = world.def.caves!.scenes.find(c => c.kind === 'latched')!.path[0];
    const up = frames.at(-1)!.on.get(RISER)!;
    expect(Math.hypot(up[J.PELVIS][0] - x, up[J.PELVIS][2] - z)).toBeLessThan(0.3);
    expect(up[J.HEAD][1]).toBeGreaterThan(y + 1.2);
    expect(through(MAN, T.rise)).toEqual([x, y, z, TAKEN.yaw, 0]);
  });

  it('leaves him to the room’s own zombie as soon as the page has it, on the body as it lay', () => {
    const act = castOf(
      world.def.caves!.scenes.find(c => c.kind === 'latched')!,
      world,
    );
    const eye: Vec3 = [-5, 5.4, 22.4];
    for (let t = T.latch; t < T.rise + 0.2; t += 1 / FPS) {
      act.draw({ v: [], pieces: [], eye, t, dt: 1 / FPS });
    }
    setKin([{ id: 9, kind: KIND.ZOMBIE, of: TAKEN.body }]);
    const real = { id: 9, rise: 170 } as PlayerState;
    const [v, pieces]: [number[], never[]] = [[], []];
    act.draw({ v, pieces, eye, t: T.rise + 0.2, dt: 1 / FPS, others: [real] });
    expect([v.length, pieces.length]).toEqual([0, 0]);
    const r = {} as Runner;
    rouse(r, real, 1 / FPS, new Map());
    expect(r.corpse).toBeDefined();
    setKin([]);
  });

  it('falls in 0.4 s when it is cut while he still stands, not in one frame', () => {
    const act = castOf(
      world.def.caves!.scenes.find(c => c.kind === 'latched')!,
      world,
    );
    for (let t = 0; t < T.grab + 0.5; t += 1 / FPS) {
      act.draw({ v: [], pieces: [], eye: [-5, 5.4, 22.4], t, dt: 1 / FPS });
    }
    setKin([{ id: 9, kind: KIND.ZOMBIE, of: TAKEN.body }]);
    const r = {} as Runner;
    const hips: number[] = [];
    for (let k = 0; k < 40; k++) {
      rouse(r, { id: 9, rise: 180 - k } as PlayerState, 1 / FPS, new Map());
      hips.push(r.corpse!.hips[1]);
    }
    setKin([]);
    const falls = hips.slice(1).map((y, i) => hips[i] - y);
    expect(hips[0] - hips[39]).toBeGreaterThan(0.6);
    expect(Math.max(...falls)).toBeLessThan(0.1);
    // Down after 0.4 s, and still from there.
    expect(hips[25]).toBeCloseTo(hips[39], 5);
    expect(hips[18]).toBeGreaterThan(hips[39] + 0.1);
  });

  it('lights him by the torch on his chest, less under the crawler, out by the end', () => {
    const { act } = played('latched', [8.4, 4.7, 25.4]);
    const bright = (t: number) => act.light!(t)?.color[0] ?? 0;
    for (const t of [0, 2, 4.4, 6]) {
      const { p } = act.light!(t)!;
      const man = hostAt(t);
      expect(Math.hypot(p[0] - man.x, p[2] - man.z)).toBeLessThan(0.6);
      expect(bright(t)).toBeGreaterThan(2 * bright(3.8));
    }
    expect(act.light!(LONG.latched)).toBeUndefined();
  });

  it('draws his eyes on it while he looks that way and stands, and lets go by the end', () => {
    const { act } = played('latched', [8.4, 4.7, 25.4]);
    const at: Vec3 = [8.4, 4.7, 25.4];
    const on = { at, yaw: Math.atan2(24.9, 2.3), pitch: 0 };
    expect(act.lens!(4, on, 0)).toBeLessThan(-30);
    expect(act.lens!(0, on, 0)).toBeCloseTo(0);
    expect(act.lens!(LONG.latched, on, 0)).toBeCloseTo(0);
    expect(act.lens!(4, { ...on, yaw: on.yaw + 1 }, 0)).toBeCloseTo(0);
    expect(act.lens!(4, on, 7)).toBeCloseTo(0);
  });
});

describe('the brood over the roof', () => {
  it('hangs from the rock all the way, with no jump, and is out of view at the end', () => {
    const { frames } = played('ceiling', [9, 17, -47]);
    for (const c of BROOD) {
      const [most, at] = jump(frames, c.id);
      expect(most, `${c.id} at ${at.toFixed(2)} s`).toBeLessThan(0.23);
    }
    for (const c of BROOD) {
      const roof = roofOf(world, c);
      for (let t = 0; t < LONG.ceiling; t += 1 / FPS) {
        const p = crosserAt(c, roof, t);
        const gap = p && underside(world, p.x, p.z, p.y)! - CEILING.H - p.y;
        // Never in the rock, and no further under a step of it than its arms reach.
        expect(gap ?? 0, `${c.id} at ${t.toFixed(2)} s`).toBeGreaterThan(-0.15);
        expect(gap ?? 0, `${c.id} at ${t.toFixed(2)} s`).toBeLessThan(1.1);
      }
    }
  });

  it('is seen from a camera in the open that never goes fast nor stands still', () => {
    for (let t = 0; t < LONG.ceiling; t += 1 / FPS) {
      const [a, b] = [cameraAt(t), cameraAt(t + 1 / FPS)];
      const v = Math.hypot(...a.at.map((x, i) => b.at[i] - x)) * FPS;
      expect(v, `${t}`).toBeLessThan(1.6);
      expect(v + Math.abs(b.yaw - a.yaw) * FPS, `${t}`).toBeGreaterThan(0.005);
      const [x, y, z] = a.at;
      expect(underside(world, x, z, y)! - y, `${t}`).toBeGreaterThan(1);
    }
  });
});
