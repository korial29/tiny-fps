import { guardsKit } from '../../guards/kit';
import type { Vec3 } from '../../mesh';
import { sparking } from '../../beams/sparking';
import { buildOf } from '../../../shared/kit';
import { PHASE, armable } from '../../../shared/station';
import { lookMode } from '../../survival/look';
import { gather } from '../../render/lights';
import { STEPS } from '../../hud/loading';
import { hullHud, titleOf } from '../hudwire';
import { matchHud } from '../mission';
import { zombieOf } from '../../survival/crawler/kin';
import type { Frame, Match } from '../state';
import { overview } from './overview';

/**
 * The loading steps, then the scene on the canvas with what is drawn over it (the aim, the Hunter's
 * marks, the bot view's names). True when a loading step ends the frame here.
 */
export const draw = (s: Match, fr: Frame, now: number): boolean => {
  const {
    rd,
    progress,
    preview,
    world,
    predictor,
    hud,
    ctl,
    canvas,
    vision,
    hunt,
    botcam,
    team,
    parts: { tracer, beast, body, doors, melee, button, lamps, wrecks },
  } = s;
  const { me, pov, view, pitch, spy, visible, lens, ctf, third, shown, k, dt, st } = fr;
  const { width, height, car, rovers, others, driving } = fr;
  const held = predictor.gunning();
  const mount = (bodies: typeof visible) =>
    s.guns?.mount(bodies, s.match?.assault, s.you.id, held) ?? bodies;
  // A message for the title screen (no WebGL, a closed connection, a full room) ends the loading.
  if (s.msg && s.step < STEPS.length) {
    progress((s.step = STEPS.length));
  }
  // Loading: the portraits in a frame, the world in the next, each frame a step of the bar. The
  // first ones build the armour, seconds of it; the bar goes on on the compositor meanwhile.
  if (me && rd && s.step == 1 && s.colors.has(s.you.id)) {
    // Not before the pixel mode is on: drawn half a second ahead of its chunk, every face on the radio was in the
    // classic render, plain beside the match (2026-12-29).
    if (s.style.busy(now)) {
      return true;
    }
    // The radio's faces, never drawn in a frame of the match: one a frame, each read back once
    // the GPU has drawn it.
    if (s.parts.radio.step(me, others, s.roster, s.colors, rd)) {
      progress((s.step = 2));
    }
    return true;
  }
  if (me && rd) {
    // A new look's first picture and the haircut samples render one at a time between frames;
    // the selectors stay responsive while they warm up. Then the picture moves on in the frame.
    preview.frame(now, rd, me);
    // The character screen open in the match: its picture by this renderer, before the view too.
    s.recast?.paint(now, (into, c, shot) =>
      rd!.portrait(into, me, buildOf(c, world.def), s.colors.get(s.you.id) ?? '', c, shot),
    );
    if (s.step == 2) {
      progress((s.step = 3));
      return true;
    }
    // The palace's crowd (boss/crowd.ts), on the frame's own clock as drawn below.
    if (world.def.scenery === 'palace') {
      s.crowd(rd, melee.clock(now) / 1000);
    }
    const [glory, eyes] = [s.parts.glory(), s.parts.eyes()];
    // A glory kill's foe as his killer sees him (glory/, xeno/feast/eyes/).
    for (const [id, pose, curls, trophy] of glory?.pins() ?? []) {
      rd.pin?.(id, pose, curls, trophy);
    }
    for (const [id, pose, curls] of eyes?.pins() ?? []) {
      rd.pin?.(id, pose, curls);
    }
    const machine = (id: number) => others.some(q => q.id === id && q.dread);
    const bled = (at: Vec3, n: number, speed: number, dir: Vec3, foe: number, near?: number) =>
      machine(foe) ? sparking(tracer)(at, n) : tracer.gore(at, n, speed, dir, beast(foe), near);
    glory?.bleed(bled);
    // The xeno's prey, at its lens (xeno/feast/eyes/).
    eyes?.bleed(bled);
    // Asked before the frame: the one that ends the loading has drawn all that came (loads.ts).
    const busy = s.step < STEPS.length && s.loads.busy(now);
    // This machine measured (auto/), its frames under the match's own drawn next: none is seen.
    const measured = s.gauge?.turn(s.painted && !busy, () => ({
      ...{ rd, world, ctf, now: melee.clock(now) },
      gl: canvas.getContext('webgl2')!,
      colors: [...new Set(s.colors.values())],
    }));
    const loading = busy || (s.step < STEPS.length && !!(measured || s.gauge?.due()));
    // The animals fear the own player, on his feet, and no one else (fauna/).
    if (me.down || spy) {
      s.fauna?.nobody();
    } else {
      s.fauna?.near(me.x, me.y, me.z);
    }
    const painted = rd.frame(
      pov,
      view,
      pitch,
      // A bunker's gunners round their guns, their hands on the grips (assault/gunpost.ts).
      mount(spy ? visible.filter(p => p !== spy) : visible),
      s.colors,
      lens,
      [
        ...gather({ eye: pov, yaw: view, pitch, others: visible, t: now / 1000, ctf }),
        ...(world.def.station && lamps
          ? lamps(world.def.station, pov, st?.phase === PHASE.ARMED, now / 1000)
          : []),
        ...tracer.lights(),
        ...(s.stage?.lights() ?? guardsKit.specialLights?.() ?? []),
      ],
      third || vision.scoped ? undefined : body,
      ctf,
      tracer,
      shown,
      // Not while the camera is still in the head: it would see the inside of it.
      // In the xeno's eyes over its prey it is posed among them, for his struggle and his blood.
      k > 0.2 || spy || eyes?.led ? me && mount([me])[0] : undefined,
      (v, pieces) => {
        doors.draw(v, pov, dt);
        melee.draw(v, visible);
        // A button his side may no longer arm (the user, 2026-12-11: it serves once) is drawn
        // spent, its cap down and dim, the bunker's screen off its prompt, as while it recharges.
        button?.draw(
          v,
          pov,
          st && st.phase === PHASE.READY && !armable(st.used, s.you.team, lookMode())
            ? PHASE.COOL
            : (st?.phase ?? PHASE.READY),
          now / 1000,
          dt,
          st?.left,
        );
        wrecks.draw(v);
        // The landing's bunker guns, turned to their gunners (assault/gunpost.ts).
        // The own gun on his look as the camera has it, not a tick behind (play/frame/camera.ts).
        const own = me && held ? { ...me, yaw: ctl.yaw, pitch: ctl.pitch } : me;
        s.guns?.draw(v, pov, own ? [own, ...others] : others, s.match?.assault, pieces);
        // Its shell fire: the mark of the shell coming and the round's craters (assault/shells/).
        s.shells?.draw(v, pov, now);
        // The caves' scenes (caves/scene.ts).
        s.stage?.draw({ v, pieces, eye: pov, dt, tracer, others: visible });
        // A page's own pieces (the tactics demo's buildings, overview.ts).
        overview.draw?.(v);
      },
      { width, height, now: melee.clock(now), fury: !!me?.fury, amid: glory?.amid },
    );
    if (painted) {
      s.painted ||= !busy;
      s.displayed = predictor.viewTick(now);
    }
    if (s.step < STEPS.length && !(loading && s.step === STEPS.length - 1)) {
      progress((s.step = loading ? STEPS.length - 1 : STEPS.length));
    }
    hud.aim(
      s.targeting?.frame(
        car?.ship && (car.wreck || me.down || spy || s.match?.over) ? undefined : car,
        ctl,
        pov,
        canvas.width / canvas.height,
        rd.project,
        rovers,
        others,
        s.you.team,
        team,
      ),
    );
    hunt.frame(now, me, rd, others, pov, view, pitch, third, driving, s.you.team);
    botcam.draw(rd.project, id => s.names.get(id) ?? '?');
  }
  return false;
};

