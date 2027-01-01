import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { EXEC } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { anatomy } from '../pose/report/limits';
import { HUMAN } from '../pose/report/data';
import { GLORY, crossed } from '../pose/report/glory';
import { analyse } from '../pose/report/motion/analyse';
import { signals } from '../pose/report/motion/signals';
import { load, play, replay } from '../pose/report/run';
import { setBoss } from '../survival/look';
import type { Solved } from '../pose/report/angles';
import { JOINT as J, RESTS, SKELETON, rest, solve } from '../rig';
import { hunterPose } from '../hunter/animation';
import { HOOKED } from '../xeno/data/tail';
import { shapeOf } from '../xeno/tail';
import { KILL, LED, SEEN } from './data';
import { holding } from './grip';
import { CRUSH } from './crush/crush';
import { FELL } from './boss/fell';
import { FELL_SABRE } from './boss/fell-sabre';
import { RAKE } from './boss/rake';
import { SMITE } from './boss/smite';
import { KICK } from './kick/kick';
import { force, MOVES, pick } from './moves';
import { foeLaid, moveOf, played, seen, trail } from './played';
import type { Drawn, Played } from './played';
import { SKEWER } from './skewer/skewer';
import { STOMP } from './stomp/stomp';
import { TEMPLE } from './temple/temple';
import { TROPHY, TROPHY_BLADES } from './trophy/trophy';
import { TWIST } from './twist/twist';
import type { Arm } from './types';

/** The moves done with nothing in hand. */
const FISTS = MOVES.filter(m => !m.with);
const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
const player = (o: Partial<PlayerState>) =>
  ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, hits: 0, wield: false, ...o }) as PlayerState;

/**
 * Both bodies as a third player's client has them, a frame a tick from the lock's first; the Hunter's
 * joints where his own longer bones are `drawn`, or the runner's whose turns they take.
 */
const film = (role: string, drawn = false, move = 'glorykill') => {
  const [mine, his]: Solved[][] = [[], []];
  const keep = (s: Solved): Solved => ({
    pos: s.pos.map(v => [...v]) as Vec3[],
    rot: s.rot.map(q => [...q]) as Solved['rot'],
  });
  replay({ role, move }, ({ i, s, killer, p, r }) => {
    if (i >= GLORY.FROM) {
      const own =
        drawn && role == 'hunter' ? hunterPose(s.pos, s.rot, [p.x, p.y, p.z], r.drawn!.yaw) : s.pos;
      mine.push(keep({ pos: own, rot: s.rot }));
      his.push(keep(killer!.s));
    }
  });
  return { mine, his };
};

beforeAll(load);

