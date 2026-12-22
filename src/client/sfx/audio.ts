// Web Audio: the sounds of sfx.ts placed in 3D around the listener (HRTF, fainter with distance by
// the inverse law), their levels in dB, the music loop and a map's ambience.
import type { Vec3 } from '../mesh';
import { LAYERS } from './layers';
import { BANKED, LOOPED, render } from './render';
import { decode } from './decode';
import { createPace } from './pace';
import { MUSIC_RATE, music } from './music';
import { RATE } from './synth';
import { GROUP, LOUD } from './levels';
import { anthem } from './anthem';
import { limiter } from './limiter';
import { admit, carry } from './presence';
import { seam } from './voices';
import type { Air } from './air';
import type { Playing } from './presence';
import type { Voice } from './synth';
import { CAST } from '../voice/cast';
import { CLIPS } from '../voice/clips';
import { silent } from './mute';
import { SPRITES, VOICED } from './sprites';
import { RADIO, SQUELCH, banded } from './radio';
import { panAt } from './pan';

/** A sound that plays on and on, started on its first set. */
export interface Loop {
  /**
   * Volume (a fader, 0 silence and 1 its level) and speed (pitch) to move to, eased over a fraction
   * of a second. With `at` (given from its first set on), placed round the listener as play() places
   * a sound, but with no fall with distance: the volume given is all it has (a landing barge's
   * engine, assault/barge/wake.ts).
   */
  set(volume: number, rate: number, at?: Vec3): void;
}

export interface Audio {
  /**
   * Starts the AudioContext on a user gesture (browsers keep it suspended until one); the first
   * call also renders the sound buffers and starts the menus' theme. Later calls do nothing.
   */
  unlock(): void;
  /** Adds the sound `id` whose code comes after the layers', rendered as `samples` (survival's chunk). */
  bank(id: number, samples: Float32Array): void;
  /** Where the listener is and looks, each frame (yaw as a player's: 0 looks toward -z). */
  listen(eye: Vec3, yaw: number): void;
  /**
   * Plays the sound `id` (an index into the layers). With `at`, placed where it is round the
   * listener and fainter with distance; without, centred (the own player's sounds). `db` is added
   * to its level, `rate` is the speed and so the pitch; over the `radio` as speak() says a line.
   * Returns what cuts it short, faded out in some 50 ms; nothing when it is not heard.
   */
  play(
    id: number,
    at?: Vec3,
    db?: number,
    rate?: number,
    radio?: boolean,
  ): (() => void) | undefined;
  /**
   * Says the announcer's line `id` (LINE), centred, the music lowered under it. Lines wait their
   * turn, two at most and each once; none before the voice is decoded, a moment after unlock.
   */
  say(id: number): void;
  /**
   * Says clip `id` of the players' voices (CAST): placed and fainter with distance as play() with
   * `at`, centred without; over the `radio`, clipped and thin as through a cheap headset, a burst
   * of squelch before and after it and a hiss under it. False, and silent, until the voices are
   * decoded. As a Hunter's `mimic` (he says back what he heard), deeper, through a
   * ring modulator, its first syllable stuttered twice.
   */
  speak(
    id: number,
    at?: Vec3,
    db?: number,
    rate?: number,
    radio?: boolean,
    mimic?: boolean,
  ): boolean;
  /**
   * Says `clip` of the lazy `sprite` (decoded once) banded and clipped as the radio, centred, at the
   * voices' level plus RADIO (voice/orders-play.ts). One speaker at a time with the announcer, the
   * music lowered under both: a new radio line cuts the last and waits for his. None before unlock.
   */
  radio(sprite: Sprite, clip: Clip): void;
  /** The sound `id` (one of LOOPED) as a loop, silent until its first set; the own player's, centred. */
  loop(id: number): Loop;
  /** Fades the music out (true) or back in (false), the other sounds untouched: the Hunter's visions. */
  hush(on: boolean): void;
  /**
   * The menus' theme (true, as at first) or the map's music (false), crossfaded; the map's is
   * rendered on the first false, so the first click renders one song only.
   */
  menu(on: boolean): void;
  /**
   * Gives the music's bus to `take` instead of the map's music, which stops or never starts: the
   * Dictator's fight's (sfx/boss/). `take` has it once the sound is started; a second call does
   * nothing.
   */
  stage(take: (ctx: AudioContext, bus: GainNode) => void): void;
  /**
   * Keeps everything silent (true) while the overture still plays the theme, before the player is
   * in the game; false lets the sound in, faded.
   */
  hold(on: boolean): void;
  /** Mutes or unmutes everything, music included. */
  mute(on: boolean): void;
  readonly muted: boolean;
  /** Stops the music and closes the AudioContext. */
  destroy(): void;
}

