import { beforeAll, describe, expect, it } from 'vitest';
import { add, basis, dot, mix, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { inv } from '../../body/constants';
import { between } from '../../pose/report/contacts';
import { crossed } from '../../pose/report/glory';
import { load } from '../../pose/report/run';
import { FOV_DEG } from '../../render/constants';
import { IDENTITY, JOINT as J, rest, solve, turn } from '../../rig';
import { KIND } from '../../face/features';
import { body, Q, skin } from '../../skin/pose';
import { KILL, LED, SPIT } from '../data';
import { axesOf, palmAt } from '../grip';
import { MOVES } from '../moves';
import { falling, spat } from '../played';
import type { Played } from '../played';
import { FOES, eyesOf, outsideOf } from '../testing';
import type { Move } from '../types';
import type { FoeRole, Shot } from '../testing';
import { CLASP, HOLD, MEET, PRESS } from './data/beats';
import { CRUSH } from './crush';

const BOUT = { move: CRUSH, near: 0.85, hunter: false };
/** Two kills: the small motions are not the same (figure.ts LOOSE). */
const SEEDS = [0, 3];
const HANDS = [J.ARM_L, J.ARM_R] as const;
const DEG = 180 / Math.PI;
const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));

/** The palm of the hand on `limb` and the way its back faces, in the own frame of the foe's head. */
const laid = ({ his, mine, shown }: Shot, limb: number) => {
  const own = inv(his.rot[J.HEAD]);
  const q = mine.rot[limb + 2];
  return {
    palm: turn(own, sub(palmAt(limb, shown[limb + 2], q), his.pos[J.HEAD])),
    back: turn(own, axesOf(limb, q)[1]),
  };
};
const clamped = ({ e }: Shot) => e >= CLASP && e < KILL;
/** How far up the head the palms are: a Hunter's is longer under his mask (glory/data.ts TALLER). */
const HEIGHT: Record<FoeRole, readonly [number, number]> = {
  marine: [0.02, 0.12],
  hunter: [0.08, 0.2],
  xeno: [0.02, 0.12],
};

/** How far before the middle of his head: the widest of it behind them, not between them and the eye (touch.ts WIDE). */
const FORE: Record<FoeRole, readonly [number, number]> = {
  marine: [-0.005, 0.08],
  hunter: [0.045, 0.12],
  xeno: [0.03, 0.12],
};

/** How far a palm may shift on him once he is held: on a Hunter it still settles as the killer's eye goes to his taller head (CRUSH.follow). */
const SLIDE: Record<FoeRole, number> = { marine: 0.035, hunter: 0.05, xeno: 0.035 };

beforeAll(load);

