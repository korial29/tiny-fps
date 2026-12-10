import { beforeAll, describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../shared/constants/core';
import { CHARGE_TICKS } from '../../shared/constants/guns';
import { step as weapon } from '../../shared/gun';
import { KITS, ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import { move, spawn } from '../../shared/physics';
import { onWire } from '../../shared/protocol/input';
import { KEY } from '../../shared/types';
import { build } from '../../shared/world';
import { createBody } from '../body/create';
import { loadClasses } from '../classes/kit';
import { measure } from '../pose/report/angles';
import { HUMAN } from '../pose/report/data';
import { judge } from '../pose/report/limits';
import { rest, solve } from '../rig';
import { loadWeapons } from '../weapons/kit';
import { archer } from './pose';

// The user, 2026-12-10: with the yumi drawn in the own view the shoulder and the wrist went past
// their limits (85 degrees back where a man's arm goes 60, 80 across where it goes 50, the wrist
// 30 toward the thumb where it goes 20). The draw arm, the collarbone and the trunk stay within
// pose-report's human ranges through the draw, in both views.
const ARM = /^(trunk|clavicle|shoulder|forearm|wrist)/;
const outOf = (s: ReturnType<typeof solve>) =>
  judge(measure(s), HUMAN)
    .filter(v => ARM.test(v.joint))
    .map(v => `${v.joint} ${v.dof} ${v.value.toFixed(0)}`);
const PITCHES = [0, -30, 30];

beforeAll(async () => {
  await Promise.all([loadClasses(), loadWeapons()]);
});

/** The ninja's own-view body, the yumi drawn `charge` ticks and held there, aimed `deg` up. */
const own = (charge: number, deg: number) => {
  const world = build(ROOFTOPS);
  const p = spawn(1, world, 0, 0, KITS[ROLE.NINJA]);
  Object.assign(p, { x: 21, y: 10, z: 75.5, yaw: 0, fists: false, blade: false, wield: false });
  Object.assign(p, { ammo: 12, mag: 1 });
  const body = createBody(world);
  body.wear(0, undefined, true, false, false);
  const pitch = (deg * Math.PI) / 180;
  // A second and a half: the bow is out, then the draw comes up to `charge` and is held.
  for (let t = 0; t < 90; t++) {
    move(p, { seq: t, keys: 0, yaw: 0, pitch }, world, 0, [], KITS[ROLE.NINJA]);
    p.charge = Math.min(charge, Math.max(0, t - 90 + charge + 1));
    body.update(p, 1 / 60, 0, 16 / 9);
    body.aim([0, 0, 20]);
  }
  const head = body.head();
  const eye: [number, number, number] = [p.x + head[0], p.y + 1.6 + head[1], p.z + head[2]];
  body.draw([], eye, p.yaw, p.pitch, 0, [0.8, 0.2, 0.2]);
  return body.pose(eye, p.yaw, p.pitch)!;
};

describe('the yumi draw within human range', () => {
  it.each(PITCHES)('keeps the own view in range through the draw aimed %i degrees up', deg => {
    for (const charge of [10, 20, 30, 45, CHARGE_TICKS]) {
      expect(outOf(own(charge, deg) as never), `charge ${charge}`).toEqual([]);
    }
  });

  it.each(PITCHES)(
    'keeps the third-person archer in range through the draw aimed %i degrees up',
    deg => {
      for (let draw = 0; draw <= 1; draw += 0.125) {
        const from = rest();
        const { pose } = archer(from, solve(from), 0, (deg * Math.PI) / 180, 1, draw, true);
        expect(outOf(solve(pose)), `draw ${draw}`).toEqual([]);
      }
    },
  );
});

describe('the yumi draw cycle in the own view', () => {
  it('stays finite and the reach for the next arrow within a fair turn, draw to draw', () => {
    // FIRE held from 1.2 to 2.7 s and from 4 to 5.2 s with the game's own weapon step: the raise,
    // the draw, the hold, the loose, the next arrow's fetch and nock, and the next draw.
    const world = build(ROOFTOPS);
    const p = spawn(1, world, 0, 0, KITS[ROLE.NINJA]);
    Object.assign(p, { x: 21, y: 10, z: 75.5, yaw: 0, fists: false, blade: false, wield: false });
    Object.assign(p, { ammo: 12, mag: 1 });
    const body = createBody(world);
    body.wear(0, undefined, true, false, false);
    const spans = [
      [1.2, 2.7],
      [4, 5.2],
    ];
    let worst = 0;
    for (let tick = 0; tick < 5.6 * TICK_HZ; tick++) {
      const t = tick / TICK_HZ;
      const keys = spans.some(([a, b]) => t >= a && t < b) ? KEY.FIRE : 0;
      const [x, y, z] = [p.x, p.y, p.z];
      weapon(
        p,
        onWire({ keys, yaw: 0, pitch: 0, seq: tick }),
        world,
        0,
        true,
        [],
        KITS[ROLE.NINJA],
      );
      Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, ground: true });
      body.update(p, 1 / TICK_HZ, 0, 16 / 9);
      const eye: [number, number, number] = [p.x, p.y + 1.6, p.z];
      const s = body.pose(eye, 0, 0)!;
      expect([...s.pos.flat(), ...s.rot.flat()].every(Number.isFinite), `${t} s`).toBe(true);
      if (t > 1) {
        const across = measure(s).find(r => r.joint == 'shoulder.R' && r.dof == 'across')!.deg;
        worst = Math.max(worst, across);
      }
    }
    // On its rest way the elbow took the upper arm 82 degrees across reaching for the next arrow;
    // master's was 76 (2026-12-10).
    expect(worst).toBeLessThanOrEqual(77);
  });
});
