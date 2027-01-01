import { describe, expect, it } from 'vitest';
import { PHASE } from '../../../shared/boss/data';
import { cpuOf, peak, rms } from '../../../../test/sfx';
import { key, music, MUSIC_RATE } from '../music';
import { PALACE } from '../conquest/ends';
import { sixteenth } from '../conquest/tracker';
import { BPM, DREAD_PIECES, FILL_OF, JARL_PIECES, KAZE_PIECES, PIECES, TUNE_OF } from './data';
import type { PieceId } from './data';
import * as dictator from './dictator';
import * as dread from './dread-fight';
import * as jarl from './jarl-fight';
import * as kaze from './kaze-fight';

const SCORES = { ...dictator.SCORES, ...jarl.SCORES, ...dread.SCORES, ...kaze.SCORES };
const piece = (id: PieceId) => [jarl, dread, kaze, dictator].find(m => id in m.SCORES)!.piece(id);

/** The seconds each piece lasts: the loops 16 to 32 bars, a fill one bar. */
const LENGTH: Record<PieceId, [number, number]> = {
  throne: [40, 60],
  'saber-in': [1, 2],
  saber: [40, 60],
  'storm-in': [1, 2],
  storm: [40, 60],
  'bunker-in': [1, 2],
  bunker: [40, 60],
  'hunt-in': [2, 3],
  hunt: [40, 65],
  'rage-in': [1, 2],
  rage: [40, 60],
  fortress: [40, 60],
  'core-in': [1, 2],
  core: [40, 60],
  rite: [40, 60],
  'eye-in': [1, 2],
  eye: [40, 60],
};
/** The fills, and the sting of the Jarl's cinematic, played as one. */
const FILLS = new Set<PieceId>([...Object.values(FILL_OF), 'hunt-in']);
const DRUMS = new Set([...'ktshrz.-']);

describe.each([...PIECES, ...JARL_PIECES, ...DREAD_PIECES, ...KAZE_PIECES])(
  'the bosses’ %s (the user, 2026-12-19: a final boss’s, 8-bit)',
  id => {
    const song = SCORES[id];
    const m = piece(id);

    it('is whole bars of whole samples at its tempo, as long as asked', () => {
      expect(song.bpm).toBe(BPM[id]);
      expect(Number.isInteger(sixteenth(song.bpm))).toBe(true);
      expect(song.steps % 16).toBe(0);
      expect(m.length).toBe(song.steps * sixteenth(song.bpm));
      const [lo, hi] = LENGTH[id];
      expect(m.length / MUSIC_RATE).toBeGreaterThanOrEqual(lo);
      expect(m.length / MUSIC_RATE).toBeLessThanOrEqual(hi);
    });

    it('has whole lines: each loops evenly over the piece, its chords and bars known', () => {
      const lines = [
        ...(song.parts ?? []).map(p => p.score),
        ...(song.comps ?? []).map(c => c.pattern),
        ...(song.kits ?? []).map(k => k.score),
      ];
      for (const l of lines) {
        expect(song.steps % l.length).toBe(0);
      }
      for (const k of song.kits ?? []) {
        expect([...k.score].every(d => DRUMS.has(d))).toBe(true);
      }
      for (const c of song.changes ?? '') {
        expect(song.table?.[c]?.length).toBeGreaterThan(1);
      }
      for (const t of [...(song.parts ?? []), ...(song.comps ?? []), ...(song.kits ?? [])]) {
        expect(t.bars ?? '9').toMatch(/^\d+$/);
      }
    });

    it('is deterministic, finite and peaks as the maps’ music', () => {
      expect(Buffer.from(piece(id).buffer).equals(Buffer.from(m.buffer))).toBe(true);
      expect(m.every(Number.isFinite)).toBe(true);
      expect(peak(m)).toBeCloseTo(0.26, 5);
    });

    if (FILLS.has(id)) {
      it('sounds to its bar line, no gap before the loop, and nothing in it outlasts its bar', () => {
        expect(rms(m.subarray(m.length - sixteenth(song.bpm)))).toBeGreaterThan(0.01);
        // A tone's echo, or a timpani (two sixteenths) on the last one, would wrap onto its start.
        for (const t of [...(song.parts ?? []), ...(song.comps ?? [])]) {
          expect(t.echo ?? 0).toBe(0);
        }
        for (const k of song.kits ?? []) {
          expect(k.score.at(-1)).not.toBe('t');
        }
      });
    } else {
      it('loops without a jump, is never silent, and is about as loud as the other music', () => {
        let most = 0;
        for (let i = 1; i < m.length; i++) {
          most = Math.max(most, Math.abs(m[i] - m[i - 1]));
        }
        expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThanOrEqual(1.01 * most);
        for (let a = 0; a + MUSIC_RATE <= m.length; a += MUSIC_RATE) {
          expect(rms(m.subarray(a, a + MUSIC_RATE))).toBeGreaterThan(0.01);
        }
        const ratio = rms(m) / rms(music());
        expect(ratio).toBeGreaterThan(0.55);
        expect(ratio).toBeLessThan(1.3);
      });
    }

    it('renders fast enough for the load', () => {
      expect(cpuOf(() => piece(id), 400)).toBeLessThan(400);
    });
  },
);

