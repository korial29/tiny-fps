// How a guard bears his halberd, as drawn: what each attack reaches as it strikes, no jump from one frame to the next
// whatever breaks it off, joints a man has, and the halberd by him once he is down.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DOWN_TICKS } from '../../shared/constants/guns';
import { BLAST, SCENE_TICKS } from '../../shared/caves/data';
import { ATTACK } from '../../shared/halberd';
import { ATTACKS } from '../../shared/halberd/data';
import { STILL } from '../../shared/physics';
import { TICK_HZ } from '../../shared/constants/core';
import type { PlayerState } from '../../shared/types';
import { KIN } from '../caves/cast/host';
import { threaten } from '../caves/cast/threat';
import { loadCavesKit } from '../caves/kit';
import type { Vec3 } from '../mesh';
import { add, mix, sub } from '../mesh';
import { HUMAN } from '../pose/report/data';
import { FROM, GUARD_MOVES } from '../pose/report/guard';
import { anatomy } from '../pose/report/limits';
import { load, replay } from '../pose/report/run';
import { yard } from '../pose/report/yard';
import { JOINT as J, turn } from '../rig';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import { stance } from '../soldier/stance';
import type { Runner } from '../soldier/types';
import { castKin } from '../survival/crawler/kin';
import { STAND } from './data/carry';
import { HALBERD } from './data/halberd';
import { lies } from './drop';
import { flat } from './keys';
import { setGuards } from './state';

const DT = 1 / 60;
const TIP = HALBERD.point.at(-1)![0];
/** The blade's furthest out, and how far up. */
const EDGE = HALBERD.edge[4];
/** Where the point and the edge of the halberd of `r` are, ahead of him and to his right. */
const reached = (r: Runner): { point: Vec3; edge: Vec3 } => {
  const { at, q } = r.bearing!;
  const { x, y, z, yaw } = r.p;
  const own = (v: Vec3): Vec3 =>
    turn([0, -Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], sub(v, [x, y, z]));
  return {
    point: own(add(at, turn(q, [0, TIP, 0]))),
    edge: own(add(at, turn(q, [EDGE[0], EDGE[1], 0]))),
  };
};
/** The furthest any joint goes from one skeleton to the next. */
const moved = (a: Vec3[], b: Vec3[]) => Math.max(...a.map((p, j) => Math.hypot(...sub(p, b[j]))));

beforeAll(async () => {
  await load();
  await loadCavesKit();
}, 60000);

describe("a guard's halberd as drawn", () => {
  it('has its point on his man as the thrust strikes', () => {
    replay({ role: 'guard', move: 'polethrust' }, ({ i, r }) => {
      if (i === FROM + ATTACKS[ATTACK.THRUST].strike) {
        const [x, y, z] = reached(r).point;
        expect(-z).toBeGreaterThan(2.7);
        expect(Math.abs(x)).toBeLessThan(0.15);
        expect(y).toBeGreaterThan(0.6);
        expect(y).toBeLessThan(1.6);
      }
    });
  });

  it('comes round from wide on his right to wide on his left, across him as the swing strikes', () => {
    const { strike } = ATTACKS[ATTACK.SWING];
    const round: number[] = [];
    let far = 0;
    replay({ role: 'guard', move: 'poleswing' }, ({ i, r }) => {
      const [x, , z] = reached(r).point;
      round[i - FROM] = (Math.atan2(x, -z) * 180) / Math.PI;
      if (Math.abs(i - FROM - strike) < 9) {
        far = Math.max(far, Math.hypot(x, z));
      }
    });
    expect(round[Math.round(0.6 * strike)]).toBeGreaterThan(75);
    expect(Math.abs(round[strike])).toBeLessThan(25);
    expect(round[strike + 9]).toBeLessThan(-45);
    expect(far).toBeGreaterThan(2.3);
  });

  it.each(Object.keys(GUARD_MOVES))('goes on from where it was, frame after frame: %s', move => {
    let last: Vec3[] | undefined;
    let most = 0;
    replay({ role: 'guard', move }, ({ i, r, s, p }) => {
      const at: Vec3 = [p.x, p.y, p.z];
      const now = [...s.pos, r.bearing!.at].map(v => sub(v, at));
      most = last && i > 2 ? Math.max(most, moved(now, last)) : 0;
      last = now;
    });
    // The hands at the height of a thrust go some 20 m a second, its butt a little more.
    expect(most).toBeLessThan(0.4);
  });
});

