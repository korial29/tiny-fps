import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { EXEC } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { add, basis, dot, mix, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { anatomy } from '../pose/report/limits';
import { HUMAN } from '../pose/report/data';
import { analyse } from '../pose/report/motion/analyse';
import { signals } from '../pose/report/motion/signals';
import { FOV_DEG } from '../render/constants';
import { JOINT as J, PARENT, rest, solve, turn } from '../rig';
import { clamp } from '../../shared/maths/clamp';
import { KILL, LED } from './data';
import { createGlory } from './glory';
import { holding } from './grip';
import { MOVES, force } from './moves';
import { STOMP } from './stomp/stomp';
import { TWIST } from './twist/twist';
import type { Arm } from './types';

const player = (o: Partial<PlayerState>) =>
  ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hits: 0, wield: false, ...o }) as PlayerState;

/** What the killer has in hand, for a move of its own, and the metres the host stops him at with it. */
let arm: Arm = 'fists';
const near = () => (arm === 'katana' || arm === 'sabre' ? EXEC.REACH : 0.85);

/** Plays a whole kill at 60 fps, the lock as the snapshots bring it (every second tick), `see` told each frame. */
const play = (
  see: (g: ReturnType<typeof createGlory>, e: number, me: PlayerState) => void,
  hits = 0,
  until = LED.LIES,
) => {
  const g = createGlory(
    id => arm === 'claws' && id === 1,
    undefined,
    () => arm === 'sabre',
  );
  for (let e = 0; e <= until; e++) {
    const lock = Math.max(EXEC.TICKS - 2 * Math.floor(e / 2), 0);
    const on = lock > 0;
    const exec = on ? EXEC.KILLER : 0;
    const wield = arm !== 'fists';
    const me = player({ id: 1, z: near(), hits, lock, foe: 2, exec, wield });
    const foe = player({ id: 2, lock, foe: 1, exec: on ? EXEC.VICTIM : 0, down: on ? 0 : 300 });
    g.frame(me, [foe], 1 / 60);
    see(g, e, me);
  }
  return g;
};
const own = { at: [0, 1.6, 0.85] as Vec3, yaw: 0.4, pitch: 0.1, roll: 0, fov: 0 };
const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));

/** Both bodies, solved, over the ticks each is wholly the move's. */
const bodies = (hits = 0) => {
  const [mine, his]: ReturnType<typeof solve>[][] = [[], []];
  play((g, _, me) => {
    const pose = g.pins()[0]?.[1];
    his.push(solve(pose!(rest([0, 0, 0], Math.PI))));
    const laid = g.laid();
    mine.push(solve(laid ? laid.pose(rest([me.x, me.y, me.z])) : rest([me.x, me.y, me.z])));
  }, hits);
  return { mine, his };
};

/** The height and half the width of the picture, over the distance, at a lens `fov` degrees off the player's own. */
const lensOf = (fov: number) => {
  const t = Math.tan(((FOV_DEG + fov) * Math.PI) / 360);
  return [2 * t, (t * 16) / 9] as const;
};
/**
 * The foe in the killer's 16:9 picture at each tick: the share of its height his body takes, that
 * his head takes, and how near his skull comes to the eye.
 */
