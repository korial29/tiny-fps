# Architecture reference

This reference records the module map and implementation notes previously kept
in the root agent instructions. Consult the relevant subsection for the work
at hand. Some notes are dated. Verify current behaviour in the code and tests.

## Layout

- `src/shared/constants/`: Tick rate,
  player size, speeds, history length, input bank, the team names and colours,
  the flag constants (`FLAG_REACH`, `FLAG_RETURN`, `FLAG_LOCK`, `END_SCREEN`),
  default rules (`RULES`)
- `src/shared/types.ts`: PlayerState, Input, KEY, TEX, TEAM, FLAG, Snapshot
  (with the match: score, clock, flags), Rules, SocketLike, Conn
- `src/shared/map.ts`: Maps as data. `HIGHLINE`, the CTF map the room and the
  client play: red's `half` is written (z 120 to 240) in
  `src/shared/highline/layout.ts` with the generators of
  `highline/brushes.ts` (`roof`, `box`, `pad`, `stairs`, `ladder`) and flipped
  across z = 120 (`flip`), the `centre` is written symmetric by hand, 212 brushes; its
  geometry is pinned by `src/shared/highline.test.ts`. `ROOFTOPS`, the parkour
  test course in white concrete, glass and steel with a few colour accents,
  flown by the tests of the moves (its geometry is pinned by a test: change the
  look, not the brushes): roofs at several heights, gaps, a stair, an overhang,
  ledges, a long wall, a low gap, beams; red's base and spawns on the start
  roof, blue's on the far one
- `src/shared/world.ts`: The brush world: `Brush` (a box), `WorldDef` (brushes,
  `teams`: a base and spawns each, kill floor, sun, sky, fog), `World` (a
  uniform grid), `build()`, `near()` candidate brushes, `ray()` exact slab test
  through the grid, `hidden()` line of sight
- `src/shared/physics.ts` (re-exports `src/shared/physics/`): `move()` and
  `spawn()`, shared by the host and the client's prediction: momentum and the
  movement modes (see Movement below), the player cylinder against the boxes
  (slide, step up, stand on the highest top, bump a ceiling), respawn under the
  kill floor
- `src/shared/protocol/`: Wire format (its layout); the codecs:
  text frames, input, snapshot encode and decode
- `src/shared/ctf.ts`: Capture the flag, the host's rules: the two flags, the
  score, the match clock, the end of a match. Pure rules over the players the
  room hands in; it never changes a `PlayerState`
- `src/shared/deathmatch/`: Deathmatch, everyone for himself: each player a
  team of his own (`FFA` and up, `sideOf()` for the map side), his colour
  (`playerColor()`), `FRAG_LIMIT` and `DEATHMATCH_TIME`
- `src/shared/survival/`: Survival, the humans against waves of xenomorph bots
  (`index.ts`: `MODES`, `GameMode`, the neutral and xenomorph colours),
  `lairs.ts` (`lairsOf()`, `lairFor()`: where a wave comes in), `acid.ts` (the
  pool under a fallen xenomorph, `inPool()`, and the splash of a close kill),
  `limbs.ts` (`burstOf()`, `shred()`: the limb a killing shot bursts, or the arm a
  rifle's wound does, `room/maim.ts`; changes no rule); `crawler/` the crawlers and zombies ([SURVIVAL.md](SURVIVAL.md)):
  `data.ts` their numbers, `kits.ts` their kits and `crawlersOf()`, `leap.ts`
  the leap's arc to a face, `latch.ts` `crawl()` (leaps, hits, the latch),
  `zombie.ts` the body that rises, `body.ts` the crawler's small hitbox
- `src/shared/tackle.ts`: The two tests of the tackle: `tackling()` (a slide, or
  the burst of a dash) and `reaches()` (two cylinders overlap with
  `TACKLE_REACH` on top). The room applies them; `stumble()` (`physics.ts`) is
  the effect. The bump (2026-12-11) is the same blow on an enemy with no flag:
  `ramming()`, `bumpable()` and `brake()` (the charger cut to `BUMP_SPEED`, his
  next bump `BUMP_COOLDOWN` away in `ram`); the one bumped staggers with `bump`
  set, his hands stopped (`gun.ts`). The charger's client predicts its brake on
  the enemies as drawn at the input's view tick (`play/predict.ts`)
- `src/shared/blade.ts`: The electric katana, and the marine's sabre (`Kit.sabre`), the host's rule: `cutOf()` (the
  cut the keys give), `strike()` (the enemies a cut hits: reach, arc with the
  body's angular radius, heights, no brush between the chests) `knock()` (the
  way the shock throws) and `limbOf()` (the limb a finishing cut takes off)
- `src/shared/gun.ts`: The gun: `step()` is `move()` plus the weapons (in `gun/`: `racks.ts`, `hands.ts`, `trigger.ts`), run per
  input by the room and the predictor (`down` moves with no keys and ends in a
  respawn, the team's rack fills the gun, `cool` and `shots`, the katana rack,
  `wield` and the `swing`; it returns what struck, `STRIKE`: none, a shot or a
  cut); a shot's ball is `plasma.ts`'s; G with the laser rifle in hand launches
  a grenade from its launcher (`nades`, `lob`, `STRIKE.NADE`)
- `src/shared/gun/`: Pieces of `gun.ts`, which re-exports them: `strike.ts`
  (`STRIKE`), `melee.ts` (the xenomorph's blows `beast()`, a saber lock's
  `duel()`, a glory kill's `execute()`, `sabering()`), `aim.ts` (`SCREEN`,
  `onScreen()`), `maths.ts` (`within()`, `felled()`, `powerOf()`), `lunge.ts` (a
  cut's lunge or leap, `launch()`).
- `src/shared/flak/`: The flak shotgun (the user, 2026-12-01): `constants.ts`
  (`FLAK_*`, `PELLET_*`, re-exported by `constants.ts`), `trigger.ts` (`pull()`,
  run by `step()` with it in hand), `shells.ts` (`spread()`, `shards()`,
  `pellets()`), `bounce.ts` (`ricochet()`, a shard's flight off the brushes).
- `src/shared/rocket/`: The rocket launcher (`WEAPON.md`): `constants.ts`, `trigger.ts` (`feed()`,
  run by `step()` with it in hand), `shells.ts` (`rockets()`, `bouncers()`), `flight.ts` (`soar()`, a
  tick of either).
- `src/shared/plasma.ts`: The plasma balls of the gun: `launch()` (from the eye
  along the look, named by the shooter's `shots`) and `fly()` (a swept sphere
  against the brushes and the enemy bodies), run by the room each tick; the
  client flies its own with them. The rifle's grenade: `lob()`, `toss()` (a tick
  of its arc under the map's gravity) and `blast()` (the health its burst takes
  from a player: distance and line of sight). The ninja's bombs are grenades too
  (`ninja/throw.ts`), his smoke bomb with `Ball.smoke`; `ninja/clouds.ts` keeps
  its cloud on the host and has `unseen()`, the bots' line of sight
- `src/shared/room.ts`: One game, transport-agnostic: roster and teams, inputs,
  snapshots, the per-tick history of the players, `rewind()`, `drop()` and the
  tackle
- `src/shared/routes/`: The maps' routes as legs: `legs.ts` has the legs (`go` with a dash on the floor, `leap` with its dash,
  double jump, wall-run, wall-kicks (`kicks`, the step of each wall-run it is
  kicked off at) and `via` (the point looked at until the last kick), `slide`,
  `hang` (off an edge by the hands, then a let-go or a vault)) and the steppers
  both pilots ask for the keys of each step (`airborne()`, `hanging()`);
  `highline.ts` HIGHLINE's three routes, red's half and `flip()` for blue, and
  the ways back up (`UP`); `lagoon.ts` Landfall's way round the tail;
  `seraph.ts` Seraphfall's `HALO`, `RIBS`, `CHAINS` (`WAYS`), `twin()` for blue
  and the spur to the ring (`CROWN`): flown by the tests and the bots
- `src/shared/nav.ts` (`nav/`): The bots' map of a world (`navOf()`, built when
  the room loads it; the xenomorph's own with its climbs, `navOf(w, true)`,
  `nav/climb.ts`): a navigation mesh of rectangles, the brushes' tops and the
  relief less what stands on them, joined by portals (walk, drop, hop onto a
  box), the jumps of `routes.ts` (HIGHLINE's, Landfall's lagoon, Seraphfall's
  three routes with their kicks, slide and vault) and the moon's crossings as
  links, the moon's bridge and the walks round the rille's ends crossings of its
  routes (`ACROSS`); `path()` (A* then the funnel, a preferred route)
- `src/shared/bot/`: A bot (`Bot.think()`: one input a tick from the host's own
  state): a goal from the flags, a leg flown as the tests fly it, the gun at the
  enemies in sight; the xenomorph's ambush and flight up a wall (`lurk.ts`)
- `src/shared/rover/`: The rover's simulation (`MOON.md`): `constants.ts` `ROVER`,
  the guns, seats and shared constants, `geometry.ts` wheels, footprint, hull and
  `solid()`, `park.ts` `park()` and `homeOf()`, `hits.ts` `struck()`, `reach()`
  and `slashed()`, `drive.ts` `drive()`, `seats.ts` boarding, riding and leaving,
  `guns.ts` aim, bolts and missile
- `src/shared/ship/`: The moon's combat ship: `constants.ts` shared constants and
  helpers, `axes.ts` axes, frames and `point()`, `bodies.ts` `shipHull()`,
  `wings()` and `shipBodies()` (the wings collide, `WING`), `pilot.ts` `pilot()`
  (arcade flight, the ceiling and the crater's edge, the crash's jolt), `hits.ts`
  `struck()` (hull and wings) and `reach()`;
  a `Rover` with `ship` set, drawn by `src/client/craft/` (`MOON.md`)
- `src/shared/station.ts`: The moon's orbital station (`MOON.md`): `station()`
  (the hangar, the command room and its console, the satellite's cylinder as
  ghost brushes, `HULL`), `StationDef`, the mission's rules (`Station`: READY,
  ARMED, STRUCK, COOL), `reaches()` and `inside()`; drawn by
  `src/client/station/satellite.ts`, told by `src/client/hud/mission.ts`;
  `src/shared/sortie.ts` is a bot's errand there
- `src/server/`: Node `ws` adapter (`@korial29/tiny-fps/server`) and its CLI,
  copied from air-hockey
- `src/local/`: Same-browser multiplayer over BroadcastChannel
  (`@korial29/tiny-fps/local`), copied from air-hockey
