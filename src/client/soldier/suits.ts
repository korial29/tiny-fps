// The space suits of a map with helmets (Tranquility), dressed at the renderer's warm-up. A runner's
// suit is built the first time one is drawn near or close: his armour's plates for the shader
// (render/flesh.ts armourOf(), some 9 ms close up), his helmet and his pack in his team's colour
// (soldier/gear.ts, the helmet some 5 ms). The first runner a player saw close, or himself seen
// from outside as he boarded a ship, stalled that frame: 30 to 60 ms (monkey test, 2026-12-18).
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { teamRgb } from '../flag/flag';
import { scratch } from '../verts';
import { animate } from './animate';
import { soldier } from './draw';
import type { Runner } from './types';
import { BUILDS, LODS, TEAMS } from './data/suits';

/**
 * A suited runner of each build and team drawn at each level, for nobody: a step each (render/shots.ts
 * warmSteps()). `armored`: the map's armour over the suit (WorldDef.armor), as render/fill.ts draws it.
 */
export const suits = (armored: boolean): (() => void)[] =>
  BUILDS.flatMap(build =>
    TEAMS.flatMap(team =>
      LODS.map(lod => () => {
        const p: PlayerState = {
          ...STILL,
          ...{ id: -2, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 },
        };
        const book = new Map<number, Runner>();
        const builds = new Map([[p.id, build]]);
        const looks = new Map([[p.id, { role: ROLE.ASTRONAUT }]]);
        animate(book, [p], 1 / 60, undefined, undefined, [], builds, looks);
        scratch(v => soldier(v, book.get(p.id)!, teamRgb(team), lod, true, armored, []));
      }),
    ),
  );
