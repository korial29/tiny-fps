// What a saber lock sounds and sparks like, read off the two players' states from frame to frame: the
// blades meet, grind, each press heaves them, then one breaks through or both are thrown apart.
import type { PlayerState } from '../../shared/types';
import { sabering } from '../../shared/gun';
import type { Vec3 } from '../mesh';
import type { Sabre } from '../sfx/sabre/index';
import { SOUND } from '../sfx/sounds';
import { crawled } from '../survival/crawler/kin';
import { CLOSE_IN, HEIGHT, ahead } from './clinch';

/** A lock under way, as last seen. */
export interface Duel {
  a: number;
  b: number;
  /** Each one's presses, and where the blades cross. */
  pushes: [number, number];
  at: Vec3;
  /** Seconds until the next scrape of the blades, and since the last heave. */
  grind: number;
  heaved: number;
  live: boolean;
}

/** What cues() drives: the combat's own (CombatState). */
export interface DuelOut {
  play: (id: number, at: Vec3 | undefined, db: number, rate: number) => void;
  crackle: (at: Vec3) => void;
  /** The sounds of the marine's sabre, if that is the blade of `p` (gladius/heard.ts). */
  sabre?: (p: PlayerState) => Sabre | undefined;
  /** Shakes the own view. */
  quake: (k: number) => void;
  /** A pitch a little off 1, another each time. */
  rate: () => number;
}

/** Seconds from a scrape to the next (each lasts half a second), and between two heaves heard at least. */
const [GRIND, HEAVE] = [0.34, 0.07];
/** Each sound's dB for the own lock, and how much fainter another's is. */
const DB = { clash: 3, grind: -4, heave: -1, break: 4, burst: 6, other: -4 };

/** Where the blades of `a` and `b` cross: between the two, or before the eyes of the own one of them (`me`), who does not move. */
const crossAt = (a: PlayerState, b: PlayerState, me?: PlayerState): Vec3 => {
  const y = (a.y + b.y) / 2 + HEIGHT;
  if (a !== me && b !== me) {
    return [(a.x + b.x) / 2, y, (a.z + b.z) / 2];
  }
  const f = a === me ? b : a;
  const [dx, dz] = [f.x - me!.x, f.z - me!.z];
  const k = CLOSE_IN / 2 / (Math.hypot(dx, dz) || 1);
  return [me!.x + dx * k, y, me!.z + dz * k];
};

/** One frame of every lock among `all`, kept in `duels`; `me` is the own player. */
export const cues = (
  duels: Duel[],
  all: PlayerState[],
  me: PlayerState | undefined,
  dt: number,
  out: DuelOut,
) => {
  for (const p of all) {
    // A glory kill's lock has no blades to cross, nor a crawler's latch.
    const f = sabering(p) && p.wield && !crawled(p) ? all.find(q => q.id === p.foe) : undefined;
    if (!f || !sabering(f) || p.id > f.id) {
      continue;
    }
    const own = p === me || f === me;
    const db = own ? 0 : DB.other;
    const at = crossAt(p, f, me);
    const heard = own ? undefined : at;
    const now: [number, number] = [p.pushes ?? 0, f.pushes ?? 0];
    let d = duels.find(q => q.a === p.id && q.b === f.id);
    if (!d) {
      d = { a: p.id, b: f.id, pushes: now, at, grind: GRIND, heaved: 0, live: true };
      duels.push(d);
      // Two sabres meet with no steel in it.
      if (out.sabre?.(p) && out.sabre(f)) {
        out.sabre(p)!.met('parry', heard);
      } else {
        out.play(SOUND.DUEL_CLASH, heard, DB.clash + db, out.rate());
      }
      out.quake(own ? 0.5 : 0);
    }
    [d.live, d.at] = [true, at];
    out.crackle(at);
    d.heaved += dt;
    const [x, y] = [ahead(now[0], d.pushes[0]), ahead(now[1], d.pushes[1])];
    if (x || y) {
      d.pushes = now;
      out.crackle(at);
      if (d.heaved > HEAVE) {
        d.heaved = 0;
        // The own press rings higher than the foe's, which answers it.
        const mine = p === me ? x : f === me ? y : 0;
        out.play(SOUND.DUEL_HEAVE, heard, DB.heave + db, out.rate() * (own && !mine ? 0.84 : 1));
        out.quake(own ? (mine ? 0.12 : 0.2) : 0);
      }
    }
    d.grind -= dt;
    if (d.grind <= 0) {
      d.grind = GRIND;
      out.play(SOUND.DUEL_GRIND, heard, DB.grind + db, out.rate());
    }
  }
  for (let i = duels.length - 1; i >= 0; i--) {
    const d = duels[i];
    if (d.live) {
      d.live = false;
      continue;
    }
    const [a, b] = [d.a, d.b].map(id => all.find(q => q.id === id));
    // The others are seen late: one is still in it a moment after the own player is out.
    if ((a && sabering(a)) || (b && sabering(b))) {
      continue;
    }
    duels.splice(i, 1);
    const lost = (q?: PlayerState) => !!q && (q.down > 0 || q.stun > 0);
    const own = !!me && (a === me || b === me);
    const heard = own ? undefined : d.at;
    const db = own ? 0 : DB.other;
    if (lost(a) && lost(b)) {
      out.play(SOUND.DUEL_BURST, heard, DB.burst + db, out.rate());
    } else if (lost(a) || lost(b)) {
      out.play(SOUND.DUEL_BREAK, heard, DB.break + db, out.rate());
    }
    out.quake(own ? 1 : 0);
  }
};
