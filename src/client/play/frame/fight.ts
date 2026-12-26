import { basis, dot } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { sight } from '../../combat';
import type { Frame, Match } from '../state';

/** The own aim and shots, the glory kills' sounds, the blades, the flash's death and the wrecks. */
export const fight = (s: Match, fr: Frame, now: number) => {
  const {
    world,
    ctl,
    hud,
    hunt,
    parts: { back, body, glory, gloryfx, combat, melee, fx, wrecks },
  } = s;
  const { me, third, eye, cam, pitch, others, dt, flashed, st, bunker, rovers } = fr;
  // The driver is unarmed and his body is the renderer's to draw whole: no sight, no muzzle.
  const look = me && !third ? sight(world, eye, ctl.yaw, ctl.pitch, pitch) : undefined;
  if (look) {
    // Locked on, the shoulder cannon points at the foe (at the last frame's place of him).
    const [r, u, f] = basis(ctl.yaw, pitch);
    const d = hunt.lockedAt?.map((v, i) => v - cam[i]);
    if (d) {
      body.aim([dot(d as Vec3, r), dot(d as Vec3, u), dot(d as Vec3, f)]);
    } else {
      body.aim(look.local, dt);
    }
  }
  // The glory kills' sounds, on their locks' ticks (gloryfx.ts).
  gloryfx.frame(me ? [me, ...others] : others, me && glory.move && { id: me.id, ...glory.move });
  combat.frame(
    me &&
      look && {
        eye,
        cam,
        yaw: ctl.yaw,
        pitch: ctl.pitch,
        drawn: pitch,
        muzzle: body.muzzle(),
        ...look,
      },
    me,
    others,
    ctl.keys,
    dt,
    now,
    back.left(s.match, s.you.id, !!me?.down, s.team, s.wait),
  );
  melee.frame(me, others, dt);
  if (me?.down && flashed(s.you.id)) {
    hud.down(fx.lie, st!.left, bunker ? 'BURNT BY THE FLASH' : 'DISINTEGRATED');
  }
  // The vehicles as drawn: their damage arcs, blows up and falls apart on the way (wreck.ts).
  // After the tracer's update of this frame: a bolt it adds is drawn at least once at any rate.
  fr.shown = wrecks.frame(rovers, dt, eye);
};
