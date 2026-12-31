import { LOCK_LEAD } from '../../../shared/constants/blade';
import { TICK_HZ } from '../../../shared/constants/core';
import { SMOKE_R } from '../../../shared/ninja/constants';
import { sabering } from '../../../shared/gun';
import { strayOf } from '../../../shared/gun/spread';
import { FLAG } from '../../../shared/types';
import { sub } from '../../mesh';
import { rideHud } from '../hudwire';
import type { Frame, Match } from '../state';
import { arms } from '../../weapons/kit';
import { crawled } from '../../survival/crawler/kin';
import { gaugeOf } from './gauge';
import { dueOf } from '../due';
import { holderOf } from '../../jarl/state';
import { disarmed, stilled } from '../../soldier/disarm';

/** The foe the own player is in a saber lock with: not a crawler latched on him. */
const rival = ({ me, who }: Frame) =>
  me && sabering(me) && me.wield && !crawled(me) ? who(me.foe ?? -1) : undefined;

/** What the own player feels this frame: the view's effects, the haze, the seat's HUD, the face, the duel. */
export const feel = (s: Match, fr: Frame, now: number) => {
  const {
    hud,
    ctl,
    world,
    rd,
    mind,
    team,
    parts: { fx, body, tracer, ninja },
  } = s;
  const { me, others, seat, dt, hit, eye, driving, rovers } = fr;
  // The bob goes with the legs as last drawn.
  // Seated, the move keys are the rover's: no strafe leans the view.
  fx.held = me ? tracer.held(me.id) : 0;
  fx.update(me, seat ? 0 : ctl.keys, dt, hit, body.phase, [ctl.yaw, ctl.pitch]);
  hud.hurt(fx.hurt);
  // The damage arcs turn with the eased eye and the look; a down or absent player has none.
  hud.hurtArcs(dt, eye[0], eye[2], ctl.yaw, !!me && !me.down);
  hud.fury(!!me?.fury);
  hud.glare(fx.glare);
  s.lungs.frame(me, ctl.beast, dt);
  // A ninja's smoke greys the view of whoever is in it.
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
  hud.haze(smoke);
  hud.spread?.(me && !me.down ? strayOf(me) : 0);
  // A ninja's bomb throw held (the user, 2026-12-10) or his bow drawn: how far it is charged.
  hud.fling?.(...gaugeOf(me, !!me && ninja(me.id)));
  const carrying = !!s.match?.flags.some(f => f.state === FLAG.CARRIED && f.by == s.you.id);
  const car = driving ? rovers[s.wheel] : undefined;
  // Anyone but the xeno sees the foes weak enough for an execution flash, the katana's or
  // the fists' (the user, 2026-11-17).
  rd?.edge(!!me && !ctl.beast && !me.down);
  // E on a foe close and ahead (weak enough for an execution): the host tries the glory kill before a seat.
  // E at a bunker's gun of the landing, and the held one's heat (assault/gunpost.ts).
  const held = s.predictor.gunning();
  const gun = s.guns?.act(me, s.match?.assault, s.you.team, held, now, ctl.beast);
  s.guns?.heat(held, s.vision.scope);
  // The landing's shells: the whistle, the burst, the shake and the ringing (assault/shells/).
  s.shells?.frame(s.match?.assault, me, now);
  // Those that fall in the sea round the round's first barges, at the clock these are drawn at (assault/approach/).
  const wave = s.match?.assault;
  s.shells?.crossing(s.predictor.landing(now), wave?.lanes, wave && 1 - wave.attack, me, eye);
  // The landing barges' engines and ramps, at the clock they are drawn at (assault/barge/wake.ts).
  // Both make way for the leader's words (assault/leader/crew.ts).
  const under = s.crew?.duck(now) ?? 1;
  s.wake?.frame(s.predictor.landing(now), eye, s.match && dueOf(s.match, team), under);
  // The storm over the landing, its thunder by the clock its lightning is drawn at (sfx/storm/).
  s.storm?.frame(eye, now, s.played, under);
  // The infiltration's night, its guards and the silent kill, before the kills' own sounds (sfx/night/).
  s.night?.frame(s.match, me, others, eye, now);
  rideHud(
    hud,
    ctl,
    world,
    me,
    others,
    seat,
    rovers,
    car,
    carrying,
    now,
    s.since,
    s.you.team,
    team,
    gun,
    s.match?.sneak,
  );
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
  const foe = rival(fr);
  hud.duel(
    foe ? arms.ahead(me!.pushes, foe.pushes) / LOCK_LEAD : undefined,
    Math.max((me?.lock ?? 0) - 1, 0) / TICK_HZ,
  );
  fr.car = car;
};

/** The own body's pose, and the steps, the engines and the breath as they sound. */
export const animate = (s: Match, fr: Frame) => {
  const {
    ctl,
    world,
    rd,
    parts: { fx, body, foley, hunter },
  } = s;
  const { me, dt, width, height, hit, others, seat, rovers, driving } = fr;
  // His own fists' glory kill, in his eyes (glory/): his body is the move's.
  const [glory, eyes] = [s.parts.glory(), s.parts.eyes()];
  glory?.frame(me, others, dt);
  // The xeno's own (xeno/feast/eyes/): its body is the one the others see.
  eyes?.frame(me, others, dt);
  body.lay(glory?.laid() ?? eyes?.laid());
  const foe = rival(fr);
  const size = foe && me && arms.sizeOf(me, hunter);
  body.grip(fx.held);
  // On a bunker's gun, as drawn: round its pivot, the hands on its grips (assault/gunpost.ts).
  const drawn =
    me && s.guns ? s.guns.mount([me], s.match?.assault, s.you.id, s.predictor.gunning())[0] : me;
  // In the Jarl's fist nothing is in his hands (soldier/disarm.ts), as the others see him.
  // Nor through the glory kill: the gun comes up again at its end.
  // A blade's own kill keeps it in hand, without the host's cuts.
  const bare =
    me && (holderOf(me.id) || glory?.bare) && drawn
      ? disarmed(drawn)
      : drawn && glory?.armed
        ? stilled(drawn)
        : drawn;
  body.update(bare, dt, fx.kick, width / (height || 1), foe, size);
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
  // Its breath in a helmet: never the xeno's, who wears none.
  if (world.def.helmets && !ctl.beast) {
    foley.breathe(me, dt);
  }
};
