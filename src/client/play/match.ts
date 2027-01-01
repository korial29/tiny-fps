import { HP_MAX } from '../../shared/constants/health';
import { createRot } from '../survival/rot';
import { hasCamps } from '../../shared/respawn';
import {
  foughtId,
  isAssassinationLook,
  lookMode,
  looked,
  officerId,
  toldMode,
} from '../survival/look';
import { mapOf } from '../../shared/maps';
import { boarded } from '../../shared/caves/state';
import type { BossKind } from '../../shared/boss/kinds';
import type { ClientText } from '../../shared/protocol/text';
import type { Choice, SocketLike } from '../../shared/types';
import type { RadioCall, Scene } from './types';
import { AIRS } from '../sfx/air';
import { songOf } from '../sfx/songs/songs';
import { SOUND } from '../sfx/sounds';
import { build, racksOf } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { nextLook, onLook, pixelOn } from '../options/pixel';
import { aa, onAa } from '../options/aa';
import { detail, onDetail } from '../options/detail';
import { onShadows, shadows } from '../options/shadows';
import { DETAIL_OF } from '../details/data';
import { createAudio } from '../sfx/audio';
import { veiled } from '../sfx/night/veil';
import { voiceOf } from '../combat';
import { savedMute, toggleMute } from '../sfx/mute';
import { createHud } from '../hud/create';
import { createWatch } from './watch';
import { ROLE } from '../../shared/kit';
import { cavesKit } from '../caves/kit';
import { jarlKit } from '../jarl/kit';
import { denOf } from './den';
import { createInput, WEAPON } from './input';
import { createPredictor } from './predict';
import { createLoads } from './loads';
import { createGauge } from '../auto/gauge';
import type { Gauge } from '../auto/gauge';
import { stepwise } from '../render/tasks';
import { createPacing } from './pacing';
import { BARE, createRenderer } from '../render';
import { STEPS } from '../hud/loading';
import { createLobby } from '../hud/lobby';
import { createXpEvents } from '../profile/events';
import { createXpBar } from '../profile/bar';
import { createRun } from '../profile/run';
import { maskOf } from '../profile/stars';
import { createProfile } from '../profile/store';
import type { Overture } from '../overture/overture';
import type { Renderer } from '../render';
import { targetingPhysics } from '../vehicle/targeting-physics';
import { SHELL } from './shell';
import { createBossBar } from '../hud/boss/view';
import { createBossMusic } from '../sfx/boss/cue';
import { createExcitement } from '../boss/excite';
import { crowdDriver } from '../boss/crowd';
import { glory as kills } from '../glory/kit';
import { createHunter } from './hunter';
import { createMind } from './mind';
import { createNet } from './net';
import { createLungs } from '../water/lungs';
import { createParts } from './parts';
import { createTags } from './tags';
import { vipId } from '../vip/state';
import { createVision } from './vision';
import { createPreview } from './preview';
import { createFrame } from './state';
import type { Match } from './state';
import { simulate } from './frame/simulate';
import { observe, ride } from './frame/scene';
import { animate, feel } from './frame/feel';
import { camera } from './frame/camera';
import { fight } from './frame/fight';
import { draw, overlay } from './frame/draw';
import { createFrags } from '../deathmatch/ranking';
import { arms } from '../weapons/kit';

