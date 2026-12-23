// Who holds a camp (the user, 2026-12-23), drawn only: one banner and one statue of its faction's
// emblem (emblem/), nothing collided. Where they go is read from the map, so that a generated
// Landfall has them too:
// - a camp on the sand hangs its banner from a mast lashed to its tent's pole nearest the flag, over
//   every head, and has its statue on a rock behind the headland's wall, which closes the beach;
// - a forest seed's home clearing has both at its far edge, inside the trees' solid: the banner in
//   line with the way in from the plaza, the statue on a block of the ruins' stone.
// The tactics' open maps and the landing's have none.
import { CAMP, EDGE, ZED, blockOf } from '../../shared/beach';
import { rockMid } from '../../shared/moon';
import { ground, raise } from '../../shared/relief';
import type { Brush, World, WorldDef } from '../../shared/world';
import { banner } from '../emblem/banner';
import type { BannerAt } from '../emblem/banner';
import type { Crests } from '../emblem/crests';
import { statue } from '../emblem/statue';
import type { StatueAt } from '../emblem/statue';
import { rod } from '../hulk/camp';
import { ink, setO, tex } from '../hulk/common';
import type { Vec3 } from '../mesh';
import { INST } from '../instances/types';
import type { Instances } from '../instances/types';
import { rock } from '../jungle/rocks';
import { TEX } from '../../shared/types';
import {
  ALTAR,
  CAMP_BANNER,
  CREST_CLOTHS,
  CREST_LAMP,
  GALLOWS,
  HOME_BANNER,
  HOME_STATUE,
  OUTCROP,
  RAKE,
} from './data';
import { block, tint } from './ruins';

/** A mast or a beam: from, to, its radius. */
export type Pole = [Vec3, Vec3, number];

/** Where a camp's banner and statue go, and what holds them. */
export interface CrestAt {
  banner: Omit<BannerAt, 'role'>;
  /** What the banner hangs from. */
  poles: Pole[];
  /** The lashings round the tent's pole. */
  ties: Pole[];
  statue: Omit<StatueAt, 'role'>;
  /** What the statue stands on: a rock (jungle/rocks.ts rock()'s form) or a block of stone (x0, y0, z0, x1, y1, z1). */
  rock?: number[];
  altar?: number[];
}

type Quad = readonly number[];
const WOOD = tex(TEX.WOOD, 1.1, 0.5, true);
/** The rock's top over the sand it stands on. */
const TOP = rockMid(OUTCROP.H) + blockOf(OUTCROP.seed, OUTCROP.R, OUTCROP.H).reach([0, 1, 0]);
const ROPE = ink([0.42, 0.36, 0.25]);

/** The tent's pole nearest the flag at `base`: a square post of the camp's awnings (beach/camp.ts shelter()). */
export const postOf = (brushes: readonly Brush[], [x, , z]: Quad): Brush | undefined => {
  const off = (b: Brush) => Math.hypot(b.min[0] + 0.1 - x, b.min[2] + 0.1 - z);
  return brushes
    .filter(
      b =>
        Math.abs(b.max[1] - (CAMP + 3.6)) < 1e-6 &&
        Math.abs(b.max[0] - b.min[0] - 0.2) < 1e-6 &&
        Math.abs(b.max[2] - b.min[2] - 0.2) < 1e-6 &&
        // The west tent's: its ropes hang lowest there, under the cloth.
        b.max[0] < x &&
        off(b) < 15,
    )
    .sort((a, b) => off(a) - off(b))[0];
};

/** The crossbeam and its strut from the mast at (x, z) toward `way` along x, its end `far` on. */
const arm = (x: number, y: number, z: number, way: number, far: number): Pole[] => {
  const { beam, strut } = GALLOWS;
  return [
    [[x - way * 0.25, y, z], [x + way * far, y, z], beam],
    [[x, y - strut, z], [x + way * strut, y, z], beam * 0.8],
  ];
};