describe.each(
  FISTS.flatMap((m, i) =>
    ['marine', 'ninja', 'hunter'].map(
      role => [m.name, role, ['glorykill', 'twistkill', 'stompkill', 'crushkill'][i]] as const,
    ),
  ),
)('the fists’ %s of a %s seen from outside', (name, role, reported) => {
  const all = (drawn = false) => film(role, drawn, reported);
  it('puts no limb of the one through the other', () => {
    const { mine, his } = all(true);
    // The Hunter's longer shin brushes the arm folding over it as it comes back, for two frames.
    const least = role == 'hunter' ? 0.08 : 0.05;
    const bad = mine.flatMap((s, e) =>
      crossed(s, his[e], least)
        // The stomp's boot and the crush's hands go through a head that has burst.
        .filter(([n]) => !['stomp', 'crush'].includes(name) || e < KILL || !n.endsWith('in head'))
        .map(([n, d]) => `${n} at ${e}: ${d.toFixed(2)}`),
    );
    expect(bad).toEqual([]);
  });

  it('keeps the planted feet where they are', () => {
    const { mine } = all();
    const { outside, killer } = MOVES.find(m => m.name === name)!;
    for (const [track, joint] of [
      [outside.footL ?? killer.footL, J.FOOT_L],
      [outside.footR ?? killer.footR, J.FOOT_R],
    ] as const) {
      track.slice(1).forEach(([to, b], i) => {
        const [from, a] = track[i];
        if (from >= LED.IN[1] && to <= KILL + SEEN.STAY && a.every((v, c) => v === b[c])) {
          for (let e = from + 1; e <= to; e++) {
            expect(dist(mine[e].pos[joint], mine[from].pos[joint]), `at ${e}`).toBeLessThan(0.01);
          }
        }
      });
    }
  });

  it('goes from pose to pose with no jump, into the lock, at the kill and out of it', () => {
    const { mine, his } = all(true);
    for (const [who, film] of [
      ['killer', mine],
      ['foe', his],
    ] as const) {
      film.slice(1).forEach((s, e) =>
        s.pos.forEach((p, j) => {
          // The boot comes back and the head is struck faster than anything else.
          // A Hunter's fist comes down to a man, on arms as much longer as he is.
          const fist = role == 'hunter' && who == 'killer' && j >= J.ARM_R && j <= J.HAND_R;
          const most = fist || j === J.HEAD || j >= J.THIGH_L ? 0.33 : 0.25;
          expect(dist(p, film[e].pos[j]), `${who} joint ${j} at ${e + 1}`).toBeLessThan(most);
        }),
      );
    }
  });

  it('keeps the killer’s joints in range and none as one with the next', () => {
    const { mine } = all();
    const out = mine.flatMap((s, e) => anatomy(s, HUMAN).map(o => `${o.joint} ${o.dof} at ${e}`));
    expect(out).toEqual([]);
    const { curves, ranges } = signals(mine.slice(LED.IN[1], KILL + SEEN.STAY));
    const bad = analyse(curves, 60, ranges, { cycles: 3 }).filter(v => v.flags.length);
    expect(bad.map(v => `${v.joint} ${v.flags.join()}`)).toEqual([]);
  });
});

describe.each(['stompfoe', 'crushfoe'])('the %s of a xeno', move => {
  it('keeps its longer legs in range and apart, and moves no joint as one with another', () => {
    const frames = play({ role: 'xeno', move });
    const out = frames.flatMap(f => f.out.map(o => `${o.joint} ${o.dof} at ${f.i - GLORY.FROM}`));
    expect(out).toEqual([]);
    const all: Solved[] = [];
    replay({ role: 'xeno', move }, ({ s }) => all.push(structuredClone(s)));
    const { curves, ranges } = signals(all);
    const bad = analyse(curves, 60, ranges, { cycles: 3 }).filter(v => v.flags.length);
    expect(bad.map(v => `${v.joint} ${v.flags.join()}`)).toEqual([]);
  });
});

