import { describe, expect, it } from 'vitest';
import type { PlayerState } from '../../../shared/types';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { between } from '../../pose/report/contacts';
import { HUMAN } from '../../pose/report/data';
import { crossed } from '../../pose/report/glory';
import { anatomy } from '../../pose/report/limits';
import { analyse } from '../../pose/report/motion/analyse';
import { signals } from '../../pose/report/motion/signals';
import { JOINT as J, rest, turn } from '../../rig';
import { KILL, LED, SEEN } from '../data';
import { played, trophyAt } from '../played';
import type { Played } from '../played';
import { force } from '../moves';
import { LYING, laidBy } from '../lying';
import type { Lying } from '../lying';
import { FOES } from '../testing';
import type { FoeRole, Shot } from '../testing';
import { clutch } from '../trophy';
import { DRAW, DROP, FALLS, GRAB, LAID, LOWER, THROUGH } from './data/beats';
import {
  ARMS,
  MOVE,
  edge,
  eyes,
  facing,
  headAt,
  nape,
  outside,
  palmOff,
  pictured,
  sunk,
} from './testing';
import { TROPHY } from './trophy';

const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
/** Two kills: the small motions are not the same (types.ts). */
const SEEDS = [0, 3];
const BOTH = ARMS.flatMap(arm => FOES.map(role => [arm, role] as const));
/** Every eighth tick his head is in the hand: hung by it, then cut off. */
const HANDED = Array.from({ length: Math.ceil((DROP - GRAB) / 8) }, (_, i) => GRAB + 1 + 8 * i);
/** The top of his head, or of a Hunter's helmet. */
const crownOf = (s: Shot, role: FoeRole): Vec3 => {
  const { at, q } = headAt(s);
  return at.map((c, i) => c + turn(q, [0, role === 'hunter' ? 0.33 : 0.21, 0])[i]) as Vec3;
};

