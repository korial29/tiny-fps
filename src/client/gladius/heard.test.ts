// The marine's sabre heard in a match, and never his katana (the user, 2026-12-31); the ninja and the guards as before.
import { describe, expect, it, vi } from 'vitest';
import { CUTS, GUARD_FULL } from '../../shared/constants/blade';
import { EXEC } from '../../shared/constants/health';
import { ROLE } from '../../shared/kit';
import { CUT } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createCombat } from '../combat/create';
import { fended, struckBack } from '../combat/fend';
import { VIEW, WORLD, player } from '../combat/testing';
import { createTracer } from '../beams';
import { createBalls } from '../combat/balls';
import { createMelee } from '../melee/index';
import { FELL_SABRE } from '../glory/boss/fell-sabre';
import { createGloryFx } from '../sfx/gloryfx';
import { SOUND } from '../sfx/sounds';
import { createSabreHeard } from './heard';

const armed = (o: Partial<PlayerState> = {}) => player({ blade: true, wield: true, ...o });
const isKatana = (id: number) =>
  (id >= SOUND.KATANA_THRUST_A && id <= SOUND.KATANA_GUARD) || id === SOUND.IGNITE;
const isSabre = (id: number) => id >= SOUND.SABRE_OUT && id <= SOUND.SABRE_HUM;

/** A combat whose player 1 is of the class `mine` and all others of `theirs`, on a spied audio. */
const fight = (mine: number, theirs = mine) => {
  const loop = { set: vi.fn() };
  const audio = {
    play: vi.fn((..._: unknown[]) => () => {}),
    loop: vi.fn((id: number) => (id === SOUND.SABRE_HUM ? loop : { set: vi.fn() })),
  };
  const role = (id: number) => (id === 1 ? mine : theirs);
  const sabre = createSabreHeard(audio as never, role);
  const combat = createCombat(
    WORLD,
    audio as never,
    { vitals: vi.fn(), hit: vi.fn(), down: vi.fn(), banner: vi.fn() },
    {
      ...{ fire: vi.fn(), cut: vi.fn(), wound: vi.fn(), quake: vi.fn(), lie: 0 },
      ...{ blow: vi.fn(), heave: vi.fn(), punch: vi.fn() },
    },
    createTracer(),
    { pitch: 0 },
    createBalls(WORLD),
    ...([undefined, undefined, undefined, undefined, undefined] as const),
    id => role(id) === ROLE.NINJA,
    undefined,
    undefined,
    sabre,
  );
  let now = 1000;
  return {
    audio,
    loop,
    sabre,
    combat,
    ids: () => audio.play.mock.calls.map(c => c[0] as number),
    frame: (me: PlayerState, others: PlayerState[] = []) =>
      combat.frame(VIEW, me, others, 0, 1 / 60, (now += 1000 / 60)),
  };
};

/** The own sabre or katana drawn, a heavy slash that lands, the guard up and down, then put away. */
const bout = (role: number, id = 1) => {
  const f = fight(role);
  const mate = player({ id: 9 });
  const show = (p: PlayerState) => (id === 1 ? f.frame(p) : f.frame(mate, [p]));
  let was = armed({ id, wield: false });
  const go = (o: Partial<PlayerState>) => {
    const p = armed({ id, ...o });
    if (id === 1) {
      f.combat.step(was, p);
    }
    show((was = p));
  };
  show(was);
  go({});
  const { ticks, strike } = CUTS[CUT.SLASH];
  for (let n = 0; n <= ticks; n++) {
    go({ cut: CUT.SLASH, swing: ticks - n, heavy: true, hits: +(n > strike) });
  }
  go({ hits: 1 });
  for (let g = 1; g <= GUARD_FULL; g++) {
    go({ guard: g, hits: 1 });
  }
  go({ hits: 1 });
  go({ wield: false, hits: 1 });
  return f;
};