describe('which kill is a move', () => {
  const by = player({ id: 1, exec: EXEC.KILLER, lock: 80, foe: 2 });
  const foe = player({ id: 2, exec: EXEC.VICTIM, lock: 80, foe: 1 });
  it('is a man’s, by the fists or the katana, and a boss’s own on any of the four', () => {
    expect([KICK, TWIST, STOMP, CRUSH]).toContain(moveOf(by, foe));
    expect([SKEWER, TROPHY]).toContain(moveOf({ ...by, wield: true }, foe));
    for (const boss of [{ giant: true }, { dread: true }, { kaze: true }]) {
      const him = { ...foe, ...boss } as PlayerState;
      expect(moveOf(by, him)).toBe(SMITE);
      expect(moveOf({ ...by, wield: true }, him)).toBe(FELL);
      expect(moveOf({ ...by, wield: true }, him, false, true)).toBe(FELL_SABRE);
    }
    setBoss(foe.id);
    expect(moveOf({ ...by, wield: true }, foe)).toBe(FELL);
    setBoss(undefined);
  });

  it('is the weapon’s in hand: the Hunter’s blades have theirs, the fists never draw one', () => {
    const blades = { ...by, wield: true };
    expect([TEMPLE, TROPHY_BLADES]).toContain(moveOf(blades, foe, true));
    expect(moveOf(blades, { ...foe, giant: true } as PlayerState, true)).toBe(RAKE);
    expect([KICK, TWIST, STOMP, CRUSH]).toContain(moveOf(by, foe, true));
    for (let i = 0; i < 64; i++) {
      expect(pick(i / 64, null)?.with).toBeUndefined();
      expect([TEMPLE, TROPHY_BLADES]).toContain(pick(i / 64, null, 'claws'));
      expect([SKEWER, TROPHY]).toContain(pick(i / 64, null, 'katana'));
    }
  });

  it('is one of the weapon’s, each about as often, the same on every screen', () => {
    for (const [hunter, wield, all] of [
      [false, false, [KICK, TWIST, STOMP, CRUSH]],
      [true, false, [KICK, TWIST, STOMP, CRUSH]],
      [false, true, [SKEWER, TROPHY]],
      [true, true, [TEMPLE, TROPHY_BLADES]],
    ] as const) {
      const got = Array.from({ length: 60 }, (_, hits) => {
        const a = { ...by, wield, hits };
        const of = (p: PlayerState) =>
          played(
            undefined,
            p,
            id => (id === 1 ? a : foe),
            1 / 60,
            undefined,
            undefined,
            undefined,
            id => hunter && id === 1,
          )!.move;
        // His own body's, his foe's, and his own view's (glory.ts), all off the same seed.
        expect(of(a)).toBe(of(foe));
        expect(moveOf(a, foe, hunter)).toBe(of(a));
        return of(a);
      });
      for (const m of all) {
        expect(got.filter(g => g === m).length).toBeGreaterThan(40 / all.length);
      }
    }
  });

  it('is picked by the seed alone, the same for both bodies on every client', () => {
    const at = (p: PlayerState) => played(undefined, p, id => (id === 1 ? by : foe), 1 / 60)!;
    expect(at(by).fate).toBe(at(foe).fate);
    expect(at(by).move).toBe(pick(at(foe).fate, null));
    expect(at(by).g).toEqual(at(foe).g);
  });

  /** One of the two through `n` ticks of the lock, then `then`. */
  const run = (mine: PlayerState, then: Partial<PlayerState>, other: Partial<PlayerState> = {}) => {
    const them = (o: Partial<PlayerState>) => (id: number) =>
      id === 1 ? { ...by, ...(mine.id === 2 ? o : {}) } : { ...foe, ...(mine.id === 1 ? o : {}) };
    let k: Played | undefined;
    for (let e = 0; e < 40; e++) {
      const lock = EXEC.TICKS - e;
      k = played(k, { ...mine, lock }, them({ lock }), 1 / 60);
    }
    const seen: (Played | undefined)[] = [];
    for (let e = 0; e < 30; e++) {
      const p = { ...mine, exec: 0, lock: 0, foe: 0, ...then };
      k = played(k, p, them({ exec: 0, lock: 0, ...other }), 1 / 60);
      seen.push(k && { ...k });
    }
    return seen;
  };
  it('fades back into each one’s own body when the lock is let go of midway', () => {
    for (const p of [by, foe]) {
      const seen = run(p, {});
      expect(seen[0]?.cut).toBeCloseTo(1);
      expect(seen[LED.CUT + 1]).toBeUndefined();
    }
  });

  it('lets go of the foe when his killer is put down midway, and of the killer', () => {
    expect(run(by, { down: 300 })[0]?.cut).toBeDefined();
    expect(run(foe, {}, { down: 300 })[0]?.cut).toBeDefined();
  });
});

