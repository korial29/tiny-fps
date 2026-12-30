// The pilot at the ramp (docs/CAVES.md "The way out"): her lines by the landing's own times, once each, cut as he boards.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pilotOf } from '../../../demo/conquest/caves/call';
import { PRESS as WORDS } from '../../../demo/conquest/caves/words';
import { LAND } from '../../shared/caves/data';
import type { CavesWire } from '../../shared/caves/state';
import { TICK_HZ } from '../../shared/constants/core';
import { ROLE } from '../../shared/kit';
import { createPilot } from './pilot';
import { PRESS } from './pilot.data';
import { LANDS } from './ship/arrival.data';

const pilot = pilotOf(ROLE.MARINE);
/** The host's count `s` seconds after the ship set out: it stops at LAND.LONG. */
const at = (s: number) =>
  ({ called: true, came: Math.min(LAND.LONG, Math.round(s * TICK_HZ)) }) as CavesWire;

describe('the pilot at the ramp', () => {
  let said: [number, string][];
  let cut: ReturnType<typeof vi.fn>;
  let line: Parameters<typeof createPilot>[1];
  let see: ReturnType<typeof createPilot>;
  /** Frames from `a` to `b` s of the landing. */
  const pass = (a: number, b: number, him: { down?: boolean; aboard?: boolean } = {}) => {
    for (let s = a; s < b; s += 1 / 60) {
      now = s;
      see(at(s), { t: 100 + s, down: false, aboard: false, ...him });
    }
  };
  let now = 0;

  beforeEach(() => {
    said = [];
    cut = vi.fn();
    line = {
      hud: {
        comm: (_who, _team, _secs, _face, words = '') => said.push([now, words]),
        hush: vi.fn(),
      },
      audio: { load: vi.fn(), radio: vi.fn(), line: vi.fn(() => cut) as never },
    };
    see = createPilot(pilot, line);
  });

  it('has the sprite fetched before it is needed', () => {
    expect(line.audio.load).toHaveBeenCalledWith(pilot.sprite);
  });

  it('speaks as the ramp starts down, twice more, then no more', () => {
    pass(0, LANDS.ramp - 0.05);
    expect(said).toHaveLength(0);
    pass(LANDS.ramp - 0.05, LANDS.ramp + 60);
    expect(said.map(s => s[1])).toEqual(WORDS[ROLE.MARINE]);
    said.forEach(([s], i) => expect(s).toBeCloseTo(LANDS.ramp + i * PRESS.apart, 0));
    expect(line.audio.line).toHaveBeenCalledTimes(3);
  });

  it('is cut the moment he boards, and says nothing over the scene', () => {
    pass(0, LANDS.ramp + 1);
    expect(cut).not.toHaveBeenCalled();
    pass(LANDS.ramp + 1, LANDS.ramp + 20, { aboard: true });
    expect(cut).toHaveBeenCalledTimes(1);
    expect(said).toHaveLength(1);
  });

  it('says nothing to a page that joins after it', () => {
    pass(LANDS.done + 1, LANDS.done + 30);
    expect(said).toHaveLength(0);
  });

  it('waits for him while he is down, and starts nothing again', () => {
    pass(0, LANDS.ramp + 2);
    pass(LANDS.ramp + 2, LANDS.ramp + 12, { down: true });
    expect(said).toHaveLength(1);
    pass(LANDS.ramp + 12, LANDS.ramp + 40);
    expect(said.map(s => s[1])).toEqual(WORDS[ROLE.MARINE]);
    expect(said[2][0] - said[1][0]).toBeCloseTo(PRESS.apart, 0);
  });

  it('is each faction’s own, every line over well before the next', () => {
    const all = [ROLE.MARINE, ROLE.HUNTER, ROLE.NINJA].map(role => pilotOf(role));
    expect(new Set(all.map(p => p.who)).size).toBe(3);
    for (const { lines } of all) {
      expect(lines).toHaveLength(3);
      lines.forEach(l => expect(l.clip[1]).toBeLessThan(PRESS.apart - 2));
      expect(lines[0].clip[1]).toBeGreaterThan(2.5);
    }
  });
});