/** A camp on the sand (`way` 1 for red, -1 for blue: away from the centre line). */
const onSand = (def: WorldDef, base: Quad, way: number, gy: (x: number, z: number) => number) => {
  const post = postOf(def.brushes, base);
  if (!post) {
    return undefined;
  }
  const { width, tall, foot, reach, gap } = CAMP_BANNER;
  const { mast, over } = GALLOWS;
  // In the post's box at its corner toward the flag, clear of the tent's own leaning mast.
  const x = post.max[0] - 0.05;
  const z = way > 0 ? post.min[2] + 0.05 : post.max[2] - 0.05;
  const height = width * tall;
  const top = CAMP + foot + height;
  const y = top + over;
  const [sx, sz] = [OUTCROP.x, way > 0 ? ZED - EDGE.cape + OUTCROP.past : EDGE.cape - OUTCROP.past];
  return {
    banner: {
      top: [x + gap + width / 2, top, z - way * reach] as Vec3,
      width,
      height,
      reach,
    },
    poles: [
      [[x, gy(x, z) - 0.3, z], [x, y + 0.35, z], mast],
      ...arm(x, y, z, 1, gap + width + 0.1),
    ] as Pole[],
    ties: GALLOWS.ties.map((h): Pole => [
      [x - 0.02, CAMP + h, z],
      [x - 0.02, CAMP + h + 0.14, z],
      mast + 0.05,
    ]),
    statue: { foot: [sx, gy(sx, sz) + TOP - OUTCROP.sunk, sz] as Vec3, scale: OUTCROP.scale },
    rock: [sx, sz, OUTCROP.R, OUTCROP.H, OUTCROP.seed],
  };
};

/** Metres from the segment along x of half length `half` round (x, z) to the nearest trunk of `trunks`. */
const room = (trunks: readonly Quad[], x: number, z: number, half: number) =>
  Math.min(
    Infinity,
    ...trunks.map(([u, v]) => Math.hypot(Math.max(Math.abs(u - x) - half, 0), v - z)),
  );

/** A forest seed's home clearing `home`, the ways walked round it and the palms' trunks behind its edge. */
const inTrees = (
  home: Quad,
  walked: readonly Quad[],
  trunks: readonly Quad[],
  way: number,
  gy: (x: number, z: number) => number,
  solid: readonly Brush[],
) => {
  const [x0, z0, x1, z1] = home;
  // Its far edge, and the way in from the plaza: the link that meets the edge toward the centre line.
  const [edge, near] = way > 0 ? [z1, z0] : [z0, z1];
  const link = walked.find(
    q =>
      q !== home &&
      q[0] > x0 &&
      q[2] < x1 &&
      (way > 0 ? q[1] < near && q[3] >= near : q[3] > near && q[1] <= near),
  );
  const { width, tall, foot, reach, inside, side } = HOME_BANNER;
  const { mast, over } = GALLOWS;
  const line = link ? (link[0] + link[2]) / 2 : (x0 + x1) / 2;
  /** The places along the edge nearest `x` first, every half metre, `off` the corners. */
  const places = (x: number, off: number) =>
    Array.from({ length: 2 * Math.floor(x1 - x0 - 2 * off) + 1 }, (_, i) => x0 + off + i / 2).sort(
      (a, b) => Math.abs(a - x) - Math.abs(b - x),
    );
  const bz = edge + way * inside;
  const sz = edge + way * HOME_STATUE.inside;
  /** How far the trees' solid, which stops the shots, stands over a statue at `x`. */
  const cover = (x: number) => {
    const { scale, tall } = HOME_STATUE;
    const head = gy(x, sz) + ALTAR.h + tall * scale;
    const over = [x - scale, x + scale].map(u =>
      Math.max(
        ...solid
          .filter(({ min, max }) => u >= min[0] && u <= max[0] && sz >= min[2] && sz <= max[2])
          .map(b => b.max[1]),
      ),
    );
    return Math.min(...over) - head;
  };
  // The banner nearest the line of the way in that has its room and leaves the statue its own, on
  // the flag's other side if it can, under the solid's top; else the roomiest pair.
  const pairs = places(line, side).flatMap(bx =>
    places(x0 + x1 - bx, HOME_STATUE.side)
      .filter(sx => Math.abs(sx - bx) >= HOME_STATUE.apart)
      .map(sx => ({
        bx,
        sx,
        // Under the solid's top before all, then clear of the trunks.
        spare:
          cover(sx) < 0
            ? cover(sx) - 9
            : Math.min(
                room(trunks, bx, bz + way * reach, width / 2 + 0.25) - mast - 0.3,
                room(trunks, sx, sz, HOME_STATUE.half) - HOME_STATUE.free,
              ),
      })),
  );
  const { bx, sx } =
    pairs.find(p => p.spare >= 0) ?? pairs.reduce((a, b) => (b.spare > a.spare ? b : a));
  const height = width * tall;
  const top = gy(bx, bz) + foot + height;
  const back = bz + way * reach;
  const [w, d] = [ALTAR.w, ALTAR.d];
  const low = Math.min(...[-w, w].flatMap(u => [-d, d].map(v => gy(sx + u, sz + v))));
  const high = gy(sx, sz) + Math.max(ALTAR.least, ALTAR.h + Math.min(cover(sx), 0));
  const posts = [-1, 1].map((s): Pole => {
    const x = bx + s * (width / 2 + 0.25);
    return [[x, gy(x, back) - 0.4, back], [x + s * RAKE, top + over + 0.35, back], mast];
  });
  const y = top + over;
  return {
    banner: { top: [bx, top, bz] as Vec3, width, height, reach },
    poles: [
      ...posts,
      [[bx - width / 2 - 0.6, y, back], [bx + width / 2 + 0.6, y, back], GALLOWS.beam],
    ] as Pole[],
    ties: [],
    statue: { foot: [sx, high, sz] as Vec3, scale: HOME_STATUE.scale },
    altar: [sx - w, low - 0.5, sz - d, sx + w, high, sz + d],
  };
};

