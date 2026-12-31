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
import { createStage } from '../scene';
import type { Eye } from '../scene';
import { SAYS, VANISH } from './escape.data';
import { seenAt } from './escape';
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
  it('has him in full view from everywhere in the plain, clear of the ground, the rocks and the player', () => {
    let n = 0;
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
          const v = seenAt(world, chief(x, z), him);
          const where = `${x.toFixed(1)} ${z.toFixed(1)}, him ${far} m at ${a}`;
          for (const h of [0.4, 1.1, 1.8]) {
            expect(hidden(world, [x, at[1] + h, z], v.at), where).toBe(false);
          }
          expect(v.at[1] - floorAt(world, v.at[0], v.at[2], v.at[1]), where).toBeGreaterThan(0.4);
          expect(Math.hypot(v.at[0] - him.x, v.at[2] - him.z), where).toBeGreaterThan(0.6);
          // On him.
          const to = Math.atan2(v.at[0] - x, v.at[2] - z);
          expect(Math.cos(to - v.yaw), where).toBeGreaterThan(0.999);
        }
      }
    }
    expect(n).toBeGreaterThan(500);
  });

  it('is fixed, though the frame has him come down from a leap first', () => {
    const [a, b] = [37, 35.6].map(y => seenAt(world, chief(92, 50, y), man(86, 50)));
    expect(a).toEqual(b);
    expect(a).toEqual(seenAt(world, chief(92, 50), man(86, 50)));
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
      const fr = frame(on, t);
      expect(ids(fr), `${t} s`).toEqual(t >= VANISH ? [5] : [CHIEF, 5]);
      expect(fr.third).toBe(true);
      // The player, his face to him.
      expect([fr.k, fr.me!.id]).toEqual([1, 3]);
      expect(Math.sin(fr.me!.yaw)).toBeCloseTo(-1, 1);
    }
    expect(ids(frame(-1, 0))).toEqual([5]);
    expect(ids(frame(-1, 0, 0.5))).toEqual([5]);
    // Whoever has his id later is drawn.
    frame(-1, 0, 1);
    expect(ids(frame(-1, 0))).toEqual([CHIEF, 5]);
    stage.destroy();
  });

  it('has him gone at once when it is skipped before then', () => {
    const { stage, at: frame } = frames();
    expect(ids(frame(on, 1))).toEqual([CHIEF, 5]);
    expect(ids(frame(-1, 0))).toEqual([5]);
    stage.destroy();
  });
});
