// The Dictator's fight's music and crowd in a match: on the first snapshot with him, the map's
// music gives way (Audio.stage()), the boss chunk (dictator.ts) loads and renders its pieces and
// its crowd's sounds in the page's idle time, one at a time, the first heard first, while the match
// still loads; then each phase the snapshots tell switches the variation (player.ts), and the
// crowd follows the excitement (stands.ts). Keyed on the fight, never on the map.
import type { Excitement } from '../../boss/excite';
import type { BossState } from '../../../shared/types';
import type { Audio } from '../audio';
import { CROWD, PIECES } from './data';
import type { CrowdId, PieceId } from './data';
import { createBossPlayer } from './player';
import type { BossPlayer } from './player';
import { createStands } from './stands';
import type { Stands } from './stands';

/** Runs `f` when the page idles, or soon where it cannot tell. */
const later = (f: () => void) =>
  typeof requestIdleCallback == 'function' ? requestIdleCallback(f) : setTimeout(f, 0);

/** What the boss chunk renders. */
export interface Chunk {
  piece: (id: PieceId) => Float32Array;
  crowd: (id: CrowdId) => Float32Array;
}

/** Everything the chunk renders, in order: the music first heard, then the crowd. */
const ALL: readonly (PieceId | CrowdId)[] = [PIECES[0], ...CROWD, ...PIECES.slice(1)];

/**
 * Hears each snapshot's Snapshot.boss (undefined in every other mode, which stays silent here);
 * the crowd reads `excite`, which the snapshots feed too (play/net.ts).
 */
export const createBossMusic = (
  audio: Audio,
  excite: Excitement,
  load: () => Promise<Chunk> = () => import('./dictator'),
) => {
  const ready = new Map<PieceId | CrowdId, Float32Array>();
  let chunk: Chunk | undefined;
  let bus: [BaseAudioContext, AudioNode] | undefined;
  let player: BossPlayer | undefined;
  let stands: Stands | undefined;
  /** The phase last told, 0 before the first. */
  let want = 0;
  /** A sound rendered ahead, else now: the idle time had none left for it. */
  const samples = <T extends PieceId | CrowdId>(id: T) => {
    let s = ready.get(id);
    if (!s) {
      s = (PIECES as readonly string[]).includes(id)
        ? chunk!.piece(id as PieceId)
        : chunk!.crowd(id as CrowdId);
      ready.set(id, s);
    }
    return s;
  };
  const ahead = () => {
    const id = ALL.find(p => !ready.has(p));
    if (id) {
      samples(id);
      later(ahead);
    }
  };
  /** Plays once both the chunk and the sound are there. */
  const begin = () => {
    if (chunk && bus && !player) {
      player = createBossPlayer(...bus, samples);
      player.phase(want);
      stands = createStands(...bus, samples, excite);
    }
  };
  return (boss: BossState | undefined) => {
    const p = boss?.phase ?? 0;
    if (p) {
      stands?.update(performance.now() / 1000);
    }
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
      load()
        .then(m => {
          chunk = m;
          later(ahead);
          begin();
        })
        .catch(() => {});
    }
    player?.phase(p);
  };
};
