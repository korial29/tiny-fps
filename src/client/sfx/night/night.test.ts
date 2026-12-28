// The night infiltration heard (docs/INFILTRATION.md, lot 5; the user, 2026-12-28): no music and no
// announcer but his last line, far sounds with no beat to them, the guards' steps told apart and by
// distance, their doubt, one siren an alarm, and the silent kill in place of the glory kill's sounds.
import { describe, expect, it, vi } from 'vitest';
import { EXEC } from '../../../shared/constants/health';
import { ALERT } from '../../../shared/infiltration/types';
import type { SneakState } from '../../../shared/infiltration/types';
import { STILL } from '../../../shared/physics';
import type { PlayerState, Snapshot } from '../../../shared/types';
import { LINE } from '../../voice/clips';
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';
import { createFoley } from '../foley';
import { silent } from '../mute';
import { SOUND } from '../sounds';
import { LOOSER, STRAY_DB, noisy } from './breaks';
import { BETWEEN, FAR, FIRST, SIREN_AGAIN, TREAD } from './data';
import { createNight } from './index';
import { NIGHT_SOUNDS, nightSamples } from './render';
import { veiled } from './veil';

const man = (over: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...over,
});
const CALM: SneakState = { alert: ALERT.CALM, lives: 3, seen: false, doubt: 0, by: -1, aware: 0 };

/** An infiltration's sound at 60 frames a second, and what was played, by id. */
const night = () => {
  const played: { t: number; id: number; at?: Vec3; db: number }[] = [];
  const sets: number[] = [];
  let t = 0;
  const base: Audio = Object.assign(silent(), {
    play: (id: number, at?: Vec3, db = 0) => void played.push({ t, id, at, db }),
    loop: () => ({ set: (v: number) => void sets.push(v) }),
  });
  const veil = veiled(base);
  let seed = 1;
  const heard = createNight(base, {
    veil,
    voice: () => 1,
    beast: () => false,
    officer: () => 9,
    random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  });
  const run = (
    secs: number,
    sneak: Partial<SneakState> = {},
    me = man(),
    others: PlayerState[] = [man({ id: 2, z: -10 })],
  ) => {
    for (let i = 0; i < Math.round(secs * 60); i++) {
      t += 1 / 60;
      const m = { sneak: { ...CALM, ...sneak }, over: false } as unknown as Snapshot;
      heard.frame(m, me, others, [me.x, me.y + 1.7, me.z], t * 1000);
    }
  };
  const count = (id: number) => played.filter(p => p.id === id).length;
  return { played, sets, veil, heard, run, count };
};

describe('the veil over an infiltration', () => {
  it('takes the music’s bus, keeps the menus’ theme out once in the game until it is over', () => {
    const a = { ...silent(), stage: vi.fn(), menu: vi.fn(), say: vi.fn() };
    const v = veiled(a);
    expect(a.stage).toHaveBeenCalledTimes(1);
    for (const on of [true, false, true]) {
      v.audio.menu(on);
    }
    v.over = true;
    v.audio.menu(true);
    expect(a.menu.mock.calls.flat()).toEqual([true, false, false, true]);
  });

  it('lets the announcer say how it ended, nothing else', () => {
    const a = { ...silent(), say: vi.fn() };
    const v = veiled(a);
    Object.values(LINE).forEach(id => v.audio.say(id));
    expect(a.say.mock.calls.flat().sort()).toEqual([LINE.WIN, LINE.LOSS, LINE.DRAW].sort());
  });

  it('still mutes and tells it is muted', () => {
    const v = veiled(silent());
    v.audio.mute(true);
    expect(v.audio.muted).toBe(true);
  });
});

