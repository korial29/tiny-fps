// The tactics view's hooks in the game's frame (play/frame/overview.ts; moved out of main.ts,
// 2026-12-20): the camera while the view is on, the buildings and the dropships drawn in either
// view, the hero driven by his squad's bot (the host's), the fog over the enemy, and the markers. uninstall()
// gives the frame back as it was.
import { SUN_AREA } from '../../src/client/render/constants';
import type { Vec3 } from '../../src/client/mesh';
import { overview } from '../../src/client/play/frame/overview';
import { buildingWarmups, drawBuildings } from './buildings/mesh';
import { eyeOf } from './camera';
import type { Rts } from './camera';
import type { createControl } from './control/control';
import { CUTAWAY, FOG, FOV_ADD, SHADOW_SPAN } from './data';
import { createDropships } from './dropship/draw';
import { createFleets } from './dropship/fleets';
import { shipLanding } from '../../src/shared/tactics/dropship/land';
import type { Overlay, createMarks } from './marks';
import type { TacticsLink } from './link/types';
import { floorAt } from '../../src/shared/physics';
import { spotOf } from './vehicles/spot';
import type { MarkedVehicle } from './vehicles/marks';

/** Runs `builds` one after the other, each in an idle time of its own (a timeout where none). */
const warmEach = (builds: (() => unknown)[]) => {
  const later: (f: () => void) => unknown = globalThis.requestIdleCallback ?? setTimeout;
  const next = () => {
    builds.shift()?.();
    if (builds.length) {
      later(next);
    }
  };
  if (builds.length) {
    later(next);
  }
};

export const installView = (o: {
  link: TacticsLink;
  cam: Rts;
  /** Whether the tactics view is on (else the hero's eyes). */
  on: () => boolean;
  control: ReturnType<typeof createControl>;
  marks: ReturnType<typeof createMarks>;
  /** The consoles shown, which the markers leave clear. */
  covered: () => Overlay['covered'];
  /**
   * Whether the game's pause menu shows (its lock let go): the markers' canvas sits over the game,
   * so they are wiped rather than drawn over the menu's buttons (the user, 2026-12-21).
   */
  paused: () => boolean;
}) => {
  const { link, cam, control } = o;
  const { world, side: tactics } = link;
  overview.at = () => {
    if (!o.on()) {
      return undefined;
    }
    const { pov, yaw, pitch } = eyeOf(cam);
    const area = Math.max(SUN_AREA, SHADOW_SPAN * cam.h);
    return { pov, yaw, pitch, fov: FOV_ADD, at: [cam.x, cam.y, cam.z], area, fog: FOG };
  };

  /** The drops whose ships we see: ours always, the enemy's landing under a flank's radar of ours. */
  const seenDrops = () =>
    tactics.drops().filter(d => d.team === tactics.team() || tactics.onRadar(tactics.team(), d.at));

  // The buildings in either view, each point's lights in its holder's colour; and the dropships of
  // the drops we see: ours always, the enemy's landing under a flank's radar of ours.
  const fleets = createFleets(link.shop.kinds, link.foe);
  const ships = createDropships(
    (spot, team) => shipLanding(world, spot, team),
    team => fleets.shipOf(team, tactics.team()),
  );
  // Their meshes built ahead, one an idle time, rather than in the frame each first shows (the
  // user, 2026-12-19: preload 3D pieces): what the match can show alone.
  warmEach(link.buildings ? buildingWarmups(link.site) : []);
  /** The team the ships are warmed for: their colours are known once our seat is. */
  let warmed: number | undefined;
  const warmShips = () => {
    const team = tactics.team();
    if (link.seated() && team !== warmed) {
      warmed = team;
      void fleets.warmups(team).then(warmEach);
    }
  };
  overview.draw = v => {
    warmShips();
    if (link.buildings) {
      drawBuildings(
        v,
        tactics.points().map(p => p.owner),
        link.site,
      );
    }
    const me = link.me();
    const eye = overview.at?.()?.pov ?? (me ? [me.x, me.y + 1.6, me.z] : [0, 0, 0]);
    ships.draw(v, seenDrops(), performance.now() / 1000, eye as Vec3);
  };
  // The scenery cut open round the fighters where it hides them (data.ts CUTAWAY).
  overview.cut = CUTAWAY[world.def.scenery ?? ''];
  // While the tactics view is on, the hero plays in his squad, driven by its bot: the host plays
  // him (Player.driven), the game draws him from the snapshots.
  overview.follow = o.on;
  // The racks and the pick-ups are the hero's, in first person alone (the user, 2026-12-24).
  overview.bare = o.on;

  /** The last order's acknowledgement where it shows: the spot, or the target while he is up. */
  const ackOf = (): Overlay['ack'] => {
    const a = control.ack();
    if (a?.kind === 'move') {
      return { kind: 'move', at: a.at, t: a.t };
    }
    const p = a && tactics.alive(a.id);
    return a && p ? { kind: 'attack', at: [p.x, p.y, p.z], t: a.t } : undefined;
  };

  /** The vehicles up that our side knows of, ours selected with where their orders take them. */
  const vehicles = (): MarkedVehicle[] => {
    const chosen = new Set(control.vehicles().map(v => v.slot));
    return tactics
      .vehicles()
      .filter(v => v.state === 'up')
      .map(v => {
        const at = spotOf(v, tactics.alive);
        const ours = v.team === tactics.team();
        const under = ['move', 'patrol', 'retreat', 'attack'].includes(v.order ?? '');
        return {
          team: v.team,
          kind: v.kind,
          hp: v.hp,
          at,
          ground: floorAt(world, at[0], at[2], at[1] + 0.5),
          selected: ours && chosen.has(v.slot),
          ...(ours && under ? { to: v.at, attack: v.order === 'attack' } : {}),
        };
      });
  };

  /** The selected squads' fighters, and a number over the first one up of each of the hero's squads. */
  const overlay = (): Overlay => {
    const ids = control.selected().flatMap(s => s.ids);
    const labels = new Map<number, number>();
    for (const sq of tactics.squads().filter(s => s.team === tactics.team())) {
      const first = sq.ids.find(id => tactics.alive(id));
      if (first !== undefined) {
        labels.set(first, sq.n);
      }
    }
    return {
      covered: o.covered(),
      points: tactics.points(),
      vehicles: vehicles(),
      selected: new Set(ids),
      labels,
      types: tactics.types(),
      ack: ackOf(),
      box: control.drag(),
      face: control.face(),
      places: ids.flatMap(id => {
        const to = tactics.alive(id) && link.orderTo(id);
        return to ? [to] : [];
      }),
      cursor: control.cursor(),
    };
  };
  // The fog of war (fog.ts): an enemy is drawn, model and marker, only once our side sees him or
  // he stands under the radar of a flank we hold; his shots and sounds still give a fight away.
  overview.hide = id => tactics.benched(id) || !tactics.sees(tactics.team(), id);
  overview.seen = (others, me) =>
    o.paused() ? o.marks.clear() : o.marks.draw(overview.at!()!, others, me, overlay());
  // Every frame's runners to the link: a remote page's side reads where each fighter stands.
  overview.runners = link.look;

  return {
    uninstall() {
      overview.at = overview.draw = overview.follow = overview.hide = overview.seen = undefined;
      overview.bare = undefined;
      overview.runners = undefined;
      overview.cut = undefined;
    },
  };
};
