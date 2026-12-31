// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { at, EAST, NORTH, WEST } from '../../../test/yard';
import { DASH_SPEED } from '../../shared/constants/movement';
import { MAX_PITCH } from '../../shared/constants/core';
import { EV, KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { STILL } from '../../shared/physics';
import {
  DOUBLE_TAP_MS,
  WHEEL_MS,
  chosen,
  createInput,
  dashKeys,
  keyBit,
  CODES,
  owned,
  picked,
  slotted,
  turned,
  WEAPON,
  withWeapon,
} from './input';
import type { Controls } from './input';

describe('keyBit', () => {
  it('maps WASD and the arrows by code, and ignores the rest', () => {
    expect(keyBit('KeyW')).toBe(KEY.FORWARD);
    expect(keyBit('ArrowUp')).toBe(KEY.FORWARD);
    expect(keyBit('KeyS')).toBe(KEY.BACK);
    expect(keyBit('KeyA')).toBe(KEY.LEFT);
    expect(keyBit('ArrowRight')).toBe(KEY.RIGHT);
    expect(keyBit('Space')).toBe(KEY.JUMP);
    expect(keyBit('KeyX')).toBe(0);
  });

  it('maps Q to the dash (A on AZERTY), held like the jump', () => {
    expect(keyBit('KeyQ')).toBe(KEY.DASH);
  });

  it('maps Shift to the sprint and C to the crouch, and not Ctrl', () => {
    expect(keyBit('ShiftLeft')).toBe(KEY.SPRINT);
    expect(keyBit('ShiftRight')).toBe(KEY.SPRINT);
    expect(keyBit('KeyC')).toBe(KEY.CROUCH);
    // Ctrl+W closes the tab: the game must not ask for it.
    expect(keyBit('ControlLeft')).toBe(0);
  });

  it('maps E to the use key: in and out of a rover', () => {
    expect(keyBit('KeyE')).toBe(KEY.USE);
  });
});

const player = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ammo: 30,
  ...o,
});

describe('CODES', () => {
  it('lists every key the game reads: movement, weapons, mute, grenade and vision', () => {
    for (const code of ['KeyW', 'ArrowLeft', 'Space', 'ShiftRight', 'KeyC', 'KeyR', 'KeyE']) {
      expect(keyBit(code)).toBeGreaterThan(0);
      expect(CODES).toContain(code);
    }
    expect(CODES).toEqual(
      expect.arrayContaining([
        'Digit1',
        'Digit2',
        'Digit3',
        'Digit4',
        'Digit5',
        'Numpad5',
        'KeyM',
        'KeyG',
        'KeyP',
      ]),
    );
    // Nothing else: these keys do not map to a held bit or a weapon choice.
    const rest = CODES.filter(c => !keyBit(c) && picked(-1, c) < 0);
    expect(rest.sort()).toEqual(['KeyG', 'KeyM', 'KeyP', 'KeyV']);
  });
});

