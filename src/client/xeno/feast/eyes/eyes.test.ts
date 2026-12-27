import { beforeAll, describe, expect, it } from 'vitest';
import { GLORY_DASH, GLORY_TICKS } from '../../../../shared/constants/health';
import { KITS, ROLE } from '../../../../shared/kit';
import { STILL } from '../../../../shared/physics';
import { LIMB } from '../../../../shared/types';
import type { PlayerState } from '../../../../shared/types';
import type { View } from '../../../glory/glory';
import { kit } from '../../../classes/kit';
import { add, basis, dot, mix, sub } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { JOINT as J, RESTS, SKELETON, rest, solve, turn } from '../../../rig';
import { animate } from '../../../soldier/animate';
import { fallen } from '../../../soldier/loose';
import { stance } from '../../../soldier/stance';
import type { Runner } from '../../../soldier/types';
import { DROPS, EYES, SKULL } from './data';
import { createEyes } from './eyes';

const [ME, FOE] = [2, 5];
const DT = 1 / 60;
const DEG = 180 / Math.PI;
const own = (me: PlayerState): View => ({
  at: [me.x, 1.6, me.z],
  yaw: 0,
  pitch: 0,
  roll: 0,
  fov: 0,
});
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The two, `e` ticks into the lock (before it under 0), the `hits`th kill. */
const pair = (e: number, foe: Partial<PlayerState> = {}, hits = 0): [PlayerState, PlayerState] => {
  const on = e >= 0 && e < GLORY_TICKS;
  const z = 1 + 1.1 * (1 - Math.min(Math.max(e / GLORY_DASH, 0), 1));
  const lock = on ? GLORY_TICKS - e : 0;
  const base = {
    ...STILL,
    ...{ ground: true, hp: 50, yaw: 0, pitch: 0, hits },
  } as unknown as PlayerState;
  return [
    { ...base, id: ME, x: 0, y: 0, z, lock, foe: FOE },
    {
      ...base,
      ...{ id: FOE, x: 0, y: 0, z: 0, yaw: Math.PI, lock, foe: ME },
      ...(e >= GLORY_TICKS ? { hp: 0, down: 400, lost: LIMB.EATEN } : {}),
      ...foe,
    },
  ];
};

const roleOf =
  (role: number = ROLE.MARINE) =>
  (id: number) =>
    id === ME ? ROLE.XENO : role;

interface Shown {
  e: number;
  v: View;
  /** The prey's joints as drawn, the middle of his head, and the size of him. */
  pos: Vec3[];
  skull: Vec3;
  rot: NonNullable<Runner['s']>['rot'];
  size: number;
  /** His gun, out of his hand. */
  gun?: Vec3;
  body?: ReturnType<typeof solve>;
}

/** A whole kill of a `role` as its killer sees it, its prey posed apart as the renderer does. */
const kill = (role: number, hits = 0): Shown[] => {
  const eyes = createEyes(undefined, roleOf(role));
  const book = new Map<number, Runner>();
  const looks = new Map([ME, FOE].map(id => [id, { role: roleOf(role)(id) }]));
  const size = KITS[role].size ?? 1;
  const out: Shown[] = [];
  for (let e = 0; e < GLORY_TICKS + 90; e++) {
    const [me, foe] = pair(e, {}, hits);
    eyes.frame(me, [foe], DT);
    if (!eyes.led) {
      break;
    }
    animate(book, [foe, me], DT, undefined, undefined, [], undefined, looks);
    for (const [id, pose, curls] of eyes.pins()) {
      [book.get(id)!.pin, book.get(id)!.pinned] = [pose, curls];
    }
    [FOE, ME].forEach(id => (book.get(id)!.s = stance(book.get(id)!).s));
    const r = book.get(FOE)!;
    const { rot } = r.s!;
    const pos =
      role === ROLE.HUNTER
        ? kit.hunter.hunterPose(r.s!.pos, rot, [foe.x, foe.y, foe.z], r.drawn!.yaw)
        : r.s!.pos;
    const laid = eyes.laid();
    out.push({
      ...{ e, v: eyes.view(own(me)), pos, rot, size },
      gun: r.loose && fallen(r.s!, r.loose, 0).pos[J.HAND_R],
      skull: add(pos[J.HEAD], turn(rot[J.HEAD], SKULL.map(x => x * size) as Vec3)),
      body: laid && solve(laid.pose({ ...rest([me.x, 0, me.z], 0), rest: RESTS[SKELETON.XENO] })),
    });
  }
  return out;
};

