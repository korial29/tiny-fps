// @vitest-environment jsdom
// The weapon keys, end to end: a key pressed, the keys of the step it gives, the weapon the host
// puts in hand for the class, and the slot the HUD lights.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loaded } from '../../../test/loaded';
import { at, yard } from '../../../test/yard';
import { step } from '../../shared/gun';
import { KITS, ROLE } from '../../shared/kit';
import type { PlayerState } from '../../shared/types';
import { createHud } from '../hud/create';
import type { Hud } from '../hud/types';
import { createInput, slotOf, slotted, SLOTS, WEAPON } from './input';
import type { Controls } from './input';

const { FISTS, BLADE, GUN, RIFLE, RAIL, FLAK, ROCKET } = WEAPON;

/** The weapon in hand as the host's state tells it, in WEAPON's values. */
const inHand = (p: PlayerState): number =>
  p.fists ? FISTS : p.flaked ? FLAK : p.rifled ? RIFLE : p.railed ? RAIL : p.wield ? BLADE : GUN;

/** What 1 to 5 put in hand (the user, 2026-11-24): fists, laser sabre, pistol, assault rifle, Tesla gun. */
const ORDER = [
  [FISTS, '1 fists'],
  [BLADE, '2 sabre'],
  [GUN, '3 gun'],
  [RIFLE, '4 rifle'],
  [RAIL, '5 rail'],
] as const;

