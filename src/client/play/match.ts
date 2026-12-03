import { DAZE_TICKS, EXEC, HP_MAX, LOCK_WIN } from '../../shared/constants';
import { SMOKE_R } from '../../shared/ninja/constants';
import { sabering } from '../../shared/gun';
import { XENOS } from '../../shared/survival';
import { createRot } from '../survival/rot';
import { isNeutral, looked } from '../survival/look';
import { basis, dot, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { mapOf } from '../../shared/maps';
import { bruise, eyeHeight } from '../../shared/physics';
import { encodeInput } from '../../shared/protocol';
import type { ClientText } from '../../shared/protocol';
import { EV, FLAG } from '../../shared/types';
import type { Choice, PlayerInfo, SocketLike, Snapshot } from '../../shared/types';
import { buildOf } from '../../shared/kit';
import { AIRS, SONGS, SOUND } from '../sfx';
import { PHASE, inside } from '../../shared/station';
import { build } from '../../shared/world';
import { createAudio, savedMute, toggleMute } from '../audio';
import { chasePitch } from '../chase';
import { sees } from '../killcam';
import { sight } from '../combat';
import { createHud } from '../hud';
import type { Summary } from '../hud';
import { createWatch } from '../watch';
import { createInput, WEAPON } from '../input';
import { createPredictor } from '../predict';
import { gather } from '../lights';
import { createPacing } from '../pacing';
import { lamps } from '../lamps';
import type { RackSet } from '../props';
import { BARE, createRenderer } from '../render';
import { STEPS } from '../loading';
import { createLobby } from '../lobby';
import type { Overture } from '../overture/overture';
import type { Lobby } from '../lobby';
import type { createTargeting } from '../targeting';
import { targetingPhysics } from '../targeting-physics';
import type { Renderer } from '../render';
import { SHELL } from './shell';
import { createHunter } from './hunter';
import { hullHud, rideHud, titleOf } from './hudwire';
import { ctfOf } from './ctf';
import { createMind } from './mind';
import { matchHud } from './mission';
import { createNet } from './net';
import { createParts } from './parts';
import { createTags } from './tags';
import { createVision } from './vision';
import { createPreview } from './preview';
import { MAX_STEPS, SCOPE_FOV, STEP } from './constants';

/**
 * The game on one map, talking through `ws`: the scene, the HUD, the input, the sound. `progress`
 * hears each step of STEPS (loading.ts) as it starts, then STEPS.length once the first frame is drawn.
 */
/** Milliseconds between two sounds of the station's klaxon while a strike counts down, in it. */
const KLAXON = 1500;

export const play = (
  container: HTMLElement,
  key: string,
  ws: SocketLike,
  quit = () => {},
  progress: (step: number) => void = () => {},
  period?: number,
  cast = false,
  voices = true,
  look = BARE,
  overture?: Overture,
): { destroy(): void; setRole(role: number): void } => {
  const wrap = document.createElement('div');
  const root = wrap.attachShadow({ mode: 'open' });
  root.innerHTML = SHELL;
  container.append(wrap);
  const canvas = root.querySelector('canvas')!;
  const count = root.querySelector('p')!;
  const screen = root.querySelector('div')!;
  // The title screen's button is a click on the canvas: the pointer lock and the sound start there.
  const hud = createHud(
    screen,
    () => canvas.click(),
    () => {
      document.exitPointerLock?.();
      quit();
    },
    // After the character screen, the pause menu's Character opens that screen again (the user,
    // 2026-11-25), over the paused game, on what the player wears.
    cast
      ? () => {
          recast?.destroy();
          recast = createLobby(screen, world.def, pick, worn);
        }
      : undefined,
  );
  /** The character screen while it is open in the match. */
  let recast: Lobby | undefined;
  /**
   * The player has been in the game: Escape then opens the pause menu. Coming from the character
   * screen he has picked already: the title screen is the pause menu, its first button Play.
   */
  let started = cast;
  let played = false;

  const world = build(looked(mapOf(key)));
  let targeting: ReturnType<typeof createTargeting> | undefined;
  if (world.def.rovers?.length || world.def.ships?.length) {
    import('../targeting')
      .then(({ createTargeting }) => (targeting = createTargeting(screen, world, targetingPhysics)))
      .catch(() => {});
  }
  const predictor = createPredictor(world);
  const audio = createAudio(
    undefined,
    voices ? undefined : [],
    SONGS[key],
    voices ? undefined : [],
    undefined,
    AIRS[key],
  );
  audio.mute(savedMute());
  // The theme is the overture's until the player is in the game: one theme, not two out of step.
  audio.hold(!!overture?.live);
  hud.mute(audio.muted);
  hud.frags(0);
  hud.visor(!!world.def.helmets);
  let defaultWeapon: number = WEAPON.GUN;
  const ctl = createInput(canvas, () => {
    hud.mute(toggleMute(audio));
    overture?.mute(audio.muted);
  });
  // Any gesture lets the sound start: a click or a key in the menu starts its theme, and so does
  // the click that takes the pointer lock.
  for (const e of ['pointerdown', 'keydown', 'click']) {
    wrap.addEventListener(e, () => audio.unlock());
  }
  // The lock taken on Start (tinyFps()) passes to the canvas: the game starts without the menu.
  // The sound too, on the page's activation by that click (where the browser accepts it).
  if (document.pointerLockElement == container) {
    Promise.resolve(canvas.requestPointerLock()).catch(() => {});
    audio.unlock();
  }
  const {
    fx,
    announcer,
    beast,
    hunter,
    foley,
    body,
    crawl,
    chase,
    killcam,
    tracer,
    balls,
    doors,
    button,
    combat,
    melee,
    taunts,
    gloryfx,
    radio,
    wrecks,
  } = createParts({
    world,
    audio,
    hud,
    ctl,
    roster: () => roster,
    muzzle: id => rd?.muzzle(id),
  });
  /** The own last glory kill's victim, and until when (performance.now()) the kill camera stays on him. */
  let kill = { who: -1, until: 0 };
  /** The killers of executions seen under way, and whether with the fists (no katana in hand): its kill is heard so. */
  const fisted = new Map<number, boolean>();
  let rd: Renderer | undefined;
  try {
    rd = createRenderer(canvas, world, look);
  } catch {
    // No WebGL2: stay connected, say so on the title screen.
  }
  const bases = world.def.teams.map(t => t.base);
  const racks = world.def.teams.map(t => t.rack);
  const blades = world.def.teams.map(t => t.blade);
  const rails = world.def.teams.map(t => t.rail);
  const rifles = world.def.teams.map(t => t.rifle);
  const flaks = world.def.teams.map(t => t.flak);
  const lists = { bases, racks, blades, rails, rifles, flaks };
  let roster: PlayerInfo[] = [];
  /** What the own player picked, as last told or answered: drawn at once, and sent to the host, whose roster dresses everyone. */
  let picked: Choice & { body: number } = { body: 0 };
  /** What he wears, the parts he never picked as his id gives them: what the character screen opens on. */
  let worn: Choice & { body: number } = picked;
  /** The own class's health at most (Kit.hp), for the face. */
  let hpMax = HP_MAX;
  /** Which weapons the own class sees on the racks: the xenomorph none, the Hunter his own. */
  let rackSet: RackSet = 'gear';
  const pick = (c: Choice & { body: number }) => {
    picked = c;
    ws.send(JSON.stringify({ t: 'body', ...c } satisfies ClientText));
  };
  /** The own player's id and team, from the roster. */
  let you = { id: -1, team: 0 };
  /** The latest snapshot, for the flags and the match; the one before it tells what just happened. */
  let match: Snapshot | undefined;
  /** The balls of the last snapshot, by shooter and id. */
  let seen = new Set<number>();
  /** The result of the match that has just ended, while its end screen shows. */
  let ended: Summary | undefined;
  let colors = new Map<number, string>();
  let names = new Map<number, string>();
  let teams = new Map<number, number>();
  const {
    tags,
    label,
    frame: drawTags,
  } = createTags(
    screen,
    () => names,
    () => colors,
  );
  const team = (id: number) => teams.get(id);
  /** Survival: a fallen xenomorph's body goes after a while. */
  const rot = createRot();
  /** The bot view (watch.ts): B looks through a bot's eyes, the next one, then the own again. */
  const botcam = createWatch(screen);
  const onKey = (e: KeyboardEvent) => {
    if (e.code == 'KeyB' && !e.repeat && open) {
      const id = botcam.next(roster.filter(p => p.bot).map(p => p.id));
      ws.send(JSON.stringify({ t: 'watch', id } satisfies ClientText));
    }
  };
  document.addEventListener('keydown', onKey);
  let open = false;
  /** Shown on the title screen instead of "Click to play": a closed connection, a full room, no WebGL. */
  let msg = rd ? '' : 'WebGL2 is not available';
  /** The own player is known, and the look angles start from where the host spawned it. */
  let ready = false;
  /** The face in the HUD: its mind, the own player as last framed, and how long the trigger has been held. */
  /** When the own player last landed hard enough to hurt (ms): that hurt comes from no foe. */
  let thud = -Infinity;
  const mind = createMind(hud);
  /** The others as last framed (a foe put down shows between two frames), and the own team has just captured. */
  let won = false;
  /** The rover last driven (its index), whether the own player is seated, and since when (ms). */
  let [wheel, seated, since] = [-1, false, 0];
  const pacing = createPacing(period);
  let last: number | undefined;
  let rendered: number | undefined;
  /** The menu's pictures (preview.ts). */
  const preview = createPreview({
    world,
    hud,
    ctl,
    rd,
    pick,
    picked: () => picked,
    colors: () => colors,
    youId: () => you.id,
  });
  /** The Hunter's shoulder cannon lock (hunter.ts). */
  const hunt = createHunter({ world, audio, hud, ctl, combat, team });
  /** The Hunter's visions and scope (vision.ts). */
  const vision = createVision({ audio, hud, ctl, team, beast, hunter });
  /** When the station's klaxon last sounded: again every KLAXON ms in it while a strike counts down. */
  let blared = -1;
  let displayed: number | undefined;
  let acc = 0;
  let raf = 0;
  let dead = false;
  /** The loading step under way (STEPS): the map is built, the room is being joined. */
  let step = 1;
  progress(step);

  ws.onopen = () => (open = true);
  ws.onclose = () => {
    open = false;
    msg ||= 'Connection closed';
  };
  ws.onmessage = createNet(
    {
      get seen() {
        return seen;
      },
      set seen(v) {
        seen = v;
      },
      get you() {
        return you;
      },
      set you(v) {
        you = v;
      },
      get roster() {
        return roster;
      },
      set roster(v) {
        roster = v;
      },
      get match() {
        return match;
      },
      set match(v) {
        match = v;
      },
      get colors() {
        return colors;
      },
      set colors(v) {
        colors = v;
      },
      get names() {
        return names;
      },
      set names(v) {
        names = v;
      },
      get teams() {
        return teams;
      },
      set teams(v) {
        teams = v;
      },
      get picked() {
        return picked;
      },
      set picked(v) {
        picked = v;
      },
      get worn() {
        return worn;
      },
      set worn(v) {
        worn = v;
      },
      get rackSet() {
        return rackSet;
      },
      set rackSet(v) {
        rackSet = v;
      },
      get hpMax() {
        return hpMax;
      },
      set hpMax(v) {
        hpMax = v;
      },
      get defaultWeapon() {
        return defaultWeapon;
      },
      set defaultWeapon(v) {
        defaultWeapon = v;
      },
      get kill() {
        return kill;
      },
      set kill(v) {
        kill = v;
      },
      get ended() {
        return ended;
      },
      set ended(v) {
        ended = v;
      },
      get msg() {
        return msg;
      },
      set msg(v) {
        msg = v;
      },
      get won() {
        return won;
      },
      set won(v) {
        won = v;
      },
    },
    {
      world,
      rd,
      predictor,
      audio,
      body,
      balls,
      fx,
      doors,
      hud,
      ctl,
      tracer,
      announcer,
      taunts,
      botcam,
      fisted,
      tags,
      label,
      count,
      beast,
    },
  );

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    acc = Math.min(acc + (now - (last ?? now)) / 1000, MAX_STEPS * STEP);
    last = now;

    if (!ready) {
      const me = predictor.me(0);
      if (me) {
        // Inputs carry the yaw: start from the spawn's, or the first one would turn the player.
        [ctl.yaw, ctl.pitch, ready] = [me.yaw, me.pitch, true];
      }
      acc = 0;
    }
    for (; ready && acc >= STEP; acc -= STEP) {
      const was = predictor.me(1);
      ctl.pilot = predictor.piloting();
      const input = predictor.step(
        { keys: ctl.take(), yaw: ctl.yaw, pitch: ctl.pitch },
        now,
        displayed,
      );
      const next = predictor.me(1);
      combat.step(was, next);
      ctl.track(was, next);
      if (open) {
        ws.send(encodeInput(input));
      }
    }

    if (!pacing.draw(now, !!rd && step === STEPS.length && ctl.locked() && !msg)) {
      return;
    }
    const dt = Math.min((now - (rendered ?? now)) / 1000, 0.1);
    rendered = now;
    // Read the canvas box before the HUD writes invalidate layout.
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    ctl.pilot = predictor.piloting();
    const me = predictor.view(acc / STEP, { keys: ctl.peek(), yaw: ctl.yaw, pitch: ctl.pitch });
    const others = predictor.others(now);
    // The station's strike disintegrated the other team: who of it lies down is not drawn. The
    // bunker's flash kills them where they stand: they lie as any dead.
    const st = match?.station;
    const bunker = world.def.station?.kind === 'bunker';
    const flashed = (id: number) => st?.phase === PHASE.STRUCK && team(id) != st.team;
    const struck = st?.phase === PHASE.STRUCK && !bunker;
    // In survival a fallen xenomorph's body goes XENO_ROT after it fell, its name at once.
    const horde = isNeutral();
    const xeno = (id: number) => team(id) === XENOS;
    if (horde) {
      rot.see(others, now, xeno);
    }
    const rotten = (id: number) => horde && rot.gone(id, now);
    const gone = (id: number) => (struck && flashed(id)) || rotten(id);
    const unnamed = (id: number) => gone(id) || (horde && xeno(id));
    const visible = struck || horde ? others.filter(p => !(p.down && gone(p.id))) : others;
    const eye: [number, number, number] = me ? [me.x, me.y + eyeHeight(me), me.z] : [0, 0, 0];
    const { station } = world.def;
    // The arming's beat sounds it first (beats.ts): the repeats start KLAXON after.
    if (st?.phase !== PHASE.ARMED || !station || !inside(station, ...eye)) {
      blared = -1;
    } else if (blared < 0) {
      blared = now;
    } else if (now - blared > KLAXON) {
      audio.play(SOUND.ALARM, undefined, -4);
      blared = now;
    }
    // The rovers, and the own seat: at the wheel the camera chases the rover, beside it the view
    // stays in the rider's head, where his shots leave from.
    const rovers = predictor.rovers(now, acc / STEP);
    const seat = predictor.riding();
    const driving = seat?.seat === 0;
    since = seat && !seated ? now : since;
    seated = !!seat;
    if (driving) {
      wheel = seat.rover;
      ctl.pitch = chasePitch(ctl.pitch, rovers[wheel]);
    }
    audio.listen(eye, ctl.yaw);
    // An ally's taunt, and the one of the enemy who fragged the own player, come over the radio,
    // the speaker's face on its screen; drawn before the frame, which then takes the canvas back.
    radio.frame(now, others, roster, colors, names, rd);
    // The flags and the bases for the renderer and the lights, and the HUD that goes with them.
    const who = (id: number) => (id == you.id ? me : others.find(p => p.id == id));
    const ctf = match && ctfOf(world, match, who, lists, rackSet);
    // What the live steps did, once: the camera and the sounds read it, the inputs sent do not.
    const hit = predictor.events();
    thud = hit.ev & EV.LAND && bruise(hit.fall) ? now : thud;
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
    const carrying = !!match?.flags.some(f => f.state === FLAG.CARRIED && f.by == you.id);
    const car = driving ? rovers[wheel] : undefined;
    // Anyone but the xenomorph sees the foes weak enough for an execution flash, the katana's or
    // the fists' (the user, 2026-11-17).
    rd?.edge(!!me && !ctl.beast && !me.down);
    // E on a foe close and ahead (weak enough for an execution): the host tries the glory kill before a seat.
    rideHud(hud, ctl, world, me, others, seat, rovers, car, carrying, now, since, you.team, team);
    mind.frame(now, dt, me, others, thud, carrying, hpMax, won, you.team, ctl.yaw, ctl.keys, team);
    if (me) {
      won = false;
    }
    // A saber lock: the gauge of the tug of war, the own presses against the foe's.
    // Not a glory kill's: nobody pushes there.
    const foe = me && sabering(me) && me.wield ? who(me.foe ?? -1) : undefined;
    hud.duel(foe ? ((me!.pushes ?? 0) - (foe.pushes ?? 0)) / LOCK_WIN : undefined);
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
    // The camera moves for the eye only: the inputs keep sending the real height and angles. A
    // cut's twist turns the drawn view a little with the body.
    const cam: [number, number, number] = [eye[0], eye[1] + fx.dy, eye[2]];
    // At the wheel the camera leaves the head for the chase view, and comes back on the way out:
    // what shakes the head (the bob, the dips, the rolls) fades with the share of it.
    const shot = chase.frame(
      rovers[wheel],
      driving,
      cam,
      ctl.pitch + fx.pitch,
      ctl.yaw,
      ctl.pitch,
      dt,
    );
    // A glory kill of the own player's is watched from outside (killcam.ts): the xenomorph's lock
    // on its prey, then the kill a moment longer, the katana's too (the user, 2026-11-16).
    const victim =
      me && !driving
        ? others.find(p =>
            (ctl.beast && me.lock && !me.wield) || (me.lock && me.exec === EXEC.KILLER)
              ? p.id == me.foe
              : p.id == kill.who && now < kill.until,
          )
        : undefined;
    const watch = killcam.frame(
      me && victim
        ? [
            [me.x, me.y, me.z],
            [victim.x, victim.y, victim.z],
          ]
        : undefined,
      ctl.yaw,
      cam,
      dt,
    );
    const k = Math.max(shot.k, watch.k);
    hud.outside(watch.k > 0);
    rd?.vision(sees(ctl.beast, watch.k));
    const hunterMode = vision.frame(rd, others, you.team);
    // Watching a bot (B), the view is its eyes', and the own player is drawn as one of the others.
    const spy = botcam.id === undefined ? undefined : others.find(p => p.id == botcam.id);
    const third = k > 0 || !!spy;
    vision.scoping(hunterMode, me, third, driving, dt, hunt.tracking);
    const pov: [number, number, number] = spy
      ? [spy.x, spy.y + eyeHeight(spy), spy.z]
      : watch.k
        ? watch.at
        : shot.at;
    // On a wall the xenomorph's view turns over onto it, its floor (crawl.ts).
    crawl.update(me, dt);
    const [turned, tilted, roll] = crawl.view(
      ctl.yaw + body.spun() * (1 - k),
      shot.pitch,
      fx.roll * (1 - k),
    );
    // The shortest way round from the eye's look to the kill camera's.
    const swing = Math.atan2(Math.sin(watch.yaw - turned), Math.cos(watch.yaw - turned));
    const view = spy ? spy.yaw : turned + swing * watch.k;
    const pitch = spy ? spy.pitch : tilted + (watch.pitch - tilted) * watch.k;
    const lens = spy
      ? fx
      : third
        ? { ...fx, roll, fov: fx.fov * (1 - k) + shot.fov }
        : {
            ...fx,
            roll,
            fov:
              fx.fov + (SCOPE_FOV - fx.fov) * vision.scope * vision.scope * (3 - 2 * vision.scope),
          };
    // The driver is unarmed and his body is the renderer's to draw whole: no sight, no muzzle.
    const look = me && !third ? sight(world, eye, cam, ctl.yaw, ctl.pitch, pitch) : undefined;
    if (look) {
      // Locked on, the shoulder cannon points at the foe (at the last frame's place of him).
      const [r, u, f] = basis(ctl.yaw, pitch);
      const d = hunt.lockedAt?.map((v, i) => v - cam[i]);
      body.aim(d ? [dot(d as Vec3, r), dot(d as Vec3, u), dot(d as Vec3, f)] : look.local);
    }
    // The glory kills' sounds, on their locks' ticks (gloryfx.ts).
    gloryfx.frame(me ? [me, ...others] : others);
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
    );
    melee.frame(me, others, dt);
    if (me?.down && flashed(you.id)) {
      hud.down(fx.lie, st!.left, bunker ? 'BURNT BY THE FLASH' : 'DISINTEGRATED');
    }
    // The vehicles as drawn: their damage arcs, blows up and falls apart on the way (wreck.ts).
    // After the tracer's update of this frame: a bolt it adds is drawn at least once at any rate.
    const shown = wrecks.frame(rovers, dt, eye);
    // A message for the title screen (no WebGL, a closed connection, a full room) ends the loading.
    if (msg && step < STEPS.length) {
      progress((step = STEPS.length));
    }
    // Loading: the portraits in a frame, the world in the next, each frame a step of the bar. The
    // first ones build the armour, seconds of it; the bar goes on on the compositor meanwhile.
    if (me && rd && step == 1 && colors.has(you.id)) {
      progress((step = 2));
      return;
    }
    if (me && rd) {
      // A new look's first picture and the haircut samples render one at a time between frames;
      // the selectors stay responsive while they warm up. Then the picture moves on in the frame.
      preview.frame(now, rd, me);
      // The character screen open in the match: its picture by this renderer, before the view too.
      recast?.paint(now, (into, c, shot) =>
        rd!.portrait(into, me, buildOf(c, world.def), colors.get(you.id) ?? '', c, shot),
      );
      if (step == 2) {
        progress((step = 3));
        return;
      }
      const painted = rd.frame(
        pov,
        view,
        pitch,
        spy ? visible.filter(p => p !== spy) : visible,
        colors,
        lens,
        [
          ...gather({ eye: pov, yaw: view, pitch, others: visible, t: now / 1000, ctf }),
          ...(world.def.station
            ? lamps(world.def.station, pov, st?.phase === PHASE.ARMED, now / 1000)
            : []),
          ...tracer.lights(),
        ],
        third || vision.scoped ? undefined : body,
        ctf,
        tracer,
        shown,
        // Not while the camera is still in the head: it would see the inside of it.
        k > 0.2 || spy ? me : undefined,
        v => {
          doors.draw(v, pov, dt);
          melee.draw(v, visible);
          button?.draw(v, pov, st?.phase ?? PHASE.READY, now / 1000, dt, st?.left);
          wrecks.draw(v);
        },
        { width, height, now: melee.clock(now), fury: !!me?.fury },
      );
      if (painted) {
        displayed = predictor.viewTick(now);
      }
      if (step < STEPS.length) {
        progress((step = STEPS.length));
      }
      hud.aim(
        targeting?.frame(
          car?.ship && (car.wreck || me.down || spy || match?.over) ? undefined : car,
          ctl,
          pov,
          canvas.width / canvas.height,
          rd.project,
          rovers,
          others,
          you.team,
          team,
        ),
      );
      hunt.frame(now, me, rd, others, pov, view, pitch, third, driving, you.team);
      botcam.draw(rd.project, id => names.get(id) ?? '?');
    }
    hullHud(hud, world, me, seat, rovers, pov, rd);
    matchHud(hud, world, match, me, rd, you, !!car?.ship, eye, view, bases, who, names, ended);
    drawTags(me, others, pov, rd, world, unnamed);

    played ||= ctl.locked();
    // In the game for real: the pointer is the game's and the loading screen is done.
    if (played && step >= STEPS.length && overture?.live) {
      overture.stop();
      audio.hold(false);
    }
    started ||= played;
    // The menus' theme while the menu shows, the map's music in the game.
    audio.menu(!ctl.locked());
    hud.paused(started, !played);
    hud.title(
      titleOf(msg, open, ready, ctl.locked(), started),
      world.def.name ?? '',
      world.def.tag,
      world.def.lore,
    );
  };
  raf = requestAnimationFrame(frame);

  return {
    /** Changes the class at once, as the character screen does: the build, tone and hair stay. */
    setRole: role => pick({ ...picked, role }),
    destroy() {
      if (dead) {
        return;
      }
      dead = true;
      cancelAnimationFrame(raf);
      preview.clear();
      document.removeEventListener('keydown', onKey);
      botcam.destroy();
      recast?.destroy();
      ctl.destroy();
      audio.destroy();
      rd?.destroy();
      ws.onopen = ws.onclose = ws.onmessage = null;
      ws.close();
      document.exitPointerLock();
      wrap.remove();
    },
  };
};
