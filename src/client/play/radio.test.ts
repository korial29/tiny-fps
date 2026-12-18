// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOFTOPS } from '../../shared/map';
import { spawn } from '../../shared/physics';
import type { PlayerInfo, PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { FACE, createRenderer } from '../render';
import { ROOM, fakeGl, resize, rig as gl } from '../renderer.moon.setup';
import type { Renderer } from '../render';
import { createRadio } from './radio';
import type { RadioDeps } from './radio';

const world = build(ROOFTOPS);
const at = (id: number): PlayerState => spawn(id, world, id);
const info = (id: number, body = 0): PlayerInfo => ({
  id,
  name: `p${id}`,
  team: 0,
  color: '#e23b3b',
  body,
});

/** A radio over a fake renderer that counts its portraits, and taunts said on demand. */
const rig = () => {
  const lines: { by: number; s: number }[] = [];
  const portrait = vi.fn((_into: HTMLCanvasElement, ..._rest: unknown[]) => true);
  const comm = vi.fn();
  const rd = { portrait } as unknown as Renderer;
  const radio = createRadio({
    world,
    hud: { comm },
    taunts: { frame: () => lines.splice(0) },
  } as unknown as RadioDeps);
  const roster = [info(1), info(2), info(3, 1)];
  const colors = new Map(roster.map(p => [p.id, p.color]));
  const names = new Map(roster.map(p => [p.id, p.name]));
  const frame = (others: PlayerState[]) => radio.frame(0, others, roster, colors, names, rd, 1);
  return { lines, portrait, comm, rd, radio, roster, colors, frame };
};

describe('the radio', () => {
  it('draws the roster’s faces at load, then says a line with its face and draws none in its frame', () => {
    const { lines, portrait, comm, rd, radio, roster, colors, frame } = rig();
    const others = [at(2), at(3)];
    radio.warm(at(1), others, roster, colors, rd);
    // Everyone but the own player, each with his build, colour and look, framed as FACE.
    expect(portrait.mock.calls.map(c => [(c[1] as PlayerState).id, c[2], c[3], c[5]])).toEqual([
      [2, 0, '#e23b3b', FACE],
      [3, 1, '#e23b3b', FACE],
    ]);
    portrait.mockClear();
    frame(others);
    lines.push({ by: 3, s: 1.5 });
    frame(others);
    expect(portrait).not.toHaveBeenCalled();
    expect(comm).toHaveBeenCalledExactlyOnceWith('p3', 0, 1.5, expect.any(HTMLCanvasElement));
  });

  it('makes the picture’s targets at load with the own player when no other face needs them', () => {
    const { portrait, rd, radio, roster, colors } = rig();
    radio.warm(at(1), [], roster, colors, rd);
    expect(portrait).toHaveBeenCalledOnce();
    expect((portrait.mock.calls[0][1] as PlayerState).id).toBe(1);
  });

  it('draws a face no one had seen in a frame without a line, then says the line', () => {
    const { lines, portrait, comm, rd, radio, roster, colors, frame } = rig();
    radio.warm(at(1), [], roster, colors, rd);
    portrait.mockClear();
    // He comes and speaks at once: no portrait in that frame, the line waits.
    lines.push({ by: 2, s: 1 });
    frame([at(2)]);
    expect(portrait).not.toHaveBeenCalled();
    expect(comm).not.toHaveBeenCalled();
    // The next frame draws his face, the same picture as drawn before (same arguments), then says it.
    frame([at(2)]);
    expect(portrait).toHaveBeenCalledOnce();
    expect(portrait.mock.calls[0].slice(1)).toEqual([
      at(2),
      0,
      '#e23b3b',
      { tone: undefined, hair: undefined, role: 0 },
      FACE,
    ]);
    expect(comm).toHaveBeenCalledExactlyOnceWith('p2', 0, 1, portrait.mock.calls[0][0]);
  });

  it('draws one face a frame at most for those who come later', () => {
    const { portrait, rd, radio, roster, colors, frame } = rig();
    radio.warm(at(1), [], roster, colors, rd);
    portrait.mockClear();
    const others = [at(2), at(3)];
    frame(others);
    expect(portrait).toHaveBeenCalledOnce();
    frame(others);
    expect(portrait).toHaveBeenCalledTimes(2);
    frame(others);
    expect(portrait).toHaveBeenCalledTimes(2);
  });
});

describe('the radio over the renderer', () => {
  beforeEach(() => {
    gl.calls = [];
    gl.canvas = document.createElement('canvas');
    resize(320, 200);
    vi.stubGlobal('devicePixelRatio', 1);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) =>
      kind == 'webgl2'
        ? fakeGl(gl.calls, () => ({}))
        : {
            drawImage: () => {},
            getImageData: () => ({ data: new Uint8ClampedArray(4) }),
          }) as never);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('makes no texture nor framebuffer and draws nothing for the line of a speaker never seen, once the match runs', () => {
    const rd = createRenderer(gl.canvas, ROOM);
    const lines: { by: number; s: number }[] = [];
    const comm = vi.fn();
    const radio = createRadio({
      world: ROOM,
      hud: { comm },
      taunts: { frame: () => lines.splice(0) },
    } as unknown as RadioDeps);
    const me = spawn(1, ROOM, 0);
    const roster = [info(1), info(2)];
    const colors = new Map(roster.map(p => [p.id, p.color]));
    const names = new Map(roster.map(p => [p.id, p.name]));
    // At load, alone: the own picture makes the targets.
    radio.warm(me, [], roster, colors, rd);
    const made = (c: { 0: string }) => /^create(Texture|Framebuffer|Renderbuffer)$/.test(c[0]);
    expect(gl.calls.some(made)).toBe(true);
    // He comes in the match and speaks at once.
    gl.calls.length = 0;
    lines.push({ by: 2, s: 1 });
    radio.frame(0, [spawn(2, ROOM, 1)], roster, colors, names, rd, 1);
    expect(gl.calls.filter(made)).toEqual([]);
    expect(gl.calls.filter(c => c[0] == 'drawArrays')).toEqual([]);
    // His face, in the next frame, with the targets made at load.
    radio.frame(0, [spawn(2, ROOM, 1)], roster, colors, names, rd, 1);
    expect(gl.calls.filter(made)).toEqual([]);
    expect(gl.calls.some(c => c[0] == 'drawArrays')).toBe(true);
    expect(comm).toHaveBeenCalledExactlyOnceWith('p2', 0, 1, expect.any(HTMLCanvasElement));
  });
});
