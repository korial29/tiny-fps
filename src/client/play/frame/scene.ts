import { bruise, eyeHeight } from '../../../shared/physics';
import { pointsOf } from '../../assault/objective';
import { teamRgb } from '../../flag/flag';
import { setLanding } from '../../gait/deck';
import { PHASE, inside } from '../../../shared/station';
import { XENOS } from '../../../shared/survival';
import { EV } from '../../../shared/types';
import { isSurvival } from '../../survival/look';
import { arms } from '../../weapons/kit';
import { SOUND } from '../../sfx/sounds';
import { STEP } from '../constants';
import { ctfOf } from '../ctf';
import type { Frame, Match } from '../state';
import { overview } from './overview';

/** Milliseconds between two sounds of the station's klaxon while a strike counts down, in it. */
const KLAXON = 1500;

/** The drawn frame's own player and the others as predicted, who of them shows, and the klaxon. */
export const observe = (s: Match, fr: Frame, now: number) => {
  const { canvas, ctl, predictor, world, team, rot, audio } = s;
  const dt = Math.min((now - (s.rendered ?? now)) / 1000, 0.1);
  s.rendered = now;
  // Read the canvas box before the HUD writes invalidate layout.
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  ctl.pilot = predictor.piloting();
  const me = predictor.view(s.acc / STEP, { keys: ctl.peek(), yaw: ctl.yaw, pitch: ctl.pitch });
  const others = predictor.others(now);
  // The station's strike disintegrated the other team: who of it lies down is not drawn. The
  // bunker's flash kills them where they stand: they lie as any dead.
  const st = s.match?.station;
  const bunker = world.def.station?.kind === 'bunker';
  const flashed = (id: number) => st?.phase === PHASE.STRUCK && team(id) != st.team;
  const struck = st?.phase === PHASE.STRUCK && !bunker;
  // In survival a fallen xeno's body goes XENO_ROT after it fell, its name at once.
  const horde = isSurvival();
  const xeno = (id: number) => team(id) === XENOS;
  if (horde) {
    rot.see(others, now, xeno);
  }
  const rotten = (id: number) => horde && rot.gone(id, now);
  const gone = (id: number) => (struck && flashed(id)) || rotten(id);
  // Nor a name over a body that burns away (soldier/ember/).
  const unnamed = (id: number) => gone(id) || (horde && xeno(id)) || !!s.rd?.burnt?.(id);
  const visible = struck || horde ? others.filter(p => !(p.down && gone(p.id))) : others;
  const eye: [number, number, number] = me ? [me.x, me.y + eyeHeight(me), me.z] : [0, 0, 0];
  const { station } = world.def;
  // The arming's beat sounds it first (beats.ts): the repeats start KLAXON after.
  if (st?.phase !== PHASE.ARMED || !station || !inside(station, ...eye)) {
    s.blared = -1;
  } else if (s.blared < 0) {
    s.blared = now;
  } else if (now - s.blared > KLAXON) {
    audio.play(SOUND.ALARM, undefined, -4);
    s.blared = now;
  }
  fr.dt = dt;
  fr.width = width;
  fr.height = height;
  fr.me = me;
  fr.others = others;
  fr.st = st;
  fr.bunker = bunker;
  fr.flashed = flashed;
  fr.unnamed = unnamed;
  fr.visible = visible;
  fr.eye = eye;
};

/** The rovers and the own seat, the listener, the radio, the flags and what the live steps did. */
export const ride = (s: Match, fr: Frame, now: number) => {
  const {
    predictor,
    ctl,
    audio,
    world,
    lists,
    parts: { radio },
  } = s;
  const { me, others, eye } = fr;
  // The rovers, and the own seat: at the wheel the camera chases the rover, beside it the view
  // stays in the rider's head, where his shots leave from.
  const rovers = predictor.rovers(now, s.acc / STEP);
  const seat = predictor.riding();
  const driving = seat?.seat === 0;
  s.since = seat && !s.seated ? now : s.since;
  s.seated = !!seat;
  if (driving) {
    s.wheel = seat.rover;
    ctl.pitch = arms.chasePitch(ctl.pitch, rovers[s.wheel]);
  }
  audio.listen(eye, ctl.yaw);
  // An ally's taunt, and the one of the enemy who fragged the own player, come over the radio,
  // the speaker's face on its screen, drawn at load.
  radio.frame(now, others, s.roster, s.colors, s.names);
  // The flags and the bases for the renderer and the lights, and the HUD that goes with them.
  const who = (id: number) => (id == s.you.id ? me : others.find(p => p.id == id));
  const landing = predictor.landing(now);
  // The landing's clock, which tells the bodies riding a barge before they are posed (gait/deck.ts).
  setLanding(landing, s.match?.assault?.lanes);
  // The leader on the first barge, for who crosses with him, and his words (assault/leader/crew.ts).
  const leader = s.crew?.frame(
    landing,
    s.match?.assault?.lanes,
    me,
    s.leader,
    teamRgb(s.you.team),
    eye,
  );
  const ctf = s.match && {
    leader,
    ...ctfOf(
      world,
      s.match,
      who,
      lists,
      s.rackSet,
      landing,
      overview.bare?.(),
      pointsOf(world.def.assault, s.match, s.team),
      predictor.lamps(now),
      s.weak,
      s.team,
    ),
  };
  // What the live steps did, once: the camera and the sounds read it, the inputs sent do not.
  const hit = predictor.events();
  s.thud = hit.ev & EV.LAND && bruise(hit.fall) ? now : s.thud;
  fr.rovers = rovers;
  fr.seat = seat;
  fr.driving = driving;
  fr.who = who;
  fr.ctf = ctf;
  fr.hit = hit;
};