describe.each([
  ['his own', 1],
  ['another’s', 2],
])('%s blade', (_, id) => {
  it('is all sabre for a marine: out, the cut, the shield open and folded, away', () => {
    const f = bout(ROLE.MARINE, id);
    expect(f.ids().filter(isKatana)).toEqual([]);
    expect(f.ids()).not.toContain(SOUND.ZAP);
    expect(f.ids().filter(isSabre)).toEqual([
      SOUND.SABRE_OUT,
      SOUND.SABRE_SLASH_A,
      SOUND.SABRE_SHIELD_OPEN,
      SOUND.SABRE_SHIELD_FOLD,
      SOUND.SABRE_AWAY,
    ]);
    // Another's where he stands, his own in his ears.
    for (const c of f.audio.play.mock.calls.filter(q => isSabre(q[0] as number))) {
      expect(!!c[1]).toBe(id !== 1);
    }
  });

  it('is all katana for a ninja', () => {
    const ids = bout(ROLE.NINJA, id).ids();
    expect(ids.filter(isSabre)).toEqual([]);
    expect(ids).toContain(SOUND.KATANA_HEAVY_A);
    expect(ids).toContain(SOUND.KATANA_SHEATHE);
  });
});

it('hums while his own blade is out, for a marine alone', () => {
  const f = fight(ROLE.MARINE);
  f.frame(armed({ wield: false }));
  expect(f.audio.loop).not.toHaveBeenCalledWith(SOUND.SABRE_HUM);
  f.frame(armed());
  f.frame(armed({ down: 60 }));
  expect(f.loop.set.mock.calls.map(c => c[0])).toEqual([1, 0]);
  const n = fight(ROLE.NINJA);
  n.frame(armed());
  expect(n.audio.loop).not.toHaveBeenCalledWith(SOUND.SABRE_HUM);
});

it('is no guard’s blade, of the marine’s class', () => {
  const { sabre } = fight(ROLE.MARINE);
  expect(sabre.of(armed({ halberd: true }))).toBeUndefined();
  expect(sabre.cut(armed({ halberd: true }), CUT.LEFT)).toBe(false);
  expect(sabre.of(undefined)).toBeUndefined();
});

it('is met, and meets shots, on the shield of light', () => {
  const { sabre, audio, ids } = fight(ROLE.MARINE);
  const to = {
    audio: audio as never,
    body: { parried: vi.fn(), blocked: vi.fn() },
    sabre: sabre.of(armed()),
  };
  fended({ t: 'fend', by: 2, who: 1 }, 1, undefined, to);
  fended({ t: 'fend', by: 2, who: 1, parry: true }, 1, undefined, to);
  fended({ t: 'fend', by: 2, who: 1, shot: true }, 1, undefined, to);
  struckBack(4, undefined, audio as never, sabre.of(armed()));
  expect(ids()).toEqual([
    SOUND.SABRE_BLOCK_A,
    SOUND.SABRE_PARRY,
    SOUND.SABRE_STOP_A,
    SOUND.SABRE_BACK_A,
  ]);
});

it('cuts flesh with its own sound, a last cut deeper, and so does an execution', () => {
  const { sabre, audio, ids } = fight(ROLE.MARINE, ROLE.NINJA);
  const melee = createMelee(
    WORLD,
    audio as never,
    { gore: vi.fn(), shock: vi.fn() },
    { smite: vi.fn() },
    () => false,
    undefined,
    undefined,
    sabre.of,
  );
  const foe = (o: Partial<PlayerState>) => player({ id: 2, z: -1.2, hp: 100, ...o });
  melee.frame(armed(), [foe({})], 1 / 60);
  melee.frame(
    armed({ hits: 1, cut: CUT.LEFT, swing: CUTS[CUT.LEFT].ticks - CUTS[CUT.LEFT].strike - 1 }),
    [foe({ hp: 40 })],
    1 / 60,
  );
  expect(ids().filter(i => isSabre(i) || isKatana(i))).toEqual([SOUND.SABRE_FLESH_A]);

  audio.play.mockClear();
  const glory = createGloryFx(
    audio.play as never,
    () => 1,
    () => false,
    () => {},
    () => FELL_SABRE,
    sabre.of,
  );
  for (let lock = EXEC.TICKS; lock > 0; lock--) {
    glory.frame([armed({ lock, foe: 2, exec: EXEC.KILLER }), foe({ lock, foe: 1 })]);
  }
  expect(ids()).not.toContain(SOUND.SHING);
  expect(ids()).not.toContain(SOUND.ZAP);
  expect(ids().filter(isSabre)).toHaveLength(2);
});
