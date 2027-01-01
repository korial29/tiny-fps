// The map the page draws, and the tactics demo's buildings on it where the tree has them.
import { ROLE } from '../../src/shared/kit';
import { MAPS, mapOf } from '../../src/shared/maps';
import { loadGenerators } from '../../src/shared/gen/load';
import { highlineOf } from '../../src/shared/gen/highline';
import { moonOf } from '../../src/shared/gen/moon';
import { beachOf } from '../../src/shared/gen/beach';
import { seraphOf } from '../../src/shared/gen/seraph';
import type { Out } from '../../src/client/verts';
import type { ShipOf } from '../../src/client/dropship/fleet';
import type { Vec3 } from '../shots-types';
import { cfg, mapKey } from './config';
import { st } from './state';

// A map drawn from a seed: the generators' chunk first (shared/gen/registry.ts).
if (cfg.seed !== undefined || cfg.open !== undefined) {
  await loadGenerators();
}
// The caves' map comes in its own chunk (shared/caves/load.ts), where the tree has it so.
if (mapKey === 'caves') {
  const load = Object.values(
    import.meta.glob<{ loadCaves: () => Promise<void> }>('../../src/shared/caves/load.ts'),
  )[0];
  await (await load?.())?.loadCaves();
}
/** So do the insurgent city's (shared/revolt/load.ts, 2027-01-01), where the tree has them apart. */
if (mapKey === 'revolt') {
  const load = Object.values(
    import.meta.glob<{ loadRevolt: () => Promise<void> }>('../../src/shared/revolt/load.ts'),
  )[0];
  await (await load?.())?.loadRevolt();
}
/** The tactics' open maps (gen/open/, 2026-12-22), where the tree has them; a ref from before draws the map's own. */
const [openMaps] = Object.values(
  import.meta.glob<{ opener: () => ((key: string, seed: number) => typeof MAPS.x) | undefined }>(
    '../../src/shared/gen/registry.ts',
    { eager: true },
  ),
);
const mapDef =
  (cfg.open === undefined ? undefined : openMaps.opener?.()?.(mapKey, cfg.seed ?? cfg.open)) ??
  (cfg.palette !== undefined && cfg.seed !== undefined && mapKey === 'highline'
    ? highlineOf(cfg.seed, cfg.palette)!
    : cfg.palette !== undefined && cfg.seed !== undefined && mapKey === 'tranquility'
      ? moonOf(cfg.seed, cfg.palette)!
      : cfg.palette !== undefined && cfg.seed !== undefined && mapKey === 'landfall'
        ? beachOf(cfg.seed, cfg.palette)!
        : cfg.palette !== undefined && cfg.seed !== undefined && mapKey === 'seraphfall'
          ? seraphOf(cfg.seed, cfg.palette)!
          : cfg.mode || cfg.seed !== undefined
            ? mapOf(mapKey, cfg.mode, cfg.seed, cfg.den)
            : MAPS[mapKey]);
/**
 * The tactics demo's buildings (demo/rts/buildings/), with `rts` on Highline, where the tree has
 * them (a ref from before draws the bare roofs): Highline's definition with them, of its own.
 */
const [rtsBrushes] = Object.values(
  import.meta.glob<{ withBuildings: (def: typeof mapDef) => typeof mapDef }>(
    '../../src/shared/tactics/buildings/brushes.ts',
    { eager: true },
  ),
);
const [rtsMesh] = Object.values(
  import.meta.glob<{
    drawBuildings: (v: Out, owners: readonly number[], site?: unknown) => void;
  }>('../rts/buildings/mesh.ts', { eager: true }),
);
/**
 * A generated Highline with the buildings where its layout has room for them (lot 3, 2026-12-20,
 * src/shared/tactics/buildings/site/), and since lot 4 Tranquility's own and generated, on their slabs, where
 * the tree has it; a ref from before draws Highline's where they stand on Highline.
 */
const [rtsSite] = Object.values(
  import.meta.glob<{
    tacticsFor: (map: string, def: typeof mapDef) => typeof mapDef;
    siteIn: (def: typeof mapDef) => unknown;
  }>('../../src/shared/tactics/buildings/site/brushes.ts', { eager: true }),
);
export const shotDef =
  cfg.rts && mapDef === MAPS.highline && rtsBrushes
    ? rtsBrushes.withBuildings(mapDef)
    : cfg.rts && rtsSite
      ? rtsSite.tacticsFor(mapKey, mapDef)
      : mapDef;
const shotSite = rtsSite?.siteIn(shotDef);
const [rtsShips] = Object.values(
  import.meta.glob<{
    drawShip: (
      v: Out,
      f: { team: number; spot: Vec3; yaw: number; lands: number; shipOf?: ShipOf },
      t: number,
      eye: Vec3,
    ) => void;
  }>('../rts/dropship/draw.ts', { eager: true }),
);
/** The other factions' ships, by class (Fly.fleet), absent from an older ref. */
const fleetModels = import.meta.glob<{ shipOf: ShipOf }>(
  '../../src/client/dropship/{krigare,hyoko}/model.ts',
  { eager: true },
);
const fleetShip = (role: number | undefined) => {
  const name = role === ROLE.HUNTER ? 'krigare' : role === ROLE.NINJA ? 'hyoko' : '';
  return fleetModels[`../../src/client/dropship/${name}/model.ts`]?.shipOf;
};
export const rtsDraw =
  cfg.rts && rtsMesh
    ? (v: Out) => {
        rtsMesh.drawBuildings(v, cfg.owners ?? [0, -1, 1], shotSite);
        for (const s of rtsShips ? (cfg.ships ?? []) : []) {
          const t = s.t + (st.now - st.shipFrom) / 1000;
          const f = { team: s.team, spot: s.at, yaw: s.yaw, lands: 0 };
          rtsShips.drawShip(v, { ...f, shipOf: fleetShip(st.shipRole) }, t, st.shotEye);
        }
      }
    : undefined;
