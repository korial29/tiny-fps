// `escape` on the real plain (docs/CAVES.md "He gets away"): its camera has the chief in full view wherever the last blow found him,
// and he is no longer drawn from VANISH on.
// @vitest-environment jsdom
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { staysIn } from '../../../shared/caves/arena';
import { KEEPS, SCENE_TICKS } from '../../../shared/caves/data';
import { CAVES } from '../../../shared/caves/level';
import { cavesOf } from '../../../shared/caves/state';
import type { CavesWire } from '../../../shared/caves/state';
import { TICK_HZ } from '../../../shared/constants/core';
import { KIND } from '../../../shared/survival/crawler/data';
import { clear, floorAt } from '../../../shared/physics/collision';
import type { PlayerState } from '../../../shared/types';
import { build, hidden } from '../../../shared/world';
import { setKin } from '../../survival/crawler/kin';
import { partOf } from '../../guards/stage';
import { createStage } from '../scene';
import type { Eye } from '../scene';
import { SAYS, VANISH } from './escape.data';
import { railOf, seenAt } from './escape';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { FOV_DEG } from '../../render/constants';
import { UP } from './host';

const world = build({ ...CAVES, brushes: CAVES.brushes.filter(b => !b.lands) });
const { scenes, ambushes } = CAVES.caves!;
const { arena } = ambushes.at(-1)!;
const { at, r } = arena!;
const on = scenes.findIndex(s => s.kind === 'escape');
const CHIEF = 7;
const chief = (x: number, z: number, y = at[1]) => ({ ...UP, id: CHIEF, x, y, z, yaw: 0, hp: 1 });
const man = (x: number, z: number) => ({ ...UP, id: 3, x, y: at[1], z, yaw: 0 });

beforeAll(() => setKin([{ id: CHIEF, kind: KIND.GUARD, chief: true }]));
afterAll(() => setKin([]));

describe('the camera of his going', () => {
  it('has him in full view from everywhere in the plain, clear of the ground and the rocks, all along', () => {
    let n = 0;
    const bad: string[] = [];
    for (let i = -8; i <= 8; i++) {
      for (let k = -8; k <= 8; k++) {
        const [x, z] = [at[0] + (i / 8) * r[0], at[2] + (k / 8) * r[1]];
        // On the ground he can stand on.
        if (
          !staysIn(arena!, { x, z }, 0, 0, KEEPS.hard) ||
          !clear(world, x, z, at[1], at[1] + 1.8)
        ) {
          continue;
        }
        for (const [far, a] of [1.2, 4, 12].flatMap(d => [0.4, 2.5, 4.6].map(w => [d, w]))) {
          const him = man(x + far * Math.sin(a), z + far * Math.cos(a));
          if (!clear(world, him.x, him.z, at[1], at[1] + 1.8)) {
            continue;
          }
          n++;
          const rail = railOf(world, chief(x, z), him);
          const where = `${x.toFixed(1)} ${z.toFixed(1)}, him ${far} m at ${a}`;
          for (let t = 0; t < 7.6; t += 0.38) {
            const v = seenAt(rail, t);
            for (const h of [0.4, 1.1, 1.8]) {
              if (hidden(world, [x, at[1] + h, z], v.at)) {
                bad.push(`${where}: hidden at ${t}`);
              }
            }
            if (v.at[1] - floorAt(world, v.at[0], v.at[2], v.at[1]) < 0.4) {
              bad.push(`${where}: low at ${t}`);
            }
            // On him, or on his face just ahead of him.
            const to = Math.atan2(v.at[0] - x, v.at[2] - z);
            if (Math.cos(to - v.yaw) < 0.985) {
              bad.push(`${where}: off him at ${t}`);
            }
          }
        }
      }
    }
    expect(n).toBeGreaterThan(500);
    expect(bad).toEqual([]);
  }, 30000);

  it('goes the same way though the frame has him come down from a leap first', () => {
    const [a, b] = [37, 35.6].map(y => railOf(world, chief(92, 50, y), man(86, 50)));
    expect(a).toEqual(b);
    expect(a).toEqual(railOf(world, chief(92, 50), man(86, 50)));
  });

  it('is by his face as he speaks, never cut, and has all of him and 1.5 m round him as he goes', () => {
    const rail = railOf(world, chief(92, 50), man(86, 50));
    const mouth: Vec3 = [92, at[1] + 1.2, 50];
    let last = seenAt(rail, 0);
    for (let t = 0; t <= 7.6; t += 1 / 60) {
      const v = seenAt(rail, t);
      expect(Math.hypot(...sub(v.at, last.at)), `${t}`).toBeLessThan(0.08);
      last = v;
      if (t >= SAYS && t <= SAYS + 3.79) {
        expect(Math.hypot(...sub(v.at, mouth)), `${t}`).toBeLessThan(2);
      }
      if (t >= VANISH - 0.1) {
        const tall = Math.tan(((FOV_DEG + v.fov) * Math.PI) / 360);
        for (let k = 0; k < 8; k++) {
          const [a, h] = [(k * Math.PI) / 4, k % 2 ? 0 : 1.2];
          const [dx, dy, dz] = sub(
            [92 + 1.5 * Math.sin(a), at[1] + h, 50 + 1.5 * Math.cos(a)],
            v.at,
          );
          const [s, c] = [Math.sin(v.yaw), Math.cos(v.yaw)];
          const ahead = -dx * s - dz * c;
          const flat = ahead * Math.cos(v.pitch) + dy * Math.sin(v.pitch);
          const up = dy * Math.cos(v.pitch) - ahead * Math.sin(v.pitch);
          expect(Math.abs(up / flat), `${t} ${k}`).toBeLessThan(tall);
          expect(Math.abs((dx * c - dz * s) / flat), `${t} ${k}`).toBeLessThan((tall * 16) / 9);
        }
      }
    }
  });
});

