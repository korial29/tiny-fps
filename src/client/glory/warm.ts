// The first glory kill of a match, run through at load for nobody (play/entry.ts, behind the loading
// screen): each move in its killer's eyes and as the others see it, and the xeno's own. No piece is
// built by them, but the first frames of the first kill compiled the code, some 2 ms each.
import { EXEC, GLORY_TICKS } from '../../shared/constants/health';
import { TICK_HZ } from '../../shared/constants/core';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { rest, solve } from '../rig';
import type { Runner } from '../soldier/types';
import { arms } from '../weapons/kit';
import { createEyes } from '../xeno/feast/eyes/eyes';
import { KILL, LED, WARM } from './data';
import { createGlory } from './glory';
import { MOVES, force } from './moves';
import type { Arm } from './types';

/** The two of the kill: ids no room gives. */
const [BY, FOE] = [-1, -2];

const up: PlayerState = {
  ...STILL,
  ...{ id: BY, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1, hp: 1 },
};
const own = { at: [0, 0, 0] as [number, number, number], yaw: 0, pitch: 0, roll: 0, fov: 0 };

/** The two `e` ticks into a lock of `ticks`, the killer `by`, the foe left without `lost`. */
const pair = (
  e: number,
  ticks: number,
  by: Partial<PlayerState>,
  lost: number,
): [PlayerState, PlayerState] => {
  const lock = Math.max(ticks - Math.max(e, 0), 0);
  const on = lock && by.exec;
  return [
    { ...up, ...by, id: BY, z: 1, lock, foe: FOE, exec: on ? EXEC.KILLER : 0 },
    {
      ...up,
      ...{ id: FOE, yaw: Math.PI, lock, foe: BY, exec: on ? EXEC.VICTIM : 0 },
      ...(!lock && { hp: 0, down: KILL, lost }),
    },
  ];
};

/** Whose weapon it is, but the fists. */
const BLADED: Partial<Record<Arm, number>> = { claws: ROLE.HUNTER, katana: ROLE.NINJA };

/** One kill by `role` with `arm` in hand, every WARM.step ticks of it, in both views. */
const kill = (role: number, arm?: Arm) => {
  const glory = createGlory(
    id => id === BY && role === ROLE.HUNTER,
    undefined,
    () => arm === 'sabre',
  );
  const eyes = createEyes(undefined, id => (id === BY ? role : ROLE.MARINE));
  const looks = new Map([
    [BY, { role }],
    [FOE, { role: ROLE.MARINE }],
  ]);
  const book = new Map<number, Runner>();
  const wield = !!arm && arm !== 'fists';
  const ticks = arm ? KILL : GLORY_TICKS;
  const lost = !arm ? LIMB.EATEN : wield ? LIMB.HEAD : LIMB.BURST;
  const dt = WARM.step / TICK_HZ;
  for (let e = 0; e < ticks + LED.OUT[1] - KILL; e += WARM.step) {
    const two = pair(e, ticks, { wield, exec: arm ? EXEC.KILLER : 0 }, lost);
    const [me, foe] = two;
    arms.animate(book, two, dt, undefined, undefined, [], undefined, looks);
    two.forEach(p => arms.stance(book.get(p.id)!));
    for (const view of [glory, eyes]) {
      view.frame(me, [foe], dt);
      view.view(own);
      const laid = view.laid();
      if (laid) {
        solve(laid.pose(rest([me.x, me.y, me.z])));
      }
      view.pins().forEach(([, pose]) => pose?.(rest()));
      view.bleed(() => {});
    }
  }
};

/** The kills run through, one a step. */
export const warmKills = (): (() => void)[] => [
  ...MOVES.map(m => () => {
    const arm = m.with?.[0] ?? 'fists';
    // The kill's seed would pick another.
    force(m.name);
    try {
      kill(BLADED[arm] ?? ROLE.MARINE, arm);
    } finally {
      force();
    }
  }),
  () => kill(ROLE.XENO),
];
