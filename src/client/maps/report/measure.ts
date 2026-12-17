// A map's report: its measures by name (metres, counts, seconds), and the lines that say where each
// worst one is. See docs/PLAN.md#map-report.
import { problems } from '../../../../test/pickups';
import {
  brushGaps,
  cracks,
  mirrorLine,
  overlaps,
  pointGap,
  room,
} from '../../../shared/mapcheck/geometry';
import { RACKS, missingRacks } from '../../../shared/mapcheck/racks';
import { build } from '../../../shared/world';
import type { WorldDef } from '../../../shared/world';
import { ROUTES, flyTrip } from './routes';
import type { Flown, Side } from './routes';
import { vertices } from './vertices';

type Vec3 = [number, number, number];

export interface MapReport {
  map: string;
  measure: Record<string, number>;
  /** What the worst of each measure is, one line each, and each route leg's landing. */
  notes: string[];
  routes: Record<string, Flown>;
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const at = (p: readonly number[]) => `(${p.map(v => r3(v)).join(', ')})`;
/** The narrowest crack counted (m): under it is float noise between strips of a ramp. */
const MIN_CRACK = 0.01;
const least = (l: number[]) => (l.length ? Math.min(...l) : Infinity);

/** The points of a map's pick-ups, red's then blue's halves not told apart. */
const pickups = (def: WorldDef): Vec3[] => [
  ...(def.packs ?? []),
  ...(def.ammo ?? []),
  ...(def.cells ?? []),
  ...(def.vests ?? []),
];

/**
 * The report of the map `def` under the name `map` (a key of MAPS: its routes in ROUTES), without
 * its vertices unless `verts` (the scenery's chunk is loaded and built: about a second a map).
 */
export const report = async (map: string, def: WorldDef, verts = true): Promise<MapReport> => {
  const m: Record<string, number> = {};
  const notes: string[] = [];
  const { brushes, teams } = def;
  const [red, blue] = teams;

  // Symmetry across the line halfway between the flags: ROOFTOPS, the physics test course, is not
  // mirrored.
  if (map === 'rooftops') {
    notes.push('not mirrored: the test course has no sym.* measures');
  } else {
    const zed = 2 * mirrorLine(def);
    const gaps = brushGaps(brushes, zed);
    const worst = gaps.reduce((w, g, k) => (g > gaps[w] ? k : w), 0);
    m['sym.brushes'] = r3(gaps[worst] ?? 0);
    m['sym.unmatched'] = gaps.filter(g => g > 1e-6).length;
    m['sym.bases'] = r3(pointGap([red.base], [blue.base], zed));
    m['sym.spawns'] = r3(
      pointGap(
        red.spawns.map(s => [s[0], s[1], s[2]]),
        blue.spawns.map(s => [s[0], s[1], s[2]]),
        zed,
      ),
    );
    m['sym.racks'] = r3(
      Math.max(
        0,
        ...RACKS.filter(r => red[r] && blue[r]).map(r => pointGap([red[r]!], [blue[r]!], zed)),
      ),
    );
    m['sym.pickups'] = r3(pointGap(pickups(def), pickups(def), zed));
    notes.push(`mirror line z = ${r3(zed / 2)}`);
    if (m['sym.unmatched']) {
      const b = brushes[worst];
      notes.push(
        `sym.brushes: brush ${worst} ${at(b.min)} to ${at(b.max)} has no twin within ${m['sym.brushes']} m`,
      );
    }
  }

  // Clearances: brushes (no ghost) into each other, cracks, the room of a body where it stands.
  const over = overlaps(brushes, 'solid');
  const deep = over.reduce((w, o) => (o.m > w.m ? o : w), { i: -1, j: -1, m: 0 });
  m['overlap.count'] = over.length;
  m['overlap.depth'] = r3(deep.m);
  if (over.length) {
    notes.push(`overlap.depth: brushes ${deep.i} and ${deep.j}, ${r3(deep.m)} m into each other`);
  }
  const crack = cracks(brushes, 'solid', MIN_CRACK);
  m['crack.count'] = crack.length;
  if (crack.length) {
    const c = crack.reduce((w, o) => (o.m < w.m ? o : w));
    notes.push(`crack.count: the narrowest between brushes ${c.i} and ${c.j}, ${r3(c.m)} m`);
  }
  // Ghost against ghost: the collision boxes under a drawn mesh, a body's size in the steps.
  const ghost = cracks(brushes, 'ghost', MIN_CRACK);
  m['cracks.ghost'] = ghost.length;
  if (ghost.length) {
    const c = ghost.reduce((w, o) => (o.m < w.m ? o : w));
    notes.push(`cracks.ghost: the narrowest between brushes ${c.i} and ${c.j}, ${r3(c.m)} m`);
  }
  const spawns = teams.flatMap(t => t.spawns.map((s): Vec3 => [s[0], s[1], s[2]]));
  m['room.spawn'] = r3(least(spawns.map(s => room(brushes, s))));
  m['room.flag'] = r3(least(teams.map(t => room(brushes, t.base))));
  m['room.rack'] = r3(
    least(teams.flatMap(t => RACKS.flatMap(r => (t[r] ? [room(brushes, t[r])] : [])))),
  );
  m['room.pickup'] = r3(least(pickups(def).map(p => room(brushes, p))));
  m['spawn.spacing'] = r3(
    least(
      teams.flatMap(t =>
        t.spawns.flatMap((a, i) =>
          t.spawns.slice(i + 1).map(b => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])),
        ),
      ),
    ),
  );

  // Racks and pick-ups.
  const missing = missingRacks(def);
  m['racks.missing'] = missing.length;
  if (missing.length) {
    notes.push(`racks.missing: ${missing.join(', ')}`);
  }
  const bad = problems(def);
  m['pickups.problems'] = bad.length;
  notes.push(...bad.map(p => `pickups.problems: ${p}`));

  // The routes, flown leg by leg with the real physics.
  const w = build(def);
  const routes: Record<string, Flown> = {};
  for (const [name, trip] of Object.entries(ROUTES[map] ?? {})) {
    for (const side of ['red', 'blue'] as Side[]) {
      const f = flyTrip(w, trip(side));
      const key = `route.${name}.${side}`;
      routes[key] = f;
      m[`${key}.fail`] = f.failed;
      m[`${key}.miss`] = r3(Math.max(0, ...f.landings.map(l => l.miss)));
      m[`${key}.seconds`] = r3(f.seconds);
      for (const l of f.landings) {
        notes.push(
          `${key} leg ${l.n} ${l.k}: landed ${at(l.at)}, aimed ${at(l.aim)}, ${r3(l.miss)} m off${l.n === f.failed ? ', FAILED' : ''}`,
        );
      }
    }
  }

  if (verts) {
    const v = await vertices(def);
    m['verts.all'] = v.all;
    m['verts.near'] = v.near;
    m['verts.far'] = v.far;
  }
  return { map, measure: m, notes, routes };
};