const framed = (hits: number, until?: number) => {
  const out: { body: number; head: number; long: number; near: number }[] = [];
  play(
    (g, _, me) => {
      const his = solve(g.pins()[0][1]!(rest([0, 0, 0], Math.PI)));
      const v = g.view({ at: [me.x, 1.6, me.z], yaw: 0, pitch: 0, roll: 0, fov: 0 });
      const [r, u, f] = basis(v.yaw, v.pitch, v.roll);
      const [h, w] = lensOf(v.fov);
      /** From 0 at the bottom of the picture to 1 at its top. */
      const at = (p: Vec3) => {
        const d = sub(p, v.at);
        const z = dot(d, f);
        return z > 0.1 && Math.abs(dot(d, r) / z) < w ? [dot(d, u) / z / h + 0.5] : [];
      };
      const span = (ps: Vec3[]) => {
        const ys = ps.flatMap(at).map(y => clamp(y, 0, 1));
        return ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
      };
      /** How long the line between two points is, whichever way it lies. */
      const across = (a: Vec3, b: Vec3) => {
        const [p, q] = [a, b].map(c => {
          const d = sub(c, v.at);
          return [dot(d, r), dot(d, u)].map(x => x / dot(d, f) / h);
        });
        return Math.hypot(p[0] - q[0], p[1] - q[1]);
      };
      // His skull, from the chin to the crown: SKULL metres.
      const skull = [0, SKULL].map(y => add(his.pos[J.HEAD], turn(his.rot[J.HEAD], [0, y, 0])));
      out.push({
        body: span([
          ...flesh(his).flatMap(p => [-FLESH, FLESH].map(k => add(p, u.map(c => c * k) as Vec3))),
          ...skull.flatMap(p =>
            [-SKULL / 2.5, SKULL / 2.5].map(k => add(p, u.map(c => c * k) as Vec3)),
          ),
        ]),
        head: span(skull),
        long: across(skull[0], skull[1]),
        near: Math.min(...skull.map(p => dist(p, v.at))),
      });
    },
    hits,
    until,
  );
  return out;
};
const SKULL = 0.23;
/** And how thick a limb is about its bone, at the least. */
const FLESH = 0.07;
/** Points down the middle of every bone. */
const flesh = ({ pos }: ReturnType<typeof solve>): Vec3[] =>
  pos.flatMap((p, j) =>
    PARENT[j] < 0 ? [p] : [0, 0.25, 0.5, 0.75].map(k => mix(p, pos[PARENT[j]], k)),
  );

/**
 * The killer's hits that seed the small motions (LOOSE) each move is judged on, 0 unless named, whatever
 * its place in MOVES. The limits below are held on that kill: over 60 seeds the motions take each of the
 * fists' moves a little past one or another of them on some (a shoulder up to 12 degrees, a touch 1 cm).
 */
const FILMED: Record<string, number> = { stomp: 20 };

