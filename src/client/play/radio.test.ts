// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ART_SIZE } from '../hud/cast/tile';
import { ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import { spawn } from '../../shared/physics';
import type { PlayerInfo, PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { FACE, createRenderer, faceShot } from '../render';
import { ROOM, fakeGl, resize, rig as gl } from '../renderer.moon.setup';
import type { Renderer } from '../render';
import type * as Portrait from '../render/portrait';
import { createRadio } from './radio';
import type { RadioDeps } from './radio';

/** Whether the GPU has drawn the fenced faces (render/portrait.ts settled()), as a test sets it. */
const gpu = vi.hoisted(() => ({ done: true }));
vi.mock('../render/portrait', async load => ({
  ...(await load<typeof Portrait>()),
  settled: () => gpu.done,
}));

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
const rig = (guest?: RadioDeps['guest']) => {
  const lines: { by: number; s: number }[] = [];
  const portrait = vi.fn((_into: HTMLCanvasElement, ..._rest: unknown[]) => true);
  const comm = vi.fn();
  const rd = { portrait } as unknown as Renderer;
  const radio = createRadio({
    world,
    hud: { comm },
    taunts: { frame: () => lines.splice(0) },
    guest,
  } as unknown as RadioDeps);
  const roster = [info(1), info(2), info(3, 1)];
  const colors = new Map(roster.map(p => [p.id, p.color]));
  const names = new Map(roster.map(p => [p.id, p.name]));
  const frame = (others: PlayerState[]) => radio.frame(0, others, roster, colors, names);
  return { lines, portrait, comm, rd, radio, roster, colors, names, frame };
};

describe('the radio', () => {
  it('draws at load the face of a caller who is not in the match, in the player’s colour', () => {
    const { portrait, rd, radio, roster, colors } = rig({ role: ROLE.MARINE, body: 1 });
    expect(radio.guest()).toBeUndefined();
    radio.warm(at(1), [], [roster[0]], colors, rd);
    expect(portrait.mock.calls.map(c => [c[2], c[3], c[5]])).toEqual([
      [1, colors.get(1), faceShot(ROLE.MARINE, 1)],
    ]);
    expect(radio.guest()).toBe(portrait.mock.calls[0][0]);
    // The character screen's own marine (hud/lobby.ts): the same number gives the same face.
    expect((portrait.mock.calls[0][1] as PlayerState).id).toBe(10 + ROLE.MARINE);
  });

  it('draws the roster’s faces at load, those not seen yet too, then says a line with its face', () => {
    const { lines, portrait, comm, rd, radio, roster, colors, frame } = rig();
    radio.warm(at(1), [at(2)], roster, colors, rd);
    // Everyone but the own player, each with his build, colour and look, framed for him.
    expect(portrait.mock.calls.map(c => [(c[1] as PlayerState).id, c[2], c[3], c[5]])).toEqual([
      [2, 0, '#e23b3b', FACE],
      [3, 1, '#e23b3b', faceShot(ROLE.MARINE, 1)],
    ]);
    const face = portrait.mock.calls[1][0];
    portrait.mockClear();
    lines.push({ by: 3, s: 1.5 });
    frame([at(2), at(3)]);
    expect(portrait).not.toHaveBeenCalled();
    expect(comm).toHaveBeenCalledExactlyOnceWith('p3', 0, 1.5, face);
  });

  it('draws the faces as the GPU keeps up, and reads each back only once it has drawn it', () => {
    const { lines, portrait, comm, rd, radio, roster, colors, frame } = rig();
    const step = () => radio.step(at(1), [at(2)], roster, colors, rd);
    gpu.done = false;
    try {
      expect(step()).toBe(false);
      expect(portrait).toHaveBeenCalledTimes(1);
      // The GPU still at it: the next frame waits, draws nothing more.
      expect(step()).toBe(false);
      expect(portrait).toHaveBeenCalledTimes(1);
      gpu.done = true;
      // Read, then the next face drawn: the GPU keeping up, read in the same frame, all are in.
      expect(step()).toBe(true);
      expect(portrait).toHaveBeenCalledTimes(2);
    } finally {
      gpu.done = true;
    }
    lines.push({ by: 3, s: 1 });
    frame([at(2), at(3)]);
    expect(comm).toHaveBeenCalledExactlyOnceWith('p3', 0, 1, portrait.mock.calls[1][0]);
  });

  it('frames each class on its own: the Hunter by his own model, the xeno from further off', () => {
    const { portrait, rd, radio, colors } = rig();
    const roster = [ROLE.HUNTER, ROLE.XENO].map((role, i) => ({ ...info(i + 2), role }));
    radio.warm(at(1), [], roster, colors, rd);
    expect(portrait.mock.calls.map(c => [(c[4] as { role: number }).role, c[5]])).toEqual([
      [ROLE.HUNTER, expect.objectContaining({ framed: true, away: 4.6 })],
      [ROLE.XENO, expect.objectContaining({ away: 3 })],
    ]);
    // No smile: no cigar in the teeth, and no grin to ask for.
    expect(portrait.mock.calls.every(c => (c[5] as { noCigar?: boolean }).noCigar)).toBe(true);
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
            createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(4 * w * h) }),
            putImageData: () => {},
            getImageData: () => ({ data: new Uint8ClampedArray(4) }),
          }) as never);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('draws nothing for whoever comes once the match runs, and shows his class’s tile', async () => {
    const rd = createRenderer(gl.canvas, ROOM);
    const lines: { by: number; s: number }[] = [];
    const comm = vi.fn();
    const radio = createRadio({
      world: ROOM,
      hud: { comm },
      taunts: { frame: () => lines.splice(0) },
    } as unknown as RadioDeps);
    const roster = [info(1), info(2)];
    const colors = new Map(roster.map(p => [p.id, p.color]));
    const names = new Map(roster.map(p => [p.id, p.name]));
    radio.warm(spawn(1, ROOM, 0), [], [info(1)], colors, rd);
    await vi.dynamicImportSettled();
    // He comes in the match and speaks at once: said in that frame, the engine left alone.
    gl.calls.length = 0;
    lines.push({ by: 2, s: 1 });
    radio.frame(0, [spawn(2, ROOM, 1)], roster, colors, names);
    expect(gl.calls).toEqual([]);
    expect(comm).toHaveBeenCalledExactlyOnceWith('p2', 0, 1, expect.any(HTMLCanvasElement));
    expect((comm.mock.calls[0][3] as HTMLCanvasElement).width).toBe(ART_SIZE);
  });
});
