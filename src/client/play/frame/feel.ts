import { DAZE_TICKS, LOCK_WIN } from '../../../shared/constants/blade';
import { SMOKE_R } from '../../../shared/ninja/constants';
import { sabering } from '../../../shared/gun';
import { FLAG } from '../../../shared/types';
import { sub } from '../../mesh';
import { rideHud } from '../hudwire';
import type { Frame, Match } from '../state';

/** What the own player feels this frame: the view's effects, the haze, the seat's HUD, the face, the duel. */
export const feel = (s: Match, fr: Frame, now: number) => {
  const {
    hud,
    ctl,
    world,
    rd,
    mind,
    team,
    parts: { fx, body, tracer },
  } = s;
  const { me, others, seat, dt, hit, eye, driving, rovers, who } = fr;
  // The bob goes with the legs as last drawn.
  // Seated, the move keys are the rover's: no strafe leans the view.
  fx.update(me, seat ? 0 : ctl.keys, dt, hit, body.phase);
  hud.hurt(fx.hurt);
  hud.fury(!!me?.fury);
  hud.glare(fx.glare);
  // A ninja's bo-shuriken poisons past a blow's daze; his smoke greys the view of whoever is in it.
  const venom = me ? Math.min(1, Math.max(0, ((me.daze ?? 0) - DAZE_TICKS) / 30)) : 0;
  const smoke = tracer
    .thick()
    .reduce(
      (k, [c, t]) =>
        Math.max(
          k,
          t *
            Math.min(
              1,
              Math.max(0, (0.9 * SMOKE_R - Math.hypot(...sub(eye, c))) / (0.4 * SMOKE_R)),
            ),
        ),
      0,
    );
  hud.haze(venom, smoke);
  const carrying = !!s.match?.flags.some(f => f.state === FLAG.CARRIED && f.by == s.you.id);
  const car = driving ? rovers[s.wheel] : undefined;
  // Anyone but the xenomorph sees the foes weak enough for an execution flash, the katana's or
  // the fists' (the user, 2026-11-17).
  rd?.edge(!!me && !ctl.beast && !me.down);
  // E on a foe close and ahead (weak enough for an execution): the host tries the glory kill before a seat.
  rideHud(hud, ctl, world, me, others, seat, rovers, car, carrying, now, s.since, s.you.team, team);
  mind.frame(
    now,
    dt,
    me,
    others,
    s.thud,
    carrying,
    s.hpMax,
    s.won,
    s.you.team,
    ctl.yaw,
    ctl.keys,
    team,
  );
  if (me) {
    s.won = false;
  }
  // A saber lock: the gauge of the tug of war, the own presses against the foe's.
  // Not a glory kill's: nobody pushes there.
  const foe = me && sabering(me) && me.wield ? who(me.foe ?? -1) : undefined;
  hud.duel(foe ? ((me!.pushes ?? 0) - (foe.pushes ?? 0)) / LOCK_WIN : undefined);
  fr.car = car;
};

/** The own body's pose, and the steps, the engines and the breath as they sound. */
export const animate = (s: Match, fr: Frame) => {
  const {
    ctl,
    world,
    rd,
    parts: { fx, body, foley },
  } = s;
  const { me, dt, width, height, hit, others, seat, rovers, driving } = fr;
  body.update(me, dt, fx.kick, width / (height || 1));
  // The steps sound as the drawn feet land: the own body's now, the others' as last drawn.
  foley.me(me, hit, body.steps);
  foley.others(others, id => rd?.steps(id));
  foley.rover(
    seat && !rovers[seat.rover]?.ship ? rovers[seat.rover] : undefined,
    dt,
    driving ? ctl.keys : 0,
  );
  foley.ship(
    seat && rovers[seat.rover]?.ship ? rovers[seat.rover] : undefined,
    dt,
    driving ? ctl.keys : 0,
  );
  // Its breath in a helmet: never the xenomorph's, who wears none.
  if (world.def.helmets && !ctl.beast) {
    foley.breathe(me, dt);
  }
};
