// The crossbow fired by the key script (Fly.bolts): each bolt the weapon step looses flashes at the
// bow's mouth, shakes the view and flies on as a match has it (combat/crossbow.ts, combat/step.ts).
import { basis } from '../src/client/mesh';
import type { createTracer } from '../src/client/beams';
import type { createEffects } from '../src/client/play/effects';
import type { PlayerState } from '../src/shared/types';
import type { Vec3 } from './shots-types';

/** shared/crossbow/constants.ts CROSSBOW_SPEED and QUARREL, combat/crossbow.ts CROSSBOW_SHAKE and CROSSBOW_KICK: a ref before the crossbow has none. */
const [SPEED, QUARREL, SHAKE, KICK] = [1000, 25, 1, 0.006];
/** Seconds a bolt is drawn for. */
const FLIGHT = 0.7;

let flying: { p: Vec3; d: Vec3; age: number }[] = [];
let shots = -1;
/** How far the bolts have kicked the look up since the reset, radians. */
export let climb = 0;

export const resetBolts = () => {
  [flying, shots, climb] = [[], -1, 0];
};

export const boltFrame = (
  tracer: ReturnType<typeof createTracer>,
  feel: ReturnType<typeof createEffects>,
  me: PlayerState,
  muzzle: Vec3,
  pitch: number,
  dt: number,
  lit = true,
) => {
  for (const b of flying) {
    b.age += dt;
    b.p = b.p.map((v, i) => v + b.d[i] * SPEED * dt) as Vec3;
  }
  flying = flying.filter(b => b.age < FLIGHT);
  if (shots >= 0 && me.shots !== shots) {
    flying.push({ p: muzzle, d: basis(me.yaw, pitch)[2], age: 0 });
    if (lit) {
      tracer.flash(muzzle, true, 0, true);
    }
    feel.fire(SHAKE);
    climb += KICK;
  }
  shots = me.shots;
  tracer.mount(muzzle);
  tracer.orbs(flying.map(({ p, d, age }) => ({ p, d, tail: SPEED * age, power: QUARREL })));
  tracer.update(dt);
};
