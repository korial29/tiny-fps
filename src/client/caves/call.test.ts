// The call to the ship on the page (docs/CAVES.md "The way out"): on the radio's screen once, with his mentor's words
// and voice; and the ship's leaving, from its place to out of sight.
import { describe, expect, it, vi } from 'vitest';
import type { CavesWire } from '../../shared/caves/state';
import { CALL_SECS, createCall } from './call';

const at = (called: boolean) => ({ called }) as CavesWire;
const him = { t: 0, aboard: false, down: false };
const line = () => ({
  hud: { comm: vi.fn(), hush: vi.fn() },
  audio: { load: vi.fn(), radio: vi.fn(), line: vi.fn() },
});

describe('the call to the ship', () => {
  it('is said when the host says so, once', () => {
    const l = line();
    const see = createCall({ who: 'Old chief', words: 'Run!' }, l);
    [undefined, at(false), at(true), at(true)].forEach(now => see(now, him));
    expect(l.hud.comm.mock.calls).toEqual([['Old chief', 0, CALL_SECS, undefined, 'Run!']]);
    expect(l.audio.radio).not.toHaveBeenCalled();
  });

  it('is off the screen once he is aboard', () => {
    const l = line();
    const see = createCall({ who: 'Old chief', words: 'Run!' }, l);
    [at(false), at(true)].forEach(now => see(now, him));
    expect(l.hud.hush).not.toHaveBeenCalled();
    see(at(true), { ...him, aboard: true });
    see(at(true), { ...him, aboard: true });
    expect(l.hud.hush).toHaveBeenCalledTimes(1);
  });

  it('is not said again to a page that joins after it', () => {
    const l = line();
    const see = createCall({ who: 'Old chief', words: 'Run!' }, l);
    [at(true), at(true)].forEach(now => see(now, him));
    expect(l.hud.comm).not.toHaveBeenCalled();
  });

  it('keeps to its voice’s length, its sprite loaded ahead', () => {
    const l = line();
    const voice = { sprite: [], clip: [1, 3.5] as const };
    const see = createCall({ who: 'a', words: 'b', voice }, l);
    expect(l.audio.load).toHaveBeenCalledWith(voice.sprite);
    [at(false), at(true)].forEach(now => see(now, him));
    expect(l.hud.comm.mock.calls[0][2]).toBe(3.5);
    expect(l.audio.radio).toHaveBeenCalledWith(voice.sprite, voice.clip);
  });
});
