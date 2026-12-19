// The Dictator's fight's music on the music's bus (Audio.stage()): a variation a phase, looped, and
// at a phase's change the next on the bar line, through its fill (logic.ts), the last fading out
// under the fill's first beat: no cut, no silence.
import { MUSIC_RATE } from '../music';
import { FADE, GAIN, LEAD, TUNE_OF } from './data';
import type { PieceId, TuneId } from './data';
import { plan } from './logic';

export interface BossPlayer {
  /** The fight's phase (PHASE) as the last snapshot told it; the same again does nothing. */
  phase(p: number): void;
}

/** The variation playing, from when, and its source and gain. */
interface Playing {
  id: TuneId;
  t0: number;
  src: AudioBufferSourceNode;
  gain: GainNode;
}

/** Plays into `bus` on `ctx`'s clock the pieces `samples` gives, mono at MUSIC_RATE. */
export const createBossPlayer = (
  ctx: BaseAudioContext,
  bus: AudioNode,
  samples: (id: PieceId) => Float32Array,
): BossPlayer => {
  const buffers = new Map<PieceId, AudioBuffer>();
  const bufferOf = (id: PieceId) => {
    let b = buffers.get(id);
    if (!b) {
      const s = samples(id);
      b = ctx.createBuffer(1, s.length, MUSIC_RATE);
      b.getChannelData(0).set(s);
      buffers.set(id, b);
    }
    return b;
  };
  const start = (id: PieceId, at: number, loop: boolean) => {
    const gain = ctx.createGain();
    gain.gain.value = GAIN[id] ?? 1;
    gain.connect(bus);
    const src = ctx.createBufferSource();
    src.buffer = bufferOf(id);
    src.loop = loop;
    src.connect(gain);
    src.start(at);
    return { src, gain };
  };
  let now: Playing | undefined;
  return {
    phase(p) {
      const id = TUNE_OF[p];
      if (!id || id === now?.id) {
        return;
      }
      if (!now) {
        const t0 = ctx.currentTime + LEAD;
        now = { id, t0, ...start(id, t0, true) };
        return;
      }
      const { at, fill, start: t0 } = plan(ctx.currentTime, now.id, now.t0, id);
      now.gain.gain.setValueAtTime(1, at);
      now.gain.gain.linearRampToValueAtTime(0, at + FADE);
      now.src.stop(at + FADE);
      if (fill) {
        start(fill, at, false);
      }
      now = { id, t0, ...start(id, t0, true) };
    },
  };
};
