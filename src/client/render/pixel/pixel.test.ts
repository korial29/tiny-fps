// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createEffects } from '../../play/effects';
import { createRenderer } from '../../render';
import { K, ROOM, hooks, resize, rig } from '../../renderer.moon.setup';
import { FLOOR } from '../../beams/floor';
import { FOV_DEG } from '../constants';
import { NATIVE, setPixelSize } from '../../options/pixel';
import { UPSCALE_FRAG } from './upscale';
import { EDGES_FRAG, PIXEL_LINES, edgesFrag } from './edges';
import { BLOOM, BLOOM_GREY, BLOOM_STEPS, TRACE, UPSCALE } from './data';

describe('Renderer.pixel', () => {
  hooks();
  const named = (name: string) => rig.calls.filter(c => c[0] == name);
  /** The last viewport, the scale-up pass's (upscale.ts), as [x0, y0, x1, y1] on the canvas. */
  const scaled = () => {
    const [, x, y, w, h] = named('viewport').at(-1) as number[];
    return [x, y, x + w, y + h];
  };
  const frame = (rd: ReturnType<typeof createRenderer>) =>
    rd.frame([1, 1.6, 1], 0, 0, [], new Map(), createEffects(), []);
  /** A renderer on a 2x screen of 320 x 200 CSS pixels: a canvas of 640 x 400, at the Coarse grain (2 CSS pixels an art pixel). */
  const screen = () => {
    vi.stubGlobal('devicePixelRatio', 2);
    setPixelSize(2);
    return createRenderer(rig.canvas, ROOM);
  };

  it('draws the scene at one pixel to 2 CSS pixels, without MSAA, and blows it up to the canvas unfiltered', async () => {
    const rd = screen();
    await rd.pixel(true);
    rig.calls.length = 0;
    frame(rd);
    expect([rig.canvas.width, rig.canvas.height]).toEqual([640, 400]);
    expect(named('renderbufferStorageMultisample').map(c => c.slice(2))).toEqual([
      [0, K('R11F_G11F_B10F'), 162, 102],
      [0, K('DEPTH_COMPONENT24'), 162, 102],
    ]);
    // The picture's own target, in the canvas's format.
    expect(named('texStorage2D')).toContainEqual([
      'texStorage2D',
      K('TEXTURE_2D'),
      1,
      K('RGBA8'),
      162,
      102,
    ]);
    expect(named('viewport')).toContainEqual(['viewport', 0, 0, 162, 102]);
    // The MSAA resolve at the scene's size, then the picture scaled up last by the pass (UPSCALE's way).
    const blits = named('blitFramebuffer');
    expect(blits).toHaveLength(1);
    expect(blits[0].slice(1, 9)).toEqual([0, 0, 162, 102, 0, 0, 162, 102]);
    // Its margin of an art pixel (4 device pixels) past each edge of the canvas.
    expect(scaled()).toEqual([-4, -4, 644, 404]);
    expect(named('uniform1i').at(-1)?.[2]).toBe(UPSCALE);
    const draws = rig.calls.flatMap((c, i) => (c[0] == 'drawArrays' ? [i] : []));
    const at = (i: number) =>
      rig.calls
        .slice(0, i)
        .filter(c => c[0] == 'bindFramebuffer' && c[1] == K('FRAMEBUFFER'))
        .at(-1)?.[2];
    // The pass draws into the canvas; the post pass before it into the picture's target.
    expect(at(draws.at(-1)!)).toBeNull();
    expect(at(draws.at(-2)!)).toBeTruthy();
  });

  it('rebuilds its targets at the new size when the grain changes', async () => {
    const rd = screen();
    await rd.pixel(true);
    frame(rd);
    setPixelSize(1);
    rig.calls.length = 0;
    frame(rd);
    expect(named('renderbufferStorageMultisample')[0].slice(2)).toEqual([
      0,
      K('R11F_G11F_B10F'),
      322,
      202,
    ]);
    setPixelSize(2);
  });

  it('declares the uniforms of the pass', () => {
    for (const u of ['S', 'Z', 'K', 'M']) {
      expect(UPSCALE_FRAG).toMatch(new RegExp(`uniform \\w+ ${u};`));
    }
  });

  it('follows the canvas as it is resized, an odd side rounded', async () => {
    const rd = screen();
    await rd.pixel(true);
    frame(rd);
    resize(321, 201);
    rig.calls.length = 0;
    frame(rd);
    expect(named('renderbufferStorageMultisample')[0].slice(2)).toEqual([
      0,
      K('R11F_G11F_B10F'),
      163,
      103,
    ]);
    expect([rig.canvas.width, rig.canvas.height]).toEqual([642, 402]);
  });

  it('draws at the look snapped to whole art pixels and shifts the picture by the rest', async () => {
    const rd = screen();
    await rd.pixel(true);
    // A pixel's angle at the centre: 100 rows over the game's field of view.
    const step = (2 * Math.tan((FOV_DEG * Math.PI) / 360)) / 100;
    const look = 0.3 * step;
    rig.calls.length = 0;
    rd.frame([1, 1.6, 1], look, 0, [], new Map(), createEffects(), []);
    // The view's centre falls 0.3 of a pixel to the left of the drawn one: the picture moves right
    // by as much, 1.2 of the 4 device pixels of an art pixel, rounded.
    expect(scaled()).toEqual([-3, -4, 645, 404]);
    // The HUD's marks keep the true view: straight ahead is the canvas's centre.
    const [x, y] = rd.project(1 - Math.sin(look) * 10, 1.6, 1 - Math.cos(look) * 10)!;
    expect(x).toBeCloseTo(0.5, 6);
    expect(y).toBeCloseTo(0.5, 6);
  });

  it('puts the classic frame back when turned off, and frees the low targets', async () => {
    const classic = screen();
    frame(classic);
    rig.calls.length = 0;
    frame(classic);
    const steady = rig.calls.map(c => c[0]);

    const rd = screen();
    await rd.pixel(true);
    frame(rd);
    rig.calls.length = 0;
    await rd.pixel(false);
    expect(named('deleteRenderbuffer')).toHaveLength(2);
    frame(rd);
    expect(named('renderbufferStorageMultisample').map(c => c.slice(2))).toEqual([
      [4, K('R11F_G11F_B10F'), 640, 400],
      [4, K('DEPTH_COMPONENT24'), 640, 400],
    ]);
    rig.calls.length = 0;
    frame(rd);
    expect(rig.calls.map(c => c[0])).toEqual(steady);
  });

  it('keeps the mode through a lost and restored context', async () => {
    const rd = screen();
    await rd.pixel(true);
    frame(rd);
    rig.canvas.dispatchEvent(new Event('webglcontextlost'));
    rig.canvas.dispatchEvent(new Event('webglcontextrestored'));
    rig.calls.length = 0;
    frame(rd);
    expect(named('renderbufferStorageMultisample')[0].slice(2)).toEqual([
      0,
      K('R11F_G11F_B10F'),
      162,
      102,
    ]);
    expect(named('blitFramebuffer')).toHaveLength(1);
  });

  /** The queries that wait for the GPU process: none may run in a steady frame (program.ts keptProgram). */
  const SYNC = [
    'isProgram',
    'isShader',
    'isBuffer',
    'getError',
    'getProgramParameter',
    'getShaderParameter',
    'checkFramebufferStatus',
    'getParameter',
  ];
  /** The fragment sources compiled since the calls were last cleared. */
  const compiled = () => named('shaderSource').map(c => c[2]);

  it('links its passes as the mode comes on, before its first frame', async () => {
    const rd = screen();
    rig.calls.length = 0;
    await rd.pixel(true);
    expect(compiled()).toEqual(expect.arrayContaining([EDGES_FRAG, UPSCALE_FRAG]));
    rig.calls.length = 0;
    frame(rd);
    expect(compiled()).not.toContain(EDGES_FRAG);
    expect(compiled()).not.toContain(UPSCALE_FRAG);
  });

  it('links its passes once, asks the GPU nothing each frame, and links them again after a lost context', async () => {
    const frags = [EDGES_FRAG, UPSCALE_FRAG];
    const rd = screen();
    await rd.pixel(true);
    frame(rd);
    expect(compiled()).toEqual(expect.arrayContaining(frags));
    rig.calls.length = 0;
    frame(rd);
    expect(rig.calls.filter(c => SYNC.includes(c[0]))).toEqual([]);
    expect(named('linkProgram')).toEqual([]);
    rig.canvas.dispatchEvent(new Event('webglcontextlost'));
    rig.canvas.dispatchEvent(new Event('webglcontextrestored'));
    frame(rd);
    expect(compiled()).toEqual(expect.arrayContaining(frags));
    rig.calls.length = 0;
    frame(rd);
    expect(named('linkProgram')).toEqual([]);
  });

  it('writes a G-buffer beside the colour and draws its lines before the scale-up', async () => {
    const rd = screen();
    frame(rd);
    rig.calls.length = 0;
    await rd.pixel(true);
    frame(rd);
    expect(named('texStorage2D')).toContainEqual([
      'texStorage2D',
      K('TEXTURE_2D'),
      1,
      K('RGBA16F'),
      162,
      102,
    ]);
    expect(named('framebufferTexture2D').map(c => c[2])).toContain(K('COLOR_ATTACHMENT1'));
    expect(named('drawBuffers')[0]).toEqual([
      'drawBuffers',
      [K('COLOR_ATTACHMENT0'), K('COLOR_ATTACHMENT1')],
    ]);
    // Twins that write it, the foes' uniforms set, and the lines' program.
    const linked = named('shaderSource').map(c => c[2] as string);
    expect(linked.some(s => s.includes('out vec4 o1;'))).toBe(true);
    expect(linked.some(s => s.includes('uniform vec3 Pc['))).toBe(true);
    expect(named('uniform1i').some(c => (c[1] as { u: string }).u == 'Fn')).toBe(true);
  });

  it('draws no lines without float targets, and still scales the picture up', async () => {
    rig.float = null;
    const rd = screen();
    frame(rd);
    rig.calls.length = 0;
    await rd.pixel(true);
    frame(rd);
    expect(named('framebufferTexture2D').map(c => c[2])).not.toContain(K('COLOR_ATTACHMENT1'));
    expect(named('drawBuffers')).toEqual([]);
    expect(named('shaderSource').some(c => String(c[2]).includes('o1'))).toBe(false);
    expect(named('blitFramebuffer')).toHaveLength(1);
  });

  it('keeps what glows a scene pixel wide at least while it is on, as the classic frame was off', async () => {
    const rd = screen();
    frame(rd);
    expect(FLOOR.k).toBe(0);
    await rd.pixel(true);
    frame(rd);
    // Half a pixel of the 100 rows a metre off, at the game's field of view.
    expect(FLOOR.k).toBeCloseTo((TRACE * Math.tan((FOV_DEG * Math.PI) / 360)) / 100, 9);
    await rd.pixel(false);
    frame(rd);
    expect(FLOOR.k).toBe(0);
  });

  it('blooms weaker and in steps while it is on, as the classic frame did off', async () => {
    const rd = screen();
    const bloom = () =>
      named('uniform3fv')
        .filter(c => (c[1] as { u: string }).u == 'Bl')
        .map(c => [...(c[2] as number[])]);
    rig.calls.length = 0;
    frame(rd);
    expect(bloom()).toEqual([[1, 0, 0]]);
    await rd.pixel(true);
    rig.calls.length = 0;
    frame(rd);
    expect(bloom()).toEqual([[BLOOM, BLOOM_STEPS, BLOOM_GREY]]);
  });

  it("draws Ultra at the canvas's own pixels, what is counted in art pixels twice as many", async () => {
    const rd = screen();
    await rd.pixel(true);
    frame(rd);
    const high = FLOOR.k;
    const fine = () => named('shaderSource').filter(c => String(c[2]).includes('#define FINE'));
    expect(fine()).toEqual([]);
    setPixelSize(NATIVE);
    rig.calls.length = 0;
    frame(rd);
    // Its own twin of the map, whose ground reads High's footprint; the bodies keep High's.
    expect(fine().length).toBeGreaterThan(0);
    expect(fine().some(c => String(c[2]).includes('#define FLESH'))).toBe(false);
    expect(named('uniform1f')).toContainEqual(['uniform1f', expect.anything(), 2]);
    expect([rig.canvas.width, rig.canvas.height]).toEqual([640, 400]);
    expect(named('renderbufferStorageMultisample')[0].slice(3)).toEqual([
      K('R11F_G11F_B10F'),
      642,
      402,
    ]);
    // One art pixel past each edge, now one device pixel, its corners left alone.
    expect(scaled()).toEqual([-1, -1, 641, 401]);
    expect(named('uniform1i').at(-1)?.[2]).toBe(0);
    // The first blur a quarter of the picture, as large on the screen as half of High's.
    expect(named('texStorage2D')).toContainEqual([
      'texStorage2D',
      K('TEXTURE_2D'),
      1,
      K('RGBA16F'),
      160,
      100,
    ]);
    // A glow is a CSS pixel wide at least, half of Low's two.
    expect(FLOOR.k).toBeCloseTo(high / 2, 9);
    expect(named('shaderSource').map(c => c[2])).toContain(edgesFrag(PIXEL_LINES, 2));
    setPixelSize(2);
  });

  it('does nothing when asked for the mode it is in', async () => {
    const rd = screen();
    frame(rd);
    rig.calls.length = 0;
    await rd.pixel(false);
    expect(rig.calls).toEqual([]);
  });
});
