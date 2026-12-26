// What Kazehime throws and blows, as it is drawn (docs/KAZEHIME.md; the user, 2026-12-25), from the snapshot and at the
// rules' own places and sizes (shared/boss/kaze/): what one sees is what hits, and what one stands in shelters. Her model
// and her blades are kaze/'s. The nave's chunk brings it (Decor.storm, seraph/seraphfall.ts): no other map loads it or runs
// a line of it. Everything is laid out with the renderer, nothing is made in a frame.
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { Pieces } from '../../render/store';
import { kazeId } from '../../survival/look';
import type { Out } from '../../verts';
import { createMotes } from '../storm/motes';
import { createBlades } from './blades';
import { MOTES, MOTES_MAX } from './data';
import { createDive } from './dive';
import { createDrafts } from './drafts';
import { createEye } from './eye';
import { createGust } from './gust';
import { createHer } from './her';
import { createShrines } from './shrines';
import { createTrack } from './track';
import type { Told } from './track';
import { createWheel } from './wheel';

/** A match's drawer in `world`: each frame, at the drawn clock `now` (s), from the latest snapshot; whole blades go into the frame's `pieces`. It casts no shadow. */
export const createBattle = (world: World) => {
  const track = createTrack();
  const motes = createMotes(MOTES, MOTES_MAX);
  const blades = createBlades(world, motes);
  const wheel = createWheel(world, motes);
  const eyes = createEye();
  const drafts = createDrafts(motes);
  const gust = createGust(world);
  const dive = createDive(motes);
  const shrines = createShrines(motes);
  const her = createHer(motes);

  return (out: Out, eye: Vec3, now: number, s: Told | undefined, pieces?: Pieces): void => {
    track.see(s, kazeId(), now);
    if (track.on) {
      eyes(out, track, eye, now);
      drafts(out, track, eye, now);
      gust(out, track, eye, now);
      dive(out, track, eye, now);
      wheel(out, track, eye, now);
      blades(out, pieces, track, eye, now);
      shrines(out, pieces, track, eye, now);
      her(out, track, eye, now);
    }
    motes.draw(out, eye, now);
  };
};
