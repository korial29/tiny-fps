import { describe, expect, it } from 'vitest';
import { chained } from '../../shared/blade';
import { CUTS } from '../../shared/constants/blade';
import { STILL } from '../../shared/physics';
import { CUT, SPECIAL_CUT } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createBody } from '../body/create';
import type { Vec3 } from '../mesh';
import type { solve } from '../rig';
import { JOINT as J, turn } from '../rig';
import { animate } from '../soldier/animate';
import type { Runner } from '../soldier/types';
import { stance } from '../soldier/stance';
import { ends } from './sword';

const DT = 1 / 60;
type Solved = ReturnType<typeof solve>;
const man = (o: Partial<PlayerState>) =>
  ({
    ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ...STILL },
    ...{ wield: true, blade: true, ...o },
  }) as PlayerState;

/** Draws one frame of him and gives his skeleton. */
const VIEWS: Record<string, () => (p: PlayerState) => Solved> = {
  'his own view': () => {
    const b = createBody();
    return p => {
      b.update(p, DT);
      return b.pose([0, 1.6, 0], b.spun(), 0)!;
    };
  },
  'a runner': () => {
    const book = new Map<number, Runner>();
    return p => {
      animate(book, [p], DT);
      return stance(book.get(1)!).s;
    };
  },
};

/** Where the blade's tip, the grip and the chest's front are. */
const parts = (s: Solved): Vec3[] => [
  [...ends(s.pos[J.HAND_R], s.rot[J.HAND_R])[1]] as Vec3,
  [...s.pos[J.HAND_R]] as Vec3,
  turn(s.rot[J.CHEST], [0, 0, -1]),
];
const gap = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A cut asked to chain from the share `press` of it on, by `haste` ticks a frame: every frame's parts, and the frame the next one starts on. */
const play = (view: string, cut: number, press: number, haste: number) => {
  const step = VIEWS[view]();
  for (let i = 0; i < 60; i++) {
    step(man({ cut }));
  }
  const guard = parts(step(man({ cut })));
  const out: Vec3[][] = [];
  const first = CUTS[cut].ticks;
  for (let left = first; left > 0; left -= haste) {
    out.push(parts(step(man({ cut, swing: left, chain: 1 - left / first >= press }))));
  }
  const at = out.length;
  const next = chained(cut);
  for (let left = CUTS[next].ticks; left > 0; left -= haste) {
    out.push(parts(step(man({ cut: next, swing: left }))));
  }
  return { out, at, guard };
};

