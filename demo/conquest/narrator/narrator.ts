// The conquest's voices (the user, 2026-12-21): the narrator, a woman, reads the home worlds at the
// faction pick and the story's opening after it; in the briefings each faction's advisor says his words. The text is typed in step. Each line comes in a
// chunk of its own, asked for ahead; without sound, or before it is in, the text types by itself.
import { LEVELS, SPEECH, gain } from '../../../src/client/sfx/audio';
import { decode } from '../../../src/client/sfx/decode';
import { savedMute } from '../../../src/client/sfx/mute';
import type { Pace } from '../cinema/stage';
import { filesOf, sequence, shownAt } from './reading';
import type { Cue, Reading } from './reading';

/** dB over the announcer's level: the readings are made at -20 LUFS, his lines at about -15.5. */
const LIFT = 4.5;
/**
 * Seconds after the text begins past which a reading still loading is dropped. It was 3: on a slow
 * network or a busy machine the first words were never said (2026-12-23).
 */
export const LATE = 12;
/** Seconds the sound may stand still before the text goes on without it. */
const STALL = 0.5;
/** The time constant (s) of the fade that cuts a reading, and of the ones round a pause. */
const CUT = 0.05;
/** The voices' bus and the master, in LEVELS' order. */
const VOICES = 0;
const MASTER = 7;

/** The narrator's gain: the announcer's level, or 0 when the game's sound is muted. */
export const voiceLevel = (): number =>
  savedMute() ? 0 : SPEECH * gain(LEVELS[VOICES] + LEVELS[MASTER] + LIFT);

export interface NarratorOptions {
  /** Lowers the music under the reading (true), back up (false). */
  duck?(on: boolean): void;
  context?: () => AudioContext;
  take?: (ctx: AudioContext, id: Reading) => Promise<AudioBuffer | undefined>;
  level?: () => number;
}

export interface Narrator {
  /** Fetches and decodes lines a screen says or may lead to; a gesture on the page lets the sound start. */
  load(...ids: Reading[]): void;
  /** Reads them one after the other, now or as soon as they are in; in place of the last. */
  read(...ids: Reading[]): void;
  /** Where the reading asks the text to be (stage.ts say()). */
  pace(): Pace;
  /** A reading is under way, up to its last word, or its lines are still coming in. */
  speaking(): boolean;
  /** The pause menu: silent (true), then on from the same word (false). */
  hold(on: boolean): void;
  /** Cuts the reading with a short fade. */
  stop(): void;
  /** Cuts it and lets the sound go: a match, the title page. The next load() opens it again. */
  close(): void;
}

/** A reading under way: `from` seconds of it said at the context's time `at`. */
interface Told {
  clips: { buffer: AudioBuffer; start: number }[];
  cues: readonly Cue[];
  from: number;
  at: number;
  /** The text has begun without it. */
  along: boolean;
}

