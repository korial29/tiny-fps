// The tactics hero over the wire (multiplayer lot 5, 2026-12-21): his page predicts him only while
// he is played by hand (Tab); while his squad's bot plays him the host drives him (Player.driven)
// and the page draws him from the snapshots (follow()). Each Tab in starts the prediction afresh
// from the snapshots, and it then agrees exactly with the host.
import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { ROOFTOPS } from '../../shared/map';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { createMatch } from '../../shared/tactics/match';
import { KEY } from '../../shared/types';
import type { Every, PlayerState, Trait } from '../../shared/types';
import { build } from '../../shared/world';
import type { World } from '../../shared/world';
import { join, roster } from '../../../test/bot';
import type { Peer } from '../../../test/bot';
import { createPredictor } from './predict';
import { STEP } from '../../../test/predict';

const KEPT = [
  'x',
  'y',
  'z',
  'vx',
  'vy',
  'vz',
  'edge',
  'ground',
  'mode',
  'hp',
  'ammo',
  'rifle',
  'rail',
  'inRifle',
  'inRail',
  'rack',
] as const;
const pick = (p: PlayerState) => KEPT.map(k => p[k]);

/** Steps the page's messages and the room's snapshots take each way. */
const LAG = 4;
const N = 320;
/** The steps the page presses Tab at: out of the hero, in, out, in. */
const TABS = [70, 130, 210, 240];
/** Steps after a Tab in before the host's snapshot of it is back: the prediction is exact from there. */
const SETTLE = 2 * LAG + 4;

/** The hero `c` on `room`, played by hand from the start and Tab-switched at TABS, his page `LAG` steps away. */
const race = (room: Room, c: Peer, world: World, each?: (k: number) => void) => {
  const p = room.players().find(q => q.conn === c)!;
  const pred = createPredictor(world, { fog: true });
  // His class and his trait as the roster gives them to his page.
  const own = roster(c).players.find(q => q.id === p.info.id)!;
  const teams = new Map(room.players().map(q => [q.info.id, q.info.team]));
  pred.you(own.id, own.team, own.role, teams, undefined, undefined, false, own.trait);
  const host = new Map<number, unknown[]>();
  const predicted = new Map<number, { k: number; at: unknown[] }>();
  const wire: { at: number; data: string | ArrayBuffer }[] = [];
  const late: { at: number; data: ArrayBuffer }[] = [];
  /** Steps the hero was followed, and his drawn distance then from where the host has him. */
  const gaps: number[] = [];
  let [read, on] = [c.bins.length, true];
  for (let k = 0; k < N + 3 * LAG; k++) {
    if (TABS.includes(k)) {
      on = !on;
      pred.follow(!on);
      wire.push({ at: k + LAG, data: JSON.stringify({ t: 'possess', on }) });
    }
    if (k < N) {
      const i = pred.step(
        {
          keys: KEY.FORWARD | (k % 37 < 2 ? KEY.JUMP : 0) | (k % 50 > 40 ? KEY.LEFT : 0),
          yaw: Math.sin(k / 30) * 0.6,
          pitch: 0,
        },
        k * STEP,
      );
      const now = pred.me(1);
      if (on) {
        wire.push({ at: k + LAG, data: encodeInput(i) });
        if (now) {
          predicted.set(i.seq, { k, at: pick(now) });
        }
      } else if (now) {
        gaps.push(Math.hypot(now.x - p.state.x, now.z - p.state.z));
      }
    }
    while (wire.length && wire[0].at <= k) {
      const was = p.ack;
      room.receive(c, wire.shift()!.data);
      if (p.ack !== was) {
        host.set(p.ack, pick(p.state));
      }
    }
    each?.(k);
    room.tick();
    for (; read < c.bins.length; read++) {
      late.push({ at: k + LAG, data: c.bins[read] });
    }
    while (late.length && late[0].at <= k) {
      const s = decodeSnapshot(late.shift()!.data);
      if (s) {
        pred.snapshot(s, k * STEP);
      }
    }
  }
  // Each seq stepped once the snapshots are back from the last Tab in: exactly the host's.
  const spans = [
    [0, TABS[0]],
    [TABS[1], TABS[2]],
    [TABS[3], N],
  ];
  let compared = 0;
  for (const [seq, { k, at }] of predicted) {
    if (spans.some(([a, b]) => k >= a + SETTLE && k < b) && host.has(seq)) {
      expect(at, `seq ${seq} at step ${k}`).toEqual(host.get(seq));
      compared++;
    }
  }
  return { compared, gaps, moved: host.size };
};

