import { describe, expect, it, vi } from 'vitest';
import { SOUND } from '../sfx/sounds';
import { createTracer } from '../beams';
import { basis } from '../mesh';
import { blast } from './flak';
import { createCues } from './cues';
import { OWN_CRY_DB } from './constants';
import { LOUD } from '../sfx/levels';
import type { Vec3 } from '../mesh';
import { WORLD, player } from './testing';

describe('the levels of the loud sounds', () => {
  it('play the flak shot with no dB added over its own', () => {
    for (const buck of [false, true]) {
      const audio = { play: vi.fn() };
      const flak = { ...createTracer().flak, fire: vi.fn() };
      blast({ flak }, audio, [0, 1, 0], basis(0, 0), buck, 1, true);
      expect(audio.play).toHaveBeenCalledTimes(1);
      expect(audio.play).toHaveBeenCalledWith(buck ? SOUND.FLAK_BUCK : SOUND.FLAK_SHOT, undefined);
    }
  });

  it('play the rail ring’s two sounds at their dB, heard far or own', () => {
    const audio = { play: vi.fn() };
    const cues = createCues(
      WORLD,
      audio,
      { flash: vi.fn(), laser: vi.fn(), tesla: vi.fn() },
      { fire: vi.fn() },
      () => 1,
      () => undefined,
      () => false,
      () => false,
      () => undefined,
    );
    cues.discharge(player(), [3, 1, 0]);
    cues.discharge(player());
    const db = audio.play.mock.calls.map(c => [c[0], c[2]]);
    expect(db).toEqual([
      [SOUND.ZAP, 0],
      [SOUND.BLAST, -4.4],
      [SOUND.ZAP, -1.9],
      [SOUND.BLAST, -6.9],
    ]);
  });

  it('play the Tesla bolt’s crack, clack and tail at their dB, heard far or own (the user, 2026-12-12)', () => {
    const audio = { play: vi.fn() };
    const cues = createCues(
      WORLD,
      audio,
      { flash: vi.fn(), laser: vi.fn(), tesla: vi.fn() },
      { fire: vi.fn() },
      () => 1,
      () => undefined,
      () => false,
      () => false,
      id => id,
    );
    const [me, foe] = [player(), player({ id: 2, z: -5 })];
    cues.advance(1000, [me, foe]);
    const far: Vec3 = [3, 1, 0];
    for (const at of [undefined, far]) {
      cues.bolt(me.id, true, at);
      // Held on: no second crack.
      cues.bolt(me.id, true, at);
      cues.zap([], me, [0, 1.5, 0], 1 / 60, 1000, at);
      // Gripping on: no second clack.
      cues.zap([], me, [0, 1.5, 0], 1 / 60, 1017, at);
      cues.bolt(me.id, false, at);
      // Let go long past LINK_GRACE: the next grip clacks again.
      cues.zap([], player({ id: 1, yaw: Math.PI }), [0, 1.5, 0], 1 / 60, 3000, at);
    }
    const db = audio.play.mock.calls.filter(c => c[0] != SOUND.RAIL).map(c => [c[0], c[2]]);
    expect(db).toEqual([
      [SOUND.TESLA_CRACK, -2],
      [SOUND.TESLA_CLACK, -3],
      [SOUND.TESLA_TAIL, -3],
      [SOUND.TESLA_CRACK, -0.5],
      [SOUND.TESLA_CLACK, -2],
      [SOUND.TESLA_TAIL, -2],
    ]);
  });

  it('play the own cry of pain at OWN_CRY_DB and a placed one at -0.9 (the user, 2026-12-16)', () => {
    const audio = { play: vi.fn() };
    const cues = createCues(
      WORLD,
      audio,
      { flash: vi.fn(), laser: vi.fn(), tesla: vi.fn() },
      { fire: vi.fn() },
      () => 1,
      () => undefined,
      () => false,
      () => false,
      () => undefined,
    );
    cues.cry(0, false);
    cues.cry(0, false, [3, 1, 0]);
    const db = audio.play.mock.calls.map(c => [c[0], c[2]]);
    expect(db).toEqual([
      [SOUND.PAIN, OWN_CRY_DB],
      [SOUND.PAIN, -0.9],
    ]);
  });

  it('hold the hit thud lower and the own death and the kill louder (the user, 2026-12-16)', () => {
    expect(LOUD[SOUND.HURT]).toBe(-2);
    expect(LOUD[SOUND.DOWN]).toBe(3);
    expect(LOUD[SOUND.KILL]).toBe(3);
  });
});
