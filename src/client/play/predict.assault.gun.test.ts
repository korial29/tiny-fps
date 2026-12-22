// The own player predicted at a bunker's gun (assault/gun.ts, issue #961): mounted by the host, his
// body held at the gun's place, his look in its arc, the gun's heat to overheat and back, then off it
// with USE. The client replays the gun's heat from the snapshot with his inputs, as the host runs
// them: both must agree exactly (float32). The arena with the landing's places (test/assault.ts).
import { describe, expect, it } from 'vitest';
import { GUN_DOWN, GUN_HEAT, GUN_PITCH, GUN_YAW } from '../../shared/assault/data';
import { gunSpot, gunsOf } from '../../shared/assault/gun';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY, NOBODY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { BEACHHEAD, LANDING, NESTED } from '../../../test/assault';
import { join, peer } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'mode'] as const;
/**
 * The body's fields compared exactly, and its look to 1e-9 rad: me(1) eases the look from the step
 * before (prev + (own - prev) * 1), which can land an ulp off the step's own value.
 */
const pick = (p: PlayerState) => ({
  ...Object.fromEntries(FIELDS.map(f => [f, p[f]])),
  yaw: Math.round(p.yaw * 1e9),
  pitch: Math.round(p.pitch * 1e9),
});
const SEAT = LANDING.bunkers[0].gun;

/** Ticks: the press that mounts, the one that leaves, and the run's end. */
const [ON, OFF, END] = [10, 520, 580];

/** The own input at tick `k`: USE at ON and OFF; between them a sweep past the arc, FIRE held but in short pauses, move keys he cannot use. */
const inputAt = (k: number) => {
  const use = k === ON || k === OFF ? KEY.USE : 0;
  const fire = k > ON && k < OFF && k % 97 > 6 ? KEY.FIRE : 0;
  const move = k % 40 < 20 ? KEY.FORWARD | (k % 33 === 0 ? KEY.JUMP : 0) : KEY.LEFT;
  return {
    keys: use | fire | move,
    yaw: SEAT[3] + 1.4 * Math.sin(k / 30),
    pitch: 0.9 * Math.cos(k / 23),
  };
};

/**
 * The own player, blue, a defender put at the gun's place: he mounts, aims and fires through the
 * overheat, then leaves; his inputs `lag` ticks late. The gun is the `gun`th of `def` (gunsOf()).
 */
const run = (lag = 4, def = BEACHHEAD, gun = 0) => {
  const seat = gunsOf(def.assault!)[gun].gun;
  const room = new Room({ mode: 'assault', bots: 0 }, def);
  join(room, 'red');
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
  const me = room['peers'].get(conn)!;
  room.tick();
  const a = room.ctf.assault!;
  // No shell: on the slab one may fall on the gunner, a blow of the host's no client predicts.
  [a.shots, a.last] = [1, Infinity];
  Object.assign(me.state, gunSpot(seat));
  const pred = createPredictor(room.world);
  pred.you(me.info.id, me.info.team);
  const sent: ArrayBuffer[] = [];
  /** The prediction of each input made while the predictor knew him on the gun, and the host's. */
  const predicted: (Record<string, unknown> | undefined)[] = [];
  const host: Record<string, unknown>[] = [];
  let seen = 0;
  for (let k = 0; k < END + lag; k++) {
    if (k < END) {
      const on = !!pred.gunning();
      sent.push(encodeInput(pred.step(inputAt(k), k * STEP)));
      const own = pred.me(1);
      const g = pred.gunning();
      predicted.push(on && own ? { ...pick(own), heat: g?.heat, hot: g?.hot } : undefined);
    }
    const j = k - lag;
    if (j >= 0 && j < END) {
      room.receive(conn, sent[j]);
    }
    room.tick();
    if (j >= 0 && j < END) {
      const g = a.guns[gun].by === me.info.id ? a.guns[gun] : undefined;
      host.push({ ...pick(me.state), heat: g?.heat, hot: g?.hot });
    }
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  }
  const differ = host.flatMap((h, j) =>
    !predicted[j] || JSON.stringify(h) === JSON.stringify(predicted[j]) ? [] : [j],
  );
  return { differ, host, predicted, team: me.info.team, gunner: a.guns[gun].by };
};

describe('the own player predicted at a bunker’s gun', () => {
  it('agrees with the host exactly: the body at the gun, the arc, the heat, the way off', () => {
    const { differ, host, predicted, team, gunner } = run();
    expect(team).toBe(1);
    expect(differ).toEqual([]);
    // Most of the time on the gun was predicted, the overheat and the cooling among it.
    const on = predicted.filter(Boolean);
    expect(on.length).toBeGreaterThan(OFF - ON - 20);
    expect(on.some(p => p!.hot)).toBe(true);
    expect(host.some(h => h.heat === GUN_HEAT)).toBe(true);
    // Held at the gun: at its place whatever the keys, the look in its arc.
    const at = gunSpot(SEAT);
    expect(host[300]).toMatchObject({ x: at.x, y: at.y, z: at.z });
    for (const p of on) {
      expect(Math.abs((p!.yaw as number) / 1e9 - SEAT[3])).toBeLessThanOrEqual(GUN_YAW + 1e-6);
      expect((p!.pitch as number) / 1e9).toBeLessThanOrEqual(GUN_PITCH + 1e-6);
      expect((p!.pitch as number) / 1e9).toBeGreaterThanOrEqual(-GUN_DOWN - 1e-6);
    }
    // Off with USE: the gun is free and his steps move him again.
    expect(gunner).toBe(NOBODY);
    expect(host.at(-1)!.x).not.toBe(at.x);
  });

  it('agrees at a nest’s gun as at a bunker’s', () => {
    const { differ, host, predicted } = run(4, NESTED, 3);
    expect(differ).toEqual([]);
    expect(predicted.filter(p => p?.hot).length).toBeGreaterThan(0);
    const at = gunSpot(NESTED.assault!.nests![1].gun);
    expect(host[300]).toMatchObject({ x: at.x, y: at.y, z: at.z });
  });

  it('agrees with no lag and with a long one', () => {
    expect(run(0).differ).toEqual([]);
    expect(run(9).differ).toEqual([]);
  });
});
