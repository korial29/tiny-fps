// The crowd round the Dictator's arena on the music's bus (Audio.stage()): its murmur looped, its
// level and pitch following the excitement (boss/excite.ts), and a shout on each stir of it.
import type { Excitement } from '../../boss/excite';
import { MUSIC_RATE } from '../music';
import { MURMUR, MURMUR_RATE, SHOUT, SHOUT_OF } from './data';
import type { CrowdId } from './data';

export interface Stands {
  /** Sets the murmur to the excitement at `now` (seconds, the excitement's clock). */
  update(now: number): void;
}

/** Plays into `bus` on `ctx`'s clock the crowd sounds `samples` gives, mono at MUSIC_RATE. */
export const createStands = (
  ctx: BaseAudioContext,
  bus: AudioNode,
  samples: (id: CrowdId) => Float32Array,
  excite: Excitement,
): Stands => {
  const buffers = new Map<CrowdId, AudioBuffer>();
  const source = (id: CrowdId, vol: number) => {
    let b = buffers.get(id);
    if (!b) {
      const s = samples(id);
      b = ctx.createBuffer(1, s.length, MUSIC_RATE);
      b.getChannelData(0).set(s);
      buffers.set(id, b);
    }
    const gain = ctx.createGain();
    gain.gain.value = vol;
    gain.connect(bus);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(gain);
    return { src, gain };
  };
  const murmur = source('murmur', MURMUR[0]);
  murmur.src.loop = true;
  murmur.src.start();
  excite.on(stir => source(SHOUT_OF[stir], SHOUT[SHOUT_OF[stir]]).src.start());
  /** The excitement last set, set again only once it has moved by a hundredth. */
  let was = -1;
  return {
    update(now) {
      const e = excite.level(now);
      if (Math.abs(e - was) >= 0.01) {
        was = e;
        const t = ctx.currentTime;
        murmur.gain.gain.setTargetAtTime(MURMUR[0] + (MURMUR[1] - MURMUR[0]) * e, t, 0.25);
        murmur.src.playbackRate.setTargetAtTime(
          MURMUR_RATE[0] + (MURMUR_RATE[1] - MURMUR_RATE[0]) * e,
          t,
          0.25,
        );
      }
    },
  };
};