it('opens every variation of the Dictator’s on the palace’s leitmotif, in D minor: its third flattened', () => {
  // PALACE's first bar: D, D, F sharp, A; the variations' first five notes: D, F, A, its minor triad.
  const notes = (score: string, bar: number) =>
    [...score.slice(16 * bar, 16 * bar + 16)].filter(c => c >= 'a').map(c => key(c) % 12);
  const palace = notes(PALACE.parts![0].score, 0);
  expect(palace.slice(0, 4)).toEqual([2, 2, 6, 9]);
  for (const id of ['throne', 'saber', 'storm', 'bunker'] as const) {
    // The bunker's score shifts a semitone up as it plays (Part.shift): the letters stay in D.
    const motif = notes(SCORES[id].parts![0].score, 0).slice(0, 5);
    expect(new Set(motif)).toEqual(new Set([2, 5, 9]));
  }
});

it('rises in tempo phase by phase: the shell’s, the bunker’s tune, the fastest', () => {
  const all = [PHASE.THRONE, PHASE.SABER, PHASE.STORM, PHASE.SHELL].map(p => BPM[TUNE_OF[p]]);
  expect(all).toEqual([...new Set(all)].sort((a, b) => a - b));
});

it('gives the Jarl a theme of his own: a horn’s fifth, then the tritone, not the palace’s leitmotif', () => {
  const notes = (id: 'hunt' | 'rage') =>
    [...SCORES[id].parts![0].score].filter(c => c >= 'a').map(c => key(c) % 12);
  // E, E, B, then B flat and A come before anything else, in both variations' tune.
  expect(notes('hunt').slice(0, 5)).toEqual([4, 4, 11, 10, 9]);
  expect([...new Set(notes('rage'))].slice(0, 4)).toEqual([4, 11, 10, 9]);
  // His rage is twice the hunt's pace.
  expect(BPM.rage).toBe(2 * BPM.hunt);
});

it('gives the Dreadnought a march of its own: the tonic hammered, the fifth, then down a minor scale', () => {
  const notes = (id: 'fortress' | 'core' | 'hunt') =>
    [...SCORES[id].parts![0].score].filter(c => c >= 'a').map(c => key(c) % 12);
  // C, C, C, G, A flat, G, F in both variations: no tritone, no flat second.
  for (const id of ['fortress', 'core'] as const) {
    expect(notes(id).slice(0, 7)).toEqual([0, 0, 0, 7, 8, 7, 5]);
  }
  expect(BPM.core).toBe(1.5 * BPM.fortress);
});

it('gives Kazehime a rite in a Japanese scale: two half steps, no note out of it, its theme torn in the eye', () => {
  const notes = (id: 'rite' | 'eye') =>
    (SCORES[id].parts ?? []).map(p => [...p.score].filter(c => c >= 'a').map(c => key(c) % 12));
  const SCALE = new Set([11, 0, 4, 6, 7]);
  // F sharp, G, F sharp, E, C, B.
  const theme = [6, 7, 6, 4, 0, 11];
  expect(notes('rite')[0].slice(0, 6)).toEqual(theme);
  // Torn, its notes hammered: the same order. Whole again on the flute, as the wind drops.
  const torn = notes('eye')[0].filter((n, i, all) => n !== all[i - 1]);
  expect(torn.join().includes(theme.join())).toBe(true);
  expect(notes('eye').some(p => p.slice(0, 6).join() === theme.join())).toBe(true);
  for (const id of ['rite', 'eye'] as const) {
    // The bells' upper partial is bronze's, out of it.
    for (const p of notes(id).slice(0, 2).flat()) {
      expect(SCALE.has(p)).toBe(true);
    }
    expect(
      Object.values(SCORES[id].table!)
        .flat()
        .every(n => SCALE.has(n % 12)),
    ).toBe(true);
  }
  // The slowest of the bosses', then more than twice as fast.
  expect(BPM.rite).toBe(Math.min(...Object.values(BPM)));
  expect(BPM.eye).toBeGreaterThan(2 * BPM.rite);
});