describe('the guards bar his way', () => {
  afterAll(() => castKin([]));

  it('from rest, within what a man can do, and end on guard as the fight takes them on', () => {
    castKin(KIN);
    const book = new Map<number, Runner>();
    const last = new Map<number, Vec3[]>();
    const bad = new Set<string>();
    const n = Math.round(((SCENE_TICKS.threat - BLAST) / TICK_HZ) * 60);
    let most = 0;
    let low = 0;
    for (let i = 0; i <= n; i++) {
      for (const p of threaten(book, i * DT, DT)) {
        const r = book.get(p.id)!;
        const { s } = stance(r);
        const now = s.pos.map(v => sub(v, [p.x, p.y, p.z]));
        most = i > 2 ? Math.max(most, moved(now, last.get(p.id)!)) : 0;
        last.set(p.id, now);
        for (const v of anatomy(s, HUMAN)) {
          bad.add(`${v.joint} ${v.dof}`);
        }
        low = Math.max(low, i > 200 ? 1.6 - reached(r).point[1] : 0);
      }
    }
    expect(most).toBeLessThan(0.3);
    expect([...bad]).toEqual([]);
    // Their points come down on him; then all three are on guard.
    expect(low).toBeGreaterThan(0.3);
    const stood = flat(STAND);
    for (const r of book.values()) {
      r.bearing!.v.forEach((v, j) => expect(Math.abs(v - stood[j])).toBeLessThan(j < 3 ? 0.06 : 9));
    }
  }, 60000);
});

describe('the halberd of a guard who goes down', () => {
  beforeAll(() => setGuards([1]));
  afterAll(() => setGuards());

  it.each([0, 0.9, 2.4])('falls from his hands and lies flat by him, facing %s', yaw => {
    const book = new Map<number, Runner>();
    const looks = new Map([[1, { role: 0, body: 0 }]]);
    const up: PlayerState = {
      ...STILL,
      ...{ id: 1, x: 0, y: 0, z: 40, vy: 0, yaw, pitch: 0, ground: true, ammo: -1 },
      ...{ blade: true, wield: true, halberd: true, hp: 100 },
    };
    const frame = (p: PlayerState) => {
      animate(book, [p], DT, yard, undefined, [], undefined, looks);
      const r = book.get(1)!;
      soldier([], r, [1, 1, 1], 1, false, true);
      return r;
    };
    for (let i = 0; i < 40; i++) {
      frame(up);
    }
    let was = book.get(1)!.bearing!.at;
    for (let i = 0; i < 150; i++) {
      const r = frame({ ...up, down: DOWN_TICKS - i, hp: 0, wield: false });
      const [at] = lies(r.bearing!.loose!, 0);
      expect(Math.hypot(...sub(at, was)), `frame ${i}`).toBeLessThan(0.2);
      was = at;
    }
    const r = book.get(1)!;
    const [at, q] = lies(r.bearing!.loose!, 0);
    const tip = add(at, turn(q, [0, TIP, 0]));
    for (const [x, y, z] of [at, tip, add(at, turn(q, [EDGE[0], EDGE[1], 0]))]) {
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(0.08);
      expect(Math.hypot(x - up.x, z - up.z)).toBeLessThan(2.8);
    }
    // Clear of his trunk.
    const trunk = [J.PELVIS, J.CHEST].map(j => r.s!.pos[j]);
    for (let k = 0; k <= 10; k++) {
      const c = mix(at, tip, k / 10);
      trunk.forEach(t => expect(Math.hypot(c[0] - t[0], c[2] - t[2])).toBeGreaterThan(0.15));
    }
    // In his hands again as he comes back.
    expect(frame({ ...up }).bearing!.loose).toBeUndefined();
  });
});