describe('the weapon choice', () => {
  const { GUN, BLADE, RAIL } = WEAPON;
  it('picks fists on 1, the katana on 2, the gun on 3, the rifle on 4, the rail gun on 5, the flak shotgun on 6 and the rocket launcher on 7, the numpad alike, and keeps the choice on any other key (the user, 2026-11-24, 2026-12-01)', () => {
    const order = [WEAPON.FISTS, BLADE, GUN, WEAPON.RIFLE, RAIL, WEAPON.FLAK, WEAPON.ROCKET];
    for (const pad of ['Digit', 'Numpad']) {
      // From every weapon in hand, the key's own included.
      for (const from of order) {
        expect([1, 2, 3, 4, 5, 6, 7].map(n => picked(from, `${pad}${n}`))).toEqual(order);
      }
    }
    expect(picked(RAIL, 'KeyW')).toBe(RAIL);
    expect(picked(RAIL, 'Digit8')).toBe(RAIL);
    expect([0, 1, 2, 3, 4, 5, 6].map(i => slotted(i))).toEqual(order);
    expect(withWeapon(KEY.FIRE, WEAPON.FISTS)).toBe(KEY.FIRE | KEY.FISTS);
    expect(withWeapon(KEY.FIRE, WEAPON.RIFLE)).toBe(KEY.FIRE | KEY.RIFLE);
    // The flak shotgun is asked for by RAIL and RIFLE together.
    expect(withWeapon(KEY.FIRE, WEAPON.FLAK)).toBe(KEY.FIRE | KEY.RAIL | KEY.RIFLE);
    // The rocket launcher by BLADE and RAIL.
    expect(withWeapon(KEY.FIRE, WEAPON.ROCKET)).toBe(KEY.FIRE | KEY.BLADE | KEY.RAIL);
    // The wheel goes round in the keys' order.
    const all = [true, true, true, true, true, true, true, true];
    expect(order.map(w => turned(w, 1, all))).toEqual([...order.slice(1), order[0]]);
    expect(order.map(w => turned(w, -1, all))).toEqual([order[6], ...order.slice(0, 6)]);
    // Without the flak shotgun the wheel skips its slot.
    expect(turned(RAIL, 1, [true, true, true, true, true, false, false])).toBe(WEAPON.FISTS);
  });

  it('has the marine take the flak shotgun from its rack into his hand, the Hunter his wrist laser, never the ninja (the user, 2026-12-01)', () => {
    expect(owned(player({ flak: 24 }))[WEAPON.FLAK]).toBe(true);
    expect(owned(player({ flak: -1 }))[WEAPON.FLAK]).toBe(false);
    expect(owned(player({ flak: 24 }), true)[WEAPON.FLAK]).toBe(false);
    expect(chosen(GUN, player({ flak: -1 }), player({ flak: 24 }))).toBe(WEAPON.FLAK);
    // The ninja's sixth key is his crossbow (the user, 2026-12-31), which the Hunter never has.
    expect(picked(BLADE, 'Digit6', true)).toBe(WEAPON.ROCKET);
    const bolts = player({ blade: true, rockets: 30, flak: 90 });
    // His bolts carried are in `flak`: never a shotgun.
    expect(owned(bolts, true)[WEAPON.FLAK]).toBe(false);
    expect(owned(bolts, true)[WEAPON.ROCKET]).toBe(true);
    expect(owned(player({ blade: true, rockets: -1 }), true)[WEAPON.ROCKET]).toBe(false);
    expect(owned(bolts, true, true)[WEAPON.ROCKET]).toBe(false);
    expect(chosen(BLADE, player({ blade: true, rockets: -1 }), bolts, true)).toBe(WEAPON.ROCKET);
    // The Hunter's wrist laser, in the shotgun's place, is on 3.
    const found = owned(player({ blade: true, ammo: -1, flak: 120 }), true, true);
    expect(found[WEAPON.FLAK]).toBe(true);
    expect(picked(BLADE, 'Digit3', true, true)).toBe(WEAPON.FLAK);
    expect(turned(BLADE, 1, found, true, true)).toBe(WEAPON.FLAK);
    expect(turned(BLADE, -1, found, true, true)).toBe(WEAPON.FLAK);
    const [was, now] = [-1, 120].map(flak => player({ blade: true, flak }));
    expect(chosen(BLADE, was, now, true, true)).toBe(WEAPON.FLAK);
  });

  it('gives the Hunter his wrist laser on 3 and his harpoon on 6, the wheel in that order (the user, 2026-12-30)', () => {
    const order = [BLADE, WEAPON.SIDE, WEAPON.FLAK, RAIL, WEAPON.RIFLE, GUN];
    for (const pad of ['Digit', 'Numpad']) {
      expect([1, 2, 3, 4, 5, 6].map(n => picked(BLADE, `${pad}${n}`, true, true))).toEqual(order);
    }
    expect(picked(RAIL, 'Digit7', true, true)).toBe(RAIL);
    // The wire's keys have not moved.
    expect([WEAPON.FLAK, GUN].map(w => withWeapon(0, w))).toEqual([KEY.RAIL | KEY.RIFLE, 0]);
    const all = owned(undefined, true, true);
    expect(order.map(w => turned(w, 1, all, true, true))).toEqual([...order.slice(1), BLADE]);
    expect(order.map(w => turned(w, -1, all, true, true))).toEqual([GUN, ...order.slice(0, 5)]);
  });

  it('gives a class with its own arsenal its five slots, the wheel in that order (the user, 2026-11-26)', () => {
    const SIDE = WEAPON.SIDE;
    const order = [BLADE, SIDE, GUN, RAIL, WEAPON.RIFLE];
    expect([0, 1, 2, 3, 4].map(i => slotted(i, true))).toEqual(order);
    ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].forEach((code, i) =>
      expect(picked(GUN, code, true), code).toBe(order[i]),
    );
    // The numpad is the digits, for him as for the others.
    ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5'].forEach((code, i) =>
      expect(picked(GUN, code, true), code).toBe(order[i]),
    );
    expect(picked(RAIL, 'Digit7', true)).toBe(RAIL);
    // On the wire: the pistol is KEY.FISTS, which he never has, and the harpoon no weapon key.
    expect(withWeapon(KEY.FIRE, SIDE)).toBe(KEY.FIRE | KEY.FISTS);
    expect(withWeapon(KEY.FIRE, GUN)).toBe(KEY.FIRE);
    const all = owned(player({ ammo: 12, blade: true, rail: 0, rifle: 0, side: 60 }), true);
    expect(order.map(w => turned(w, 1, all, true))).toEqual([...order.slice(1), order[0]]);
    expect(order.map(w => turned(w, -1, all, true))).toEqual([order[4], ...order.slice(0, 4)]);
    // The wheel skips what he has not found: the harpoon and the cannon alone here.
    const some = owned(player({ ammo: 12, blade: true, rail: 0 }), true);
    expect(turned(BLADE, 1, some, true)).toBe(GUN);
    expect(turned(GUN, 1, some, true)).toBe(RAIL);
    expect(turned(BLADE, -1, some, true)).toBe(RAIL);
    expect(turned(RAIL, 1, some, true)).toBe(BLADE);
  });

  it('gives the Hunter no fists, his pistol his alone, and his blades first (the user, 2026-11-26)', () => {
    expect(owned(player({ ammo: 12, blade: true, rail: 0, rifle: 0, side: 60 }), true)).toEqual([
      true,
      true,
      true,
      true,
      false,
      true,
      false,
      false,
    ]);
    expect(owned(player({ blade: true, side: -1 }), true)[WEAPON.SIDE]).toBe(false);
    // A marine never has it, whatever the field says, and keeps his fists.
    expect(owned(player({ side: 60 }))[WEAPON.SIDE]).toBe(false);
    expect(owned(player())[WEAPON.FISTS]).toBe(true);
    expect(chosen(GUN, player({ down: 30 }), player({ down: 1 }), true)).toBe(BLADE);
    const armed = player({ ammo: 12, blade: true, rail: 0, wield: true });
    expect(chosen(WEAPON.FISTS, armed, armed, true)).toBe(BLADE);
  });

  it('puts the rifle in the landing’s marine’s hands at each spawn, and leaves him his choice after', () => {
    const armed = player({ ammo: 60, rifle: 90 });
    const { RIFLE } = WEAPON;
    expect(chosen(GUN, undefined, armed, false, false, RIFLE)).toBe(RIFLE);
    expect(chosen(GUN, armed, player({ down: 90 }), false, false, RIFLE)).toBe(RIFLE);
    expect(chosen(RIFLE, armed, armed, false, false, RIFLE)).toBe(RIFLE);
    expect(chosen(GUN, armed, armed, false, false, RIFLE)).toBe(GUN);
    // Everywhere else, the gun.
    expect(chosen(RIFLE, armed, player({ down: 90 }))).toBe(GUN);
  });

  it('puts the caves’ second weapon in his hand after a death, once found, and not before', () => {
    const { RIFLE, SIDE } = WEAPON;
    const lying = player({ down: 1 });
    const pistol = player({ ammo: 60 });
    const rifle = player({ ammo: 60, rifle: 90 });
    expect(chosen(GUN, lying, pistol, false, false, GUN, RIFLE)).toBe(GUN);
    expect(chosen(GUN, lying, rifle, false, false, GUN, RIFLE)).toBe(RIFLE);
    // His choice while he is up.
    expect(chosen(GUN, rifle, rifle, false, false, GUN, RIFLE)).toBe(GUN);
    const blade = player({ ammo: -1, blade: true, wield: true });
    expect(chosen(BLADE, lying, blade, true, false, GUN, SIDE)).toBe(BLADE);
    expect(chosen(BLADE, lying, { ...blade, side: 6 }, true, false, GUN, SIDE)).toBe(SIDE);
    expect(chosen(BLADE, lying, { ...blade, side: 6 }, true, true, GUN, GUN)).toBe(BLADE);
    expect(chosen(BLADE, lying, { ...blade, ammo: 3 }, true, true, GUN, GUN)).toBe(GUN);
  });

  it('brings the Hunter each weapon he finds on a rack to hand, and not a refill (the user, 2026-11-26)', () => {
    const blades = player({ blade: true, wield: true, ammo: -1 });
    const harpoon = player({ blade: true, ammo: 12, mag: 1 });
    expect(chosen(BLADE, blades, harpoon, true)).toBe(GUN);
    const cannon = player({ blade: true, ammo: 12, rail: 0 });
    expect(chosen(GUN, harpoon, cannon, true)).toBe(RAIL);
    const disc = player({ blade: true, ammo: 12, rail: 0, rifle: 0 });
    expect(chosen(RAIL, cannon, disc, true)).toBe(WEAPON.RIFLE);
    // Bolts again from the rack, or the disc back in his hand: the choice stays.
    expect(chosen(BLADE, player({ blade: true, ammo: 1 }), harpoon, true)).toBe(BLADE);
    expect(chosen(BLADE, player({ ...disc, clip: 40 }), disc, true)).toBe(BLADE);
    // His pistol from the gun rack.
    const side = player({ ...disc, side: 60 });
    expect(chosen(BLADE, disc, side, true)).toBe(WEAPON.SIDE);
    expect(chosen(BLADE, player({ ...side, side: 3 }), side, true)).toBe(BLADE);
  });

  it('sets KEY.BLADE exactly while the katana is chosen, KEY.RAIL while the rail gun is', () => {
    expect(withWeapon(KEY.FORWARD | KEY.FIRE, BLADE)).toBe(KEY.FORWARD | KEY.FIRE | KEY.BLADE);
    expect(withWeapon(KEY.FORWARD | KEY.FIRE, RAIL)).toBe(KEY.FORWARD | KEY.FIRE | KEY.RAIL);
    expect(withWeapon(KEY.FORWARD | KEY.FIRE, GUN)).toBe(KEY.FORWARD | KEY.FIRE);
    expect(withWeapon(KEY.BLADE, GUN)).toBe(KEY.BLADE);
  });

  it('switches to the katana or the rail gun when it is picked up, once, and keeps the choice after', () => {
    const gun = player();
    const both = player({ blade: true });
    expect(chosen(GUN, gun, both)).toBe(BLADE);
    // Switching back to the gun by hand sticks: the next steps are not a pickup.
    expect(chosen(GUN, both, both)).toBe(GUN);
    expect(chosen(BLADE, both, both)).toBe(BLADE);
    expect(chosen(WEAPON.FISTS, gun, both)).toBe(WEAPON.FISTS);
    expect(chosen(GUN, undefined, player({ blade: true, wield: true }))).toBe(BLADE);
    expect(chosen(GUN, both, player({ blade: true, rail: 10 }))).toBe(RAIL);
  });

  it('does not switch to the katana at the first state, or when it was already carried', () => {
    expect(chosen(GUN, undefined, player({ blade: true }))).toBe(GUN);
    expect(chosen(GUN, player({ blade: true }), player({ blade: true }))).toBe(GUN);
  });

  it('does not go back to the gun when the gun is picked up later', () => {
    const blade = player({ blade: true, ammo: -1 });
    const both = player({ blade: true, ammo: 30 });
    expect(chosen(BLADE, blade, both)).toBe(BLADE);
    expect(chosen(GUN, blade, both)).toBe(GUN);
  });

  it('goes back to the gun on losing every weapon, going down', () => {
    const both = player({ blade: true, rail: 3 });
    expect(chosen(RAIL, both, player({ blade: false, ammo: -1, down: 60 }))).toBe(GUN);
    // Losing only some of them is not that.
    expect(chosen(BLADE, both, player({ blade: false }))).toBe(BLADE);
    expect(chosen(BLADE, both, player({ blade: true, ammo: -1 }))).toBe(BLADE);
    expect(chosen(RAIL, both, player({ ammo: -1, rail: 3 }))).toBe(RAIL);
    expect(chosen(BLADE, both, undefined)).toBe(GUN);
  });

  it('turns the wheel to the next weapon he has, either way', () => {
    expect(turned(GUN, 1, [true, true, true])).toBe(RAIL);
    expect(turned(GUN, -1, [true, true, true])).toBe(BLADE);
    expect(turned(GUN, 1, [true, false, true])).toBe(RAIL);
    expect(turned(RAIL, 1, [true, false, true])).toBe(GUN);
    expect(turned(BLADE, 1, [false, true, false])).toBe(BLADE);
  });
});

