import { expect, it } from 'vitest';
import { KEY } from '../../shared/types';
import { render } from '../sfx/render';
import { LAYERS } from '../sfx/layers';
import { SOUND } from '../sfx/sounds';
import { RATE } from '../sfx/synth';
import { player, setup } from './testing';
import { DISC_DRAW, DISC_OPEN } from '../hunter/data/disc';

const harpoon = () => player({ ammo: 3, mag: 1, rifle: 0 });
const disc = (clip = 0) => player({ ammo: 3, mag: 1, rifle: 0, rifled: true, clip });
const opens = (ids: number[]) => ids.filter(id => id === SOUND.HUNTER_DISC_OPEN).length;

it('plays the blades snapping out each time the Hunter takes his disc in hand (the user, 2026-11-30)', () => {
  const { frame, ids, audio } = setup(() => true);
  frame(harpoon());
  frame(harpoon());
  expect(opens(ids())).toBe(0);
  for (let take = 1; take <= 2; take++) {
    frame(disc());
    // At once, with the blades: no button to boot.
    expect(opens(ids())).toBe(take);
    for (let i = 0; i < 30; i++) {
      frame(disc());
    }
    expect(opens(ids())).toBe(take);
    frame(harpoon());
  }
  expect(ids()).not.toContain(SOUND.BOOT);
  // Heard by the own player with no place, as his other sounds.
  const call = audio.play.mock.calls.find(c => c[0] === SOUND.HUNTER_DISC_OPEN)!;
  expect(call[1]).toBeUndefined();
});

it('plays it at another Hunter’s place, and nothing while his disc is thrown', () => {
  const { frame, ids, audio } = setup(() => true);
  const me = player({ id: 1 });
  const him = (o: object) => ({ ...harpoon(), id: 2, x: 4, z: -6, ...o });
  frame(me, [him({})]);
  frame(me, [him({ rifled: true })]);
  const call = audio.play.mock.calls.find(c => c[0] === SOUND.HUNTER_DISC_OPEN)!;
  expect(call[1]?.[0]).toBeCloseTo(4);
  expect(call[1]?.[2]).toBeCloseTo(-6);
  // Thrown (`clip`), the hand comes up empty: no blades to hear.
  const thrown = setup(() => true);
  thrown.frame(harpoon());
  thrown.frame(disc(1));
  expect(opens(thrown.ids())).toBe(0);
  expect(opens(ids())).toBe(1);
});

it('leaves the marine’s rifle its boot', () => {
  const { frame, ids } = setup();
  const man = (rifled: boolean) => player({ ammo: 30, rifle: 60, clip: 20, rifled });
  for (let i = 0; i < 40; i++) {
    frame(man(false));
  }
  for (let i = 0; i < 40; i++) {
    frame(man(true));
  }
  expect(opens(ids())).toBe(0);
  expect(ids()).toContain(SOUND.BOOT);
});

it('times the sound on the blades: the hiss as they slide out, the ring once they lock', () => {
  const s = render(SOUND.HUNTER_DISC_OPEN, LAYERS);
  const rms = (from: number, to: number) => {
    const part = s.subarray(Math.round(from * RATE), Math.round(to * RATE));
    return Math.sqrt(part.reduce((m, x) => m + x * x, 0) / part.length);
  };
  const crossings = (from: number, to: number) => {
    const part = s.subarray(Math.round(from * RATE), Math.round(to * RATE));
    return part.reduce((n, x, i) => n + +(i > 0 && part[i - 1] < 0 !== x < 0), 0) / (to - from);
  };
  const end = DISC_OPEN.at + DISC_OPEN.over;
  // Silent until the hand has the disc, then its clip; nearly silent while the arm comes up,
  // loud and bright while the blades slide.
  expect(rms(0, DISC_DRAW.grab - 0.005)).toBe(0);
  expect(rms(DISC_DRAW.grab, DISC_DRAW.grab + 0.05)).toBeGreaterThan(0.05);
  expect(rms(DISC_DRAW.grab + 0.15, DISC_OPEN.at - 0.02)).toBeLessThan(0.02);
  expect(rms(DISC_OPEN.at + 0.02, end - 0.02)).toBeGreaterThan(0.1);
  expect(crossings(DISC_OPEN.at + 0.02, end - 0.02)).toBeGreaterThan(4000);
  // The lock rings on after them, and it is all over in well under a second.
  expect(rms(end + 0.05, end + 0.15)).toBeGreaterThan(0.01);
  expect(s.length / RATE).toBeLessThan(1);
});

it('clicks dry on G with the wrist laser whose rockets his rank locks (the user, 2026-12-30)', () => {
  const { combat, ctl, ids } = setup(() => true);
  const laser = player({ flak: 80, flaked: true, shells: 0 });
  combat.step(laser, laser, KEY.SPECIAL);
  expect(ids()).toEqual([]);
  Object.assign(ctl, { rocketless: true });
  combat.step(laser, laser, KEY.FIRE);
  combat.step(harpoon(), harpoon(), KEY.SPECIAL);
  expect(ids()).toEqual([]);
  combat.step(laser, laser, KEY.SPECIAL);
  expect(ids()).toEqual([SOUND.DRY]);
});
