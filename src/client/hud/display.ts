// The Options tab's Display part (menu.ts): the Render list (Classic, Pixel), kept in step with the P
// key, the Pixel quality (options/pixel.ts), the anti-aliasing (options/aa.ts), the details
// (options/detail.ts) and the sun's shadows (options/shadows.ts). Where the page has Auto (auto/), the
// quality, the details and the shadows each have an Auto entry that tells what it picked, and a
// button tests the machine.
import { autoOn, autoSaved, onAutoChange, setWish, testable, testNow, wished } from '../auto/state';
import { told } from '../auto/told';
import { DETAIL_NAMES } from '../details/data';
import type { Detail } from '../details/data';
import { aa, onAa, setAa } from '../options/aa';
import { DETAIL } from '../options/detail';
import {
  look,
  onLook,
  PIXEL_DEFAULT,
  PIXEL_SIZES,
  pixelOn,
  QUALITY,
  setLook,
  sharper,
} from '../options/pixel';
import type { Look } from '../options/pixel';
import type { Setting } from '../options/setting';
import { SHADOWS } from '../options/shadows';
import type { Aa } from '../render/aa/data';
import { SHADOW_NAMES } from '../render/cascade/levels';
import type { ShadowLevel } from '../render/cascade/levels';
import { set } from './dom';

/** The Auto entry's value in a list. */
const AUTO = 'auto';

/** Wires the Display part `form`; the returned call tells whether a match is on: no test then. */
export const createDisplay = (form: HTMLElement) => {
  const [render, grain, smooth, fine, sun] = [...form.querySelectorAll('select')];
  const shown = () => (render.value = look());
  shown();
  onLook(shown);
  render.onchange = () => setLook(render.value as Look);
  /** Keeps `list` in step with `setting`, whose values it names with `name`: Auto's entry first, where the page has Auto. */
  const follow = <T extends string | number>(
    list: HTMLSelectElement,
    setting: Setting<T>,
    parse: (v: string) => T,
    name: () => string,
    value = () => `${setting.value()}`,
  ) => {
    const entry = document.createElement('option');
    entry.value = AUTO;
    const sync = () => {
      if (autoOn()) {
        // Auto's pick, or what is drawn until it has measured.
        entry.textContent = setting.byHand() ? 'Auto' : `Auto: ${name()}`;
        if (!entry.parentNode) {
          list.prepend(entry);
        }
      } else {
        entry.remove();
      }
      list.value = autoOn() && !setting.byHand() ? AUTO : value();
    };
    sync();
    setting.watch(sync);
    onAutoChange(sync);
    list.onchange = () => {
      if (list.value === AUTO) {
        setting.release();
        sync();
      } else {
        setting.set(parse(list.value));
      }
    };
    return sync;
  };
  // The quality (the pixel mode's grain, Low, Medium, High or Ultra), applied from the next frame.
  // Ultra is offered where it is sharper than High on this screen, asked again as the list opens
  // (the window may have changed screens); elsewhere a kept Ultra shows as High, which it draws as.
  const ultra = grain.lastElementChild!;
  const offered = () => {
    const more = sharper(innerWidth, innerHeight, devicePixelRatio);
    if (more) {
      grain.append(ultra);
    } else {
      ultra.remove();
    }
    return more ? QUALITY.value() : QUALITY.value() || PIXEL_DEFAULT;
  };
  offered();
  const grained = follow(
    grain,
    QUALITY,
    Number,
    () => PIXEL_SIZES.find(([s]) => s === offered())![1],
    () => `${offered()}`,
  );
  grain.onfocus = grained;
  // The anti-aliasing (FXAA by default, the user, 2026-12-19), in both renders; none shown under
  // ?aa=base (the harness's, the renderer's default).
  const smoothed = () => (smooth.value = aa() ?? '');
  smoothed();
  onAa(smoothed);
  smooth.onchange = () => setAa(smooth.value as Aa);
  follow(
    fine,
    DETAIL,
    v => v as Detail,
    () => DETAIL_NAMES[DETAIL.value()],
  );
  follow(
    sun,
    SHADOWS,
    v => v as ShadowLevel,
    () => SHADOW_NAMES[SHADOWS.value()],
  );
  // The test of this machine, applied over the choices made by hand: at once before the first play, and
  // during a match while the next one loads (the user, 2026-12-29).
  const [row, test] = ['.at', '.at button'].map(s => form.querySelector<HTMLButtonElement>(s)!);
  const line = row.querySelector('small')!;
  let match = false;
  let testing = false;
  const tested = () => {
    row.hidden = !autoOn();
    test.disabled = testing || !testable();
    set(test, wished() ? 'Cancel the test' : 'Test my machine');
    set(
      line,
      testing
        ? 'Testing...'
        : wished()
          ? 'Will test while the next match loads'
          : pixelOn()
            ? told(autoSaved())
            : 'For the Pixel render.',
    );
  };
  tested();
  onAutoChange(() => {
    testing = false;
    tested();
  });
  onLook(tested);
  test.onclick = e => {
    e.preventDefault();
    if (match || wished()) {
      setWish(!wished());
      return;
    }
    testing = true;
    tested();
    // Painted first: the test holds the page for a second or so.
    requestAnimationFrame(() => setTimeout(testNow));
  };
  return (on: boolean) => void (match = on);
};
