import { describe, expect, it } from 'vitest';
import { FACTION_COLOURS, FACTIONS } from '../../src/client/conquest/data';
import { ROLE } from '../../src/shared/kit';
import type { ModePicture } from '../mode-art';
import { PAINTED_OURS, PAINTED_THEIRS, RAMPS, recolour } from './recolour';

/** A palette of a plain grey, our main colour and the rival's light, three pixels. */
const picture: ModePicture = [`808080${PAINTED_OURS[2]}${PAINTED_THEIRS[4]}`, '#$%'];

describe('the briefing scenes’ recolouring', () => {
  it('keeps each faction’s main colour in the middle of its ramp', () => {
    for (const f of FACTIONS) {
      expect(`#${RAMPS[f][2]}`).toBe(FACTION_COLOURS[f].main);
      expect(`#${RAMPS[f][0]}`).toBe(FACTION_COLOURS[f].dark);
      expect(`#${RAMPS[f][4]}`).toBe(FACTION_COLOURS[f].light);
    }
  });

  it('paints ours in the player’s faction and theirs in the rival’s, nothing else', () => {
    const [palette, pixels] = recolour(picture, ROLE.NINJA, ROLE.MARINE);
    expect(palette).toBe(`808080${RAMPS[ROLE.NINJA][2]}${RAMPS[ROLE.MARINE][4]}`);
    expect(pixels).toBe(picture[1]);
  });

  it('swaps each colour once, from what was painted', () => {
    // A Krigare player against the Terran: ours becomes the painted rival's colours and back.
    const [palette] = recolour(picture, ROLE.HUNTER, ROLE.MARINE);
    expect(palette).toBe(`808080${PAINTED_THEIRS[2]}${PAINTED_OURS[4]}`);
  });

  it('leaves the rival as painted without one, and the Terran as painted', () => {
    expect(recolour(picture, ROLE.MARINE)).toEqual(picture);
  });
});
