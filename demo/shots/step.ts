// One frame of a camera: its eye and look, the fighters, and the renderer's call.
import type { Pieces } from '../../src/client/render/store';
import { park } from '../../src/shared/rover/park';
import { cutFor } from '../shots-squad';
import { machineAt, machineTold } from '../shots-machine';
import { filmAt, raidOf } from '../shots-raid';
import { shellOf } from '../shots-shell';
import { dreadSeen } from '../shots-dread';
import { kazeSeen } from '../shots-kaze';
import { goddessAt, goddessTold } from '../shots-goddess';
import { gritAt, hangAt } from '../shots-hang';
import { evacDraw } from '../shots-evac';
import { fought, specialLit, specialTold } from '../shots-special';
import { landingAt, sceneAt } from '../shots-scenes';
import { gladiusOwn, gladiusSeen } from '../shots-gladius';
import { fightOn, fightRoll, fighting } from '../shots-gladius-motion';
import { guardHold } from '../shots-guard';
import { captainAt, ledAt, waveAt } from '../shots-wave';
import { jarlSeen } from '../shots-jarl';
import { poolsOf } from '../shots-lamps';
import { blinkAt, weakOf } from '../shots-weak';
import { duelOf } from '../shots-storm';
import { bargeSpot } from '../../src/shared/assault';
import { SLOTS } from '../../src/shared/assault/data';
import { CUTS } from '../../src/shared/constants/blade';
import { eyeHeight } from '../../src/shared/physics';
import { basis } from '../../src/client/mesh';
import type { Out } from '../../src/client/verts';
import type { Cam, Fly, Vec3 } from '../shots-types';
import type { PlayerState } from '../../src/shared/types';
import { ROLE } from '../../src/shared/kit';
import { bared, heldEye } from '../shots-held';
import { killerOf, victimShot } from '../shots-survival';
import { shaken } from '../shots-shelled';
import { cfg, w, h } from './config';
import { st, id, LEECH, turning } from './state';
import { boltFrame, climb } from '../shots-bolts';
import { rtsDraw } from './map';
import {
  played,
  world,
  squad,
  rd,
  guns,
  champion,
  pin,
  sparks,
  killcam,
  suffering,
  deathcam,
  colors,
  fauna,
} from './scene';
import { LEAD, landingOf, ticksOf } from './reset';
import { aboardShip, firstLanes as ledLanes, ledBy, seated } from './leader';
import { leech, riser } from './survival';
import { zapFrame } from './zap';
import { amid, gloryFrame, gloryScene } from './glory';
import { posed as fed } from './feast';
import { smiteFrame } from './smite';
import { advance, flying } from './advance';

/** The lanes' times on the round's first crossing (Fly.first). */
const firstLanes = () => world.def.assault!.barges.map(() => ({ start: LEAD, off: 0, was: 0 }));