describe('the night', () => {
  it('has samples for each sound, finite, unclipped, silent at both ends', () => {
    expect(NIGHT_SOUNDS).toHaveLength(19);
    for (const id of NIGHT_SOUNDS) {
      const s = nightSamples(id);
      expect(
        s.every(x => Math.abs(x) < 0.95),
        `${id}`,
      ).toBe(true);
      if (id !== SOUND.NIGHT_WIND) {
        expect(Math.abs(s[0]) + Math.abs(s[s.length - 1]), `${id}`).toBeLessThan(0.02);
      }
    }
  });

  it('gives rare far sounds, never the same twice running, at no regular beat', () => {
    const { played, run, sets } = night();
    run(480);
    const far = played.filter(p => FAR.some(([id]) => id === p.id));
    expect(far.length).toBeGreaterThan(7);
    expect(far.length).toBeLessThan(480 / BETWEEN[0] + 1);
    expect(far[0].t).toBeGreaterThan(FIRST[0]);
    far.slice(1).forEach((p, i) => expect(p.id).not.toBe(far[i].id));
    const gaps = far.slice(1).map((p, i) => p.t - far[i].t);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(5);
    // The wind stays a breath, never still nor full.
    expect(Math.min(...sets)).toBeGreaterThan(0);
    expect(Math.max(...sets)).toBeLessThan(0.03);
  });
});

describe('the guards heard', () => {
  /** The step of a guard `d` m away at `speed`, through the foley, and what else sounds with it. */
  const steps = (d: number, speed: number) => {
    const { heard, run, played } = night();
    run(1 / 60);
    const foley = createFoley(silent(), undefined, undefined, undefined, (...foot) => {
      heard.step(...foot);
      return true;
    });
    const p = man({ id: 2, z: -d, vz: speed });
    foley.others([p], () => 1);
    foley.others([p], () => 2);
    return played;
  };

  it('walk heard at 15 m, louder and with their gear when they run, gone past their reach', () => {
    const [walk, ...more] = steps(15, 1.9);
    expect(more).toEqual([]);
    const [run, gear] = steps(15, 6);
    expect([walk.id, run.id, gear.id]).toEqual([SOUND.STEP, SOUND.STEP, SOUND.NIGHT_GEAR]);
    // The dB asked for makes up the panner's inverse law: heard -7 and 0.
    const law = 20 * Math.log10(Math.hypot(15, 1.6) / 2);
    expect(walk.db - law).toBeCloseTo(-7, 0);
    expect(run.db - walk.db).toBeGreaterThan(6);
    expect(steps(TREAD.walk.heard.at(-1)![0] + 1, 1.9)).toEqual([]);
  });

  it('breathe in as a doubt begins, then "hm?", once each while it lasts', () => {
    const { run, count, played } = night();
    run(1, { doubt: 0.2, by: 2 });
    run(1, { doubt: 0.3, by: 2 });
    expect([count(SOUND.NIGHT_SNIFF), count(SOUND.NIGHT_HM)]).toEqual([1, 0]);
    run(3, { alert: ALERT.SEARCHING, doubt: 0.7, by: 2 });
    expect([count(SOUND.NIGHT_SNIFF), count(SOUND.NIGHT_HM)]).toEqual([1, 1]);
    expect(played.find(p => p.id === SOUND.NIGHT_HM)!.at).toEqual([0, 1.6, -10]);
    // A doubt that wavers between the two says no more.
    run(1, { doubt: 0.4, by: 2 });
    run(1, { doubt: 0.6, by: 2 });
    expect(count(SOUND.NIGHT_HM)).toBe(1);
  });

  it('sound one siren an alarm, then the calm back; none again right after', () => {
    const { run, count } = night();
    run(20, { alert: ALERT.ALARM, doubt: 1, by: 2, aware: 4 });
    expect([count(SOUND.NIGHT_SIREN), count(SOUND.NIGHT_EASE)]).toEqual([1, 0]);
    expect(count(SOUND.NIGHT_HM)).toBe(0);
    run(1);
    expect(count(SOUND.NIGHT_EASE)).toBe(1);
    run(20, { alert: ALERT.ALARM });
    expect(count(SOUND.NIGHT_SIREN)).toBe(1);
    run(SIREN_AGAIN + 1);
    run(1, { alert: ALERT.ALARM });
    expect(count(SOUND.NIGHT_SIREN)).toBe(2);
  });
});

