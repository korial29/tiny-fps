// The Dictator's storm as it is drawn (docs/BOSS.md "STORM"): the bolts told on the floor, those that
// fall, and the shock wave of his RISE. The palace's chunk brings it (Decor.storm, palace/palace.ts):
// no other map loads it or runs a line of it. No mesh to warm up: a few circles made with the chunk.
import { volley } from '../../dictator/state';
import { bossId } from '../../survival/look';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { drawFall } from './bolt';
import { tellStorm } from './ear';
import { drawMark } from './mark';
import { createTrack, ran } from './track';
import type { Told } from './track';
import { drawWave } from './wave';

/** A match's drawer: each frame, at the drawn clock `now` (s), from the latest snapshot. It casts no shadow. */
export const createStorm = () => {
  const track = createTrack();
  return (out: Out, eye: Vec3, now: number, s: Told | undefined): void => {
    const news = track.see(s, bossId(), now);
    if (news) {
      tellStorm(news, eye);
      volley(!!news.told.length, !!news.fell.length);
    }
    for (const f of track.falls) {
      drawFall(out, f, eye, now);
    }
    const { x, y, z, at } = track.wave;
    drawWave(out, x, y, z, now - at);
    for (const m of track.marks()) {
      drawMark(out, m.x, m.y, m.z, ran(m, now), eye, now);
    }
  };
};