describe('his going', () => {
  const frames = () => {
    const stage = createStage(cavesOf(CAVES)!);
    const [me, him, other] = [man(86, 50), chief(92, 50), { ...man(80, 50), id: 5 }];
    return {
      stage,
      at: (scene: number, t: number, dt = 1 / 60) => {
        const fr = {
          ...{ dt, me, pov: [0, 0, 0], view: 0, pitch: 0, k: 0 },
          ...{ lens: { fov: 0, roll: 0 }, visible: [him, other] as PlayerState[] },
        } as unknown as Eye;
        stage.look(fr, { scene, t: Math.round(t * TICK_HZ), part: 5 } as CavesWire, world);
        return fr;
      },
    };
  };
  const ids = (fr: Eye) => fr.visible!.map(p => p.id);

  it('has its moments in the scene, in their order', () => {
    expect(SAYS).toBeGreaterThan(0);
    expect(VANISH).toBeGreaterThan(SAYS);
    expect(VANISH).toBeLessThan(SCENE_TICKS.escape / TICK_HZ);
  });

  it('draws him till VANISH and not after, nor while the frame still has him past the scene', () => {
    const { stage, at: frame } = frames();
    for (let t = 0; t < SCENE_TICKS.escape / TICK_HZ; t += 0.25) {
      const fr = frame(on, t, 0.25);
      expect(ids(fr), `${t} s`).toEqual(t >= VANISH ? [5] : [CHIEF, 5]);
      expect(fr.third).toBe(true);
      // The player's own body is never in the way.
      expect(fr.k).toBe(0);
    }
    expect(ids(frame(-1, 0))).toEqual([5]);
    expect(ids(frame(-1, 0, 0.5))).toEqual([5]);
    // Whoever has his id later is drawn.
    frame(-1, 0, 1);
    expect(ids(frame(-1, 0))).toEqual([CHIEF, 5]);
    stage.destroy();
  });

  it('has him down from where the last blow found him and round to the player, no jump on the way', () => {
    const stage = createStage(cavesOf(CAVES)!);
    const me = man(86, 50);
    let last: PlayerState | undefined;
    for (let t = 0; t < 1.2; t += 1 / 60) {
      // As the frame has him: still turning in his whirl, a metre up.
      const him = { ...chief(92, 50, at[1] + 1), yaw: 2.6, swing: 20 } as unknown as PlayerState;
      const fr = {
        ...{ dt: 1 / 60, me, pov: [0, 0, 0], view: 0, pitch: 0, k: 0 },
        ...{ lens: { fov: 0, roll: 0 }, visible: [him] },
      } as unknown as Eye;
      stage.look(fr, { scene: on, t: Math.round(t * TICK_HZ), part: 5 } as CavesWire, world);
      const now = fr.visible![0];
      expect(now.swing).toBe(0);
      if (last) {
        expect(Math.abs(now.y - last.y)).toBeLessThan(0.12);
        expect(Math.abs(now.yaw - last.yaw)).toBeLessThan(0.25);
      }
      last = { ...now };
    }
    expect(last!.y).toBeCloseTo(at[1], 1);
    // The player is to his west.
    expect(Math.sin(last!.yaw)).toBeCloseTo(1, 2);
    expect(partOf(CHIEF)?.lays).toBeDefined();
    stage.destroy();
    expect(partOf(CHIEF)).toBeUndefined();
  });

  it('has him gone at once when it is skipped before then', () => {
    const { stage, at: frame } = frames();
    expect(ids(frame(on, 1))).toEqual([CHIEF, 5]);
    expect(ids(frame(-1, 0))).toEqual([5]);
    stage.destroy();
  });
});