describe('a chained cut', () => {
  const cuts = Object.values(CUT);
  describe.each(Object.keys(VIEWS))('in %s', view => {
    it.each([1, 2])(
      'takes over where the last one is, by %i ticks a frame: no jump of the blade, the grip or the chest',
      haste => {
        for (const cut of cuts) {
          // Early, in the recovery, and on its last ticks.
          for (const press of [0, 0.4, 0.75, 0.93]) {
            const { out, at } = play(view, cut, press, haste);
            const step = (i: number, k: number) => gap(out[i][k], out[i - 1][k]);
            for (const k of [0, 1, 2]) {
              const round = Math.max(step(at - 1, k), step(at + 1, k));
              const name = `cut ${cut} pressed at ${press}, part ${k}`;
              // (a dropped frame's two ticks: a centimetre more)
              expect(step(at, k), name).toBeLessThan(round + 0.02 + 0.01 * haste);
            }
          }
        }
      },
    );

    it('goes from the end of the last one straight into the wind-up, not through the guard', () => {
      for (const cut of [CUT.LEFT, CUT.RIGHT, CUT.SLASH]) {
        const near = (press: number) => {
          const { out, at, guard } = play(view, cut, press, 1);
          return Math.min(...out.slice(at - 8, at + 4).map(o => gap(o[0], guard[0])));
        };
        expect(near(0.4), `cut ${cut}`).toBeGreaterThan(0.25);
        // Not asked for, he is back in it.
        expect(near(2), `cut ${cut}`).toBeLessThan(0.1);
      }
    });
  });

  it('goes on out of a special with no frame out of step', () => {
    for (const cut of [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH].map(c => c + SPECIAL_CUT)) {
      const { out, at } = play('his own view', cut, 0, 1);
      const speed = Array.from({ length: 11 }, (_, i) =>
        gap(out[at - 2 + i][0], out[at - 3 + i][0]),
      );
      speed.slice(1, -1).forEach((v, i) => {
        // Metres a tick: no more than its neighbours and 3 cm.
        expect(v, `cut ${cut}, tick ${i - 1}`).toBeLessThan(
          Math.max(speed[i], speed[i + 2]) + 0.03,
        );
      });
    }
  });

  /** The widest and the highest of a 16 to 9 view, for a metre ahead. */
  const VIEW = [1.244, 0.7];
  it.each([1, 2])(
    'keeps a part of the blade in his view through the strike from the right, his left sleeve low all along, by %i ticks a frame',
    haste => {
      const body = createBody();
      const step = (p: PlayerState) => {
        body.update(p, DT);
        return body.pose([0, 1.6, 0], body.spun(), 0)!;
      };
      for (let i = 0; i < 60; i++) {
        step(man({ cut: CUT.LEFT }));
      }
      const see = (o: Partial<PlayerState>, name: string) => {
        const s = step(man(o));
        // As the match's camera turns with the cut (play/frame/camera.ts).
        const [c, n] = [Math.cos(body.spun()), Math.sin(body.spun())];
        const cam = (v: number[]) => [v[0] * c - v[2] * n, v[1] - 1.6, -v[0] * n - v[2] * c];
        const [base, tip] = ends(s.pos[J.HAND_R], s.rot[J.HAND_R]).map(cam);
        const along = Array.from({ length: 21 }, (_, i) =>
          base.map((v, k) => v + ((tip[k] - v) * i) / 20),
        );
        const seen = along.filter(
          v => v[2] > 0.05 && Math.abs(v[0] / v[2]) < VIEW[0] && Math.abs(v[1] / v[2]) < VIEW[1],
        );
        // Between the two cuts it may leave the view (the user, 2026-12-26: "even if the blade leaves
        // the screen, that's fine").
        if (
          o.cut === CUT.RIGHT &&
          Math.abs(CUTS[CUT.RIGHT].ticks - o.swing! - CUTS[CUT.RIGHT].strike) < 4
        ) {
          expect(seen.length, name).toBeGreaterThan(4);
        }
        // The elbow well under the eye, all through the strike (the bottom of the view is at -0.7),
        // or behind it.
        const elbow = cam(s.pos[J.FOREARM_L]);
        expect(elbow[2] < 0.05 || elbow[1] / elbow[2] < -0.55, name).toBe(true);
      };
      const [a, b] = [CUTS[CUT.LEFT].ticks, CUTS[CUT.RIGHT].ticks];
      for (let left = a; left > 0; left -= haste) {
        const o = { cut: CUT.LEFT, swing: left, chain: 1 - left / a >= 0.4 };
        if (left > 8) {
          step(man(o));
        } else {
          see(o, `the cut before, ${left} ticks left`);
        }
      }
      for (let left = b; left > b - 14; left -= haste) {
        see({ cut: CUT.RIGHT, swing: left }, `tick ${b - left}`);
      }
    },
  );

  it.each(Object.keys(VIEWS))(
    'leaves an execution its own cut down to its end, past the lock, as another cut has its own, in %s',
    view => {
      const { ticks } = CUTS[CUT.SLASH];
      let guard: Vec3 = [0, 0, 0];
      const run = (exec: number) => {
        const step = VIEWS[view]();
        for (let i = 0; i < 59; i++) {
          step(man({ cut: CUT.SLASH }));
        }
        guard = parts(step(man({ cut: CUT.SLASH })))[0];
        // The lock ends on the strike: the rest of the cut is told by no `exec`.
        return Array.from(
          { length: ticks },
          (_, i) =>
            parts(step(man({ cut: CUT.SLASH, swing: ticks - i, exec: i < 14 ? exec : 0 })))[0],
        );
      };
      const [plain, deed] = [run(0), run(1)];
      const apart = plain.map((v, i) => gap(v, deed[i]));
      // Its own keys still ten ticks after the lock, and no step where it ends.
      expect(apart[24]).toBeGreaterThan(0.03);
      expect(gap(deed[14], deed[13])).toBeLessThan(2 * gap(deed[13], deed[12]));
      // Back in the guard at its end.
      expect(gap(deed[ticks - 1], guard)).toBeLessThan(0.15);
    },
  );
});