/**
 * The game on one map, talking through `ws`: the scene, the HUD, the input, the sound. `progress`
 * hears each step of STEPS (loading.ts) as it starts, then STEPS.length once the first frame is drawn.
 */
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
  /** The one class the player may be (TinyFpsOptions.lockRole). */
  lock?: number,
  /** Under the pause menu's Quit (TinyFpsOptions.quitNote). */
  quitNote?: string,
  /** The seed of the generated map played (TinyFpsOptions.seed). */
  seed?: number,
  /**
   * The room plays conquest's progression (Rules.ranked, the roster's word): the rank's kit, no
   * racks, the XP bar and the insignia, and the class kept for the match.
   */
  ranked = false,
  /** The frames follow the display's refresh (TinyFpsOptions.pacing). */
  paced = true,
  /** The win streak bonus on the XP of a won match (TinyFpsOptions.xpBonus). */
  xpBonus = 0,
  /** The page's own definition of the map played (TinyFpsOptions.def), else MAPS'. */
  def?: WorldDef,
  /**
   * The character is kept for the match: the pause menu has no Character. A ranked room's, and the
   * conquest's offensive's, whose tactics room is not ranked (the user, 2026-12-21).
   */
  kept = ranked,
  /** Mode 'boss': who is fought (Rules.boss, the roster's word). */
  chief?: BossKind,
  /** Who calls him to the caves' ship (TinyFpsOptions.call). */
  call?: RadioCall,
): Scene => {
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
    // 2026-11-25), over the paused game, on what the player wears. Not in a ranked room
    // (conquest): the class is kept for the match (the user, 2026-12-16).
    cast && !kept
      ? () => {
          s.recast?.destroy();
          s.recast = createLobby(screen, world.def, pick, s.worn, lock, lock !== undefined);
        }
      : undefined,
    quitNote,
    kept,
  );

  const world = build(looked(def ?? mapOf(key, lookMode(), seed, chief)));
  if (ranked) {
    world.ranked = true;
  }
  world.camps = hasCamps({ mode: lookMode() }, world.def);
  /** All that comes in a chunk beside the first frames: the loading bar waits for it (the user, 2026-12-23). */
  const loads = createLoads();
  /** The render mode alone: the radio's faces are drawn once it is on (frame/draw.ts). */
  const style = createLoads();
  if (world.def.rovers?.length || world.def.ships?.length) {
    loads.wait(
      import('../vehicle/targeting').then(
        ({ createTargeting }) => (s.targeting = createTargeting(screen, world, targetingPhysics)),
      ),
    );
  }
  if (world.def.assault) {
    // The landing's bunker guns: drawn, their prompt and the held one's heat (assault/gunpost.ts).
    loads.wait(
      import('../assault/gunpost').then(
        ({ createGunPost }) => (s.guns = createGunPost(screen, world, s.audio)),
      ),
    );
    // Its shell fire: the marks, the whistles, the bursts and the craters (assault/shells/).
    loads.wait(
      import('../assault/shells').then(
        ({ createShells }) =>
          (s.shells = createShells(
            world,
            s.audio,
            s.parts.tracer,
            s.parts.fx,
            undefined,
            (spot, aboard) => s.crew?.burst(spot, aboard) ?? 0,
          )),
      ),
    );
    // Its barges' engines and ramps heard (assault/barge/wake.ts).
    loads.wait(
      import('../assault/barge/wake').then(
        ({ createBargeSound }) => (s.wake = createBargeSound(world.def, s.audio)),
      ),
    );
    // Its first barge's leader, who sees and hears him (assault/leader/).
    loads.wait(
      import('../assault/leader/crew').then(
        ({ createCrew }) => (s.crew = createCrew(world.def.assault!)),
      ),
    );
    // Its storm heard: rain, wind, swell and thunder (sfx/storm/), rendered a piece at a time.
    loads.wait(
      import('../sfx/storm').then(({ createStorm }) => {
        s.storm = createStorm(world, s.audio);
        return new Promise<void>(r => stepwise(s.storm!.ahead(), r, () => !s.dead));
      }),
    );
  }
  // A tactics room sends each team its own snapshot, without the enemies in its fog (room/view.ts).
  const predictor = createPredictor(world, { fog: toldMode() === 'tactics', map: key });
  const sound = createAudio(
    undefined,
    voices ? undefined : [],
    songOf(key, lookMode()),
    voices ? undefined : [],
    undefined,
    // No gulls nor calm surf over the landing: its storm (sfx/storm/).
    world.def.assault ? undefined : AIRS[key],
  );
  // The night infiltration (the user, 2026-12-28): no music nor announcer over it, and its own sounds.
  const veil = world.def.fort && isAssassinationLook() ? veiled(sound) : undefined;
  const audio = veil?.audio ?? sound;
  if (veil) {
    loads.wait(
      import('../sfx/night').then(({ createNight }) => {
        s.night = createNight(sound, {
          veil,
          voice: id => voiceOf(id, s.roster.find(p => p.id === id)?.body),
          beast,
          officer: officerId,
        });
      }),
    );
  }
  audio.mute(savedMute());
  // The theme is the overture's until the player is in the game: one theme, not two out of step.
  audio.hold(!!overture?.live);
  hud.mute(audio.muted);
  // The caves count no kills (docs/CAVES.md), and an uprising tells its goal there (hud/scorebar/revolt.ts).
  if (!world.def.caves && !world.def.revolt) {
    hud.frags(0);
  }
  hud.visor(!!world.def.helmets);
  const ctl = createInput(
    canvas,
    () => {
      hud.mute(toggleMute(audio));
      overture?.mute(audio.muted);
    },
    nextLook,
  );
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
  const den = denOf(world, audio);
  const parts = createParts({
    world,
    audio,
    feet: den?.feet(audio),
    hud,
    ctl,
    roster: () => s.roster,
    muzzle: id => rd?.muzzle(id),
    struck: id => rd?.struck(id),
    look,
    guest: call?.look ?? call?.pilot?.look,
    tread: (...foot) => {
      s.night?.step(...foot);
      return !!s.night;
    },
  });
  const { fx, announcer, beast, body, balls, doors, tracer, taunts } = parts;
  loads.wait(audio.loaded);
  // The sounds and the music, else rendered whole by the first gesture or line on the radio: a
  // match with no menu before it (the tactics) froze 670 ms at its first order (2026-12-24).
  // The marine's guns' (sfx/guns/), his sabre's (sfx/sabre/) and the map's own sounds (den.ts) with them.
  loads.wait(
    new Promise<void>(r =>
      stepwise(
        [
          ...arms.bankGuns(audio),
          ...arms.sabreAhead(audio),
          ...audio.ahead(),
          ...(den?.ahead() ?? []),
        ],
        r,
        () => !s.dead,
      ),
    ),
  );
  if (world.caves) {
    // The ship that evacuates him, his class's (caves/ship/): built in the match's first frames until 2026-12-29, 10 to 30 ms.
    loads.wait(cavesKit.readyShip?.(lock ?? ROLE.MARINE));
  }
  loads.wait(parts.radio.ready);
  /** The killers of executions seen under way, and whether with the fists (no katana in hand): its kill is heard so. */
  const fisted = new Map<number, boolean>();
  let rd: Renderer | undefined;
  let unpixel = () => {};
  /** Auto's measure of this machine (auto/), where the page asks for it. */
  let gauge: Gauge | undefined;
  try {
    rd = createRenderer(canvas, world, look);
    // The sun's shadows (options/shadows.ts), before the pixel mode: its programs are then linked once,
    // with both, behind the loading bar.
    rd.shadows(shadows(), pixelOn());
    // The pixel-art mode (options/pixel.ts): the choice kept, or ?pixel=1; its chunk loads only when on.
    if (pixelOn()) {
      const on = rd.pixel(true);
      loads.wait(on);
      style.wait(on);
    }
    const draw = rd;
    // The anti-aliasing mode (options/aa.ts): the choice kept, FXAA by default, or ?aa=.
    loads.wait(rd.aa(aa()));
    const unaa = onAa(m => void draw.aa(m));
    // The marks shots leave on the world, as many as the Details option gives (options/detail.ts), and
    // the sun's light in the air, and the map's animals and rain.
    const marked = async () => {
      const { marks: budget, shafts, fauna: animals, rain } = DETAIL_OF[detail()];
      const [marks, , fauna] = await Promise.all([
        draw.marks(budget),
        draw.shafts(shafts),
        draw.fauna(animals),
        draw.rain(rain),
      ]);
      tracer.marks = marks;
      tracer.stir = fauna?.stir;
      s.fauna = fauna;
    };
    loads.wait(marked());
    // Behind the loading bar too: what Auto picks there may change them.
    const undetail = onDetail(() => loads.wait(marked()));
    gauge = createGauge(canvas.getContext('webgl2')!, loads, period, on =>
      Promise.all([
        draw.shafts(on || DETAIL_OF[detail()].shafts),
        draw.rain(DETAIL_OF[on ? 'high' : detail()].rain),
      ]),
    );
    const unshade = onShadows(level => draw.shadows(level));
    const unlook = onLook(() => void draw.pixel(pixelOn()));
    unpixel = () => {
      unlook();
      unaa();
      undetail();
      unshade();
    };
  } catch {
    // No WebGL2: stay connected, say so on the title screen.
  }
  // The profile's XP bar over the match, and the XP of each of the own deeds (profile/): in a
  // ranked room alone (conquest, the user, 2026-12-16).
  const profile = ranked ? createProfile() : undefined;
  const xpHud = profile && createXpBar(screen, profile);
  if (xpHud) {
    loads.wait(xpHud.ready);
    // The end screen's (hud/end.ts), in the page's cache from now.
    loads.wait(import('../profile/summary'));
  }
  // The Dictator's bar, hidden in every other mode (hud/boss/).
  const bossBar = createBossBar(screen);
  // The crowd's excitement at the Dictator's fight, which its drawing will read (boss/).
  const excite = createExcitement();
  // Nothing done in the caves earns XP (docs/CAVES.md): starting it again farms none.
  const xp =
    profile && !world.def.caves
      ? createXpEvents(
          createRun(profile, g => xpHud!.gain(g), xpBonus),
          profile,
        )
      : undefined;
  const bases = world.def.teams.map(t => t.base);
  // No rack in a ranked room (racksOf()).
  const racks = racksOf(world).map(t => t.rack);
  const blades = racksOf(world).map(t => t.blade);
  const rails = racksOf(world).map(t => t.rail);
  const rifles = racksOf(world).map(t => t.rifle);
  const flaks = racksOf(world).map(t => t.flak);
  const rockets = racksOf(world).map(t => t.rocket);
  const lists = { bases, racks, blades, rails, rifles, flaks, rockets };
  /** What the own player picked, as last told or answered: drawn at once, and sent to the host, whose roster dresses everyone. */
  const picked: Choice & { body: number } = { body: 0 };
  const pick = (c: Choice & { body: number }) => {
    s.picked = c;
    ws.send(JSON.stringify({ t: 'body', ...c } satisfies ClientText));
  };
  const {
    tags,
    label,
    frame: drawTags,
  } = createTags(
    screen,
    () => s.names,
    () => s.colors,
    () => s.ranks,
    () => s.bars,
    vipId,
    // An uprising's leader has his name and his health at the top, as a boss (uprising/leader.ts).
    world.def.revolt ? officerId : foughtId,
  );
  const team = (id: number) => s.teams.get(id);
  /** Survival: a fallen xeno's body goes after a while. */
  const rot = createRot();
  /** The bot view (watch.ts): B looks through a bot's eyes, the next one, then the own again. */
  const botcam = createWatch(screen);
  const onKey = (e: KeyboardEvent) => {
    if (e.code == 'KeyB' && !e.repeat && s.open) {
      const id = botcam.next(s.roster.filter(p => p.bot).map(p => p.id));
      ws.send(JSON.stringify({ t: 'watch', id } satisfies ClientText));
    }
  };
  document.addEventListener('keydown', onKey);
  const mind = createMind(hud);
  const pacing = createPacing(period, paced);
  /** The menu's pictures (preview.ts). */
  const preview = createPreview({
    world,
    hud,
    ctl,
    rd,
    pick,
    picked: () => s.picked,
    colors: () => s.colors,
    youId: () => s.you.id,
  });
  /** The Hunter's shoulder cannon lock (hunter.ts). */
  const hunt = createHunter({ world, audio, hud, ctl, combat: parts.combat, team });
  /** The Hunter's visions and scope (vision.ts). */
  const vision = createVision({ audio, hud, ctl, team, beast, hunter: parts.hunter });
  const caller =
    world.caves && call && cavesKit.createCall?.(call, { hud, audio }, parts.radio.guest);
  const s: Match = {
    ws,
    canvas,
    progress,
    loads,
    style,
    overture,
    world,
    rd,
    predictor,
    audio,
    hud,
    ctl,
    parts,
    lists,
    bases,
    drawTags,
    gauge,
    painted: false,
    ...(world.caves
      ? {
          radioed: (t, down) => caller?.(s.match?.caves, { t, down, aboard: boarded(world.caves) }),
          stage: cavesKit.createStage?.(world.caves!),
        }
      : {}),
    intro: lookMode() === 'boss' && chief === 'jarl' ? jarlKit.createIntro?.() : undefined,
    team,
    crowd: crowdDriver(excite),
    rot,
    botcam,
    mind,
    lungs: createLungs(world, hud, used => audio.play(SOUND.GASP, undefined, 6 * used - 3)),
    pacing,
    preview,
    hunt,
    vision,
    targeting: undefined,
    guns: undefined,
    shells: undefined,
    wake: undefined,
    crew: undefined,
    storm: undefined,
    night: undefined,
    den,
    weak: world.weak && { spots: predictor.weak(), told: [] },
    recast: undefined,
    lock,
    started: cast,
    played: false,
    seen: new Set<number>(),
    you: { id: -1, team: 0 },
    roster: [],
    match: undefined,
    frags: createFrags(),
    colors: new Map<number, string>(),
    names: new Map<number, string>(),
    teams: new Map<number, number>(),
    ranks: new Map<number, number>(),
    bars: new Map<number, number>(),
    picked,
    /** What he wears, the parts he never picked as his id gives them: what the character screen opens on. */
    worn: picked,
    rackSet: 'gear',
    hpMax: HP_MAX,
    wait: undefined,
    defaultWeapon: WEAPON.GUN,
    slayer: undefined,
    lay: false,
    ended: undefined,
    msg: rd ? '' : 'WebGL2 is not available',
    won: false,
    open: false,
    ready: false,
    thud: -Infinity,
    wheel: -1,
    seated: false,
    since: 0,
    last: undefined,
    rendered: undefined,
    blared: -1,
    displayed: undefined,
    acc: 0,
    raf: 0,
    dead: false,
    step: 1,
  };
  progress(s.step);

  ws.onopen = () => (s.open = true);
  ws.onclose = () => {
    s.open = false;
    s.msg ||= 'Connection closed';
  };
  ws.onmessage = createNet(s, {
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
    // Nobody taunts in the night.
    taunts: veil ? { ...taunts, frag: () => {} } : taunts,
    botcam,
    fisted,
    tags,
    label,
    count,
    beast,
    sabre: parts.sabre,
    xp,
    bossBar,
    // The Dictator's fight's music and his acts' sounds, silent in every other mode (sfx/boss/).
    bossMusic: createBossMusic(audio, undefined, loads.wait),
    excite,
    send: m => ws.send(JSON.stringify(m)),
    // The own gun kill's hit-stop: the melee's drawn clock, never the steps.
    stop: t => parts.melee.hold(t),
    glory: parts.glory,
    weak: m => {
      s.weak?.told.push(m);
      if (m.kind === 'egg') {
        // The caves' eggs: a wet one struck, then burst (docs/CAVES.md "The wall of eggs").
        audio.play(SOUND.ACID, m.at, m.open ? 1 : -7, m.open ? 0.62 : 1.35);
        if (m.open) {
          audio.play(SOUND.TACKLE, m.at, -2, 0.7);
        }
      }
      if (m.kind === 'relay') {
        // An uprising's relays: sheet metal struck, then the box torn down in its sparks (docs/UPRISING.md).
        audio.play(m.open ? SOUND.CRASH : SOUND.HULL, m.at, m.open ? 2 : 1, m.open ? 1.1 : 0.7);
        if (m.open) {
          audio.play(SOUND.ARC, m.at, 1, 0.8);
        }
      } else if (m.kind === 'gate') {
        audio.play(SOUND.DOOR, m.at, 4, 0.5);
      }
      s.night?.weak(m);
    },
    moved: (by, foe) => !!kills.moveOf?.(by, foe, parts.hunter(by.id), !!parts.sabre.of(by)),
  });

  /** The frame's values, written over by its stages each frame. */
  const fr = createFrame(fx);
  /** One rendered frame: the steps due, then (when the pacing draws) each stage in turn. */
  const frame = (now: number) => {
    s.raf = requestAnimationFrame(frame);
    gauge?.frame(now - (s.last ?? now), s.step === STEPS.length && ctl.locked() && !s.msg);
    simulate(s, now);

    if (!pacing.draw(now, !!rd && s.step === STEPS.length && ctl.locked() && !s.msg)) {
      return;
    }
    observe(s, fr, now);
    ride(s, fr, now);
    feel(s, fr, now);
    animate(s, fr);
    camera(s, fr, now);
    fight(s, fr, now);
    if (draw(s, fr, now)) {
      return;
    }
    overlay(s, fr, now);
  };
  s.raf = requestAnimationFrame(frame);

  return {
    /** Changes the class at once, as the character screen does: the build, tone and hair stay. */
    setRole: role => pick({ ...s.picked, role }),
    stars: () => maskOf(s.ended?.xp?.stars.map(x => x.on) ?? []),
    radio(sprite, clip) {
      audio.unlock();
      audio.radio(sprite, clip);
    },
    destroy() {
      if (s.dead) {
        return;
      }
      s.dead = true;
      s.crew?.stop();
      cancelAnimationFrame(s.raf);
      preview.clear();
      gauge?.destroy();
      document.removeEventListener('keydown', onKey);
      botcam.destroy();
      xpHud?.destroy();
      s.recast?.destroy();
      ctl.destroy();
      s.stage?.destroy();
      s.intro?.destroy();
      audio.destroy();
      unpixel();
      rd?.destroy();
      ws.onopen = ws.onclose = ws.onmessage = null;
      ws.close();
      document.exitPointerLock();
      wrap.remove();
    },
  };
};
