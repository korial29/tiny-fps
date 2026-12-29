import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ATTACK } from '../../shared/halberd';
import { ATTACKS } from '../../shared/halberd/data';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { loadCavesKit } from '../caves/kit';
import { guardAt } from '../caves/cast/threat';
import { dot, sub } from '../mesh';
import { load } from '../pose/report/run';
import { JOINT as J, turn } from '../rig';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { attackOn } from './attack';
import type { Attack } from './attack';
import { inHand } from './halberd';
import { setGuards } from './state';

const DT = 1 / 60;
const guard = (over: Partial<PlayerState> = {}): PlayerState => ({
  ...STILL,
  ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: -1 },
  ...{ blade: true, wield: true, halberd: true },
  ...over,
});

beforeAll(async () => {
  await load();
  await loadCavesKit();
  setGuards([1]);
}, 60000);
afterAll(() => setGuards());

describe("a guard's attack as drawn", () => {
  it.each([
    ['thrust', ATTACK.THRUST],
    ['swing', ATTACK.SWING],
  ] as const)(
    'goes smoothly from 0 to 1 between snapshots, and strikes when it does: the %s',
    (kind, cut) => {
      const { ticks, strike } = ATTACKS[cut];
      let a: Attack | undefined;
      const seen: number[] = [];
      for (let k = 0; k < ticks; k++) {
        // The snapshots come every second tick.
        a = attackOn(a, guard({ cut, swing: ticks - (k - (k % 2)) }), DT);
        expect(a).toMatchObject({ kind, strike: strike / ticks });
        seen.push(a!.at);
      }
      for (let k = 1; k < seen.length; k++) {
        expect(seen[k] - seen[k - 1]).toBeCloseTo(1 / ticks, 5);
      }
      expect(seen[strike]).toBeCloseTo(strike / ticks, 5);
      expect(attackOn(a, guard({ cut }), DT)).toBeUndefined();
      expect(attackOn(a, guard({ cut, swing: 9, down: 60, wield: false }), DT)).toBeUndefined();
    },
  );

  it('keeps both hands on the shaft all along, and is no cut of the katana', () => {
    const book = new Map<number, Runner>();
    const looks = new Map([[1, { role: 0 }]]);
    const frame = (over: Partial<PlayerState> = {}) =>
      animate(book, [guard(over)], DT, undefined, undefined, [], new Map(), looks);
    // The frame he comes in makes his runner alone.
    frame();
    const far: number[] = [];
    for (const cut of [ATTACK.THRUST, ATTACK.SWING]) {
      for (let n = ATTACKS[cut].ticks; n >= 0; n--) {
        frame({ cut, swing: n });
        const r = book.get(1)!;
        const out: number[] = [];
        soldier(out, r, [1, 1, 1], 3, false, true);
        expect(out.every(Number.isFinite)).toBe(true);
        expect([r.prog, !!r.pole], `tick ${n} of ${cut}`).toEqual([-1, n > 0]);
        // How far the right hand is from the shaft's line, which goes with the left.
        const [at, q] = inHand(2, r.s!.pos[J.HAND_L], r.s!.rot[J.HAND_L]);
        const up = turn(q, [0, 1, 0]);
        const w = sub(r.s!.pos[J.HAND_R], at);
        const along = dot(w, up);
        far.push(Math.sqrt(Math.max(dot(w, w) - along * along, 0)));
      }
    }
    // A wrist is some 9 cm off what the fist holds.
    expect(Math.max(...far)).toBeLessThan(0.13);
  }, 60000);

  it('is in the hands of the guards of the cinematic too', () => {
    expect(guardAt(0, 1)).toMatchObject({ wield: true, halberd: true, rifled: false, ammo: -1 });
  });
});
