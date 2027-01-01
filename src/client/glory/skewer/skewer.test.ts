import { describe, expect, it } from 'vitest';
import { HUMAN } from '../../pose/report/data';
import { anatomy } from '../../pose/report/limits';
import { analyse } from '../../pose/report/motion/analyse';
import { signals } from '../../pose/report/motion/signals';
import { basis, dot, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J } from '../../rig';
import { FOV_DEG } from '../../render/constants';
import { axes, wrists } from '../../katana/sword';
import { KILL, LED, SEEN } from '../data';
import { keeps } from '../played';
import type { Played } from '../played';
import { LYING, laidBy } from '../lying';
import type { Lying } from '../lying';
import { FOES } from '../testing';
import type { Shot } from '../testing';
import { BOOT, LIFT, OUT, PUSH, STAB } from './data/beats';
import { SKEWER } from './skewer';
import { eyes, outside, run, selfCut, soleOff } from './testing';

const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
/** Two kills: the small motions are not the same (types.ts). */
const SEEDS = [0, 3];
/** Every third tick he hangs on the blade, from the stab's last to the shove. */
const held = ({ e }: Shot) => e >= STAB && e <= PUSH && (e - STAB) % 3 === 0;

describe.each(FOES)('the katana through a %s', role => {
  const films = SEEDS.flatMap(hits => [
    ['his killer’s eyes', eyes(role, hits)] as const,
    ['the others’', outside(role, hits)] as const,
  ]);

  it.each(films)('goes in under his ribs and stands out of his back, in %s', (_, film) => {
    for (const s of film.filter(held)) {
      const { off, out, clear, long } = run(s, role);
      expect(off, `in at ${s.e}`).toBeLessThan(0.05);
      expect(out, `out of his back at ${s.e}`).toBeGreaterThan(0.15);
      // Some of the steel shows between the guard and him, and none of it is stretched.
      expect(clear, `before him at ${s.e}`).toBeGreaterThan(0.1);
      expect(long, `long at ${s.e}`).toBeLessThan(1.02);
    }
  });

  it.each(films)('is out of him once he flies, in %s', (_, film) => {
    const { blades, his } = film[OUT + 1];
    expect(dist(blades[1], his.pos[J.SPINE])).toBeGreaterThan(0.12);
  });

  it.each(films)('never goes through its own bearer, in %s', (_, film) => {
    for (const s of film.filter(q => q.e >= LED.IN[1] && q.e % 4 === 0)) {
      expect(selfCut(s), `at ${s.e}`).toEqual([]);
    }
  });

  it.each(films)('has the boot’s sole on his trunk for the shove, in %s', (_, film) => {
    for (const e of [BOOT, PUSH]) {
      expect(soleOff(film[e], role), `sole at ${e}`).toBeLessThan(0.03);
    }
  });

  it('keeps his head and his shoulders in the picture', () => {
    for (const hits of SEEDS) {
      for (const s of eyes(role, hits, LIFT).filter(held)) {
        const v = s.view!;
        const [r, u, f] = basis(v.yaw, v.pitch, v.roll);
        const h = 2 * Math.tan(((FOV_DEG + v.fov) * Math.PI) / 360);
        for (const joint of [J.HEAD, J.ARM_L, J.ARM_R]) {
          const d = sub(s.his.pos[joint], v.at);
          const z = dot(d, f);
          expect(Math.abs(dot(d, r) / z / h), `${joint} aside at ${s.e}`).toBeLessThan(8 / 9);
          expect(Math.abs(dot(d, u) / z / h), `${joint} up at ${s.e}`).toBeLessThan(0.5);
        }
      }
    }
  });
});

describe('his killer', () => {
  const film = outside('marine');
  it('has both hands on the hilt while he holds him up', () => {
    for (const s of [...film, ...eyes('marine')].filter(q => q.e >= STAB + 8 && q.e <= OUT - 4)) {
      const { pos, rot } = s.mine;
      const [right, left] = [J.HAND_R, J.HAND_L].map(j => {
        const ax = axes(rot[j]);
        // Where the right hand's grip would be for this hand to be on the hilt.
        const off = wrists([0, 0, 0], ax)[j === J.HAND_R ? 0 : 1];
        return sub(pos[j], off);
      });
      expect(dist(right, left), `at ${s.e}`).toBeLessThan(0.05);
    }
  });

  it('keeps his planted feet where they are, from outside', () => {
    for (const [track, joint] of [
      [SKEWER.killer.footL, J.FOOT_L],
      [SKEWER.killer.footR, J.FOOT_R],
    ] as const) {
      track.slice(1).forEach(([to, b], i) => {
        const [from, a] = track[i];
        if (from >= LED.IN[1] && to <= KILL + SEEN.STAY && a.every((v, c) => v === b[c])) {
          for (let e = from + 1; e <= to; e++) {
            const off = dist(film[e].mine.pos[joint], film[from].mine.pos[joint]);
            expect(off, `at ${e}`).toBeLessThan(0.01);
          }
        }
      });
    }
  });

  it('goes from pose to pose with no jump, and so does the one he throws', () => {
    film.slice(1).forEach(({ e, mine, his }, i) => {
      for (const [who, now, was, most] of [
        ['killer', mine.pos, film[i].mine.pos, 0.28],
        ['foe', his.pos, film[i].his.pos, 0.28],
      ] as const) {
        now.forEach((p, j) => {
          expect(dist(p, was[j]), `${who} joint ${j} at ${e}`).toBeLessThan(most);
        });
      }
    });
  });

  it('keeps his joints in range over every foe', () => {
    for (const role of FOES) {
      const out = outside(role).flatMap(({ e, mine }) =>
        anatomy(mine, HUMAN).map(o => `${role}: ${o.joint} ${o.dof} ${o.value.toFixed(0)} at ${e}`),
      );
      expect(out).toEqual([]);
    }
  });
});

describe('the one thrown off it', () => {
  it('flies back metres and comes to rest there, his head on', () => {
    const film = outside('marine');
    const lies = film.at(-1)!.his.pos[J.PELVIS];
    expect(-lies[2]).toBeGreaterThan(2);
    expect(dist(lies, film.at(-8)!.his.pos[J.PELVIS])).toBeLessThan(0.05);
    expect(keeps({ move: SKEWER } as Played)).toBe(true);
  });

  it.each(FOES)('moves no joint as one with the next, as a %s', role => {
    const { curves, ranges } = signals(outside(role).map(({ his }) => his));
    const bad = analyse(curves, 60, ranges, { cycles: 3 }).filter(v => v.flags.length);
    expect(bad.map(v => `${v.joint} ${v.flags.join()}`)).toEqual([]);
  });
});

describe('the dead of the skewer', () => {
  // They sank by up to 8 cm: a Hunter's knees and a man's hands and toes in the trophy, a Hunter's back in the skewer.
  it.each(Object.keys(LYING) as Lying[])('lies on the floor and not in it, a %s', who => {
    const { low, trunk } = laidBy(SKEWER, who);
    expect(low).toBeGreaterThan(-0.01);
    // A man's pads are between his skin and the floor.
    expect(trunk).toBeLessThan(0.035);
  });
});
