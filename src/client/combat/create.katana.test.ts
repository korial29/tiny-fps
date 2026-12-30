import { describe, expect, it } from 'vitest';
import { GUN_RELOAD, RAIL_RELOAD } from '../../shared/constants/guns';
import { swingOf } from '../../shared/blade';
import { CUTS } from '../../shared/constants/blade';
import { step } from '../../shared/gun';
import { KITS, ROLE } from '../../shared/kit';
import { MAPS } from '../../shared/maps';
import { spawn } from '../../shared/physics';
import { CUT, KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { createCombat } from '.';
import { CUT_HIT } from './constants';
import { pressAt } from '../gun/reload';
import { SOUND } from '../sfx/sounds';
import { VIEW, WORLD, cutting, player, setup } from './testing';

describe('the own cuts', () => {
  /** The own cut `cut` from its press to its end, a tick a frame: each swish and the tick it is heard on. */
  const heard = (cut: number) => {
    const { combat, frame, audio } = setup();
    const { ticks } = CUTS[cut];
    let was = cutting(cut, 0);
    frame(was);
    const out: [number, number, number][] = [];
    for (let n = 0; n <= ticks; n++) {
      const now = cutting(cut, ticks - n);
      combat.step(was, now);
      frame(now);
      out.push(
        ...audio.play.mock.calls
          .filter(c => c[0] !== SOUND.IGNITE)
          .map((c): [number, number, number] => [n, c[0], c[3]]),
      );
      audio.play.mockClear();
      was = now;
    }
    return out;
  };

  it('sound each once, as the blade is at its fastest: past the wind-up, just before the strike', () => {
    for (const cut of [
      CUT.THRUST,
      CUT.LEFT,
      CUT.RIGHT,
      CUT.SLASH,
      CUT.LUNGE,
      CUT.ARC_L,
      CUT.LEAP,
    ]) {
      const all = heard(cut);
      expect(all, `cut ${cut}`).toHaveLength(1);
      expect(all[0][0]).toBeGreaterThan(CUTS[cut].hold);
      expect(all[0][0]).toBeLessThan(CUTS[cut].strike);
      expect(all[0][0]).toBeGreaterThanOrEqual(CUTS[cut].strike - 4);
      expect(all[0][2]).toBeGreaterThan(0.8);
    }
  });

  it('have a sound for the thrust, the cut across and the slash, none the fists’ (the user, 2026-12-26)', () => {
    const ids = [CUT.THRUST, CUT.LEFT, CUT.SLASH].map(c => heard(c)[0][1]);
    expect(ids).toEqual([SOUND.KATANA_THRUST_A, SOUND.KATANA_ACROSS_A, SOUND.KATANA_SLASH_A]);
  });

  it('are silent while held to charge, then heard once, heavy, as they are let go', () => {
    for (const cut of [CUT.THRUST, CUT.LEFT, CUT.SLASH]) {
      const { combat, frame, ids } = setup();
      const { ticks, hold } = CUTS[cut];
      const full = swingOf({ cut, heavy: true });
      const states = [
        ...Array.from({ length: hold + 1 }, (_, n) => cutting(cut, ticks - n)),
        ...Array.from({ length: 30 }, (_, n) => cutting(cut, ticks - hold, { charge: n + 1 })),
      ];
      let was = cutting(cut, 0);
      const run = (now: PlayerState) => {
        combat.step(was, now);
        frame((was = now));
      };
      // The draw of a blade spawned with in hand comes in the same frames.
      const cuts = () => ids().filter(id => id !== SOUND.IGNITE);
      states.forEach(run);
      expect(cuts()).toEqual([]);
      for (let n = 0; n < full.strike; n++) {
        run(cutting(cut, full.ticks - n, { heavy: true }));
      }
      expect(cuts()).toEqual([SOUND.KATANA_HEAVY_A]);
    }
  });

  it('play the other take of the sound each time, and none without a swing', () => {
    const { combat, frame, ids } = setup();
    frame(cutting(CUT.LEFT, 0));
    combat.step(cutting(CUT.LEFT, 0), cutting(CUT.LEFT, 0));
    frame(cutting(CUT.LEFT, 0));
    expect(ids()).toEqual([]);
    combat.step(cutting(CUT.LEFT, 22), cutting(CUT.LEFT, 21));
    combat.step(cutting(CUT.RIGHT, 22), cutting(CUT.RIGHT, 21));
    frame(cutting(CUT.RIGHT, 21));
    expect(ids()).toEqual([SOUND.KATANA_ACROSS_A, SOUND.KATANA_ACROSS_B]);
  });

  it('punch the camera on the strike tick, not before and not twice, with the cut', () => {
    const { combat, fx } = setup();
    const { ticks, strike } = CUTS[CUT.SLASH];
    combat.step(cutting(CUT.SLASH, 0), cutting(CUT.SLASH, ticks));
    for (let n = 1; n < strike; n++) {
      combat.step(cutting(CUT.SLASH, ticks - n + 1), cutting(CUT.SLASH, ticks - n));
    }
    expect(fx.cut).not.toHaveBeenCalled();
    combat.step(cutting(CUT.SLASH, ticks - strike + 1), cutting(CUT.SLASH, ticks - strike));
    expect(fx.cut).toHaveBeenCalledWith(CUT.SLASH);
    combat.step(cutting(CUT.SLASH, ticks - strike), cutting(CUT.SLASH, ticks - strike - 1));
    expect(fx.cut).toHaveBeenCalledTimes(1);
  });

  it('give the katana no recoil, no shot and no ball', () => {
    const { combat, frame, ctl, fx, flashes, orbs, ids } = setup();
    frame(cutting(CUT.THRUST, 0));
    combat.step(cutting(CUT.THRUST, 0), cutting(CUT.THRUST, 24));
    frame(cutting(CUT.THRUST, 24));
    expect(ctl.pitch).toBe(0);
    expect(fx.fire).not.toHaveBeenCalled();
    expect([flashes, orbs()]).toEqual([[], []]);
    expect(ids()).not.toContain(SOUND.LASER);
  });
});

describe('the own hits with the katana', () => {
  it('play the hit mark and a faint zap, under the cut’s own sound, when the katana is in hand', () => {
    const { frame, ids, hud, audio } = setup();
    frame(cutting(CUT.SLASH, 20, { hits: 0 }));
    frame(cutting(CUT.SLASH, 19, { hits: 1 }));
    expect(ids()).toEqual([SOUND.HIT, SOUND.ZAP]);
    expect(audio.play.mock.calls.map(c => c[2])).toEqual([CUT_HIT.mark, CUT_HIT.zap]);
    expect(CUT_HIT.zap).toBeLessThanOrEqual(-12);
    expect(hud.hit).toHaveBeenCalledTimes(1);
  });

  it('play only the hit sound when the gun is in hand, though the katana is carried', () => {
    const { frame, ids } = setup();
    frame(player({ blade: true, wield: false, hits: 0 }));
    frame(player({ blade: true, wield: false, hits: 1 }));
    expect(ids()).toEqual([SOUND.HIT]);
  });

  it('play only the hit sound for a laser hit, and nothing for the others hits', () => {
    const { frame, ids } = setup();
    frame(player({ hits: 0 }), [cutting(CUT.SLASH, 20, { id: 2, hits: 0 })]);
    frame(player({ hits: 1 }), [cutting(CUT.SLASH, 20, { id: 2, hits: 1 })]);
    expect(ids()).toEqual([SOUND.HIT]);
  });

  it('feed the HUD with the katana carried and in hand', () => {
    const { frame, hud } = setup();
    frame(player({ ammo: 12, blade: true, wield: true }));
    expect(hud.vitals).toHaveBeenLastCalledWith(
      expect.any(Number),
      12,
      true,
      true,
      -1,
      false,
      0,
      false,
      -1,
      false,
      0,
      0,
      false,
      false,
      -1,
      -1,
      false,
      -1,
      false,
    );
    frame(player({ ammo: 12, blade: true, wield: false }));
    expect(hud.vitals).toHaveBeenLastCalledWith(
      expect.any(Number),
      12,
      true,
      false,
      -1,
      false,
      0,
      false,
      -1,
      false,
      0,
      0,
      false,
      false,
      -1,
      -1,
      false,
      -1,
      false,
    );
  });
});

describe('drawing and sheathing the katana', () => {
  it('play the ignition when it comes into the hand, at the press the first time, and the shing when it leaves it', () => {
    const { frame, audio } = setup();
    frame(player({ blade: true, wield: false }));
    frame(player({ blade: true, wield: true }));
    expect(audio.play).not.toHaveBeenCalled();
    for (let i = 0; i < 28; i++) {
      frame(player({ blade: true, wield: true }));
    }
    expect(audio.play).toHaveBeenLastCalledWith(SOUND.IGNITE, undefined, expect.any(Number), 1);
    frame(player({ blade: true, wield: true }));
    expect(audio.play).toHaveBeenCalledTimes(1);
    frame(player({ blade: true, wield: false }));
    expect(audio.play).toHaveBeenCalledWith(SOUND.KATANA_SHEATHE, undefined, expect.any(Number), 1);
    // The gun back in hand powers up.
    expect(audio.play).toHaveBeenLastCalledWith(SOUND.BOOT, undefined, expect.any(Number), 1);
    expect(audio.play).toHaveBeenCalledTimes(3);
  });

  it('play the swaps: the battery out and home, the capsule popped and screwed in three turns', () => {
    const { frame, ids } = setup();
    frame(player({ ammo: 40, mag: 0 }));
    for (let r = GUN_RELOAD; r >= 0; r--) {
      frame(player({ ammo: 40, mag: r ? 0 : 15, reload: r }));
    }
    expect(ids()).toEqual([
      SOUND.PISTOL_OUT,
      SOUND.PISTOL_IN,
      SOUND.PISTOL_HOME,
      SOUND.PISTOL_READY,
    ]);
    const rail = setup();
    rail.frame(player({ ammo: -1, rail: 160, railed: true, cap: 0 }));
    for (let r = RAIL_RELOAD; r >= 0; r--) {
      rail.frame(player({ ammo: -1, rail: 160, railed: true, cap: r ? 0 : 80, reload: r }));
    }
    expect(rail.ids()).toEqual([SOUND.POP, SOUND.SCREW, SOUND.SCREW, SOUND.SCREW, SOUND.BOOT]);
    // Slower than its press comes sooner, or its last tone would be shrill (2026-12-30).
    expect(rail.audio.play).toHaveBeenLastCalledWith(
      SOUND.BOOT,
      undefined,
      expect.any(Number),
      1.25,
    );
  });

  it('play nothing for the Hunter’s shoulder cannon but its shots: no hum, whine, pickup or boot as its shots come back (the user, 2026-11-24)', () => {
    const highline = build(MAPS.highline);
    const kit = KITS[ROLE.HUNTER];
    const t = setup();
    const loud = new Set<number>();
    const audio = {
      ...t.audio,
      loop: (id: number) => ({ set: (v: number) => void (v > 0 && loud.add(id)) }),
    };
    const combat = createCombat(
      highline,
      audio,
      t.hud,
      t.fx,
      t.tracer,
      t.ctl,
      t.balls,
      undefined,
      undefined,
      undefined,
      undefined,
      () => true,
    );
    // His cannon found on its rack, its battery full.
    const p = Object.assign(spawn(0, highline, 0, 0, kit), { id: 1, rail: 0, cap: kit.cap });
    let now = 1000;
    /** `n` ticks of the real step with `keys`, two frames each, as the client sees them. */
    const run = (keys: number, n: number) => {
      for (let k = 0; k < n; k++) {
        step(p, { seq: k, keys, yaw: 0, pitch: 0 }, highline, 0, true, [], kit);
        for (let f = 0; f < 2; f++) {
          combat.frame(VIEW, { ...p }, [], keys, 1 / 60, (now += 1000 / 60));
        }
      }
    };
    run(KEY.RAIL, 60);
    t.audio.play.mockClear();
    run(KEY.RAIL | KEY.FIRE, 120);
    // Its shots are spent: their sound is the step's (fired()), not the frame's.
    expect(p.shots).toBeGreaterThan(1);
    run(KEY.RAIL, 240);
    expect(t.ids()).toEqual([]);
    expect([...loud]).toEqual([]);
  });

  it('play the Hunter’s own rack of a harpoon bolt, not the battery’s swap', () => {
    const t = setup();
    const combat = createCombat(
      WORLD,
      t.audio,
      t.hud,
      t.fx,
      t.tracer,
      t.ctl,
      t.balls,
      undefined,
      undefined,
      undefined,
      undefined,
      () => true,
    );
    let now = 1000;
    const frame = (p: PlayerState) => combat.frame(VIEW, p, [], 0, 1 / 60, (now += 1000 / 60));
    frame(player({ ammo: 12, mag: 0, blade: true }));
    for (let r = GUN_RELOAD; r >= 0; r--) {
      frame(player({ ammo: 12, mag: r ? 0 : 1, blade: true, reload: r }));
    }
    expect(t.ids()).toContain(SOUND.HARPOON_RELOAD);
    expect(t.ids().filter(id => id === SOUND.HARPOON_RELOAD)).toHaveLength(1);
    expect(t.ids()).not.toContain(SOUND.EJECT);
    expect(t.ids()).not.toContain(SOUND.CLICK);
  });

  it('play the Hunter’s blades sliding out each time he takes them, after the press', () => {
    const t = setup();
    const combat = createCombat(
      WORLD,
      t.audio,
      t.hud,
      t.fx,
      t.tracer,
      t.ctl,
      t.balls,
      undefined,
      undefined,
      undefined,
      undefined,
      () => true,
    );
    let now = 1000;
    const frame = (p: PlayerState) => combat.frame(VIEW, p, [], 0, 1 / 60, (now += 1000 / 60));
    const draws = () => t.ids().filter(id => id === SOUND.HUNTER_BLADE_DRAW).length;
    // The harpoon in hand, then the blades, then the harpoon and the blades again (the user,
    // 2026-11-24: not only the first time).
    for (let take = 1; take <= 2; take++) {
      for (let i = 0; i < 30; i++) {
        frame(player({ ammo: 12, mag: 1, blade: true }));
      }
      frame(player({ ammo: 12, mag: 1, blade: true, wield: true }));
      // Not at once: after the press, with the blades (body.ts).
      expect(draws()).toBe(take - 1);
      for (let i = 0; i < 60 * pressAt(1) + 2; i++) {
        frame(player({ ammo: 12, mag: 1, blade: true, wield: true }));
      }
      expect(draws()).toBe(take);
    }
    // Heard: at full level. Its gain went through db() as 0, minus infinity decibels, and the
    // blades came out in silence (the user, 2026-11-25).
    const drawn = t.audio.play.mock.calls.filter(c => c[0] === SOUND.HUNTER_BLADE_DRAW);
    expect(drawn.map(c => c[2])).toEqual([0, 0]);
  });

  it('play the draw for a katana picked up with no gun, which is in hand at once', () => {
    const { frame, ids } = setup();
    frame(player({ ammo: -1 }));
    for (let i = 0; i < 29; i++) {
      frame(player({ ammo: -1, blade: true, wield: true }));
    }
    expect(ids()).toEqual([SOUND.IGNITE]);
  });

  it('play the draw of a blade spawned with in hand, on the very first frame', () => {
    const ninja = setup();
    for (let i = 0; i < 29; i++) {
      ninja.frame(player({ ammo: 12, blade: true, wield: true }));
    }
    expect(ninja.ids()).toEqual([SOUND.IGNITE]);
    const hunter = setup(() => true);
    for (let i = 0; i < 29; i++) {
      hunter.frame(player({ ammo: 12, mag: 1, blade: true, wield: true }));
    }
    expect(hunter.ids()).toEqual([SOUND.HUNTER_BLADE_DRAW]);
  });

  it('touch steel once as the own guard goes up, not while it is held or let go', () => {
    const { frame, ids } = setup();
    const at = (guard: number) => frame(player({ ammo: -1, blade: true, wield: true, guard }));
    at(0);
    ids().length = 0;
    const heard = () => ids().filter(id => id === SOUND.KATANA_GUARD).length;
    [1, 2, 20, 20, 56, 40].forEach(at);
    expect(heard()).toBe(1);
    // Up again out of its rest.
    at(20);
    expect(heard()).toBe(2);
  });

  it('play no sheath for a katana that is lost, going down', () => {
    const { frame, ids } = setup();
    frame(player({ ammo: -1, blade: true, wield: true }));
    ids().length = 0;
    frame(player({ ammo: -1, blade: false, wield: false, hp: 0, down: 60 }));
    expect(ids()).not.toContain(SOUND.KATANA_SHEATHE);
  });
});
