import { afterEach, describe, expect, it } from 'vitest';
import { box, land } from '../../../../test/slope';
import { GLORY_TICKS } from '../../../shared/constants/health';
import { STILL } from '../../../shared/physics';
import { KIND } from '../../../shared/survival/crawler/data';
import type { PlayerInfo, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { setKin } from '../../survival/crawler/kin';
import type { Kill } from '../killcam';
import { CLOSE, WIDE } from './data';
import { createDeathCam } from './death';

const DT = 1 / 60;
const LEECH = 5;
const at = (id: number, o: Partial<PlayerState> = {}) =>
  ({ ...STILL, id, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, ...o }) as PlayerState;
const crawler = () => setKin([{ id: LEECH, kind: KIND.CRAWLER } as PlayerInfo]);
const zombie = () => setKin([{ id: LEECH, kind: KIND.ZOMBIE, of: 1 } as PlayerInfo]);
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const HEAD: Vec3 = [0, 1.6, 0];
const BODY: Vec3 = [0.4, 0.2, 0];
const LAIR: Vec3 = [60, 0, -190];

/** A death told frame by frame: the latch, then lying; every shot kept. */
const story = (world: World = land()) => {
  const cam = createDeathCam(world);
  const shots: Kill[] = [];
  const middles = new Map<number, Vec3>([[1, BODY]]);
  const frames = (n: number, me: PlayerState, others: PlayerState[]) => {
    for (let i = 0; i < n; i++) {
      const s = cam.frame(me, others, { head: () => HEAD, middle: id => middles.get(id) }, DT);
      if (s) {
        shots.push(s);
      }
    }
    return shots.at(-1)!;
  };
  crawler();
  const latch = (n = GLORY_TICKS) =>
    frames(n, at(1, { lock: 60, foe: LEECH }), [at(LEECH, { z: -0.5 })]);
  /** The longest step of the camera from a frame to the next, from frame `i` on. */
  const leap = (i = 0) =>
    Math.max(...shots.slice(i + 1).map((s, k) => dist(s.at, shots[i + k].at)));
  return { cam, shots, middles, frames, latch, leap };
};
const DOWN = at(1, { down: 200 });

describe('a death by a crawler, watched by its victim', () => {
  afterEach(() => {
    createDeathCam(land()).frame(at(1), [], undefined, DT);
    setKin([]);
  });

  it('leaves every other death and glory kill alone', () => {
    const { frames, shots } = story();
    frames(5, at(1), []);
    frames(5, at(1, { lock: 60, foe: 7 }), [at(7)]);
    frames(5, DOWN, []);
    expect(shots).toEqual([]);
  });

  it('cuts to the close shot on the first frame, before the crawler’s own lock is seen', () => {
    const { latch } = story();
    const s = latch(1);
    expect(s.k).toBe(1);
    expect(dist(s.at, HEAD)).toBeCloseTo(Math.hypot(CLOSE.BACK, CLOSE.RISE), 2);
    // From ahead of his face, off his nose: he faces the crawler, at -z.
    expect(s.at[2]).toBeLessThan(-0.7);
    expect(Math.abs(s.at[0])).toBeGreaterThan(0.3);
  });

  it('never goes back to the eyes, and eases to the whole body with no jump', () => {
    const { latch, frames, shots, leap } = story();
    latch();
    const s = frames(110, DOWN, []);
    expect(shots).toHaveLength(GLORY_TICKS + 110);
    expect(shots.every(q => q.k === 1)).toBe(true);
    expect(leap()).toBeLessThan(0.05);
    expect(Math.hypot(s.at[0] - BODY[0], s.at[2])).toBeGreaterThan(0.9 * WIDE.BACK);
    expect(s.pitch).toBeLessThan(-0.3);
  });

  it('goes from the body to the zombie it rises as with no jump, and follows it', () => {
    const { latch, frames, middles, leap, shots } = story();
    latch();
    frames(110, DOWN, []);
    const i = shots.length - 1;
    zombie();
    // Last drawn as the crawler in its lair: not followed there for a frame.
    middles.set(LEECH, LAIR);
    frames(1, DOWN, [at(LEECH, { rise: 180 })]);
    middles.set(LEECH, BODY);
    frames(180, DOWN, [at(LEECH, { rise: 90 })]);
    expect(leap(i)).toBeLessThan(0.02);
    for (let k = 1; k <= 180; k++) {
      middles.set(LEECH, [BODY[0], 1, k / 60]);
      frames(1, DOWN, [at(LEECH, { z: k / 60 })]);
    }
    expect(leap(i)).toBeLessThan(0.05);
    const s = shots.at(-1)!;
    expect(Math.hypot(s.at[0] - BODY[0], s.at[2] - 3)).toBeLessThan(WIDE.BACK + 0.6);
  });

  it('holds on the last of a zombie put down and gone, a plain xenomorph since', () => {
    const { latch, frames, middles, shots } = story();
    latch();
    frames(60, DOWN, []);
    zombie();
    middles.set(LEECH, [2, 0.5, 1]);
    frames(60, DOWN, [at(LEECH, { rise: 90, x: 2, z: 1 })]);
    const held = frames(120, DOWN, [at(LEECH, { down: 120, x: 2, z: 1 })]);
    setKin([]);
    middles.set(LEECH, LAIR);
    const s = frames(60, DOWN, [at(LEECH, { x: 60, z: -190 })]);
    expect(dist(s.at, held.at)).toBeLessThan(0.05);
    expect(shots.every(q => q.k === 1)).toBe(true);
  });

  it('holds on the corpse when no zombie rises', () => {
    const { latch, frames } = story();
    latch();
    const a = frames(240, DOWN, []);
    const b = frames(240, DOWN, []);
    expect(dist(a.at, b.at)).toBeLessThan(0.01);
  });

  it('gives the view back at the respawn, and cuts again at the next latch', () => {
    const { cam, latch, frames } = story();
    latch();
    frames(60, DOWN, []);
    expect(cam.frame(at(1, { x: 30 }), [], undefined, DT)).toBeUndefined();
    expect(dist(latch(1).at, HEAD)).toBeLessThan(CLOSE.BACK + 0.1);
  });

  it('stays out of the walls, going round to a side with room', () => {
    const probe = story();
    probe.latch();
    const open = probe.frames(300, DOWN, []);
    // A wall across the way back it would take.
    const [x, z] = [Math.sign(open.at[0]), Math.sign(open.at[2])];
    const wall =
      Math.abs(open.at[0]) > Math.abs(open.at[2])
        ? box([x > 0 ? 1.2 : -2.2, 0, -4], [x > 0 ? 2.2 : -1.2, 4, 4])
        : box([-4, 0, z > 0 ? 1.2 : -2.2], [4, 4, z > 0 ? 2.2 : -1.2]);
    setKin([]);
    createDeathCam(land()).frame(at(1), [], undefined, DT);
    const { latch, frames, shots } = story(land(undefined, [wall]));
    latch();
    const s = frames(300, DOWN, []);
    const inside = (p: Vec3) => p.every((v, i) => v > wall.min[i] && v < wall.max[i]);
    expect(shots.some(q => inside(q.at))).toBe(false);
    expect(Math.hypot(s.at[0] - BODY[0], s.at[2])).toBeGreaterThan(0.75 * WIDE.BACK);
  });
});
