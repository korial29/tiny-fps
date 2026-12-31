// The landing barge's ride as the own player sees it (tide.ts): the eye goes on evenly and stays
// with the deck, whatever the frame rate and the network's jitter (the user, 2026-12-22: "very jerky
// as it moves forward, in first person"). In real time: the host's ticks, the frames and the wire
// each on their own clock.
import { describe, expect, it } from 'vitest';
import { join } from '../../../test/room';
import { LEAD_TICKS, RUN_TICKS, bargeOff } from '../../shared/assault';
import { LEAD, RUN } from '../../shared/assault/data';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { TICK_HZ } from '../../shared/constants/core';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import { createPredictor } from './predict';

const S = 1000 / TICK_HZ;
const lane = BEACHHEAD.assault!.barges[0];
const SPEED = (lane.to[0] - lane.from[0]) / RUN;
/** Seconds of the run looked at: from the clocks settled to past the grounding, the longer first crossing. */
const [FROM, TO] = [0.7, LEAD + RUN + 1];

/** Frames at `fps` with a one-way delay of `base` plus up to `jitter` ms, `keys` held: the worst steps, in metres. */
const ride = (fps: number, base: number, jitter: number, keys = 0) => {
  let q = 1;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const room = new Room({ mode: 'assault', bots: 0 }, BEACHHEAD);
  const c = join(room, 'me');
  const p = room['peers'].get(c)!;
  const pred = createPredictor(room.world);
  pred.you(p.info.id, p.info.team);
  const [up, down]: [number, ArrayBuffer][][] = [[], []];
  let [sent, tick, acc, last, lu, ld, ready] = [c.bins.length, 0, 0, 0, 0, 0, false];
  let was: { x: number; z: number; hull: number; t: number } | undefined;
  const worst = { eye: 0, deck: 0, hull: 0, back: 0, walk: 0 };
  for (let f = 0; f < TO * fps; f++) {
    const now = 5 + (f * 1000) / fps;
    for (; tick * S <= now; tick++) {
      const at = tick * S;
      while (up[0]?.[0] <= at) {
        room.receive(c, up.shift()![1]);
      }
      room.tick();
      for (; sent < c.bins.length; sent++) {
        ld = Math.max(ld, at + base + jitter * rnd());
        down.push([ld, c.bins[sent]]);
      }
    }
    for (; down[0]?.[0] <= now; ready = true) {
      pred.snapshot(decodeSnapshot(down.shift()![1])!, now);
    }
    const input = { keys, yaw: -Math.PI / 2, pitch: 0 };
    acc += ready ? (now - last) / 1000 : 0;
    last = now;
    for (; acc >= 1 / TICK_HZ; acc -= 1 / TICK_HZ) {
      lu = Math.max(lu, now + base + jitter * rnd());
      up.push([lu, encodeInput(pred.step(input, now))]);
    }
    const eye = ready && pred.view(acc * TICK_HZ, input);
    if (!eye) {
      continue;
    }
    // Ticks into the run: negative while the first barges are still further out.
    const t = pred.landing(now)! - LEAD_TICKS;
    const hull = lane.to[0] + bargeOff(lane, t)[0];
    if (was && f > FROM * fps) {
      const step = t < RUN_TICKS ? SPEED / fps : 0;
      const on = Math.abs(hull - was.hull);
      if (t < RUN_TICKS) {
        worst.eye = Math.max(worst.eye, Math.abs(eye.x - was.x - step));
        worst.hull = Math.max(worst.hull, Math.abs(on - step));
        worst.walk = Math.max(worst.walk, Math.abs(eye.x - was.x - on));
      }
      worst.deck = Math.max(worst.deck, Math.abs(eye.x - was.x - (hull - was.hull)));
      worst.back = Math.max(worst.back, was.hull - hull);
    }
    was = { x: eye.x, z: eye.z, hull, t };
  }
  return worst;
};

const CASES = [60, 97, 120, 144].flatMap(fps =>
  [
    [0, 0],
    [20, 0],
    [60, 0],
    [20, 10],
    [20, 30],
    [20, 60],
  ].map(([base, jitter]) => ({ fps, base, jitter })),
);

describe('the ride in on a barge, at every frame', () => {
  it.each(CASES)(
    'goes evenly with the deck: $fps Hz, $base ms and up to $jitter of jitter',
    ({ fps, base, jitter }) => {
      const w = ride(fps, base, jitter);
      if (process.env.SHOW) {
        console.log(fps, base, jitter, JSON.stringify(w));
      }
      // It was up to 65 cm a frame at 60 ms of jitter, 22 at a steady 20 ms.
      expect(w.eye).toBeLessThan(0.02);
      // Fixed on the deck he stands on, through the grounding too, which never slips back.
      expect(w.deck).toBeLessThan(0.001);
      expect(w.back).toBeLessThan(0.001);
    },
  );

  it('walks on it as evenly: his own way, no more', () => {
    // Up to the closed ramp and against it: a frame of the sprint at most, 9 m/s.
    const w = ride(120, 20, 30, KEY.FORWARD | KEY.SPRINT);
    expect(w.hull).toBeLessThan(0.01);
    expect(w.walk).toBeLessThan(9 / 120);
  });
});
