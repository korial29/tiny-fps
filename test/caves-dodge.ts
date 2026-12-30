// Test helper: how the machine that plays the caves (caves-hands.ts) gets out of the special attacks of the guards' chief
// (src/shared/caves/chief/), as a middling newcomer does: it misses some, and is late on all.
import { ringR } from '../src/shared/boss/dread/ring';
import { BLADE, GUARD } from '../src/shared/bot/constants';
import { flat, toward } from '../src/shared/bot/geometry';
import type { Sight } from '../src/shared/bot/types';
import { CRESCENT, RING, SPECIAL, WHIRL } from '../src/shared/caves/chief/data';
import { busy, flown, lengthOf } from '../src/shared/caves/chief/state';
import type { Crescent, Duel } from '../src/shared/caves/chief/state';
import { since } from '../src/shared/halberd';
import { ATTACKS } from '../src/shared/halberd/data';
import { TICK_HZ } from '../src/shared/constants/core';
import { forward } from '../src/shared/physics';
import { KEY } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';

/** The share of each he answers, the ticks he takes to; the share of the crescents he meets with his katana, up so long before. */
const SKILL = { share: 0.75, react: 15, parry: 0.4, early: 6 };
/** Ticks before a ring comes at which he jumps, at most: spread so that he is now and then too soon. */
const JUMP = { least: 6, most: 30 };
/** Metres off the whirl he is content with. */
const CLEAR = 6;
/** Ticks after a blow of the chief's in which he goes in to cut. */
const IN = 45;
/** Ticks before the end of an opening at which he starts no other cut. */
const OUT = 15;

export class Dodges {
  /** What he has made of each: the ticks before a ring he jumps, whether he steps out of a crescent (1) or parries it (2); 0, he does not see it. */
  private readonly rings = new Map<string, number>();
  private readonly blades = new Map<string, number>();
  private whirl = 0;
  /** When the chief last struck, in ticks of his fight. */
  private ticks = 0;
  private struck = -Infinity;
  private side = 1;

  private readonly rnd: () => number;

  public constructor(rnd: () => number) {
    this.rnd = rnd;
  }

  /** Whether he keeps off the chief `q` with a blade in hand: until that one has struck, stumbles, or gets over a special. */
  public waits(d: Duel, q: PlayerState): boolean {
    this.ticks++;
    if (since(q) >= ATTACKS[q.cut ?? 0].strike || q.stun) {
      this.struck = this.ticks;
    } else if (d.act && !busy(d)) {
      // He is out again as that one gets his breath back.
      this.struck = d.t < lengthOf(d.act, d.low) - OUT ? this.ticks : -Infinity;
    }
    return this.ticks - this.struck > IN;
  }

  /** The keys that get him out of what comes, 0 for none. `step`: the keys along a bearing, or round the chief without one. */
  public keys(
    { me: { state: p }, kit }: Sight,
    d: Duel,
    q: PlayerState,
    look: number,
    step: (dir?: number) => number,
  ): number {
    const roll = (map: Map<string, number>, key: string, answer: () => number): number => {
      if (!map.has(key)) {
        map.clear();
        map.set(key, this.rnd() < SKILL.share ? answer() : 0);
      }
      return map.get(key)!;
    };
    for (const r of d.rings) {
      const early = roll(
        this.rings,
        `${r.x} ${r.z} ${d.rings.indexOf(r)}`,
        () => JUMP.least + this.rnd() * (JUMP.most - JUMP.least),
      );
      const due = ((flat(p.x, p.z, r.x, r.z) - ringR(r.t, RING)) * TICK_HZ) / RING.pace;
      if (due > 0 && due < early && p.ground) {
        return KEY.JUMP;
      }
    }
    for (const c of d.blades.filter(b => !b.back)) {
      const way = roll(this.blades, `${c.x} ${c.z} ${c.yaw}`, () => {
        this.side = this.rnd() < 0.5 ? 1 : -1;
        return kit?.ninja && this.rnd() < SKILL.parry ? 2 : 1;
      });
      const [ahead, aside] = offsets(c, p);
      const due = ((ahead - flown(c.t, false)) * TICK_HZ) / CRESCENT.v;
      if (!way || c.t < SKILL.react || due < 0 || Math.abs(aside) > CRESCENT.half + 0.6) {
        continue;
      }
      if (way === 2 && p.wield && !p.swing) {
        return due < SKILL.early ? GUARD : BLADE;
      }
      const out = Math.abs(aside) > 0.4 ? Math.sign(aside) : this.side;
      return step(c.yaw - (out * Math.PI) / 2) || step(c.yaw + (out * Math.PI) / 2);
    }
    if (d.act === SPECIAL.WHIRL) {
      if (d.t <= 1) {
        this.whirl = this.rnd() < SKILL.share ? SKILL.react : 2 * SKILL.react;
      }
      const off = flat(p.x, p.z, q.x, q.z);
      if (d.t > this.whirl && d.t < WHIRL.warn + WHIRL.ticks && off < CLEAR) {
        return step() || step(toward(q.x, q.z, p.x, p.z)) || step(look);
      }
    }
    return 0;
  }
}

/** How far along and to the right of a crescent's way he is, from where it was thrown. */
const offsets = (c: Crescent, p: PlayerState): [number, number] => {
  const [fx, fz] = forward(c.yaw);
  const [dx, dz] = [p.x - c.x, p.z - c.z];
  return [dx * fx + dz * fz, -dx * fz + dz * fx];
};
