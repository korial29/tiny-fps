import { guardsKit } from '../../guards/kit';
import { EXEC } from '../../../shared/constants/health';
import { arc, gunsOf } from '../../../shared/assault/gun';
import { eyeHeight } from '../../../shared/physics';
import { sees } from '../killcam';
import { kindOf } from '../../survival/crawler/kin';
import { killerOf } from '../victim/victim';
import { holderOf, jarlOf } from '../../jarl/state';
import { overview } from './overview';
import { overhead } from '../../render/overhead';
import { createCut, cutRound } from '../../render/cut/spots';
import { toldMode } from '../../survival/look';
import type { Vec3 } from '../../mesh';
import type { Frame, Match } from '../state';

/** The overhead view's cut-away spots (render/cut/), one set for every frame. */
const CUT = createCut();

/** Where the view is drawn from: the head, the chase view, the kill camera or a bot's eyes, and its lens. */
export const camera = (s: Match, fr: Frame, now: number) => {
  const {
    ctl,
    rd,
    hud,
    vision,
    botcam,
    hunt,
    parts: {
      tracer,
      fx,
      chase,
      killcam,
      followcam,
      deathcam,
      grasped,
      crawl,
      body,
      beast,
      suffering,
    },
  } = s;
  const { eye, rovers, driving, dt, me, others } = fr;
  const [glory, eyes] = [s.parts.glory(), s.parts.eyes()];
  // The camera moves for the eye only: the inputs keep sending the real height and angles. A
  // cut's twist turns the drawn view a little with the body.
  // At a bunker's gun the look stops at its arc, as the host holds the gun's, and the eye rides with
  // the cradle behind the shield's slot (assault/gun/rider.ts).
  const held = s.predictor.gunning();
  const seat = held && s.world.def.assault && gunsOf(s.world.def.assault)[held.k]?.gun;
  if (seat) {
    // By the clamp's own turn: the look's yaw is not wrapped (a wrap would flick the hands' sway).
    const [yaw, pitch] = arc(seat, ctl.yaw, ctl.pitch);
    ctl.yaw += Math.atan2(Math.sin(yaw - ctl.yaw), Math.cos(yaw - ctl.yaw));
    ctl.pitch = pitch;
  }
  const rides = seat && s.guns?.eye(held, ctl.yaw, ctl.pitch);
  // Its kick as it fires (assault/shake.ts): the eye, the roll and the width, never the look.
  const jolt = s.guns?.shake(seat ? held : undefined, s.match?.assault, dt, vision.scope);
  // Its flash and its bolts' muzzle, and the other gunners' (assault/muzzle.ts).
  const own = me && { ...me, yaw: ctl.yaw, pitch: ctl.pitch };
  s.guns?.fire(tracer, own ? [own, ...others] : others, s.match?.assault, s.you.id, held);
  const cam: [number, number, number] = rides
    ? [
        rides[0] + Math.cos(ctl.yaw) * (jolt?.x ?? 0),
        rides[1] + fx.dy + (jolt?.y ?? 0),
        rides[2] - Math.sin(ctl.yaw) * (jolt?.x ?? 0),
      ]
    : [eye[0], eye[1] + fx.dy, eye[2]];
  // At the wheel the camera leaves the head for the chase view, and comes back on the way out:
  // what shakes the head (the bob, the dips, the rolls) fades with the share of it.
  const shot = chase.frame(
    rovers[s.wheel],
    driving,
    cam,
    ctl.pitch + fx.pitch,
    ctl.yaw,
    ctl.pitch,
    dt,
  );
  // A glory kill of the own player's is watched from outside (killcam.ts): the xeno's lock
  // on its prey, then the kill a moment longer, the katana's too (the user, 2026-11-16). His own
  // fists' is seen from his eyes instead (glory/, the user 2026-12-26), and the xeno's from its own
  // (xeno/feast/eyes/, the user 2026-12-27): but a boss's.
  const victim =
    me && !driving
      ? others.find(
          p =>
            !glory?.mine(p.id) &&
            !eyes?.mine(p.id) &&
            ((ctl.beast && me.lock && !me.wield) || (me.lock && me.exec === EXEC.KILLER)
              ? p.id == me.foe
              : p.id == s.kill.who && now < s.kill.until),
        )
      : undefined;
  // A glory kill he suffers is watched from outside too, for its whole length (victim/victim.ts,
  // the user 2026-12-12): a zombie is of the xenos' side whatever class it wears. A crawler's
  // latch has its own camera, from its first frame to his respawn (victim/death.ts).
  const killer = driving ? undefined : killerOf(me, others, id => beast(id) || !!kindOf(id));
  const suffered = suffering(me, killer, dt);
  // Waiting for his return he follows his killer, in every mode but tactics, whose commander has his
  // own view (victim/follow.ts, the user 2026-12-23). Up again, the next fall has its own.
  if (me && !me.down && s.lay) {
    s.slayer = undefined;
  }
  s.lay = !!me?.down;
  const follow = followcam.frame(me, toldMode() === 'tactics' ? undefined : s.slayer, others, dt);
  const death = deathcam()?.frame(me, others, rd, dt) ?? follow;
  fx.outside = !!death;
  const kill: [[Vec3, Vec3], number] | undefined = death
    ? undefined
    : suffered
      ? [suffered.pair, suffered.yaw]
      : me && victim
        ? [
            [
              [me.x, me.y, me.z],
              [victim.x, victim.y, victim.z],
            ],
            ctl.yaw,
          ]
        : undefined;
  const watched = killcam.frame(kill?.[0], kill?.[1] ?? ctl.yaw, cam, dt);
  const watch = death ?? watched;
  const k = Math.max(shot.k, watch.k);
  hud.outside(watch.k > 0 || !!glory?.blind || !!eyes?.led);
  rd?.vision(sees(ctl.beast, watch.k));
  const hunterMode = vision.frame(rd, others, s.you.team);
  // Watching a bot (B), the view is its eyes', and the own player is drawn as one of the others.
  const spy = botcam.id === undefined ? undefined : others.find(p => p.id == botcam.id);
  const third = k > 0 || !!spy;
  vision.scoping(hunterMode, me, third, driving, dt, hunt.tracking, !!seat);
  // In the own eyes the head tilts to look down (body/head.ts): the camera alone, the shots and the
  // simulation keep the eye where it is. It fades with the share of a chase or kill camera.
  const tilt = body.head().map(v => v * (1 - k));
  // In the Jarl's fist the eye is at the end of his arm, swaying, his face before it (play/held/).
  const by = me && !me.down ? holderOf(me.id) : undefined;
  const hang = grasped.frame(by, by && others.find(p => jarlOf(p.id)), cam, ctl, dt, me?.id);
  tilt.forEach((v, i) => (tilt[i] = v + hang.off[i] * (1 - k)));
  let pov: [number, number, number] = spy
    ? [spy.x, spy.y + eyeHeight(spy), spy.z]
    : watch.k
      ? watch.at
      : [shot.at[0] + tilt[0], shot.at[1] + tilt[1], shot.at[2] + tilt[2]];
  // On a wall the xeno's view turns over onto it, its floor (crawl.ts).
  crawl.update(me, dt);
  const [turned, tilted, roll] = crawl.view(
    ctl.yaw + (body.spun() + fx.yaw) * (1 - k),
    shot.pitch,
    (fx.roll + body.tilt() + (jolt?.roll ?? 0) + hang.roll) * (1 - k),
  );
  // The shortest way round from the eye's look to the kill camera's.
  const swing = Math.atan2(Math.sin(watch.yaw - turned), Math.cos(watch.yaw - turned));
  let view = spy ? spy.yaw : turned + swing * watch.k;
  let pitch = spy ? spy.pitch : tilted + (watch.pitch - tilted) * watch.k;
  let lens = spy
    ? fx
    : third
      ? { ...fx, roll, fov: fx.fov * (1 - k) + shot.fov }
      : {
          ...fx,
          roll,
          fov:
            (jolt?.fov ?? 0) +
            fx.fov +
            (vision.fov - fx.fov) * vision.scope * vision.scope * (3 - 2 * vision.scope),
        };
  // The move leads his view, from his own look and back to it (glory/).
  const led = third ? undefined : glory?.led ? glory : eyes?.led ? eyes : undefined;
  if (led) {
    const to = led.view({ at: pov, yaw: view, pitch, roll: lens.roll, fov: lens.fov });
    [pov, view, pitch] = [to.at, to.yaw, to.pitch];
    lens = { ...lens, roll: to.roll, fov: to.fov };
  }
  fr.cam = cam;
  fr.k = k;
  fr.spy = spy;
  fr.third = third;
  fr.pov = pov;
  fr.view = view;
  fr.pitch = pitch;
  fr.lens = lens;
  overview.runners?.(fr.visible, me);
  // The caves' scene that plays (caves/scene.ts), or the Jarl's (boss/intro/): a cinematic's camera, the hands put away.
  const film = !!s.stage?.look(fr, s.match?.caves, s.world) || !!s.intro?.look(fr, s.match?.boss);
  if (!s.stage) {
    // In the palace nothing else tells his special attacks (the user, 2026-12-31).
    guardsKit.tellDuel?.(s.match?.boss?.chief, fr.dt);
  }
  hud.film(film);
  if (film) {
    hud.outside(true);
  }
  s.den?.frame({
    now: s.match?.caves,
    me,
    others,
    eye: fr.pov,
    yaw: fr.view,
    film,
    scene: s.stage?.now(),
    whose: s.rackSet === 'none' ? 'gear' : s.rackSet,
    time: now,
  });
  // A page's own camera (overview.ts): the own player seen from outside, no arms.
  const o = overview.at?.();
  if (o) {
    fr.pov = o.pov;
    fr.view = o.yaw;
    fr.pitch = o.pitch;
    fr.k = 1;
    fr.spy = undefined;
    fr.third = true;
    fr.lens = { ...fx, roll: 0, fov: o.fov };
    const { hide } = overview;
    if (hide) {
      fr.visible = fr.visible.filter(p => !hide(p.id));
    }
    overview.seen?.(fr.visible, me);
  }
  overhead.at = o?.at;
  overhead.area = o?.area;
  overhead.fog = o?.fog;
  // The cut-away round the runners drawn and the own player, while the page asks for it: emptied
  // in the page's other view, where the scenery is whole.
  const r = overview.cut;
  overhead.cut =
    r === undefined ? undefined : o ? cutRound(CUT, fr.visible, me, o.at, r) : ((CUT.n = 0), CUT);
};
