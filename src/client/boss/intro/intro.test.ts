// @vitest-environment jsdom
// The Jarl's cinematic on the page (docs/JARL.md): its camera on a clock with no jerk between the bars, his look held and
// given back, any new press a skip.
import { afterEach, describe, expect, it } from 'vitest';
import { ACT } from '../../../shared/boss/data';
import { INTRO } from '../../../shared/boss/wave';
import { KEY } from '../../../shared/types';
import { LASTS } from './data';
import { hearIntro } from './ear';
import { createIntro, viewAt } from './intro';
import type { Intro, Seen } from './intro';

describe('the Jarl’s cinematic on the page', () => {
  let intro: Intro | undefined;
  afterEach(() => intro?.destroy());
  const own = { pov: [0, 2, 0], view: 1, pitch: 0.5, lens: { fov: 0, roll: 0 }, k: 0 };
  const frame = () => ({ ...own, dt: 1 / 60, third: false }) as unknown as Seen;
  const film = (t: number) => ({ act: ACT.INTRO, t });
  const bars = () => [...document.body.children].map(e => (e as HTMLElement).style.transform);

  it('follows the host’s clock from its first picture to its last, then hands the view back', () => {
    intro = createIntro();
    expect(intro.look(frame(), undefined)).toBe(false);
    expect(bars()).toEqual([]);
    for (let i = 0; i < 90; i++) {
      intro.look(frame(), film(INTRO));
      expect(intro.now()).toBe(0);
    }
    let was = 0;
    for (let i = 0; i < INTRO; i++) {
      const fr = frame();
      // A word every other tick, its time in fours and rounded up (protocol/boss.ts).
      expect(intro.look(fr, film(4 * Math.ceil((INTRO - 2 * Math.floor(i / 2)) / 4)))).toBe(true);
      const t = intro.now()!;
      expect(Math.abs(t - i / 60)).toBeLessThan(0.1);
      expect(t).toBeGreaterThanOrEqual(was);
      expect(t - was).toBeLessThan(0.06);
      expect(fr).toMatchObject({ pov: viewAt(t).at, third: true, spy: undefined });
      was = t;
    }
    expect(was).toBeGreaterThan(LASTS - 0.1);
    expect(bars()).toEqual(['scaleY(1)', 'scaleY(1)']);
    const fr = frame();
    expect(intro.look(fr, { act: ACT.WATCH, t: 0 })).toBe(false);
    expect(fr).toEqual(frame());
    expect(intro.now()).toBeUndefined();
    expect(bars()).toEqual(['scaleY(0)', 'scaleY(0)']);
    intro.destroy();
    expect(bars()).toEqual([]);
  });

  it('tells who hears it each frame it is drawn, and its end once it is skipped', () => {
    const told: (number | undefined)[] = [];
    hearIntro(s => void told.push(s?.t));
    intro = createIntro();
    intro.look(frame(), film(INTRO));
    intro.look(frame(), film(INTRO - 60));
    expect(told).toEqual([0, intro.now()]);
    intro.look(frame(), { act: ACT.WATCH, t: 0 });
    expect(told.at(-1)).toBeUndefined();
    hearIntro(undefined);
  });

  it('holds his look, sends a new press alone, and gives him his look back', () => {
    intro = createIntro();
    const look = { yaw: 1, pitch: 0.5 };
    expect(intro.keys(KEY.FORWARD, look, film(INTRO))).toBe(0);
    look.yaw = 3;
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', repeat: true }));
    expect(intro.keys(KEY.FORWARD, look, film(400))).toBe(0);
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' }));
    expect(intro.keys(KEY.FORWARD, look, film(400))).toBe(KEY.USE);
    look.yaw = 2;
    expect(intro.keys(KEY.FORWARD, look, { act: ACT.WATCH, t: 0 })).toBe(KEY.FORWARD);
    expect(look).toEqual({ yaw: 1, pitch: 0.5 });
  });
});
