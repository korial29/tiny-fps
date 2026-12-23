// Who holds a camp (the user, 2026-12-23), drawn only: one banner and one statue of its faction's
// emblem (emblem/), nothing collided. The banner hangs on the ruins' back wall; the statue stands
// on a shrine hung from Heaven behind the arch (shrine.ts), past the map's edge. The camps are the
// same on every generated Seraphfall; the tactics' open map, another chunk, has none.
import { MID, type Remains } from '../../../shared/seraph/constants';
import { banner } from '../../emblem/banner';
import type { BannerAt } from '../../emblem/banner';
import type { Crests } from '../../emblem/crests';
import { statue } from '../../emblem/statue';
import type { StatueAt } from '../../emblem/statue';
import type { Vec3 } from '../../mesh';
import { mirrored } from '../mesh';
import { tinted } from '../remains';
import { CREST_CLOTHS, CREST_LAMP, HUNG, SHRINE, STATUE } from './data';
import { chains, masonry } from './shrine';

/** Where a team's banner and statue go: red's (0), blue's its mirror. */
export const crestAt = (
  team: number,
): { banner: Omit<BannerAt, 'role'>; statue: Omit<StatueAt, 'role'> } => {
  const side = ([x, y, z]: Vec3): Vec3 => [x, y, team ? 2 * MID - z : z];
  const yaw = team ? Math.PI : 0;
  const { x, top, z, off, width, tall, grip } = HUNG;
  return {
    banner: {
      cloth: CREST_CLOTHS[team],
      top: side([x, top, z - off]),
      yaw,
      width,
      height: width * tall,
      reach: off + grip,
      lamp: CREST_LAMP,
    },
    statue: {
      foot: side([SHRINE.x, SHRINE.top - STATUE.sunk, SHRINE.z - STATUE.ahead]),
      yaw,
      scale: STATUE.scale,
      glow: STATUE.glow,
    },
  };
};

/** The vertices of the crests: at each camp somebody holds, its banner, and its statue on its shrine in the map's tints. */
export const crest = (crests: Crests, tint?: Remains['tint']): number[] =>
  crests.flatMap(([role], team) => {
    if (role === undefined) {
      return [];
    }
    let shrine: number[] = [];
    masonry(shrine, !team);
    chains(shrine);
    if (team) {
      shrine = mirrored(shrine, MID);
    }
    if (tint) {
      tinted(shrine, tint);
    }
    const at = crestAt(team);
    banner(shrine, { ...at.banner, role });
    statue(shrine, { ...at.statue, role });
    return shrine;
  });