const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How far `p` is from the segment `a` to `b`. */
const off = (p: Vec3, a: Vec3, b: Vec3) => {
  const d = sub(b, a);
  return far(p, mix(a, b, Math.max(0, Math.min(1, dot(sub(p, a), d) / dot(d, d)))));
};
/** Where `p` is in a 16:9 picture of 70 degrees, each way from -1 to 1. */
const seen = (v: View, p: Vec3): [number, number, number] => {
  const [r, u, f] = basis(v.yaw, v.pitch, v.roll);
  const d = sub(p, v.at);
  const t = Math.tan((70 + v.fov) / 2 / DEG) * dot(d, f);
  return [dot(d, r) / (t * (16 / 9)), dot(d, u) / t, dot(d, f)];
};
/** The top and the chin of his head, and its two sides, in the picture. */
const head = ({ v, skull, rot, size }: Shown) =>
  (
    [
      [0, 0.13, 0],
      [0, -0.12, -0.04],
      [-0.08, 0, 0],
      [0.08, 0, 0],
    ] as Vec3[]
  ).map(p => seen(v, add(skull, turn(rot[J.HEAD], p.map(x => x * size) as Vec3))));

const PREYS = [
  ['marine', ROLE.MARINE],
  ['ninja', ROLE.NINJA],
  ['Hunter', ROLE.HUNTER],
] as const;

describe.each(PREYS)('the xeno’s eyes over a %s', (_, role) => {
  let kills: Shown[][] = [];
  beforeAll(() => {
    kills = [0, 1, 2].map(hits => kill(role, hits));
  });

  it('never go into his head or his neck: the near plane stays out of them', () => {
    for (const x of kills.flat().filter(x => x.e < GLORY_TICKS)) {
      expect(far(x.v.at, x.skull), `head at ${x.e}`).toBeGreaterThan(0.29 * x.size);
      expect(off(x.v.at, x.pos[J.NECK], x.pos[J.HEAD]), `neck at ${x.e}`).toBeGreaterThan(0.25);
    }
  });

  it('keep the whole of his head in the picture through the struggle, a third to a half of its height', () => {
    for (const x of kills.flat().filter(x => x.e >= 30 && x.e < 112)) {
      for (const [a, b, ahead] of head(x)) {
        expect(ahead).toBeGreaterThan(0.1);
        expect(Math.abs(a), `across at ${x.e}`).toBeLessThan(1);
        expect(Math.abs(b), `up at ${x.e}`).toBeLessThan(1);
      }
    }
    for (const k of kills) {
      const tall = k
        .filter(x => x.e >= 36 && x.e < 100)
        .map(
          x => (0.28 * x.size) / (2 * Math.tan((70 + x.v.fov) / 2 / DEG) * far(x.v.at, x.skull)),
        );
      const mean = tall.reduce((a, b) => a + b, 0) / tall.length;
      expect(mean).toBeGreaterThan(0.33);
      expect(mean).toBeLessThan(0.5);
    }
  });

  it('turn no more than 5 degrees a frame out of the strike, and roll no more than 8', () => {
    for (const k of kills) {
      k.forEach(({ e, v }, i) => {
        expect(Math.abs(v.roll) * DEG, `roll at ${e}`).toBeLessThan(8);
        if (i && !(e >= 110 && e <= 122)) {
          const was = basis(k[i - 1].v.yaw, k[i - 1].v.pitch)[2];
          const cos = dot(was, basis(v.yaw, v.pitch)[2]);
          expect(Math.acos(Math.min(cos, 1)) * DEG, `turn at ${e}`).toBeLessThan(5);
        }
      });
    }
  });

  it('see his face clear of his arms and his gun, which he lets go of', () => {
    for (const x of kills.flat().filter(x => x.e >= 30 && x.e <= 118)) {
      expect(x.gun, `gun at ${x.e}`).toBeDefined();
      const f = sub(x.skull, x.v.at);
      const [ahead, thick] = [Math.hypot(...f), 0.055 * x.size];
      const clear = (p: Vec3, r: number, what: string) => {
        const t = dot(sub(p, x.v.at), f) / (ahead * ahead);
        if (t > 0 && t < 1) {
          const across = far(p, add(x.v.at, mix([0, 0, 0], f, t)));
          expect(across, `${what} at ${x.e}`).toBeGreaterThan(0.12 * x.size * t + r);
        }
      };
      for (const arm of [J.ARM_L, J.ARM_R]) {
        for (let i = 0; i <= 4; i++) {
          clear(mix(x.pos[arm], x.pos[arm + 1], i / 4), thick, `upper arm ${arm}`);
          clear(mix(x.pos[arm + 1], x.pos[arm + 2], i / 4), thick, `forearm ${arm}`);
        }
      }
      clear(x.gun!, 0.15, 'gun');
    }
  });

  it('hold him by the shoulders, both hands in the picture', () => {
    for (const x of kills.flat().filter(x => (x.e >= 38 && x.e < 56) || (x.e >= 90 && x.e < 104))) {
      for (const [hand, his] of [
        [J.HAND_L, J.ARM_R],
        [J.HAND_R, J.ARM_L],
      ]) {
        const at = x.body!.pos[hand];
        expect(far(at, x.pos[his]), `hand ${hand} at ${x.e}`).toBeLessThan(0.24);
        // The wrist: its claws are ahead of it, further in.
        const [a, b, ahead] = seen(x.v, at);
        expect(ahead).toBeGreaterThan(0.15);
        expect(Math.max(Math.abs(a), Math.abs(b)), `hand ${hand} at ${x.e}`).toBeLessThan(1.2);
      }
    }
  });
});