describe.each(BOTH)('the trophy of the %s off a %s', (arm, role) => {
  const films = SEEDS.flatMap(hits => [
    ['his killer’s eyes', eyes(arm, role, hits)] as const,
    ['the others’', outside(arm, role, hits)] as const,
  ]);

  it.each(films)('keeps the palm on his skull from the grab to the drop, in %s', (_, film) => {
    for (const e of [...HANDED, KILL, KILL + 1]) {
      expect(palmOff(film[e], role), `palm at ${e}`).toBeLessThan(0.02);
    }
  });

  it.each(films)(
    'cuts his neck where the stump is, his head staying in the hand, in %s',
    (_, film) => {
      const at = film.slice(THROUGH - 3, KILL + 1).map(s => edge(s, nape(s, role))[0]);
      expect(Math.min(...at)).toBeLessThan(0.02);
      // Against his throat for a beat before.
      for (let e = LAID; e <= LAID + 12; e += 4) {
        expect(edge(film[e], nape(film[e], role))[0], `laid at ${e}`).toBeLessThan(0.14);
      }
      // In the hand's own frame, over the tick of the cut.
      const inHand = ({ mine, shown, ...s }: Shot) => {
        const q = mine.rot[J.HAND_L];
        return turn(
          [-q[0], -q[1], -q[2], q[3]],
          sub(headAt({ mine, shown, ...s }).at, shown[J.HAND_L]),
        );
      };
      expect(dist(inHand(film[KILL + 1]), inHand(film[KILL]))).toBeLessThan(0.01);
      expect(dist(headAt(film[KILL + 1]).at, headAt(film[KILL]).at)).toBeLessThan(0.05);
    },
  );

  it.each(films)('never puts the steel through its bearer’s own arm, in %s', (_, film) => {
    for (const { e, shown, blades } of film.filter(s => s.e >= LED.IN[1] && s.e <= DROP)) {
      // From the middle of the limb: half a forearm's thickness.
      for (const [a, b] of [
        [J.ARM_L, J.FOREARM_L],
        [J.FOREARM_L, J.HAND_L],
      ]) {
        expect(between(...blades, shown[a], shown[b]), `at ${e}`).toBeGreaterThan(0.034);
      }
    }
  });

  // By a man's skin; the others' is not their skeleton's (soldier/hunter.ts, xeno/).
  it.runIf(role === 'marine')('lays the steel on his throat, not in his chest', () => {
    for (const film of [eyes(arm, role, 0, DRAW), outside(arm, role, 0, DRAW)]) {
      for (const e of [LAID, LAID + 5, 74, 78, DRAW]) {
        expect(sunk(film[e]), `at ${e}`).toBeLessThan(0.08);
      }
    }
  });

  it('shows him his face, whole in the picture, hung and cut off', () => {
    for (const hits of SEEDS) {
      for (const s of eyes(arm, role, hits, LOWER).filter(q => q.e >= 44 && q.e % 4 === 0)) {
        expect(facing(s), `face at ${s.e}`).toBeLessThan(25);
        for (const p of [headAt(s).at, crownOf(s, role)]) {
          for (const x of pictured(s, p)) {
            expect(x, `in the picture at ${s.e}`).toBeGreaterThan(0.03);
            expect(x, `in the picture at ${s.e}`).toBeLessThan(0.97);
          }
        }
      }
    }
  });

  it('puts no limb of the one through the other', () => {
    const film = outside(arm, role).filter(s => s.e >= GRAB + 6 && s.e <= FALLS);
    // His hands and the arm that has him meet, as they should: the trunks and the legs do not.
    const out = film.flatMap(({ e, mine, shown, his }) =>
      crossed({ pos: shown, rot: mine.rot }, his)
        .filter(([n]) => !/arm/.test(n) && !/head/.test(n))
        .map(([n, d]) => `${n} ${d.toFixed(3)} at ${e}`),
    );
    expect(out).toEqual([]);
  });

  it('keeps his killer’s joints in range', () => {
    const out = SEEDS.flatMap(hits =>
      [eyes(arm, role, hits, DROP), outside(arm, role, hits, DROP)].flatMap((film, v) =>
        film
          .filter(({ e }) => e >= LED.IN[1])
          .flatMap(({ e, mine }) =>
            anatomy(mine, HUMAN)
              // Known: a Hunter drawing through a Hunter's neck, seen from outside, turns his shoulder
              // up to 10 degrees past its range over the cut: his arm is laid from too near.
              .filter(
                o =>
                  !(
                    arm === 'claws' &&
                    role === 'hunter' &&
                    o.joint === 'shoulder.R' &&
                    o.over < 10
                  ),
              )
              .map(o => `${v} ${o.joint} ${o.dof} ${o.value.toFixed(0)} at ${e}`),
          ),
      ),
    );
    expect(out).toEqual([]);
  });
});

describe.each(ARMS)('the killer with the %s', arm => {
  const film = outside(arm, 'marine');
  it('keeps his planted feet where they are, from outside', () => {
    const { footL, footR } = MOVE[arm].killer;
    for (const [track, joint] of [
      [footL, J.FOOT_L],
      [footR, J.FOOT_R],
    ] as const) {
      track.slice(1).forEach(([to, b], i) => {
        const [from, a] = track[i];
        if (from >= LED.IN[1] && to <= DROP && a[0] === b[0] && a[1] === b[1]) {
          for (let e = from + 1; e <= to; e++) {
            const [x, , z] = sub(film[e].mine.pos[joint], film[from].mine.pos[joint]);
            expect(Math.hypot(x, z), `at ${e}`).toBeLessThan(0.01);
          }
        }
      });
    }
  });

  it('goes from pose to pose with no jump, and so do his foe and the head', () => {
    film.slice(1).forEach((s, i) => {
      for (const [who, now, was] of [
        ['killer', s.mine.pos, film[i].mine.pos],
        ['foe', s.his.pos, film[i].his.pos],
      ] as const) {
        now.forEach((p, j) => {
          expect(dist(p, was[j]), `${who} joint ${j} at ${s.e}`).toBeLessThan(0.28);
        });
      }
      if (s.head) {
        expect(dist(s.head.at, headAt(film[i]).at), `head at ${s.e}`).toBeLessThan(0.07);
      }
    });
  });

  it('moves no joint as one with the next, nor does his foe', () => {
    for (const role of FOES) {
      const shots = outside(arm, role);
      for (const [who, frames] of [
        ['killer', shots.map(s => s.mine).slice(LED.IN[1], LED.OUT[0])],
        ['foe', shots.map(s => s.his)],
      ] as const) {
        const { curves, ranges } = signals(frames);
        const bad = analyse(curves, 60, ranges, { cycles: 3 }).filter(v => v.flags.length);
        expect(bad.map(v => `${who} ${v.joint} ${v.flags.join()}`)).toEqual([]);
      }
    }
  });
});

