// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { STILL, spawn } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { createEffects } from '../../play/effects';
import { createRenderer } from '../../render';
import { K, ROOM, fakeGl, hooks, rig } from '../../renderer.moon.setup';
import { setPixelSize } from '../../options/pixel';
import { UPSCALE } from './data';

describe('Renderer.portrait in the pixel mode', () => {
  hooks();
  const named = (name: string) => rig.calls.filter(c => c[0] == name);
  const me: PlayerState = { ...STILL, ...spawn(0, ROOM, 0, 0), id: 4 };
  const frame = (rd: ReturnType<typeof createRenderer>) =>
    rd.frame([1, 1.6, 1], 0, 0, [], new Map(), createEffects(), []);
  /** A renderer on a 2x screen of 320 x 200 CSS pixels (a canvas of 640 x 400), and a 2D card that records its copy. */
  const screen = () => {
    vi.stubGlobal('devicePixelRatio', 2);
    setPixelSize(2);
    const card = { drawImage: vi.fn(), imageSmoothingEnabled: true };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) =>
      kind == 'webgl2' ? fakeGl(rig.calls, () => rig.float) : card) as never);
    return [createRenderer(rig.canvas, ROOM), card] as const;
  };
  /** A card of 100 x 150 CSS pixels at a pixel ratio of 2. */
  const into = () => {
    const c = Object.assign(document.createElement('canvas'), { width: 200, height: 300 });
    Object.defineProperty(c, 'clientWidth', { value: 100 });
    Object.defineProperty(c, 'clientHeight', { value: 150 });
    return c;
  };

  it("draws at the card's art size, lined, and blocks it up into the screen's corner unfiltered", async () => {
    const [rd, card] = screen();
    frame(rd);
    await rd.pixel(true);
    frame(rd);
    rig.calls.length = 0;
    expect(rd.portrait(into(), me, 1, '#e23b3b')).toBe(true);
    // An art pixel to 2 CSS pixels, the match's grain (Low here): 50 x 75, no MSAA, no margins.
    expect(named('renderbufferStorageMultisample').map(c => c.slice(2))).toEqual([
      [0, K('R11F_G11F_B10F'), 50, 75],
      [0, K('DEPTH_COMPONENT24'), 50, 75],
    ]);
    // Its own G-buffer, so its lines and outline.
    expect(named('texStorage2D')).toContainEqual([
      'texStorage2D',
      K('TEXTURE_2D'),
      1,
      K('RGBA16F'),
      50,
      75,
    ]);
    // Blown up to the card's 200 x 300 device pixels at the canvas's bottom left by the scale-up
    // pass, its diagonals cut as the match's (UPSCALE, the user, 2026-12-20) and its lines inked at
    // the canvas's resolution (the user, 2026-12-17); then copied into the card without smoothing.
    expect(named('viewport').at(-1)).toEqual(['viewport', 0, 0, 200, 300]);
    const way = named('uniform1i').filter(c => (c[1] as { u: string }).u == 'M');
    expect(way.at(-1)?.[2]).toBe(UPSCALE);
    const ink = named('uniform1f').filter(c => (c[1] as { u: string }).u == 'W');
    expect(ink.at(-1)?.[2]).toBeGreaterThan(0);
    expect(card.drawImage).toHaveBeenCalledExactlyOnceWith(
      rig.canvas,
      0,
      100,
      200,
      300,
      0,
      0,
      200,
      300,
    );
    expect(card.imageSmoothingEnabled).toBe(false);
    // No foe marked: a picture gets the plain lines, not an enemy's team outline.
    const fn = named('uniform1i').filter(c => (c[1] as { u: string }).u == 'Fn');
    expect(fn.length).toBeGreaterThan(0);
    expect(fn.every(c => c[2] === 0)).toBe(true);
    // The frame after keeps its own set: built at the screen's art size, blown up over the whole canvas.
    rig.calls.length = 0;
    frame(rd);
    expect(named('createFramebuffer')).toEqual([]);
    expect(named('viewport').at(-1)).toEqual(['viewport', -4, -4, 648, 408]);
  });

  it("draws at the match's grain: an art pixel to a CSS pixel in High", async () => {
    const [rd] = screen();
    setPixelSize(1);
    frame(rd);
    await rd.pixel(true);
    frame(rd);
    rig.calls.length = 0;
    expect(rd.portrait(into(), me, 1, '#e23b3b')).toBe(true);
    expect(named('renderbufferStorageMultisample').map(c => c.slice(2))).toEqual([
      [0, K('R11F_G11F_B10F'), 100, 150],
      [0, K('DEPTH_COMPONENT24'), 100, 150],
    ]);
  });

  it('draws at the classic size again once the mode is off, its pixel sets freed', async () => {
    const [rd, card] = screen();
    await rd.pixel(true);
    frame(rd);
    rd.portrait(into(), me, 1, '#e23b3b');
    await rd.pixel(false);
    frame(rd);
    rig.calls.length = 0;
    rd.portrait(into(), me, 1, '#e23b3b');
    // The card's own size (PICTURE_MIN high at least), with MSAA.
    const msaa = named('renderbufferStorageMultisample').map(c => c.slice(3));
    expect(msaa).toEqual([
      [K('R11F_G11F_B10F'), 213, 320],
      [K('DEPTH_COMPONENT24'), 213, 320],
    ]);
    expect(named('renderbufferStorageMultisample')[0][2]).toBeGreaterThan(0);
    expect(card.imageSmoothingEnabled).toBe(true);
  });
});
