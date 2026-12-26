// What the Dreadnought fires, marks the floor with and gives off, as it is drawn (docs/DREADNOUGHT.md; the user,
// 2026-12-25), from the snapshot and at the rules' own places and sizes: what one sees is what hits. Its model is
// dread/'s. The yard's chunk brings it (Decor.storm, highline.ts): no other map loads it or runs a line of it.
// Everything is laid out with the renderer, nothing is made in a frame.
import { SHOCK_R } from '../../../shared/boss/acts';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { dreadId } from '../../survival/look';
import type { Out } from '../../verts';
import { createTrack as createShock } from '../storm/track';
import { drawWave } from '../storm/wave';
import { createBeam } from './beam';
import { MOTES, MOTES_MAX, RISING } from './data';
import { createCracks, createFloor } from './floor';
import { createGun } from './gun';
import { createHeat } from './heat';
import { createMotes } from '../storm/motes';
import { createSalvo } from './salvo';
import { createTrack } from './track';
import type { Told } from './track';

/** A match's drawer in `world`: each frame, at the drawn clock `now` (s), from the latest snapshot. It casts no shadow. */
export const createBattle = (world: World) => {
  const track = createTrack();
  // The wave of its rise leaves as the Dictator's does: the storm's own reading of it.
  const shock = createShock();
  const [motes, cracks] = [createMotes(MOTES, MOTES_MAX), createCracks()];
  const beam = createBeam(world, motes);
  const gun = createGun(world, motes);
  const salvo = createSalvo(motes, cracks);
  const floor = createFloor(world, motes, cracks);
  const heat = createHeat(motes, cracks);

  return (out: Out, eye: Vec3, now: number, s: Told | undefined): void => {
    track.see(s, dreadId(), now);
    shock.see(s, dreadId(), now);
    if (track.on) {
      floor(out, track, eye, now);
      salvo(out, track, eye, now);
      gun(out, track, eye, now);
      beam(out, track, eye, now);
      heat(out, track, eye, now);
    }
    const { x, y, z, at } = shock.wave;
    drawWave(out, x, y, z, now - at, RISING, SHOCK_R);
    motes.draw(out, eye, now);
  };
};
