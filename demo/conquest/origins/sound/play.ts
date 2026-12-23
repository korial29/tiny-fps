// Plays the faction pick's sounds beside its animation, at the game's effects level, silent when
// muted. The animation says where it is at each frame: the sound starts, waits and catches up on it.
import { LEVELS, gain } from '../../../../src/client/sfx/audio';
import { savedMute } from '../../../../src/client/sfx/mute';
import { buildDown, buildTick, buildUp } from './build';
import type { Building } from './build';
import { CUT, DRIFT, SOUND_RATE } from './data';

/** The events' bus and the master, in LEVELS' order. */
const EVENTS = 5;
const MASTER = 7;
const BUILD = { up: buildUp, down: buildDown, tick: buildTick } as const;
type Name = keyof typeof BUILD;
export type Trip = 'up' | 'down';

/** The sounds' gain: the effects' level, or 0 when the game's sound is muted. */
export const soundLevel = (): number => (savedMute() ? 0 : gain(LEVELS[EVENTS] + LEVELS[MASTER]));

export interface OriginsSound {
  /** Builds the samples, one sound at a time, while the choice stands still. */
  warm(): void;
  /** The animation starts, one way or the other. */
  start(way: Trip): void;
  /** Where the animation is, in seconds since it started: at each of its frames. */
  follow(at: number): void;
  /** The animation came to its end: what still sounds ends by itself. */
  arrive(): void;
  /** Cuts the trip with a short fade. */
  stop(): void;
  /** The pause menu: silent (true), then on from the animation's place (false). */
  hold(on: boolean): void;
  tick(): void;
  /** Cuts everything and lets the sound go. */
  destroy(): void;
}

export interface SoundOptions {
  context?: () => AudioContext;
  level?: () => number;
}

export const createOriginsSound = ({
  context = () => new AudioContext(),
  level = soundLevel,
}: SoundOptions = {}): OriginsSound => {
  let ctx: AudioContext | undefined;
  const buffers = new Map<Name, AudioBuffer>();
  let want: Trip | undefined;
  let playing: { src: AudioBufferSourceNode; g: GainNode; at: number } | undefined;
  let held = false;
  let warming: ReturnType<typeof setTimeout> | undefined;

  const open = (): AudioContext | undefined => {
    try {
      ctx ??= context();
    } catch {
      // No Web Audio: the animation plays in silence.
    }
    return ctx;
  };
  const wake = () => {
    if (ctx?.state == 'suspended') {
      void ctx.resume().catch(() => {});
    }
  };
  const silence = () => {
    if (playing && ctx) {
      const { src, g } = playing;
      src.onended = null;
      g.gain.setTargetAtTime(0, ctx.currentTime, CUT);
      src.stop(ctx.currentTime + 8 * CUT);
    }
    playing = undefined;
  };
  /** Plays `name` from its second `from`, faded in when that is midway. */
  const play = (name: Name, from = 0) => {
    const b = buffers.get(name);
    const loud = level();
    // A context the browser still holds back plays nothing: follow() asks again.
    if (!b || !loud || ctx?.state != 'running' || from >= b.duration) {
      return undefined;
    }
    const at = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = b;
    const g = ctx.createGain();
    g.gain.value = from ? 0 : loud;
    if (from) {
      g.gain.setTargetAtTime(loud, at, CUT);
    }
    src.connect(g).connect(ctx.destination);
    src.start(at, from);
    return { src, g, at: at - from };
  };
  const trip = (from: number) => {
    const p = play(want!, from);
    if (p) {
      p.src.onended = () => {
        if (playing == p) {
          playing = undefined;
        }
      };
    }
    playing = p;
  };

  const warm = () => {
    // Muted, nothing is built: the pause menu, where the sound comes back, asks again.
    if (!level() || warming !== undefined) {
      return;
    }
    const names = Object.keys(BUILD) as Name[];
    let building: Building | undefined;
    // One slice of one sound at a time.
    const one = () => {
      const c = names.length ? open() : undefined;
      if (!c) {
        return;
      }
      const [name] = names;
      building ??= BUILD[name]();
      const step = building.next();
      if (step.done) {
        const channels = step.value;
        const b = c.createBuffer(channels.length, channels[0].length, SOUND_RATE);
        channels.forEach((s, i) => b.getChannelData(i).set(s));
        buffers.set(name, b);
        names.shift();
        building = undefined;
      }
      warming = setTimeout(one, 0);
    };
    warming = setTimeout(one, 0);
  };

  return {
    warm,
    start(way) {
      silence();
      want = way;
      wake();
      if (!held) {
        trip(0);
      }
    },
    follow(at) {
      if (!want || held) {
        return;
      }
      if (!playing || Math.abs(ctx!.currentTime - playing.at - at) > DRIFT) {
        silence();
        trip(at);
      }
    },
    arrive: () => void (want = undefined),
    stop() {
      want = undefined;
      silence();
    },
    hold(on) {
      held = on;
      if (on) {
        silence();
      } else {
        warm();
      }
    },
    tick() {
      if (!held) {
        wake();
        play('tick');
      }
    },
    destroy() {
      clearTimeout(warming);
      want = undefined;
      silence();
      const c = ctx;
      ctx = undefined;
      // Once the fade is over.
      setTimeout(() => void c?.close().catch(() => {}), 10_000 * CUT);
    },
  };
};