export const createNarrator = ({
  duck = () => {},
  context = () => new AudioContext(),
  take = (ctx, id) => decode(ctx, filesOf(id)),
  level = voiceLevel,
}: NarratorOptions = {}): Narrator => {
  let ctx: AudioContext | undefined;
  let loading = new Map<Reading, Promise<void>>();
  let ready = new Map<Reading, AudioBuffer>();
  let now: Told | undefined;
  /** What sounds: the reading, then only its last clip's reverb, once `now` is over. */
  let playing:
    | { sources: AudioBufferSourceNode[]; voice: ConstantSourceNode; g: GainNode }
    | undefined;
  /** The characters a reading said to its end leaves on screen. */
  let told = 0;
  let held = false;
  /** A reading asked for whose lines are not in yet. */
  let coming = false;
  /** Bumped at each read and stop: a reading that comes in after it is not played. */
  let turn = 0;
  /** The context's time when last looked at, and the page's (ms) when it last moved. */
  let seen = -1;
  let moved = 0;

  /** A context opened before a gesture waits suspended: the next one wakes it. */
  const wake = () => void ctx?.resume().catch(() => {});

  const elapsed = () =>
    now!.from + (playing ? Math.max(0, ctx!.currentTime - now!.at - (ctx!.outputLatency || 0)) : 0);

  /** The last word is said: the text and the music go on, under what is left of the reverb. */
  const said = () => {
    if (now) {
      told = now.along ? 0 : shownAt(now.cues, Infinity);
      now = undefined;
      duck(false);
    }
  };
  const play = () => {
    const { clips, cues, from } = now!;
    const at = (now!.at = ctx!.currentTime);
    const g = ctx!.createGain();
    // From its first word as recorded; from the middle, faded in.
    g.gain.value = from ? 0 : level();
    if (from) {
      g.gain.setTargetAtTime(level(), at, CUT);
    }
    g.connect(ctx!.destination);
    const sources: AudioBufferSourceNode[] = [];
    clips.forEach(({ buffer, start }, i) => {
      // Said before the pause: but for the last, whose end is the reading's.
      if (i < clips.length - 1 && start + buffer.duration <= from) {
        return;
      }
      const src = ctx!.createBufferSource();
      src.buffer = buffer;
      src.connect(g);
      src.start(at + Math.max(0, start - from), Math.max(0, from - start));
      sources.push(src);
    });
    // The clip rings on after the voice (the user, 2026-12-24): a silent source ends with the last cue.
    const voice = ctx!.createConstantSource();
    voice.offset.value = 0;
    voice.connect(g);
    voice.start(at);
    voice.stop(at + Math.max(0, cues.at(-1)![2] - from));
    voice.onended = said;
    sources.at(-1)!.onended = () => {
      said();
      playing = undefined;
    };
    playing = { sources, voice, g };
    seen = -1;
  };
  const silence = () => {
    if (playing) {
      const { sources, voice, g } = playing;
      sources.at(-1)!.onended = voice.onended = null;
      g.gain.setTargetAtTime(0, ctx!.currentTime, CUT);
      sources.forEach(s => s.stop(ctx!.currentTime + 5 * CUT));
      playing = undefined;
    }
  };
  const begin = (ids: readonly Reading[], along: boolean) => {
    const { starts, cues } = sequence(ids);
    const clips = ids.map((id, i) => ({ buffer: ready.get(id)!, start: starts[i] }));
    now = { clips, cues, from: 0, at: 0, along };
    duck(true);
    if (!held) {
      play();
    }
  };
  const stop = () => {
    turn++;
    coming = false;
    told = 0;
    silence();
    // The pause menu's hold goes with the scene it was over.
    held = false;
    if (now) {
      now = undefined;
      duck(false);
    }
  };
  const loadOne = (c: AudioContext, id: Reading) => {
    if (!loading.has(id)) {
      const [mine, into] = [loading, ready];
      mine.set(
        id,
        take(c, id).then(
          // A file that did not come is asked for again at the next load.
          b => void (b ? into.set(id, b) : mine.delete(id)),
          () => void mine.delete(id),
        ),
      );
    }
  };

  return {
    load(...ids) {
      if (!level()) {
        return;
      }
      if (!ctx) {
        try {
          ctx = context();
        } catch {
          return;
        }
        addEventListener('pointerdown', wake);
        addEventListener('keydown', wake);
      }
      const c = ctx;
      wake();
      ids.forEach(id => loadOne(c, id));
    },
    read(...ids) {
      stop();
      const c = ctx;
      if (!c || !level() || !ids.length) {
        return;
      }
      if (ids.every(id => ready.has(id)) && c.state == 'running') {
        begin(ids, false);
        return;
      }
      const mine = turn;
      coming = true;
      const asked = performance.now();
      void Promise.all([c.resume(), ...ids.map(id => loading.get(id))]).then(
        () => {
          if (mine != turn) {
            return;
          }
          coming = false;
          // A line that did not come leaves the ones before it.
          const missing = ids.findIndex(id => !ready.has(id));
          const got = missing < 0 ? ids : ids.slice(0, missing);
          if (got.length && performance.now() - asked < LATE * 1000) {
            begin(got, true);
          }
        },
        () => {
          if (mine == turn) {
            coming = false;
          }
        },
      );
    },
    speaking: () => !!now || coming,
    pace() {
      if (now && playing) {
        const t = performance.now();
        if (ctx!.currentTime != seen) {
          seen = ctx!.currentTime;
          moved = t;
        } else if (t - moved > STALL * 1000) {
          stop();
        }
      }
      if (!now) {
        return { to: told, by: 'typist' };
      }
      return now.along
        ? { to: 0, by: 'typist', silent: true }
        : { to: shownAt(now.cues, elapsed()), by: 'voice' };
    },
    hold(on) {
      if (on == held) {
        return;
      }
      if (on) {
        if (now) {
          now.from = elapsed();
        }
        // The reverb after the last word too, which does not come back.
        silence();
      }
      held = on;
      if (!on && now) {
        play();
      }
    },
    stop,
    close() {
      stop();
      const c = ctx;
      if (!c) {
        return;
      }
      ctx = undefined;
      loading = new Map();
      ready = new Map();
      removeEventListener('pointerdown', wake);
      removeEventListener('keydown', wake);
      // Once the fade is over.
      setTimeout(() => void c.close().catch(() => {}), 10_000 * CUT);
    },
  };
};