export const step = (cam: Cam & Fly) => {
  st.now += 1000 * st.dt;
  const was = st.elapsed;
  st.elapsed += st.dt;
  smiteFrame(was);
  sparks?.update(st.dt);
  if (cam.then && st.me && was < cam.then[0] && st.elapsed >= cam.then[0]) {
    Object.assign(st.me, cam.then[1]);
  }
  for (const [t, kind, p] of cam.fx ?? []) {
    if (was < t && st.elapsed >= t) {
      if (kind === 'smoke') {
        st.tracer.smoke(p);
      } else {
        st.tracer.rockets.explode(p);
      }
    }
  }
  for (const [t, excite, wave] of cam.crowd ?? []) {
    if (was < t && st.elapsed >= t) {
      st.ola = wave ? st.now / 1000 : st.ola;
      // A tree from before has no setCrowd().
      (rd as Partial<typeof rd>).setCrowd?.(excite, st.ola);
    }
  }
  const shown = cam.machine
    ? machineAt(cam.machine, squad, world, st.elapsed)
    : cam.hang
      ? hangAt(cam.hang, squad, world, st.elapsed)
      : goddessAt(cam.goddess, squad, world, st.elapsed);
  const scene = sceneAt(cam, world, st.elapsed, st.dt);
  waveAt(cam.wave, squad, st.elapsed);
  if (cfg.lead) {
    captainAt(cam, squad[ledAt(cfg)], st.elapsed);
  }
  specialTold(cam, squad[ledAt(cfg)], st.elapsed, st.dt);
  const lands = landingAt(cam, st.elapsed);
  if (scene) {
    st.tracer.update(st.dt);
  }
  const followed = cam.goddess?.follow;
  let eye: Vec3;
  let look: number;
  let pitch: number;
  let fov: number;
  let hand: [number, number, number] = [0, 0, 0];
  let roll = 0;
  /** The look his own body is posed on, in first person (before `aim` turns the eye alone). */
  let posed: [number, number] = [0, 0];
  let outside = false;
  if ('orbit' in cam) {
    if (!st.me) {
      throw new Error('an orbit camera needs a role');
    }
    advance();
    st.drawn = fightOn(played, st.me, st.dt);
    const { away, deg, eye: up = 1, at = 1, zoom = 1, level, aside = 0 } = cam.orbit;
    const a = st.me.yaw + (deg * Math.PI) / 180;
    // `level`: at the played move's start height, not his feet's (which a vault lifts at once).
    const y = level && played ? played.at[1] : st.me.y;
    // `aside`: the camera and what it looks at moved that far to his right, the way kept.
    const [rx, rz] = [Math.cos(st.me.yaw) * aside, -Math.sin(st.me.yaw) * aside];
    eye = [st.me.x + rx - Math.sin(a) * away, y + up, st.me.z + rz - Math.cos(a) * away];
    look = a + Math.PI;
    // The camera at `eye` metres looks up or down to `at` metres over his feet.
    pitch = Math.atan2(at - up, away);
    fov = cam.orbit.fov / zoom;
  } else if ('fp' in cam) {
    if (!st.me) {
      throw new Error('a first-person camera needs a role');
    }
    advance();
    if (!st.own) {
      throw new Error('reset() makes his body');
    }
    // Manning a bunker's gun (Fly.gun): his body round it, his eye behind its slot.
    const manned = cam.gun?.man && guns ? cam.gun : undefined;
    if (manned) {
      guns!.seat(st.me, manned);
    }
    st.drawn = fightOn(played, st.me, st.dt);
    st.own.update(
      manned ? guns!.drawn(st.me, manned) : st.drawn,
      st.dt,
      st.feel.kick,
      w / h,
      cfg.duel?.lock && st.foe,
    );
    eye = [st.me.x, st.me.y + eyeHeight(st.me), st.me.z];
    if (cam.fp.turn) {
      turning();
    }
    look = st.me.yaw + st.turnedYaw;
    pitch = cam.fp.pitch + st.turnedPitch;
    if (manned) {
      [eye, look, pitch] = guns!.eye(manned);
    }
    fov = cam.fp.fov;
    // The gun's kick as he fires, as play/frame/camera.ts adds it.
    const jolt = manned && guns!.kick(manned, st.me.id);
    if (jolt) {
      eye = [eye[0] + Math.cos(look) * jolt.x, eye[1] + jolt.y, eye[2] - Math.sin(look) * jolt.x];
      [roll, fov] = [jolt.roll, fov + jolt.fov];
    }
    // The hands' inertia as a match draws it (Effects.hand), unless turned off for a still reference.
    if (cam.fp.sway !== false) {
      st.sway.update(st.dt, look, pitch);
    }
    // With the feel on, the hands are its own (its sway, and a bump's dip).
    hand = cam.fp.feel ? st.feel.hand : st.sway.hand;
    if (cam.fp.feel) {
      // The camera's feel as a match runs it (play/frame/feel.ts), and the jolt net.ts gives the
      // own player at a tackle's beat: a stumble that starts (a bump's is the feel's own).
      if (st.me.stun > st.stunned && !st.me.bump) {
        st.feel.jolt();
      }
      st.stunned = st.me.stun;
      st.feel.update(st.drawn, 0, st.dt, undefined, st.own.phase, [look, pitch]);
      eye[1] += st.feel.dy;
      [look, pitch, roll] = [look + st.feel.yaw, pitch + st.feel.pitch, st.feel.roll];
      fov += st.feel.fov;
    }
    if (cam.fp.bolts) {
      pitch += climb;
      // Through the scope no weapon is drawn: from under the look (combat/events.ts UNDER).
      const [m, ax] = [cam.fp.bare ? [0, -0.12, 2] : st.own.muzzle(), basis(look, pitch)];
      const from = eye.map((v, i) => v + ax[0][i] * m[0] + ax[1][i] * m[1] + ax[2][i] * m[2]);
      boltFrame(st.tracer, st.feel, st.me, from as Vec3, pitch, st.dt, !cam.fp.bare);
    }
    if (cam.fp.cuts) {
      // The view goes with the own katana's cut as a match has it (play/frame/camera.ts). A ref from
      // before has no tilt().
      const own = st.own as typeof st.own & { tilt?: () => number };
      [look, roll] = [look + own.spun(), roll + (own.tilt?.() ?? 0)];
      const { cut = 0, swing = 0 } = st.me;
      const at = CUTS[cut].ticks - CUTS[cut].strike;
      if (st.swung > at && swing <= at && swing) {
        st.feel.cut(cut);
      }
      st.swung = swing;
    }
    roll += fightRoll();
    // The eye turned alone: the body is drawn at the look plus `hand`, so it takes the turn back.
    const [ay, ap] = (cam.fp.aim ?? [0, 0]).map(d => (d * Math.PI) / 180);
    posed = [look, pitch];
    [look, pitch, hand] = [look + ay, pitch + ap, [hand[0] - ay, hand[1] - ap, hand[2]]];
  } else if ('victim' in cam) {
    // The victim's screen as a match draws it (play/frame/camera.ts): out of his eyes to the kill
    // camera while the crawler or the xeno on him (cfg.latch, cfg.feast) kills him.
    if (!st.me || !st.own) {
      throw new Error('a victim camera needs a role');
    }
    advance();
    leech();
    st.own.update(st.me, st.dt, 0, w / h);
    const head: Vec3 = [st.me.x, st.me.y + eyeHeight(st.me), st.me.z];
    const shot = victimShot?.(
      st.me,
      killerOf?.(st.me, leech(), q => q === LEECH),
    );
    const kill =
      deathcam?.frame(st.me, leech(), rd, st.dt) ??
      killcam.frame(shot?.pair, shot?.yaw ?? st.me.yaw, head, st.dt);
    const swing = Math.atan2(Math.sin(kill.yaw - st.me.yaw), Math.cos(kill.yaw - st.me.yaw));
    [eye, look, pitch, fov] = [
      kill.at,
      st.me.yaw + swing * kill.k,
      kill.pitch * kill.k,
      cam.victim.fov,
    ];
    outside = kill.k > 0.2;
  } else if ('glory' in cam && 'victim' in cam.glory) {
    // The victim's own screen: his kill camera from the lock on (play/frame/camera.ts).
    gloryScene();
    const { me, foe } = st as { me: PlayerState; foe: PlayerState };
    const eye0: Vec3 = [foe.x, foe.y + eyeHeight(foe), foe.z];
    const shot = suffering?.(
      foe,
      killerOf?.(foe, [me], () => false),
      st.dt,
    );
    const kill = killcam.frame(shot?.pair, shot?.yaw ?? me.yaw, eye0, st.dt);
    const swing = Math.atan2(Math.sin(kill.yaw - foe.yaw), Math.cos(kill.yaw - foe.yaw));
    eye = kill.at;
    [look, pitch, fov] = [foe.yaw + swing * kill.k, kill.pitch * kill.k, cam.glory.fov];
    outside = true;
  } else if ('glory' in cam && 'eye' in cam.glory) {
    gloryScene();
    const { me, foe } = st as { me: PlayerState; foe: PlayerState };
    const [c, n] = [Math.cos(me.yaw), Math.sin(me.yaw)];
    const put = ([s, a, u]: Vec3): Vec3 => [
      foe.x + c * s - n * a,
      foe.y + u,
      foe.z - n * s - c * a,
    ];
    eye = put(cam.glory.eye!);
    const d = put(cam.glory.at!).map((v, i) => v - eye[i]);
    [look, pitch] = [Math.atan2(-d[0], -d[2]), Math.atan2(d[1], Math.hypot(d[0], d[2]))];
    fov = cam.glory.fov;
    outside = true;
  } else if ('glory' in cam) {
    ({ eye, look, pitch, roll, fov } = gloryFrame(cam.glory.fov));
    const { side } = cam.glory as { side?: [number, number] };
    if (side && st.me && st.foe) {
      const { yaw } = st.me;
      eye = [
        st.foe.x + Math.cos(yaw) * side[0],
        st.foe.y + side[1],
        st.foe.z - Math.sin(yaw) * side[0],
      ];
      [look, pitch, roll, fov] = [
        yaw + Math.PI / 2,
        Math.atan2(0.7 - side[1], side[0]),
        0,
        cam.glory.fov,
      ];
      outside = true;
    }
  } else if ('held' in cam) {
    if (!st.me || !st.own || !st.fight?.others[0]) {
      throw new Error('a held camera needs a move that grabs');
    }
    advance();
    const [red] = st.fight.others;
    const { role: worn } = st.fight;
    st.own.wear(0, undefined, worn === ROLE.NINJA, worn === ROLE.XENO, worn === ROLE.HUNTER);
    [eye, look, pitch, roll] = heldEye(red, st.me, st.dt);
    st.own.update(bared(red), st.dt, 0, w / h);
    fov = cam.held.fov;
  } else if ('eye' in cam) {
    if (cam.gun?.man && st.me && guns) {
      guns.seat(st.me, cam.gun);
    }
    // Aboard a barge (Fly.ride): the eye goes with its slot, `eye` and `at` as at its round tick.
    const rode = cam.ride ? landingOf(cam) : undefined;
    const deck = rode !== undefined && world.def.assault;
    const on = deck && bargeSpot(deck.barges[cam.ride![0]], cam.ride![1], ticksOf(cam, rode!));
    const by =
      on && cam.landing !== undefined
        ? (() => {
            const was = bargeSpot(
              deck.barges[cam.ride![0]],
              cam.ride![1],
              ticksOf(cam, cam.landing),
            );
            return [on.x - was.x, on.y - was.y, on.z - was.z];
          })()
        : cam.machine?.follow
          ? [shown[0].x - cam.machine.at[0], 0, shown[0].z - cam.machine.at[2]]
          : cam.hang?.follow
            ? [shown[0].x, shown[0].y, shown[0].z]
            : followed
              ? [
                  shown[0].x - cam.goddess!.at[0],
                  // Aloft she is 5 m over the floor.
                  followed === 2 ? shown[0].y - cam.goddess!.at[1] - 5 : 0,
                  shown[0].z - cam.goddess!.at[2],
                ]
              : (lands?.by ?? [0, 0, 0]);
    const near = cam.fauna?.me;
    if (near && st.elapsed >= near[0]) {
      fauna?.near(...near[1]);
    } else {
      fauna?.nobody();
    }
    const beast = cam.fauna?.see && fauna?.at(...cam.fauna.see);
    const [from, to] = beast
      ? [beast.map((v, i) => v + (cam.fauna!.off?.[i] ?? 1)), beast]
      : cam.leader && cam.landing !== undefined
        ? aboardShip(cam.leader, landingOf(cam)!, cam.eye, cam.at)
        : [cam.eye, cam.at];
    eye = [from[0] + by[0], from[1] + by[1], from[2] + by[2]];
    const [dx, dy, dz] = [to[0] + by[0] - eye[0], to[1] + by[1] - eye[1], to[2] + by[2] - eye[2]];
    look = Math.atan2(-dx, -dz);
    pitch = Math.atan2(dy, Math.hypot(dx, dz));
    fov = cam.fov;
    if (on && cam.first) {
      const [up, nod, lean] = shaken(world, rode!, st.dt, firstLanes(), on);
      [eye[1], pitch, roll] = [eye[1] + up, pitch + nod, lean];
    }
    const own = (cam.scene?.own && scene?.view) || filmAt(cam.raid, st.elapsed);
    if (own) {
      [eye, look, pitch, roll, fov] = [own.at, own.yaw, own.pitch, own.roll, 70 + own.fov];
    } else if (cam.scene?.own && scene) {
      fov += scene.gaze(eye, look, pitch);
    }
    if (cam.drift) {
      const [x, y, z, deg] = cam.drift.map(v => v * st.elapsed);
      eye = [eye[0] + x, eye[1] + y, eye[2] + z];
      look += (deg * Math.PI) / 180;
    }
    if (cam.turn) {
      turning();
      [look, pitch] = [look + st.turnedYaw, pitch + st.turnedPitch];
    }
  } else {
    throw new Error('a portrait is drawn by render()');
  }
  const seized = 'held' in cam;
  const first =
    seized || 'fp' in cam || ('glory' in cam && !outside) || ('victim' in cam && !outside);
  if (cfg.zap && st.me) {
    // The own muzzle as the match has it (combat/events.ts muzzleOf()): from the camera's space in
    // first person; the drawn runner's gun's tip in third (the last frame's, as a match reads it).
    let a: Vec3 = [st.me.x, st.me.y + eyeHeight(st.me), st.me.z];
    if (first && st.own) {
      // On the look his body is posed on, not the eye turned alone (`aim`).
      const [r, u, f] = basis(...posed);
      const m = st.own.muzzle();
      a = [0, 1, 2].map(i => eye[i] + r[i] * m[0] + u[i] * m[1] + f[i] * m[2]) as Vec3;
    } else {
      const d = rd.muzzle(id);
      a = d ? [st.me.x + d[0], st.me.y + d[1], st.me.z + d[2]] : a;
    }
    zapFrame(a, first);
  }
  // A vision on this camera's frames, off on the others' (a tree from before has no `see`: none).
  rd.vision(cam.see === 'xeno');
  rd.hunterVision(typeof cam.see === 'number' ? cam.see : 0, st.foe ? [st.foe] : []);
  // Each frame: the runner is made on the first one drawn. A tree from before has no pin().
  const pole = guardHold(cfg);
  const sword = gladiusSeen(cfg, cam, !!world.def.armor, 'orbit' in cam ? cam.orbit.away : 3);
  const laid = pin ?? sword?.pose ?? pole?.pose ?? jarlSeen(id, cam.jarl);
  // A boss under a glory kill is told his fight by it (glory.ts): neither is unmade here.
  if (!cam.machine && cfg.glory?.boss !== 'dread') {
    dreadSeen(id, cam.dread, st.me && [st.me.x, st.me.y, st.me.z]);
  }
  if (!cam.goddess && cfg.glory?.boss !== 'kaze') {
    kazeSeen(id, cam.kaze, cam.shrine);
  }
  if (laid) {
    (rd as Partial<typeof rd>).pin?.(id, laid, sword?.curls ?? pole?.curls);
  }
  // The fighters aboard a barge (Fly.riders): on its slots at the camera's round tick, its speed theirs.
  const lanes = world.def.assault?.barges;
  if (cam.riders !== undefined && lanes && cam.landing !== undefined) {
    const lane = lanes[cam.riders];
    const yaw = Math.atan2(-(lane.to[0] - lane.from[0]), -(lane.to[2] - lane.from[2]));
    squad.forEach((p, i) => {
      if (i < SLOTS.length) {
        Object.assign(p, bargeSpot(lane, i, ticksOf(cam, landingOf(cam)!)), { yaw, ground: true });
      }
    });
  }
  if (cam.leader && cam.landing !== undefined) {
    seated(cam.leader, landingOf(cam)!, squad);
  }
  // The overhead view's cut-away round the fighters (Fly.cut): none on a camera without one.
  cutFor(squad, 'at' in cam ? cam.at : eye, cam.cut);
  // A bunker gun's burst (Fly.gun.play): its flashes and bolts.
  const burst = cam.gun?.play && guns && st.me ? cam.gun : undefined;
  if (burst) {
    guns!.kick(burst, st.me!.id);
    guns!.fire(st.tracer, burst, st.me!);
  }
  const bolts = 'fp' in cam && !!cam.fp.bolts;
  // The Jarl's fight (Fly.raid), told before he is drawn.
  const told =
    raidOf(cam.raid, squad, st.now, st.elapsed) ??
    machineTold(cam.machine) ??
    goddessTold(cam.goddess);
  rd.frame(
    eye,
    look,
    pitch,
    [
      ...shown,
      ...(st.me && (!first || seized) && !('glory' in cam && 'side' in cam.glory)
        ? [cam.gun?.man && guns ? guns.drawn(st.me, cam.gun) : fighting() ? st.drawn! : st.me]
        : []),
      ...(st.foe ? [st.foe] : []),
      ...((!seized && st.fight?.others) || []),
      ...leech(),
      ...riser(),
      ...(scene?.self ? [scene.self] : []),
    ],
    colors,
    { fov: fov - 70, roll, lines: 0, hand, plain: !!cam.raid?.film } as never,
    cfg.zap || cfg.glory || burst || scene || bolts
      ? [...(scene?.lights ?? []), ...st.tracer.lights()]
      : [...specialLit(cam)],
    first && !('fp' in cam && cam.fp.bare)
      ? st.own && gladiusOwn(cfg, st.own, cam, !!world.def.armor, eye, ...posed)
      : undefined,
    // The landing's barges at the camera's round tick (Fly.landing): none without it.
    // And who holds its bunkers (Fly.holder): no banner without it.
    // And the Dictator's storm (Fly.storm), or his shell (Fly.shell); or the Jarl's fight.
    cam.landing === undefined &&
      cam.holder === undefined &&
      !cam.storm &&
      !cam.shell &&
      !cam.lamps &&
      !cam.weak &&
      !cam.racks &&
      !cam.duel &&
      cam.scene?.kind !== 'threat' &&
      cam.scene?.kind !== 'escape' &&
      !lands &&
      !told
      ? undefined
      : {
          bases: [],
          flags: [],
          landing: landingOf(cam),
          ...(cam.first && {
            lanes: firstLanes(),
          }),
          ...(cam.leader && { leader: ledBy(cam.leader), lanes: ledLanes(landingOf(cam)!) }),
          holder: cam.holder,
          rackSet: cam.racks,
          caves: scene?.wire ?? lands?.wire ?? (cam.duel && fought),
          pools: poolsOf(cam.lamps, world.def.fort?.start ?? [0, 0, 0], st.elapsed),
          weak: cam.weak && weakOf(cam.weak, st.elapsed, world.def),
          duel: (told ??
            shellOf(cam.shell, squad, st.now, st.elapsed) ??
            duelOf(cam.storm, squad, st.now, st.elapsed)) as never,
        },
    cam.fly && st.me
      ? (flying(cam.fly) as never)
      : cfg.zap || cfg.glory || burst || scene || bolts
        ? st.tracer
        : sparks,
    cfg.park ? park(world) : undefined,
    'glory' in cam && first ? fed() : undefined,
    cam.gun && guns
      ? (gun => (v: Out, pieces: Pieces) => {
          guns!.more(gun, () => eye, st.me)(v, pieces);
          st.shotEye = eye;
          rtsDraw?.(v);
        })(cam.gun)
      : ((first ? undefined : sword?.draw) ??
          scene?.draw(eye) ??
          evacDraw(cam, st.elapsed) ??
          gritAt(cam.hang, squad, st.dt, eye) ??
          (rtsDraw && ((v: Out) => ((st.shotEye = eye), rtsDraw!(v))))),
    {
      width: w,
      height: h,
      now: blinkAt(cam.weak, st.now, !!world.def.caves),
      ...(first && 'glory' in cam && { amid: amid() }),
    },
  );
  if (champion && st.foe) {
    champion.frame(st.me, st.foe, eye);
  }
};
