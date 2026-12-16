// The briefing scenes are shared by the three factions (the user, 2026-12-16): their banners,
// uniforms and their light are painted in two reserved ramps (scripts/art/conquest/brief_kit.py),
// ours in the Terran's colours and the rival's in the Krigare's, and swapped here for the
// player's faction and the rival he fights.
import { ROLE } from '../../src/shared/kit';
import type { ModePicture } from '../mode-art';

/** Each faction's banner ramp, dark to light, its middle step the faction's main colour (FACTION_COLOURS). */
export const RAMPS: Readonly<Record<number, readonly string[]>> = {
  [ROLE.MARINE]: ['0c1a66', '1c32a8', '3a5cff', '7c94ff', 'd4ddff'],
  [ROLE.NINJA]: ['0a4f60', '1a8ca4', '4fe6ff', '9cf0ff', 'eafcff'],
  [ROLE.HUNTER]: ['6a0a28', 'a8143e', 'ff2f6e', 'ff7fa2', 'ffd0de'],
};
/** The ramps the pictures are painted in: ours (brief_kit.OURS) and the rival's (brief_kit.THEIRS). */
export const PAINTED_OURS = RAMPS[ROLE.MARINE];
export const PAINTED_THEIRS = RAMPS[ROLE.HUNTER];

/**
 * The picture with its banner colours swapped: ours for `faction`'s, the rival's for `rival`'s
 * (left as painted without one). Each palette entry is swapped once, from its painted colour, so a
 * faction whose ramp is the other painted one is no trouble.
 */
export const recolour = (
  [palette, pixels]: ModePicture,
  faction: number,
  rival?: number,
): ModePicture => {
  let out = '';
  for (let at = 0; at < palette.length; at += 6) {
    const c = palette.slice(at, at + 6);
    const o = PAINTED_OURS.indexOf(c);
    const t = PAINTED_THEIRS.indexOf(c);
    out += o >= 0 ? RAMPS[faction][o] : t >= 0 && rival !== undefined ? RAMPS[rival][t] : c;
  }
  return [out, pixels];
};
