// Each boss executed with each arm, in his killer's eyes and as the others see it (film(), testing.ts).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GLORY_TICKS } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import { noneDowned, downed } from '../../pose/report/downed';
import type { Downed } from '../../pose/report/downed';
import { load } from '../../pose/report/run';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { JOINT as J, RESTS, SKELETON, rest, solve } from '../../rig';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { animate } from '../../soldier/animate';
import { stance } from '../../soldier/stance';
import type { Runner } from '../../soldier/types';
import { createEyes } from '../../xeno/feast/eyes/eyes';
import type { Arm } from '../types';
import { marksOf } from './marks';
import { clearOf, film, inView } from './testing';

const BOSSES: readonly Downed[] = ['jarl', 'dread', 'kaze', 'dictator'];
const ARMS: readonly Arm[] = ['fists', 'katana', 'sabre', 'claws'];
const MOVES: Record<Arm, string> = {
  ...{ fists: 'smite', katana: 'fell', sabre: 'fell', claws: 'rake' },
};
const player = (o: Partial<PlayerState>) =>
  ({
    ...STILL,
    ground: true,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    hp: 50,
    ...o,
  }) as PlayerState;
const far = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));

beforeAll(load);
afterAll(noneDowned);

describe.each(BOSSES)('the execution of the %s', kind => {
  it.each(ARMS)('is in his killer’s eyes with the %s, every limb on him where it says', arm => {
    const shots = film(kind, arm);
    const on = shots.filter(s => s.e > 0 && s.e < 88);
    expect(on.filter(s => !s.led).map(s => s.e)).toEqual([]);
    expect(new Set(on.map(s => s.move?.name))).toEqual(new Set([MOVES[arm]]));
    for (const { e, gaps } of on) {
      for (const [limb, mine, outer] of gaps) {
        expect(mine, `limb ${limb} at ${e}`).toBeLessThan(0.04);
        // The Hunter's own longer bones are not the runner's (testing.ts).
        expect(arm === 'claws' ? 0 : outer, `limb ${limb} at ${e}, outside`).toBeLessThan(0.04);
      }
    }
    // Something of him is touched or run through by the last blow.
    const last = on.find(s => s.e === 86)!;
    expect(last.gaps.length + Number(!!last.blade)).toBeGreaterThan(0);
  });

  it.each(ARMS)('fills the picture and never jumps, with the %s', arm => {
    const shots = film(kind, arm).filter(s => s.e >= 20 && s.e < 100);
    shots.forEach((s, i) => {
      const [x, y, z] = inView(s.view!, s.his.pos[J.CHEST]);
      expect(z, `at ${s.e}`).toBeGreaterThan(0.15);
      expect(z, `at ${s.e}`).toBeLessThan(1.9);
      // A 16:9 picture.
      expect(Math.abs(x), `across at ${s.e}`).toBeLessThan(1.78);
      expect(Math.abs(y), `up at ${s.e}`).toBeLessThan(1.9);
      if (i) {
        expect(far(s.view!.at, shots[i - 1].view!.at), `eye at ${s.e}`).toBeLessThan(0.16);
      }
    });
  });

  it.each(ARMS)(
    'goes down off his killer, and in the picture, after the %s',
    arm => {
      // The view is his own again at 134 (LED.OUT, glory/data.ts).
      film(kind, arm, 134, (s, r) => {
        if (s.e <= 88) {
          return;
        }
        const [near, where] = clearOf(r, s.view!.at);
        expect(near, `to ${where.map(v => v.toFixed(2))} at ${s.e}`).toBeGreaterThan(0.35);
        // Half given back by 120.
        const seen = [J.HEAD, J.CHEST, J.PELVIS].map(j => inView(s.view!, r.s!.pos[j]));
        const shown = seen.some(([x, y, z]) => z > 0 && Math.abs(x) < 1.6 && Math.abs(y) < 0.95);
        expect(s.e > 120 || shown, `seen at ${s.e}`).toBe(true);
      });
    },
    20_000,
  );

  it('is in the xeno’s eyes as it bites him, its claws on his shoulders, his body his own', () => {
    const [me, foe] = [1, 2].map(id =>
      player({ id, lock: 0, foe: 3 - id, yaw: id === 1 ? 0 : Math.PI, ground: true }),
    );
    const act = downed(kind, foe, GLORY_TICKS);
    const book = new Map<number, Runner>();
    // Both drawn: he struggles under it (boss/bite/).
    const looks = new Map([
      [1, { role: ROLE.XENO }],
      [2, { role: ROLE.MARINE }],
    ]);
    const eyes = createEyes(
      undefined,
      id => (id === 1 ? ROLE.XENO : ROLE.MARINE),
      () => marksOf(book.get(2)),
    );
    let was: Vec3 | undefined;
    let drops = 0;
    for (let e = -20; e < GLORY_TICKS + 90; e++) {
      act(e);
      const lock = e >= 0 && e < GLORY_TICKS ? GLORY_TICKS - e : 0;
      me.z = foe.z + 1 + (kind === 'dread' ? 1.1 : 0);
      [me.lock, foe.lock] = [lock, lock];
      animate(book, [foe, me], 1 / 60, undefined, undefined, [], undefined, looks);
      const r = book.get(2)!;
      r.s = stance(r).s;
      const his = marksOf(r)!;
      eyes.frame(me, [foe], 1 / 60);
      eyes.bleed((_, n) => (drops += n));
      expect(eyes.pins()).toEqual([]);
      if (!lock) {
        // Torn off him by 130, and all but its own eye again by 184 (EYES, feast/eyes/data.ts).
        if (eyes.led && e >= 130 && e < 184) {
          const own = { at: [me.x, 1.6, me.z] as Vec3, yaw: 0, pitch: 0, roll: 0, fov: 0 };
          const [near, where] = clearOf(r, eyes.view(own).at);
          expect(near, `to ${where.map(v => v.toFixed(2))} at ${e}`).toBeGreaterThan(0.35);
        }
        continue;
      }
      expect(eyes.led, `at ${e}`).toBe(true);
      const v = eyes.view({ at: [me.x, 1.6, me.z], yaw: 0, pitch: 0, roll: 0, fov: 0 });
      if (e > 20) {
        const [x, y, z] = inView(v, his.pos[J.HEAD]);
        expect(Math.hypot(x, y), `his face at ${e}`).toBeLessThan(0.9);
        expect(z).toBeGreaterThan(0.25);
        expect(far(v.at, was!), `eye at ${e}`).toBeLessThan(0.16);
      }
      if (e > 88 && e < 102) {
        const own = { ...rest([me.x, me.y, me.z], 0), rest: RESTS[SKELETON.XENO] };
        const { pos } = solve(eyes.laid()!.pose(own));
        // His left is at its right.
        expect(far(pos[J.HAND_R], his.pos[J.ARM_L]), `right claws at ${e}`).toBeLessThan(0.2);
        expect(far(pos[J.HAND_L], his.pos[J.ARM_R]), `left claws at ${e}`).toBeLessThan(0.2);
      }
      was = v.at;
    }
    expect(drops).toBeGreaterThan(40);
    expect(eyes.led).toBe(false);
  });
});