describe.each(MOVES)('the glory kill $name in its killer’s eyes', move => {
  const held = move.with?.[0] ?? 'fists';
  beforeAll(() => {
    arm = held;
    // Whichever its seed picks among that weapon's.
    force(move.name);
    return () => {
      arm = 'fists';
      force();
    };
  });
  const hits = FILMED[move.name] ?? 0;
  /** The tick the view starts back to his own on. */
  const leaves = move.stay ?? LED.OUT[0];

  it('leaves his own look and comes back to it with no jump', () => {
    let last: { at: Vec3; yaw: number; pitch: number } = own;
    let still = true;
    play(
      (g, e) => {
        const v = g.view(own);
        // Nothing moves faster than a blow throws it: no cut anywhere.
        expect(dist(v.at, last.at), `eye at ${e}`).toBeLessThan(0.09);
        expect(Math.abs(v.yaw - last.yaw), `yaw at ${e}`).toBeLessThan(0.16);
        expect(Math.abs(v.pitch - last.pitch), `pitch at ${e}`).toBeLessThan(0.16);
        still &&= !g.led || e < leaves + LED.OUT[1] - LED.OUT[0] + 4;
        last = v;
      },
      hits,
      Math.max(LED.LIES, leaves + LED.OUT[1] - LED.OUT[0] + 8),
    );
    expect(still).toBe(true);
    expect(last).toEqual(own);
  });

  it('keeps every joint in a man’s range', () => {
    const { mine, his } = bodies(hits);
    /** Each joint's worst: the ticks it is out on, and how far. */
    const out: Record<string, string> = {};
    const worst: Record<string, number> = {};
    const told = (who: string, s: (typeof mine)[0], e: number) => {
      for (const o of anatomy(s, HUMAN)) {
        if (who === 'foe' && o.joint === 'neck') {
          expect(e, `his ${o.dof}`).toBeGreaterThanOrEqual(move.snapped ?? Infinity);
        }
        const k = `${who} ${o.joint} ${o.dof}`;
        if (o.over > (worst[k] ?? 0)) {
          worst[k] = o.over;
          out[k] = `${o.value.toFixed(0)} at ${e}, ${o.over.toFixed(0)} over`;
        }
      }
    };
    mine.forEach((s, e) => e >= LED.IN[1] && e <= LED.OUT[0] && told('killer', s, e));
    // His head is gone after the kill, his neck with it.
    his.forEach((s, e) => e >= LED.FOE[1] && told('foe', s, e));
    // The neck the twist breaks is past a man's range from then on, and nothing else is.
    const broken = Object.keys(out).filter(k => k.startsWith('foe neck'));
    expect(broken.length > 0).toBe(move === TWIST);
    broken.forEach(k => delete out[k]);
    expect(out).toEqual({});
  });

  it('moves every joint, none as one with the next', () => {
    const { mine, his } = bodies(hits);
    for (const [who, frames] of [
      ['killer', mine.slice(LED.IN[1], LED.OUT[0])],
      ['foe', his.slice(LED.FOE[1], KILL)],
    ] as const) {
      const { curves, ranges } = signals(frames);
      // One blow after another, not a gait: a swing there and back is no loop (as pose/report/machine.ts).
      const bad = analyse(curves, 60, ranges, { cycles: 3 }).filter(v => v.flags.length);
      expect(bad.map(v => `${who} ${v.joint} ${v.flags.join()} ${v.with.join()}`)).toEqual([]);
    }
  });

  it('fills the picture with him from the first blow to the last', () => {
    const seen = framed(hits);
    const from = Math.min(
      ...move.touches.flatMap(t => t.on.filter(k => k[1][0] === 1).map(k => k[0])),
    );
    seen.forEach((s, e) => {
      if (e >= from && e < KILL) {
        expect(s.body, `his body at ${e}`).toBeGreaterThan(0.6);
        expect(s.near, `his skull at ${e}`).toBeGreaterThan(0.3);
      }
    });
    // With a blade in him, on the last tick it is all the way through.
    const last = move.steel?.on.filter(k => k[1][0] === 1).at(-1)?.[0] ?? KILL;
    const { head, long } = seen[last - 1];
    if (move === STOMP) {
      // The stomp's foe lies across the picture, on the floor.
      expect(long).toBeGreaterThan(0.25);
    } else {
      // Or, killed otherwise than by his head, folded over it: his body alone tells.
      expect(head).toBeGreaterThan(move.whole ? 0 : 0.35);
    }
  });

  it('meets him with every blow', () => {
    const { mine, his } = bodies(hits);
    for (const t of move.touches) {
      for (const [e, [w]] of t.on) {
        if (w === 1) {
          const [to] = holding(t, e, { o: [0, 0, 0], yaw: 0 }, his[e]);
          expect(dist(mine[e].pos[t.limb + 2], to), `limb ${t.limb} at ${e}`).toBeLessThan(0.05);
        }
      }
    }
  });
});

describe('his skull and the eye', () => {
  afterEach(() => force());
  /**
   * The nearest it may come, metres. Measured over 400 seeds: 0.310 to 0.371 in the kick, 0.404 to 0.456
   * in the stomp; the twist's keys bring it to 0.30 on tick 18, for his head bent into the grab, and
   * the wander of the head and of the eye (LOOSE) makes that 0.289 to 0.315.
   */
  const NEAREST = { kick: 0.3, twist: 0.28, stomp: 0.3, crush: 0.3 };
  it.each(Object.entries(NEAREST))('stay apart in the %s on any of 50 seeds', (name, least) => {
    force(name);
    for (let hits = 0; hits < 50; hits++) {
      const near = framed(hits, KILL - 1).slice(LED.IN[1]);
      expect(Math.min(...near.map(s => s.near)), `seed ${hits}`).toBeGreaterThan(least);
    }
  });
});