describe('the weapon keys', () => {
  let canvas: HTMLCanvasElement;
  let screen: HTMLElement;
  let ctl: Controls;
  let hud: Hud;
  const key = (code: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true }));
    document.dispatchEvent(new KeyboardEvent('keyup', { code, cancelable: true }));
  };
  const lit = () =>
    [...screen.querySelector('dl small')!.children]
      .filter(k => k.classList.contains('a'))
      .map(k => k.textContent);
  beforeEach(() => {
    canvas = document.createElement('canvas');
    screen = document.createElement('div');
    document.body.append(canvas);
    ctl = createInput(canvas);
    hud = createHud(screen);
    Object.defineProperty(document, 'pointerLockElement', { value: canvas, configurable: true });
    document.dispatchEvent(new Event('pointerlockchange'));
  });
  afterEach(() => {
    ctl.destroy();
    canvas.remove();
    Object.defineProperty(document, 'pointerLockElement', { value: null, configurable: true });
  });

  it('has fists, laser sabre, pistol, assault rifle and Tesla gun on 1 to 5, the flak shotgun on 6, the rocket launcher on 7, each weapon in one slot', () => {
    expect(SLOTS).toEqual([FISTS, BLADE, GUN, RIFLE, RAIL, FLAK, ROCKET]);
    // The marine's 6 is the flak shotgun (the user, 2026-12-01); the Hunter's his harpoon (2026-12-30), the ninja's his crossbow (2026-12-31).
    expect(slotted(5)).toBe(FLAK);
    expect(slotted(5, true)).toBe(ROCKET);
    expect(slotted(6, true)).toBeUndefined();
    expect([0, 1, 2, 3, 4, 5].map(i => slotted(i, true, true))).toEqual([
      BLADE,
      WEAPON.SIDE,
      FLAK,
      RAIL,
      RIFLE,
      GUN,
    ]);
    expect(slotted(6, true, true)).toBeUndefined();
    for (const hunter of [false, true]) {
      const all = [0, 1, 2, 3, 4].map(slot => slotted(slot, hunter));
      // The Hunter has no fists (4) but his pistol (WEAPON.SIDE, 5) (the user, 2026-11-26).
      expect([...all].sort()).toEqual(hunter ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4]);
      expect(all.map(w => slotOf(w, hunter))).toEqual([0, 1, 2, 3, 4]);
    }
  });

  for (const [name, role] of [
    ['marine', ROLE.MARINE],
    ['astronaut', ROLE.ASTRONAUT],
  ] as const) {
    for (const pad of ['Digit', 'Numpad']) {
      it(`puts the ${name}'s weapon of each ${pad} key in his hand and lights its slot`, () => {
        // Every weapon carried, so that no key falls back on another weapon.
        const { p } = at(0, 0);
        Object.assign(p, loaded({ ammo: 12, blade: true, rail: 30, rifle: 30 }));
        // Each key from every other weapon in hand, the last one included.
        for (const n of [1, 2, 3, 4, 5, 4, 2, 5, 3, 1, 3, 5, 2, 4, 1]) {
          const [weapon, label] = ORDER[n - 1];
          key(`${pad}${n}`);
          expect(ctl.weapon, `${pad}${n}`).toBe(weapon);
          step(p, { seq: 0, keys: ctl.take(), yaw: 0, pitch: 0 }, yard, 0, true, [], KITS[role]);
          expect(inHand(p), `${pad}${n} in hand`).toBe(weapon);
          hud.vitals(
            p.hp,
            p.ammo,
            !!p.blade,
            !!p.wield,
            p.rail,
            !!p.railed,
            0,
            false,
            p.rifle,
            !!p.rifled,
            0,
            0,
            !!p.fists,
          );
          expect(lit(), `${pad}${n} on the HUD`).toEqual([label]);
        }
      });
    }
  }

  it("puts the ninja's own weapons on 1 to 5: katana, shuriken, yumi, kusarigama, bombs (the user, 2026-11-30)", () => {
    const LABELS = ['1 katana', '2 shuriken', '3 bow', '4 sickle', '5 bombs'];
    const OWN = [BLADE, WEAPON.SIDE, GUN, RAIL, RIFLE];
    ctl.own = true;
    hud.wear(0, { role: ROLE.NINJA });
    const { p } = at(0, 0);
    Object.assign(p, loaded({ ammo: 12, mag: 1, blade: true, rail: 12, rifle: 8, side: 30 }));
    for (const n of [1, 2, 3, 4, 5, 3, 1, 5, 2, 4]) {
      key(`Digit${n}`);
      expect(ctl.weapon, `Digit${n}`).toBe(OWN[n - 1]);
      step(p, { seq: 0, keys: ctl.take(), yaw: 0, pitch: 0 }, yard, 0, true, [], KITS[ROLE.NINJA]);
      expect(p.sided ? WEAPON.SIDE : inHand(p), `Digit${n} in hand`).toBe(OWN[n - 1]);
      expect(p.fists).toBe(false);
      hud.vitals(
        p.hp,
        p.sided ? p.side! : p.ammo,
        !!p.blade,
        !!p.wield,
        p.rail,
        !!p.railed,
        0,
        false,
        p.rifle,
        !!p.rifled,
        0,
        0,
        false,
        !!p.sided,
        p.sided ? p.ammo : p.side,
      );
      expect(lit(), `Digit${n} on the HUD`).toEqual([LABELS[n - 1]]);
    }
  });

  it("puts the ninja's crossbow in his hand on 6 and lights its slot (the user, 2026-12-31)", () => {
    ctl.own = true;
    hud.wear(0, { role: ROLE.NINJA });
    const { p } = at(0, 0);
    Object.assign(p, loaded({ ammo: 12, mag: 1, blade: true }), { rockets: 30, flak: 90 });
    key('Digit6');
    expect(ctl.weapon).toBe(ROCKET);
    step(p, { seq: 0, keys: ctl.take(), yaw: 0, pitch: 0 }, yard, 0, true, [], KITS[ROLE.NINJA]);
    expect(p.rocketed).toBe(true);
    const shown = (carried: number, loaded: number, swapping = false) =>
      hud.vitals(
        ...([p.hp, carried, true, false, -1, false, loaded, swapping, -1, false, 0, 0] as const),
        ...([false, false, -1, -1, false, carried, true] as const),
      );
    shown(90, 30);
    expect(lit()).toEqual(['6 crossbow']);
    // The magazine in figures, then the two to spare over their bolts: 30, 60.
    const ammo = screen.querySelector('dl')!;
    expect(ammo.classList.contains('q')).toBe(true);
    expect(ammo.classList.contains('l')).toBe(false);
    expect(screen.querySelector('data')!.textContent).toBe('30');
    expect(screen.querySelector('dl span')!.textContent).toBe('▮▮\n60');
    // The last bolts of the magazine pulse, an empty one is red.
    shown(62, 2);
    expect(screen.querySelector('data')!.textContent).toBe('2');
    expect(ammo.classList.contains('z')).toBe(true);
    shown(60, 0);
    expect(ammo.classList.contains('e')).toBe(true);
  });

  it("puts the marine's flak shotgun in his hand on 6 and lights its slot (the user, 2026-12-01)", () => {
    const { p } = at(0, 0);
    Object.assign(p, loaded({ ammo: 12 }), { flak: 24, shells: 2 });
    key('Digit6');
    expect(ctl.weapon).toBe(FLAK);
    step(p, { seq: 0, keys: ctl.take(), yaw: 0, pitch: 0 }, yard, 0, true, [], KITS[ROLE.MARINE]);
    expect(inHand(p)).toBe(FLAK);
    hud.vitals(
      p.hp,
      p.ammo,
      false,
      false,
      -1,
      false,
      2,
      false,
      -1,
      false,
      0,
      0,
      false,
      false,
      -1,
      24,
      true,
    );
    expect(lit()).toEqual(['6 flak']);
  });

  it('keeps the weapon in hand on a key whose weapon he does not carry, and hides its slot', () => {
    const { p } = at(0, 0);
    Object.assign(p, loaded({ ammo: 12 }));
    key('Digit5');
    step(p, { seq: 0, keys: ctl.take(), yaw: 0, pitch: 0 }, yard, 0, true, [], KITS[ROLE.MARINE]);
    expect(inHand(p)).toBe(GUN);
    hud.vitals(p.hp, p.ammo, false, false, -1, false, 0, false, -1, false, 0, 0, false);
    expect(lit()).toEqual(['3 gun']);
    const shown = [...screen.querySelectorAll<HTMLElement>('dl small kbd')].filter(k => !k.hidden);
    expect(shown.map(k => k.textContent)).toEqual(['1 fists', '3 gun']);
  });
});