describe.each(FOES)('the crush of a %s', role => {
  const films = SEEDS.flatMap(hits => [
    [`his killer’s eyes, seed ${hits}`, () => eyesOf(BOUT, role, hits, 110)] as const,
    [`the others’, seed ${hits}`, () => outsideOf(BOUT, role, hits, 110)] as const,
  ]);

  it.each(films)(
    'has a palm on each side of his skull at every tick of the clamp, in %s',
    (_, film) => {
      const first: Record<number, Vec3> = {};
      for (const s of film().filter(clamped)) {
        for (const limb of HANDS) {
          const { palm, back } = laid(s, limb);
          const at = `limb ${limb} at ${s.e}`;
          const side = limb === J.ARM_L ? 1 : -1;
          // Over the temple and the cheek, neither off it nor in it, its back turned out of him.
          expect(side * palm[0], `side of ${at}`).toBeGreaterThan(0.055);
          expect(side * palm[0], `side of ${at}`).toBeLessThan(role === 'hunter' ? 0.155 : 0.105);
          expect(palm[1], `height of ${at}`).toBeGreaterThan(HEIGHT[role][0]);
          expect(palm[1], `height of ${at}`).toBeLessThan(HEIGHT[role][1]);
          expect(-palm[2], `depth of ${at}`).toBeGreaterThan(FORE[role][0]);
          expect(-palm[2], `depth of ${at}`).toBeLessThan(FORE[role][1]);
          expect(side * back[0], `lie of ${at}`).toBeGreaterThan(
            Math.cos((s.e < HOLD ? 35 : 25) / DEG),
          );
          // Once he is held, the same spot of him to the last tick.
          if (s.e >= HOLD) {
            first[limb] ??= palm;
            expect(dist(palm, first[limb]), `slide of ${at}`).toBeLessThan(SLIDE[role]);
          }
        }
      }
    },
  );

  it.each(films)('brings the palms together where his head was, in %s', (_, film) => {
    const all = film();
    const gap = (e: number) => {
      const [l, r] = HANDS.map(limb =>
        palmAt(limb, all[e].shown[limb + 2], all[e].mine.rot[limb + 2]),
      );
      return dist(l, r);
    };
    expect(gap(PRESS)).toBeGreaterThan(0.13);
    expect(gap(MEET)).toBeLessThan(0.06);
    expect(gap(MEET + 10)).toBeGreaterThan(0.12);
  });

  it.each([
    ['a man', false],
    ['a Hunter', true],
  ])(
    'shows the fingers and the thumbs of %s on both sides, none on the eyes or the mouth',
    (_, hunter) => {
      for (const s of eyesOf({ ...BOUT, hunter }, role, 0, KILL).filter(
        ({ e }) => e >= HOLD && e < KILL,
      )) {
        const own = inv(s.his.rot[J.HEAD]);
        for (const limb of HANDS) {
          const at = `limb ${limb} at ${s.e}`;
          const side = limb === J.ARM_L ? 1 : -1;
          const q = s.mine.rot[limb + 2];
          const [thumb, , finger] = axesOf(limb, q);
          const p = palmAt(limb, s.shown[limb + 2], q);
          const on = (v: Vec3) => turn(own, sub(v, s.his.pos[J.HEAD]));
          const tip = on(add(p, mix([0, 0, 0], finger, 0.09)));
          const inner = on(add(p, add(mix([0, 0, 0], thumb, 0.05), mix([0, 0, 0], finger, 0.02))));
          // The thumb along the cheekbone, toward the eye that looks: before the ear, beside the eye.
          expect(-inner[2], `thumb of ${at}`).toBeGreaterThan(0.025);
          expect(side * inner[0], `thumb of ${at}`).toBeGreaterThan(0.035);
          // The fingers up over the temple, not across the brow.
          expect(tip[1], `fingers of ${at}`).toBeGreaterThan(on(p)[1] + 0.05);
          expect(side * tip[0], `fingers of ${at}`).toBeGreaterThan(0.02);
        }
      }
    },
  );

  it('leaves his face clear, close and up at the lens, from the hold to the burst', () => {
    for (const hits of SEEDS) {
      for (const s of eyesOf(BOUT, role, hits, KILL).filter(({ e }) => e >= HOLD && e < KILL)) {
        const v = s.view!;
        const [r, u, f] = basis(v.yaw, v.pitch, v.roll);
        const h = Math.tan(((FOV_DEG + v.fov) * Math.PI) / 360);
        const seen = (p: Vec3) => {
          const d = sub(p, v.at);
          const z = dot(d, f);
          return [dot(d, r) / z / h, dot(d, u) / z / h, 1 / z / h];
        };
        const [o, q] = [s.his.pos[J.HEAD], s.his.rot[J.HEAD]];
        const face = seen(add(o, turn(q, [0, HEIGHT[role][0] + 0.06, -0.09])));
        expect(Math.abs(face[0]), `aside at ${s.e}`).toBeLessThan(0.4);
        expect(face[1], `under the middle at ${s.e}`).toBeLessThan(0.2);
        expect(face[1], `in the picture at ${s.e}`).toBeGreaterThan(-0.85);
        const to = sub(v.at, add(o, turn(q, [0, 0.1, -0.09])));
        const off = Math.acos(dot(turn(q, [0, 0, -1]), to) / Math.hypot(...to)) * DEG;
        expect(off, `turned off him at ${s.e}`).toBeLessThan(35);
        // No arm of either across it: the killer's, and those that claw at them.
        for (const [who, pos] of [
          ['his killer’s', s.shown],
          ['his own', s.his.pos],
        ] as const) {
          for (const limb of HANDS) {
            for (let i = 0; i <= 10; i++) {
              const p = seen(mix(pos[limb + 1], pos[limb + 2], i / 10));
              const gap = Math.hypot(p[0] - face[0], p[1] - face[1]) - 0.035 * p[2];
              expect(gap, `${who} limb ${limb} at ${s.e}`).toBeGreaterThan(0.04 * face[2]);
            }
          }
        }
      }
    }
  });

  it.each(films)(
    'claws at the arms that hold him, a hand on one at every tick, in %s',
    (_, film) => {
      for (const { e, shown, his } of film().filter(s => s.e >= HOLD && s.e < KILL)) {
        const off = HANDS.map(limb => {
          const hand = his.pos[limb + 2];
          const [arm] = HANDS.filter(l => l !== limb);
          return Math.min(
            between(shown[arm], shown[arm + 1], hand, hand),
            between(shown[arm + 1], shown[arm + 2], hand, hand),
          );
        });
        expect(Math.min(...off), `at ${e}`).toBeLessThan(0.14);
      }
    },
  );

  it.each(films)('shuts his hands on the forearms, but while one slips, in %s', (_, film) => {
    for (const { e, shown, his } of film().filter(s => s.e >= HOLD && s.e < KILL - 2)) {
      for (const limb of HANDS) {
        const [from, to] = limb === J.ARM_L ? [53, 62] : [37, 47];
        // They close on them as he is pulled down; a Hunter's do not slip.
        if (e < HOLD + 4 || (role !== 'hunter' && e >= from && e <= to)) {
          continue;
        }
        const [arm] = HANDS.filter(l => l !== limb);
        const palm = palmAt(limb, his.pos[limb + 2], his.rot[limb + 2]);
        const off = between(shown[arm + 1], shown[arm + 2], palm, palm);
        // A Hunter's hand is a fifth larger than the palm measured.
        expect(off, `limb ${limb} at ${e}`).toBeLessThan(role === 'hunter' ? 0.115 : 0.1);
      }
    }
  });

  it('puts no limb of the one through the other', () => {
    const bad = outsideOf(BOUT, role, 0, KILL - 1)
      .filter(s => s.e >= LED.IN[1])
      .flatMap(({ e, mine, shown, his }) =>
        crossed({ ...mine, pos: shown }, his, 0.07).map(
          ([n, d]) => `${n} at ${e}: ${d.toFixed(2)}`,
        ),
      );
    expect(bad).toEqual([]);
  });
});