describe('the xeno’s eyes', () => {
  it('go back to his aim soon after the kill, smoothly', () => {
    const eyes = createEyes(undefined, roleOf());
    let last: View | undefined;
    let over = 0;
    for (let e = -10; e < GLORY_TICKS + 120; e++) {
      const [me, foe] = pair(e);
      eyes.frame(me, [foe], DT);
      if (e < 0) {
        expect(eyes.led).toBe(false);
        continue;
      }
      const v = eyes.view(own(me));
      if (last) {
        expect(far(v.at, last.at), `eye at ${e}`).toBeLessThan(0.13);
        expect(Math.abs(turned(v.yaw - last.yaw))).toBeLessThan(0.1);
      }
      last = v;
      over = eyes.led ? e : over;
      expect(eyes.mine(FOE)).toBe(true);
    }
    expect((over - GLORY_TICKS) / 60).toBeLessThan(1.25);
    expect((over - GLORY_TICKS) / 60).toBeGreaterThan(0.9);
    expect(eyes.laid()).toBeUndefined();
    const [me] = pair(300);
    const mine = own(me);
    expect(eyes.view(mine)).toBe(mine);
  });

  it('throw his blood at the lens as his head goes, none before the bite', () => {
    const eyes = createEyes(undefined, roleOf());
    const drops: [number, number][] = [];
    for (let e = 0; e < GLORY_TICKS + 60; e++) {
      const [me, foe] = pair(e);
      eyes.frame(me, [foe], DT);
      eyes.bleed((_, n, __, ___, near) => {
        expect(near).toBeGreaterThan(0.1);
        drops.push([e, n]);
      });
    }
    const sum = (a: number, b: number) =>
      drops.filter(([e]) => e >= a && e < b).reduce((n, d) => n + d[1], 0);
    expect(sum(0, 112)).toBe(0);
    expect(sum(112, GLORY_TICKS)).toBeGreaterThan(5);
    expect(sum(GLORY_TICKS, GLORY_TICKS + 6)).toBeGreaterThan(60);
  });

  it('leave a boss, another xeno and a lock with a blade to the views they have', () => {
    for (const [role, foe, me] of [
      [ROLE.MARINE, { giant: {} }, {}],
      [ROLE.XENO, {}, {}],
      [ROLE.MARINE, {}, { wield: true }],
    ] as const) {
      const eyes = createEyes(undefined, roleOf(role));
      const [a, b] = pair(30, foe as Partial<PlayerState>);
      eyes.frame({ ...a, ...me }, [b], DT);
      expect(eyes.led).toBe(false);
      expect(eyes.mine(FOE)).toBe(false);
    }
  });

  it('hold his body from the drop of his gun, and give it back once he is up again', () => {
    const eyes = createEyes(undefined, roleOf());
    for (let e = 0; e < GLORY_TICKS + 200; e++) {
      const [me, foe] = pair(e);
      eyes.frame(me, [foe], DT);
      const pins = eyes.pins();
      expect(pins.length, `at ${e}`).toBe(+(e >= DROPS));
      expect(pins.every(p => p[1])).toBe(true);
    }
    const [me, foe] = pair(-1);
    eyes.frame(me, [foe], DT);
    expect(eyes.pins()).toEqual([[FOE]]);
    eyes.frame(me, [foe], DT);
    expect(eyes.pins()).toEqual([]);
  });

  it('give him his view back at once when it lets go of him', () => {
    const eyes = createEyes(undefined, roleOf());
    for (let e = 0; e < 40; e++) {
      const [me, foe] = pair(e);
      eyes.frame(me, [foe], DT);
    }
    for (let t = 0; t < EYES.CUT + 2 * DT; t += DT) {
      const [me, foe] = pair(-1);
      eyes.frame(me, [foe], DT);
    }
    expect(eyes.led).toBe(false);
  });
});