describe('the twist', () => {
  /** How far his face is turned off his killer's eye at each tick, degrees, and where it is in the picture, half-heights from its middle. */
  const faced = () => {
    const out: { off: number; up: number; across: number }[] = [];
    force(TWIST.name);
    play((g, _, me) => {
      const his = solve(g.pins()[0][1]!(rest([0, 0, 0], Math.PI)));
      const v = g.view({ at: [me.x, 1.6, me.z], yaw: 0, pitch: 0, roll: 0, fov: 0 });
      const [r, u, f] = basis(v.yaw, v.pitch, v.roll);
      const face = add(his.pos[J.HEAD], turn(his.rot[J.HEAD], [0, SKULL / 2, 0]));
      const d = sub(v.at, face);
      const to = turn(his.rot[J.HEAD], [0, 0, -1]);
      const [h] = lensOf(v.fov);
      const z = -dot(d, f);
      out.push({
        off: (Math.acos(dot(to, d) / Math.hypot(...d)) * 180) / Math.PI,
        up: (-2 * dot(d, u)) / z / h,
        across: (-2 * dot(d, r)) / z / h,
      });
    });
    force();
    return out;
  };

  it('wrenches his face round to his killer by tick 86, at full speed, and holds it there', () => {
    const seen = faced();
    // The back of his head until the wrench.
    for (let e = 56; e <= 78; e++) {
      expect(seen[e].off, `at ${e}`).toBeGreaterThan(120);
    }
    expect(seen[86].off).toBeLessThan(20);
    for (let e = 87; e <= 103; e++) {
      expect(seen[e].off, `at ${e}`).toBeLessThan(25);
      expect(Math.abs(seen[e].up), `height at ${e}`).toBeLessThan(0.4);
      expect(Math.abs(seen[e].across), `side at ${e}`).toBeLessThan(0.4);
    }
    const turns = seen.slice(1).map((s, e) => Math.abs(s.off - seen[e].off));
    expect(Math.max(...turns.slice(79, 86))).toBeGreaterThan(20);
  });
});

describe('whose kill it is', () => {
  const locked = (foe: Partial<PlayerState>, me: Partial<PlayerState> = {}, hunter = false) => {
    const g = createGlory(() => hunter);
    g.frame(
      player({ id: 1, z: 0.85, lock: 60, foe: 2, exec: EXEC.KILLER, ...me }),
      [player({ id: 2, lock: 60, foe: 1, exec: EXEC.VICTIM, ...foe })],
      1 / 60,
    );
    return g;
  };
  it('is any weapon’s over a man alone: a boss’s stays seen from outside', () => {
    expect(locked({}).mine(2)).toBe(true);
    expect(locked({}, { wield: true }).mine(2)).toBe(true);
    expect(locked({ giant: true }, { wield: true }).mine(2)).toBe(false);
    expect(locked({}, { wield: true }, true).mine(2)).toBe(true);
    expect(locked({ giant: true }, { wield: true }, true).mine(2)).toBe(false);
    expect(locked({}, { exec: 0 }).mine(2)).toBe(false);
    expect(locked({ giant: true }).mine(2)).toBe(false);
  });

  it('gives the foe his own body back once he is up again', () => {
    const g = play(() => {});
    expect(g.pins()).toHaveLength(1);
    expect(g.mine(2)).toBe(true);
    g.frame(player({ id: 1 }), [player({ id: 2 })], 1 / 60);
    expect(g.pins()).toEqual([[2]]);
    expect(g.pins()).toEqual([]);
    expect(g.mine(2)).toBe(false);
  });
});
