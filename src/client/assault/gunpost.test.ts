// @vitest-environment jsdom
// The bunkers' guns on the client (assault/gunpost.ts, issue #961): the prompt of E at a free gun of
// the own side within reach and none elsewhere, the way off shown for a while after mounting, the
// held gun's heat bar, and the placeholder drawn at each pivot, turned to its gunner's look.
import { describe, expect, it } from 'vitest';
import { GUN_HEAT, GUN_REACH } from '../../shared/assault/data';
import { gunSpot } from '../../shared/assault/gun';
import { STRIDE } from '../mesh';
import { NOBODY } from '../../shared/types';
import type { AssaultState, PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { BEACHHEAD, LANDING } from '../../../test/assault';
import { OUT_HINT } from '../hud/text';
import { createGunPost } from './gunpost';
import { LEAVE_ACT, MAN_ACT, gunAct } from './hint';
import { gunModel } from './model';

const SEAT = LANDING.bunkers[0].gun;

const landing = (over: Partial<AssaultState['bunkers'][number]> = {}): AssaultState => ({
  round: 1,
  attack: 0,
  t: 100,
  bunkers: LANDING.bunkers.map(() => ({
    held: 0,
    fallen: false,
    gunner: NOBODY,
    heat: 0,
    hot: false,
    ...over,
  })),
  locked: true,
  summit: 0,
  first: -1,
  firstFell: 0,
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
    const bar = screen.lastElementChild as HTMLElement;
    expect(bar.hidden).toBe(false);
    expect(bar.textContent).toBe('HEAT');
    post.heat({ k: 0, heat: GUN_HEAT, hot: true });
    expect(bar.textContent).toBe('OVERHEAT');
    post.heat(undefined);
    expect(bar.hidden).toBe(true);
  });
});

describe('the bunkers’ guns: the placeholder', () => {
  it('draws both guns near the eye at their pivots, the held one turned to its gunner', () => {
    const post = createGunPost(document.createElement('div'), build(BEACHHEAD));
    const { base, head, emitters } = gunModel();
    const one = base.length + head.length + emitters.length;
    const near: number[] = [];
    post.draw(near, [0, 2, 0], [], landing());
    expect(near.length).toBe(2 * one);
    const far: number[] = [];
    post.draw(far, [500, 2, 0], [], landing());
    expect(far).toHaveLength(0);
    // The held gun turns its barrels to the gunner's look: the first gun's head moves.
    const turned: number[] = [];
    post.draw(
      turned,
      [0, 2, 0],
      [body(0, { id: 7, yaw: SEAT[3] + 0.6, pitch: 0.2 })],
      landing({ gunner: 7 }),
    );
    const span = [base.length, base.length + head.length];
    expect(turned.slice(...span)).not.toEqual(near.slice(...span));
    expect(turned.slice(0, 3)).toEqual(near.slice(0, 3));
  });

  it('keeps the placeholder to a few thousand vertices a gun', () => {
    const { base, head, emitters } = gunModel();
    const n = (base.length + head.length + emitters.length) / STRIDE;
    expect(n).toBeGreaterThan(500);
    expect(n).toBeLessThan(4000);
  });
});
