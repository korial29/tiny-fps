import { MAX_PITCH } from '../../shared/constants/core';
import { TAU } from '../../shared/physics';
import { EV, KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createClicks } from './clicks';

/** Radians per pixel of mouse movement. */
const SENS = 0.0025;

const BITS: Record<string, number> = {
  KeyW: KEY.FORWARD,
  ArrowUp: KEY.FORWARD,
  KeyS: KEY.BACK,
  ArrowDown: KEY.BACK,
  KeyA: KEY.LEFT,
  ArrowLeft: KEY.LEFT,
  KeyD: KEY.RIGHT,
  ArrowRight: KEY.RIGHT,
  Space: KEY.JUMP,
  ShiftLeft: KEY.SPRINT,
  ShiftRight: KEY.SPRINT,
  // Not Ctrl: Ctrl+W closes the tab and the browser keeps it.
  KeyC: KEY.CROUCH,
  // A on AZERTY. Held like Space: move() reads the press off it, toward the keys held (forward without one).
  KeyQ: KEY.DASH,
  KeyR: KEY.RELOAD,
  // Held: the host and ride() read the press off it.
  KeyE: KEY.USE,
};

/** The keys that pick a weapon, in SLOTS' order, and the ones that act on a press: mute, and the rifle's grenade. */
const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'];
const NUMPAD = ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7'];
const [MUTE, NADE, PIXEL] = ['KeyM', 'KeyG', 'KeyP'];
const VISION = 'KeyV';

/** Every KeyboardEvent.code the game reads: the title screen's controls must tell them all. */
export const CODES: readonly string[] = [
  ...Object.keys(BITS),
  ...DIGITS,
  ...NUMPAD,
  MUTE,
  NADE,
  PIXEL,
  VISION,
];

/** The four direction bits. */
const DIRS = KEY.FORWARD | KEY.BACK | KEY.LEFT | KEY.RIGHT;

/** Two presses of the same direction key this close (ms) are a dash that way. */
export const DOUBLE_TAP_MS = 250;

/** The keys of the step of a dash toward `dir` (a direction bit): only that direction is held with it. */
export const dashKeys = (keys: number, dir: number): number => (keys & ~DIRS) | dir | KEY.DASH;

/** The KEY bit of a KeyboardEvent.code, 0 for a key the game ignores. */
export const keyBit = (code: string): number => BITS[code] ?? 0;

/** A second press within this of the first (ms) is a double click: the katana's special of the cut (left), the xeno's tail special (right or G). */
export const DOUBLE_CLICK_MS = 300;

/** The wheel swaps the weapon at most this often (ms): a trackpad's flick is a hundred events, one swap. */
export const WHEEL_MS = 250;

/**
 * The weapon chosen. The values are the wire's and the HUD's, not the keys' order: SLOTS has that.
 * SIDE is the Hunter's pistol or the ninja's shuriken, which KEY.FISTS asks for on the wire (neither
 * has fists). FLAK is the marine's flak shotgun, which KEY.RAIL with KEY.RIFLE asks for (the user,
 * 2026-12-01), and the Hunter's wrist laser. ROCKET is the rocket launcher or the
 * ninja's crossbow (the user, 2026-12-31), which KEY.BLADE with KEY.RAIL asks for.
 */
export const WEAPON = {
  GUN: 0,
  BLADE: 1,
  RAIL: 2,
  RIFLE: 3,
  FISTS: 4,
  SIDE: 5,
  FLAK: 6,
  ROCKET: 7,
} as const;

/**
 * The weapon on each key, 1 to 7. The marine and the astronaut: fists, katana, pistol, assault
 * (laser) rifle, Tesla (rail) gun (the user, 2026-11-24), and the flak shotgun on 6 (the user,
 * 2026-12-01), the rocket launcher on 7. A class with its own arsenal (OWN_SLOTS): the Hunter's wrist blades, pistol, wrist laser,
 * shoulder cannon, disc, harpoon (HUNTER_SLOTS), and the ninja's
 * katana, shuriken, yumi, kusarigama, bombs (the user, 2026-11-30) and crossbow (2026-12-31), each
 * in the same field. Their 7 is empty.
 */
