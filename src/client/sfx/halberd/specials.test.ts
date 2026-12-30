// What is heard of the special attacks of the guards' chief: a warning as each starts, its blow as it falls.
import { afterEach, expect, it } from 'vitest';
import { CRESCENT, SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import { lengthOf } from '../../../shared/caves/chief/state';
import { STILL } from '../../../shared/physics';
import { tellDuel } from '../../guards/specials/clock';
import { setGuards } from '../../guards/state';
import { SOUND } from '../sounds';
import { createSpecialSounds } from './specials';

afterEach(() => {
  tellDuel(undefined, 0);
  setGuards();
});

const heard = (act: number, low = false, until = lengthOf(act, low)) => {
  setGuards([4], [4]);
  const said: { id: number; rate?: number; at: number }[] = [];
  let [at, cut] = [0, 0];
  const frame = createSpecialSounds({
    play: (id, _at, _db, rate) => {
      said.push({ id, rate, at });
      return () => cut++;
    },
  });
  const p = {
    ...STILL,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    ground: true,
    id: 4,
    halberd: true,
    wield: true,
  };
  for (; at <= until; at += 2) {
    tellDuel({ hp: 9, of: 9, act, t: at, low, rings: [], blades: [] }, 1 / 30);
    frame([p]);
  }
  tellDuel(undefined, 0);
  frame([p]);
  return { said, cut };
};

it('warns of each in its own way, and says each blow once', () => {
  const warns = [SPECIAL.SLAM, SPECIAL.CRESCENT, SPECIAL.WHIRL].map(a => heard(a).said[0]);
  expect(warns.every(w => w.at === 0)).toBe(true);
  expect(new Set(warns.map(w => `${w.id} ${w.rate}`)).size).toBe(3);
  const swings = (low: boolean) =>
    heard(SPECIAL.CRESCENT, low).said.filter(s => s.id === SOUND.HALBERD_SWING_A);
  expect(swings(false)).toHaveLength(1);
  expect(Math.abs(swings(false)[0].at - CRESCENT.warn)).toBeLessThanOrEqual(3);
  expect(swings(true)).toHaveLength(2);
  const whirl = heard(SPECIAL.WHIRL).said.slice(1);
  expect(whirl.length).toBeGreaterThan(8);
  expect(whirl.at(-1)!.at).toBeLessThanOrEqual(WHIRL.warn + WHIRL.ticks + 2);
});

it('stops short with him in a warning', () => {
  expect(heard(SPECIAL.SLAM, false, 20).cut).toBe(1);
});
