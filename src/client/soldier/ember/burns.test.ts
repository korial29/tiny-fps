import { describe, expect, it } from 'vitest';
import { DOWN_TICKS } from '../../../shared/constants/guns';
import { ROLE } from '../../../shared/kit';
import { MAPS } from '../../../shared/maps';
import { spawn } from '../../../shared/physics';
import { LIMB } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import type { Pieces } from '../../render/store';
import { STRIDE } from '../../mesh';
import { FEAST } from '../../xeno/feast/constants';
import { LONGEST } from '../../ragdoll/data';
import { animate } from '../animate';
import { soldier } from '../draw';
import { dissolve } from '../grasp';
import type { Runner } from '../types';
import { createBurns } from './burns';
import { EMBERS, RED } from './data';
import { settled } from './settled';

const world = build(MAPS.highline);
const DT = 1 / 60;
const { WAIT, HELD, CAP, BURN, REST } = EMBERS;
/** Of seconds: a frame or two of slack. */
const NEAR = 0.05;

const stage = (role: number, id = 1) => {
  const book = new Map<number, Runner>();
  const burns = createBurns();
  const looks = new Map([[id, { role }]]);
  const up = { ...spawn(id, world, 1, 0) } as PlayerState;
  const dead = { ...up, hp: 0, down: DOWN_TICKS } as PlayerState;
  /** A frame of `p`: what is drawn of him, the pieces and the floats of the stream. */
  const frame = (p: PlayerState, own = false, lies?: () => boolean) => {
    animate(book, [p], DT, world, undefined, [], new Map([[id, 0]]), looks);
    burns.step(book, [p], DT, own ? p : undefined, lies);
    const list: Pieces = [];
    const out: number[] = [];
    const s = soldier(out, book.get(id)!, [0.9, 0.2, 0.1], 3, false, true, list);
    return { r: book.get(id)!, list, out, s };
  };
  /** The seconds after his fall at which he starts to burn and is gone; Infinity when not within `most`. */
  const burn = (p: PlayerState, most = CAP + BURN + 0.5) => {
    let [from, to] = [Infinity, Infinity];
    for (let t = 0; t < most; t += DT) {
      const { r } = frame(p);
      from = r.ember && from === Infinity ? t : from;
      to = r.ember === 1 && to === Infinity ? t : to;
    }
    return [from, to];
  };
  return { up, dead, frame, burn, burns, book };
};

