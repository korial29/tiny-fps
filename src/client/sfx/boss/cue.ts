// The Dictator's fight's music in a match: on the first snapshot with him, the map's music gives
// way (Audio.stage()), the scores' chunk (dictator.ts) loads and renders its pieces in the page's
// idle time, one at a time, the first heard first, while the match still loads; then each phase
// the snapshots tell switches the variation (player.ts). Keyed on the fight, never on the map.
import type { BossState } from '../../../shared/types';
import type { Audio } from '../audio';
import { PIECES } from './data';
import type { PieceId } from './data';
import { createBossPlayer } from './player';
import type { BossPlayer } from './player';

/** Runs `f` when the page idles, or soon where it cannot tell. */
const later = (f: () => void) =>
  typeof requestIdleCallback == 'function' ? requestIdleCallback(f) : setTimeout(f, 0);

/** Hears each snapshot's Snapshot.boss (undefined in every other mode, which stays silent here). */
export const createBossMusic = (
  audio: Audio,
  load: () => Promise<{ piece: (id: PieceId) => Float32Array }> = () => import('./dictator'),
  /** The loading bar's (play/loads.ts): it waits for the scores. */
  wait: (p: Promise<unknown>) => void = () => {},
) => {
  const ready = new Map<PieceId, Float32Array>();
  let render: ((id: PieceId) => Float32Array) | undefined;
  let bus: [BaseAudioContext, AudioNode] | undefined;
  let player: BossPlayer | undefined;
  /** The phase last told, 0 before the first. */
  let want = 0;
  /** A piece rendered ahead, else now: the idle time had none left for it. */
  const samples = (id: PieceId) => {
    let s = ready.get(id);
    if (!s) {
      s = render!(id);
      ready.set(id, s);
    }
    return s;
  };
  const ahead = () => {
    const id = PIECES.find(p => !ready.has(p));
    if (id) {
      samples(id);
      later(ahead);
    }
  };
  /** Plays once both the scores and the sound are there. */
  const begin = () => {
    if (render && bus && !player) {
      player = createBossPlayer(...bus, samples);
      player.phase(want);
    }
  };
  return (boss: BossState | undefined) => {
    const p = boss?.phase ?? 0;
    if (!p || p === want) {
      return;
    }
    const first = !want;
    want = p;
    if (first) {
      audio.stage((ctx, b) => {
        bus = [ctx, b];
        begin();
      });
      wait(
        load()
          .then(m => {
            render = m.piece;
            later(ahead);
            begin();
          })
          .catch(() => {}),
      );
    }
    player?.phase(p);
  };
};
