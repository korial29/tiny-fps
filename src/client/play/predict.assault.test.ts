// The own player predicted in the landing (assault/): walking on his barge's deck from the round's
// start, over its side, then down its ramp once it grounds. The client places the barge from the
// snapshot's round tick, as the host does, with no barge on the wire: both must agree
// exactly (float32). The arena with the landing's places (test/assault.ts) passed explicitly.
import { describe, expect, it } from 'vitest';
import { LEAD_TICKS, RUN_TICKS, bargeSpot } from '../../shared/assault';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { wireAt } from '../../shared/assault/wire';
import { ROLE } from '../../shared/kit';
import { Room } from '../../shared/room';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { KEY } from '../../shared/types';
import type { PlayerState, Snapshot } from '../../shared/types';
import { BEACHHEAD, LANDING, WIRED } from '../../../test/assault';
import { peer } from '../../../test/room';
import { BEACHHEAD as LANDFALL } from '../../shared/beachhead/level';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['hp', 'armor', 'down', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'pitch'] as const;
// The yaw to 1e-9: a snapshot's skips the step's own wrap (norm()), a last bit off, and each input sets it anew.
const pick = (p: PlayerState) => ({
  ...Object.fromEntries(FIELDS.map(f => [f, p[f]])),
  yaw: Math.round(p.yaw * 1e9) / 1e9,
});

/** The round's tick the first barges ground at: LEAD further out than a wave's run. */
const GROUNDED = LEAD_TICKS + RUN_TICKS;

type Steer = (k: number) => { keys: number; yaw: number; pitch: number };
/** All over the deck, jumping, crouching and turning, then up the shore. */
const wander: Steer = k =>
  k < GROUNDED
    ? {
        keys:
          [KEY.FORWARD, KEY.LEFT, 0, KEY.BACK | KEY.CROUCH, KEY.RIGHT][Math.floor(k / 25) % 5] |
          (k === 60 ? KEY.JUMP : 0),
        yaw: Math.sin(k / 20),
        pitch: 0.1,
      }
    : { keys: KEY.FORWARD | (k % 37 === 0 ? KEY.JUMP : 0), yaw: 1.5 * Math.PI, pitch: 0.1 };

/**
 * The own player, red, lands in the first wave: he runs, jumps and turns all along, his inputs `lag`
 * ticks late, for `n` ticks, the barge's run and a second ashore.
 */
const run = (
  lag = 4,
  n = GROUNDED + 60,
  {
    def = BEACHHEAD,
    role = 0,
    steer = wander,
  }: { def?: WorldDef; role?: number; steer?: Steer } = {},
) => {
  const room = new Room({ mode: 'assault', bots: 0 }, def);
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me', role }));
  const me = room['peers'].get(conn)!;
  const pred = createPredictor(room.world);
  room.tick();
  pred.you(me.info.id, me.info.team, role);
  const sent: ArrayBuffer[] = [];
  const predicted: (Record<string, unknown> | undefined)[] = [];
  const host: Record<string, unknown>[] = [];
  let last: Snapshot | undefined;
  let seen = 0;
  // The host has applied an input of his: before it, the client cannot know the tick his first
  // input lands at (the wire's latency), and a body placed from the clock is a lag behind until then.
  let acked = false;
  for (let k = 0; k < n + lag; k++) {
    if (k < n) {
      sent.push(encodeInput(pred.step(steer(k), k * STEP)));
      const own = pred.me(1);
      predicted.push(own && acked ? pick(own) : undefined);
    }
    const j = k - lag;
    if (j >= 0 && j < n) {
      room.receive(conn, sent[j]);
    }
    room.tick();
    if (j >= 0 && j < n) {
      host.push(pick(me.state));
    }
    for (; seen < conn.bins.length; seen++) {
      last = decodeSnapshot(conn.bins[seen])!;
      pred.snapshot(last, k * STEP);
      acked ||= last.players.find(p => p.id === me.info.id)?.ack !== 0xffff;
    }
  }
  const differ = host.flatMap((h, j) =>
    !predicted[j] || JSON.stringify(h) === JSON.stringify(predicted[j]) ? [] : [j],
  );
  return { differ, host, predicted, team: me.info.team, last };
};

/** His slot, about where his barge is at the `k`th step. */
const at = (k: number) => bargeSpot(LANDING.barges[0], 0, k + 5 - LEAD_TICKS);