describe('a dead body burning away in red', () => {
  it('lies 2 s at least and until he has settled, then burns, and is gone', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.XENO, ROLE.HUNTER]) {
      for (const fell of [undefined, 48, 80]) {
        const s = stage(role);
        s.frame(s.up);
        const dead = { ...s.dead, fell };
        let [lain, from, to] = [0, Infinity, Infinity];
        for (let t = 0; t < CAP + BURN + 0.5; t += DT) {
          const { r } = s.frame(dead);
          if (from === Infinity) {
            lain = settled(r, DT) ? lain + DT : 0;
            if (r.ember) {
              from = t;
              // On the ground and still, for a while; or never, and at the cap.
              expect(lain >= HELD - NEAR || t >= CAP - NEAR, `role ${role} ${t}`).toBe(true);
            }
          }
          to = r.ember === 1 && to === Infinity ? t : to;
        }
        expect(from, `role ${role}`).toBeGreaterThan(WAIT - NEAR);
        expect(from, `role ${role}`).toBeLessThan(CAP + NEAR);
        expect(Math.abs(to - from - BURN), `role ${role}`).toBeLessThan(NEAR);
      }
    }
  });

  it('does not burn while he still falls, and at the cap when he never lies', () => {
    const s = stage(ROLE.MARINE);
    const off = { x: 5000, z: 5000 };
    s.frame({ ...s.up, ...off });
    // No floor under him: he falls on and on.
    let y = s.up.y;
    let from = Infinity;
    for (let t = 0; t < CAP + 0.5; t += DT) {
      y -= 10 * DT;
      const { r } = s.frame({ ...s.dead, ...off, y });
      if (r.ember && from === Infinity) {
        from = t;
      }
    }
    expect(Math.abs(from - CAP)).toBeLessThan(NEAR);
  });

  it('burns on to the end once lit, whatever his body does', () => {
    const s = stage(ROLE.MARINE);
    s.frame(s.up);
    let last = 0;
    for (let t = 0; t < CAP + BURN + 0.5; t += DT) {
      const { r } = s.frame(s.dead);
      if (r.ember && r.limp?.rag) {
        r.limp.rag.v[0][1] = 3;
      }
      expect(r.ember ?? 0).toBeGreaterThanOrEqual(last);
      last = r.ember ?? 0;
    }
    expect(last).toBe(1);
  });

  it('never goes down into the floor, its count run out or held, before or in the burn', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.XENO, ROLE.HUNTER]) {
      const [held, out] = [stage(role), stage(role)];
      held.frame(held.up);
      out.frame(out.up);
      for (let n = 0; n < (CAP + BURN) / DT; n++) {
        // Held full as the host does in some modes; or run down to its last tick, where the body was half a metre down.
        const a = held.frame(held.dead).s;
        const b = out.frame({ ...out.dead, down: Math.max(DOWN_TICKS - n, 1) }).s;
        if (!a || !b) {
          break;
        }
        expect(b.pos, `role ${role} ${n}`).toEqual(a.pos);
        expect(Math.min(...b.pos.map(x => x[1])) - out.up.y, `role ${role} ${n}`).toBeGreaterThan(
          0,
        );
      }
      expect(out.book.get(1)!.ember).toBe(1);
    }
  });

  it('leaves one that stays whole on the floor for good, at no cost to his ragdoll', () => {
    const s = stage(ROLE.MARINE);
    s.frame(s.up);
    let lain = 0;
    for (let n = 0; n < 20 / DT; n++) {
      // Run down to its last tick and held there, as a guard of the night's fort.
      const dead = { ...s.dead, down: Math.max(DOWN_TICKS - n, 1) };
      const { r, s: body } = s.frame(dead, false, () => true);
      expect(Math.min(...body!.pos.map(x => x[1])) - s.up.y, `${n}`).toBeGreaterThan(0);
      expect(r.ember).toBeUndefined();
      // Past LONGEST at the most, step() returns at once: his age stands still.
      if (n * DT > LONGEST + 1) {
        lain ||= r.limp!.rag!.age;
        expect(r.limp!.rag!.age).toBe(lain);
      }
    }
    expect(lain).toBeGreaterThan(0);
    expect(lain).toBeLessThan(LONGEST + 1);
  });

  it('burns all he is drawn with at once, in red, his ragdoll still moving', () => {
    const s = stage(ROLE.MARINE);
    const cut = { ...s.dead, lost: LIMB.ARM_L };
    s.frame(s.up);
    let seen = 0;
    for (let t = 0; t < CAP + BURN; t += DT) {
      const { r, list, out } = s.frame(cut);
      if (r.ember && r.ember < 0.5) {
        seen++;
        expect(r.limp?.rag).toBeDefined();
        expect(list.length).toBeGreaterThan(0);
        expect(list.every(d => d.z === r.ember && d.v === RED)).toBe(true);
        if (r.ember > 0.3) {
          // The stream too, the severed arm's hand in it: unlit, in the embers' colour.
          for (let i = 0; i < out.length; i += STRIDE) {
            expect(out[i + 8]).toBe(-2);
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(10);
  });

  it('costs nothing once gone, and lets go of all it kept', () => {
    const s = stage(ROLE.MARINE);
    s.frame(s.up);
    s.burn({ ...s.dead, lost: LIMB.HEAD });
    const { r, list, out, s: drawn } = s.frame({ ...s.dead, lost: LIMB.HEAD });
    expect([list.length, out.length, drawn]).toEqual([0, 0, undefined]);
    for (const k of ['limp', 'cut', 'rest', 'loose', 'laid', 's', 'prev', 'bleed'] as const) {
      expect(r[k], k).toBeUndefined();
    }
  });

  it('is whole at once when he is back, burning or gone', () => {
    for (const lain of [WAIT + BURN, CAP + BURN + 0.5]) {
      const s = stage(ROLE.MARINE);
      s.frame(s.up);
      s.burn(s.dead, lain);
      const { r, list } = s.frame(s.up);
      expect(r.ember).toBeUndefined();
      expect(list.length).toBeGreaterThan(0);
      expect(list.every(d => d.z === undefined)).toBe(true);
      // And falls and burns again the next time.
      const [from] = s.burn(s.dead);
      expect(from).toBeGreaterThan(WAIT - NEAR);
      expect(from).toBeLessThan(CAP + NEAR);
    }
  });

  it('is gone already for one who joins, but not the own player leaving his own eyes', () => {
    const s = stage(ROLE.MARINE);
    expect(s.frame(s.dead).r.ember).toBe(1);
    const mine = stage(ROLE.MARINE);
    expect(mine.frame(mine.dead, true).r.ember).toBeUndefined();
    // Up in his own eyes, he is in no crowd: his clock is told all the same.
    const again = stage(ROLE.MARINE);
    again.frame(again.dead);
    again.burns.step(again.book, [], DT, again.up);
    again.book.clear();
    expect(again.frame(again.dead, true).r.ember).toBeUndefined();
  });

  it('waits for the xeno that eats him', () => {
    const s = stage(ROLE.MARINE);
    s.frame(s.up);
    const [from] = s.burn({ ...s.dead, lost: LIMB.EATEN }, FEAST.FEED[0] + CAP + 0.5);
    expect(from).toBeGreaterThan(Math.max(FEAST.FEED[0] + REST, WAIT) - NEAR);
    expect(from).toBeLessThan(FEAST.FEED[0] + CAP + NEAR);
  });

  it('leaves alone the bolt’s violet and a body that stays', () => {
    const s = stage(ROLE.MARINE);
    s.frame(s.up);
    const shot = s.frame({ ...s.dead, down: DOWN_TICKS - 20, fried: true });
    expect(shot.r.ember).toBeUndefined();
    expect(shot.list.every(d => d.z! > 0 && d.v === undefined)).toBe(true);
    const kept = stage(ROLE.MARINE);
    kept.frame(kept.up);
    for (let t = 0; t < CAP + 0.5; t += DT) {
      kept.frame(kept.dead, false, () => true);
    }
    expect(kept.book.get(1)!.ember).toBeUndefined();
  });

  it('keeps a survival xeno’s pool after its body', () => {
    const s = stage(ROLE.XENO);
    s.frame(s.up);
    s.burn(s.dead);
    const r = s.book.get(1)!;
    r.pool = 2;
    const { list, out } = s.frame(s.dead);
    expect(list).toHaveLength(0);
    expect(out.length).toBeGreaterThan(0);
    expect(r.pool).toBeCloseTo(2 + DT);
  });

  it('dissolves in the violet when no colour is told', () => {
    const tri = () =>
      Array.from({ length: 300 }, () => [0, 1, 0, 0, 1, 0, 0.5, 0.2, -1, 0.1]).flat();
    const [violet, red] = [tri(), tri()];
    dissolve(violet, 0, 0.5);
    dissolve(red, 0, 0.5, RED);
    expect(red).toHaveLength(violet.length);
    expect(violet[9]).toBeGreaterThan(violet[6]);
    [red[6], red[7], red[9]].forEach((c, i) => expect(c).toBeCloseTo(RED[i] * 0.5, 9));
  });

  it('goes from any colour to red by the dark, never through purple', () => {
    for (const [r, g, b] of [
      [0.1, 0.3, 0.9],
      [0.1, 0.8, 0.2],
      [0.9, 0.9, 0.9],
    ]) {
      for (let k = 0.01; k < 0.6; k += 0.01) {
        const tri = Array.from({ length: 300 }, () => [0, 1, 0, 0, 1, 0, r, g, 0, b]).flat();
        dissolve(tri, 0, k, RED);
        // Red shows only once the other colours are all but out.
        if (tri[6] > r + 0.05 || k > RED[3]) {
          expect(Math.max(tri[7], tri[9]), `${k}`).toBeLessThan(0.05);
        }
      }
    }
  });
});
