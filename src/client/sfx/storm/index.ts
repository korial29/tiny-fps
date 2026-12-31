// The storm over the landing heard (docs/ASSAULT.md; the user, 2026-12-31), a chunk loaded on that map alone (play/match.ts), in
// place of Landfall's sunny air (sfx/air.ts): the rain, the wind and the swell round the listener, muffled under a roof and under
// the water, and the thunder of the very strikes the sky shows (weather/strikes.ts). Numbers in data.ts.
import { FRAME } from '../../../shared/beachhead/frame';
import { clamp } from '../../../shared/maths/clamp';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { STRIKE } from '../../weather/data';
import { placed, strikeOf } from '../../weather/strikes';
import type { Strike } from '../../weather/strikes';
import type { Audio, Loop } from '../audio';
import { db } from '../audio';
import { MUSIC_RATE } from '../music';
import { SOUND } from '../sounds';
import { COVER, GUST, INDOORS, LATE, MIX, MOVED, THUNDER, UNDER } from './data';
import { CRACKS, FARS, ROLLS, STORM } from './render';

export interface Storm {
  /** What is made as the match loads, a piece a step (render/tasks.ts stepwise()). */
  ahead(): (() => void)[];
  /**
   * Each frame: the eye, now (ms, the client's clock, as the lightning's), and whether the player is in the game: before, the
   * sound may still wait for his gesture, and thunders would pile up in it. All of it is at `under` times its volume: under 1 while
   * the leader speaks (assault/leader/crew.ts duck()), a thunder at what it is as it comes.
   */
  frame(eye: Vec3, now: number, live: boolean, under?: number): void;
}

const lerp = ([a, b]: readonly number[], u: number) => a + (b - a) * u;

/** The thunders due since the last call, at `now` (s): each once, on its time, none of those missed while the page was away. */
export const createThunders = () => {
  let was: number | undefined;
  let slot = NaN;
  let near: (Strike | undefined)[] = [];
  return (now: number): Strike[] => {
    const at = Math.floor(now / STRIKE.slot);
    if (at !== slot) {
      // A thunder comes up to some 10 s after its strike: the slot before's may still be on its way.
      slot = at;
      near = [strikeOf(at - 1), strikeOf(at)];
    }
    const from = Math.max(was ?? now, now - LATE);
    was = Math.max(was ?? now, now);
    return near.filter(s => s !== undefined && s.heard > from && s.heard <= now) as Strike[];
  };
};

/** The gusts at `t` s, 0 to 1. */
export const gustAt = (t: number) => {
  const [a, b, c] = GUST.periods.map((s, i) => Math.sin((2 * Math.PI * t) / s + 2 * i));
  return clamp(0.5 + 0.3 * a + 0.2 * b * c + 0.15 * c);
};

/** The loops' volumes, rain, roof, sea and wind, at `x` across the beach, `gust`ing, under so much of a roof and of the water. */
export const mixAt = (x: number, gust: number, roof: number, wet: boolean): number[] => {
  const up = Math.max(x - FRAME.shore, 0) / MIX.sea.half;
  const sea = Math.max(MIX.sea.most / (1 + up * up), MIX.sea.least);
  const rain = MIX.rain * (1 - GUST.rain * (1 - gust));
  const wind = MIX.wind * (1 - GUST.wind * (1 - gust));
  if (wet) {
    return [rain * UNDER.rain, MIX.roof * UNDER.roof, sea * UNDER.sea, wind * UNDER.wind];
  }
  const left = (k: number) => 1 - (1 - k) * roof;
  return [
    rain * left(INDOORS.rain),
    MIX.roof * roof,
    sea * left(INDOORS.sea),
    wind * left(INDOORS.wind),
  ];
};

export const createStorm = (world: World, audio: Pick<Audio, 'bank' | 'loop' | 'play'>): Storm => {
  const loops: Loop[] = [SOUND.STORM_RAIN, SOUND.STORM_ROOF, SOUND.STORM_SEA, SOUND.STORM_WIND].map(
    id => audio.loop(id),
  );
  const set = loops.map(() => 0);
  const due = createThunders();
  /** What each of the rays up last met, and the one to throw next; how much of a roof that makes, eased. */
  const met = [0, 0, 0, 0, 0];
  let next = 0;
  let roof = 0;
  let last: number | undefined;
  /** How many of its sounds are made: a loop set before its own is would stay silent until its volume next moved. */
  let made = 0;
  const from: Vec3 = [0, 0, 0];
  const UP: Vec3 = [0, 1, 0];
  /** The takes last heard: never the same again. */
  const heard = new Map<readonly number[], number>();
  const take = (of: readonly number[], seed: number) => {
    let k = Math.floor(seed * of.length);
    if (k === heard.get(of)) {
      k = (k + 1) % of.length;
    }
    heard.set(of, k);
    return of[k];
  };

  const cover = (eye: Vec3, dt: number) => {
    const a = (next * Math.PI) / 2;
    const r = next < 4 ? COVER.aside : 0;
    from[0] = eye[0] + r * Math.cos(a);
    from[1] = eye[1];
    from[2] = eye[2] + r * Math.sin(a);
    met[next] = ray(world, from, UP, COVER.up) < COVER.up ? 0.2 : 0;
    next = (next + 1) % met.length;
    const all = met[0] + met[1] + met[2] + met[3] + met[4];
    const to = clamp((all - COVER.some) / (COVER.all - COVER.some));
    roof += (to - roof) * (1 - Math.exp(-dt / COVER.ease));
  };

  /** Inland: where a strike ahead of him is heard when no frame drew it, so placed it, before. */
  const INLAND = [1, 0] as const;
  const thunder = (due: Strike, eye: Vec3, wet: boolean, under: number) => {
    const s = placed(due, INLAND);
    const near = s.power >= THUNDER.near;
    const low = db(under);
    const dull = low + (wet ? UNDER.thunder : INDOORS.thunder * roof);
    // A second number out of its seed, which picks the take.
    const stray = (s.seed * 97) % 1;
    const rate = lerp([THUNDER.slow, THUNDER.fast], s.power) + THUNDER.stray * (2 * stray - 1);
    // A metre off, so that nothing is lost on the way: the level has the distance in it already.
    const at: Vec3 = [eye[0] + s.dx, eye[1] + 0.4, eye[2] + s.dz];
    audio.play(take(near ? ROLLS : FARS, s.seed), at, lerp(THUNDER.roll, s.power) + dull, rate);
    const { from: least, db: crack } = THUNDER.crack;
    if (s.power > least && !wet) {
      const u = (s.power - least) / (1 - least);
      audio.play(take(CRACKS, stray), at, lerp(crack, u) + low + INDOORS.crack * roof, rate);
    }
  };

  return {
    ahead: () =>
      STORM.map(([id, make]) => () => {
        audio.bank(id, make(), MUSIC_RATE);
        made++;
      }),
    frame(eye, now, live, under = 1) {
      if (made < STORM.length) {
        return;
      }
      const t = now / 1000;
      cover(eye, Math.min(Math.max(t - (last ?? t), 0), 0.1));
      last = t;
      const wet = eye[1] < FRAME.water && eye[0] < FRAME.shore;
      mixAt(eye[0], gustAt(t), roof, wet).forEach((vol, i) => {
        const v = vol * under;
        // Not each frame: an event in the audio thread's list each time.
        if (Math.abs(v - set[i]) > MOVED * Math.max(v, set[i])) {
          loops[i].set((set[i] = v), 1);
        }
      });
      for (const s of due(t)) {
        if (live) {
          thunder(s, eye, wet, under);
        }
      }
    },
  };
};
