import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { MAPS } from '../../../shared/maps';
import { STILL } from '../../../shared/physics';
import { LIMB } from '../../../shared/types';
import type { Choice, PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import { animate } from '../../soldier/animate';
import { soldier } from '../../soldier/draw';
import { Verts } from '../../verts';
import { createRgb } from '../colour';
import type { Programs } from '../programs';
import { through, warmSteps } from '../shots';
import { createSession } from '../state';
import * as store from '../store';
import { createWardrobe } from './wardrobe';

// Without a canvas to read a colour with.
vi.mock('../colour', () => ({
  createRgb: () => (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255),
}));

// 2026-12-27: the first woman to join a match under way froze everyone's frame for 1.6 s, the first
// Hunter for 0.7 s: all they need was built in the task of the roster's message.
const world = build(MAPS.highline);
const MAN: Choice = { role: ROLE.MARINE };
const HUNTER: Choice = { role: ROLE.HUNTER };
const [RED, BLUE] = ['#e23b3b', '#3b6be2'];
type Player = [build: number, look: Choice];

/** The slice the wardrobe has asked for, run by hand. */
let task: (() => void) | undefined;
const built = () => [store.used, store.filled];

/** A match under way with the own player 1 and the man 2, both men. */
const match = (team: Record<number, Player> = {}) => {
  const S = createSession();
  const links = { prime: vi.fn(), primeLater: vi.fn(), behind: vi.fn(() => false) };
  const W = createWardrobe(S, world, links as unknown as Programs);
  const worn = vi.fn();
  const wear = (players: Record<number, Player>) => {
    const all = Object.entries({ 1: [0, MAN], 2: [0, MAN], ...players } as Record<
      number,
      Player
    >).map(([id, p]) => [+id, p] as const);
    W.wear(
      new Map(all.map(([id, [b]]) => [id, b])),
      new Map(all.map(([id, [, l]]) => [id, l])),
      new Map(all.map(([id]) => [id, id % 2 ? RED : BLUE])),
      { id: 1, worn },
    );
  };
  wear(team);
  W.frame();
  /** Frames and their slices, until nothing is left or `n` are done. */
  const run = (n = Infinity) => {
    let slices = 0;
    for (; slices < n; slices++) {
      W.frame();
      const f = task;
      task = undefined;
      if (!f) {
        break;
      }
      f();
    }
    return slices;
  };
  const shown = (id: number) => [S.builds.get(id), S.looks.get(id)?.role];
  return { S, W, wear, run, worn, links, shown };
};

/** Draws the runner `id` as the session has him, `state` over his, far, near and close: what that builds. */
const draw = (S: ReturnType<typeof createSession>, id: number, state?: Partial<PlayerState>) => {
  const p: PlayerState = {
    ...STILL,
    ...{ id, x: 3, y: 0, z: 4, vy: 0, yaw: 1, pitch: 0, ground: true, ammo: 1 },
    ...state,
  };
  animate(S.runners, [p], 1 / 60, world, undefined, [], S.builds, S.looks);
  const before = built();
  let n = 0;
  for (const lod of [0, 1, 3]) {
    const [v, pieces] = [new Verts(), [] as store.Pieces];
    const color = createRgb()(id % 2 ? RED : BLUE);
    soldier(v, S.runners.get(id)!, color, lod, false, !!world.def.armor, pieces);
    n += v.length + pieces.length;
  }
  expect(n).toBeGreaterThan(0);
  return built().map((x, i) => x - before[i]);
};

describe('a player who joins a match under way, or changes in it (Renderer.wear() with `own`)', () => {
  beforeAll(() => warmSteps(0, false, world.def).forEach(through), 60_000);
  beforeEach(() => {
    task = undefined;
    vi.stubGlobal('scheduler', { postTask: (f: () => void) => ((task = f), Promise.resolve()) });
  });
  afterEach(() => void vi.unstubAllGlobals());

  it.each([
    ['woman', [1, MAN]],
    ['Hunter', [0, HUNTER]],
    ['ninja', [0, { role: ROLE.NINJA }]],
  ] as [string, Player][])(
    'builds nothing of a %s in the roster’s task, draws the man meanwhile, then the real look',
    (_, player) => {
      const m = match();
      const before = built();
      m.wear({ 5: player });
      expect(built()).toEqual(before);
      expect(m.shown(5)).toEqual([0, ROLE.MARINE]);
      expect(draw(m.S, 5)).toEqual([0, 0]);
      // In many slices, not one.
      expect(m.run()).toBeGreaterThan(5);
      expect(m.shown(5)).toEqual([player[0], player[1].role]);
      expect(draw(m.S, 5)).toEqual([0, 0]);
      expect(m.shown(2)).toEqual([0, ROLE.MARINE]);
      if (player[1].role === ROLE.HUNTER) {
        expect(m.links.primeLater).toHaveBeenCalled();
        expect(m.links.prime).not.toHaveBeenCalled();
      }
      // His pieces are kept: gone and back, he is drawn as himself at once.
      m.wear({});
      expect(m.S.looks.has(5)).toBe(false);
      m.wear({ 5: player });
      expect(m.shown(5)).toEqual([player[0], player[1].role]);
    },
  );

  // 2026-12-28, the Krigare's fort: the own marine shredded, 10 then 25 ms as the killer's camera came near.
  it.each([
    ['marine in plates', [0, MAN]],
    ['marine in his uniform', [0, { ...MAN, rank: 1 }]],
    ['woman in her uniform', [1, { ...MAN, rank: 1 }]],
    ['ninja', [0, { role: ROLE.NINJA }]],
  ] as [string, Player][])('has what a Hunter’s kill leaves of a %s built', (_, player) => {
    const torn = { hp: 0, down: 30, lost: LIMB.BURST, shred: true };
    const m = match({ 7: player, 8: [0, HUNTER] });
    draw(m.S, 7);
    expect(draw(m.S, 7, torn)).toEqual([0, 0]);
    expect(m.S.runners.get(7)!.rest).toHaveLength(4);
  });

  it('builds all at once before the first frame, as behind the loading screen', () => {
    const S = createSession();
    const P = { prime: vi.fn(), primeLater: vi.fn(), behind: () => false };
    const W = createWardrobe(S, world, P as unknown as Programs);
    const worn = vi.fn();
    const looks = new Map([[1, HUNTER]]);
    W.wear(new Map([[1, 1]]), looks, new Map([[1, RED]]), { id: 1, worn });
    expect(S.looks).toBe(looks);
    expect(worn).toHaveBeenCalled();
    expect(P.prime).toHaveBeenCalled();
    expect(task).toBeUndefined();
  });

  it('keeps the look a player had until the new one is built, and the own body with it', () => {
    const m = match();
    m.worn.mockClear();
    m.wear({ 1: [0, { role: ROLE.NINJA, tone: 1 }], 2: [0, { role: ROLE.NINJA, tone: 1 }] });
    expect([m.shown(1), m.shown(2)]).toEqual([
      [0, ROLE.MARINE],
      [0, ROLE.MARINE],
    ]);
    expect(m.worn).not.toHaveBeenCalled();
    m.run();
    expect([m.shown(1), m.shown(2)]).toEqual([
      [0, ROLE.NINJA],
      [0, ROLE.NINJA],
    ]);
    expect(m.worn).toHaveBeenCalledTimes(1);
  });

  it('takes the last roster: a player who changes again or leaves while his builds are queued', () => {
    const m = match();
    m.wear({ 5: [0, { role: ROLE.NINJA, tone: 2 }], 7: [0, { role: ROLE.NINJA, tone: 2 }] });
    m.run(2);
    // 5 is a man again, already built; 7 is gone.
    m.wear({ 5: [0, MAN] });
    expect(m.shown(5)).toEqual([0, ROLE.MARINE]);
    m.run();
    expect(m.shown(5)).toEqual([0, ROLE.MARINE]);
    expect(m.S.looks.has(7)).toBe(false);
    // Another who takes his number is a newcomer.
    m.wear({ 5: [0, MAN], 7: [0, { role: ROLE.NINJA, tone: 3 }] });
    expect(m.shown(7)).toEqual([0, ROLE.MARINE]);
    m.run();
    expect(m.shown(7)).toEqual([0, ROLE.NINJA]);
  });

  it('does not change a runner who is down until he is up again', () => {
    const m = match();
    draw(m.S, 2);
    m.S.runners.get(2)!.p.down = 50;
    m.wear({ 2: [0, { role: ROLE.NINJA, tone: 4 }] });
    m.run();
    expect(m.shown(2)).toEqual([0, ROLE.MARINE]);
    m.S.runners.get(2)!.p.down = 0;
    m.W.frame();
    expect(m.shown(2)).toEqual([0, ROLE.NINJA]);
  });

  it('puts off a picture whose look is not built, and draws it once it is', () => {
    const m = match();
    const ask = () => m.W.posable(1, 0, RED, { role: ROLE.NINJA, tone: 5 });
    expect(m.W.posable(1, 0, RED, MAN)).toBe(true);
    expect(ask()).toBe(false);
    m.run();
    expect(ask()).toBe(true);
    expect(m.shown(1)).toEqual([0, ROLE.MARINE]);
  });

  it('builds nothing more once the renderer is destroyed', () => {
    const m = match();
    m.wear({ 5: [0, { role: ROLE.NINJA, tone: 6 }] });
    m.run(1);
    m.W.frame();
    m.W.stop();
    const before = built();
    task!();
    task = undefined;
    expect(m.run()).toBe(0);
    expect(built()).toEqual(before);
  });
});