describe('bodies of other bones', () => {
  afterEach(() => force());
  const by = player({ id: 1, z: 1, foe: 2, exec: EXEC.KILLER, x: 0 });
  const foe = player({ id: 2, foe: 1, exec: EXEC.VICTIM });
  /** The kill at tick `e`, on the body of `p`. */
  const kill = (e: number, p = by, arm: Arm = 'fists'): Played => {
    const lock = { lock: EXEC.TICKS - e, wield: arm !== 'fists' };
    const none = undefined;
    const find = (id: number) => ({ ...(id == 2 ? foe : by), ...lock });
    const hunter = () => arm === 'claws';
    const sabre = () => arm === 'sabre';
    return played(none, { ...p, ...lock }, find, 0, none, none, none, hunter, none, none, sabre)!;
  };

  it.each(FISTS)('brings the Hunter’s own limbs to the foe in the $name, not the runner’s', m => {
    force(m.name);
    const drawn: Drawn = (z, q) => hunterPose(z.pos, z.rot, [by.x, by.y, by.z], q.yaw);
    for (const t of m.touches) {
      // The tick it is most on him.
      const [e] = t.on.reduce((a, b) => (b[1][0] > a[1][0] ? b : a));
      const k = kill(e);
      const own = rest([by.x, by.y, by.z], 0);
      const his = solve(foeLaid(rest(k.g.o, k.g.yaw + Math.PI), k, 1));
      const [spot] = holding(t, e, k.g, his);
      const got = seen(own, k, drawn);
      const off = dist(drawn(solve(got), got)[t.limb + 2], spot);
      const plain = seen(own, k);
      expect(off).toBeLessThan(0.06);
      expect(off).toBeLessThan(dist(drawn(solve(plain), plain)[t.limb + 2], spot));
    }
  });

  it.each(MOVES)(
    'lays a dead xeno’s tail on the floor after the $name, no vertebra through it',
    m => {
      force(m.name);
      const k = kill(KILL - 1, foe, m.with?.[0]);
      expect(k.move).toBe(m);
      expect(trail(HOOKED, k)).toBe(HOOKED);
      k.from = [0, 0, 0];
      const own = { ...rest([0, 0, 0], 0), rest: RESTS[SKELETON.XENO] };
      let was: Vec3 | undefined;
      for (k.e = KILL + 4; k.e < LED.LIES + 20; k.e++) {
        const { curve } = shapeOf(solve(foeLaid(own, k, 1)), 0, 0, trail(HOOKED, k));
        const tail = curve.dense.slice(-30);
        expect(Math.min(...tail.map(b => b[0][1]))).toBeGreaterThan(0);
        // Its tip comes down beside him, it does not flick across.
        const tip = tail[tail.length - 1][0];
        expect(was ? dist(tip, was) : 0).toBeLessThan(0.2);
        was = tip;
      }
      expect(was![1]).toBeLessThan(0.1);
    },
  );

  it.each([TEMPLE, SKEWER, TROPHY, TROPHY_BLADES])(
    'leaves it still and flat along its length after the $name, whatever the clock and however he fell',
    m => {
      force(m.name);
      const k = kill(LED.LIES + 20, foe, m.with![0]);
      k.from = [0, 0, 0];
      const own = { ...rest([0, 0, 0], 0), rest: RESTS[SKELETON.XENO] };
      for (const fate of [0, 0.3, 0.6, 0.9]) {
        k.fate = fate;
        const lies = (t: number) =>
          shapeOf(solve(foeLaid(own, k, 1)), t, 0, trail(HOOKED, k)).curve.dense.slice(-30);
        const tail = lies(0);
        // A bone is its place, its back's way and how thick it is there.
        const under = tail.map(b => b[0][1] - b[2]);
        expect(Math.min(...under)).toBeGreaterThan(-0.02);
        expect(Math.max(...under.slice(-20))).toBeLessThan(0.05);
        // A hook swayed with the clock: his tip rose to 0.2 m and came down again, for ever.
        expect(dist(lies(2.4)[29][0], tail[29][0])).toBeLessThan(0.001);
      }
    },
  );
});
