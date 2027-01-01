// A boss's fight's music in a match (the Dictator's; the Jarl's, docs/JARL.md; the Dreadnought's, docs/DREADNOUGHT.md;
// Kazehime's, docs/KAZEHIME.md): on the first snapshot with him, the map's music gives
// way (Audio.stage()), his scores' chunk (dictator.ts, jarl-fight.ts, dread-fight.ts, kaze-fight.ts) loads and renders its pieces in the page's
// idle time, one at a time, the first heard first, while the match still loads; then each phase
// the snapshots tell switches the variation (player.ts). The same chunk brings his acts' sounds
// (blows/fight.ts), handed each snapshot from here. Keyed on the fight, never on the map.
import { filmed } from '../../../shared/boss/wave';
import { TICK_HZ } from '../../../shared/constants/core';
import type { Snapshot } from '../../../shared/types';
import type { Audio } from '../audio';
import { bossIn } from '../../../shared/boss/kinds';
import type { BossKind } from '../../../shared/boss/kinds';
import { BPM, DREAD_PIECES, JARL_PIECES, KAZE_PIECES, PIECES } from './data';
import type { Fight } from './blows/hearing';
import type { PieceId } from './data';
import { barOf } from './logic';
import { createBossPlayer } from './player';
import type { BossPlayer } from './player';

/** Runs `f` when the page idles, or soon where it cannot tell. */
const later = (f: () => void) =>
  typeof requestIdleCallback == 'function' ? requestIdleCallback(f) : setTimeout(f, 0);

/** The sting of the Jarl's cinematic is set off this near its bar, seconds; no skip is told from its end nearer than this. */
const SOON = 0.3;

/** What a boss's chunk brings. */
interface Score {
  piece: (id: PieceId) => Float32Array;
  createFight: (audio: Audio) => Fight;
}

/** Each boss's chunk, and the pieces it renders. */
const CHUNKS: Readonly<Record<BossKind, () => Promise<Score>>> = {
  dictator: () => import('./dictator'),
  jarl: () => import('./jarl-fight'),
  dreadnought: () => import('./dread-fight'),
  kazehime: () => import('./kaze-fight'),
};
const PIECES_OF: Readonly<Record<BossKind, readonly PieceId[]>> = {
  dictator: PIECES,
  jarl: JARL_PIECES,
  dreadnought: DREAD_PIECES,
  kazehime: KAZE_PIECES,
};

/** Hears each snapshot, for the player `me` (no Snapshot.boss in every other mode, silent here). */
export const createBossMusic = (
  audio: Audio,
  load: (kind: BossKind) => Promise<Score> = kind => CHUNKS[kind](),
  /** The loading bar's (play/loads.ts): it waits for the scores, rendered: the last pieces took a frame of 40 ms as the match showed (2026-12-26). */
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
  /** Seconds left of the Jarl's cinematic, 0 when none plays; whether his sting was set off. */
  let film = 0;
  let led = false;
  /** What plays now: nothing under his cinematic but, over its last bar, the sting that leads into the hunt. */
  const tune = () => {
    const left = film - barOf(BPM['hunt-in']);
    if (!film) {
      player?.phase(want);
    } else if (player && !led && left >= 0 && left < SOON) {
      led = true;
      player.lead(want, 'hunt-in', left);
    }
  };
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
  const ahead = (done: () => void) => {
    if (!fight!.bank()) {
      const id = pieces.find(p => !ready.has(p));
      if (!id) {
        done();
        return;
      }
      samples(id);
    }
    later(() => ahead(done));
  };
  /** Plays once both the scores and the sound are there. */
  const begin = () => {
    if (render && bus && !player) {
      player = createBossPlayer(...bus, samples);
      tune();
    }
  };
  return (s: Pick<Snapshot, 'boss' | 'over' | 'players'>, me: number) => {
    fight?.see(s, me);
    const p = s.boss?.phase ?? 0;
    const was = film;
    film = s.boss && filmed(s.boss) ? s.boss.t / TICK_HZ : 0;
    // Skipped, and not ended by itself: the sting stops at once, and the hunt starts afresh.
    if (led && !film) {
      led = false;
      if (was > SOON) {
        player!.cut();
      }
    }
    if (!p || p === want) {
      tune();
      return;
    }
    const first = !want;
    want = p;
    if (first) {
      const kind = bossIn(p) ?? 'dictator';
      pieces = PIECES_OF[kind];
      audio.stage((ctx, b) => {
        bus = [ctx, b];
        begin();
      });
      wait(
        load(kind)
          .then(m => {
            render = m.piece;
            fight = m.createFight(audio);
            begin();
            return new Promise<void>(r => later(() => ahead(r)));
          })
          .catch(() => {}),
      );
    }
    tune();
  };
};