export const SLOTS: readonly number[] = [
  WEAPON.FISTS,
  WEAPON.BLADE,
  WEAPON.GUN,
  WEAPON.RIFLE,
  WEAPON.RAIL,
  WEAPON.FLAK,
  WEAPON.ROCKET,
];
const OWN_SLOTS: readonly number[] = [
  WEAPON.BLADE,
  WEAPON.SIDE,
  WEAPON.GUN,
  WEAPON.RAIL,
  WEAPON.RIFLE,
  WEAPON.ROCKET,
];
/**
 * The Hunter's (the user, 2026-11-26: the pistol on 2): his wrist laser, in the flak shotgun's field, on 3 and
 * his harpoon on 6 in every mode (the user, 2026-12-30: the other way round before), so that he
 * learns one mapping. The client's alone: each weapon keeps its keys on the wire (withWeapon()).
 */
const HUNTER_SLOTS: readonly number[] = [
  WEAPON.BLADE,
  WEAPON.SIDE,
  WEAPON.FLAK,
  WEAPON.RAIL,
  WEAPON.RIFLE,
  WEAPON.GUN,
];
/**
 * `own`: the player's class has its own arsenal (the Hunter's, the ninja's): OWN_SLOTS, no fists;
 * `hunter`: it is the Hunter's, HUNTER_SLOTS.
 */
const slots = (own: boolean, hunter: boolean) =>
  own ? (hunter ? HUNTER_SLOTS : OWN_SLOTS) : SLOTS;

/** The weapon in a slot (the key's number less one). */
export const slotted = (slot: number, own = false, hunter = false): number =>
  slots(own, hunter)[slot];

/** The slot of a weapon: slotted()'s inverse. */
export const slotOf = (weapon: number, own = false, hunter = false): number =>
  slots(own, hunter).indexOf(weapon);

/** The choice after a key: the weapon in its slot (SLOTS), the numpad's keys as the digits'; any other key, or an empty slot, keeps it. */
export const picked = (weapon: number, code: string, own = false, hunter = false): number => {
  const digit = DIGITS.indexOf(code);
  const slot = digit >= 0 ? digit : NUMPAD.indexOf(code);
  return slot >= 0 ? (slotted(slot, own, hunter) ?? weapon) : weapon;
};

/**
 * Which weapons a player has, by WEAPON: the gun (the Hunter's harpoon, the ninja's yumi), the
 * katana, the rail gun, the laser rifle, the fists (none with an own arsenal), the Hunter's pistol
 * or the ninja's shuriken, the flak shotgun (the Hunter's wrist laser, never the ninja's) and the
 * rocket launcher (the ninja's crossbow, never the Hunter's); all he can have when there is no state yet.
 */
export const owned = (p?: PlayerState, own = false, hunter = false): boolean[] =>
  p
    ? [
        p.ammo >= 0,
        !!p.blade,
        (p.rail ?? -1) >= 0,
        (p.rifle ?? -1) >= 0,
        !own,
        own && (p.side ?? -1) >= 0,
        (!own || hunter) && (p.flak ?? -1) >= 0,
        !hunter && (p.rockets ?? -1) >= 0,
      ]
    : [true, true, true, true, !own, own, !own || hunter, !hunter];

/**
 * Follow the spawn's weapon and switch to newly picked-up special weapons unless fists are selected.
 * `first`: what a class with no blade of its own comes in with in hand (Controls.first). `best`: what he
 * comes back with instead, once he has it (Controls.best).
 */
