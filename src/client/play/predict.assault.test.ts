// The own player predicted in the landing (assault/): carried by his barge from the round's start,
// his look alone his own, then on his own feet once it grounds. The client places the carried body
// from the snapshot's round tick, as the host does, with no barge on the wire: both must agree
// exactly (float32). The arena with the landing's places (test/assault.ts) passed explicitly.
import { describe, expect, it } from 'vitest';
import { RUN_TICKS, bargeSpot } from '../../shared/assault';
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
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['hp', 'armor', 'down', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'pitch'] as const;
// The yaw to 1e-9: a snapshot's skips the step's own wrap (norm()), a last bit off, and each input sets it anew.
const pick = (p: PlayerState) => ({
  ...Object.fromEntries(FIELDS.map(f => [f, p[f]])),
  yaw: Math.round(p.yaw * 1e9) / 1e9,
});

type Steer = (k: number) => { keys: number; yaw: number; pitch: number };
const wander: Steer = k => ({
  keys: (k % 50 < 30 ? KEY.FORWARD : KEY.LEFT) | (k % 37 === 0 ? KEY.JUMP : 0),
  yaw: 0.3,
  pitch: 0.1,
});

/**
 * The own player, red, lands in the first wave: he runs, jumps and turns all along, his inputs `lag`
 * ticks late, for `n` ticks, the barge's run and a second ashore.
 */
const run = (
  lag = 4,
  n = RUN_TICKS + 60,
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
  /** The round tick the barges are drawn at, each step (Predictor.landing()). */
  const clock: (number | undefined)[] = [];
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
      clock.push(pred.landing(k * STEP));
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
  return { differ, host, predicted, team: me.info.team, last, clock };
};

describe('the own player predicted in the landing', () => {
  it('agrees with the host exactly, carried by his barge, then ashore', () => {
    const { differ, host, predicted, team, last } = run();
    expect(team).toBe(0);
    expect(differ).toEqual([]);
    // Carried: on his slot, the keys ignored; the look his own.
    const k = 100;
    const spot = bargeSpot(LANDING.barges[0], 0, k + 5);
    expect(predicted[k]).toMatchObject({ x: spot.x, y: spot.y, z: spot.z });
    expect(host[k]).toMatchObject({ x: spot.x, z: spot.z });
    // Ashore: his own steps move him off the slot where the barge grounded.
    const end = bargeSpot(LANDING.barges[0], 0, RUN_TICKS);
    expect(host.at(-1)!.x).not.toBe(end.x);
    expect(predicted.filter(Boolean).length).toBeGreaterThan(RUN_TICKS);
    expect(last?.assault).toMatchObject({ round: 1, attack: 0 });
  });

  it('draws his barge on his own clock while it carries him: its slot under his feet', () => {
    const { predicted, clock } = run();
    const k = 100;
    const spot = bargeSpot(LANDING.barges[0], 0, clock[k]!);
    expect(predicted[k]).toMatchObject({ x: spot.x, y: spot.y, z: spot.z });
  });

  it.each([
    ['marine', ROLE.MARINE],
    ['ninja', ROLE.NINJA],
    ['xeno', ROLE.XENO],
    ['Hunter', ROLE.HUNTER],
  ])('agrees exactly through the barbed wire and out of it, a %s', (_, role) => {
    // Up the slab from the barge at a sprint into the run at x -32, jumping, dashing and sliding.
    const steer: Steer = k => ({
      keys:
        KEY.FORWARD |
        KEY.SPRINT |
        (k % 23 === 0 ? KEY.JUMP : 0) |
        (k % 31 === 0 ? KEY.DASH : 0) |
        (k % 40 > 30 ? KEY.CROUCH : 0),
      yaw: 1.5 * Math.PI + 0.2 * Math.sin(k / 9),
      pitch: 0,
    });
    const wired = build(WIRED);
    for (const lag of [0, 4, 9]) {
      const { differ, host } = run(lag, RUN_TICKS + 240, { def: WIRED, role, steer });
      const inside = host.filter(h => wireAt(wired, h as { x: number; y: number; z: number }));
      expect(inside.length).toBeGreaterThan(20);
      // Through it and past it.
      expect(host.at(-1)!.x).toBeGreaterThan(-31);
      // The cut's health is the host's alone: the client has it a lag later.
      expect(differ.filter(j => host[j].hp === host[j - lag - 3]?.hp)).toEqual([]);
    }
  });

  it('agrees with no lag and with a long one', () => {
    expect(run(0).differ).toEqual([]);
    expect(run(9).differ).toEqual([]);
  });
});