/** What the caves ask for when the pointer is not theirs yet. */
const TAKE = 'Click to play';

/** The HUD over the scene (the hull, the match, the name tags), the menus and their theme. */
export const overlay = (s: Match, fr: Frame, now: number) => {
  const { hud, world, rd, ctl, audio, overture, drawTags, bases } = s;
  const { me, seat, rovers, pov, car, eye, view, who, others, unnamed } = fr;
  // The caves show no menu before the first play (the user, 2026-12-29: straight into the game). When the browser has
  // not given the pointer with the click that led here (a reload), a line on the screen asks for one.
  const straight = !!world.def.caves && !s.started && !ctl.locked() && !s.msg && s.open && s.ready;
  hullHud(hud, world, me, seat, rovers, pov, rd);
  s.radioed?.(now / 1000, !!me?.down);
  matchHud(
    hud,
    world,
    s.match,
    me,
    rd,
    s.you,
    !!car?.ship,
    eye,
    view,
    bases,
    who,
    s.names,
    s.ended,
    fr.ctf?.points,
    straight ? TAKE : undefined,
  );
  // No name over the brood of the caves (the user, 2026-12-29: for the immersion).
  if (!world.def.caves) {
    drawTags(
      me,
      others,
      pov,
      rd,
      world,
      unnamed,
      me && s.parts.fx.outside ? zombieOf(me.id) : undefined,
    );
  }

  s.played ||= ctl.locked();
  // In the game for real: the pointer is the game's and the loading screen is done.
  if (s.played && s.step >= STEPS.length && overture?.live) {
    overture.stop();
    audio.hold(false);
  }
  s.started ||= s.played;
  // The menus' theme while the menu shows, the map's music in the game.
  audio.menu(!ctl.locked());
  hud.paused(s.started, !s.played);
  hud.title(
    straight ? '' : titleOf(s.msg, s.open, s.ready, ctl.locked(), s.started),
    world.def.name ?? '',
    world.def.tag,
    world.def.lore,
  );
};
