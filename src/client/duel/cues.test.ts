import { describe, expect, it } from 'vitest';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { SOUND } from '../sfx/sounds';
import type { Vec3 } from '../mesh';
import { KIND } from '../../shared/survival/crawler/data';
import type { PlayerInfo } from '../../shared/types';
import { setKin } from '../survival/crawler/kin';
import { cues } from './cues';
import type { Duel } from './cues';

const at = (id: number, o: Partial<PlayerState> = {}): PlayerState => ({
  ...STILL,
  ...{ id, x: 0, y: 0, z: id, vy: 0, yaw: 0, pitch: 0, ground: true, wield: true, ...o },
});
const locked = (a = 0, b = 0) => [
  at(1, { lock: 200, foe: 2, pushes: a }),
  at(2, { lock: 200, foe: 1, pushes: b }),
];

const setup = (own = false) => {
  const duels: Duel[] = [];
  const heard: [number, Vec3 | undefined][] = [];
  let shaken = 0;
  const out = {
    play: (id: number, where: Vec3 | undefined) => void heard.push([id, where]),
    crackle: () => {},
    quake: (k: number) => void (shaken += k),
    rate: () => 1,
  };
  const frame = (all: PlayerState[], dt = 0.1) => {
    heard.length = 0;
    cues(duels, all, own ? all[0] : undefined, dt, out);
    return heard.map(([id]) => id);
  };
  return { duels, heard, frame, shaken: () => shaken };
};

describe('the sounds of a saber lock', () => {
  it('are silent as a crawler latches on a man with his blade out', () => {
    setKin([{ id: 2, kind: KIND.CRAWLER } as PlayerInfo]);
    const { frame, duels } = setup(true);
    expect(frame(locked())).toEqual([]);
    expect(duels).toEqual([]);
    setKin([]);
  });

  it('clash once, heave on each press and grind in between, where the blades cross', () => {
    const { frame, heard } = setup();
    expect(frame(locked())).toEqual([SOUND.DUEL_CLASH]);
    expect(heard[0][1]?.[2]).toBe(1.5);
    expect(frame(locked(1))).toEqual([SOUND.DUEL_HEAVE]);
    expect(frame(locked(1))).toEqual([]);
    expect(frame(locked(1))).toEqual([SOUND.DUEL_GRIND]);
  });

  it('break when one is beaten, even seen a moment late, and burst when both are thrown apart', () => {
    const win = setup();
    win.frame(locked());
    expect(win.frame([at(1), locked()[1]])).toEqual([]);
    expect(win.frame([at(1), locked()[1]])).toEqual([]);
    expect(win.frame([at(1), at(2, { stun: 20 })])).toEqual([SOUND.DUEL_BREAK]);
    expect(win.duels).toEqual([]);
    const tie = setup();
    tie.frame(locked());
    const thrown = [at(1, { stun: 40 }), at(2, { stun: 40 })];
    expect([...tie.frame(thrown), ...tie.frame(thrown)]).toEqual([SOUND.DUEL_BURST]);
  });

  it('are the own player’s without a place, and shake his view; another’s do not', () => {
    const mine = setup(true);
    mine.frame(locked());
    expect(mine.heard[0][1]).toBeUndefined();
    expect(mine.shaken()).toBeGreaterThan(0);
    const other = setup();
    other.frame(locked());
    expect(other.shaken()).toBe(0);
  });
});