export const chosen = (
  weapon: number,
  was?: PlayerState,
  now?: PlayerState,
  own = false,
  hunter = false,
  first: number = WEAPON.GUN,
  best?: number,
): number => {
  // The Hunter's wrist blades come first (the user, 2026-11-23), the ninja's katana too.
  if (!now || now.down) {
    return own ? WEAPON.BLADE : first;
  }
  if (!was || was.down || now.ev & EV.RESPAWN || (own && weapon === WEAPON.FISTS)) {
    if (best !== undefined && owned(now, own, hunter)[best]) {
      return best;
    }
    return now.wield ? WEAPON.BLADE : first;
  }
  // A weapon just found comes to hand: the katana, the rail gun, the rifle, the flak shotgun or the rocket launcher, and for
  // the Hunter, who starts with his blades alone (the user, 2026-11-26), the harpoon, the cannon, the
  // disc or the wrist laser; for the ninja, with his katana alone, the yumi, the kusarigama, the bombs, the shuriken or the crossbow.
  const [a, b] = [owned(was, own, hunter), owned(now, own, hunter)];
  const found = (own ? [0, 2, 3, 5, 6, 7] : [1, 2, 3, 6, 7]).find(k => b[k] && !a[k]);
  return weapon === WEAPON.FISTS ? weapon : (found ?? weapon);
};

/**
 * The keys of a step with KEY.BLADE set while the katana is the choice, KEY.RAIL while the rail gun
 * is, KEY.RIFLE while the rifle is, KEY.FISTS while the fists or the Hunter's pistol are, KEY.RAIL
 * with KEY.RIFLE while the flak shotgun is, KEY.BLADE with KEY.RAIL while the rocket launcher or the crossbow is.
 */
export const withWeapon = (keys: number, weapon: number): number =>
  keys |
  [
    0,
    KEY.BLADE,
    KEY.RAIL,
    KEY.RIFLE,
    KEY.FISTS,
    KEY.FISTS,
    KEY.RAIL | KEY.RIFLE,
    KEY.BLADE | KEY.RAIL,
  ][weapon];

/** The choice the wheel turns to, `dir` 1 or -1: the next weapon he has in slot order, including fists. */
export const turned = (
  weapon: number,
  dir: number,
  have: boolean[],
  own = false,
  hunter = false,
): number => {
  const [from, count] = [slotOf(weapon, own, hunter), slots(own, hunter).length];
  for (let k = 1; k <= count; k++) {
    const n = slotted((from + dir * k + count) % count, own, hunter);
    if (have[n]) {
      return n;
    }
  }
  return weapon;
};

/** Live look angles and held keys; the loop reads them once per step and per frame. */
export interface Controls {
  /** Radians, [0, 2π). Mouse right turns right, which lowers yaw. */
  yaw: number;
  /** Radians, ±MAX_PITCH. Positive looks up. */
  pitch: number;
  /** KEY bits held now. */
  keys: number;
  /** The chosen weapon (WEAPON: 1, 2, 3 and the wheel). */
  weapon: number;
  /** At a ship's stick (the client sets it): a press of G or of the right button is a missile whatever the weapon. */
  pilot: boolean;
  /**
   * Playing the xeno (the client sets it): the right button strikes with the tail as FIRE cuts
   * with the katana, KEY.BLADE while it is held (a charge at the strike's top), with SPECIAL on the
   * step after a double click of it (the special); G is a short press of it.
   */
  beast: boolean;
  /** Hunter-only local vision: 0 normal, 1 thermal, 2 alien scan. */
  vision: number;
  /** Whether the local player chose the Hunter class. */
  hunter: boolean;
  /** Whether his class has its own arsenal (the Hunter, the ninja): OWN_SLOTS and no fists. */
  own: boolean;
  /** What he comes in with in hand when it is no blade: the gun, the rifle for the landing's marine (play/net.ts). */
  first: number;
  /** What he comes back with in hand once he has it: the caves' second weapon (play/net.ts). None elsewhere. */
  best?: number;
  /** The Hunter whose rank locks his wrist laser's rockets (Kit.laserRockets 0; play/net.ts): G with it in hand clicks empty. */
  rocketless?: boolean;
  canScope: boolean;
  /** On a bunker's gun (the client sets it): the right button or G held zooms, whatever the weapon he came with. */
  mounted: boolean;
  scoped: boolean;
  /**
   * The KEY bits of the next step, read once per step. Same as `keys`, plus BLADE while the katana
   * is chosen and RAIL while the rail gun is, except for the step right after a double tap: it carries DASH and only the tapped
   * direction, so the dash goes that way whatever else is held, and nothing else is on the wire.
   * The step after a press of G or of the right button carries SPECIAL (the second of two
   * quick ones with the katana in hand: its arc; held, KEY.GUARD): a grenade with the rifle, a missile at a ship's stick (step() ignores it with
   * the other guns). With the rocket launcher, every step they are held carries it.
   */
  take(): number;
  /** The next step's keys without consuming queued presses, for the local visual preview. */
  peek(): number;
  /** One live step of the own player, its state before and after: a katana or a rail gun picked up is chosen, losing every weapon chooses the gun. */
  track(was?: PlayerState, now?: PlayerState): void;
  /** The canvas holds the pointer lock. */
  locked(): boolean;
  /** Removes every listener. */
  destroy(): void;
}

