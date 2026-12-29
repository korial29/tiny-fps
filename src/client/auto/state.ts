// Auto's choice for this machine: whether it is on, what is kept, and the settings it draws under the
// player's own (options/setting.ts). In the entry: small. The measure is a lazy chunk (index.ts).
import { DETAIL } from '../options/detail';
import { pixelOn, QUALITY } from '../options/pixel';
import { SHADOWS } from '../options/shadows';
import { MEASURE_VERSION } from './data';
import type { Saved } from './types';

const STORE = 'tiny-fps:auto';
/** The test asked for during a match: '1' until a loading has done it. */
const WISH = 'tiny-fps:auto-test';

const read = (): Saved | undefined => {
  try {
    const kept = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Saved | null;
    return kept?.version === MEASURE_VERSION ? kept : undefined;
  } catch {
    return undefined;
  }
};

let on = false;
let saved: Saved | undefined;
let wish = false;
/** The match at hand can measure at once (gauge.ts); none while there is none. */
let test: (() => void) | undefined;
const watchers = new Set<() => void>();

/** The CSS size a match may fill: the screen, whatever the window's; a page zoomed out holds more. */
export const extent = (): [number, number] => [
  Math.max(globalThis.screen?.width ?? 0, innerWidth),
  Math.max(globalThis.screen?.height ?? 0, innerHeight),
];
/** The screen's name in what is kept: its size and pixel ratio. */
export const screenKey = () => `${extent().join('x')}@${devicePixelRatio}`;

const draw = () => {
  const picks = on ? saved?.picks : undefined;
  QUALITY.pick(picks?.quality);
  SHADOWS.pick(picks?.shadows);
  DETAIL.pick(picks?.details);
  watchers.forEach(w => w());
};

/**
 * Turns Auto on or off for the page. Off unless the page asks (TinyFpsOptions.auto): the perf and
 * shots harnesses and CI's counters stay on fixed settings, whatever is kept.
 */
export const setAuto = (next: boolean) => {
  on = next;
  saved = on ? read() : undefined;
  try {
    wish ||= localStorage.getItem(WISH) === '1';
  } catch {
    // Kept for the page's life alone.
  }
  draw();
};
export const autoOn = () => on;
/** What is kept for this machine. */
export const autoSaved = () => saved;

/** Whether any setting is Auto's to pick. */
export const autoFree = () => on && !(QUALITY.byHand() && SHADOWS.byHand() && DETAIL.byHand());

/** Whether the player asked, during a match, for a test while the next one loads. */
export const wished = () => on && wish;
/** Asks for it, or takes it back: kept across a reload. */
export const setWish = (next: boolean) => {
  wish = next;
  try {
    if (next) {
      localStorage.setItem(WISH, '1');
    } else {
      localStorage.removeItem(WISH);
    }
  } catch {
    // Kept for the page's life alone.
  }
  watchers.forEach(w => w());
};

/**
 * Whether this machine is to be measured: never yet, or on another GPU or screen. Classic is not
 * measured: it has no quality to pick. A test asked for is due whatever was chosen by hand.
 */
export const due = (gpu: string) =>
  pixelOn() &&
  (wished() ||
    (autoFree() &&
      (!saved?.picks || !!saved.pending || saved.gpu !== gpu || saved.screen !== screenKey())));

const store = (next: Saved) => {
  try {
    localStorage.setItem(STORE, JSON.stringify(next));
  } catch {
    // Not kept: measured again next time.
  }
};

/** Keeps `next` and draws its picks where the player chose nothing. */
export const keep = (next: Saved) => {
  saved = next;
  store(next);
  draw();
};

/** Keeps `next` for the next match: what is drawn now stays as it is. */
export const keepNext = (next: Saved) => store(next);

/** All to Auto: the player's own choices are forgotten. */
export const release = () => [QUALITY, SHADOWS, DETAIL].forEach(s => s.release());

/** The match offers its test, or takes it back (none). */
export const offer = (next: (() => void) | undefined) => {
  test = next;
  watchers.forEach(w => w());
};
/** Whether testing is possible now, and doing it. */
export const testable = () => !!test && on && pixelOn();
export const testNow = () => test?.();

/** Calls `watch` when what Auto picked, or whether it can test, changes; returns the way to stop. */
export const onAutoChange = (watch: () => void) => {
  watchers.add(watch);
  return () => void watchers.delete(watch);
};
