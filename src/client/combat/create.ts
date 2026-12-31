import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { voiceOf } from './events';
import { frameCombat } from './frame/frame';
import { createState } from './state';
import type { Aim, CombatAudio, CombatBalls, CombatFx, CombatHud, CombatTracer } from './state';
import { stepCombat } from './step';
import type { Combat } from './types';
import type { SabreHeard } from '../gladius/heard';

export const createCombat = (
  world: World,
  audio: CombatAudio,
  hud: CombatHud,
  fx: CombatFx,
  tracer: CombatTracer,
  ctl: Aim,
  balls: CombatBalls,
  /** The muzzle of a runner's long gun as last drawn, from his feet (Renderer.muzzle()). */
  drawn?: (id: number) => Vec3 | undefined,
  /** The pitch of a player's voice (voiceOf()). */
  voice: (id: number) => number = voiceOf,
  /** A player's BODY: his death cries' voice. */
  bodyOf: (id: number) => number | undefined = () => undefined,
  /** Whether a player is a xeno: its own cries, its acid, its hiss at a tail's charge, its shriek at a dash. */
  beast: (id: number) => boolean = () => false,
  /** Whether a player fires the Hunter's harpoon rather than a plasma ball. */
  hunter: (id: number) => boolean = () => false,
  /** Whether a player is a ninja: his own weapons throw steel and wood, not plasma (the user, 2026-11-30). */
  ninja: (id: number) => boolean = () => false,
  /** A player's team: a rail gun's bolt stops on an enemy. */
  team: (id: number) => number | undefined = () => undefined,
  /** Puts a hit's mark on the crosshair, or holds it back (glory/). */
  mark: (show: () => void) => void = show => show(),
  /** The marine's sabre heard, in place of the katana (gladius/heard.ts). */
  sabre: SabreHeard | undefined = undefined,
): Combat => {
  // Every stage reads and writes this one state, made once here (state.ts).
  const s = createState(
    world,
    audio,
    hud,
    fx,
    tracer,
    ctl,
    balls,
    drawn,
    voice,
    bodyOf,
    beast,
    hunter,
    ninja,
    team,
    mark,
    sabre,
  );
  return {
    lock(at) {
      s.locked = at;
    },
    step(a, b, keys) {
      stepCombat(s, a, b, keys);
    },
    frame(v, me, others, keys, dt, now = 0, back) {
      frameCombat(s, v, me, others, keys, dt, now, back);
    },
  };
};