- `src/client/`:
  - `tinyFps()` API (`index.ts`),
  - the character screen before a match (`hud/lobby.ts`, `cast: true`),
  - the loading screen over it while a map is built and first drawn
    (`hud/loading.ts`: a bar by steps, moved on the compositor),
  - prediction (`play/predict.ts`),
  - keyframe clips fired by the sim's events (`clip/`: the jump's take-off,
    flight and landing reach, the roll, the hard landing, the wall jump and the
    wall-run's lean, in first and third person; the keyframes in `clip/data.ts`,
    the eye's in `clip/eye.ts`),
  - WebGL drawing (`render.ts`, the frame; its programs, buffers, targets,
    ground, vertices and portraits in `render/`),
  - the client's match (`play/match.ts`: `play()` wires the scene and runs
    the frame loop; `play/state.ts` holds the `Match` state and the `Frame`
    values one stage hands to the next; `play/frame/` has the stages
    `simulate`, `scene` (`observe`, `ride`), `feel` (`feel`, `animate`),
    `camera`, `fight` and `draw` (`draw`, `overlay`)),
  - the scenery of Tranquility and Landfall, and Highline's look, in chunks of
    their own loaded with the map (`decor()` in `render/scenery/decor.ts`:
    `moonscape/tranquility.ts`, `landfall/landfall.ts`, `seraph/seraphfall.ts`, `highline/highline.ts`; each lazy
    chunk has its budget in `scripts/size.mjs`). Each kind of scenery registers
    itself in `maps/sceneries.ts` (`MapScenery`, `render/scenery/types.ts`): its
    chunk's `import()`, its vertices and draw layers (`heavens`, `veil`, `grass`,
    `glass`, `smoke`, `sea`, which `render/ground.ts` counts by role), its layer
    drawn by instance (`instanced`: near and far distances, which
    `render/instanced/instanced.ts` culls and fades `Decor.instances` by). Its
    chunk brings what it adds to the shaders (`Decor.shader`, a `SceneryShader`:
    `moonscape/shader.ts`, `landfall/shader.ts`, `seraph-sky/shader.ts`,
    `city/shader.ts`): its defines and capabilities (`orbed()`, `printed()`,
    `starry()`) and its GLSL at the named places of the scene's fragment shader
    (`hook()`, `fold()` in `render/scenery/registry.ts`, read by `frag(d)`), so
    the entry holds no map's GLSL. The generic renderer names no map: a new map
    adds its entry there (`moonscape/scenery.ts`, `landfall/scenery.ts`,
    `seraph-sky/scenery.ts`, `city/scenery.ts`). Highline's chunk brings `Decor.city`: the bevelled
    brushes and dressing (`highline/`: `town.ts`, `dress.ts`, `bevel.ts`...), its
    surfaces and their shader code (`highline/surface/`) and the detail
    module's `layDetail()`, `createDetail()` and simple program, with the
    skyline, street, trees (`city/drawn.ts`, `Decor.city`) and the traffic
    (`Decor.traffic`); a city map played without it draws its brushes plain
    (`render/level.ts`),
  - Landfall's forest along the beach and the headlands' rocks (`jungle/`):
    `index.ts` (`jungle()`), `canopy.ts` (the
    forest's mass behind the line), `models.ts` (palms, ferns, fronds),
    `mound.ts` (a fern as a block for the far view), `rocks.ts` (headlands,
    islets, spires), `snag.ts` (trees the crash burnt), `constants.ts`,
  - the forest's paint layers for the shader (`foliage/`: `layers.ts`), its
    small red flowers (`flower.ts`); its undergrowth is cut into tiles drawn
    near the eye only by `render/detail/tiles.ts` (`tiled()`),
  - a level's small scenery detail (`render/detail/`): `detail.ts`
    (`layDetail()` lays out what a level hands, `createDetail()` draws it,
    `createLevels()`: tiles drawn near the eye, stand-ins past it),
    `tiles.ts` (`tiled()`, `createTiles()`), `flat.ts` (the simple program, built only for a
    level that hands its detail), `tiers.ts` (base, near and far lists),
  - Landfall's palms by instance (`palms/`: `build.ts` `planter()` and
    `expand()`, `glsl.ts` the vertex and pixel code, `leaves.ts`, `types.ts`),
  - things drawn by instance (`instances/`: `types.ts` the copies and their two
    meshes, `cull.ts` `binner()` tests each copy against the frustum and the
    distance, `draw.ts` `instanceDraw()` one instanced draw a mesh, `glsl.ts`
    the shader side with the dither between meshes),
  - Landfall's seabed (`seabed/`: `seabed()`, pebbles, shells and laminaria in
    the lagoon, mirrored about the centre line),
  - Landfall's volcano (`volcano/`: `volcano()`, a tall cone behind the forest,
    drawn only),
  - Landfall's crashed ship and camps (`hulk/`):
    `parts.ts` (`hulk()`), `hull.ts`, `wings.ts`, `cabin.ts`,
    `inside.ts`, `seats.ts`, `hold.ts`, `trim.ts`, `soot.ts`, `scorch.ts`,
    `debris.ts`, `camp.ts` and `tent.ts` (the survivors' camps), `pilot.ts`,
    `shapes.ts`, `common.ts`, `marks.ts`, `chair.ts`, `types.ts`,
  - Landfall's armoured buggy (`buggy/`: `BUGGY`, a `Look` on the rover's
    chassis; `body.ts` over `hull.ts`, `cabin.ts`, `front.ts`, `wheel.ts` for
    the sand tyres, `constants.ts`),
  - the moon's scenery, drawn only (`moonscape/`, `moonscape/index.ts` re-exports
    it): `scene.ts` (`moonscape()`, `moonscaping()`), `terrain.ts` (the bowl,
    craters, relief, ravine, rims, sites), `rocks.ts` (blocks, boulders, crags,
    pillars), `pebbles.ts` (`strewn()`, `PEBBLES`), `props.ts` (pads, masts,
    the shuttle, the dish), `ranges.ts` (`RANGES`, the mountain rings),
    `sky.ts` (`heavens()`, the Earth), `noise.ts`, `constants.ts`, and
    `rift.ts` (`rift()`, both sides of `src/shared/moon/rift.ts` and the rock
    walls down its edges),
  - Seraphfall's sky (`seraph-sky/`: `glsl.ts` the sky, haze and light spliced
    into the scene's fragment shader, `landmarks.ts` the Gate overhead and the
    Maw underneath, `motes.ts` embers and feathers as a function of time),
  - the procedural textures (`render/textures.ts`: brick, tile, lava, stone, metal,
    wood, moss, grate, then the look of step 8: concrete, glass, steel, paint),
  - runner vision (`render/vision.ts`),
  - the city round and under the roofs (`city/`: `street.ts` the road grid, the
    paving and the markings, `traffic.ts` its cars, `skyline.ts` the towers in
    the blocks round it; `street.ts`, `traffic.ts` and `skyline.ts` re-export
    them),
  - the moon helmet's geometry (`helmet/`: `constants.ts` the dimensions and
    colours, `maths.ts` the vector helpers and the shell, visor and guard,
    `scratches.ts`, `kit.ts` the cached pieces (cache, collar and gloss pass over
    the part builders of `kit/`: `types.ts`, `shell.ts`, `visor.ts`, `guard.ts`,
    `cheeks.ts`, `intakes.ts`, `plates.ts`, `roof.ts`), `assembly.ts` `helmet()`),
  - the moon's spaceship as drawn (`craft/`: `constants.ts` the colours, hull,
    engines, feet, lights and vertex budget, `parts.ts` the ring, skin, slab,
    wing and patch helpers, `build.ts` `build()` (an orchestrator over the
    part builders in `build/`: `types.ts`, `helpers.ts`, `hull.ts`, `canopy.ts`,
    `detail.ts`, `circuits.ts`, `engine.ts`, `wing.ts`), `assembly.ts` `burn()`,
    `legs()` and `craft()`),
  - the female runner's hair (`hair/`: `constants.ts` the styles and head
    scale, `maths.ts` clamp, ease and curve, `shells.ts` the hairline and the
    shells, `sheet.ts`, `strands.ts` the locks and cards, `close.ts` the close
    mesh, `assemble.ts` `tress()`, `sway()` and `hair()`; `men/` the man's
    short crop and full cut, made the same way over his painted scalp),
  - the HUD's pixel-art faces (`face/`: `constants.ts` the colours and sizes,
    `hunter.ts` the runner's head, `beast.ts` the xeno's, `sprite.ts` the
    frames, `light.ts` the key light, rim light and colour ramps that shade
    them, `mood.ts` `mood()`),
  - what a state change sounds, shows and shoots (`combat/`: `create.ts`
    `createCombat()` returns `{lock, step, frame}`; `state.ts` `CombatState`
    and `createState()`, one object passed to every stage; `step.ts`
    `stepCombat()`; `frame/frame.ts` `frameCombat()` runs the stages in order:
    `own.ts` hits, life, loops and vitals, `shots.ts` the own shots and heat,
    `others.ts` the other players, `world.ts` saber locks, forgotten players
    and flights),
  - input,
  - the other players' runner (`soldier.ts`: one gait per player, skinned each
    frame, plus the dash streaks; near and close his hands are the own body's
    `hands()`, lighter near, closed as `grasp()` says, the skin's sleeves ending
    at the wrist; far, mittens),
  - the limb a finishing katana cut takes off (`ragdoll/limbs.ts`: the piece thrown from
    the pose of the cut, falling and bouncing on the roof, the glowing caps and
    the stump's sparks; the split is `cut()` in `skin.ts`),
  - the limp body of a runner put down (`ragdoll/`: `create.ts` `ragdoll()`,
    `step()` and `posed()` balls at the joints, `collide.ts` against the
    brushes and the relief, `limits.ts` joint limits, `blows.ts` how each
    weapon throws it, `limp.ts` `limp()` takes the body over; client only),
  - the xenomorph on all fours (`fours.ts`: a gallop on a floor and a crawl on a
    wall, laid over the runner's pose),
  - the shared skeleton (`rig.ts`: joints, rest pose, forward kinematics),
  - the one-surface skinned body in the team colour (`skin.ts`: cross-section
    profiles weighted to the bones, the arms and legs sharing vertices with the
    trunk at the armpits and the crotch and the shoe being the leg's last rings,
    deformed on the CPU by dual quaternion skinning),
  - the face's moving parts (`face/features.ts`: the eyes' balls, irises and lids,
    pieces of their own on the head, and the channels `CH` that bend the rest
    head, each a field of small shifts baked per vertex and added by `skin()`
    before the pose: lids, gaze, brows, jaw and mouth, then the traits
    `lookOf(id)` draws for each player, with a skin tone `toneOf(id)`) and its
    life (`face/expression.ts`: a `Mood` read off what the player does, eased into
    the channels' weights, with blinks, a gaze on the aim and glances, seeded by
    the id),
  - the natural animation (`gait.ts`: walk, run and sprint cycles with planted
    feet, the other moves as springed poses, the double jump, landing and
    respawn read off the state changes) and its springs (`gait/spring.ts`: `damp()`,
    critically damped, and `sway()`, which passes its mark and settles: the lean
    into an acceleration in any direction; standing, the hips trail a turn of
    the look and the feet step round, a foot on the floor never spins or slides;
    sideways and backward the strides are quicker and shorter and the legs pass
    one before the other),
  - the own first-person body (`body.ts`: its own gait on the same skin without
    the head and hands, drawn fingers that curl, the head put at the camera,
    legs solved onto the planted feet, hands on goals placed in the view:
    hanging along the body out of view at rest, swinging with the stride on a
    run, on the katana's grip when it is in hand, drawn over a cleared depth),
  - the marine's laser sabre and shield (`gladius/`: `bearer.ts` who has it, `worn.ts` its
    pieces on him, `heard.ts` its sounds, `motion/` his poses; `WEAPON.md`);
  - the katana (`katana/`: `blade.ts` the model with its
    glowing edge and crackle, `wrist.ts` the wrist blade and its housing,
    `sword.ts`, `poses.ts` and `held()` and `ends()` for a hand, `keys.ts` the
    three cuts as keys of the grip and blade in the camera's space and
    `stroke()`, `progress.ts` `progress()`, which the own hands and the
    runners' arm share, `trunk.ts`, with `constants.ts`, `maths.ts` and
    `loft.ts`; the tests sit beside them) and its swing trail (`katana/trail.ts`: a ribbon
    fading in 0.15 s),
  - vertex helpers (`mesh.ts`),
  - camera feel (`play/effects.ts`: field of view, eye height, roll, speed lines),
  - the camera out of the head that watches the own glory kill from the side
    (`play/killcam.ts`), the killer's and the victim's (`play/victim/`: who
    kills him and the shot; `death.ts`: a death by a crawler, outside to the respawn),
  - a body down kept over the floor (`ragdoll/footing.ts`: a hand or a foot under it
    reached back onto it, then the whole body lifted, judged by joints and their
    radii, the heel and the shoe's tip; the user, 2026-11-17, the kneeling death
    went through the roof),
  - the glory kills' sounds (`sfx/gloryfx.ts`: cues on the ticks of the lock as the
    killer counts them, a few after the kill on the clock, sfx.ts's sounds at
    other gains and rates, a victim's cries in his voice; the fists' with
    `SOUND.SMASH`, a head bursting),
  - the xenomorph's glory kill as drawn (`xeno/feast/`: it climbs a little on its
    prey, its feet on his thighs and its claws on his shoulders, and bites his
    head from above, he bends back under it, poses alone), with the executions'
    poses: `xeno.ts`, `maul.ts`, `throes.ts`, `wrestle.ts` and `glare.ts` the
    xenomorph's and its prey's, `pummel.ts` and `sway.ts` the fists', `lunge.ts` the
    katana's, `prey.ts` and `suffer.ts` their victim's, `back.ts` the killers' backs
    and `flex.ts` the small motions over them all,
  - the flags and bases as meshes (`flag/flag.ts`),
  - the HUD (`hud.ts`: score, clock, flag states, markers, banner, end screen)
    with the markers' places (`hud/marks.ts`) and the events read off snapshot
    differences (`play/beats.ts`: flags, captures and tackles),
  - the deathmatch client (`deathmatch/`: `ranking.ts` the frags by player and
    the HUD's top five, `board.ts` the HUD lines, `result.ts` the winner or
    draw of the end screen and the announcer's line, `tally.ts` what
    `tinyFps()` gives an embedding page: `frags()`, `result()`, the `frag` and
    `end` events); `survival/look.ts` tells `isNeutral()` (no flag, white
    bases: survival and deathmatch) from `isSurvival()` (the horde, its wave
    and the 8 s down),
  - the survival mode's look (`survival/`: `look.ts` the neutral tint and the
    wave, `acid.ts` the pool of acid under a fallen xenomorph, `rot.ts` the
    bodies that go after `XENO_ROT`; `crawler/` the Husk, its latch on a head
    and its victim's struggle, `rise/` the zombie getting up from the body,
    `burst/` a crawler bursting as it dies),
  - the marks of molten metal a ball leaves where it bursts (`melt/`: `melt()`
    and `surface()`, fading from yellow through orange to red),
  - the lasting marks of shots on the world (`marks/`, a lazy chunk the renderer
    loads through `render/scars.ts` when the Details option asks for them: see
    [marks of shots](GRAPHICS.md#marks-of-shots)),
  - the two power-ups on the maps (`boons/`: `fury()` the double damage's
    crystal and `plate()` the super armour's gold cuirass),
  - the lights of each frame (`render/lights.ts`: the glow of the bases),
  - the synth,
  - the movement sounds and music (`sfx.ts`),
  - Web Audio with loops (`sfx/audio.ts`, what it renders before the first gesture in `sfx/ahead.ts`, the user 2026-11-20: levels in dB, a bus
    per group of sounds, `LEVELS`, and `GROUP` in `sfx/levels.ts`, set by ear in the menu's Audio
    panel (`MIXES` in `hud.ts`, each player's own kept in the browser by
    `mix()`, Reset back to `LEVELS`), a sound's own over it in `LOUD`, the dB of
    each call added; a placed sound through an HRTF panner, 6 dB less each
    doubling of the distance past `NEAR` 2 m, not played past `RANGE` 80 m; the sum goes through a safety-net limiter, `sfx/limiter.ts`: a compressor from -3 dB then a soft clip),
  - the players' spoken taunts (`play/taunt.ts`, the sprite in `voice/cast*.ts`),
  - the Dictator's fight's music (`sfx/boss/`, the user 2026-12-19: a final
    boss's, epic and frightening): three 8-bit variations of the palace's
    leitmotif (`PALACE` in `sfx/conquest/ends.ts`), throne at 75 bpm, saber at
    150, bunker at 175 a half step up, in a lazy chunk (`dictator.ts`; the Jarl's
    war theme and sounds in `jarl-fight.ts`, [Heard](JARL.md#heard), the Dreadnought's in `dread-fight.ts`,
    Kazehime's in `kaze-fight.ts`, [Heard](KAZEHIME.md#heard-2026-12-26)); keyed
    on `Snapshot.boss`, never on the map. `Audio.stage()` hands the music's bus
    over instead of the map's song; `cue.ts` renders a piece an idle period from
    the first boss snapshot; `player.ts` switches on the next bar line
    (`logic.ts`) through a one-bar fill while the last loop fades,
  - the crowd's excitement at the Dictator's fight, 0 to 1 (`boss/excite.ts`,
    `createExcitement()`: `see()` each snapshot, `level(now)`, `on()` for each
    stir, `'win'` held at 1; numbers in `boss/data.ts`), for the crowd's drawing,
  - the menus' theme before the match (`overture/overture.ts`:
    `createOverture()`, on its own audio context, closed once faded out),
  - the maps, modes and classes by key for an embedding page's menus
    (`catalog/`: `MAP_LIST`, `MAP_KEYS`, `MODES`, `roleNumber()`, `roleKey()`; a
    plain table, so the main bundle does not pull every map's geometry),
  - the movement sounds fed from events and strides (`sfx/foley.ts`),
  - the footsteps by surface and the landings by the height fallen (`sfx/surface/`: `surfaceAt` reads the brush top or the relief ground; `data.ts` holds the table and thresholds; the sounds are in `sfx/layers/steps.ts`),
  - the own player's wind (`sfx/wind/`: `data.ts` holds the tuned numbers; `createWind` sets a rush from 3 to 22 m/s, a whistle from 11 to 24 m/s and a buffet laid along the distance travelled; a jump of 2 m or more in one frame adds no distance),
  - the impact sounds of shots that burst on the world (`sfx/surface/hit.ts`: `surfaceHit()` maps the face hit to a material group, WADE at the water line; `combat/impact.ts` plays it for plasma bursts and flak pellets, pitch ±6 %, one play per material every 0.03 s; the sounds are in `sfx/layers/impacts.ts`),
  - the frame's vertices in a typed buffer kept from frame to frame
    (`verts.ts`),
  - the rigid pieces kept on the GPU and placed by the vertex shader
    (`render/store.ts`),
  - a runner's skin and armour posed by the vertex shader from a data texture
    (`render/flesh.ts`, its twin for the tests in `test/flesh.ts`),
  - the xenomorph's spine and tail,
  - ribs,
  - spurs,
  - feet,
  - toes,
  - tendons and eyes (`xeno/`, its skin `beast()` in `skin.ts`, its claws
    `hand()`'s)
  - what every vehicle shares (`vehicle/`: `chase.ts` the chase camera,
    `dust.ts` the wheels' dust, `wreck.ts` the damage arcs, the explosion and
    the wreck; `chase.ts`, `dust.ts` and `wreck.ts` re-export them),
  - Landfall's scenery (`landfall/`: `shore.ts` the sand, sea and horizon,
    `smoke.ts` the smoke and fires over the wreck, `water.ts` their GLSL (the
    sea, the sand's grain, the clouds, the smoke), `granite.ts` the granite
    fragment of the map's shader; `shore.ts`, `smoke.ts` and `granite.ts`
    re-export them; `src/client/landfall/landfall.ts` is the entry of the lazy chunk,
    not a re-export), and the wreck's paint in `hulk/paint.ts`,
- `src/client/gun/flak.ts` (re-exports `src/client/gun/flak/`): The flak
  shotgun's model and hold (the user, 2026-12-01): `fixed.ts` (action, fences,
  strap and lever, guard, triggers, stock), `barrels.ts` (the barrels that tip
  open about the hinge), `collar.ts` (the collars and their ember slits),
  `engrave.ts` (scroll engraving, close level), `shape.ts` (the Blender
  blockout's axes, rings and sweeps), `constants.ts` (where its parts are),
  `paint.ts` (steel, walnut, brass, embers), `glsl.ts` (the brushed steel and
  walnut code spliced into the scene's shader), `clip.ts` (the speed-loader clip
  that carries the two shells), `hold.ts` (the butt and muzzles, the break-open
  through a reload, the shells)
- `demo/`: Demo page

## Kit

The shared methods every model and map reads its data with
([refactor plan](REFACTOR.md)). Use them instead of a local copy; a missing
primitive is added here, by the kit's owner, not beside the piece that needs it.
Each function names the call site whose operation order it keeps, so that site
ports with the same floats (`test/fingerprint.ts` proves it).

- `src/shared/maths/` (deterministic, DOM-free, the same bits on every engine):
  `hash.ts` `hash(x, y, s)` integer lattice hash to [0, 1); `noise.ts`
  `noise(x, y, s, p?)` value noise (tiling every `p` cells when given) and
  `fbm(x, y, s, o, p?)` its octaves; `rng.ts` `rng(seed)` (mulberry32) and
  `lehmer(seed)`, `LEHMER` (Park–Miller integers), `lcg(seed)` (Numerical Recipes, to [0, 1)); `clamp.ts` `clamp(v, lo, hi)`.
- `src/client/shape/` (the geometry kit, STRIDE vertices of `mesh.ts`, whose
  names stay where they are):
  - `vec.ts`: `along`, `neg`, `blend` (a number list moved part of the way to another), `pow` (a signed power, the superellipse's), `lerp` (a number moved part of the way to another).
  - `emit.ts`: `vertex`, `against`, `cells`, `quad`, `mean`, `layer`.
  - `normal.ts`: `slopes` (central differences), `gridNormals`.
  - `grid.ts`: `grid` ((u, v) tessellation, seraph's corner order), `Vert`.
  - `sweep.ts`: `frames` (twist-free, optional steer), `section`
    (superellipse ring), `skin` (smooth), `facets` (flat), `tube`, `Paint`.
  - `lathe.ts`: `lathe`, `ring` (torus), `rod` (capsule cut flat).
  - `solid.ts`: `box`, `disc`.
  - `textured.ts` (map scenery on the map textures, the palace's first): `lightOf` (a tint's light in
    the palette), `texQuad`, `normalOf`, `texWall`, `texLevel`, `texPrism`, `glowQuad` (layer -2), `texSweep` (a plan swept up a
    profile), `stadium` and `circle` (plans, fluted or not).
  - `cache.ts`: `once(key, make)`, `Lod`.
- `src/client/drawn/` (drawn strokes for the procedural textures, the user, 2026-12-19):
  `stroke.ts` `ink(n)` a tile's weight mask, `dab`, `line` (wobble, weight, pen lifts, wrapping),
  `rivets`, `crack`, `chip`, `arc` (a dent's rim), `streak` (rust's drips), `inked` (a channel
  mixed toward the ink), `stain` (a layer mixed toward a colour tinted by its texels);
  `data.ts` the ink's colour and the pens. Made at load; Highline's surfaces use it
  (`highline/surface/`), and Tranquility's base panels on the moon's own copy of the shared layers
  (`moonbase/drawn.ts`, `Decor.layers`), and Landfall's metal and wood on its own copy
  (`landfall/drawn.ts`).
- `test/fingerprint.ts`: `fingerprint(floats)`, the float count and a hash of
  the Float32-rounded values (signed zeros equal), for parity harnesses.

## Whose emblems the bases show

`crestsOf(mode, factions)` in `src/client/emblem/crests.ts` decides red's and
blue's factions for any map (the user, 2026-12-23). In the conquest
(`TinyFpsOptions.factions`) red, the lone human's team, has the player's
faction and blue the rival's (`Pending.enemy`); against mercenaries or rebels,
the first faction of `FACTIONS` that is not the player's (a base never has two
emblems); in survival, none for blue. Outside
it, capture the flag and the landing (its bunkers' banners) show Krigare for red and Terran for blue; every
other mode, tactics included (`TinyFpsOptions.goal`), shows none.
`play/entry.ts` asks with the roster's mode and `decor()` hands the pair to
`MapScenery.load`. A scenery that shows crests says so (`MapScenery.crests`,
Tranquility, Highline and Landfall for now): `decor()` keeps one build a map, the last pair's,
and builds it again for another; the others are built once whatever the pair.

## Lazy chunks

The entry (`dist/index.js`, from `src/client/index.ts`) holds what the menu's
first picture needs and what the simulation, the prediction and combat use.
Code a player only needs later comes in a chunk of its own, loaded with
`import()`; each chunk has its gzip budget in `LAZY` of `scripts/size.mjs`.
The loading bar waits for every chunk a match uses (the user, 2026-12-23):
what `play()` loads goes through `loads.wait()` (`play/loads.ts`), for
`LOADS_MAX` (15 s) at most after the first frame drawn.

A deploy gives the chunks new names, and a page open since before it still asks
for the old ones. `scripts/keep-assets.mjs` (`deploy-pages.yml`) keeps the
replaced files online for two days, 300 MB at most, listed in the site's
`kept.json`. A map's, the classes' or the weapons' chunk that still does not
load stops the match: the loading screen says so and offers to reload
(`Loader.lost()`, 2026-12-24).

- `classes` (`src/client/classes/classes.ts`): the ninja's, the xenomorph's
  and the Hunter's pieces built once and the code that poses them each frame
  (the user, 2026-12-07). `classes/kit.ts` holds `kit`, an object typed from
  the chunk with `import type` and filled when it is in: the entry calls
  `kit.ninja.…`, `kit.hunter.…` and never imports the class files at run time.
  `loadClasses()` (exported by `index.ts`, memoised) starts the load after the
  menu's first paint; `play/entry.ts` awaits it before a match, the lobby's
  portraits wait with `withClasses()`, `createRenderer()` throws without it,
  and the tests' setup fills `kit` at once (`test/classes.ts`). A class can be
  switched mid-match and the renderer draws it synchronously, so the whole
  chunk is in before the match starts. What the simulation needs of a class
  (its `Kit` numbers, `xeno/crawl.ts`) stays in the entry.
- `weapons` (`src/client/weapons/weapons.ts`): the weapons' and vehicles'
  drawing code: a melee hit's scars and blood (`melee/`), the wrecks' debris
  and smoke (`vehicle/wreck.ts`), the tracer (`beams/`, with `rocket/`, the
  tesla's draw side in `tesla/`, the ninja's flight, smoke and bomb fuse) and
  the vehicles (`rover/`, `craft/`, `vehicle/` but `targeting-physics.ts`)
  (the user, 2026-12-07), then the runners and the guns (the user,
  2026-12-07): the own body in first person (`body/`), the runners in third
  person (`soldier/`, `katana/`, `duel/`, `gait/`, `ragdoll/`, `helmet/`,
  with `tesla/convulse.ts` and `xeno/feast/constants.ts` that only they read),
  and the guns (`gun/`): the racks' weapons (`render/props.ts`) and what
  `combat/` reads of the gun in a hand, its aim, cues and muzzles, all through
  `arms`, read inside functions (a module-level read would run before the
  chunk is in). The numbers the entry reads stay there, in data files:
  `tesla/constants.ts`, `soldier/data/runner.ts` (`GRIN`),
  `soldier/data/hunter.ts` (`HUNTER_GEAR`, the lobby), `gun/data/paint.ts`
  (`ARC`, the vertex shader), `gun/flak/glsl.ts`, `body/constants.ts` and
  `gait/maths.ts`, with the few small files combat, the HUD and the netcode
  call (`gait/fists.ts`, `gait/spring.ts`, `helmet/constants.ts`,
  `ragdoll/blows.ts`). Landfall's dead, the bunker's man
  (`bunker/corpse.ts`) and the airliner's pilot (`hulk/pilot.ts`), are
  runners built through `arms` too, so Landfall's loader
  (`landfall/scenery.ts`) awaits `loadWeapons()` with its own chunk rather
  than pull a copy of the runners' code into it. The same
  pattern as `classes`: `weapons/kit.ts` holds `arms`, typed from the chunk
  with `import type`; `loadWeapons()` (exported by `index.ts`) loads it next
  to `loadClasses()`, `play/entry.ts` and the lobby's portraits wait for both
  chunks (`withWeapons()`), `createRenderer()` throws without it, and the
  tests' setup fills `arms` in a `beforeAll` (`test/weapons.ts`; a test that
  builds through `arms` while its file is collected awaits `loadWeapons()`
  first). What the simulation uses (`shared/ship`, `shared/rover`,
  `src/shared`, `play/predict.ts`) stays in the entry. The kit's shape helpers
  that only the guns used in the entry (`shape/emit.ts`, `grid.ts`,
  `sweep.ts`) now come in a chunk the weapons share with Landfall's and
  Seraphfall's, counted in each.
- `kills` (`src/client/glory/kills.ts`): the glory kills' moves in the killer's
  eyes and as the others see them (`glory/`), and the xenomorph's own view of its
  kill (`xeno/feast/eyes/`) (the user, 2026-12-27; before, in `classes`).
  `glory/kit.ts` holds `glory`, typed from the chunk with `import type`.
  `play/entry.ts` asks for it with the classes and waits for it before the
  renderer's builds, every mode included, then runs each move through once behind
  the loading bar (`glory/warm.ts`). Like `brood` it may be missing: every use is
  guarded (`glory.x?.()`), `play/parts.ts` makes the two views with `landed()`,
  and a match whose chunk did not load starts all the same, its kills drawn as
  before the moves and watched from outside. The tests' setup fills `glory`
  (`test/glory.ts`). A new move goes in `MOVES` (`glory/moves.ts`); what the
  runners' code calls of it goes in `kills`.
- `survival` (`src/client/survival/survival.ts`): what only runs with a crawler
  or a zombie (the user, 2026-12-13): the crawler's model and grip, its burst,
  the man's struggle and the zombie's rise, the victim's death camera and the
  leap's cry. `survival/kit.ts` holds `brood`, typed from the chunk with
  `import type`. Only a survival match loads it: `play/entry.ts` asks for it
  while the character screen shows, waits for it before the match and warms it
  up with the renderer (`survival/warm.ts`), a mid-match join included. Unlike
  `kit` and `arms` it may be missing in a match: every use is guarded
  (`brood.x?.()`), `landed()` makes a thing once the chunk is in, and after a
  failed load the match starts with the crawlers shown as the xenomorphs they
  play as while `withBrood()` tries again. Chrome remembers a failed `import()`
  until the page reloads, so there the fallback lasts the match. It reads the
  other chunks' helpers through `kit.poses` and `arms`, never by import, which
  would move them to a chunk of their own. The tests' setup fills `brood`
  (`test/survival.ts`).
- The maps' scenery (`decor()` in `render/scenery/decor.ts`, see the layout
  above): `moonscape/tranquility.ts`, `landfall/landfall.ts`,
  `seraph/seraphfall.ts`, `highline/highline.ts`. Each brings what the
  renderer draws only on its maps (the user, 2026-12-07): its shader code
  (`Decor.shader`), Seraphfall's motes (`Decor.motes`), Highline's traffic,
  skyline, street and trees (`Decor.traffic`, `Decor.city`), Landfall's sand,
  sea and smoke (`Decor.sand`, `sea`, `smoke`), and the stations' button and
  lamps (`Decor.station`, `station/draw.ts`, in a chunk Tranquility's and
  Landfall's share; `play/match.ts` hands its decor to `createParts()`). Without
  its chunk (a failed load: `BARE`) a map draws its brushes plain. What the
  simulation reads stays in the entry (`shared/beach`, `shared/moon`,
  `shared/seraph`, `shared/highline`), and so do the four registrations.
- `generators` (`src/shared/gen/generators.ts`): the maps drawn from a seed,
  which only the conquest's lesser territories play (the user, 2026-12-16).
  `gen/registry.ts` holds the table `mapOf()` reads; `gen/load.ts`
  `loadGenerators()` fills it once, and only the client imports it: `tinyFps()`
  puts `mount()` off until the chunk is in, and the conquest (`demo/conquest/`)
  its fight. The local host's library carries no generator: the page hands
  `localSocket()` the map it drew, the very object the client builds from, and
  its room plays it. Without the chunk or that map a seed plays the hand-made
  map, with one warning, host and client alike. The tests' setup loads it
  (`test/gen.ts`).
- The caves (docs/CAVES.md), the conquest's first level alone, in two: `level`
  (`src/shared/caves/level.ts`), their map, and `host`
  (`src/shared/room/caves/host.ts`), what their room runs: the ambushes and
  scenes, the brood's ways over the ceiling and its moves there.
  `caves/registry.ts` holds both, typed from the chunks with `import type`:
  `mapOf()` reads the map, a room of the caves calls the host's functions
  through `Room.den` (undefined in every other room), the brood's bots get their
  `stalk` and its kit its `ceiling` moves from there. The page awaits
  `loadCaves()` before it mounts the match and says so when it fails; the local
  host awaits `loadCavesHost()` before it makes the room and closes the socket
  when it fails; a `Room` of the caves made without it throws. The server and
  the room entry have no chunk to wait for: `readyCaves()`. What his page
  predicts with stays in the entry: `caves/state.ts`, `step.ts`, `kit.ts`,
  `data.ts` and the wire. The tests' setup loads both (`test/gen.ts`).
  The page's own part of them, the brood's poses under a ceiling
  (`xeno/hang/`), the scenes
  (`caves/scene.ts`), comes in their scenery's chunk (`src/client/caves/caves.ts`
  `part`) behind `cavesKit` (`caves/kit.ts`), filled before the match's first
  frame and empty on every other map: a xenomorph has no `Fours.hang` there.
  What they share with the classes' chunk goes through `kit.poses`, as
  survival's does. A test of them loads it: `beforeAll(loadCavesKit)`.
- The Dictator's guards (`src/client/guards/index.ts` `part`: outfit, moves,
  halberd, its light and sounds, their GLSL) behind `guardsKit`
  (`guards/kit.ts`), on the maps they are met on (`guarded()`): the caves, whose
  loader brings it with theirs, and the palace. Their chief comes with the
  caves' chunk, which hands him over (`guards/led.ts`).
- Smaller ones: `hud/cast-art.ts` (the classes' pixel-art tiles on the
  character screen), `vehicle/targeting.ts` (the vehicles' aim, on a map with
  rovers or ships), `assault/gunpost.ts` (the landing's bunker guns drawn, their
  prompt and heat bar, on a map with the landing's places), `assault/shells/`
  (the landing's shell fire: marks, bursts, craters, and its sounds banked) and the voice
  sprites (`voice/`, never in the main bundle).

`npm run lint:lazy` (`scripts/lazy.mjs`, in `npm run lint`) keeps them apart
before a build does: it fails when an entry (`client/index.ts`,
`local/index.ts`) reaches a chunk's root, or a file that root imports, through
run-time imports, and prints the chain of imports to undo. A file a root shares
with the entry on purpose (a hub, a constant the renderer reads first) is listed
in its `SHARED` with the reason. To move code out of the entry: import it from
the chunk's root, reach it from the entry through the chunk's registry only
(`kit`, a scenery's `load`), keep the import that types the registry `import
type`, then lower the entry's budget and set the chunk's (see
[performance](PERFORMANCE.md#the-entrys-weight)).

## Implementation notes

### The host is authoritative

the Node server or the local host tab.

### Inputs, not positions

the client sends one `Input` per step (12 bytes, 60 Hz): held keys (10 bits:
forward, back, left, right, jump, sprint, dash, crouch, fire, blade), yaw,
pitch, a u16 `seq`, and the `view` tick it draws the others at. The host applies
each input on arrival with `move()` and acks the last seq per player in the
snapshot. A bank of `INPUT_BURST` inputs per player stops speed hacks.

### The client predicts

its own player: it applies its inputs at once, and on each snapshot resets to
the host state and replays the unacked inputs. Other players are drawn
`INTERP_DELAY` (100 ms) in the past, interpolated between snapshots, on the
host's timeline (`play/clock.ts`): each snapshot at its tick, the local clock's
offset over it the lowest of the last one to two seconds, so the network's
jitter does not show as their stutter. The view tick each input carries for
`rewind()` is read off the same timeline, and so are the others' balls
(`Predictor.stamp()`).

### Snapshots

at 30 Hz (`SNAP_EVERY` 2 of `TICK_HZ` 60): a 5-byte head (type, tick, player
count, vehicle count: a byte each since Tranquility's eight vehicles,
`MAX_ROVERS` 15), 47 bytes per player (position, velocity, the grabbed ledge,
look angles, the last acked seq, the movement mode, the time in it, the wall
side, the jumps and dash left and their timers, the stumble timer, and the gun
and the katana: hp, cool, ammo, down, blade, wield, zap, the swing and its cut,
the shot and hit counters: all a `step()` needs to continue from; the spare bits
of the dash and stun bytes carry the id of the player who tackled,
`SnapPlayer.by`, which is no part of the movement; the last byte is the limb a
finishing cut took off, `lost`, for the drawing; while he is down the gun's
`charge` byte, 0 then, carries how he fell instead, `fell`: the `FALL` in bits
5-6, the hit's way in 32nds of a turn in bits 0-4, `felled()` in `gun.ts`, and
in bit 7 `shred`, a Hunter's kill that took the head and all four limbs, decoded
by `down`, so no byte more), then the match: 8 bytes (captures of red and blue,
the clock in whole seconds with an over bit, the packs there as a u32 bitmask:
the health packs first, then the ammo packs) and one state byte per flag, with
the carrier's id when carried and the resting place and the seconds left when
dropped, then the zone's byte (`protocol/zone.ts`: king of the hill's holder
plus one, 0 in every other mode). Both flags home is 11 bytes over the players. Then the plasma balls,
only when any flies: a count byte and 10 bytes a ball (id, shooter and burst
bit, place in 1/32 m, yaw and pitch in a byte each); a burst ball is sent once
more, where it burst. The end of a match is a text message (`end`: the score and
each player's name, team, captures, frags and returns).

### Maps and the host

the room plays `MAPS[rules.map]`, or the `WorldDef` given to its constructor.
`src/shared/maps.ts` holds the four maps by key (`mapOf()`, `mapKey()`: an
unknown key is Highline):

Key / `WorldDef` / Entry file (its pieces) / Client scenery (`WorldDef.scenery`,
`decor()` in `render/scenery/decor.ts`, entry in `maps/sceneries.ts`) / Air and song (`AIRS`, `SONGS`) / Doc

- `highline` / `HIGHLINE` / `src/shared/map.ts` / none of its own: the city, the
  street and the skyline / no air, `sky()`: `PLAN.md`
- `tranquility` / `MOON` / `src/shared/moon.ts` (`moonbase.ts`; the tables in
  `moon/layout.ts`, `moon/sites.ts`, `moon/cracks.ts` and `moon/dome.ts`, the
  generators in `moon/rift.ts`, `moon/rocks.ts` and `moon/hall.ts`) / `'moon'`: the
  lazy chunk `src/client/moonscape/tranquility.ts` / no air, `moon()`: `MOON.md`
- `landfall` / `BEACH` / `src/shared/beach.ts` (re-exports `beach/`) /
  `'beach'`: the lazy chunk `src/client/landfall/landfall.ts` / `LANDFALL`,
  `tide()`: `BEACH.md`
- `seraphfall` / `SERAPH` / `src/shared/seraph.ts` (re-exports `seraph/`) /
  `'seraph'`: a grey box so far, its brushes alone under the sky, no chunk /
  `SERAPHFALL`, `dirge()`: `SERAPH.md`

The demo's join page has a card per map (`demo/index.html`, its picture in
`demo/maps/<key>.png`, its words the def's `tag`, `name` and `lore`), and the
server takes `MAP=<key>` (`src/server/cli.ts`). The host is the player in the
room the longest (`Player.since`); only his `{ t: 'map', map }` counts, kept as
`next` and loaded (`Room.load()`: new world, `Ctf`, packs, history) at the next
match start or when the room empties, never mid-match. The roster carries `map`,
`host` and `next`. The client's `tinyFps()` owns the socket; `play()` is the
scene of one map behind a socket of its own, and a roster with another map
destroys it and mounts the new map on the same connection (no second join). The
game's menu offers no map (the user, 2026-11-13): the HUD has no map picker, the
map is the join page's choice (the room still takes a host's `{ t: 'map' }`).
There is no level progression outside conquest: its rooms alone (`Rules.ranked`,
the roster's `ranked`) give the player's permanent rank's weapons and health at
each spawn, lay no racks (`World.ranked`) and keep the class for a match
([ranks](WEAPON.md#ranks-conquest-only-the-user-2026-12-16)). Health, the gun,
the racks and the packs are the weapon (`WEAPON.md`, below).

### Bots

(`bot/`, `nav.ts`, `Room.fill()`): `rules.bots` (`BOTS` on the server, the
demo's Bots choice) fills the room up to that many players while a person is in
it, the teams even: a bot comes on the smaller team and leaves the larger one,
gives its place to a joiner and comes back when he leaves, and goes with the
last person. A bot is a `Player` with a `bot` and a connection that drops what
it is sent; the room calls `think()` for each in `tick()` and applies its input
like a client's on arrival (`apply()`), so nothing on the wire changes.
`PlayerInfo.bot` marks it in the roster, its name ends in "(bot)", it never
hosts and `size` leaves it out. The bots take the marine, the ninja and the
xenomorph in turn by name (`BOT_ROLES`; the moon's ninja is an astronaut,
`roleOf()`); a bot is handed its `Kit` (`Sight.kit`): one whose class takes no
gun (the xenomorph) skips the rack and runs at an enemy in sight within `HUNT`,
and one that jumps unlike the marine steers every leap in the air to come down
on its point, as the moon's `land` legs. An id a bot lets go of is not given
again in the same tick. A bot plans its way only on a floor, keeps a leg's keys
until it lands, and shoots only off a leg (a jump's run-up keeps its sprint); it
steps aside while it shoots, never toward a drop, they play as a team
(`squad()`, `BOTS.md`, the user 2026-11-20): each tick a team's bots share out
chasing the enemy carrier, returning a lying flag, escorting their carrier,
helping a teammate who is low with an enemy on him, guarding home (a round about
the flag, `patrol()`) and attacking, a bot that is low goes for a health pack
close by (`Sight.packs`), and the enemy on a carrier or a low teammate is shot
first; a carrier runs rather than fights, and a straight walk stops at the void
or a drop that hurts (`FALL_SAFE`). The moon's three routes are the bridge, the
west long jump and the east stones (`CROSSINGS` in `nav.ts`, a `leap` with
`land` comes down on its point), so bots spread over the rille. Its way is
`path()` on the mesh: the corners pulled straight through the portals, a link's
legs flown as the tests fly them; in the air off a drop or onto a box it steers
to come down on its point and starts no leg (`alight()`), and a link it came
down off costs more for the room's life (`Edge.fails`). It boards a ship from
before its nose (`NOSE` in `sortie.ts`): the wings held it off the side. They
fight after UT2004's bots (`BOTS.md`): a character per bot (`personaOf()`: aim,
reaction, Jumpiness, strafing, ducking) scaled by `Rules.botSkill` (0 to 7,
`BOT_SKILL` on the server, the demo's Level slider); they fight fair (`BOTS.md`,
the user 2026-11-20: they were too good): an enemy is noticed within `VIEW` of
the look or `HEAR` round it, the first shots at a new one pass beside him
(`warn`, `PAST`), at most `TOKENS` bots shoot to hit one enemy
(`Sight.hunters`), the aim wanders and reads a speed late; `dodge()` strafes,
jumps and dashes aside in a fight, `evade()` dashes across the way of an enemy
ball that would pass within 1.3 m; `walk()` goes round walls and drops by the
nearest open turn, jumps onto low boxes, dashes on long wide straights, turns
its look a little each tick (a leg of a route and the carrier turn at once), and
stands rather than step into the void. A change to them is judged on 24 bot-only
matches or more against master (`npm run botmatch`, `BOTMATCH_MAP=tranquility`
for the moon): one match is noise. To debug one, B in the game looks through its
eyes (`play/watch.ts`): the client sends `{ t: 'watch', id }` and the room answers
ten times a second with its `view()` (`{ t: 'bot' }`: why it goes where it goes,
its way as points, the point it goes to, what it is doing, the enemy it fights,
the keys it pressed); the view is drawn from its eye, the own player as one of
the others, its way over the frame and a panel; B again for the next bot, then
the own view.

### Highline

(`map.ts`, step 9): 94 by 240 m, a 26 m tower at each end (flag, eight spawns,
cover), three routes between them at three heights and speeds, the plaza in the
middle (see `PLAN.md`, the step 9 rules, for the layout). To change it: edit
red's `half` or the `centre` list, nothing else; the blue side is the flip. Keep
a crack between two brushes either closed or at least a body wide, keep every
ledge to climb 2.2 m or less above the roof it is caught from, and keep a metre
of air between a ledge and the roof next to it so the hanging body has room. The
routes are data in `src/shared/routes/` (legs of `go`, `leap`, `slide` and
`hang`, `routes/legs.ts`), flown with the real physics by the tests
(`test/routes.ts` on `test/pilot.ts`) and by the bots, so a move of a brush
shows at once as a leg that no longer lands; change a leg's numbers only after
looking at where the player really lands.

### Characters

(`BODY` in `types.ts`, `BUILD` in `rig.ts`): the man (0) or the woman (1),
picked on the game's title screen, not on the demo's join page (the user,
2026-11-14), or passed in (`TinyFpsOptions.body`, the join frame's `body`,
`PlayerInfo.body` in the roster, absent for the man so an old roster is
unchanged). The look only: the simulation, the hit cylinder and the eye height
do not know it. Her skeleton is `RESTS[1]` (a `Pose` carries its `rest`; copies
must keep it): the man's legs under a trunk 3 cm shorter, narrower shoulders,
shorter arms. Her skin is the man's vertex for vertex (`retarget()` in
`skin.ts`: volumes shaped on his rest mesh, then each joint's `SCALE` about its
bind), kept as `Skin.u` so `armor.ts` cuts the same plates on her. Her face is
carved by the same functions with `fem` on; her hair is `hair/` (five styles
by id, on the head joint, nothing under a helmet); the man has a half-smoked
cigarillo in the corner of his mouth (`soldier/cigar.ts`, the user 2026-11-14: on the
head joint, 8 mm wide and 5 cm out of the mouth, a band, ash and a glowing
ember, layer -2; 4 sides near, 10 close, none far; not on her, under the ninja's
guard or a helmet, nor once he is down). `Renderer.wear()`, `Body.wear()` and
`Hud.wear()` take the roster's choice; a function that takes a build as a second
optional argument must not be passed to `map` (the index would be the build). On
the moon she wears her own helmet (`helmet/helm.ts`: a smooth dome, a dark T visor
framed in the team's colour, a V carved in each cheek, its top edge rising to
the back under the ear (`CUT`), a crest in the team's colour, ear caps and a
stalk on the right one; no hose), and her chest plate has a round dome each side
(`DOME` in `armor.ts`, over `BUST` in `skin.ts`): the user asked for both, to
tell her from him at a glance. The chest plate is moulded (`moulding()` in
`armor.ts`): set off to a smooth shell fitted once per build on the near skin,
not along the skin's facets, its corners under the armpits cut away (`ARMPIT`);
where a skin does not face out from the trunk (the eye's skin's cap over the
shoulders) or lies round past the fit (`FIT`) it falls back to the plain offset.
A moulded plate is cut on pieces finer than the skin's at every level (its
outline went in steps on the near skin), and a skin triangle wholly `REACH` past
a plate's sides is never cut for it: at the middle of the back the angle is +180
or -180 by a hair, and slivers stood off there. The marine's shoulders have a
bell each (`armor/bell/`, `BELL`: a round shell at the arm's joint, meshed in
`pads.ts`), hers at four fifths of his, bent by the shader (`Sm` 7, `bend()` its
mirror) from the trunk at its inner edge to the arm's swing at its rim (`HANG`). The astronaut is the one drawn with no plate colour
(`armor()`'s `plate` absent, not the ninja): his plates are a shade under full
white (`WHITE`, they burnt out in the moon's sun), with details of his own
(`ASTRO_DETAILS`, a triangle's `ASTRO` bit): rank bars on the left of the chest,
bands round the wrists and a patch on the left biceps in his team's colour
(`ACCENT`, swapped for `armor()`'s `accent`), a control panel and keys on the
left forearm, rivets on the belly's plate, grooves down the thighs; and a band
of his team's colour round each bell (`BAND`, `pads()`'s `band`). The marine's
(the user, 2026-11-14): a thinner biceps plate (`BICEPS.off`) and the forearm's
cast straight, a flared rounded square round the arm rather than its muscles
(`CAST`, `casting()`, a corner set off as a moulded one); smaller oval shoulder
blade plates (`BLADE`); the gusset plain black (`CLOTH`); a tab down the middle
of the chest plate's bottom that the belly's plate, as wide, is notched round,
GAP apart (`CHEST`), the belly smooth; the briefs' strap climbing over each hip
(`BRIEFS.hip`) and the seat one block, the plate set off further over the cleft
so both halves meet (`SEAT`, `seat()`, a swell that takes the rest point's z);
details of his own (`MARINE_DETAILS`, a triangle's `MARINE` bit, in their own
colours on any plate): dark glossy boxes with walls and lit buttons (layer -2)
on the left of the chest, the back, the thighs and the left forearm, grooves
across the small of the back; on his gloves a finer wrist strap (`STRAP`) with
lit buttons in place of the buckle (`hand()`'s `lights`); the forearm's three
buttons stand alone on the plate.

### Armour wear

(`render.ts`, the user 2026-11-15): every class's armour is scuffed by the scene
shader, no texture: grime, browner and heavier toward the legs; paint chipped to
a dark, shiny metal, in clumps (a plate here worn, one there near new) and more
on edges; thin light scratches; a faint orange peel; a varnish that dulls in
smudges. It sits on the plates' rest pose (the store's mode 2 hands `Rp` on) or
a rigid piece's own frame (bells, pads, crotch, helmet, pack), so it never
slides as he moves; the chips thin out and the scratches go with distance.
`soldier()` sets `Draw.w` on the armour's pieces only (never the skin, nothing
he holds); it shows on the glossy and gold layers (`GLOSS`, `GILT`); the CPU's
way (a runner coming apart, the own body) draws them clean.

### Hair

(`hair/`, the user 2026-11-15): seen close (`lod` 3) her hair is strand cards
layered as in recent games over its shell, drawn in a little and dark
(`closeOf()`): a dense base that never moves, clumps of which a share moves,
thin flyaways that all do, and cards wound round each lock (tail, bun, braid,
face strands, Catmull-Rom along their paths). It is kept on the GPU, the store's
mode 3: the vertex shader colours it, swings it with the run and flutters each
strand on its own phase; `swayOf()` (`render/store.ts`) is the same sums for the CPU (a
runner coming apart) and the tests. The fragment shader cuts each card into
strands with alpha to coverage, read off its layer (`CARD_BASE`, `CARD_STEP`:
the card's id and where across it), and the depth passes leave the cards out.
Every hair, hers at any level and his region of the skin, carries in its layer
how far along its strand it is (`HAIR_ROOT`, `HAIR_SPAN`): the shader takes the
strand's way from that band's gradient for two shifted highlights (Kajiya-Kay)
and streaks. Near and far she keeps the shell, a loose style's lower part
swinging with the run.

### Skin texture

(`render.ts`, the user 2026-11-15): bare skin posed by the shader (mode 1:
`BARE_REGIONS` of `skin.ts`, as far as the ninja's hood leaves it bare) takes
`SKIN_LAYER`, and the scene shader gives it, on its rest place (`Rp`, so it
never slides): pores and grain that go with distance, a mottling of 1.5 and 4
cm, a soft terminator that runs red (light scattered under the skin), a sharper
oily sheen in place of the plastic highlight. Each runner's id (`Flesh.seed`)
gives his marks, the same on every screen: moles, a few red spots and, for some,
freckles on the face, and up to two scars on the head (a pale raised line, some
with stitch marks). The CPU's skin (the own body, a runner coming apart) stays
at -1, plain.

### Title screen

(`hud.ts`, the `<aside>` shown without the pointer lock): a panel over the
dimmed view, with a menu on the left (`TABS`: Game, Controls, Audio: a slider in
dB per bus of sounds), the Game panel (the character, the mode in `GOAL`'s
lines, the map's `name`, `tag` and `lore` from its `WorldDef`) and the Controls
panel built from `CONTROLS`, whose codes must cover `CODES` of `play/input.ts` (a
test says so: a new key goes in both). The panel takes its own clicks; its
orange button (`createHud`'s `play`) and the view round it start the game. The
character (the user, 2026-11-12): one live picture of the own player
(`Renderer.portrait()`: his runner alone in the map's sky, at ease and
empty-handed, copied into a 2D canvas before the real frame, no image file),
beside it the body (`CAST`), the skin (`TONES`) and the haircut (`HAIR_NAMES`,
each chip with a head shot of him wearing it: `portrait()` with `HEAD`; none
under a space helmet), then the class (`ROLES`), the ones the map does not offer
hidden (the user, 2026-11-17: not greyed out). The xenomorph has none of the
three (the user, 2026-11-16: no style, no gender): `lit()` hides them while it
is picked, the choices kept for another class, and it is drawn on the man's
skeleton whatever build was picked (`buildOf()` in `kit.ts`); its picture
threatens rather than stands at ease (`Runner.menace`, `menace()` in
`soldier.ts`: bent lower, the head forward, the claws brought ahead). Any change
sends the whole `Choice` as `{ t: 'body', body, tone, hair, role }`: the room
keeps what it knows (`chosen()`), changes `PlayerInfo` at once and sends the
roster; `local/` keeps it in the join it replays to a new host. Once the player
has been in the game, Escape opens the pause menu instead (`PAUSE`: Resume,
Controls, Character, Audio, Quit): Controls and Character show only that part of
the panel with a Back button, Quit emits `quit` from `tinyFps()` (the demo goes
back to its join page).

The character screen (`hud/lobby.ts`, the user, 2026-11-24) comes before all that
when `tinyFps()` gets `cast: true` (the demo always, but with `?cast=0`): the
whole page, a tile per class the map offers on the left (a few words, `TRAITS`,
and a pixel-art portrait of each, the user's own pictures since 2026-12-29: 128 × 128,
head, shoulders and chest in a fighting pose, `hud/cast-art.ts` loaded on demand and
drawn at its own size, smoothed when the page shrinks it; `scripts/art/export.py` writes it from the pictures; `scripts/art/modes.py` writes `demo/mode-art.ts`, the title page's three game mode pictures), a live
picture of the whole runner in the middle (a third of the width; the tile shows
the class's name, which is the picture's aria-label), and a description panel
beside it (the user, 2026-12-12): body, skin and haircut on top, then plain
lists of its strengths and weaknesses. Under 900 px of container width the
panel goes under the picture and scrolls. Start in the middle at the bottom (Enter too). The first skin is the
default; the last choice is kept in the browser (`tiny-fps-cast`). Nothing of
the match is built and the room is not joined before Start: the pictures have a
renderer of their own over a studio (one brush under the map's sky and sun),
each class drawn with its own id (the renderer keeps a player's skin by id), and
destroyed on Start. Start sends the join with the whole `Choice`, emits `start`
and mounts the scene behind the loading screen; the title screen then opens on
the pause menu, READY over Play, since the pointer lock still needs a click. In
the match, the pause menu's Character opens the same screen again over the game
(the user, 2026-11-25; `Again` in `hud/lobby.ts`, `recast` in `createHud()`), on
what the player wears, with Apply for Start (it sends `body` with the whole
`Choice`) and Back or Escape to change nothing. It then makes no renderer, the
game's staying the only one: each frame of the game offers it (`Lobby.paint()`),
and draws the big picture of the choice shown, applied or not, with `portrait()`
before the view, 30 times a second at most. The tiles are a line of words each,
without head shots, and the logo's place is left empty. Without `cast: true` the
pause menu's Character still opens the title panel's part. In a ranked room
(conquest) the pause menu has no Character: the class is kept for the match.

### The human body

(`skin.ts`, the lofts `TRUNK`, `LEG`, `ARM`; the user, 2026-11-17 and 18, on the
ninja): muscled legs (a full thigh, a lean knee with its cap, a calf), round
buttocks and thighs, boots (a lip under the knee, a round toe box, a thick
sole), muscled arms (a biceps, a narrow elbow, a lean forearm and wrist), a
waist drawn in under the chest. A knee and an elbow bend in one place: the thigh
and the shin blend over 15 cm, the arm and the forearm over 4, on two rings
added each side of the elbow's. Finer fingers (tapered, a swell at each knuckle,
a round tip), a narrower heel of the hand, a fuller ball of the thumb
(`body.ts`). Every human class has them. The xenomorph does not: its lofts are
scales of `TRUNK_0`, `LEG_0`, `ARM_0`, the man's as they were, and its hand
keeps the old numbers (`THICK_X`, `LENGTH_X`).

### Classes

(`kit.ts`, the user 2026-11-12): `ROLE` marine, ninja, astronaut, xenomorph. A
map with `helmets` (the moon) offers the astronaut and the xenomorph, the others
the marine, the ninja and the xenomorph (`rolesOf()`, `roleOf()`);
`PlayerInfo.role` is what the player picked, the map's default when it does not
offer it. A `Kit` is the numbers a class changes, passed to `move()` and
`step()` by the room and by the predictor (`you(id, team, role)`), so both agree
to the bit (a test races a ninja through the room). The ninja: `RUN_SPEED` and
`SPRINT_SPEED` × 1.2, jumps × 1.3, `WALLRUN_TICKS` × 2, three dashes in a row
(the next `DASH_GAP` ticks after one starts; on the ground a full cooldown gives
the chain back), his punches and the sickle's swing run down twice as fast but stop on the
wind-up's top and the strike's tick (the katana's cuts go at everyone's speed since
2026-12-26), half the ammo of every gun (racks and packs
fill to the kit's), half the magazines (`mag`, `cap`, `clip`), the gun's and the
rifle's cooldown × 2, half the damage of his guns (`Room.shot()`, the host's:
half points banked on the victim, `halves`; the rail gun's drain by its
`railer`), and his running speeds × `slow` (0.55) while a gun is in hand
(`move()`'s `pace`, predicted). With the katana in hand and passive (no swing,
no charge; no faster than `PARRY_PACE`) he parries `PARRY` (0.2) of the balls, rifle rounds
and bolts that come at him within `PARRY_ARC` of his facing (`fends()` in
`blade.ts`, the host's `roll()`): the ball bursts on the blade and
`Room.deflect()` sends one as strong from his eye along his look (`PARRY_WIDE`,
0.3, of them `PARRY_SIDE` off it to a side), his own, at the full damage of the
shot (`Flying.back`); nothing on the wire. Drawn: the blade snaps across into
`DEFLECT` in the own view (along the screen's diagonal) and `DEFLECT_LOW` on a
runner (a low block before the trunk) (`katana.ts`, `parrying()`,
`Body.parried()`, `Renderer.parried()`, `clasp()`'s `turn`) when a client sees a
new ball of a player with the katana in hand (`WEAPON.md`). The wire: the
dashes' high bit is bit 4 of `foe`, `cool`'s high bit bit 7 of `railing`. Drawn
(`soldier.ts`, `body.ts`): a black suit (`CLOTH`) with the team's colour on its
stripes, woven (`WEAVE`, below); on an armoured map an armour of his own in the
team's colour (the user, 2026-11-13, on his picture): the `alone` regions of
`armor.ts` (its region table is `armor/regions/table.ts`, with `chest.ts`, `arm.ts` and `legs.ts` holding the shapes), no scratches (a vest: a chest piece up to the neck in one block, its
top one smooth curve down into the armhole (`vestTop()`), with a chevron bottom,
a cut down the sternum from the middle of its top (`NOTCH`) and its pecs flat
(`FLAT`, the user 2026-11-18), three lames down the belly that go round to the
flank (`FLANK`) where the back's three meet them, and on the back a narrow
shield over the spine, the shoulder blades bare (`SHIELD`; the user, 2026-11-17:
the back as the front, then lighter); thin bracers, `BRACER`; shin guards; dark
details of his own, `NINJA_DETAILS`: a seam and vents on the chest piece, rivets
on the lames and the shins, grooves down the back, bands and slits on the
bracers, a long one laid in pieces of `PIECE` so it stays on a curved plate; the
chest piece stops under the shoulder's skin, `ARMHOLE`, which goes with the arm
and opened a crack; on her its top is lower and round over each breast, her
domes lower, `SLIM`, and a moulded plate on her is set where the skin's normal
meets the shell) and none of the marine's plates, then `pads.ts`: small shoulder
pads of three lames one over the other that slope down over the shoulder and
cover it, small and close on it (the user, 2026-12-25), forged steel in a bluish
slate (`FORGED`, `SLATE`), each with a plain round end that turns down (the user,
2026-11-17: a simpler edge), wrapping the front of the shoulder (`FORE`) and its
back (`AFT`), bent from the collarbone to the arm as the marine's bells are
(`hang.ts`, `HANG`), their inner ends turned down onto the jacket (`LIP`) over a
dark padding that no sky shows under (`PADDING`, near only), kept
clear of the shoulder under them (`shoulder()`, `FRONT`, `REAR`, `CLEAR`; the
reader `pose/report/lames.ts`), and a collar standing round the back
of the neck, open in front (neither in the own first-person view); a hood, cloth
of its own on a near runner (the user, 2026-11-17: it was paint; `COWL` in
`mask.ts`: a shell off the skull down to its base and to the guard's bottom, no
lower (it hung before the neck, a veil), woven, a rolled hem over the brows, a
seam over the crown, looser with folds down the back, the ears drawn in under it
by `dress()`), over the hood painted black on the head's own skin from the neck
to the crown (all a far runner has), but round the eyes, all of the face under
the guard's top edge black (no skin beside the guard), with a soft edge (so it
takes the face's shape), the ideogram 忍 in the team's colour on it behind each
temple, and a closed guard over the mouth in the sash's grey, brushed scratched
metal (`TWILL`; the user, 2026-11-17: it was the team's colour), its walls
running back to the face: its top edge level under the eyes with a small peak up
the bridge of the nose, swept up in a hollow curve to a tall point by each
temple (the user's picture, 2026-11-17), its sides round the cheeks and over the
jaw down to the chin, its bottom under the chin, jutting out a little down its
middle, with a kite of black mesh under the nose, three grooves down it at the
mouth (`MOUTH`) and a big hollow on each cheek sunk in the shell, its floor
black mesh inside a rim of the shell, the shell's columns following the hollow's
edges (the user's pictures, 2026-11-13 and 2026-11-17: the mesh in the cheeks)
(`mask.ts`: `dress()` paints the hood and presses the face in under the guard,
`mask()` draws the guard; her hair is not drawn). His outfit
follows the archer of the Dictator's scene (the user, 2026-12-25): a slate suit,
a cloth wound round the neck (`ninja/scarf.ts`), a crossed jacket, two leather
straps in an X, belly plates and a blued belt (`armor/regions/ninja.ts`); from
under it a plain tabard and two leather bound side panels, one with a pouch,
hang from the pelvis, made each frame (`drape()` in `ninja/sash.ts`,
`ninja/cloth/`): they stay clear of the hips (`HIPS`, per build) and of the
legs, sway at rest and trail as he runs. His trousers, bloused over a tie under
the knee, and his wound sleeves are sewn on his skin as the marine's uniform is
(`ninja/garb/`, with the kit of `fatigues/`); the triangles that never show
under them, the guard and the bracers are left out, and his armour is cut out of
the whole body under them (`garbUnder()`). From rank 5 he wears knee caps and
shin guards of light steel. Three throwing blades are tucked in at the right
hip (`KUNAI`, `blades()`). His boots are woven too, a shade over the suit's
black (`BOOT`), with a band wound round the ankle, a cord tied under the lip of
the shaft and a split toe (`BOOT_LAYER` in `render.ts`); his gloves are woven,
with a plate on the back of the hand and a bar over the knuckles in the guard's
metal: his hands are rigid store pieces, one a step of the fingers' curl, so the
textures hold on them (as the xenomorph's). **His textures** are the shader's,
on the rest place (`render.ts`): `WEAVE` (a plain weave of 1.6 mm threads; a
ninja's skin is told by `woven` on its store record), `TWILL` (brushed, scratched metal, in `GLOSS`'s band). The CPU's
vertices (the own first-person body, a runner coming apart) have none: they
would swim. The skin and the haircut picked (`PlayerInfo.tone`, `hair`) replace
the id's (`toneFor()`, `hairOf(id, c)`, `styleOf(id, c)`, the man's `LENGTHS`).

### The xenomorph

(`ROLE.XENO`, the user 2026-11-15, gameplay after Aliens versus Predator;
constants after `PUNCH_MEMORY` in `constants.ts`): `Kit.xeno`, `Kit.gear` false
(the racks give it nothing, `step()` strips any weapon, it takes no armour
pickup), and it takes no vehicle (the user, 2026-11-17: `Room.enter()` turns it
away, the client offers no seat) and `Kit.hp` `XENO_HP` (12: given at a join, a
new match and every spawn, `step()` on `EV.RESPAWN`; the packs heal to it). It
runs a little faster than the marine and jumps twice as high (the user,
2026-11-16: `run` and `sprint` × `XENO_PACE` 1.25, twice was too fast to fight,
`jump` and `double` × √2, `Kit.accel` `XENO_PACE` so it gets there as fast). It
clings to a wall it faces with forward and the sprint held (the sprint since the
user, 2026-11-16; `MODE.CLING`, `clingTo()` and `cling()` in `physics.ts`: in
the air within `WALL_REACH`, on a floor touching it, not the side it just kicked
off): no gravity, the wall its floor (the user, 2026-11-16, to roam it freely):
W goes where the look heads on it (up looking at it, along it looking along,
down looking away), S back, A and D across, at a walk, `CLING_WALK` (0.5) of its
run, and with the sprint key it runs as on a floor, its run at once then its
sprint got to as there (`SPRINT_ACCEL`) (the user, 2026-11-16: its view close to
the wall, its run looked a sprint), the speed it runs into the wall with going
on up it (`clingTo()`'s `speed`), crouch lets go, a jump leaps at `CLING_LEAP`
where the turned-over view looks (the user, 2026-11-16: the look's heading on
the wall forward on it, its pitch out of it, off it at least `WALL_KICK_SPEED` /
2), a top under the head is climbed onto (`MODE.CLIMB`), down on a floor it
stands. It dashes as a man does, Q or a double tap (the user, 2026-11-16: no
more charged pounce), but further (`Kit.dash`, `DASH_SPEED` × `XENO_DASH` 1.4: a
step of the burst stays under `PLAYER_R`, so it cannot tunnel) and three in a
row (`Kit.dashes` 3, the ninja's chain); the room pins the first enemy its body
reaches in a dash's burst (`pouncing()`, `Room.pin()`, as the tackle, any enemy,
in place of the tackle): `POUNCE_HP`, the flag dropped, a stumble of
`POUNCE_STUN`, the burst ending on him, once per `TACKLE_COOLDOWN` so a chain is
not three pins. The glory kill (the user, 2026-11-16, after DOOM 2016): on any
enemy up, whenever it wants, with no flash (the user, 2026-11-16); E (`KEY.USE`)
within `GLORY_REACH` (2.5 m, as the katana; the user, 2026-11-17: only very
close, 8 m before), in sight (`hidden()`), and `GLORY_ARC` of its look
(`glory()` in `tackle.ts` with the world, the host's `Room.feast()` on the
enemies as it drew them, the client's prompt "glory kill" on the same test)
locks the two as a saber lock does (`lock` `GLORY_TICKS`, `foe`; no wire change,
no katana: `duel()` in `gun/melee.ts` keeps `wield` to `blade`) and his flag
drops; it dashes to a metre of him over the lock's first `GLORY_DASH` ticks
(`feast()` gives the speed, `step()` coasts along it with `coast()`, no gravity,
no control, predicted from the snapshot), he does not move, and no key frees
him; at its end `Room.duel()` eats his head: down through his armour, `lost`
`LIMB.EATEN`, `FRAG.GLORY`, and it gets `XENO_FEED` (1) health back, up to
`XENO_HP` (the user, 2026-11-17). It ends with nothing if either goes down
first. Drawn: the head drawn back, then driven down into him (`devour()` in
`body.ts`, through `menace()`), the claws up in the own view holding him
(`w.feast`); his head's cut with no piece, no sparks and a raw neck (`RAW` in
`soldier.ts`); "glory kill!", a punch of the view and the bite. A lock with a
xenomorph shows no saber lock's sparks, buzz or gauge (they want `wield`). The
katana has one too (the user, 2026-11-16: just the head off and the body
pushed): with it in hand the enemies up with `GLORY_HP` (3) or less flash a
bright orange (`Renderer.edge()`, only them in `Ve`, with no vision; the user,
2026-11-16: the light pulse did not show) and E on one within `GLORY_REACH` (2.5
m), by `glory()` with no world, executes him (the user, 2026-11-17,
`WEAPON.md`): the two locked for `EXEC.TICKS`, a dash, a cut down that drops him
on one knee, a spin into a cut across that takes his head (`LIMB.HEAD`) on the
lock's last tick, `FRAG.GLORY`; both cuts are `step()`'s, predicted, and strike
no one; `exec` tells it from a saber lock (`sabering()`); the body tips over
from its knee (`topple()` in `xeno/feast/`); a shing and a zap where he falls. The
fists' for everyone else (the user, 2026-11-17: a glory kill for everyone,
`WEAPON.md`): anyone but the xenomorph without the katana in hand sees the same
enemies flash and executes one on E the same way and over the same lock, `wield`
false all through it (`execute()` keeps the killer's `wield` from the lock's
start), dashing to `EXEC.FIST`; no swing on the host, the blows drawn
(`pummel()`, `PUMMEL`, `pummeling()` in `xeno/feast/`: a bound in, not a slide, a
punch in the belly on the katana's cut down's strike so the victim kneels the
same, a hand on his head, a punch down on it on the last tick), the gun put away
meanwhile; his head bursts (`LIMB.BURST`, drawn as `EATEN` with a burst of
blood), no sparks. Its swings read `TAILS` by `cut` (`beast()` in
`gun/melee.ts`, `swingOf(p, TAILS)`): FIRE swipes the claws left then right
(`BLOW.CLAW_L`, `CLAW_R`: `XENO_CLAW` 2 each, never a stun), one a click, and
held charges the swipe (`gun/swing.ts`, `CLAW_HEAVY`, `XENO_CLAW_FULL` 5; `cut`
tells whose the `charge` is, `clawing()` in `blade.ts`); the tail fights as
the katana (the user, 2026-11-16): the right button or G is `KEY.BLADE` held
(`Controls.beast`; the user, 2026-11-17: G held charges, the strike only on its
release; a second press of either within `DOUBLE_CLICK_MS` is the special), its
strike by the keys as `cutOf()` reads them (`STING`: a stab, a sweep from either
side, a lash), held at the top of its wind-up it charges (`charge`, the gun's
byte, which it never uses otherwise) into a heavy release, a double right click
its special (SPIN all round for a sweep, LEAP for the others, `TAIL_LEAP`);
slower than any cut, and it takes as much as it charged (the user, 2026-11-16,
after Aliens versus Predator, 1999: `sting()` in `blade.ts`, `TAIL_HP` 2 let go
at once to 6 at a full charge, never a kill on a fresh marine; the SPIN 3, the
LEAP 5): `charge` stays set through the heavy release and goes at its end, so
the host reads it at the strike and `lashOf()` draws the coil only while it is
not `heavy`. The client tells its tail from a fist by the role
(`blowOf(p, xeno)`, `TAIL_BLOW`). An enemy whose katana or fists hit it loses
`ACID_HP` (`Room.acid()`). Its kills are `FRAG.CLAW`, a glory kill's
`FRAG.GLORY`. The wire: the mode's fourth bit is bit 6 of `foe`. Drawn with a
body of its own (the user, 2026-11-15, original, after no film's creature, an
aggressive design): `beast()` in `skin.ts` is the runner's lofts made gaunt on
the same 21 joints and binds (one smooth scale by height: a starved waist over
wide hips and a full rear, widening to the chest and the shoulders and in to the
neck, the thighs set wider at the top, all one chitin, more sides close; real
shoulders with a round deltoid, the arms on one smooth profile too (a deltoid, a
biceps, a lean elbow, the forearm's muscles, a thin wrist), their rings doubled
and more sides, muscled legs on one smooth profile, their rings doubled near and
close (a full thigh, its quadriceps bulging in front, a calf bulging behind the
shin; the user, 2026-11-17: more muscled), a pelvis as a skeleton's (the user,
2026-11-17): a slight girdle round its top, hip bones rising at the sides
(`WING`), a hollow in front between them (`BOWL`), the top of the thighs lean
under it, ending at the ankles, the shin's end on the shin alone, with a knee
that bends in one place: its rings blend the thigh and the shin over 8 cm only)
and `CREST`, the long dome of its skull on the head joint, its top one arc
running on from the face's own ellipse, level where they meet, down to its round
end at the back (`PROFILE`, `TIP`), a banana behind the face (`BANANA`): one
even thickness eased out of the face's edge over several rings (no line between
them), its round end at the back, the top untouched, the head carried over a
neck that shows (`HEAD_UP` in `xeno/head.ts`), its rings doubled (`finer()`),
with no face; a muscled neck. `xeno.ts` adds, all in `CHITIN_X` (its one colour, the dome darker) and
`BONE`, with more sides the closer (`SIDES`): its spine (`column()`, built each
frame: one chain of vertebrae, each a spool pinched to a disc at its joints
(`BEAD`) with a thin curved blade out of its top (`FIN`, `fin()`: a comb of
them, leaning toward the tail's tip; the user's picture, 2026-11-17), from the
base of the skull down the back, half sunk in it, its blades nubs under the
skull and higher down to the coccyx, and on into the tail, where they are
highest a fifth of the way along and stop before the stinger; the back's part is
the skin's, in the body's chitin as the tail is, as thick as the tail from
the chest down, with the tail's side processes, tapering fine up the neck into
the base of the skull, which sways with the clock and the speed and is arched up
over the back and forward by the sting, its stinger glowing in the team's
colour); its face, a human skull's in the body's colour (`CHITIN_X`) in front of it (`skull()`: a grid over a relief of a forehead
that is a smooth ellipsoid closing over into the dome, sunk orbits (narrow
slanted slits under a frown), cheekbones, hollow cheeks and a thin bony jaw
ridge (`JAW`, `jawline()`) dropping from under the ear to a marked angle and on
to a small chin, no nose, finer the closer, its rows packed round the eyes
(`rowY()`) so their edge shows no steps; the mouth a small, high opening under
thin snarling lips, dark inside, its edge inside the lips, with grey teeth, the
fangs longest, a band of the face round the lips over the steps of the grid's
hole; far off, with no lips, the mouth is the grid painted dark, never a hole),
the eyes glowing at the back of its orbits (`eyes()`); a rib cage standing out
of the chest with its breastbone, from the spine round to the costal margin
(`ribs()`, `abdomen()`), the breastbone sunk in the skin; under it the belly's
muscles, the rectus in three rows and the obliques, one sheet baked into the
skin on its own joints so it bends with the spine (`absOf()` in `xeno/abs.ts`,
numbers in `data/abs.ts`); collarbones sunk in it too, a ridge from the notch under the neck
to each shoulder (`clavicles()`); nine thin pipes a side up the neck
(`pipes()`, built each frame: each through points on the chest, the neck and the
head, a smooth curve snaking round the neck, so it bends with it); two pairs
of thick faceted tubes out of the upper back on the chest joint (`tubes()` in
`xeno/tubes.ts`, `TUBES`: the upper pair longer, sweeping back and up to a blunt
point, splayed wide, ridged near); no shell on the shoulders: they are the
skin's own muscle (`ARM_X` and `TRUNK_X` in `skin/xeno.ts`, numbers in
`skin/data/arm.ts`: a thick deltoid on the arm's loft and the trunk's
shoulder, a trapezius up to the neck, long faceted bands grooved down the
upper arm and the forearm on 16 and 32 sides near and close, a plain mass
far), a short spur rising out of each shoulder's top-back on the chest joint
(`peaks()` in `xeno/peak.ts`, so it stays up and back on all fours); spurs out of the elbows and the heels (`elbow()`, `heel()`);
tendons down the shins (`sinews()`); ribbed tubes on the pelvis
(`hips()`: a V down the groin stopping over the hip's crease, one round each
socket); its feet, a long bone from the ankle to `FOOT_TIP` (`metatarsal()`, 25
cm against the rig's 14) arched along its top over pads at the heel and the
ball, lean, with a plantar arch (a cord stretched under the bowed bone) and the
ankle's two knobs, its curves rounded close (`rounded()`), three tendons over it
carried on along the toes to the claws, with three jointed toes (a knuckle, a
pad, a big claw) and a fourth behind at its end (`toes()`, turned as the toe
joint); Its hands are larger (`CLAW_HAND`) with a hooked claw on each fingertip
for the nail (`Grip.claws`, `hand()` in `body.ts`), curling with the fingers,
and none of the glove's parts; a skeleton's (the user's picture, 2026-11-17):
long fingers (`LANK`) of thin bones between small knuckles (`finger()`'s
`bony`), each sheathed at its tip by its claw, which goes on along its axis
(`CLAW_L`; the thumb's shorter, finer and more hooked), tendons over the back of
the hand in line with the fingers, the palm's joint taking the fingers' own
normals at their roots; seen from outside each hand is a rigid piece on its
wrist in the body's chitin (`soldier.ts`, one a step of the fingers' curl), and
the claws of hands and feet are a dull horn (`CLAW`), darker than the teeth's
bone. `prowl()` in `soldier.ts` bends its back a little, the head carried high,
lowers the guard's upper arms out of a blow (raised forward, they pinched the
shoulder into a fold), and, on a floor, raises the hips a little and stands the
long foot steeply over the gait's ball (`FOOT_UP`, the ankle's place over it,
`ANKLE`, derived from it), the toes level: longer legs of three segments with a
real knee (the user, 2026-11-15); `MOVE.CLING` in `gait/moves.ts` faces it to
its wall with the hands and the feet on it, in turn as it climbs. On all fours
(`fours.ts`, the user 2026-11-16, after running animals): past `DROP` on a floor
(a sprint; up again under `RISE`), in a leap off a gallop or a wall, and always
on a wall, unless it strikes with its claws, `stance()` lays a body of four legs
over the runner's: the trunk along the surface, its belly to it, each paw
planted until its stride lifts it, set down still (it sweeps back before
landing), the limbs by IK; on a floor a cheetah's rotary gallop (`GALLOP`: the
back gathering and stretching, two flights), on a wall a lizard's trot (`CRAWL`,
the trunk swaying), heading up, along or head first down it as the look heads on
it, posed as on a floor but lower, the hind legs stretched flat behind it
(`FLAT`, `ARCH`); the tail trails behind (`column()`'s `fours`). No helmet on
the moon, no limb cut (`ragdoll/limbs.ts`), no face channels. Its face on the HUD is its
own head (`LOOK.XENO`, `beast()` in `face/beast.ts`: a black dome, glowing slits,
fangs, acid for wounds), the same 57 frames as the runner's. The own
first-person body is `beast(2)` with the claws, the feet and the toes; on a wall
it is on all fours as the others see it (`fours.ts` in `body.ts`, the user
2026-11-16: it heads where it looks, turning with the mouse), its head at the
eye, its fore paws on the wall, the rest behind the eye; and the tail while it
strikes (`lashOf()`, a `Lash` per strike in `LASH`: the stab and the sweeps
poised up on their side of the view, into it and curling in to the middle, the
lash and the leap poised over the right shoulder in the top of the view; the
user, 2026-11-16, after Aliens versus Predator's first person; in sight within a
third of the wind-up, about 50 ms after the click (the user, 2026-11-16: it
answered late, poised out of sight round the hip); charged, `COCKED` up on the
right of the view (the left sweep's on the left), drawn in and coiled in an S
over a tap of charge (`HEAVY_TAP`), the `Lash`'s `coil` (`COIL`), then still but
for a slow breath (the user, 2026-11-16); let go, it strikes from there); the
tail itself is thick, its vertebrae beads with a spine on top and a process each
side close, its rings on the curve's own up, hooked at rest (`HOOKED`), on all
fours laid back as much as it keeps its hook, its stinger a curved knife's blade
(`blade()`); no helmet's visor round its view nor breath on the moon; on a wall
its view turns over onto it, the wall its floor (`crawl.ts`, the user
2026-11-16, after Aliens versus Predator, 1999: a quarter turn about the wall's
horizontal on a spring, drawn only: the inputs keep the world's yaw and pitch);
its vision (`Renderer.vision()`): the world grey-blue and the fog thinner in the
scene shader, the enemies glowing orange through it (`Ve`, `Vn`), fading up close to a
yellow contour on their own colours (`render/prey/`, the user, 2026-12-27), and through
the walls (the user, 2026-11-16): a soft column on what hides one whose chest
and head a brush hides (`hidden()`, a negative `Ve.w`), where the view ray
through a pixel passes within his cylinder (`xr` in the scene shader); none
round one in sight; 100 m on `|Ve.w|` is one the katana could glory kill, who
flashes orange (`gl`); none in its vision. Its sounds are its own (the user,
2026-11-16; `SOUND.XENO_HISS` to `ROAR` in `sfx.ts`, told by the roster's role,
`beast` in `play/parts.ts`): a hiss as its tail charges and a shriek as it
dashes (`combat/index.ts` for the others, off their `charge` and a `dash` timer gone
up; `sfx/foley.ts` on the own `EV.DASH`), its claws' swipe and its tail's whip in
place of the fists' whoosh (`swish()`), the air stirred as its arm is raised for a
charge, silent once full, and a whoosh with the charged swipe (`combat/claws.ts`; the
user, 2026-12-22), a screech when hurt and a big roar going
down, its acid sizzling with them and never a runner's voice (`cry()`), a claw's
light tick for each step, at under half a boot's gain: it moves stealthily
(`tap()`), and a roar in place of a taunt after a frag (`createTaunts()`). Bots
never play it.

### Teams

red (0) and blue (1) from `TEAM`. A joiner goes to the smaller team, red on a
tie; nobody is moved when someone leaves, the next joiner fills the smaller
side. `PlayerInfo.team` and `color` (the team's colour, so the runner code needs
nothing) are in the roster. A team spawns at its own
`WorldDef.teams[team].spawns`, and so does a fall: `move()` takes the team as
its last argument and the client's predictor gets it from `you(id, team)`. A
fall puts `EV.RESPAWN` in `ev`, which the host reads.

### Capture the flag

A player put down lies `RESPAWN_DOWN` (10 s, as in deathmatch; the user, 2026-12-23), then comes back
at a random point of his camp, `CAMP_RING` (25 to 50 m) from his flag on his own half, out of the
foes' sight (`src/shared/respawn/`, `room/haven.ts`): nobody reappears on the runner taking the flag.
His `down` runs to 1 and sits there until the host brings him back (`World.camps`). A fall under the
kill floor is a death like another (`sink()`, `Room.plunge()`): he stops there, his flag lies where he
last stood, and he waits and comes back the same way. A match's start still uses the map's spawns. While he waits, after 1 s on his own
fall, his camera follows his killer from behind (`play/victim/follow.ts`), in every
mode but tactics; a death with no killer keeps the lying view.

(`ctf.ts`, ticked by the room at `TICK_HZ`): a flag is home (on its team's
base), carried (by a player id) or dropped (a point and a timer). A player
touches a flag within `FLAG_REACH` (1.5 m) sideways, with his body overlapping
its `FLAG_H` height. An enemy takes a flag at home or lying; a teammate sends a
lying one home at once (a returner is counted), before an enemy can take it; a
lying flag goes home after `FLAG_RETURN` (10 s). A carrier at his own base while
his own flag is home scores one and the carried flag goes home. A carrier who
falls under the kill floor drops it where he last stood on a floor, and so does
one who leaves. `Room.drop(id)` is the hook of the tackle (step 7): the flag
falls under the carrier (on the floor below him in the air, at his last ground
over the void), and he cannot take it back for `FLAG_LOCK` (2 s), nor can anyone
send it home: it lies there, and the carrier's teammates may pick it up (the
user's choice). The flags never change a `PlayerState`, so prediction is the
same with or without them. A tackler who stands by the flag he made drop sends
it home at once, as any teammate touching a lying flag does.

### A match

runs to `rules.scoreLimit` (3) captures or `rules.timeLimit` (480 s), the most
captures winning and a level score a draw. Then the end screen runs `END_SCREEN`
(10 s), the scores and flags reset and everyone is put back at a spawn of his
team. An empty room starts from scratch. The client reads takes, drops, returns,
captures and new matches off two snapshots in a row (`play/beats.ts`) for the banners
and the sounds.

### King of the hill

(mode `zone`, `src/shared/zone/`, step 1 of the user's 2026-12-18 mode): two
teams as in capture the flag, no flag (they stay home, undrawn and unmarked).
One zone a map, `zoneOf(world)`: a cylinder of `ZONE_R` (6 m) from `ZONE_BELOW`
(1 m) under its floor to `ZONE_H` (4 m) over it, at the middle of the two flag
stands on the highest floor under it (the nearest floor within `ZONE_REACH` when
that middle is a gap; every map in `MAPS` has a floor there that both teams'
spawns reach on the nav, `zone.test.ts`). Each tick (`Ctf.tick`, host only) the
zone is held by a team when a living player of it, not driving, is inside and
none of the other; contested or empty scores nothing. The held whole seconds
are the score: `Rules.scoreLimit` (90) of them win at once, and at
`Rules.timeLimit` (300 s) the longer holder in whole seconds wins, a level time
being a draw. On the wire the score bytes carry the seconds (255 at most) and
`Snapshot.zone` has a byte of its own after the flags (`protocol/zone.ts`),
the holder plus one (`HOLD`: red, blue, contested, empty), 0 in the other modes. The roster says `mode: 'zone'`. The HUD fills a bar a team toward 90 s and
says who holds the zone under the panels; a HUD mark points at it in the
holder's colour (amber contested, white empty). Not in the public mode lists
nor in conquest yet: `?game=zone` on the demo, `?mode=zone` on a server room.
Bots play it (step 2, `src/shared/bot/zone/`, [bots](BOTS.md#king-of-the-hill-the-main-session-on-the-users-delegation-2026-12-19)):
the room deals `zoneSquad()` roles once a tick and hands the zone and its
holder in `Sight.zone`.

### Tactics (commander vs commander)

(mode `tactics`, the user's 2026-12-21 mode, Battle and Multiplayer.) Squads
commanded from above, the hero played by hand with Tab. The room plays capture
the flag under a layer of its own; nothing of it is in the main bundle (the
`demo/rts/` chunk, the server's `src/server/tactics.ts`).

- **Modules.** `src/shared/tactics/`: `match.ts` (`createMatch()`: the room, its
  definition with the control points' buildings, `tacticsDef()`, the layer run
  after each tick), `tactics.ts` (squads, points, bank, drops, fog, heroes, the
  end; its parts in `setup.ts`, `muster.ts`, `watch.ts`, `refresh.ts` and
  `score.ts`), `seats.ts` (two commander seats, a human's or the AI's), `hook.ts` (the
  pages' messages), `view.ts` (what each team is sent), `seating.ts` (a
  server's seats). The page: `demo/rts/mount.ts` (game, view, controls,
  boards) over a link, `demo/rts/link/`: `host.ts` (the room in
  the tab: solo, the conquest's offensive) or `remote.ts` (a server's room over
  a WebSocket), both a `TacticsLink` (`link/types.ts`) whose `Side` the view,
  controls and boards read. The host's side is the layer itself; a remote
  page's (`link/side.ts`) is made of the frames, the roster and the runners the
  game draws (`overview.runners`).
- **Consoles** (the user, 2026-12-21, after Dune 2000 and the genre's own). On
  the right the sidebar: `radar.ts` (the floors from above, painted once, then
  points, fighters seen, drops and the camera's outline) and `sidebar.ts`
  (points, a card for each kind to load: a click starts it, holds it or goes
  on, the right button cancels). At the bottom our squads' strip, `strip.ts` (a
  click selects one and brings the camera over it), and under it, while squads
  are selected, the command bar, `commands.ts`: their orders, stance and
  formations as icons. A part's words show on hover (`tip.ts`).
  `skin.ts` holds their look and sizes. They let the mouse through: `hits.ts` finds
  the part under our drawn cursor and `control.ts` does it. Several squads sent
  to one spot stand side by side (`group.ts`).
- **Open maps** (the user, 2026-12-22: accessible, large spaces, no jumps, one
  low storey at most, ramps and bridges for stairs). `src/shared/gen/open/`, in
  the generators' lazy chunk, draws one from a seed: `plan.ts` (five plans),
  `raster.ts` (the plan on 1 m cells), `clumps.ts` (cover), `pools.ts` (parking
  kept for jeeps and planes, `WorldDef.open.pools`), `measure.ts` and
  `check.ts` (what refuses a draw; `openPlan()` then tries the next one). The
  numbers are in `data.ts`. A map's own part is a `Setting`
  (`open/highline/`, drawn by `src/client/highline/open/`; `open/seraph/`,
  `open/moon/`, `open/beach/`). What their drawings share is in `src/client/open/`.
  `TacticsOptions.open` plays one, `mapOf()` never does. Every tactics match is
  on one (the user, 2026-12-23): Battle and a server's room draw a seed each
  match, the conquest's offensive takes it from the saved campaign
  (`conquest/state.ts`), so a reload plays the same map.
  `rts.html?map=highline&open=<seed>` plays a given one, and `npm run shots -- --target rts-open --seed <seed>` renders it.
- **One world for all** (`tactics/open.ts`, the user, 2026-12-23). The page and
  the server each draw the map from its seed, with maths that round alike
  everywhere (`far()`, not `Math.hypot`), and compare its print (`printOf()`).
  An open map that does not come is asked for once more (`shared/twice.ts`),
  then the page says so and goes back (`MAP_LOST`); `tacticsDef()` throws, and
  never plays the hand-made map in its place. A tactics room's map is locked
  (`Rules.lockMap`).
- **Open Seraphfall** (the user, 2026-12-22). The angel's sanctuary, whole and
  flat over a lake of lava: `src/shared/gen/open/seraph/` holds its colours,
  its cover and a sixth plan of its own, `isles` (`Setting.plans`), three
  islands joined by bridges 15 to 24 m wide with parapets. Its brushes are all
  ghosts; `src/client/seraph/open/` draws the floor, the edges, the ruins and
  the crater from `WorldDef.open`, in a chunk of its own (`sanctuary`). It takes
  a part (`HUE`) of the generated Seraphfall's palettes, so that the squads'
  colours stay clear. `rts.html?map=seraphfall&open=<seed>` plays one,
  `npm run shots -- --target rts-open-seraph --seed <seed>` renders it.
- **Open Tranquility** (the user, 2026-12-22). A mining site levelled on a rise
  in the great crater: `src/shared/gen/open/moon/` holds its colours, its cover
  and a plan of its own, `mare`, six craters of three sizes round the middle.
  `Setting.carve` reworks every plan before it is laid: a lone void becomes a
  round crater, a canal a rille whose banks wander, and a ramp climbs 1 in 6 over
  18 m, so that a jeep at full speed does not take off in half gravity
  (`moon/ground.test.ts`). Its brushes are all ghosts; `src/client/moonscape/open/`
  draws it from `WorldDef.open` in a chunk of its own (`outpost`): `client/open/field.ts` reads
  the distance to the ground's edge off the floors, and the banks over the walls,
  the bowls and the plain follow it. Its shaders are the hand-made map's but for the
  regolith up close (`moonscape/open/shader.ts`): the tile's grain calmed where a look grazes
  the ground, small stones traced in its place within 22 m. Nothing within 40 m of the site stands higher than
  18 m over the ground: the planes fly from 20 m.
  `rts.html?map=tranquility&open=<seed>` plays one,
  `npm run shots -- --target rts-open-moon --seed <seed>` renders it.
- **Open Landfall** (the user, 2026-12-22). A clearing between the sea and the
  jungle, a Maya town's stone on it: `src/shared/gen/open/beach/` holds its
  palettes, its cover (ruins, altars, huts, palm groves at the edges alone) and a
  plan of its own, `bays`, two great bays from opposite sides and two cenotes.
  `Setting.carve` turns the voids into cenotes, bays and winding rivers
  (`open/shores.ts`, shared with Tranquility); a wall runs along every bank, so
  water is scenery, never a way: `WorldDef.open.water` is its level, not
  `WorldDef.water`. `src/client/landfall/open/` draws it in a chunk of its own
  (`clearing`), with the hand-made map's shaders told that level (`WATERLINE`) and
  its flags of stone (`PAVED`). Its palms stand on groves, islets and past the
  edge only, none over the fighters.
  `rts.html?map=landfall&open=<seed>` plays one,
  `npm run shots -- --target rts-open-beach --seed <seed>` renders it.
- **Fighters under an order** (the user, 2026-12-22). Their jumps always
  succeed: after a bot's step the host bends a fall that misses to the landing's
  nearest edge (`src/shared/bot/sure/`, called by `surely()` in
  `room/bots.ts`), unless an enemy threw the body (`PlayerState.stun`). They take
  the shortest way (`path(..., short)`, `src/shared/nav/short.ts`). Never the
  hero played by hand, nor a bot without an order
  ([bots](BOTS.md#under-a-commanders-order-the-user-2026-12-22)).
- **Room hooks.** `Room.view` (`room/view.ts` `TeamView`) sends each team its own
  snapshot, without the enemies in its fog, and its MSG_TACTICS frame;
  `Room.tactics` (`TacticsHook`) reads the commanders' text messages, drives a
  hero his squad's bot plays and gives the roster each page's seat and the
  wait for the commanders; `Room.held` freezes the room till they are ready; `Player.driven` false lets the room play the hero (the page follows him
  from the snapshots, `predict.ts`).
- **Protocol** (`protocol/tactics.ts`). Page to room, JSON: `order`,
  `recruit` (a click on a new squad while a side has fewer than 4: paid, loaded
  for `TRAIN_TIME`, held by another click, refunded with `cancel`,
  `tactics/training.ts`, then flown in, `tactics/recruit.ts`), `ready` (the commander's word, no force with it since 2026-12-24), `possess` (Tab). Room to page: the binary
  MSG_TACTICS frame each `FRAME_EVERY` (0.5 s): points, bank, seen enemies, each
  side's hold, squads bought and fighters, our squads (number, order, kind, fighters,
  formation, stance, high ground), the kind of the squad of each enemy seen, those being loaded and the drops we may see; the roster's
  `tactics: { seat, held, wait, open }`; and each match's end, `{ t: 'tactics', end }`.
  A server's room speaks first: `{ t: 'world', map, open, print }` on connection
  (`server/tactics.ts` `greet()`). The page draws that map and joins with
  `world: print` (`demo/rts/link/meet.ts`); a join with no print or another is
  refused (`OTHER_WORLD`), so a page or a server from before 2026-12-23 cannot
  play with a newer one.
- **The start** (the user, 2026-12-24, as in Dune 2000: no troops picked before the
  match). Each side, a person's or the AI's, starts with one squad of its kind named
  Scouts and, on a map with motor pools, a jeep (`vehicles/shop.ts` `startOf()`); the
  rest of its budget is its bank from the first tick. A match in the page's tab starts
  once loaded; a server's once every commander has said he is ready (a click or Enter),
  or after `READY_WAIT`. A `force` given is for the tests and the pictures alone.
- **Wipe** (the user, 2026-12-24). A side with nobody up or in flight loses at once,
  unless a squad is loading (held too) or its bank pays now for its cheapest kind with
  a slot free (`tactics.ts` `stays`, `points.ts` `wipedOf()`). Meanwhile its commander
  keeps the view and the panel, and his hero comes back in the first squad that lands.
- **Troops** (the user, 2026-12-24, strictly as in Dune 2000). New squads, bought
  from the right panel's cards, are the one way to add fighters during a match: a
  squad's fallen never come back. A squad with nobody up and nobody in flight is
  lost (`tactics/roll.ts`): off the field and its slot free at once, still in the
  match's account. The others keep their numbers (`Squad.n`) and a new one takes the
  lowest free; `Squad.wave` tells it from those that had the number before it, over
  the wire too. Its bodies are used again by `recruit.ts`. The generator's cut
  is on a new squad's price, and a squad landed on a flank its side holds takes
  `FORWARD_DELAY` longer than one at home (`drops.ts`; the user, 2026-12-25: the
  points' bonuses weakened together, `INCOME_POINT`, `GENERATOR_CUT`, `RADAR_R` too). The AI commander builds as a person does (`ai.ts`,
  `commander.ts` `buying()`), from the first tick, one loading a kind: of the kinds it
  has fewest of, the dearest it can pay for, so one of each first. The Scouts it starts
  with wait at the base until a second squad is up.
- **Bounty** (the user, 2026-12-25). The side behind, by `BEHIND_BY` seconds of majority
  or more, earns `KILL_BOUNTY` points for each enemy fighter it puts down (`bounty.ts`,
  paid by `score.ts` on `Room.onDown`): no fall, own blast nor crew. The page works its
  tag out of the counts it already receives.
- **Specialities** (the user, 2026-12-24), in the conquest's armies alone: the default
  kinds set none. `SquadKind.trait` (speed, health, armour), `capture` and `eyes`, tuned
  in `src/client/conquest/offensive/data.ts`, `KINDS` for every class and `TRAITS` for each:
  Scouts fast, frail and far-sighted, Assault quick to take a point, Heavy slow and
  armoured. `TRAITS` also balances the classes (the user, 2026-12-25), the marine the
  reference: the ninja's squads are tougher, the Hunter's Scouts and Heavy frailer, tuned
  on direct fights (`npm run duel`, [duels](BOTS.md#duels)). `RANK_TRAITS` holds the one
  exception by rank: the ninja's bonus is lower at rank 5, before the marine's rail gun.
  The trait goes in the roster
  (`PlayerInfo.trait`), so host and predictor both derive the same kit from it
  (`kitOf()`, built once for each trait object); it follows the body in a takeover. A
  slowed body jumps at its class's own speed (`physics/control.ts` `takeOff()`): its
  jumps keep their reach. A side alone in a point takes it at the fastest rate of its
  fighters there, never their sum.
- **Wounds** (the user, 2026-12-24). No weapon kills a fresh fighter in one hit:
  `createTactics()` sets `Room.wounds` (`WOUNDS`, `tactics/data.ts`), which `room/shots.ts`
  and `Room.harm()` read (`room/wounds.ts`). Unset in every other mode.
- **Racks and pick-ups in tactics** (the user, 2026-12-24). They serve a hero played by
  hand alone (`Player.driven`, `room/supply.ts` `served()`), with the times of the
  other modes. The troops, an AI's side and a hero his squad's bot plays take nothing
  (`Kit.racks` false for the racks, no pack nor boon in a bot's sight); their reserves
  never run out instead (`tactics/supply.ts`), save the grenades, bombs and rockets.
  The tactics view leaves them out of the frame: `overview.bare` makes `ctfOf()` give
  no list, so `render/pickups.ts` writes no vertex and no piece. Their meshes are built
  and sent at the load whatever the view (`warmSteps()`); Tab builds none of them.
- **Insignia** (`demo/rts/insignia.ts`, the user, 2026-12-24). Assault a double
  chevron, Scouts a lightning bolt, Heavy a shield: over each fighter (`marks.ts`)
  and on the pictures of the cards and the strip. The frame tells
  the types of the enemies seen, of no other.
- **Seats** (`seating.ts`). The first person to join takes red, the second blue,
  each in a bot's body of his team; a third is refused (`{ t: 'full', why }`).
  The match starts once both are ready, or `READY_WAIT` (60 s) after the first
  joined, whoever is not ready. A leaver's seat goes to
  the AI commander, his body to a bot, and the next person takes both back.
  The lobby creates a room with `?mode=tactics&map=…` (`open`, the map's seed,
  and `seed` optional, `src/server/query.ts`). One match a room: a join after its
  end is refused (`MATCH_OVER`), and a new room draws a new map.
- **Fog** (`fog.ts`). A team sees an enemy in a line of sight of one of its
  fighters or under the radar of a flank it holds; the snapshot leaves the
  others out (bodies down stay in), the frame's `seen` names those it carries,
  and the client predicts with `{ fog: true }` (`play/predict.ts`), so that one
  coming out of the fog never slides from where he was last seen.
- **Vehicles** (`vehicles/`, the user, 2026-12-22), on a map with motor pools
  alone (`WorldDef.open`): elsewhere the shop has none (`shop.ts` `stocked()`)
  and nothing below runs.
  - **Jeeps**, two a side at most beside its squads: one from the start, the
    others bought from the bank, loaded as a
    squad is (`tactics/loading.ts`: one at a time, held, cancelled, its place
    kept) and at the pool `DROP_DELAY` after the click (`fleet.ts`). The AI's is
    bought at once. A lost one costs `AGAIN_SHARE`
    of its price. The prices are in `data.ts`.
  - **The last chance** (`chance.ts`), which no one buys: a plane and a squad,
    free, once a match, when the enemy holds the majority of the points and
    `LEFT` (half) at most of the most fighters the side has had at once is left, up
    or on their way in a drop; never before it has had `RAISED` (8). The plane comes `COMES_IN` seconds later whatever the side's
    jeeps (`Fleet.grant()`) and circles the point nearest its base until told
    otherwise. The squad is a new one of the kind the side lost last, in a free slot;
    with none free or none lost, the side's neediest (`reinforce.ts` `neediest()`)
    has its fallen brought back, `FREE_MEN` at most (`tactics.ts` `rally()`). Both sides are
    told (the frame's `chances`, the page's `news.ts`), in the fog too.
  - Each has a fixed slot of `Room.rovers` by side, place and kind
    (`indexOf()`). `Room.slots` keeps the unused ones empty
    (`rover/vacant.ts`: undrawn, unhittable), so no index ever shifts.
  - Crews are spare bodies, ids `ALL` and up (`isCrew()`, `BODIES` in all),
    benched until needed. They take no point and are no fighter up, but a side
    with a vehicle left is not wiped out. `Room.minds` hands the driver's or the
    pilot's input to the room; the gunner is his own bot.
  - The jeep takes the shortest way with room for it over a metre grid of the
    floor (`grid.ts`, `jeep.ts`). The plane (`plane.ts`) flies 20 to 25 m up
    over the parapets and circles a spot or a foe. Each side's flies at its own
    height; which side takes the lower is drawn for each match (`LEVELS`), for
    the lower of two planes that meet comes out better.
  - Both fire their lasers in short bursts at the foe they are after, else at the
    nearest one their side sees (`guns.ts`, `GUNS`). The plane has no missile.
  - A plane lifts the fog `PLANE_FOG` round it on the ground. An enemy vehicle
    in the fog goes out as an empty slot, its crew left out (`TeamView.rovers`,
    `absent`). `Room.plating` turns several hp of shots into one: a squad
    shoots at one hull together. A harpoon or a disc counts for `Room.pierce` of
    them, and a blast goes through it for its `Room.blasted` share. All three
    change nothing in the other modes.
  - Wire (`protocol/vehicles.ts`): `vehicle` and `garage` messages (`garage`
    with `cancel`, as `recruit`), and a section at the
    end of the frame while there is any vehicle to tell of, while the side loads
    a jeep, or once a last chance has come.
  - The page (`demo/rts/`): ours stand in
    the squads' strip after them and the jeep loads from a card under theirs
    (`vehicles/tiles.ts`; the plane's portrait only once it has come), with
    pictures drawn at run time from the game's own models (`vehicles/pictures.ts`,
    `raster.ts`), and the controls select and order them
    with the squads, each its own order (`control/`: `aim.ts` the cursor's hit,
    `orders.ts` the selection; G then a right click sends the plane on patrol).
    `vehicles/marks.ts` and `vehicles/radar.ts` draw them. A vehicle's place is
    read from its driver's body (`vehicles/spot.ts`): the frame's `at` is where
    its order takes it.
  - The AI (`ai.ts`) keeps its vehicles just ahead of its strongest squad, and buys
    a jeep once it has `ARMY` (3) squads and the points left over.

### Movement

(`physics.ts`, constants in `constants.ts`): `move()` is one step of a state
machine over `MODE` (ground, air, wall-run, hang, climb, slide, crouch, and the
xenomorph's cling). Ground control accelerates toward the wished direction,
kills the speed across it (`GRIP`) and has friction; the sprint is slow
acceleration past `RUN_SPEED`. A dash is a burst (`DASH_TICKS`, no gravity),
once on the ground or once in the air per landing, with a cooldown. Jump, dash
and the rest are presses (edges on `held`, not holds); a press is kept
`JUMP_BUFFER_TICKS` and a jump works `COYOTE_TICKS` after an edge. A ledge is
caught in the air on a side the player faces, a top `GRAB_MIN` to `GRAB_MAX`
above the feet with room above it; a wall-run starts in the air with forward
held, from `WALLRUN_MIN_SPEED` (a normal run is enough) toward or along a wall
within `WALL_REACH`, at most `WALL_PARALLEL` of the speed into it: the velocity
is turned along the wall (`WALL_TURN_KEEP` of the speed), lifted, and the body
is drawn in to the wall (`WALL_PULL`). A big drop (the user, 2026-12-08: Mirror's
Edge's landing; `big()` in `physics/state.ts`, a landing speed past a drop of
`ROLL_DROP` 3.5 m scaled by the class's jump squared, so no jump or double jump
on flat ground counts) rolls when crouch is held or was let go within
`ROLL_WINDOW` (18 ticks) of the floor (`PlayerState.tuck`, byte 76 of the
snapshot's player): `MODE.ROLL` (12), `ROLL_TICKS` (0.65 s) low, the speed kept up to
the sprint's (at least `ROLL_MIN_SPEED` along the look), no shot, a jump out of
it after `ROLL_LOCK` (8 ticks). Without the crouch it lands hard: `MODE.HARD` (13),
the speed cut to `HARD_KEEP` (0.2), `HARD_TICKS` (0.45 s) of a walk at
`HARD_SPEED` with no jump. No fall damage. `EV.ROLL` and `EV.HARD` mark them (the clips below fire on them);
The vault (`MODE.VAULT` (14), `EV.VAULT`, `physics/vault.ts`, the user, 2026-12-08) is
automatic: on the ground, forward held, at `VAULT_MIN_SPEED` (4.5 m/s) or more, facing a box
(`VAULT_FACING`) whose top is above a step and at most `VAULT_HIGH` (1.2 m) over the feet, no stairs. An
obstacle up to `VAULT_DEPTH` (1 m) deep needs a floor at most `VAULT_DROP` (1.5 m) below behind
it and is cleared; a deeper one ends standing on top. The speed is kept and the weapon stowed
(`gun/stow.ts`). The speed vault (right hand planted, legs together to the left) is
`gait/vault.ts` and `clip/vault.ts`; `VAULT_MAX_TICKS` ends a stuck vault as a fall.
bots press crouch where the floor holds the roll (`rollSoon()`,
`physics/probe.ts`). The state is float32 and `Math.hypot` is
not used, so host and client agree to the bit. The animation reads
`PlayerState.ev` (`EV` bits of the last step) and `fall`, not sent; the
predictor's `events()` hands the live ones out once. The weapon is stowed through
a wall-run, a hang, a climb, a roll and a hard landing, and through a wall jump's
push (`stowing()` in `src/shared/gun/stow.ts`): no shot while stowed, then a
`DRAW_TICKS` (12) draw. The snapshot grew from 76 to 78 bytes per player for the
roll's `tuck` and its state. Keys: WASD, Shift, Space,
C, Q (the dash, held like the jump: toward the keys held, forward without one);
a dash is also a move key pressed twice within `DOUBLE_TAP_MS` (250 ms,
`play/input.ts`): the step after the second press carries the DASH bit and only the
tapped direction (`Controls.take()`), so the burst goes that way whatever else
is held, with no wire change.

### Brush world

(`world.ts`, `physics.ts`): solid axis-aligned boxes, floors are tops, walls are
sides, boxes may float. `build()` lists each brush in the 4 m grid cells its
footprint covers; physics asks `near()` for the few candidates, `ray()` walks
the cells the ray crosses with an exact slab test. The player is a cylinder: it
slides along box sides, steps onto a top at most `STEP_H` above the feet, stands
on the highest top under its circle, bumps its head on bottoms, and goes back to
the spawn of its id in its team under `def.floor`. Sides are judged from the
feet at the start of the step. A spawn is `[x, y, z, yaw]`.

### Lag compensation history

(`room.ts`): every snapshot tick the room keeps the players' states for
`MAX_REWIND` ticks. `rewind(id, view)` answers the other players as player `id`
drew them at the `view` tick of one of its inputs, interpolated the way the
client does. The tackle calls it (see Tackle below). `ray()` and `hidden()`
(`world.ts`) are the generic ray and line of sight through the brushes, for the
same use.

### Tackle

(`tackle.ts`, `Room.tackle()`, `stumble()` in `physics.ts`): after each input it
applies, the room asks whether that player is tackling (in a slide, or in the
burst of a dash) and overlaps an enemy carrier (`reaches()`: cylinders,
`TACKLE_REACH` 0.3 m of reach), the carrier taken from `rewind(id, input.view)`,
so a tackle that hit on the tackler's screen counts at the host. The first
carrier hit drops the flag (`drop()`) and `stumble()`s: `PlayerState.stun` =
`STUMBLE_TICKS` (48, 0.8 s) during which `move()` drops the jump and dash
presses and holds the speed to `STUMBLE_SPEED`, after a throw of `STUMBLE_KNOCK`
along the tackler's way that slides out at `STUMBLE_DRAG`; a dash burst, a hang,
a climb and a wall-run end. Only enemy carriers, and the tackler waits
`TACKLE_COOLDOWN` (30 ticks). The stumble is in the snapshot, so the tackled
client predicts it exactly once the snapshot with it arrives (a tackle cannot be
predicted before). Only the host calls `stumble()`. The client reads a tackle as
a stumble timer that went up between two snapshots (`play/beats.ts`, `tackle` beat):
the tackler gets a banner, a punch (`effects.punch()`) and an impact; the one
tackled a jolt (`effects.jolt()`), the red vignette (`hud.hurt()`), an impact
and a grunt; everyone else an impact at the spot; the runner staggers
(`soldier.ts`) and the own arms flail (`body.ts`) while `stun` runs.

### The gun

(`gun.ts`, `plasma.ts`, `Room.shoot()`, `Room.heal()`, `WEAPON.md`): `step()`
runs with every input on the host and in the predictor, so the own `ammo`,
`cool` and `shots` are predicted exactly; the team's rack (`TeamDef.rack`,
within `RACK_R`) is predicted too: it fills the gun on arrival only, and
`PlayerState.rack` (in the snapshot) tells the step whether the player was
already inside. A respawn clears it. A shot (`FIRE` held, `cool` 0, `ammo` > 0,
not hanging or climbing, match not over) is a plasma ball (`plasma.ts`) from the
eye of the mode along the input's yaw and pitch, no spread, at `PLASMA_SPEED`
(80 m/s; the laser rifle's rounds at `RIFLE_SPEED`, 400, `speedOf()`; the user
2026-11-14, from 40 both): the room first flies it by the shooter's lag (the
input's view tick to now, at most `PLASMA_LAG` ticks), then a tick at a time,
bursting on the first brush or enemy who is up; the shooter's client flies its
own from the predicted step and takes the host's copy only for its burst
(`balls.ts`). A hit takes 1 hp and counts in the shooter's `hits`. At 0 hp
`down` = `DOWN_TICKS`, the gun goes and a carried flag drops with the tackle's
lock; `harm()` sets `PlayerState.fell`, how he falls (the user, 2026-11-13):
`FALL.SHOT` thrown the way the hit went (a gun, a grenade, a rail bolt, a
rover), `FALL.STRUCK` on his knees, then over on the side the blow pushes (a
cut, the fists, a lost saber lock), `FALL.PLAIN` the old buckle (a fall, a
wreck); the client's `gait/build.ts` plays it from the keys of `FALLS`
(`gait/moves.ts`), a throw no further than the floor goes on; `step()` moves a
player who is down with no keys and counts `down` per input, so the predictor
replays it exactly from the snapshot, and at 0 puts him back at a spawn of his
team (`respawn()`, which keeps `shots` and `hits`: a reset would read as a
shot). Health and packs are the host's alone: `hp` never feeds back into
movement, so the predictor leaves it to the snapshot. A health pack
(`WorldDef.packs`) heals `PACK_HP` a player below `HP_MAX` within `PACK_R`; an
ammo pack (`WorldDef.ammo`) gives `AMMO_PACK` shots, up to `AMMO_MAX`, to a
player who has the gun and is not full. Each is gone `PACK_BACK` s, and
`Snapshot.packs` holds the bits of the ones there (health packs, then ammo
packs, rail cells, armours, `PACK_BITS` at most). **Armour** (the user,
2026-11-14: `HP_MAX` went from 5 to 8 with it): `PlayerState.armor`, 0 to
`ARMOR_MAX` (3), the host's alone like `hp`, spent before the health in
`Room.harm()` (1 a point; `Infinity` kills through it), lost on going down, 0 at
a spawn. An armour pickup (`WorldDef.vests`, drawn by `vest()` in `render/props.ts`: a
polished green cuirass with shoulder plates and a glowing shield on the chest,
turning over its place, the user 2026-11-14 after Quake 3's green armour) fills
it to `ARMOR_MAX` for a player short of it and is gone `ARMOR_BACK` (10 s).
Highline has one on the plaza's dais and one at the end of the Spine in each
half, the moon one on the high east stone and one on a module roof each half. On
the wire hp's high bit is bit 5 of `foe`, the armour's low bits 6-7 of `lost`
and its high bits 4-5 of `mag` (`SUPER_ARMOR` 8, the power-up's; `WEAPON.md`);
the HUD shows it as gold pips after the health. A full charge (`CHARGE_MAX` 5)
and a grenade (`NADE_HP` 5) no longer put a fresh player down (the user kept it
so). An ammo pack changes `ammo` between two inputs like a hit changes `hp`: it
is the host's alone, and the predictor replays its unacked inputs on the
snapshot's ammo. A lying player touches no flag.

### Grenade launcher

(`plasma.ts`, `gun.ts` `step()`, `Room.fly()`, `WEAPON.md`): the laser rifle's
under-barrel launcher. G (`KEY.SPECIAL`, FIRE not needed; the right button is G
with every weapon and at a ship's stick, the user 2026-11-16, but the
xenomorph's, its tail) with the rifle in hand spends one of `NADE_MAX` grenades
(the rifle's rack loads them), `NADE_COOL` ticks apart: a `Ball` of power `NADE`
with a speed (`Ball.v`), flown a tick at a time by `toss()` under the map's
gravity, bursting on the first brush or enemy or at the end of `NADE_RANGE`. Its
burst takes `blast()` from every enemy who is up and from its owner, never from
a teammate, never through a brush. `nades` and `lob` are predicted by `step()`;
the shooter's client flies its own grenade with `toss()`. One byte more a player
on the wire (62), and the ball's power byte carries the speed.

### Secondary fire

(`gun.ts` `step()`, `Room.ring()`, `WEAPON.md`, the user 2026-11-23): G or the
right button (`KEY.SPECIAL`) with the pistol in hand fires a burst of `BURST`
(3) plain shots, half its cooldown apart; `burst`, the shots left, rides in bits
6-7 of the charge byte, so it is predicted. With the rail gun it is a ring all
round (`STRIKE.RING`): `RING_COST` of the capsule, the gun overheated, and every
enemy within `RING_R` (6 m) in sight takes 1 hp, is electrocuted for 3 s and
shocked out of it. The client reads a ring off `shots` with the rail gun in hand
and draws it with `tesla()` in `beams/tracer.ts`.

### Flak shotgun

(`flak/`, `gun.ts` `step()`, `room/step.ts`, `room/shots.ts`, `WEAPON.md`, the
user 2026-12-01): the marine's double barrel, `KEY.RAIL` with `KEY.RIFLE` (key
6). Its rack (`TeamDef.flak`) loads `FLAK_MAX` shells (`flak`) and both barrels
(`shells`) on arrival, predicted as the other racks are (`inFlak`). `pull()`
fires one barrel of shards on FIRE (`STRIKE.FLAK`) or every loaded barrel of
pellets on SPECIAL (`STRIKE.BUCK`), `FLAK_COOL` ticks apart, and counts each
ball in `shots`; `shards()` and `pellets()` build them in a sunflower pattern
turned by `shots`, the same on the host and the shooter's client. The room
shoots them as balls by the shooter's lag; a shard flies by `ricochet()`
(`flak/bounce.ts`, float32, up to `FLAK_BOUNCES` reflections off the brushes
over `FLAK_RANGE`), a pellet by `fly()`. Each hit is a gun hit of `FLAK_HP`; a
kill is `FRAG.FLAK` (8). The swap of `gun.ts` reloads the barrels
(`FLAK_RELOAD`). On the wire two bytes a player: `flak` + 1, and `shells`,
`flaked`, `inFlak` in bits. The bots take it at their rack on the way and fight
with it within 20 m (`BOTS.md`).

### Katana

(`blade.ts`, `gun.ts` `step()`, `Room.cut()`, `WEAPON.md`): the team's
`TeamDef.blade` rack (within `RACK_R`, no ammo) gives `blade`, kept until he
goes down; `wield` (in hand) is `blade` and (`KEY.BLADE` held, or no gun, or a
swing running), computed by `step()` and predicted exactly. `FIRE` with the
katana in hand and `swing` 0, not hanging or climbing, starts a swing of
`CUTS[cut].ticks` (`cutOf(keys)`: LEFT or RIGHT alone across, else FORWARD
thrust, else slash) and the gun does not fire. G or the right button
(`KEY.SPECIAL` alone, one step, any class) with the katana in hand and `swing` 0
cuts the energy arc (`ARC_L` with LEFT alone, else `ARC_R`); a double left click
(FIRE and `KEY.SPECIAL`) starts that cut's special instead (lunge, arc, leap:
the cut plus `SPECIAL_CUT`) (the user, 2026-11-20); a press during a swing does
nothing. `step()` returns `STRIKE.CUT` on the step where
`ticks - swing === strike`, and a caller must never take it for a shot
(`STRIKE.SHOT`). The room resolves it against the enemies as the attacker drew
them (`rewind()`, not down now or then): every one in `strike()` loses
`CUTS[cut].hp` (2, 2, 2, 3); at 0 he goes down like a laser kill, else he is
shocked, `stumble(SHOCK_TICKS, SHOCK_KNOCK)` along `knock()` with `zap` true and
`by` the attacker, and a carried flag stays. A tackle's stumble sets `zap`
false, `step()` clears it with `stun`. `hits` counts once per cut that hits
anyone. Going down or respawning clears `blade`, `wield` and `swing`. The wire:
`blade`, `wield`, `zap` are bits 21 to 23 of the gun field, `swing` (6 bits) and
`cut` (2) one byte more per player. A cut that puts him down sets
`PlayerState.lost` to `limbOf()` of the foe as drawn (`WEAPON.md`, limb cuts);
going down to a shot sets it NONE and so does a respawn (`STILL`); it is the
last byte of the player record, bits 0-2.

### Look

(step 8, Mirror's Edge): white precast `CONCRETE` roofs and walls, dark blue
`GLASS` whose reflection of the sky is added in the shader (`K0`, the sky
function, along the reflected view with a Fresnel term, over the strongest
specular row), brushed `STEEL`, near white `PAINT` that takes the brush tint as
its colour; brick and wood stay for variety and ROOFTOPS uses one brick facade.
**Runner vision** (`render/vision.ts`, pure, from the brushes alone): red geometry 1 cm
proud of the surface, appended to the map's vertices: a band along the top edges
of boxes a runner can grab or climb (ground beside the edge more than `STEP_H`
and at most 2.4 m below, edge at least 1.5 m), pipes and beams (the two smaller
sides at most 0.6 m) red all over and lit, a stripe at hand height on the long
faces of a free-standing wall (at least 8 m long and 2.5 m high, at most 3 m
thick); bands and stripes are layer -2 (unlit, they bloom). `zones()` paints a
square in the team colour under each base. **Street** (`street.ts`): the ground
of the city is `STREET` = -80, about 100 m under the roofs. A grid of 16 m roads
comes from the play area's bounds: two hug it at 10 m, the others follow every
72 m out to 150 m past the circle round it. The play area is one block: asphalt
in its gaps, paving 3 m round each building. `city()` in `drawn.ts` takes every
brush that goes down to the floor on down to the street (`deepen()`) and adds
the skyline, `scenery()` adds `street()`: all of it comes with Highline's chunk
(`Decor.city`, with `traffic()` as `Decor.traffic`), so without it a city map
is its brushes alone. `street()` draws flat lit quads for the paving, the
asphalt, a dashed yellow centre line, white edge lines and crosswalks.
**Skyline** (`skyline.ts`): seeded towers in the other blocks, one to a lot of
about 40 m, glass, steel or concrete, some with a coloured cap; near the play
area they stay under its lowest roof. `build()` and the physics never see any of
it (tests pin it). **Traffic** (`traffic.ts`): 64 cars on the two roads each
side of the play area, on both axes, a pure function of the wall clock
(`Date.now()`, so every client sees the same ones, with no network). Each axis
of roads has its own green: a car hops from one stop line to the next on it with
an ease and waits there during the other axis' green, so no two cars meet at a
crossing and a queue keeps its order; at the end of its road it shrinks away and
comes back at the other end. Two white templates (body and cabin, tinted by
`place()`) and one of unlit glowing lamps, drawn each frame for the cars in
front of the camera within 260 m, with the cabin within 90 m. The sky, sun,
haze, a cool grade and the bloom are in the world's `sun`, `sky`, `fog` and the
post program; the shade is blue-grey (`daylight()`). The fog is a height fog:
the world's density plus a layer of `FOG_LAYER` (2 %) of it at the lowest roof
that grows by e every 20 m down (three times the haze on the street), integrated
along the view ray in closed form in the scene shader (`fogDepth()` is its twin
for the tests), its distance and climb bounded (`FOG_FAR`, `FOG_CLIMB`): a pixel
a thin face only grazes gets a position kilometres off, and with the moon's fog
density of 0 an infinite climb was NaN, bloomed into a grey rectangle.

### Faces

(`face/features.ts`, `face/expression.ts`, the head in `skin.ts`): the head is a carved
surface with soft colour edges (each corner blends two palette colours:
hairline, brows, beard, lips); the eyes are a ball, an iris that slides on it
and two lids, sheets of their own. A face is 31 weights (`CH`): 19 of
expression, 12 traits of the player (`lookOf(id)`, with `toneOf`, `hairOf`,
`eyesOf`, `beardOf`: the same on every screen; the traits' draws keep the salts
they had before the anger's channels, `SALT`). `createFace(id).update(dt, mood)`
blends the expressions in the order of `LAYERS` (effort, focus, grin, anger,
shout, wince, down: the last wins), blinks every 2 to 6 s and keeps the irises
on the aim from where the head points (`soldier()` gives it the head's solved
turn). **Anger** (the user, 2026-11-14): `Mood.anger`, 1 for the first half of
`MAD` (4 s) after a foe's hit, tackle or punch (`Runner.mad`), then fading; the
wince wins at the hit, the anger shows as it goes. `POSE.ANGER`, the mouth shut:
`BROW_DOWN` past 1 with a little `BROW_UP` (a V), `WIDE` and `TENSE` (the upper
lids up, the lower ones tight: a glare), `SNEER` (the fold beside the nose
deeper, the upper lip up over the canines), `PRESS` (the lips thin and rolled
in), `FROWN`, `FLUSH` (moves nothing: `mouthed()` reddens the palette's `BLUSH`,
the cheeks and the nose); `POSE.RAGE` bares the teeth, unused by a mood yet;
`SHOUT` borrows the glare and the snarl. An expression channel must not move
what the ninja's guard presses in (the nose, the foot of it over the lips): the
shader leaves the expressions out of the pressed vertices (`render/flesh.ts`), the CPU
presses after them, and `render/store.face.test.ts` compares the two. `HOLD.pose` makes
every face hold a pose at once, for the local shot page. **The open mouth** (the
user, 2026-11-15): the lower lip goes down whole with the jaw (half of it on the
jaw stretched it into a slab), the row of the line between the lips stays on the
skull and goes back `POCKET` (2 cm) with `JAW` and `GRIT`, so the inside of the
lips runs down into a dark pocket; close, the lips' inner edges are rows of
their own (±0.6 mm, `KEYS`) in the palette's `INNER`, the lips' colour that
`mouthed()` darkens as the mouth opens, as it does `LINE`; and the teeth
(`KIND.TEETH`, close only): an upper arch on the skull and a lower one on the
jaw just behind it, a shadow between two teeth, the canine longer, moved by
`JAW`, `WIDTH` and `CHIN` alone. To add an expression: a `POSE` and a `LAYERS`
row, and its frame in the HUD's `face/` (`frame()` in `constants.ts`, `mood()` in `mood.ts`). To add a
channel: a `CH` id and its field in `shift()`; `skin.ts` bakes it. Levels: close
and near carry the channels (6180 and 1806 vertices skinned, the ears shells of
their own: a rim, the ridge inside it and its branches, the bowl, the flaps, the
lobe), far has none (327: a mark for each eye, brow and the mouth, and a nose).
Under the moon helmet's dark visor no face shows and `soldier()` skips the
channels; a head a katana took off shows its own. Nothing of it is in
`src/shared`: no hit box, no snapshot byte.

### Fists

(`PUNCH`, `BLOW` and `PUNCHES` in `constants.ts`, `step()` in `gun.ts`,
`Room.punch()`): with no weapon at all (no gun, katana, rail gun or rifle) FIRE
throws a punch, and the next when it is over while held: `swing` runs the blow's
`ticks` with no `blade`, which is how a client tells a punch from a cut, and
`cut` is the blow (`BLOW`); no byte more on the wire. The blows (the user,
2026-11-13): the JAB (the left, 20 ticks, strike at 6, reach 1.4 m), then, on a
fresh FIRE press after a blow's strike while its swing runs
(`PlayerState.pressed` tells a press outside a saber lock too), the CROSS (the
right, the same numbers), then the HOOK (the left swung round, 28 ticks, a whole
point, thrown 1.4 times a tackle's knock), which ends the chain; held FIRE
throws jab after jab. A blow started at a sprint on the ground faster than the
kit's run, in a slide or in a dash's burst is the LUNGE (the right, reach 2.2 m,
a whole point, thrown 1.2 times). All of it counts in swing ticks, so a ninja
(`kit.haste` 2) chains twice as fast. Each blow strikes through the katana's
strike test with its own reach and arc. A jab or a cross is half a point: the
host counts them per victim (`bruise`) and every second one takes 1 hp. The
third blow a player takes with no more than `PUNCH_MEMORY` (3 s) between two, or
a hook or a lunge, stuns him as a tackle does (stumble, thrown the way the
puncher faces, the flag dropped, `by` the puncher): the clients read it as a
tackle beat. A weapon coming to hand ends a punch. Drawn: bare-handed runners
stand in a karate guard and breathe (`FISTS`, `LOW_GUARD`, `BREATH` in
`gait/constants.ts`); each blow's striking arm is `SIDE` (`JAB`, `HOOK`,
`LUNGE`, `thrown()`), in the own view too (`body.ts`). The feel is the fists'
own (`combat/index.ts`, `effects.blow()`): a short whoosh, a small kick of the view
toward the striking fist (a hook rolls it, a lunge punches the field of view), a
thud when the host counts a hit (`hits`), and the one the blow reaches, the
nearest in its arc as drawn, flinches (`Runner.flinch` in `soldier.ts`), the own
view knocked up when it is the own player.

### Fall damage

(`FALL_SAFE`, `FALL_HP` in `constants.ts`, `bruise()` in `physics.ts`, the user
2026-11-13): after each step the room reads `EV.LAND` and `PlayerState.fall`
(the landing speed): past `FALL_SAFE` (20 m/s, a 10 m drop at full gravity) it
takes 1 hp, and 1 more each `FALL_HP` (2 m/s) past it, through `harm()` (no
one's hit; down drops a carried flag). By speed, so the moon's half gravity
lands softer. Not a player who is already down, nor after the match. Highline's
routes land at 18.4 m/s at most and a test keeps them under it (`Sim.hard`). The
client hears it as any loss of health.

### Frags

(`Room.harm()`, `Ctf.frag()`, `play/announce.ts`, the user 2026-11-13): `harm()`
takes who struck and how (`FRAG`); a player who puts an enemy down scores a
frag, counted per match in the tally (the end screen ranks by captures, then
frags, then returns), and the host sends everyone a text message
`{ t: 'frag', by, who, how, n, first }` (no snapshot byte). A fall, an own blast
or a teammate is no frag. The client shows every frag in the kill feed (top
right), the own count top left, and the own frag's victim ("Bob killed!") under
the banner with the announcer's award in gold: one line a frag, a run every
`SPREE` (5) frags without going down (killing spree, rampage, dominating,
unstoppable, godlike) before a quick succession within `MULTI` s (double, multi,
mega, ultra, monster kill) before a kill with the fists (humiliation) before the
first blood; a run of the gun that mostly hits says "Impressive!". The lines are
Kokoro's (`scripts/voice.py`, which also writes the awards' words, `SAID`).

### Pain

(`combat/index.ts`, `SOUND.PAIN`, `SOUND.DEATH`): a player who loses health cries out,
one who goes down cries out or groans; the own one centred over the hurt or down
thud, the others where they stand, read off their `hp` and `down` between two
frames. Each in his voice, `voiceOf(id, body)`: a little off by id, the woman
higher. A loss of health within `FELL` ms of an own hard landing points the face
at no foe. Going down is the synth's, never a spoken clip (the user, 2026-11-17:
the spoken screams were long and loud): `scream()` in `sfx.ts` renders a `Cry`,
the flow through the vocal folds (a Rosenberg pulse, not a saw, which buzzed
like a synth) through four vowel formants, breath on each opening, no two
periods alike. A dreadful death (`dreadful()` in `combat/index.ts`: a limb cut off, a
fall past 0.9 `FALL_SAFE`, a hit of 3 or more) gets a brief cry of pain, `DEATH`
his (330 Hz) and `HER_DEATH` hers (560 Hz), 0.4 s and quieter than the rest; any
other a groan cut off in the throat, `GROAN` and `HER_GROAN` (`createCombat()`'s
`bodyOf`). Hers are her own, with only the id's offset played on them: speeding
his up raised the vowel into a cartoon's. Going down (`SOUND.DOWN`) is the body
falling, two thumps and a rustle, no tone under the cry. The players' voices
(`speakerOf(id, body, ninja)`: two for the man, two for the woman, by id; a
ninja one of his own in Japanese, `NINJA`, the user 2026-11-16) say the taunts
only. **Taunts** (the user, 2026-11-15, after Unreal Tournament's): on the
host's frag message the author says a line of his own voice `TAUNT_DELAY` s
later (`TAUNT_LATE` after an own frag the announcer has a line for), at most
once each `TAUNT_GAP` s: a line of his own for the fists and the katana, else
one of the taunts, a new one each frag (`tauntOf()`); centred for him, an ally's
and that of the enemy who fragged the own player over the radio wherever he is
(centred, driven into a soft clip, `DRIVE`, through a headset's band, `BAND`, a
burst of squelch before and after and a hiss under it, `SQUELCH`; the user,
2026-11-15), any other enemy's from where he is drawn, so an enemy's fight is
heard only near it (`RANGE` 80 m); a xenomorph's roar goes the same ways
(`Audio.play()`'s `radio`). A line over the radio opens the HUD's radio screen
(`Hud.comm()`, a `<label>` under the own frags) for its length (`secondsOf()`
for a roar) and `COMM_TAIL`: his face, unsmiling and framed per class
(`Renderer.portrait()` with `faceShot()`; the user, 2026-12-23), his name and a
level meter in his team's colour. The roster's faces are drawn at load
(`radio.warm()`) and none once the match runs: whoever joins or changes class,
look or team colour later shows his class's tile (`hud/cast/tile.ts`), and a
player promoted mid-match keeps his load-time face. The face comes scrambled, with bad reception (`hud/signal.ts`,
redrawn each frame while the screen is open): bands torn sideways, in the
cipher's blocks or lost to static, the red off, grain and scanlines, as bad as
the signal (`createSignal()`: it locks on from static, wavers, drops out now and
then, is lost after the line). The demo's bar (`Playing locally`, Leave) goes to
the bottom left while the pointer is locked, clear of the frags and the radio's
screen. A ninja's lines are Japanese proverbs and insults, written in kana in
`scripts/cast.py` and turned into Kokoro's phonemes there by `phonemes()`
(Kokoro's espeak path drops the vowels it cannot read). The lines are Kokoro's
(`scripts/cast.py`: `voice/cast.ts` and its sprite `cast-opus.ts`,
`cast-mp3.ts`, loaded lazily after the announcer's); the clips' lengths, in
whole centiseconds, place them in the sprite.

### Lighting

(`render.ts`): the sector light is a dim ambient; up to `MAX_LIGHTS` spots and
points from `gather()` (`render/lights.ts`: the flashlights, the lava) add up in the
scene's shader (compiled per map by `fragOf()`: the moon's code under
`#ifdef MOON` only where there is a moon, `PERFORMANCE.md` rule 14), and the
first `MAX_SHADOWS` shadowed spots get a depth pass into a shadow-map array (the
same program, colour writes off). Lava and the unlit layer -2 light themselves.
The lit scene goes into a 4x multisampled offscreen target (RGBA16F with
`EXT_color_buffer_float`, RGBA8 otherwise), resolved to a texture; the post
program adds a three-level bloom, a tone shoulder, a vignette, grain, a cool
grade and gamma.

### Orbital station

(`station.ts`, `Room.press()`, `Room.strike()`, `Room.hold()`, `MOON.md`): a
side mission on the moon. USE at the station's console arms a strike for the
presser's team (60 s, for everyone on the HUD); an enemy's press cancels it; at
0 the other team is put down and held 15 s; then 90 s from the strike or the
cancel before the next. The state is two bytes after the doors in the snapshot
(`Snapshot.station`); the client reads it for the HUD line, the marker, the
banners, the sounds and the lasers (`hud/mission.ts`, `play/beats.ts`,
`Tracer.strike()`). The satellite round it is `satellite.ts` (its inside,
`hangar()`; its lamps are `lamps()` in `lamps.ts`, lit each frame, and its
button `button.ts`: both reach the match through `Decor.station`
(`station/draw.ts`), loaded with Tranquility's and Landfall's chunks), its volume
ghost brushes sized by `HULL` and `PARTS`. Bots fly the mission too
(`sortie.ts`, `Room.errands()`: one pilot a team, the `errand` of `Sight`); a
ship left in the empty station goes home after `STATION.RECALL`. On Landfall the
same rules run a bunker in the forest (`StationDef.kind = 'bunker'`,
`beach/bunker.ts`, `BEACH.md`; its plan is turned a quarter into red's half, the
console's user side is `StationDef.front`): its console's strike is a blinding
flash (`fx.blind(true)`), it is drawn by `src/client/bunker/` (its furniture in `bunker/props/`: `constants.ts`, `furniture.ts`, one file per room, `assembly.ts` for `props`), and bots walk to
it (`room/bunker.ts`, `walkIn()` in `sortie.ts`).

### Vehicle damage

(`VEHICLE` in `constants.ts`, `Room.hurt()`, `wreck()`, `boom()`,
`src/client/vehicle/wreck.ts`, `MOON.md`): a rover and a ship have 10 HP, the host's
alone like a player's `hp` (no step reads it, the snapshot carries it in the
vehicle's kind byte, the wreck's time in the next). A vehicle's bolts take
`BOLT_HP` (1) from a player each and 1 from a hull every `BOLT_GRAZE` (2) (the
user, 2026-11-16: they grazed like the rifle's rounds). On the client a
vehicle's bolts and missiles are keyed apart from the driver's own gun shots
(`keyOf()` in `balls.ts`): their numbers come from his bolt count and met his
spent shots', which hid them. Every weapon but the fists takes some from the
hull of a vehicle that is not of the shooter's team (its driver's, else the base
it is parked at); the hull stops the shot before the crew. At 0 it blows up: the
crew goes down, a grenade's blast goes off, the wreck lies 5 s with no seat,
then the vehicle is parked afresh. A player who is down does not collide with a
wreck (`solid()`), on the host and in the predictor alike. The client reads
everything off `hp` and `wreck` in two frames in a row: arcs by health, the
explosion, the wreck, its crumbling, the HUD's `tt` bars.

### Orbit

(`ORBIT` in `constants.ts`, `WorldDef.seam`, `altitude()` in `ship.ts`, the
globe, craters and stars in the scene shader (`render/shader.ts`, its pieces in
`render/shader/`), `MOON.md`, the user 2026-11-14): on the moon a ship climbs
past the seam (300 m) into space, up to `SHIP.CEIL` = `ORBIT.TOP` (960 m, under
the wire's 1024 m for a ball's height). A shot that crosses the seam either way
bursts there (`fly()`), so the ground and the sky never hit each other. Over it
the crater fades into a globe drawn with the sky, seen from `altitude()` (250 km
at the top); from 20 m up that globe is the ground past the relief. The stars
are the sky shader's, at infinity; the Earth goes with the eye. The sky is drawn
after the world: the globe is the costliest pixel of a frame.

### Footprints

On Landfall's sand and the moon's regolith a foot set down leaves a print
(`render/prints.ts`, the user 2026-11-26). The ground stays flat: a deformation map
bends its bump and darkens it. The map is an RGBA8 texture of 2048² texels over
24 m round the eye (1.2 cm a texel, 16 MB: at 1024² the texels showed as steps
in a print up close), addressed toroidally so a move of the eye only clears the
strips that enter it. R is the soil left, kept by `MIN` blending; A is the rim
pushed up round a print, kept by `MAX`. Each frame `createRenderer()` feeds it
the last footfall of every gait (`Gait.plant`: the others' runners and the own
body), stamped in one instanced draw when the foot is within 12 cm of the
relief, so a deck or a catwalk over the ground leaves nothing on it. The land
shader reads it under `#ifdef PRINTS` (`fragOf()`: the beach and the moon only),
only within the window. On the beach a refill pass fills a print back in 150 s,
and the swash zone keeps none; the moon has no wind and keeps them until they
leave the window. The prints are drawn by each client from what it sees, and are
never sent. The xenomorph's paws leave none yet.