describe('the weak spots broken', () => {
  const at: Vec3 = [3, 1, 0];
  const told = (kind: 'wall' | 'window' | 'grate', open?: true, k = 0) =>
    ({ t: 'weak', k, kind, at, ...(open && { open }) }) as const;

  it('shakes more crumbs out of the wall at each blow, then brings it down, where it stands', () => {
    const { heard, played } = night();
    heard.weak(told('wall'));
    heard.weak(told('wall'));
    heard.weak(told('wall', true));
    const { NIGHT_BLOW: blow, NIGHT_CRUMBS: crumbs, NIGHT_FALL: fall } = SOUND;
    expect(played.map(p => p.id)).toEqual([blow, crumbs, blow, crumbs, blow, fall]);
    expect(played.every(p => p.at === at)).toBe(true);
    expect(played[3].db - played[1].db).toBeGreaterThan(LOOSER[1] - LOOSER[0] - 2 * STRAY_DB);
    expect(new Set(played.filter(p => p.id === blow).map(p => p.db)).size).toBe(3);
  });

  it('clanks on the grate, then tears its bars out', () => {
    const { heard, played } = night();
    heard.weak(told('grate'));
    heard.weak(told('grate', true));
    expect(played.map(p => p.id)).toEqual([SOUND.NIGHT_CLANK, SOUND.NIGHT_CLANK, SOUND.NIGHT_BARS]);
  });

  it('cracks a pane for who keeps low, shatters it else, and guesses neither when it is not told', () => {
    const { heard, played } = night();
    heard.weak(told('window', true));
    expect(played).toEqual([]);
    heard.weak(told('window', true), true);
    heard.weak(told('window', true), false);
    expect(played.map(p => p.id)).toEqual([SOUND.NIGHT_CRACK, SOUND.NIGHT_SHATTER]);
  });

  it('is as loud as the guards hear it far', () => {
    expect(noisy(14)).toBe(0);
    expect(noisy(8)).toBeCloseTo(-4.9, 1);
    expect(noisy(4)).toBeCloseTo(-10.9, 1);
  });
});

describe('the silent kill', () => {
  /** The player kills guard 2, whose look goes `yaw`, over a whole lock. */
  const killed = (sneak: Partial<SneakState>, yaw = 0, id = 2) => {
    const n = night();
    const foe = man({ id, z: -1, yaw });
    const me = man();
    n.run(0.2, sneak, me, [foe]);
    const shut: boolean[] = [];
    for (let lock = EXEC.TICKS as number; lock > 0; lock--) {
      n.run(1 / 60, sneak, { ...me, lock, exec: EXEC.KILLER, foe: id }, [
        { ...foe, lock, exec: EXEC.VICTIM, foe: 1 },
      ]);
      shut.push(n.veil.shut!(SOUND.PAIN, [0, 1.3, -1]));
    }
    n.run(1, sneak, me, [{ ...foe, down: 100 }]);
    const after = [
      n.veil.shut!(SOUND.SMASH, [0, 1.3, -1]),
      n.veil.shut!(SOUND.KILL),
      n.veil.shut!(SOUND.HURT),
      n.veil.shut!(SOUND.GUN, [0, 1.3, -9]),
    ];
    n.run(1.5, sneak, me, []);
    return { ...n, shut, after, late: n.veil.shut!(SOUND.KILL) };
  };

  it('is cloth, a stopped breath and a body laid down, with the usual sounds shut out', () => {
    const { count, shut, after, late } = killed({});
    expect(count(SOUND.NIGHT_CLOTH)).toBe(2);
    expect(count(SOUND.NIGHT_STIFLE)).toBe(1);
    expect(count(SOUND.NIGHT_LAID)).toBe(1);
    expect(shut.every(Boolean)).toBe(true);
    // The kill's own, not a hit the player takes nor what goes on elsewhere; then all is back.
    expect(after).toEqual([true, true, false, false]);
    expect(late).toBe(false);
  });

  it.each([
    ['a guard who knows he is there', { aware: 1 << 2 }, 0, 2],
    ['a guard taken from the front', {}, Math.PI, 2],
    ['the officer', {}, 0, 9],
  ])('is not for %s', (_, sneak, yaw, id) => {
    const { count, shut } = killed(sneak, yaw, id);
    expect(count(SOUND.NIGHT_CLOTH) + count(SOUND.NIGHT_LAID)).toBe(0);
    expect(shut.some(Boolean)).toBe(false);
  });
});
