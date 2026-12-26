// Kazehime's acts (docs/KAZEHIME.md "Her acts in motion"), played as the report plays them: what each has to tell
// red, and when.
import { beforeAll, describe, expect, it } from 'vitest';
import { ACT } from '../../../shared/boss/data';
import { GALE, GUST } from '../../../shared/boss/kaze/data';
import { solvedKaze, strung } from '../../pose/report/goddess';
import { KAZE_MOVES } from '../../pose/report/kaze';
import { load, play, replay } from '../../pose/report/run';
import type { Vec3 } from '../../mesh';
import { CHAINS } from '../data/joints';
import { pointOf } from '../pose';
import type { Point } from '../data/joints';

interface Seen {
  i: number;
  scene: number;
  t: number;
  cast?: { kind: number; t: number; n: number };
  torn: boolean;
  dead: boolean;
  turn: number;
  /** A named point off her feet, ahead -z, in her own frame; the same in the world, off her. */
  at: (n: Point) => Vec3;
  off: (n: Point) => Vec3;
  hem: number;
}
const film = (move: string): Seen[] => {
  const out: Seen[] = [];
  replay({ role: 'kaze', move }, ({ i, p, r }) => {
    const g = r.goddess!;
    const s = solvedKaze(g, p);
    const off = (n: Point): Vec3 => {
      const [x, y, z] = pointOf(s, n);
      return [x - p.x, y - p.y, z - p.z];
    };
    const [sn, cs] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    out.push({
      ...{ i, scene: g.scene, t: g.m.t, cast: g.cast && { ...g.cast } },
      ...{ torn: g.look.torn, dead: g.look.dead, turn: g.deg[0]![1] },
      off,
      at: n => {
        const [x, y, z] = off(n);
        return [x * cs - z * sn, y, x * sn + z * cs];
      },
      hem: Math.min(...CHAINS.panels.flatMap(c => strung(s, c).map(q => q[1]))) - g.floor,
    });
  });
  // Solved at once: her pose is a new one each frame.
  return out;
};
const wide = (f: Seen) => Math.abs(f.at('fanR')[0] - f.at('fanL')[0]);
const tall = (f: Seen) => Math.min(f.at('fanR')[1], f.at('fanL')[1]);

beforeAll(load);

describe("Kazehime's throws", () => {
  it('tells flat blades from upright ones by her outline alone', () => {
    const told = (move: string, kind: number) =>
      film(move).filter(f => f.cast?.kind === kind && f.cast.t > 0.36 && f.cast.t < 0.52);
    for (const move of ['kazecrescents', 'kazecrescentslow']) {
      const flat = told(move, GALE.FLAT);
      const edge = told(move, GALE.EDGE);
      expect(flat.length).toBeGreaterThan(8);
      expect(edge.length).toBeGreaterThan(8);
      // Spread: wider than she is tall, below her eyes; upright: over her head, both fans together.
      expect(Math.min(...flat.map(wide))).toBeGreaterThan(2.4);
      expect(Math.max(...flat.map(tall))).toBeLessThan(2.6);
      expect(Math.max(...edge.map(wide))).toBeLessThan(1.3);
      expect(Math.min(...edge.map(tall))).toBeGreaterThan(3);
    }
  });

  it('strikes as the blade leaves', () => {
    for (const move of ['kazeflat', 'kazeedge', 'kazefeathers']) {
      const f = film(move);
      const n = f.find(o => o.cast)!.cast!.n;
      const one = f.filter(o => o.cast?.n === n && o.cast.t < 1);
      const speed = one.slice(1).map((o, i) => {
        const [a, b] = [o.at('handR'), one[i].at('handR')];
        return [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), o.cast!.t];
      });
      const [, when] = speed.reduce((a, b) => (b[0] > a[0] ? b : a));
      expect(Math.abs(when - 0.7), `${move} at ${when}`).toBeLessThan(0.14);
    }
  });

  it('goes once round in the wheel, and ends as she began', () => {
    const f = film('kazewheel');
    expect(Math.max(...f.map(o => o.turn))).toBeGreaterThan(330);
    expect(Math.abs(f[f.length - 1].turn)).toBeLessThan(40);
    // No jump where she is counted from nought again.
    f.slice(1).forEach((o, i) => {
      const [a, b] = [o.off('handR'), f[i].off('handR')];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), `${o.i}`).toBeLessThan(0.45);
    });
  });
});

it('shows with her fans which way the gust goes, then sends it', () => {
  const f = film('kazegust').filter(o => o.scene === ACT.GUST);
  // As kaze.ts has them: to her left, to her right.
  const ways = [1.2, -1.3];
  const runs = ways.map((_, n) => {
    const from = f.findIndex((o, i) => i >= n * 150 && o.t < 0.02);
    return f.slice(from, from + GUST.wind + GUST.ticks);
  });
  runs.forEach((run, n) => {
    const [x, z] = [-Math.sin(ways[n]), -Math.cos(ways[n])];
    const along = (o: Seen) => {
      const [a, b] = [o.off('fanR'), o.off('fanL')];
      return ((a[0] + b[0]) * x + (a[2] + b[2]) * z) / 2;
    };
    const told = run.filter(o => o.t > 0.6 && o.t < 0.8).map(along);
    const blown = run.filter(o => o.t > 1.3 && o.t < 2.1).map(along);
    expect(Math.max(...told), 'drawn back').toBeLessThan(0.35);
    expect(Math.min(...blown), 'pushed after it').toBeGreaterThan(0.55);
  });
});

describe('Kazehime brought down', () => {
  it('lies on the floor her nine seconds, tries to rise, and lifts her shrines again', () => {
    const f = film('kazefallen');
    const down = f.filter(o => o.scene === ACT.FALLEN && o.t > 1.6 && o.t < 7.5);
    const eyes = down.map(o => o.at('eyes')[1]);
    expect(Math.max(...eyes)).toBeLessThan(1.7);
    expect(Math.max(...eyes) - Math.min(...eyes)).toBeGreaterThan(0.15);
    expect(Math.min(...down.map(o => o.hem))).toBeGreaterThan(-0.06);
    const up = f.filter(o => o.scene === ACT.FIGHT && o.i > 600 && o.t > 1.5 && o.t < 2.1);
    expect(Math.min(...up.map(o => o.at('handR')[1]))).toBeGreaterThan(2.5);
  });

  it('tears at the shock of the change, not before', () => {
    const f = film('kazerise');
    const torn = f.find(o => o.torn)!;
    expect(torn.scene).toBe(ACT.RISE);
    expect(torn.t).toBeCloseTo(1.5, 1);
  });

  it('goes dark once dead, on the floor', () => {
    const last = film('kazedeath').at(-1)!;
    expect(last.dead).toBe(true);
    expect(last.at('eyes')[1]).toBeLessThan(1);
  });
});

it('moves alike from the same words', () => {
  const [a, b] = [film('kazeeye'), film('kazeeye')];
  for (const i of [100, 480, 959]) {
    expect(a[i].off('fanL')).toEqual(b[i].off('fanL'));
  }
});

it.each(Object.keys(KAZE_MOVES))(
  'keeps her joints, her cloth and her fans in place in %s',
  move => {
    const out = play({ role: 'kaze', move }).flatMap(({ i, out }) =>
      out.map(v => `${i} ${v.joint} ${v.dof} ${v.value.toFixed(3)}`),
    );
    expect(out).toEqual([]);
  },
);