describe('the own player predicted in the landing', () => {
  it('agrees with the host exactly, walking about his barge, then ashore', () => {
    const { differ, host, predicted, team, last } = run(4, GROUNDED + 120);
    expect(team).toBe(0);
    expect(differ).toEqual([]);
    // Off his slot, and between the bulwarks all the run.
    const off = host
      .slice(0, GROUNDED - 10)
      .map((h, k) => Math.hypot((h.x as number) - at(k).x, (h.z as number) - at(k).z));
    expect(Math.max(...off)).toBeGreaterThan(1);
    expect(Math.max(...off)).toBeLessThan(9);
    // Ashore, past where the barge's bow grounded.
    expect(host.at(-1)!.x).toBeGreaterThan(LANDING.barges[0].to[0] + 1);
    expect(predicted.filter(Boolean).length).toBeGreaterThan(GROUNDED);
    expect(last?.assault).toMatchObject({ round: 1, attack: 0 });
  });

  it.each([
    ['marine', ROLE.MARINE],
    ['ninja', ROLE.NINJA],
    ['xeno', ROLE.XENO],
    ['Hunter', ROLE.HUNTER],
  ])('agrees exactly through the barbed wire and out of it, a %s', (_, role) => {
    // Up the slab from the barge at a sprint into the run at x -32, jumping, dashing and sliding.
    // Off from the grounding; his presses counted on a wave's run, from LEAD_TICKS.
    const steer: Steer = k => {
      const n = k - LEAD_TICKS;
      return {
        keys:
          k < GROUNDED
            ? 0
            : KEY.FORWARD |
              KEY.SPRINT |
              (n % 23 === 0 ? KEY.JUMP : 0) |
              (n % 31 === 0 ? KEY.DASH : 0) |
              (n % 40 > 30 ? KEY.CROUCH : 0),
        yaw: 1.5 * Math.PI + 0.2 * Math.sin(n / 9),
        pitch: 0,
      };
    };
    const wired = build(WIRED);
    for (const lag of [0, 4, 9]) {
      const { differ, host } = run(lag, GROUNDED + 300, { def: WIRED, role, steer });
      const inside = host.filter(h => wireAt(wired, h as { x: number; y: number; z: number }));
      expect(inside.length).toBeGreaterThan(20);
      // Through it and past it.
      expect(host.at(-1)!.x).toBeGreaterThan(-31);
      // The cut's health is the host's alone: the client has it a lag later.
      expect(differ.filter(j => host[j].hp === host[j - lag - 3]?.hp)).toEqual([]);
    }
  });

  it('agrees with the host as he jumps over the side into the sea and swims ashore', () => {
    // At his barge's left side, over it by its rail, then up the beach.
    const steer: Steer = k => ({
      keys: KEY.FORWARD | (k > 60 && k % 14 === 0 ? KEY.JUMP : 0) | (k === 80 ? KEY.DASH : 0),
      yaw: k < 150 ? 0 : 1.5 * Math.PI,
      pitch: 0,
    });
    for (const lag of [0, 4, 9]) {
      const { differ, host } = run(lag, GROUNDED + 120, { def: LANDFALL, steer });
      const water = LANDFALL.water!;
      expect(host.some(h => (h.y as number) < water - 0.5)).toBe(true);
      expect(differ).toEqual([]);
    }
  });

  it('agrees with the host as he is set down off a barge he does not leave', () => {
    for (const lag of [0, 4, 9]) {
      const steer: Steer = () => ({ keys: 0, yaw: 0, pitch: 0 });
      const { differ, host } = run(lag, GROUNDED + 21 * 60, { def: LANDFALL, steer });
      expect(host.at(-1)!.x).toBeGreaterThan(LANDFALL.assault!.barges[0].to[0] + 1);
      expect(differ).toEqual([]);
    }
  });

  it('agrees exactly walking the deck before the first barges’ run, and into it', () => {
    for (const lag of [0, 4, 9]) {
      const { differ, host, predicted } = run(lag, LEAD_TICKS + 60);
      expect(differ).toEqual([]);
      expect(predicted.filter(Boolean).length).toBeGreaterThan(LEAD_TICKS);
      // Off his slot, on the deck still.
      const spot = (k: number) => bargeSpot(LANDING.barges[0], 0, k + 1 - LEAD_TICKS);
      expect(host.some((h, k) => Math.abs((h.x as number) - spot(k).x) > 1)).toBe(true);
      expect(host.every(h => h.y === spot(0).y || (h.y as number) > spot(0).y)).toBe(true);
    }
  });

  it('agrees with no lag and with a long one', () => {
    expect(run(0).differ).toEqual([]);
    expect(run(9).differ).toEqual([]);
  });
});
