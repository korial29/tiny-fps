// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createEffects } from '../../play/effects';
import { createRenderer } from '../../render';
import { K, ROOM, hooks, rig } from '../../renderer.moon.setup';
import { setPixelSize } from '../../options/pixel';
import { FXAA_FRAG } from './fxaa';
import { BLEND_FRAG, EDGES_FRAG, WEIGHTS_FRAG } from './smaa';

describe('Renderer.aa (the user, 2026-12-19)', () => {
  hooks();
  const named = (name: string) => rig.calls.filter(c => c[0] == name);
  const frame = (rd: ReturnType<typeof createRenderer>) =>
    rd.frame([1, 1.6, 1], 0, 0, [], new Map(), createEffects(), []);
  /** A renderer on a 2x screen of 320 x 200 CSS pixels: a canvas of 640 x 400, the pixel mode at 2 CSS pixels an art pixel. */
  const screen = () => {
    vi.stubGlobal('devicePixelRatio', 2);
    setPixelSize(2);
    return createRenderer(rig.canvas, ROOM);
  };
  /** The samples of the scene target's renderbuffers built by the last frame. */
  const samples = () => named('renderbufferStorageMultisample').map(c => c[2]);
  const compiled = () => named('shaderSource').map(c => c[2]);

  it('keeps MSAA 4x in the classic render with no mode, as before the option', () => {
    const rd = screen();
    frame(rd);
    expect(samples()).toEqual([4, 4]);
  });

  it('samples the scene target by the MSAA modes, rebuilt on the next frame', async () => {
    const rd = screen();
    frame(rd);
    for (const [mode, n] of [
      ['msaa2', 2],
      ['msaa4', 4],
      ['fxaa', 0],
      ['smaa', 0],
    ] as const) {
      await rd.aa(mode);
      rig.calls.length = 0;
      frame(rd);
      expect(samples()).toEqual([n, n]);
    }
    // The same mode again builds nothing.
    await rd.aa('smaa');
    rig.calls.length = 0;
    frame(rd);
    expect(samples()).toEqual([]);
  });

  it('draws FXAA from the picture onto the canvas in the classic render', async () => {
    const rd = screen();
    await rd.aa('fxaa');
    rig.calls.length = 0;
    frame(rd);
    expect(compiled()).toContain(FXAA_FRAG);
    // The picture's own target at the canvas's size, which the pass reads.
    expect(named('texStorage2D')).toContainEqual([
      'texStorage2D',
      K('TEXTURE_2D'),
      1,
      K('RGBA8'),
      640,
      400,
    ]);
    expect(named('bindFramebuffer').at(-1)).toEqual(['bindFramebuffer', K('FRAMEBUFFER'), null]);
    expect(named('viewport').at(-1)).toEqual(['viewport', 0, 0, 640, 400]);
  });

  it('runs SMAA in three passes with its area texture made at load', async () => {
    const rd = screen();
    await rd.aa('smaa');
    rig.calls.length = 0;
    frame(rd);
    expect(compiled()).toEqual(expect.arrayContaining([EDGES_FRAG, WEIGHTS_FRAG, BLEND_FRAG]));
    expect(named('texStorage2D')).toContainEqual([
      'texStorage2D',
      K('TEXTURE_2D'),
      1,
      K('RG8'),
      153,
      17,
    ]);
    // The area texture's own upload: the pieces' data goes by the same call (render/buffers.ts).
    const areas = () => named('texSubImage2D').filter(c => c[5] === 153);
    expect(areas()).toHaveLength(1);
    rig.calls.length = 0;
    frame(rd);
    expect(areas()).toHaveLength(0);
  });

  it('applies in the pixel mode: MSAA on its target without lines, a pass before its scale-up', async () => {
    const rd = screen();
    await rd.pixel(true);
    rig.calls.length = 0;
    frame(rd);
    expect(samples()).toEqual([0, 0]);
    await rd.aa('msaa4');
    rig.calls.length = 0;
    frame(rd);
    expect(samples()).toContain(4);
    expect(samples().every(n => n === 4)).toBe(true);
    // No G-buffer under MSAA: its resolve would average it (pixel.ts build()).
    expect(named('framebufferTexture2D').map(c => c[2])).not.toContain(K('COLOR_ATTACHMENT1'));
    await rd.aa('fxaa');
    rig.calls.length = 0;
    frame(rd);
    expect(samples()).toEqual([0, 0]);
    // The pass at the art pixels' size, into a target of its own, before the scale-up.
    expect(named('viewport')).toContainEqual(['viewport', 0, 0, 162, 102]);
    expect(named('texStorage2D').filter(c => c[3] == K('RGBA8') && c[4] == 162)).toHaveLength(3);
  });
});
