// The Jarl's fight as what is drawn round him reads it from the snapshots (track.ts): a mark is landed
// on once and only when he does, a howl sends its rings once, a cut that feeds him one streak from the red it cut.
import { describe, expect, it } from 'vitest';
import { ACT, PHASE } from '../../../shared/boss/data';
import { LEAP } from '../../../shared/boss/jarl/data';
import type { BossState, JarlState } from '../../../shared/types';
import { createTrack, ran, touches } from './track';
import type { Told } from './track';

const HIM = 7;
const snap = (
  tick: number,
  act: number,
  his: Partial<JarlState> = {},
  hp: [number, number] = [100, 100],
  phase: number = PHASE.HUNT,
): Told => ({
  ...{ tick, over: false },
  boss: {
    ...{ phase, wave: 0, left: 0, hp: 100, act, t: 0, foe: -1, strikes: [], stones: 0, bursts: [] },
    jarl: { back: false, fed: 0, ...his },
  } satisfies BossState,
  players: [
    { id: HIM, x: 0, y: 0, z: 0, yaw: 0, hp: 100, down: 0 },
    { id: 1, x: 1, y: 0, z: 1, yaw: 0, hp: hp[0], down: 0 },
    { id: 2, x: 2, y: 0, z: 2, yaw: 0, hp: hp[1], down: 0 },
  ] as Told['players'],
});
const WHOLE = LEAP.wind + LEAP.air;
const mark = (t: number) => ({ mark: { x: 5, y: 0, z: 6, t } });

/** The leap told each 2 ticks, broken off at the tick `ends`: when his feet are due, or never. */
const leapt = (ends: number) => {
  const track = createTrack();
  track.see(snap(0, ACT.FIGHT), HIM, 0);
  let full = 0;
  for (let k = 0; k < ends; k += 2) {
    track.see(snap(k + 1, k < LEAP.wind ? ACT.LEAP_WIND : ACT.LEAP, mark(WHOLE - k)), HIM, k / 60);
    full = ran(track.mark, k / 60);
  }
  track.see(snap(ends + 1, ACT.REST), HIM, ends / 60);
  return { track, full };
};

describe('the Jarl’s fight told by the snapshots', () => {
  it('fills the mark till he lands on it, then lands once', () => {
    const { track, full } = leapt(WHOLE);
    expect(full).toBeGreaterThan(0.95);
    expect(track.mark.on).toBe(false);
    expect(track.lands).toMatchObject({ x: 5, z: 6, since: WHOLE / 60 });
    // As soon as his feet are drawn down, and without them in the end.
    expect(touches(track.lands, true, WHOLE / 60 + 0.04)).toBe(true);
    expect(touches(track.lands, false, WHOLE / 60 + 0.04)).toBe(false);
    expect(touches(track.lands, false, WHOLE / 60 + 1)).toBe(true);
  });

  it('lands nobody on a mark his act was broken off from', () => {
    const { track } = leapt(LEAP.wind);
    expect(track.mark.on).toBe(false);
    expect(track.lands.since).toBe(Infinity);
  });

  it('tells his throw while he winds it up, and no longer', () => {
    const track = createTrack();
    track.see(snap(1, ACT.THROW_WIND), HIM, 1);
    track.see(snap(3, ACT.THROW_WIND), HIM, 1.03);
    expect(track.throws).toMatchObject({ on: true, since: 1 });
    track.see(snap(5, ACT.BARE), HIM, 1.07);
    expect(track.throws.on).toBe(false);
  });

  it('howls once a howl, and not for who joins in the middle of it', () => {
    const track = createTrack();
    track.see(snap(1, ACT.HOWL), HIM, 1);
    expect(track.howl.at).toBe(-Infinity);
    track.see(snap(3, ACT.FIGHT), HIM, 2);
    track.see(snap(5, ACT.HOWL), HIM, 3);
    track.see(snap(7, ACT.HOWL), HIM, 3.1);
    expect(track.howl.at).toBe(3);
  });

  it('draws a cut’s blood from the red it wounded, and none when it fed nothing', () => {
    const track = createTrack();
    const cut = (tick: number, fed: number, hp: [number, number], now: number) =>
      track.see(snap(tick, ACT.FLURRY, { fed }, hp, PHASE.RAGE), HIM, now);
    const lit = () => track.feeds.filter(f => f.at > 0);
    cut(1, 0, [100, 100], 1);
    cut(3, 0, [80, 100], 2);
    expect(lit()).toHaveLength(0);
    cut(5, 6, [80, 70], 3);
    expect(lit()).toHaveLength(1);
    expect(lit()[0]).toMatchObject({ x: 2, z: 2, at: 3 });
    cut(7, 6, [80, 70], 4);
    expect(lit()).toHaveLength(1);
  });
});