/** A lazy sprite's formats, the first the browser decodes taken; and a line's start and length in it, seconds. */
export type Sprite = readonly (() => Promise<string>)[];
export type Clip = readonly [number, number];

/** Metres past which a sound is not played (the user, 2026-11-20: 80, from 40). */
const RANGE = 80;
/** Metres within which a placed sound is at its level: 6 dB less each time the distance doubles past it. */
const NEAR = 2;
/** A level in dB as a gain, and back. */
export const gain = (db: number) => 10 ** (db / 20);
export const db = (g: number) => 20 * Math.log10(g);
/** A map's cry from afar (Air), dB over the world's bus: it is tens of metres off. */
const CRY = 16;
/** Seconds between two of them: at least, and as much more at most. */
const CRIES = [5, 9];
export const MUSIC = 0.5;
/**
 * The mix (the user, 2026-11-20, by ear in the menu's Audio panel): a bus per group of sounds, its
 * level in dB, in LEVELS' order: voices (the announcer, the players' lines and cries), moves,
 * weapons, vehicles and the world, the helmet's breath, the game's events and pickups, then the
 * music. GROUP (levels.ts) is each sound's bus, in SOUND order; LOUD a sound's own level over its bus, 0 dB
 * when absent. The last, at 0 dB, is the master (the user, 2026-12-16): it scales every bus,
 * ahead of the limiter and the mute. The Options menu's Volume part changes them for this browser (mix()).
 */
export const LEVELS = [-22.5, -25.5, -13.5, -10.5, -17.5, -17.5, -6, 0];
const BAKED = [...LEVELS];
const MIXED = 'tiny-fps:mix';
const level = (id: number) => LEVELS[+GROUP[id]] + (LOUD[id] ?? 0);
let mixed: (fade?: number) => void = () => {};
/** Sets bus `i` to `db` live, and keeps the mix for the next visit; none, the mix as made. */
export const mix = (i?: number, db = 0) => {
  if (i === undefined) {
    LEVELS.splice(0, LEVELS.length, ...BAKED);
  } else {
    LEVELS[i] = db;
  }
  mixed();
  try {
    localStorage.setItem(MIXED, JSON.stringify(LEVELS));
  } catch {
    // Not kept.
  }
};
// The mix of the last visit. Storage throws when blocked, or is absent: the mix as made then.
try {
  const kept = JSON.parse(localStorage.getItem(MIXED)!) as number[] | null;
  // A mix kept before the master (seven buses) leaves the master as made.
  if (kept?.length == 7 || kept?.length == 8) {
    LEVELS.splice(0, kept.length, ...kept);
  }
} catch {
  // As made.
}
/** The announcer's volume (+6 dB on 2026-11-27, the user: heard over the match), and the music's share of its own under a line. */
export const SPEECH = 1.8;
export const DUCK = 0.35;
/**
 * A Hunter's mimicry: the speed (and so the pitch) of the line, the ring modulator's Hz and its
 * share of the mix, and the stutter: the seconds of the line's start said before it, and how often.
 */
export const MIMIC = { rate: 0.74, ring: 48, wet: 0.65, stutter: 0.13, times: 2 };

