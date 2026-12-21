// The cinematics' text, typed letter by letter as in the old console games (the user,
// 2026-12-16): a short pause after punctuation, a blip every letter or two, none on spaces and
// punctuation. Pure: the stage (stage.ts) shows the letters and plays the blips.

/** Letters a second. */
export const CPS = 42;
/** One blip every this many letters. */
export const BLIP_EVERY = 2;
/** The extra seconds after a character before the next one shows. */
export const PAUSE: Readonly<Record<string, number>> = {
  '.': 0.24,
  '!': 0.24,
  '?': 0.24,
  '…': 0.3,
  ',': 0.09,
  ';': 0.12,
  ':': 0.12,
  '—': 0.12,
  '\n': 0.4,
};

/** A letter or a digit, in any script: the characters that blip. */
const LETTER = /[\p{L}\p{N}]/u;

export interface Typewriter {
  readonly text: string;
  /** The characters shown so far. */
  readonly shown: number;
  readonly done: boolean;
  /** Moves on by `dt` seconds; returns the blips the new letters call for. */
  tick(dt: number): number;
  /** Shows the text up to its `n`th character, silently; what is out already stays. */
  to(n: number): void;
  /** Shows the whole text at once, silently. */
  skip(): void;
}

export const createTypewriter = (text: string, cps = CPS, every = BLIP_EVERY): Typewriter => {
  let shown = 0;
  /** Characters' worth of time owed to the next one (1 / cps seconds each): below one, it waits. */
  let clock = 0;
  let letters = 0;
  return {
    text,
    get shown() {
      return shown;
    },
    get done() {
      return shown >= text.length;
    },
    tick(dt) {
      let blips = 0;
      clock += dt * cps;
      while (shown < text.length && clock >= 1) {
        clock -= 1;
        const ch = text[shown++];
        if (LETTER.test(ch)) {
          blips += letters++ % every == 0 ? 1 : 0;
        }
        clock -= (PAUSE[ch] ?? 0) * cps;
      }
      if (shown >= text.length) {
        clock = 0;
      }
      return blips;
    },
    to(n) {
      if (n > shown) {
        shown = Math.min(n, text.length);
        clock = 0;
      }
    },
    skip() {
      shown = text.length;
    },
  };
};
