import { describe, expect, it } from 'vitest';
import { HUMAN } from '../../pose/report/data';
import { crossed } from '../../pose/report/glory';
import { anatomy } from '../../pose/report/limits';
import { add, basis, dot, mix, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import { FOV_DEG } from '../../render/constants';
import { KILL, LED, SEEN } from '../data';
import { PULL, THROUGH } from './data/beats';
import { TEMPLE } from './temple';
import { FOES, crossing, eyes, facing, outside } from './testing';

const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
/** Two kills: the small motions are not the same (types.ts). */
const SEEDS = [0, 3];
/** The ticks the points are held out past him, the jolt of the blow over. */
/** The top of his head over its joint: a Hunter's is his helmet's, metres. */
const CROWN = { marine: 0.23, hunter: 0.31, xeno: 0.23 };
const held = ({ e }: { e: number }) => e >= THROUGH + 2 && e <= PULL;

describe.each(FOES)('the blades through the temples of a %s', role => {
  const films = SEEDS.flatMap(hits => [
    ['his killer’s eyes', eyes(role, hits)] as const,
    ['the others’', outside(role, hits)] as const,
  ]);

  it.each(films)('go in at one temple and out at the other, in %s', (_, film) => {
    for (const s of film.filter(held)) {
      const { into, out, past } = crossing(s, role);
      expect(into, `in at ${s.e}`).toBeLessThan(0.03);
      expect(out, `out at ${s.e}`).toBeLessThan(0.03);
      expect(past, `points at ${s.e}`).toBeGreaterThan(0.08);
    }
  });

  it.each(films)('are out of him by the whip of his head, in %s', (_, film) => {
    const { blades, his } = film[PULL + 5];
    const skull = add(his.pos[J.HEAD], turn(his.rot[J.HEAD], [0, 0.1, 0]));
    for (const k of [0, 0.25, 0.5, 0.75, 1]) {
      expect(dist(mix(blades[0], blades[1], k), skull), `${k} of the way`).toBeGreaterThan(0.12);
    }
  });

  it('holds his face to his killer’s, his whole head in the picture', () => {
    for (const hits of SEEDS) {
      for (const s of eyes(role, hits, PULL).filter(held)) {
        expect(facing(s, role), `face at ${s.e}`).toBeLessThan(25);
        const v = s.view!;
        const [r, u, f] = basis(v.yaw, v.pitch, v.roll);
        const h = 2 * Math.tan(((FOV_DEG + v.fov) * Math.PI) / 360);
        const [chin, crown] = [0, CROWN[role]].map(y => {
          const d = sub(add(s.his.pos[J.HEAD], turn(s.his.rot[J.HEAD], [0, y, 0])), v.at);
          const z = dot(d, f);
          expect(Math.abs(dot(d, r) / z / h), `aside at ${s.e}`).toBeLessThan(0.6);
          return dot(d, u) / z / h + 0.5;
        });
        expect(chin, `chin at ${s.e}`).toBeGreaterThan(0);
        expect(crown, `crown at ${s.e}`).toBeLessThan(1);
        expect(crown - chin, `head at ${s.e}`).toBeGreaterThan(0.3);
      }
    }
  });

  it('puts no limb of the one through the other', () => {
    const bad = outside(role)
      .filter(s => s.e >= LED.IN[1])
      .flatMap(({ e, mine, shown, his }) =>
        crossed({ ...mine, pos: shown }, his, 0.07).map(
          ([n, d]) => `${n} at ${e}: ${d.toFixed(2)}`,
        ),
      );
    expect(bad).toEqual([]);
  });
});

describe('the Hunter in it', () => {
  const film = outside('marine');
  it('keeps his planted feet where they are, from outside', () => {
    for (const [track, joint] of [
      [TEMPLE.killer.footL, J.FOOT_L],
      [TEMPLE.killer.footR, J.FOOT_R],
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

  it('goes from pose to pose with no jump, but for the arm of the stab and of the wrench', () => {
    film.slice(1).forEach(({ e, shown, his }, i) => {
      for (const [who, now, was] of [
        ['killer', shown, film[i].shown],
        ['foe', his.pos, film[i].his.pos],
      ] as const) {
        now.forEach((p, j) => {
          const arm = who === 'killer' && j >= J.ARM_R && j <= J.HAND_R;
          expect(dist(p, was[j]), `${who} joint ${j} at ${e}`).toBeLessThan(arm ? 0.36 : 0.25);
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