describe('the head in the crush', () => {
  const FULL = body(3);
  const PALETTE = Array.from({ length: 64 }, () => [1, 1, 1]);
  const HEAD = Array.from(FULL.w, (_, i) => i).filter(i => FULL.g[i] === KIND.HEAD);
  /** The skin of the head in its joint's own frame. */
  const face = (s: Shot['mine']): Vec3[] => {
    skin([] as never, FULL, s, PALETTE);
    const own = inv(s.rot[J.HEAD]);
    return HEAD.map(i => turn(own, sub([Q[6 * i], Q[6 * i + 1], Q[6 * i + 2]], s.pos[J.HEAD])));
  };

  it('keeps its shape until it bursts, the palms flat on its skin', () => {
    const still = face(solve(rest()));
    for (const s of eyesOf(BOUT, 'marine', 0, KILL).filter(({ e }) => e >= HOLD && e < KILL)) {
      const now = face(s.his);
      const off = still.map((p, i) => (p[1] > -0.03 && p[2] < -0.03 ? dist(now[i], p) : 0));
      expect(Math.max(...off), `at ${s.e}`).toBeLessThan(0.008);
      for (const limb of HANDS) {
        const { palm } = laid(s, limb);
        const near = Math.min(...now.map(p => dist(p, palm)));
        expect(near, `palm of limb ${limb} at ${s.e}`).toBeLessThan(0.02);
      }
    }
  });

  it('is squeezed in surges, no two alike, the last the hardest', () => {
    const width = CRUSH.touches[0].lay!.palm.filter(([t]) => t >= HOLD && t <= PRESS);
    const tight = width.map(([, v]) => v[0]);
    expect(Math.min(...tight.slice(0, -1))).toBeGreaterThan(tight.at(-1)!);
    const ticks = width.map(([t]) => t);
    const gaps = ticks.slice(1).map((t, i) => t - ticks[i]);
    expect(new Set(gaps).size).toBeGreaterThan(2);
  });
});

describe('the cigar of the crushed marine', () => {
  const foe = (move: Move, e: number) =>
    ({ killer: false, move, e, hits: 0, g: { o: [0, 0, 0], yaw: 0 } }) as unknown as Played;
  const at: Vec3 = [0, 1.6, 0];

  it('falls from his lips as he is seized, turning, and is gone before he is held long', () => {
    const k = foe(CRUSH, CRUSH.spits! - 1);
    expect(spat(k)).toBe(false);
    expect(falling(k, at, IDENTITY)).toBeUndefined();
    expect(CRUSH.spits).toBeGreaterThanOrEqual(CLASP);
    expect(CRUSH.spits).toBeLessThan(HOLD);
    const path: Vec3[] = [];
    for (k.e = CRUSH.spits!; k.e < CRUSH.spits! + 30; k.e += 3) {
      expect(spat(k)).toBe(true);
      const [p, q] = falling(k, at, IDENTITY)!;
      path.push(add(p, turn(q, SPIT.lips)));
    }
    expect(dist(path[0], add(at, SPIT.lips))).toBeLessThan(1e-6);
    path.slice(1).forEach((p, i) => expect(p[1]).toBeLessThan(path[i][1]));
    k.e = CRUSH.spits! + SPIT.gone * 60 + 1;
    expect(falling(k, at, IDENTITY)).toBeUndefined();
    expect(spat(k)).toBe(true);
  });

  it('stays between them in every other move, until the head goes', () => {
    for (const move of MOVES.filter(m => m !== CRUSH)) {
      expect(move.spits).toBeUndefined();
      expect(spat(foe(move, 30))).toBe(false);
    }
  });
});