/**
 * Click the canvas to lock the pointer; while locked the mouse looks, the keys move (WASD, Shift
 * sprints, Space jumps, Q dashes, C crouches, E gets in and out of a rover, a direction key pressed twice within DOUBLE_TAP_MS dashes that
 * way, the left button fires or cuts, the right button or G guards with the katana while held and pressed twice cuts its arc, or launches a
 * grenade with the rifle, 1, 2 and 3 or the wheel pick
 * the gun, the katana or the rail gun) M calls `onMute` and P `onPixel`.
 */
export const createInput = (
  canvas: HTMLCanvasElement,
  onMute = () => {},
  onPixel = () => {},
): Controls => {
  const ac = new AbortController();
  const on = <T extends EventTarget>(t: T, type: string, cb: (e: never) => void, o = {}) =>
    t.addEventListener(type, cb as EventListener, { signal: ac.signal, ...o });
  /** Direction keys down now, when each was last pressed (ms), and the dash waiting for its step. */
  const down = new Set<string>();
  const tapped = new Map<string, number>();
  let pending = 0;
  let swapped = -Infinity;
  /** G (or the right button, but for the xeno) pressed, waiting for its step: the katana's special, a grenade with the rifle, a missile at a ship's stick. */
  let nade = false;
  /** When the guard was last raised (second()). */
  let warded = -Infinity;
  /** The right button (2) and G held now: with the rocket launcher in hand SPECIAL is held with them. */
  const alt = new Set<number | string>();
  const loading = () =>
    alt.size > 0 && !c.pilot && !c.own && c.weapon === WEAPON.ROCKET && have[WEAPON.ROCKET];
  /**
   * Whether the Hunter's harpoon or the ninja's yumi (the user, 2026-12-01), both in the gun's
   * slot of their own arsenal, or the ninja's crossbow (2026-12-31) is in hand and its zoom can come
   * up; or he is on a bunker's gun (the user, 2026-12-23).
   */
  const scopeReady = () =>
    c.mounted ||
    (c.canScope &&
      c.own &&
      !c.pilot &&
      (c.weapon === WEAPON.GUN || (!c.hunter && c.weapon === WEAPON.ROCKET)));
  /** Whether the right button or G holds the katana's guard up (the user, 2026-12-26); not the Hunter's blades'. */
  const warding = () =>
    alt.size > 0 &&
    !c.beast &&
    !c.hunter &&
    !c.pilot &&
    !c.mounted &&
    c.weapon === WEAPON.BLADE &&
    have[WEAPON.BLADE];
  /**
   * A press of the right button or of G for SPECIAL. With the katana it raises the guard, and only a
   * second one within DOUBLE_CLICK_MS cuts the arc of energy (the user, 2026-12-26).
   */
  const second = () => {
    if (!warding()) {
      nade = true;
      return;
    }
    const now = performance.now();
    nade ||= now - warded <= DOUBLE_CLICK_MS;
    warded = nade ? -Infinity : now;
  };
  /** The left button's clicks, played one flip a step with the pistol in hand, the marine's or the Hunter's. */
  const clicks = createClicks();
  const pistol = () =>
    !c.pilot &&
    !c.beast &&
    c.own === c.hunter &&
    c.weapon === (c.hunter ? WEAPON.SIDE : WEAPON.GUN);
  /** A double left click, waiting for its step, and when the left button was last pressed (ms): the katana's special of the cut. */
  let special = false;
  let clicked = -Infinity;
  /** The right button pressed, waiting for its step, held now, and when it was last pressed (ms): the xeno's tail. */
  let sting = false;
  let stinging = false;
  let stung = -Infinity;
  let twist = false;
  /** The weapons the own player has as of the last step, for the wheel. */
  let have = owned();
  const c: Controls = {
    yaw: 0,
    pitch: 0,
    keys: 0,
    weapon: WEAPON.GUN,
    pilot: false,
    beast: false,
    vision: 0,
    hunter: false,
    own: false,
    first: WEAPON.GUN,
    canScope: false,
    mounted: false,
    scoped: false,
    peek() {
      const fire = pistol() && clicks.next(!!(c.keys & KEY.FIRE)) ? KEY.FIRE : 0;
      const held = pistol() ? (c.keys & ~KEY.FIRE) | fire : c.keys;
      const moved = pending ? dashKeys(held, pending) : held;
      if (c.beast) {
        return (
          moved |
          (nade || sting || stinging ? KEY.BLADE : 0) |
          (twist ? KEY.BLADE | KEY.SPECIAL : 0)
        );
      }
      const keys =
        moved |
        (nade || loading() ? KEY.SPECIAL : 0) |
        // The katana's alone (the user, 2026-12-03): with any other weapon a double click is two clicks.
        (special && !c.pilot && c.weapon == WEAPON.BLADE ? KEY.FIRE | KEY.SPECIAL : 0);
      return withWeapon(keys, c.weapon) | (warding() ? KEY.GUARD : 0);
    },
    take() {
      const keys = c.peek();
      if (pistol()) {
        clicks.shift();
      } else {
        clicks.clear();
      }
      pending = 0;
      if (c.beast) {
        nade = sting = twist = false;
      } else {
        nade = special = sting = false;
      }
      return keys;
    },
    track: (was, now) => {
      c.weapon = chosen(c.weapon, was, now, c.own, c.hunter, c.first, c.best);
      have = owned(now, c.own, c.hunter);
      if (
        !now ||
        now.down ||
        (!c.mounted &&
          (now.wield ||
            now.railed ||
            now.rifled ||
            now.flaked ||
            (now.rocketed && !(c.own && c.weapon === WEAPON.ROCKET)) ||
            now.fists ||
            now.sided)) ||
        !scopeReady()
      ) {
        c.scoped = false;
      }
    },
    locked: () => (canvas.getRootNode() as Document | ShadowRoot).pointerLockElement == canvas,
    destroy: () => ac.abort(),
  };

  on(canvas, 'click', () => {
    Promise.resolve(canvas.requestPointerLock()).catch(() => {});
  });
  on(document, 'mousemove', (e: MouseEvent) => {
    if (c.locked()) {
      const sensitivity = c.scoped ? SENS / (c.mounted ? 2 : 3) : SENS;
      c.yaw = (((c.yaw - e.movementX * sensitivity) % TAU) + TAU) % TAU;
      c.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, c.pitch - e.movementY * sensitivity));
    }
  });
  // The xeno's tail: held, it charges at the top of its strike; it strikes on the release.
  const tail = () => {
    const now = performance.now();
    [sting, stinging] = [true, true];
    twist ||= now - stung <= DOUBLE_CLICK_MS;
    stung = twist ? -Infinity : now;
  };
  // The left button fires, under the lock only; a release always counts. The right one stings
  // with the xeno's tail.
  on(document, 'mousedown', (e: MouseEvent) => {
    if (c.locked() && e.button == 2) {
      alt.add(e.button);
      // The harpoon's special is its scope (the user, 2026-11-23), the yumi's its sight's zoom
      // (2026-12-01), the crossbow's its scope: held, the view zooms in; the left button fires or draws.
      if (scopeReady()) {
        c.scoped = true;
        return;
      }
      // On every weapon and vehicle the right button is G (the user, 2026-11-16); the xeno's is its tail.
      if (!c.beast) {
        second();
      }
      tail();
    }
    if (c.locked() && !e.button) {
      c.keys |= KEY.FIRE;
      clicks.flip(true);
      const now = performance.now();
      special ||= now - clicked <= DOUBLE_CLICK_MS;
      clicked = special ? -Infinity : now;
    }
  });
  on(document, 'mouseup', (e: MouseEvent) => {
    if (!e.button) {
      c.keys &= ~KEY.FIRE;
      clicks.flip(false);
    }
    if (e.button == 2) {
      alt.delete(e.button);
      c.scoped = false;
      stinging = false;
    }
  });
  // The wheel turns to the next weapon he has, down forward and up back, under the lock only.
  on(
    document,
    'wheel',
    (e: WheelEvent) => {
      const now = performance.now();
      if (c.locked() && e.deltaY) {
        e.preventDefault();
        if (now - swapped >= WHEEL_MS) {
          swapped = now;
          c.weapon = turned(c.weapon, Math.sign(e.deltaY), have, c.own, c.hunter);
        }
      }
    },
    { passive: false },
  );
  on(document, 'keydown', (e: KeyboardEvent) => {
    const bit = keyBit(e.code);
    if (c.locked()) {
      c.weapon = picked(c.weapon, e.code, c.own, c.hunter);
    }
    if (e.code == MUTE && !e.repeat && c.locked()) {
      onMute();
    }
    if (e.code == PIXEL && !e.repeat && c.locked()) {
      onPixel();
    }
    if (e.code == NADE && !e.repeat && c.locked()) {
      alt.add(e.code);
      // The xeno's G is its tail, held as the right button is (the user, 2026-11-17).
      if (c.beast) {
        tail();
      } else if (scopeReady()) {
        // G as the right button: the harpoon's or the crossbow's scope or the yumi's zoom while it is held.
        c.scoped = true;
      } else {
        second();
      }
    }
    if (e.code === VISION && !e.repeat && c.locked() && c.hunter) {
      c.vision = (c.vision + 1) % 3;
    }
    if (bit && c.locked()) {
      // A press is a key going down: an auto-repeat is a hold, not a second tap.
      if (bit & DIRS && !e.repeat && !down.has(e.code)) {
        const now = performance.now();
        const before = tapped.get(e.code);
        if (before !== undefined && now - before <= DOUBLE_TAP_MS) {
          pending = bit;
          tapped.delete(e.code);
        } else {
          tapped.set(e.code, now);
        }
      }
      down.add(e.code);
      c.keys |= bit;
      e.preventDefault();
    }
  });
  // A release counts even without the lock, so a key never sticks.
  on(document, 'keyup', (e: KeyboardEvent) => {
    down.delete(e.code);
    c.keys &= ~keyBit(e.code);
    if (e.code == NADE) {
      alt.delete(e.code);
      stinging = false;
      c.scoped = false;
    }
  });
  const release = () => {
    c.keys = pending = 0;
    c.scoped = false;
    sting = stinging = false;
    clicks.clear();
    alt.clear();
    warded = -Infinity;
    down.clear();
    tapped.clear();
  };
  on(window, 'blur', release);
  on(document, 'pointerlockchange', () => c.locked() || release());
  return c;
};