export const createAudio = (
  layers: Voice[][] = LAYERS,
  sprites = SPRITES,
  song = music,
  voiced = VOICED,
  theme = anthem,
  air?: Air,
): Audio => {
  let ctx: AudioContext;
  try {
    ctx = new AudioContext();
  } catch {
    return silent();
  }
  const out = (to: AudioNode, volume = 1) => {
    const g = ctx.createGain();
    g.gain.value = volume;
    g.connect(to);
    return g;
  };
  /** The master volume (LEVELS[7]), ahead of the door and the mute. */
  const trim = out(limiter(ctx));
  /** Shut while the overture plays (hold()). */
  const door = out(trim);
  const master = out(door);
  const bed = out(master, MUSIC);
  /** The menus' theme's bus, beside the map's music on `bed`. */
  const title = out(master, 0);
  /** Indexed by sound id; empty until unlock, but for bank(). */
  const bufs: AudioBuffer[] = [];
  let started = false;
  const voices = new Set<Playing>();
  let eye: Vec3 = [0, 0, 0];
  let yaw = 0;
  let muted = false;
  /** The announcer's sprite once decoded, the lines waiting, and whether one is being said. */
  let speech: AudioBuffer | undefined;
  const lines: number[] = [];
  let talking = false;
  /** The music faded out under a Hunter's vision (hush()). */
  let hushed = false;
  /** The menus' theme plays rather than the map's music (menu()); whether that has started. */
  let menu = true;
  let song0 = false;
  /** The map's music once it plays, and who plays the music instead (stage()). */
  let tune: AudioBufferSourceNode | undefined;
  let staged: ((ctx: AudioContext, bus: GainNode) => void) | undefined;
  /** The players' voices once decoded, and the radio's noise, made on its first line. */
  let cast: AudioBuffer | undefined;
  let noise: AudioBuffer | undefined;
  /** The radio's lines (radio()): their sprites as decoded, the newest waiting its turn, the one said. */
  const relayed = new Map<Sprite, Promise<AudioBuffer | undefined>>();
  let waiting: [AudioBuffer, Clip] | undefined;
  let relaying: AudioBufferSourceNode | undefined;

  /** The music rendered ahead (idle()), until sing() takes it. */
  const tunes = new Map<() => Float32Array, Float32Array>();
  /** The layers rendered ahead, given to `bufs` on unlock(). */
  const ready: AudioBuffer[] = [];
  /** The layers rendered so far, in order: in the page's idle time from the start, the rest on unlock(). */
  let rendered = 0;
  const pace = createPace(layers);
  const renderNext = () => {
    const id = rendered++;
    // bank() brings it, and may have already.
    if (!BANKED.includes(id)) {
      const s = pace.time(id, () => render(id, layers));
      ready[id] = buffer(LOOPED.includes(id) ? seam(s) : s);
    }
  };
  /**
   * A layer at a time while the page idles (most of a sound's work, before its first gesture):
   * the first click of a match rendered them all in its event, a long task (the user, 2026-12-18).
   */
  const idle = (d: IdleDeadline) => {
    while (!started && rendered < layers.length && pace.fits(d, rendered)) {
      renderNext();
    }
    // Then the theme and the map's music (sing()), a piece at a time, in a period with no frame due.
    // Not the map's music once another plays instead (stage()): the boss fight's never plays it.
    const music = staged ? [theme] : [theme, song];
    const tune = music.find(t => !tunes.has(t));
    if (!started && rendered == layers.length && tune && pace.fits(d)) {
      tunes.set(tune, tune());
    }
    if (!started && (rendered < layers.length || music.some(t => !tunes.has(t)))) {
      requestIdleCallback(idle);
    }
  };
  if (typeof requestIdleCallback == 'function') {
    requestIdleCallback(idle);
  }
  /**
   * The announcer's sprite and the players' voices, decoded from the start, before the first
   * gesture unlocks the sound: not in the match's frames after it (the user, 2026-12-18).
   */
  const said = decode(ctx, sprites);
  const castDecoded = said.then(() => decode(ctx, voiced));
  /** `fade` the time constant: 0.4 s for the crossfade between the theme and the map's music. */
  mixed = (fade = 0.15) => {
    trim.gain.setTargetAtTime(gain(LEVELS[7]), ctx.currentTime, 0.05);
    const v = (talking ? MUSIC * DUCK : MUSIC) * gain(LEVELS[6]);
    bed.gain.setTargetAtTime(hushed || menu ? 0 : v, ctx.currentTime, hushed ? 0.3 : fade);
    title.gain.setTargetAtTime(menu ? v : 0, ctx.currentTime, fade);
  };
  mixed();
  /** The next to speak: a radio line waiting first, then the announcer's. */
  const next = () => {
    const o = waiting;
    const id = o ? undefined : lines.shift();
    waiting = relaying = undefined;
    talking = !!o || (id !== undefined && !!speech);
    mixed();
    if (o) {
      const src = (relaying = source(o[0]));
      banded(ctx, src)[1].connect(out(master, gain(LEVELS[0] + RADIO)));
      // A line cut by the next has its end come later: not this one's turn to end then.
      src.onended = () => relaying == src && next();
      src.start(0, ...o[1]);
    } else if (talking) {
      const src = source(speech!);
      src.connect(out(master, SPEECH * gain(LEVELS[0])));
      src.onended = next;
      src.start(0, ...CLIPS[id!]);
    }
  };

  const buffer = (samples: Float32Array, rate = RATE) => {
    const b = ctx.createBuffer(1, samples.length, rate);
    b.getChannelData(0).set(samples);
    return b;
  };
  /** Renders `s` and loops it into `bus`; the map's music once only. */
  const sing = (s: () => Float32Array, bus: GainNode) => {
    if (s == song) {
      if (song0 || staged) {
        return;
      }
      song0 = true;
    }
    const m = source(buffer(tunes.get(s) ?? s(), MUSIC_RATE));
    if (s == song) {
      tune = m;
    }
    tunes.delete(s);
    m.loop = true;
    m.connect(bus);
    m.start();
  };
  const source = (b: AudioBuffer) => {
    const src = ctx.createBufferSource();
    src.buffer = b;
    return src;
  };

  /** A loop of the buffer `get` gives once there is one, at `db()`: started on its first set then. */
  const looping = (get: () => AudioBuffer | undefined, db: () => number): Loop => {
    let src: AudioBufferSourceNode | undefined;
    let g: GainNode;
    let p: PannerNode | undefined;
    return {
      set(volume, rate, at) {
        const b = !src && get();
        if (b) {
          src = source(b);
          src.loop = true;
          g = out(master, 0);
          if (at) {
            p = ctx.createPanner();
            p.rolloffFactor = 0;
            src.connect(p).connect(g);
          } else {
            src.connect(g);
          }
          src.start();
        }
        if (p && at) {
          panAt(p, at, eye, yaw);
        }
        if (src) {
          g.gain.setTargetAtTime(volume * gain(db()), ctx.currentTime, 0.08);
          src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.08);
        }
      },
    };
  };
  /**
   * The map's ambience: its beds' buffers and its cry's last, rendered at the unlock as the
   * sounds are (no frame of a match waits for them); the beds' loops, on the world's bus; the
   * volume each was last set to (set again only once it has moved by a hundredth: listen() runs
   * every frame); when the next cry is due.
   */
  const airs: AudioBuffer[] = [];
  const beds = (air?.beds ?? []).map((_, i) =>
    looping(
      () => airs[i],
      () => LEVELS[3],
    ),
  );
  const [vols, was]: number[][] = [[], []];
  let due = 0;

  /** Buffer `b` (from `clip`'s start for its length) at `level` dB as play() places it: what cuts it short, or nothing when unheard. */
  const emit = (
    b: AudioBuffer | undefined,
    at: Vec3 | undefined,
    level: number,
    rate: number,
    clip?: readonly [number, number],
    radio = false,
    mimic = false,
    id?: number,
  ): (() => void) | undefined => {
    let loud = gain(radio ? level + RADIO : level);
    /** What reaches the listener, for the voices' priority: the panner's own fall with distance. */
    let vol = loud;
    let p: PannerNode | undefined;
    if (at) {
      const [dx, dy, dz] = at.map((v, i) => v - eye[i]);
      const d = Math.hypot(dx, dy, dz);
      if (d > RANGE) {
        return undefined;
      }
      loud *= id === undefined ? 1 : gain(carry(id, d, NEAR));
      vol = (loud * NEAR) / Math.max(d, NEAR);
      p = panAt(ctx.createPanner(), at, eye, yaw);
      p.refDistance = NEAR;
      p.maxDistance = RANGE;
    }
    if (!b || !vol || !admit(voices, vol, id)) {
      return undefined;
    }
    const src = source(b);
    src.playbackRate.value = rate;
    let head: AudioNode = src;
    /** When the voice starts: after the squelch over the radio. */
    let at0 = 0;
    /** The seconds a mimic's stutter adds before the line. */
    const lead = mimic && clip ? (MIMIC.times * MIMIC.stutter) / rate : 0;
    /** The stuttered starts: sources of their own, into the same chain. */
    const bits: AudioBufferSourceNode[] = [];
    if (mimic) {
      // Half dry, half ring-modulated: the voice times a sine, its sidebands a metallic, alien buzz.
      const sum = ctx.createGain();
      const ring = ctx.createGain();
      ring.gain.value = 0;
      const osc = ctx.createOscillator();
      osc.frequency.value = MIMIC.ring;
      osc.connect(ring.gain);
      osc.start();
      osc.stop(ctx.currentTime + 1 + lead + (clip?.[1] ?? b.duration) / rate);
      const dry = out(sum, 1 - MIMIC.wet);
      ring.connect(out(sum, 2 * MIMIC.wet));
      for (let i = 0; i < (clip ? MIMIC.times : 0); i++) {
        const s = source(b);
        s.playbackRate.value = rate;
        bits.push(s);
      }
      for (const s of [src, ...bits]) {
        s.connect(dry);
        s.connect(ring);
      }
      head = sum;
    }
    if (radio) {
      const [shaper, end] = banded(ctx, head);
      head = end;
      // The squelch and the hiss: white noise through the same amplifier, loud at the two ends.
      const [pre, post, loud, low] = SQUELCH;
      const t = ctx.currentTime;
      const len = (clip?.[1] ?? b.duration) / rate + lead;
      const n = source(
        (noise ??= buffer(Float32Array.from({ length: RATE / 2 }, () => Math.random() * 2 - 1))),
      );
      n.loop = true;
      const g = out(shaper, loud);
      g.gain.setValueAtTime(low, t + pre);
      g.gain.setValueAtTime(loud, t + pre + len);
      n.connect(g);
      n.start(t);
      n.stop(t + pre + len + post);
      at0 = t + pre;
    }
    const fader = out(master, loud);
    (p ? head.connect(p) : head).connect(fader);
    const v = { id, vol, src };
    voices.add(v);
    src.onended = () => voices.delete(v);
    if (clip) {
      const t0 = mimic ? at0 || ctx.currentTime : at0;
      bits.forEach((s, i) => s.start(t0 + (i * MIMIC.stutter) / rate, clip[0], MIMIC.stutter));
      src.start(t0 + lead, ...clip);
    } else if (radio) {
      src.start(at0);
    } else {
      src.start();
    }
    return () => {
      fader.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
      src.stop(ctx.currentTime + 0.15);
    };
  };

  return {
    bank(id, samples) {
      bufs[id] = buffer(samples);
    },
    unlock() {
      ctx.resume().catch(() => {});
      if (!started) {
        started = true;
        // What the idle time before it left (rendered()).
        while (rendered < layers.length) {
          renderNext();
        }
        // Heard from now on, as before the sounds were rendered ahead: none plays, nor queues on
        // the suspended context, before the gesture.
        ready.forEach((b, id) => (bufs[id] = b));
        if (air) {
          airs.push(
            ...air.beds.map(make => buffer(make(), MUSIC_RATE)),
            buffer(render(0, [air.cry])),
          );
        }
        sing(theme, title);
        if (!menu) {
          sing(song, bed);
        }
        staged?.(ctx, bed);
        void said
          .then(b => (speech = b))
          .then(() => castDecoded)
          .then(b => (cast = b));
      }
    },
    listen(at, y) {
      [eye, yaw] = [at, y];
      if (air && started) {
        const t = ctx.currentTime;
        air.mix(at, t, vols);
        for (let i = 0; i < beds.length; i++) {
          if (!(Math.abs(vols[i] - was[i]) < 0.01)) {
            beds[i].set((was[i] = vols[i]), 1);
          }
        }
        if (t >= due) {
          if (due) {
            emit(
              airs[beds.length],
              air.from(Math.random(), Math.random()),
              LEVELS[3] + CRY,
              0.85 + 0.3 * Math.random(),
            );
          }
          due = t + CRIES[0] + CRIES[1] * Math.random();
        }
      }
    },
    play(id, at, db = 0, rate = 1, radio = false) {
      return emit(bufs[id], at, db + level(id), rate, undefined, radio, false, id);
    },
    say(id) {
      if (speech && lines.length < 2 && !lines.includes(id)) {
        lines.push(id);
        if (!talking) {
          next();
        }
      }
    },
    radio(sprite, clip) {
      if (!started) {
        return;
      }
      let d = relayed.get(sprite);
      if (!d) {
        relayed.set(sprite, (d = decode(ctx, sprite)));
      }
      void d.then(b => {
        if (b) {
          relaying?.stop();
          waiting = [b, clip];
          if (relaying || !talking) {
            next();
          }
        }
      });
    },
    speak(id, at, db = 0, rate = 1, radio = false, mimic = false) {
      return (
        !!cast &&
        !!emit(cast, at, db + LEVELS[0], mimic ? rate * MIMIC.rate : rate, CAST[id], radio, mimic)
      );
    },
    loop: id =>
      looping(
        () => bufs[id],
        () => level(id),
      ),
    menu(on) {
      if (on != menu) {
        menu = on;
        mixed(0.4);
        if (!on && started) {
          sing(song, bed);
        }
      }
    },
    stage(take) {
      if (!staged) {
        staged = take;
        tunes.delete(song);
        tune?.stop();
        if (started) {
          take(ctx, bed);
        }
      }
    },
    hush(on) {
      if (on != hushed) {
        hushed = on;
        mixed();
      }
    },
    hold(on) {
      door.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, on ? 0.01 : 0.4);
    },
    mute(on) {
      muted = on;
      master.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.05);
    },
    get muted() {
      return muted;
    },
    destroy: () => void ctx.close().catch(() => {}),
  };
};
