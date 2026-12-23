// @vitest-environment jsdom
// The bunkers' guns on the client (assault/gunpost.ts, issue #961): the prompt of E at a free gun of
// the own side within reach and none elsewhere, the way off shown for a while after mounting, the
// held gun's heat bar, the gun drawn at each pivot, turned to its gunner's look (gun/model.ts), and
// its gunners as drawn round it, their hands on the grips (gun/rider.ts).
import { describe, expect, it } from 'vitest';
import {
  GUN_BACK,
  GUN_DOWN,
  GUN_HEAT,
  GUN_PITCH,
  GUN_REACH,
  GUN_UP,
  GUN_YAW,
} from '../../shared/assault/data';
import { gunSpot } from '../../shared/assault/gun';
import { STRIDE } from '../mesh';
import { NOBODY } from '../../shared/types';
import type { AssaultState, PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { BEACHHEAD, LANDING, NESTED } from '../../../test/assault';
import { OUT_HINT } from '../hud/text';
import { createGunPost } from './gunpost';
import { LEAVE_ACT, MAN_ACT, gunAct } from './hint';
import { gunModel } from './gun/model';
import { EYE_IN, NEAR } from './gun/data';
import { gripsAt, gunEye, gunnerAt, onGun } from './gun/rider';
import { FAR } from './data';
import type { Vec3 } from '../mesh';

const SEAT = LANDING.bunkers[0].gun;

const landing = ({
  fallen = false,
  ...over
}: Partial<AssaultState['bunkers'][number] & AssaultState['guns'][number]> = {}): AssaultState => ({
  round: 1,
  attack: 0,
  t: 100,
  bunkers: LANDING.bunkers.map(() => ({ held: 0, fallen })),
  guns: Array.from({ length: 4 }, () => ({ gunner: NOBODY, heat: 0, hot: false, ...over })),
  lanes: [],
  shells: [],
  locked: true,
  summit: 0,
  first: -1,
  firstFell: 0,
  owed: false,
});

const body = (dx = 0, over: Partial<PlayerState> = {}) =>
  ({
    ...gunSpot(SEAT),
    down: 0,
    id: 1,
    yaw: 0,
    pitch: 0,
    ...over,
    x: gunSpot(SEAT).x + dx,
  }) as PlayerState;

describe('the bunkers’ guns: the prompt', () => {
  it('offers a free gun of his side within reach, and nothing else', () => {
    expect(gunAct(body(), LANDING, landing(), 1)).toBe(MAN_ACT);
    expect(gunAct(body(GUN_REACH + 0.1), LANDING, landing(), 1)).toBe('');
    // An attacker while the bunker holds; the defender once it fell; a gun held; a body down.
    expect(gunAct(body(), LANDING, landing(), 0)).toBe('');
    expect(gunAct(body(), LANDING, landing({ fallen: true }), 0)).toBe(MAN_ACT);
    expect(gunAct(body(), LANDING, landing({ fallen: true }), 1)).toBe('');
    expect(gunAct(body(), LANDING, landing({ gunner: 4 }), 1)).toBe('');
    expect(gunAct(body(0, { down: 30 }), LANDING, landing(), 1)).toBe('');
    // Never for a xeno (the user, 2026-12-22).
    expect(gunAct(body(), LANDING, landing(), 1, true)).toBe('');
  });

  it('shows its reticle on a gun alone, red while overheated, tighter zoomed', () => {
    const screen = document.createElement('div');
    const post = createGunPost(screen, build(BEACHHEAD));
    const reticle = screen.children[1] as HTMLElement;
    expect(reticle.hidden).toBe(true);
    post.heat({ k: 0, heat: 0, hot: false });
    expect(reticle.hidden).toBe(false);
    const ready = reticle.style.color;
    post.heat({ k: 0, heat: GUN_HEAT, hot: true }, 1);
    expect(reticle.style.color).not.toBe(ready);
    expect(reticle.style.transform).toBe('scale(0.75)');
    post.heat(undefined);
    expect(reticle.hidden).toBe(true);
  });

  it('shows the way off for OUT_HINT seconds after mounting, then the heat bar alone', () => {
    const screen = document.createElement('div');
    const post = createGunPost(screen, build(BEACHHEAD));
    const held = { k: 0, heat: 0, hot: false };
    expect(post.act(body(), landing(), 1, held, 1000)).toBe(LEAVE_ACT);
    expect(post.act(body(), landing(), 1, held, 1000 + OUT_HINT * 1000 - 1)).toBe(LEAVE_ACT);
    expect(post.act(body(), landing(), 1, held, 1000 + OUT_HINT * 1000)).toBe('');
    expect(post.act(body(), landing(), 1, undefined, 9000)).toBe(MAN_ACT);
    post.heat({ k: 0, heat: GUN_HEAT / 2, hot: false });
    const bar = screen.children[0] as HTMLElement;
    expect(bar.hidden).toBe(false);
    expect(bar.textContent).toBe('HEAT');
    // The match's own style makes every div a black box as high as the screen (play/shell.ts).
    for (const el of [bar, bar.firstElementChild as HTMLElement]) {
      expect([el.style.height, el.style.background]).toEqual(['auto', 'none']);
    }
    post.heat({ k: 0, heat: GUN_HEAT, hot: true });
    expect(bar.textContent).toBe('OVERHEAT');
    post.heat(undefined);
    expect(bar.hidden).toBe(true);
  });
});

describe('the bunkers’ guns: the model', () => {
  const sizeOf = (m: ReturnType<typeof gunModel>) =>
    m.mount.length +
    m.yoke.length +
    m.cradle.length +
    m.muzzles.length +
    m.emitters.length +
    m.vents.length;

  it('draws both guns near the eye at their pivots, near ones in detail, the held one turned to its gunner', () => {
    const post = createGunPost(document.createElement('div'), build(BEACHHEAD));
    const [far, near] = [gunModel(0), gunModel(2)];
    const at: Vec3 = [SEAT[0], SEAT[1], SEAT[2] + 2];
    const drawn: number[] = [];
    post.draw(drawn, at, [], landing());
    const expected = LANDING.bunkers.reduce((n, { gun: [x, y, z] }) => {
      const d = Math.hypot(x - at[0], y - at[1], z - at[2]);
      return n + (d > FAR ? 0 : sizeOf(d < NEAR ? near : far));
    }, 0);
    expect(drawn.length).toBe(expected);
    expect(drawn.length).toBeGreaterThan(sizeOf(near) - 1);
    const none: number[] = [];
    post.draw(none, [500, 2, 0], [], landing());
    expect(none).toHaveLength(0);
    // The held gun turns its cradle to the gunner's look; its mount on the sill stays.
    const turned: number[] = [];
    post.draw(
      turned,
      at,
      [body(0, { id: 7, yaw: SEAT[3] + 0.6, pitch: 0.2 })],
      landing({ gunner: 7 }),
    );
    const cradle = [
      near.mount.length + near.yoke.length,
      near.mount.length + near.yoke.length + near.cradle.length,
    ];
    expect(turned.slice(...cradle)).not.toEqual(drawn.slice(...cradle));
    expect(turned.slice(0, near.mount.length)).toEqual(drawn.slice(0, near.mount.length));
  });

  it('stands a nest’s gun on a tripod, its feet on the ground, and offers it by its bunker’s side', () => {
    const post = createGunPost(document.createElement('div'), build(NESTED));
    const def = NESTED.assault!;
    const { gun } = def.nests![1];
    const drawn: number[] = [];
    post.draw(drawn, [gun[0] + 1, gun[1], gun[2]], [], landing());
    const ys = drawn.filter((_, i) => i % STRIDE === 1);
    // Its feet sunk a little, for a slope.
    const ground = gun[1] - GUN_UP;
    expect(Math.min(...ys)).toBeLessThan(ground);
    expect(Math.min(...ys)).toBeGreaterThan(ground - 0.1);
    const me = body(0, { ...gunSpot(gun) });
    [me.x, me.z] = [gunSpot(gun).x, gunSpot(gun).z];
    expect(gunAct(me, def, landing(), 1)).toBe(MAN_ACT);
    expect(gunAct(me, def, landing(), 0)).toBe('');
    expect(gunAct(me, def, landing({ fallen: true }), 0)).toBe(MAN_ACT);
    expect(gunAct(me, def, landing(), 1, true)).toBe('');
    const [on] = post.mount([me], landing(), 1, { k: 3, heat: 0, hot: false });
    expect(on.gun).toBe(3);
  });

  it('reddens the muzzles with the heat, the mouth ahead of the back, the rest of the gun as it was', () => {
    const post = createGunPost(document.createElement('div'), build(BEACHHEAD));
    const at: Vec3 = [SEAT[0], SEAT[1], SEAT[2] + 2];
    const { muzzles } = gunModel(2);
    // The first gun drawn is the one at SEAT, its muzzles last.
    const end = sizeOf(gunModel(2));
    const red = (heat: number) => {
      const o: number[] = [];
      post.draw(o, at, [], landing({ heat }));
      const own = o.slice(end - muzzles.length, end);
      const tip = own.filter((_, i) => i % STRIDE === 6);
      return Math.max(...tip);
    };
    const steps = [0, 0.25, 0.5, 0.75, 1].map(h => red(h * GUN_HEAT));
    expect(steps[0]).toBeLessThan(0.3);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(steps[4]).toBeGreaterThan(2);
  });

  it('keeps each level to its budget, the far one under half the near', () => {
    const [far, near] = [gunModel(0), gunModel(2)].map(m => sizeOf(m) / STRIDE);
    // 22,000 before the round barrels (BARREL_SIDES, the user, 2026-12-23: "add polygons").
    expect(near).toBeLessThan(30000);
    expect(far).toBeLessThan(near / 2);
    expect(far).toBeGreaterThan(800);
  });
});

describe('the bunkers’ guns: the gunner as drawn', () => {
  it('puts the gunner round the pivot with the gun’s yaw, empty-handed, and the own one by his prediction', () => {
    const post = createGunPost(document.createElement('div'), build(BEACHHEAD));
    const me = body(0, { id: 3, yaw: SEAT[3] + 0.5, rifled: true });
    const other = body(0, { id: 4 });
    const [a, b] = post.mount([me, other], landing({ gunner: 4 }), 3, {
      k: 0,
      heat: 0,
      hot: false,
    });
    expect(a.gun).toBe(0);
    expect(a.rifled).toBe(false);
    const feet = gunnerAt(SEAT, me.yaw);
    expect([a.x, a.z]).toEqual([feet[0], feet[2]]);
    expect(Math.hypot(a.x - SEAT[0], a.z - SEAT[2])).toBeCloseTo(GUN_BACK, 6);
    // The other gunner is on the snapshot's gun; nobody on a gun is left as he is.
    expect(b.gun).toBe(0);
    const free = post.mount([other], landing(), 3, undefined);
    expect(free[0]).toBe(other);
  });

  it('rides the own eye with the cradle and keeps the grips in an arm’s bent reach', () => {
    const post = createGunPost(document.createElement('div'), build(BEACHHEAD));
    const held = { k: 0, heat: 0, hot: false };
    for (const [dy, p] of [
      [0, 0],
      [GUN_YAW, -GUN_DOWN],
      [-GUN_YAW, GUN_PITCH],
    ]) {
      const yaw = SEAT[3] + dy;
      expect(post.eye(held, yaw, p)).toEqual(gunEye(SEAT, yaw, p));
      // His shoulders as he stands behind the gun, whatever the camera's eye: 0.19 m out, 0.11 m under
      // the pivot, 0.75 m back; the grip 0.25 to 0.62 m off (a man’s shoulder to fist is about 0.65).
      for (const [i, grip] of gripsAt(SEAT, yaw, p).entries()) {
        const shoulder = onGun(SEAT, yaw, 0, [i ? 0.19 : -0.19, -0.11, 0.75]);
        const d = Math.hypot(...[0, 1, 2].map(k => grip[k] - shoulder[k]));
        expect(d).toBeGreaterThan(0.25);
        expect(d).toBeLessThan(0.62);
      }
    }
    expect(post.eye(undefined, 0, 0)).toBeUndefined();
  });

  it('leaves the middle of his view clear: the muzzles low in it, a cheek at each edge', () => {
    // The cradle carries the eye, so one look stands for the whole arc (the user, 2026-12-23).
    for (const lod of [0, 2] as const) {
      const { cradle, emitters, vents } = gunModel(lod);
      const all = [...cradle, ...emitters, ...vents];
      for (const fov of [70, 75]) {
        const up = Math.tan((fov * Math.PI) / 360);
        const across = (up * 16) / 9;
        const [left, right] = [[], []] as number[][];
        const low: number[] = [];
        for (let i = 0; i < all.length; i += STRIDE) {
          const ahead = EYE_IN[2] - all[i + 2];
          // Nothing at the near plane's own distance in the view.
          if (ahead < 0.02) {
            continue;
          }
          const [x, y] = [all[i] / ahead / across, (all[i + 1] - EYE_IN[1]) / ahead];
          if (Math.abs(x) > 1 || Math.abs(y) > up) {
            continue;
          }
          if (Math.abs(x) < 0.55) {
            low.push((Math.atan(-y) * 180) / Math.PI);
          } else {
            (x < 0 ? left : right).push(Math.abs(x));
          }
        }
        expect(Math.min(...low)).toBeGreaterThan(8);
        expect(Math.min(...low)).toBeLessThan(12);
        // Each cheek's inner edge, as the share of the width it takes at its edge of the screen.
        for (const side of [left, right]) {
          const share = (1 - Math.min(...side)) / 2;
          expect(share).toBeGreaterThan(0.12);
          expect(share).toBeLessThan(0.2);
        }
      }
    }
  });
});