describe('the hero followed while his bot plays him, predicted while possessed', () => {
  it('agrees exactly with the host across Tab off and on (ROOFTOPS)', () => {
    const room = new Room({}, ROOFTOPS);
    // The predictor's world here is a plain one: falls come back at once, as in every mode but capture
    // the flag, whose fall into the void is predict.void.test.ts's.
    room.world.camps = false;
    const c = join(room, 'hero');
    const me = room.players().find(q => q.conn === c)!;
    let t = 0;
    // A stand-in for the tactics layer: Tab sets driven, a bot walks him in circles meanwhile.
    room.tactics = {
      text: (_id, raw) => {
        const m = JSON.parse(raw) as { t: string; on?: boolean };
        if (m.t !== 'possess') {
          return false;
        }
        me.driven = m.on;
        return true;
      },
      drive: () => ({ keys: KEY.FORWARD, yaw: (t++ / 40) % 6, pitch: 0 }),
      seat: () => undefined,
    };
    const r = race(room, c, build(ROOFTOPS));
    expect(t).toBeGreaterThan(60);
    expect(r.compared).toBeGreaterThan(N - TABS[1] - 3 * SETTLE - (TABS[3] - TABS[2]));
    // Followed, he is drawn about where the host has him: a lag and the drawn delay behind.
    expect(Math.max(...r.gaps.slice(SETTLE))).toBeLessThan(3);
  });

  it('fills his gun at a rack once possessed alone, as the host does', () => {
    const room = new Room({}, ROOFTOPS);
    room.world.camps = false;
    const c = join(room, 'hero');
    const me = room.players().find(q => q.conn === c)!;
    room.tactics = {
      text: (_id, raw) => {
        me.driven = (JSON.parse(raw) as { on?: boolean }).on;
        return true;
      },
      // His bot stands him still.
      drive: () => ({ keys: 0, yaw: 0, pitch: 0 }),
      seat: () => undefined,
    };
    const [x, y, z] = ROOFTOPS.teams[me.info.team].rack!;
    const held: number[] = [];
    const taken: number[] = [];
    const r = race(room, c, build(ROOFTOPS), k => {
      // Followed (his Tab out is in): dry, in the rack's circle, where his bot takes nothing.
      if (k === TABS[0] + LAG + 1) {
        Object.assign(me.state, { x, y, z, vx: 0, vy: 0, vz: 0, ammo: 0 });
      }
      if (k > TABS[0] + LAG + 1) {
        (me.driven ? taken : held).push(me.state.ammo);
      }
    });
    expect(held.length).toBeGreaterThan(20);
    // Up to the Tab in: none taken.
    expect(held.slice(0, TABS[1] - TABS[0] - 2 - LAG).every(n => n === 0)).toBe(true);
    expect(Math.max(...taken)).toBeGreaterThan(0);
    expect(r.compared).toBeGreaterThan(N - TABS[1] - 3 * SETTLE - (TABS[3] - TABS[2]));
  });

  it.each<[string, Trait | undefined]>([
    ['his class’s own body', undefined],
    ['a Scout, faster and frailer', { pace: 1.2, health: 0.75 }],
    ['a Heavy, slower and armoured', { pace: 0.85, armor: 3 }],
  ])('agrees exactly on a tactics map, his squad’s bot driving him between: %s', (_, trait) => {
    const player = {
      force: [0],
      kinds: [
        { name: 'Squad', role: 0, size: 3, cost: 60, about: '', ...(trait ? { trait } : {}) },
      ],
    };
    const every: Every = () => () => {};
    const m = createMatch({ enemy: FULL.enemy, player, map: 'highline', seed: 3, side: 0 }, every);
    const c = join(m.room, 'hero');
    m.seat();
    m.start();
    m.tactics.setup(m.human()!.info.id);
    m.room.receive(c, JSON.stringify({ t: 'ready' }));
    expect(m.room.held).toBe(false);
    const { hp, armor = 0 } = m.human()!.state;
    expect([hp, armor]).toEqual([trait?.health ? 6 : 8, 2 + (trait?.armor ?? 0)]);
    // Nobody else up: no shot, no crowd to bump him.
    for (const p of m.room.players()) {
      if (p !== m.human()) {
        Object.assign(p.state, { down: 1e6, y: 200 });
      }
    }
    m.room.receive(c, JSON.stringify({ t: 'possess', on: true }));
    expect(m.human()!.driven).toBe(true);
    const r = race(m.room, c, build(m.def));
    expect(r.compared).toBeGreaterThan(N - TABS[1] - 3 * SETTLE - (TABS[3] - TABS[2]));
    m.destroy();
  });
});