/** Where the banner and the statue of each camp go, red's then blue's; `trunks` the palms' feet (x, z). None on a map without its camps. */
export const crestsAt = (def: WorldDef, trunks: readonly Quad[]): CrestAt[] => {
  if (def.open || def.assault || !def.relief) {
    return [];
  }
  const w = { relief: raise(def.relief) } as World;
  const gy = (x: number, z: number) => ground(w, x, z);
  const walked = def.cove?.walked;
  // Each half's trunks and the other's mirrored, so that both homes have theirs at the same places.
  const both = [...trunks, ...trunks.map(([x, z]) => [x, ZED - z])];
  const solid = def.brushes.filter(b => b.sheer);
  const at = def.teams.map(({ base }, team) => {
    const way = team ? -1 : 1;
    const home = walked?.find(
      ([x0, z0, x1, z1]) => base[0] > x0 && base[0] < x1 && base[2] > z0 && base[2] < z1,
    );
    const made = home ? inTrees(home, walked!, both, way, gy, solid) : onSand(def, base, way, gy);
    const yaw = team ? Math.PI : 0;
    return (
      made && {
        ...made,
        banner: { ...made.banner, cloth: CREST_CLOTHS[team], yaw, lamp: CREST_LAMP },
        statue: { ...made.statue, yaw },
      }
    );
  });
  return at.every(a => a) ? (at as CrestAt[]) : [];
};

/** The feet of the palms drawn by instance, x and z. */
export const trunksOf = ({ inst }: Pick<Instances, 'inst'>): number[][] =>
  Array.from({ length: inst.length / INST }, (_, i) => [inst[i * INST], inst[i * INST + 2]]);

/** The vertices of the crests of `def`: a banner and a statue, each on what holds it, at each camp somebody holds. */
export const crest = (def: WorldDef, crests: Crests, trees: Pick<Instances, 'inst'>): number[] => {
  const out: number[] = [];
  if (crests.every(([role]) => role === undefined)) {
    return out;
  }
  const { warm, dark } = tint(def.cove?.sand?.[0]);
  crestsAt(def, trunksOf(trees)).forEach((at, team) => {
    const [role] = crests[team];
    if (role === undefined) {
      return;
    }
    setO(out);
    at.poles.forEach(([a, b, r]) => rod(a, b, r, WOOD));
    at.ties.forEach(([a, b, r]) => rod(a, b, r, ROPE));
    banner(out, { ...at.banner, role });
    if (at.rock) {
      const [, y] = at.statue.foot;
      rock(out, () => y + OUTCROP.sunk - TOP, at.rock, 4);
    }
    if (at.altar) {
      const [x0, y0, z0, x1, y1, z1] = at.altar;
      const stone = [warm, ALTAR.moss];
      const { rim, lip, bevel, shade } = ALTAR;
      block(out, [x0, y0, z0], [x1, y1 - rim, z1], bevel, dark * shade, stone);
      block(
        out,
        [x0 - lip, y1 - rim, z0 - lip],
        [x1 + lip, y1, z1 + lip],
        bevel,
        dark * shade * 1.1,
        stone,
      );
    }
    statue(out, { ...at.statue, role });
  });
  return out;
};
