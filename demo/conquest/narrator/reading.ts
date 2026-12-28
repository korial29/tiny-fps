// The lines read (voice/: the narrator's by scripts/narrator.py, the Terran and Krigare advisors' by
// scripts/advisors.py) and where the typed text stands in them. Pure, but for the files' loaders.
import type { Sprite } from '../../../src/client/sfx/audio';
import type { AdviceKey, FactionKey, StreakKey } from '../story';
import { BRIEFINGS } from './voice/briefings/cues';
import { INTROS } from './voice/intros/cues';
import { KRIGARE } from './voice/krigare/cues';
import { ORIGINS } from './voice/origins/cues';
import { PROLOGUE } from './voice/prologue/cues';
import { TERRAN } from './voice/terran/cues';

/** Characters out by a phrase's end, its start and its end, seconds. */
export type Cue = readonly [number, number, number];

/** The voices' lines, by folder: the narrator's home worlds, openings, prologue and briefings, then the two advisors'. */
const SETS = {
  origins: ORIGINS,
  intros: INTROS,
  prologue: PROLOGUE,
  briefings: BRIEFINGS,
  terran: TERRAN,
  krigare: KRIGARE,
};
/** When each phrase of a line is said: the home worlds' by faction, the story's openings and prologue, the advisors' words. */
export const CUES = { ...ORIGINS, ...INTROS, ...PROLOGUE, ...BRIEFINGS, ...TERRAN, ...KRIGARE };
export type Reading = keyof typeof CUES;

/** A line every faction's advisor has, as `faction`'s reads it (the user, 2026-12-21): the Hyoko's in the narrator's voice. */
export const spokenBy = (faction: FactionKey, line: AdviceKey | `streak-${StreakKey}`): Reading =>
  faction == 'hyoko' ? line : `${line}-${faction}`;

/** Seconds of silence between two lines read one after the other: as between paragraphs in one. */
export const REST = 0.65;

/** Each file a chunk of its own, by path. */
const FILES = import.meta.glob<string>('./voice/*/*-{opus,mp3}.ts', { import: 'default' });
/** The folder of a line's voice. */
export const voiceOf = (id: Reading) =>
  (Object.keys(SETS) as (keyof typeof SETS)[]).find(set => id in SETS[set])!;
/** A line's file in each format, Opus first, then MP3 where the browser cannot decode it. */
export const filesOf = (id: Reading): Sprite =>
  ['opus', 'mp3'].map(ext => FILES[`./voice/${voiceOf(id)}/${id}-${ext}.ts`]);

/** Lines read one after the other: when each starts, and their cues as those of one text (a space or a line break between two). */
export const sequence = (ids: readonly Reading[]): { starts: number[]; cues: Cue[] } => {
  const starts: number[] = [];
  const cues: Cue[] = [];
  for (const id of ids) {
    const last = cues.at(-1);
    const [chars, t] = last ? [last[0] + 1, last[2] + REST] : [0, 0];
    starts.push(t);
    cues.push(...CUES[id].map(([to, start, end]): Cue => [chars + to, t + start, t + end]));
  }
  return { starts, cues };
};

/** The characters out `t` seconds into the reading: evenly through a phrase, none in a silence. */
export const shownAt = (cues: readonly Cue[], t: number): number => {
  let before = 0;
  for (const [to, start, end] of cues) {
    if (t < start) {
      return before;
    }
    if (t < end) {
      return before + Math.floor(((to - before) * (t - start)) / (end - start));
    }
    before = to;
  }
  return before;
};
