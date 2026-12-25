// A boss's fight's music in a match (the Dictator's; the Jarl's, docs/JARL.md): on the first snapshot with him, the map's music gives
// way (Audio.stage()), his scores' chunk (dictator.ts, jarl-fight.ts) loads and renders its pieces in the page's
// idle time, one at a time, the first heard first, while the match still loads; then each phase
// the snapshots tell switches the variation (player.ts). The same chunk brings his acts' sounds
// (blows/fight.ts), handed each snapshot from here. Keyed on the fight, never on the map.
import type { Snapshot } from '../../../shared/types';
import type { Audio } from '../audio';
import { bossIn } from '../../../shared/boss/kinds';
import type { BossKind } from '../../../shared/boss/kinds';
import { JARL_PIECES, PIECES } from './data';
import type { Fight } from './blows/hearing';
import type { PieceId } from './data';
import { createBossPlayer } from './player';
import type { BossPlayer } from './player';

/** Runs `f` when the page idles, or soon where it cannot tell. */
const later = (f: () => void) =>
  typeof requestIdleCallback == 'function' ? requestIdleCallback(f) : setTimeout(f, 0);

/** What a boss's chunk brings. */
interface Score {
  piece: (id: PieceId) => Float32Array;
  createFight: (audio: Audio) => Fight;
}

/** Hears each snapshot, for the player `me` (no Snapshot.boss in every other mode, silent here). */
export const createBossMusic = (
  audio: Audio,
  load: (kind?: BossKind) => Promise<Score> = kind =>
    kind === 'jarl' ? import('./jarl-fight') : import('./dictator'),
  /** The loading bar's (play/loads.ts): it waits for the scores. */
  wait: (p: Promise<unknown>) => void = () => {},
) => {
  const ready = new Map<PieceId, Float32Array>();
  let render: ((id: PieceId) => Float32Array) | undefined;
  let bus: [BaseAudioContext, AudioNode] | undefined;
  let player: BossPlayer | undefined;
  let fight: Fight | undefined;
  let pieces: readonly PieceId[] = PIECES;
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
  /** The acts' sounds first, all short: nothing renders them in time once he strikes. */
  const ahead = () => {
    if (fight!.bank()) {
      later(ahead);
      return;
    }
    const id = pieces.find(p => !ready.has(p));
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
  return (s: Pick<Snapshot, 'boss' | 'over' | 'players'>, me: number) => {
    fight?.see(s, me);
    const p = s.boss?.phase ?? 0;
    if (!p || p === want) {
      return;
    }
    const first = !want;
    want = p;
    if (first) {
      const kind = bossIn(p);
      if (kind === 'dreadnought' || kind === 'kazehime') {
        // No score of their own yet: the Dictator's is not for them.
        return;
      }
      pieces = kind === 'jarl' ? JARL_PIECES : PIECES;
      audio.stage((ctx, b) => {
        bus = [ctx, b];
        begin();
      });
      wait(
        load(kind)
          .then(m => {
            render = m.piece;
            fight = m.createFight(audio);
            later(ahead);
            begin();
          })
          .catch(() => {}),
      );
    }
    player?.phase(p);
  };
};
