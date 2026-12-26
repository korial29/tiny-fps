// Highline's drawn-only detail over its brushes: the steel under its raised pieces, its towers'
// facades (bands, fins, lamps, fire escapes), its viaduct's girders, the plant on the roofs and the
// ledges dressed as air-conditioning plant (plant.ts). The
// map itself is bevelled by bevel.ts.
import { HIGHLINE } from '../../shared/map';
import { ownOf } from '../../shared/world';
import type { Brush, World, WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { TEX } from '../../shared/types';
import type { Out } from './parts';
import { escapes } from './escape';
import { facade } from './facade';
import { fins } from './fins';
import { plant } from './plant';
import { rooftops } from './roof';
import { supports } from './supports';
import { girders } from './viaduct';
import type { Tiers } from '../render/detail/tiers';
import { tiers } from '../render/detail/tiers';

/** Appends `v` to `out`, returns `out`. */
const add = (out: number[], v: number[]) => {
  for (let i = 0; i < v.length; i++) {
    out.push(v[i]);
  }
  return out;
};

/**
 * Each part of the detail of Highline drawn as `drawn` (city(), its first `n` brushes the map's), by
 * name: the vertex counts are reported per part. Each puts its pieces into the levels `t` (lod.ts),
 * those that cast no shadow into `t.bare`.
 */
export const parts = (world: World, drawn: World, n: number, pal: Vec3[]) => {
  const all = drawn.def.brushes;
  const map = all.slice(0, n);
  const floor = world.def.floor;
  const keys = pal.map(String);
  const light = (b: Brush, l: number) => 2 * Math.max(0, keys.indexOf(`${b.tint}`)) + l;
  return {
    supports: (t: Tiers) => add(t.base, supports(world.def)),
    // The bands stand at most 0.3 m proud and the fins 0.32 m by 0.1: no shadow (Tiers.bare).
    facade: (t: Tiers) => add(t.bare, facade(map, all, floor)),
    fins: (t: Tiers) => add(t.bare, fins(map, all, floor)),
    escapes: (t: Tiers) => escapes(map, all, floor, t),
    girders: (t: Tiers) => girders(map, floor, light, t),
    rooftops: (t: Tiers) => rooftops(map, all.slice(n), world.def, t),
    plant: (t: Tiers) => plant(map, all, floor, t),
  };
};

/**
 * The parts drawn flat (render/detail/flat.ts with surface/flat.ts, Programs.flat): small pieces in thin slivers, whose
 * texture and relief a player hardly sees and whose pixels cost the land's whole shader. The
 * facades' bands, podium and cornice stay on it, as the buildings, the roofs and the casings.
 */
export const FLAT_PARTS: ReadonlySet<string> = new Set([
  'supports',
  'fins',
  'escapes',
  'girders',
  'rooftops',
  'plant',
]);

/**
 * Layers the flat program cannot draw: a grate's holes and bars are its texture's (the fans'
 * grilles, the fire escapes' landings), flat it is a dark disc.
 */
const TEXTURED: ReadonlySet<number> = new Set([TEX.GRATE]);

/**
 * Splits the flat parts' vertices `v` (whole triangles): those on a TEXTURED layer are pushed
 * onto `full`, drawn with the rest of the detail; the others are returned.
 */
export const plain = (v: Out, full: Out): number[] => {
  const out: number[] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const to = TEXTURED.has(v[i + 8]) ? full : out;
    for (let j = i; j < i + 3 * STRIDE; j++) {
      to.push(v[j]);
    }
  }
  return out;
};

/** A map with Highline's detail: Highline itself, and the Dreadnought's yard on it. */
export const detailed = (def: Pick<WorldDef, 'brushes' | 'of' | 'yard'>) =>
  def.yard || (ownOf(def) as Pick<WorldDef, 'brushes'>).brushes === HIGHLINE.brushes;

/**
 * The detail of `world` drawn as `drawn` (city(), its first `n` brushes the map's, then the
 * skyline's), tints packed over the palette `pal`, in its levels (lod.ts): none for a map that is
 * not Highline. Only the parts `flat` says (FLAT_PARTS) if it is given, else the others.
 */
export const dress = (
  world: World,
  drawn: World,
  n: number,
  pal: Vec3[],
  flat?: boolean,
): Tiers => {
  const t = tiers();
  if (detailed(world.def)) {
    for (const [name, f] of Object.entries(parts(world, drawn, n, pal))) {
      if (flat === undefined || flat === FLAT_PARTS.has(name)) {
        f(t);
      }
    }
  }
  return t;
};