describe('createInput', () => {
  let canvas: HTMLCanvasElement;
  let ctl: Controls;
  const lock = (on: boolean) => {
    Object.defineProperty(document, 'pointerLockElement', {
      value: on ? canvas : null,
      configurable: true,
    });
    document.dispatchEvent(new Event('pointerlockchange'));
  };
  const key = (type: string, code: string, repeat = false) =>
    document.dispatchEvent(new KeyboardEvent(type, { code, repeat, cancelable: true }));
  const move = (movementX: number, movementY: number) => {
    const e = new MouseEvent('mousemove');
    Object.defineProperties(e, {
      movementX: { value: movementX },
      movementY: { value: movementY },
    });
    document.dispatchEvent(e);
  };

  const make = (onMute?: () => void, onPixel?: () => void) => {
    canvas = document.createElement('canvas');
    document.body.append(canvas);
    ctl = createInput(canvas, onMute, onPixel);
  };
  afterEach(() => {
    ctl.destroy();
    canvas.remove();
    lock(false);
  });

  it('guards with the katana on the right button or G held, and cuts its arc on a quick second press (the user, 2026-12-26)', () => {
    let now = 1000;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    make();
    lock(true);
    ctl.track(undefined, { ...STILL, blade: true, wield: true } as PlayerState);
    ctl.weapon = WEAPON.BLADE;
    const mouse = (type: string) => document.dispatchEvent(new MouseEvent(type, { button: 2 }));
    for (const [press, release] of [
      [() => mouse('mousedown'), () => mouse('mouseup')],
      [() => key('keydown', 'KeyG'), () => key('keyup', 'KeyG')],
    ]) {
      now += 1000;
      press();
      expect([ctl.take(), ctl.take()]).toEqual([KEY.GUARD, KEY.GUARD]);
      release();
      expect(ctl.take()).toBe(KEY.BLADE);
      now += 150;
      press();
      expect([ctl.take(), ctl.take()]).toEqual([KEY.GUARD | KEY.SPECIAL, KEY.GUARD]);
      release();
      // A third press starts over, and so does a slow one.
      now += 150;
      press();
      expect(ctl.take()).toBe(KEY.GUARD);
      release();
      now += 1000;
      press();
      expect(ctl.take()).toBe(KEY.GUARD);
      release();
    }
    clock.mockRestore();
  });

  it('takes the right button for G with every weapon and at a ship’s stick, the xeno’s for its tail', () => {
    make();
    lock(true);
    const right = () => {
      document.dispatchEvent(new MouseEvent('mousedown', { button: 2 }));
      document.dispatchEvent(new MouseEvent('mouseup', { button: 2 }));
      return ctl.take();
    };
    const g = () => {
      key('keydown', 'KeyG');
      key('keyup', 'KeyG');
      return ctl.take();
    };
    ctl.weapon = WEAPON.RIFLE;
    expect(right()).toBe(g());
    expect(right() & KEY.SPECIAL).toBe(KEY.SPECIAL);
    ctl.pilot = true;
    expect(right()).toBe(g());
    expect(right() & KEY.SPECIAL).toBe(KEY.SPECIAL);
    ctl.pilot = false;
    ctl.weapon = WEAPON.GUN;
    expect(right()).toBe(g());
    // A fresh one: a second right click this soon is the tail's double click.
    ctl.destroy();
    make();
    lock(true);
    ctl.beast = true;
    expect(right()).toBe(KEY.BLADE);
  });

  it('selects fists from 1 on the main keyboard and maps the number pad as the digits', () => {
    make();
    lock(true);
    key('keydown', 'Digit1');
    expect(ctl.weapon).toBe(WEAPON.FISTS);
    expect(ctl.take() & KEY.FISTS).toBe(KEY.FISTS);
    key('keyup', 'Digit1');
    for (const [code, weapon] of [
      ['Numpad2', WEAPON.BLADE],
      ['Numpad3', WEAPON.GUN],
      ['Numpad4', WEAPON.RIFLE],
      ['Numpad5', WEAPON.RAIL],
      ['Numpad1', WEAPON.FISTS],
    ] as const) {
      key('keydown', code);
      expect(ctl.weapon).toBe(weapon);
      key('keyup', code);
    }
  });

  it('holds the xeno’s tail on G while it is down, and lets it go only at the release', () => {
    make();
    lock(true);
    ctl.beast = true;
    key('keydown', 'KeyG');
    // An auto-repeat is still the hold, not a fresh press.
    key('keydown', 'KeyG', true);
    expect([ctl.take(), ctl.take(), ctl.take()]).toEqual([KEY.BLADE, KEY.BLADE, KEY.BLADE]);
    key('keyup', 'KeyG');
    expect(ctl.take()).toBe(0);
    // A second press this soon is the tail's special, as a double right click.
    key('keydown', 'KeyG');
    expect(ctl.take()).toBe(KEY.BLADE | KEY.SPECIAL);
    // A lost lock lets it go.
    lock(false);
    expect(ctl.take()).toBe(0);
  });

  it('holds KEY.USE while E is down, on every step, and drops it at the release', () => {
    make();
    lock(true);
    key('keydown', 'KeyE');
    expect(ctl.keys & KEY.USE).toBe(KEY.USE);
    expect([ctl.take(), ctl.take()]).toEqual([KEY.USE, KEY.USE]);
    key('keyup', 'KeyE');
    expect(ctl.keys & KEY.USE).toBe(0);
    expect(ctl.take()).toBe(0);
  });

  it('does not take E without the pointer lock', () => {
    make();
    key('keydown', 'KeyE');
    expect(ctl.keys).toBe(0);
  });

  it('ignores the mouse and the keys until the pointer is locked', () => {
    make();
    move(100, 100);
    key('keydown', 'KeyW');
    expect([ctl.yaw, ctl.pitch, ctl.keys]).toEqual([0, 0, 0]);
  });

  it('turns right with the mouse right, looks up with the mouse up', () => {
    make();
    lock(true);
    move(100, -40);
    expect(ctl.yaw).toBeCloseTo(2 * Math.PI - 0.25);
    expect(ctl.pitch).toBeCloseTo(0.1);
  });

  it('clamps the pitch and wraps the yaw into [0, 2π)', () => {
    make();
    lock(true);
    move(0, -1e6);
    expect(ctl.pitch).toBe(MAX_PITCH);
    move(0, 1e6);
    expect(ctl.pitch).toBe(-MAX_PITCH);
    move(-1e6, 0);
    expect(ctl.yaw).toBeGreaterThanOrEqual(0);
    expect(ctl.yaw).toBeLessThan(2 * Math.PI);
  });

  it('holds keys while down and combines them', () => {
    make();
    lock(true);
    key('keydown', 'KeyW');
    key('keydown', 'Space');
    expect(ctl.keys).toBe(KEY.FORWARD | KEY.JUMP);
    key('keyup', 'KeyW');
    expect(ctl.keys).toBe(KEY.JUMP);
  });

  it('sprints on Shift and crouches on C, together with the move keys', () => {
    make();
    lock(true);
    for (const code of ['KeyW', 'ShiftLeft', 'KeyC']) {
      key('keydown', code);
    }
    expect(ctl.keys).toBe(KEY.FORWARD | KEY.SPRINT | KEY.CROUCH);
    key('keyup', 'ShiftLeft');
    key('keyup', 'KeyC');
    expect(ctl.keys).toBe(KEY.FORWARD);
  });

  describe('the dash', () => {
    let clock = 0;
    beforeEach(() => {
      clock = 1000;
      vi.spyOn(performance, 'now').mockImplementation(() => clock);
    });
    afterEach(() => vi.restoreAllMocks());

    /** A press and a release of `code`, `gap` ms after the last one began. */
    const tap = (code: string, gap = 0) => {
      clock += gap;
      key('keydown', code);
      key('keyup', code);
    };
    const DIRS: [string, string, number][] = [
      ['KeyW', 'ArrowUp', KEY.FORWARD],
      ['KeyS', 'ArrowDown', KEY.BACK],
      ['KeyA', 'ArrowLeft', KEY.LEFT],
      ['KeyD', 'ArrowRight', KEY.RIGHT],
    ];

    it('previews a queued dash without consuming it', () => {
      make();
      lock(true);
      tap('KeyW');
      tap('KeyW', 100);
      expect(ctl.peek()).toBe(KEY.FORWARD | KEY.DASH);
      expect(ctl.peek()).toBe(KEY.FORWARD | KEY.DASH);
      expect(ctl.take()).toBe(KEY.FORWARD | KEY.DASH);
      expect(ctl.take()).toBe(0);
    });

    it.each(
      DIRS.flatMap(
        ([wasd, arrow, bit]) =>
          [
            [wasd, bit],
            [arrow, bit],
          ] as [string, number][],
      ),
    )('a double tap of %s sends one step with DASH and that direction alone', (code, bit) => {
      make();
      lock(true);
      tap(code);
      expect(ctl.take()).toBe(0);
      tap(code, DOUBLE_TAP_MS - 10);
      expect(ctl.take()).toBe(bit | KEY.DASH);
      // Once: the next step has no dash.
      expect(ctl.take()).toBe(0);
    });

    it('is slow to be one: a second press after the window is a first tap', () => {
      make();
      lock(true);
      tap('KeyW');
      tap('KeyW', DOUBLE_TAP_MS + 10);
      expect(ctl.take()).toBe(0);
      // And it starts a window of its own.
      tap('KeyW', 100);
      expect(ctl.take()).toBe(KEY.FORWARD | KEY.DASH);
    });

    it('needs the same key twice, not two different ones, and does not chain into a third tap', () => {
      make();
      lock(true);
      tap('KeyW');
      tap('KeyD', 50);
      expect(ctl.take()).toBe(0);
      tap('KeyW', 50);
      expect(ctl.take()).toBe(KEY.FORWARD | KEY.DASH);
      tap('KeyW', 50);
      expect(ctl.take()).toBe(0);
    });

    it('does not repeat while the key is held, with or without auto-repeat events', () => {
      make();
      lock(true);
      key('keydown', 'KeyW');
      for (let k = 0; k < 5; k++) {
        clock += 40;
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', repeat: true }));
        key('keydown', 'KeyW');
      }
      expect(ctl.take()).toBe(KEY.FORWARD);
      expect(ctl.take()).toBe(KEY.FORWARD);
    });

    it('keeps moving after the dash while the second press is held, and sends the tapped direction only', () => {
      make();
      lock(true);
      key('keydown', 'KeyW');
      key('keydown', 'ShiftLeft');
      // Back, twice, with forward held: the dash goes back, the other keys wait one step.
      tap('KeyS');
      tap('KeyS', 100);
      key('keydown', 'KeyS');
      expect(ctl.take()).toBe(KEY.BACK | KEY.DASH | KEY.SPRINT);
      expect(ctl.take()).toBe(KEY.FORWARD | KEY.BACK | KEY.SPRINT);
      expect(ctl.keys).toBe(KEY.FORWARD | KEY.BACK | KEY.SPRINT);
    });

    it.each([
      ['KeyW', KEY.FORWARD],
      ['KeyA', KEY.LEFT],
      ['KeyD', KEY.RIGHT],
      ['KeyS', KEY.BACK],
    ])('of %s as the xeno is a dash that way, as a man’s: no charge', (code, bit) => {
      make();
      lock(true);
      ctl.beast = true;
      tap(code);
      tap(code, 50);
      expect(ctl.take()).toBe(bit | KEY.DASH);
      expect(ctl.take()).toBe(0);
    });

    it('is not on E, nor on the right button, nor on a double tap of another key', () => {
      make();
      lock(true);
      tap('KeyE');
      tap('KeyE', 50);
      for (const type of ['mousedown', 'mousedown', 'mouseup']) {
        document.dispatchEvent(new MouseEvent(type, { button: 2, cancelable: true }));
      }
      tap('Space');
      tap('Space', 50);
      // The right button is G: SPECIAL, no dash.
      expect([ctl.take(), ctl.keys]).toEqual([KEY.SPECIAL, 0]);
      const menu = new MouseEvent('contextmenu', { cancelable: true });
      document.dispatchEvent(menu);
      expect(menu.defaultPrevented).toBe(false);
    });

    it('is dropped with the lock, and does nothing without it', () => {
      make();
      tap('KeyW');
      tap('KeyW', 50);
      expect(ctl.take()).toBe(0);
      lock(true);
      tap('KeyW', 50);
      tap('KeyW', 50);
      lock(false);
      expect(ctl.take()).toBe(0);
      lock(true);
      // The first tap of a window is forgotten too.
      tap('KeyA');
      lock(false);
      lock(true);
      tap('KeyA', 50);
      expect(ctl.take()).toBe(0);
    });

    it('is a dash that way in the physics, whatever else is held', () => {
      // Facing north, forward held, sprinting: a double tap of back, left or right.
      for (const [code, vx, vz] of [
        ['KeyS', 0, DASH_SPEED],
        ['KeyA', -DASH_SPEED, 0],
        ['KeyD', DASH_SPEED, 0],
        ['KeyW', 0, -DASH_SPEED],
      ] as const) {
        make();
        lock(true);
        key('keydown', 'KeyW');
        key('keydown', 'ShiftLeft');
        tap(code);
        tap(code, 80);
        key('keydown', code);
        const s = at(0, 0, NORTH);
        s.step(ctl.take(), NORTH);
        expect(s.p.ev & EV.DASH, code).toBe(EV.DASH);
        expect(s.p.vx, code).toBeCloseTo(vx, 4);
        expect(s.p.vz, code).toBeCloseTo(vz, 4);
        ctl.destroy();
        canvas.remove();
        lock(false);
      }
      // Relative to the view: facing west, back is east; facing east, left is north.
      const w = at(0, 0, WEST);
      w.step(dashKeys(KEY.FORWARD, KEY.BACK), WEST);
      expect(w.p.vx).toBeCloseTo(DASH_SPEED, 4);
      const e = at(0, 0, EAST);
      e.step(dashKeys(KEY.FORWARD | KEY.RIGHT, KEY.LEFT), EAST);
      expect(e.p.vz).toBeCloseTo(-DASH_SPEED, 4);
    });
  });

  describe('the trigger', () => {
    const button = (type: string, b: number) =>
      document.dispatchEvent(new MouseEvent(type, { button: b }));

    it('is the left button: held while it is down, under the lock', () => {
      make();
      lock(true);
      button('mousedown', 0);
      expect(ctl.keys).toBe(KEY.FIRE);
      expect(KEY.FIRE).toBe(256);
      key('keydown', 'KeyW');
      expect(ctl.keys).toBe(KEY.FIRE | KEY.FORWARD);
      expect(ctl.take()).toBe(KEY.FIRE | KEY.FORWARD);
      button('mouseup', 0);
      expect(ctl.keys).toBe(KEY.FORWARD);
    });

    it('scopes the Hunter’s harpoon while the right button or G is held, and only the left button fires it', () => {
      make();
      lock(true);
      Object.assign(ctl, { hunter: true, own: true, canScope: true, weapon: WEAPON.GUN });
      button('mousedown', 2);
      expect(ctl.scoped).toBe(true);
      expect(ctl.take()).toBe(0);
      button('mouseup', 2);
      expect(ctl.scoped).toBe(false);
      // Letting go of the scope does not fire: no G, no burst, no shot.
      expect(ctl.take()).toBe(0);
      key('keydown', 'KeyG');
      expect(ctl.scoped).toBe(true);
      button('mousedown', 0);
      expect(ctl.take()).toBe(KEY.FIRE);
      button('mouseup', 0);
      key('keyup', 'KeyG');
      expect(ctl.scoped).toBe(false);
      expect(ctl.take()).toBe(0);
    });

    it('zooms a bunker’s gun with the right button or G, whatever weapon he came with', () => {
      make();
      lock(true);
      const rifle = { down: 0, rifled: true, rifle: 30, ammo: -1 } as PlayerState;
      Object.assign(ctl, { mounted: true, weapon: WEAPON.RIFLE });
      button('mousedown', 2);
      ctl.track(rifle, rifle);
      expect(ctl.scoped).toBe(true);
      // No grenade goes with it.
      expect(ctl.take() & KEY.SPECIAL).toBe(0);
      button('mouseup', 2);
      expect(ctl.scoped).toBe(false);
      key('keydown', 'KeyG');
      expect(ctl.scoped).toBe(true);
      // Off the gun, the rifle has no zoom.
      ctl.mounted = false;
      ctl.track(rifle, rifle);
      expect(ctl.scoped).toBe(false);
    });

    it('scopes the ninja’s yumi the same way, and G sends no special', () => {
      make();
      lock(true);
      Object.assign(ctl, { hunter: false, own: true, canScope: true, weapon: WEAPON.GUN });
      key('keydown', 'KeyG');
      expect(ctl.scoped).toBe(true);
      expect(ctl.take() & KEY.SPECIAL).toBe(0);
      key('keyup', 'KeyG');
      expect(ctl.scoped).toBe(false);
      button('mousedown', 2);
      expect(ctl.scoped).toBe(true);
      button('mouseup', 2);
      expect(ctl.scoped).toBe(false);
    });

    it('scopes the ninja’s crossbow the same way (2026-12-31)', () => {
      make();
      lock(true);
      Object.assign(ctl, { hunter: false, own: true, canScope: true, weapon: WEAPON.ROCKET });
      key('keydown', 'KeyG');
      expect(ctl.scoped).toBe(true);
      expect(ctl.take() & KEY.SPECIAL).toBe(0);
      key('keyup', 'KeyG');
      button('mousedown', 2);
      expect(ctl.scoped).toBe(true);
      button('mouseup', 2);
      expect(ctl.scoped).toBe(false);
      // The marine's launcher has no scope.
      Object.assign(ctl, { own: false });
      button('mousedown', 2);
      expect(ctl.scoped).toBe(false);
    });

    it('is not on the right button, nor the middle one', () => {
      make();
      lock(true);
      button('mousedown', 2);
      button('mousedown', 1);
      expect(ctl.keys).toBe(0);
      button('mousedown', 0);
      button('mouseup', 2);
      expect(ctl.keys).toBe(KEY.FIRE);
    });

    it('does nothing before the lock: the click that takes it does not fire', () => {
      make();
      button('mousedown', 0);
      expect(ctl.keys).toBe(0);
    });

    it('lets go with the button even if the lock is lost first, and with the lock and the window', () => {
      make();
      lock(true);
      button('mousedown', 0);
      lock(false);
      expect(ctl.keys).toBe(0);
      lock(true);
      button('mousedown', 0);
      window.dispatchEvent(new Event('blur'));
      expect(ctl.keys).toBe(0);
      lock(true);
      button('mousedown', 0);
      lock(false);
      button('mouseup', 0);
      expect(ctl.keys).toBe(0);
    });

    it('is not a dash, nor a move: only the fire bit', () => {
      make();
      lock(true);
      button('mousedown', 0);
      expect(ctl.keys & ~KEY.FIRE).toBe(0);
    });

    it('gives each pistol click its press and its release, however fast (the user, 2026-12-12)', () => {
      make();
      lock(true);
      // Two whole clicks between two steps: none is lost, none merges with the next.
      for (let k = 0; k < 2; k++) {
        button('mousedown', 0);
        button('mouseup', 0);
      }
      expect([0, 1, 2, 3, 4].map(() => ctl.take())).toEqual([KEY.FIRE, 0, KEY.FIRE, 0, 0]);
      // Let go and pressed again between two steps: the release is seen, then the hold.
      button('mousedown', 0);
      expect(ctl.take()).toBe(KEY.FIRE);
      button('mouseup', 0);
      button('mousedown', 0);
      expect([0, 1, 2].map(() => ctl.take())).toEqual([0, KEY.FIRE, KEY.FIRE]);
      // The lock lost drops what waits.
      button('mouseup', 0);
      button('mousedown', 0);
      lock(false);
      expect([0, 1].map(() => ctl.take())).toEqual([0, 0]);
    });

    it('sends G with the rifle chosen as SPECIAL and RIFLE on one step: a grenade', () => {
      make();
      lock(true);
      ctl.weapon = WEAPON.RIFLE;
      button('mousedown', 0);
      button('mouseup', 0);
      expect(ctl.take()).toBe(KEY.RIFLE);
      button('mousedown', 0);
      expect(ctl.take()).toBe(KEY.FIRE | KEY.RIFLE);
      button('mouseup', 0);
      key('keydown', 'KeyG');
      expect(ctl.take()).toBe(KEY.SPECIAL | KEY.RIFLE);
      // Held, G is one grenade: the next steps carry nothing of it, auto-repeat included.
      key('keydown', 'KeyG', true);
      expect(ctl.take()).toBe(KEY.RIFLE);
      key('keyup', 'KeyG');
    });

    it('holds SPECIAL with the rocket launcher in hand while the right button or G is down, one step with another gun', () => {
      make();
      lock(true);
      const right = (type: 'mousedown' | 'mouseup') => button(type, 2);
      const g = (type: 'keydown' | 'keyup') => key(type, 'KeyG');
      const special = () => [0, 1, 2].map(() => !!(ctl.take() & KEY.SPECIAL));
      ctl.track(
        player({ rockets: 30, flak: 90, ammo: 9 }),
        player({ rockets: 30, flak: 90, ammo: 9 }),
      );
      for (const [down, up] of [
        [() => right('mousedown'), () => right('mouseup')],
        [() => g('keydown'), () => g('keyup')],
      ]) {
        ctl.weapon = WEAPON.ROCKET;
        down();
        expect(special()).toEqual([true, true, true]);
        up();
        expect(special()).toEqual([false, false, false]);
        // A click between two steps still counts once.
        down();
        up();
        expect(special()).toEqual([true, false, false]);
        ctl.weapon = WEAPON.GUN;
        down();
        expect(special()).toEqual([true, false, false]);
        up();
      }
      // Both down: held until both are up.
      ctl.weapon = WEAPON.ROCKET;
      right('mousedown');
      g('keydown');
      right('mouseup');
      expect(special()).toEqual([true, true, true]);
      g('keyup');
      expect(special()).toEqual([false, false, false]);
    });

    it('sends SPECIAL on the right button with the ninja’s kusarigama, his yumi alone zooming', () => {
      make();
      lock(true);
      [ctl.own, ctl.canScope, ctl.weapon] = [true, true, WEAPON.RAIL];
      button('mousedown', 2);
      button('mouseup', 2);
      expect(ctl.take()).toBe(KEY.RAIL | KEY.SPECIAL);
      expect([ctl.take(), ctl.scoped]).toEqual([KEY.RAIL, false]);
    });

    it('sends no special on a double click with any other weapon than the katana', () => {
      make();
      lock(true);
      for (const weapon of Object.values(WEAPON).filter(w => w != WEAPON.BLADE)) {
        ctl.weapon = weapon;
        for (let n = 0; n < 2; n++) {
          button('mousedown', 0);
          button('mouseup', 0);
        }
        expect(ctl.take() & KEY.SPECIAL, `weapon ${weapon}`).toBe(0);
      }
    });

    it('sends the guard with the katana chosen while G or the right button is held, and one step of FIRE and SPECIAL on a double click', () => {
      make();
      lock(true);
      ctl.weapon = WEAPON.BLADE;
      for (let n = 0; n < 2; n++) {
        button('mousedown', 0);
        button('mouseup', 0);
      }
      expect(ctl.take()).toBe(KEY.FIRE | KEY.SPECIAL | KEY.BLADE);
      expect(ctl.take()).toBe(KEY.BLADE);
      key('keydown', 'KeyG');
      expect(ctl.take()).toBe(KEY.GUARD);
      key('keyup', 'KeyG');
      expect(ctl.take()).toBe(KEY.BLADE);
      lock(false);
      lock(true);
      button('mousedown', 2);
      // Held, the right button is the guard (the user, 2026-12-26).
      expect(ctl.take()).toBe(KEY.GUARD);
      expect(ctl.take()).toBe(KEY.GUARD);
      button('mouseup', 2);
      lock(false);
      button('mousedown', 2);
      expect(ctl.take()).toBe(KEY.BLADE);
    });
  });

  it('calls onMute once per press of M, by code, under the lock only', () => {
    let n = 0;
    make(() => n++);
    key('keydown', 'KeyM');
    expect(n).toBe(0);
    lock(true);
    key('keydown', 'KeyM');
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', repeat: true }));
    key('keyup', 'KeyM');
    key('keydown', 'KeyN');
    expect(n).toBe(1);
    key('keydown', 'KeyM');
    expect([n, ctl.keys]).toEqual([2, 0]);
  });

  it('calls onPixel once per press of P, by code, under the lock only', () => {
    let n = 0;
    make(undefined, () => n++);
    key('keydown', 'KeyP');
    expect(n).toBe(0);
    lock(true);
    key('keydown', 'KeyP');
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', repeat: true }));
    key('keyup', 'KeyP');
    expect(n).toBe(1);
  });

  it('clears the keys on blur and when the lock is lost', () => {
    make();
    lock(true);
    key('keydown', 'KeyD');
    window.dispatchEvent(new Event('blur'));
    expect(ctl.keys).toBe(0);
    key('keydown', 'KeyD');
    lock(false);
    expect(ctl.keys).toBe(0);
  });

  it('stops listening once destroyed', () => {
    make();
    lock(true);
    ctl.destroy();
    key('keydown', 'KeyW');
    move(50, 0);
    expect([ctl.yaw, ctl.keys]).toEqual([0, 0]);
  });

  describe('the weapon', () => {
    let clock = 0;
    beforeEach(() => {
      clock = 1000;
      vi.spyOn(performance, 'now').mockImplementation(() => clock);
    });
    afterEach(() => vi.restoreAllMocks());
    const wheel = (deltaY: number) => {
      const e = new WheelEvent('wheel', { deltaY, cancelable: true });
      document.dispatchEvent(e);
      return e;
    };

    it('starts with the gun: no BLADE in the keys of a step', () => {
      make();
      lock(true);
      key('keydown', 'KeyW');
      expect(ctl.weapon).toBe(WEAPON.GUN);
      expect(ctl.take()).toBe(KEY.FORWARD);
    });

    it('takes the katana on 2 and the gun on 3, and every step carries BLADE while it is chosen', () => {
      make();
      lock(true);
      key('keydown', 'Digit2');
      key('keydown', 'KeyW');
      expect(ctl.weapon).toBe(WEAPON.BLADE);
      expect(ctl.take()).toBe(KEY.FORWARD | KEY.BLADE);
      expect(ctl.take()).toBe(KEY.FORWARD | KEY.BLADE);
      // The held keys stay as they are: BLADE is not a held key.
      expect(ctl.keys).toBe(KEY.FORWARD);
      key('keydown', 'Digit3');
      expect(ctl.take()).toBe(KEY.FORWARD);
    });

    it('keeps FIRE on the left button, with or without the katana', () => {
      make();
      lock(true);
      key('keydown', 'Digit2');
      document.dispatchEvent(new MouseEvent('mousedown', { button: 0 }));
      expect(ctl.take()).toBe(KEY.FIRE | KEY.BLADE);
      document.dispatchEvent(new MouseEvent('mouseup', { button: 0 }));
      expect(ctl.take()).toBe(KEY.BLADE);
    });

    it('keeps BLADE through a dash, which has only the tapped direction', () => {
      make();
      lock(true);
      key('keydown', 'Digit2');
      for (let i = 0; i < 2; i++) {
        key('keydown', 'KeyD');
        key('keyup', 'KeyD');
      }
      expect(ctl.take()).toBe(KEY.RIGHT | KEY.DASH | KEY.BLADE);
    });

    it('swaps the weapons with the wheel, either way, once for a flick, and holds the page still', () => {
      make();
      lock(true);
      expect(wheel(100).defaultPrevented).toBe(true);
      expect(ctl.weapon).toBe(WEAPON.RIFLE);
      clock += WHEEL_MS / 2;
      expect(wheel(100).defaultPrevented).toBe(true);
      expect(ctl.weapon).toBe(WEAPON.RIFLE);
      clock += WHEEL_MS;
      wheel(-100);
      expect(ctl.weapon).toBe(WEAPON.GUN);
    });

    it('takes the rail gun on 5, and every step carries RAIL while it is chosen', () => {
      make();
      lock(true);
      key('keydown', 'Digit5');
      expect(ctl.weapon).toBe(WEAPON.RAIL);
      expect(ctl.take()).toBe(KEY.RAIL);
    });

    it('turns the wheel past a weapon he does not have', () => {
      make();
      lock(true);
      ctl.track(player(), player({ rail: 10 }));
      expect(ctl.weapon).toBe(WEAPON.RAIL);
      wheel(100);
      expect(ctl.weapon).toBe(WEAPON.FISTS);
      clock += WHEEL_MS;
      wheel(-100);
      expect(ctl.weapon).toBe(WEAPON.RAIL);
    });

    it('ignores the wheel and the digits without the lock, and a wheel that does not turn', () => {
      make();
      expect(wheel(100).defaultPrevented).toBe(false);
      key('keydown', 'Digit2');
      expect(ctl.weapon).toBe(WEAPON.GUN);
      lock(true);
      wheel(0);
      expect(ctl.weapon).toBe(WEAPON.GUN);
    });

    it('follows the steps: a katana picked up is chosen, going down chooses the gun, and 3 wins after the pickup', () => {
      make();
      lock(true);
      ctl.track(player(), player({ blade: true }));
      expect(ctl.weapon).toBe(WEAPON.BLADE);
      expect(ctl.take() & KEY.BLADE).toBe(KEY.BLADE);
      key('keydown', 'Digit3');
      ctl.track(player({ blade: true }), player({ blade: true }));
      expect(ctl.weapon).toBe(WEAPON.GUN);
      key('keydown', 'Digit2');
      ctl.track(player({ blade: true }), player({ blade: false, ammo: -1, down: 60 }));
      expect(ctl.weapon).toBe(WEAPON.GUN);
      expect(ctl.take() & KEY.BLADE).toBe(0);
    });

    it('keeps the choice when the lock is lost and found again', () => {
      make();
      lock(true);
      key('keydown', 'Digit2');
      lock(false);
      lock(true);
      expect(ctl.weapon).toBe(WEAPON.BLADE);
    });
  });
});