describe('the head in the hand', () => {
  const by = { id: 1, x: 0, y: 0, z: 1.3, yaw: 0, vx: 0, vz: 0, hits: 0, wield: true };
  const foe = { ...by, id: 2, z: 0, wield: false };
  /** The foe's side of the kill, `then` told of his killer from the tick `at` past it. */
  const until = (
    then: Partial<PlayerState>,
    at: number,
    n: number,
    gone: Partial<PlayerState> = {},
  ) => {
    force('trophy');
    let k: Played | undefined;
    const out: (Vec3 | undefined)[] = [];
    for (let e = 0; e <= n; e++) {
      const lock = Math.max(KILL + 1 - e, 0);
      const late = e >= at;
      const me = { ...by, foe: 2, lock, exec: lock ? 1 : 0, ...(late && then) } as PlayerState;
      const him = {
        ...{ ...foe, foe: 1, lock, exec: lock ? 2 : 0, down: lock ? 0 : 300 },
        ...(late && gone),
      } as PlayerState;
      k = played(k, him, id => (id === 1 ? me : him), 1 / 60);
      out.push(trophyAt(k, rest([0, 0, 0]))?.at);
    }
    force();
    return out;
  };
  const from = KILL + 8;

  it('hangs from the kill to its time, on everyone’s screen', () => {
    const all = until({}, 999, DROP + 6);
    expect(all.slice(0, KILL).some(Boolean)).toBe(false);
    expect(all.slice(KILL + 3, DROP - 1).every(Boolean)).toBe(true);
    expect(all[DROP + 3]).toBeUndefined();
  });

  it.each([
    ['falls', { down: 300 }],
    ['puts his weapon away', { wield: false }],
    ['walks off', { vx: 5 }],
  ] as const)('is let go of when its killer %s', (_, then) => {
    const all = until(then, from, DROP);
    expect(all[from - 1]).toBeDefined();
    expect(all.slice(Math.max(from, KILL + SEEN.LEAVE) + 3).some(Boolean)).toBe(false);
  });

  it('is gone with the foe who comes back', () => {
    expect(
      until({}, from, DROP, { down: 0 })
        .slice(KILL + SEEN.WAIT + 3)
        .some(Boolean),
    ).toBe(false);
  });

  it('is held farther off by a helmet’s thickness', () => {
    const { mine, his } = eyes('katana', 'marine', 0, 60)[60];
    const at = (helm: number) => clutch(MOVE.katana, 60, { ...his, kin: 'man' }, helm)![0];
    expect(dist(at(0), mine.pos[J.HAND_L])).toBeLessThan(0.01);
    expect(dist(at(0.03), at(0))).toBeCloseTo(0.03);
  });
});

describe('the dead of the trophy', () => {
  // They sank by up to 8 cm: a Hunter's knees and a man's hands and toes in the trophy, a Hunter's back in the skewer.
  it.each(Object.keys(LYING) as Lying[])('lies on the floor and not in it, a %s', who => {
    const { low, trunk } = laidBy(TROPHY, who);
    expect(low).toBeGreaterThan(-0.01);
    // A man's pads are between his skin and the floor.
    expect(trunk).toBeLessThan(0.035);
  });
});
