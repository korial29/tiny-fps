# Hunter

Le modèle 3D du Hunter est considéré comme déjà créé. Ce plan couvre son intégration jouable
dans `tiny-fps`, inspirée d’_Aliens versus Predator_ (1999). Les armes et la vision doivent être
résolues par l’hôte et prédites par le client, comme le reste du combat.

## Étapes PR

1. **Socle, menus et portrait** — rôle réseau stable sur toutes les cartes; choix dans le menu;
   portrait pixel-art dans le HUD et la radio. (PR #334)
2. **Armes** — lames de poignet, harpon, disque volant qui revient au lanceur et laser d’épaule
   avec assistance de visée bornée, tous validés par l’hôte. (PR #338)
3. **Vision** — bascule locale entre vision thermique et détection des Xénomorphes, avec commande
   et indicateur HUD. (PR séparée)
4. **Cris** — générer des cris originaux pour le Hunter et les intégrer à la radio. (PR séparée)

## Ordre technique

Les états de combat sont autoritatifs côté hôte et prédits par le client. Chaque nouvelle arme
ajoute des champs réseau seulement si les états existants ne suffisent pas. L’assistance de visée et
les visions ne doivent pas transmettre aux autres clients des informations de cible cachées.

## État

- [x] PR #334 : rôle, menus, disponibilité sur les cartes et portrait pixel-art HUD/radio.
- [x] PR #338 : lames doubles en vue première et troisième personne; harpon rapide; disque renvoyé
      vers son porteur et récupéré au contact; laser d’épaule avec acquisition hôte dans un cône limité.
- [x] PR #339 : touche V pour alterner vision normale, thermique et détection locale des Xénomorphes.
- [x] PR #340 : douleur et mort avec une voix originale; appel de frag synthétisé transmis sur la radio alliée.
- [x] Canon d’épaule : arme innée sur la touche 3, dépliée et visible en vue première personne (voir ci-dessous).

Les cris et appels Hunter sont synthétisés par le moteur audio du jeu; ils n’utilisent aucun extrait
enregistré.

## Shoulder cannon

The Hunter's shoulder cannon, on key 4 (the user, 2026-11-23). He finds it on the rail gun rack (the
user, 2026-11-26): see [Radio, racks and HUD](#radio-racks-and-hud-the-user-2026-11-24).

- **Found, then kept until death.** It comes from the rail gun rack. It never heats or swaps a capsule, and G does not
  fire the rail gun's ring with it (`src/shared/gun/trigger.ts`).
- **Battery.** It holds `HUNTER_CELLS` (15) shots in `cap`. Each shot spends one, and it does not
  fire empty. Each `HUNTER_CELL_TICKS` (1.5 s) without firing brings one back, counted down in
  `rail` (both u8 on the wire). A shot starts the count over. He gets a full battery at the spawn
  and when he takes the class after it (with his harpoon, `ammo` -1). What is left of a marine's
  rail gun is cut to the battery's. The HUD shows the shots left (`combat/index.ts`).
- **Fire and lock.** Each click fires, then one shot each `HUNTER_LASER_COOL` ticks while held
  (`p.cool`, predicted in `gun.ts`). A shot goes down the look and the first enemy in its line takes
  `HUNTER_LASER_HP` (3) (`Room.shoulder()`). The lock starts on the enemy most in line with the
  look, within about 10° (cos > 0.985), 80 m and in sight. It keeps him while he stays on the
  screen (`onScreen()`, `SCREEN`, shared by host and client); once he leaves it, it is lost and
  starts over. After `HUNTER_LASER_LOCK` (3 s) it is locked: the shots go at him and the cannon
  turns to follow him. `HUNTER_LASER_COOL` is 15 at most: `cool` is 4 bits on the wire.
- **Its sight.** The three red sides of a triangle round the foe, shown only from the moment a lock
  starts, never with no one to track (the user, 2026-11-26): tracking, they stand far out, each
  drifting and tilting on its own beat; they close in over the 3 s and join into the triangle at
  the lock, which then turns at 180° a second (`hunterAim()`). The HUD reads the rule locally and sends nothing to the other players. Every
  shot is seen as a red beam from the cannon's muzzle (`Tracer.laser()`), to the locked foe.
- **Folds out.** Stowed, it lies back along his left shoulder; taken, it swings out about the top of
  its post (`CANNON_HINGE`) in `CANNON_SWING` (0.35 s) and points along his look. In the own view it
  rises from under the left shoulder into the top left of the view and points at what the look
  meets (`body.ts`), on its post, which stands on the left shoulder and comes into the view from
  its bottom left corner (`SHOULDER`, `postVertices()`). Its shots are seen to leave from its muzzle in both views. With it, his hands
  hold nothing (`handsFree()`).
- **Shape.** After a reference picture (the user, 2026-11-24), in the size of the cannon it
  replaces and with the same hinge and muzzle: a chamfered receiver (`hull()`) with a stepped
  housing, a finned barrel to a collar round a dark bore, and a drum on its side at the back with
  treads and bolts (`drum()`). It stands on a jointed arm (`CANNON_ELBOW`, part `Laser knuckle`)
  whose foot turns in a turret on a boss raised out of the left shoulder plate: the boss's skirt
  follows the plate's own surface (`plateTop()`). The far level leaves out the knuckle, the turret,
  the housing, the fore-end and the small parts; the gasket, the studs and the turret's teeth show
  only from close. In the own view the knuckle keeps its shape at its place along the stretched
  arm (`postVertices()`).
- **Tracking sound.** After the first 5 s of a Predator target-lock clip: on a new target three dry
  clicks round 700 Hz 75 ms apart and a breath of noise (`SOUND.HUNTER_TRACK`), then a looped
  electronic hum at 1.5 kHz over 1.2 kHz, each buzzing at 65 Hz, until the lock
  (`SOUND.HUNTER_SEEK`). The lock keeps its tone (`SOUND.HUNTER_LOCK`).
- **Wrist computer.** After a prop's photograph (the user, 2026-11-24): a worn pewter housing of
  brushed metal on the back of his left bracer, its lid open on a rod hinge (`computer.ts`). On its
  deck, from the elbow to the wrist: a plate with two claws, four cells of black glass in a raised
  bezel, three bars and the fire key. A ribbed spring runs along its near edge and an engraved
  skirt falls round the forearm on its near side. Each cell is a glyph of short red dashes; two lit dashes are one
  shot, the cells count `SHOTS` (4, 4, 4 and 3), and they go out from the wrist's to the elbow's.
  With the cannon out,
  in the own view (the user, 2026-11-24, after a reference shot), the left arm bends in low on the
  left of the view, the computer facing up (`COMPUTER`). The right forearm comes in from the right,
  bent nearly level, the hand straight on its line, the index on the computer (`POKE`). It presses
  at each shot (`cool`). The view above stays clear.

## Wrist laser

A rapid-fire laser on his right forearm (the user, 2026-12-04), on key 3 since 2026-12-30 (6 before). It takes the flak
shotgun's fields, so the wire is unchanged: `flak` its rounds, `flaked` in hand, `shells` its
rockets, `KEY.RAIL` with `KEY.RIFLE` its choice. Its numbers are in `src/shared/repeater/constants.ts`.

- **Found on the rocket launcher's rack**, full (`REPEATER_ROUNDS`, `REPEATER_ROCKETS`) on each
  arrival, lost on going down. No reload, no recharge. Every map has that rack.
- **Fire.** Salvos, as an assault rifle's (the user, 2026-12-05): a press fires `REPEATER_SALVO`
  rounds, `REPEATER_COOL` ticks apart, and held the next salvo follows `REPEATER_REST` ticks after
  (`pulse()`). What is left of a salvo is `burst`, as the pistol's. Each is the laser rifle's ball
  (`round()`), with its damage, flight, flash and marks on the map.
- **Rocket.** G launches one of the rocket launcher's, one each `REPEATER_RELOAD` ticks (`loading`).
  In the conquest's ranked rooms and in the caves the rockets come at rank 7 alone
  (`LASER_ROCKETS_RANK`, `src/shared/rank/data.ts`; the user, 2026-12-30). Under it his kit's
  `laserRockets` is 0: no spawn, find or ammunition pack gives one, `restock()` keeps none, G clicks
  dry (`Controls.rocketless`) and the HUD shows the rounds alone. Rooms without ranks and the
  tactics, whose fighters take the class's own kit, carry the three as before.
- **Recoil.** Each shot kicks the look and the view (`combat/step.ts`) and throws the arm back
  (`KICKS`, `view.ts`), the rocket much harder.
- **Lock.** The shoulder cannon's own (`guides()`, `Room.lockedFoe()`, `src/client/play/hunter.ts`),
  kept through a switch from one to the other. Locked on, its rounds
  leave for the foe, ahead of him by the way he goes while they fly (`Room.pulse()`).
- **Client.** `src/client/hunter/repeater/`: its place on the arm (`frame.ts`), the meshes
  (`model.ts`), its pieces and muzzle (`draw.ts`) and the arm (`view.ts`). His
  hands hold nothing (`handsFree()`).
- **Shape.** A pewter fairing runs from the body's flanks down onto the right bracer (`mount.ts`),
  held by bronze straps that wrap round the bracer into bevelled lugs, with a sleeved conduit, vents
  that follow the flank, a bevelled nose lip and a slot for the blade. A blade over three thin
  barrels turns by one a shot; the vents and the barrels glow with the heat. With another weapon
  in use the blade and the barrels slide back into the body (`SLIDE`), clear of what the hand holds.
  The Hunter's bracers have a rolled lip into the skin (`body/hunter.ts`).
- **Arm.** The forearm lies on the shot exactly (`extend()`), so the barrels point where the beam
  goes. The arm stretches out to fire alone (the user, 2026-12-30; `lift.ts`): there in three
  frames, held through a salvo and `LINGER` after it. Else it is folded (`FOLD`, `FOLD_SEEN`), the
  laser in the lower right of his own view and before his ribs as others see him, the sign that it
  is chosen. The first shot leaves from the stretched arm's muzzle, in both views.
- **Blades.** While it is chosen the wrist blades are slid into the bracer, in both views (the user,
  2026-12-30): `Runner.sheath` and `slideBlades()` as others see him, `SHEATHE` in his own.
  In the own view the fist is turned palm-down, the back of the hand to the sky, closed fully while
  aiming, the arm a little right and forward so the knuckles show past the bracer and the wrist
  blades slide out over the fist; the runner's arm keeps its earlier pose.

## Blades, harpoon and slots (the user, 2026-11-23)

- **Slots.** The wrist blades are on 1, his pistol on 2, the wrist laser on 3, the cannon on 4, the
  disc on 5 (the user, 2026-11-26) and the harpoon on 6. The laser and the harpoon changed places on
  2026-12-30 (the user), in every mode, on the client alone. He spawns with the blades alone, in hand, and finds the other
  five on the racks; a slot he has not filled leaves the blades in hand, and the HUD shows only the slots he has filled.
  The client's key and wheel order is `HUNTER_SLOTS` (`slotted()`, `src/client/play/input.ts`). On the
  wire the harpoon is the gun (no weapon key), the cannon `KEY.RAIL`, the disc `KEY.RIFLE`, and the
  pistol `KEY.FISTS`: he has no fists, so the bit is free for it (`WEAPON.SIDE` on the client).
- **Pistol (the user, 2026-11-26, rebuilt 2026-11-28).** A model of its own (`hunterPistol()`,
  `src/client/gun/pistol.ts`) on the plasma gun's grip, battery, button and screen face, so the hands
  and the swap need nothing new. Built as a modern hand cannon: a straight slide round the bore,
  its axis raised level with the screen (`HUNTER_MUZZLE`, 10.5 cm up against the marine's 7.5;
  `tip()` takes it when `bronze`), the screen in an optic block on the slide's back, a low frame
  (2.8 cm) to a dust cover under the muzzle, a trigger, and the first model's bronze guard under
  the hand, from behind the grip to a strut up to the dust cover. Worn bronze with bone-paint
  tribal marks (chevrons on the slide, tally marks on the block, a band of teeth on the
  guard, diamonds down the rib), grooves cut as a dark strip over a lit lip (serrations at both
  ends of the slide, its rib, an ejection port, the rail's slots), sights, and leather round the
  grip. Drawn worn at level 3 (`Draw.w`): the armour's scuffs from the shader, 1.8 times as dense.
  Its screen sits in the back face behind a raised bezel, no lit outline, and counts the battery in
  his wrist computer's four glyphs, two dashes a shot (`readout()` with `glyphs`). Held in the
  right hand alone. 2,742 vertices near, 1,638 far. It keeps its own shots, battery and in-hand
  flag (`side`, `sideMag`, `sided`, two bytes more per player on the wire) apart from the
  harpoon's `ammo` and `mag`. While it is in hand, `step()` swaps them into the gun's fields and
  fires, charges, bursts (G) and reloads it with the gun's own code, then swaps them back
  (`sideSwap()`): it shoots plasma as the marine's, step for step (`hunter/hunter.test.ts`), but for:
  - **Damage.** Half again the marine's, plain or charged (`Kit.pistol` 1.5, `room.ts`): two
    plain shots take 3 health.
  - **Burst.** Two shots on G, not `BURST` (`Kit.burst`).
  - **Recoil.** A Desert Eagle's (the user, 2026-11-28): the look climbs 2.5 times `RECOIL`
    plain and up to 17.5 times charged (`combat/step.ts`); the gun in view kicks twice as hard,
    up to 5 charged, and settles in a fifth of a second (`fire(power, heavy)`, `play/effects.ts`). It
    is pushed back at most 15 cm; past that it only throws its nose up. Third person has no kick,
    as for every gun.
  - **Colour.** Its balls, flash, splash and their lights are yellow (`YELLOW`,
    `beams/constants.ts`), the shooter told by `balls.frame()`'s `gold`; a charged one still
    turns orange.
- **Disc.** It takes the laser rifle's slot (`KEY.RIFLE`, `rifled`, `rifle` 0: carried, nothing
  to spend), so the wire is unchanged. FIRE throws it (`STRIKE.DISK`) only while it is in his hand:
  it flies out and comes back to him like a boomerang (`Room.fly()`). His `clip` counts the ticks
  before a thrown disc is in his hand again, `DISK_LOST` (2 s) at the throw; the room sets it to 0
  as he catches it, and a disc still out when it runs down (stuck) is gone and back in the hand.
  `clip` is sent in the snapshot, so the client predicts the next throw exactly; the old cooldown
  in `cool` had only 4 bits on the wire and let the client throw at will. In the own view the arm
  throws it flat, backhand, and the hand stays empty while it is out (`throwOf()`, `body/constants.ts`); the
  others see the hand and the hip empty too. The throw sounds like a blade cutting the air, the
  catch like a clap with a short metal ring, and the shoulder cannon reloads in silence. G with the
  blades no longer throws it. In hand it is the hip's disc (`discVertices()`, `src/client/hunter/disc.ts`),
  and the hip's is hidden. In the own view the hand lies on the disc, both nearly flat, the fingers ahead (`DISC_TILT`), the
  palm flat on its hub and the fingers and the thumb fanned out
  over it, flat on its hub, bent to grip it over their three joints, most at the middle one (`DISC_SPREAD`, `DISC_HOOK`, `HOOK`,
  `Grip.spread`, `Grip.hook`, `THUMB_WIDE`)
  (`DISC_HOLD`, `DISC_CURL`, `DISC_RAISE`, `DISC_TILT`). The disc in hand and in flight is
  `DISC_SCALE` (1.5) times the hip's; it touches the map at `DISK_R` and a body at `DISK_REACH` (0.5 m, the user, 2026-11-25); in flight it is the same mesh, spinning
  nearly flat, with a blue trail (`Tracer.solids()` and `draw()`, `src/client/beams/tracer.ts`).
  Chosen, it is taken off the belt (the user, 2026-11-30): the hand goes down to the hip, has the
  disc at `DISC_DRAW.grab` (0.12 s, the hip's stays on him until then) and is up at `DISC_DRAW.up`
  (0.4 s); only then the six blades unfold, over `DISC_OPEN.over` (0.24 s), a little past their
  stops (`discReach()`, `discOpen()`, `discFold()`: each tip slides out along the blade's own
  curve, `DISC_BLADE`). `SOUND.HUNTER_DISC_OPEN` is timed on it: the clip, a hiss of steel with a
  ratchet's tooth for each blade, then the lock and its ring. The others see and hear it too
  (`Runner.disc`). Nothing unfolds or sounds while the disc is thrown (`clip`).
- **Blades' shape.** After a model (the user, 2026-11-24): a long straight shank, a flare with a
  round notch behind it, two barbs swept back and a long point, in pale blue steel, splayed a
  little toward their points (`WRIST_SPLAY`) and straight. Their housing is
  low and square, with a ribbed rail along each shoulder and a slot for each
  blade in its flat nose. The blades are no deeper than it, so they stay inside it folded and
  clear of the hand out (`src/client/katana/wrist.ts`). They slide out to `SOUND.HUNTER_BLADE_DRAW`: a
  loud scrape, each blade's locking click, the bracer's thunk and a ring.
- **No thrust.** The blades slash where the katana would thrust: FORWARD with FIRE gives `CUT.SLASH`,
  and its special the leap, never the lunge (`cutOf(keys, false)`, `src/shared/blade.ts`).
- **The blades in the own view.** The right hand is a clenched fist, the blades rolled well over to
  the right (`CLAW_ROLL`). The left arm comes up into a guard, its hand open (`GUARD`). In a cut it
  reaches out ahead through the wind-up and snaps in to the belly on the strike (`counter()`).
- **Scope.** The harpoon's special is a sniper scope: held on the right button or G, the view eases
  to an 18° field (about 4×) and the look slows; the left button fires. The host's step gives the
  harpoon no G burst.
  The ninja's yumi has the same zoom on G or the right button (2026-12-01), with a bead-in-a-ring
  overlay (`.scoped.bow`) instead of a crosshair; its first-person hold and sight are in
  `src/client/ninja/view.ts` (`SIGHT`).
- **Reload.** The gun stays in aim. The fired bolt is drawn leaving the tube; from 35 % of the 1.3 s
  reload the next bolt slides in from behind and seats by 85 %, with its own synthesised sound
  (`SOUND.HARPOON_RELOAD`: a servo whine, the slide, the lock home).

## Cannon shot, visions and music (the user, 2026-11-23)

- **Cannon shot.** Each shot is seen as a red ball the pistol's size flying from the muzzle at
  `PLASMA_SPEED`, bursting where it ends (`Tracer.laser()`). The host has already dealt the hit.
- **Cannon shock (the user, 2026-11-29: frightening, powerful).** Where the ball strikes, a
  blinding flash lights the foe up for `FLARE` (0.3 s): a violet halo, an electric blue and a white
  core, out to `FLARE_R` (1.3 m) at once then collapsing, with a point light (`FLARE_RANGE`,
  `FLARE_LIGHT`, `src/client/beams/`). Each strike is heard there (`Tracer.landed()`):
  `SOUND.HUNTER_SHOCK`, an electric crack, a thunderclap diving under it, arcing and a rumble. The
  shot itself, `SOUND.HUNTER_LASER`, is a charge that whips into a heavy discharge.
- **Shredding kills (the user, 2026-11-29).** A harpoon bolt is a one-shot: `HARPOON_HP` puts
  anyone down through any armour, but in a tactics match, where it takes 5
  ([marksman weapons](WEAPON.md#marksman-weapons-the-slow-pistol-the-one-shot-bow-and-harpoon-the-user-2026-12-10)). A Hunter's harpoon, pistol or cannon that puts a foe down takes
  his head and all four limbs (`shred()` in `src/shared/survival/limbs.ts`, `PlayerState.shred`,
  bit 7 of the fall's byte on the wire): the harpoon throws them as pieces in sparks (`lost` HEAD),
  the pistol and the cannon burst them in blood, acid on a xenomorph (`lost` BURST). A shot a
  ninja's katana sent back, his disc and his blades do not shred. The client draws the trunk
  alone, every stump closed (`trunk()` and the xenomorph's `husk()`, `src/client/skin/`), the five
  pieces in `track()` (`src/client/ragdoll/limbs.ts`), the hands limp on the arms.
- **Thermal.** Shows the humans (marines, ninjas, astronauts) warm: the world is blue; a body goes
  green to yellow, orange and red from cold to hot: a red core and belly, an orange chest, the top
  of the head yellow, the arms yellow above and green at the hands, the legs yellow to green
  (`tv()`, `hpal()`, the heat in `render.ts`). The xenomorphs show cold, all in blue
  (`hunterVision()`'s `cold`); Hunters do not show.
- **Alien scan.** Shows the xenomorphs only: an orange world, each xenomorph glowing cyan (`av()`).
- **Music.** Either vision fades the music out; the heartbeat and the static play in its place
  (`Audio.hush()`).

## Look (the user, 2026-11-24, after a reference picture)

All in `src/client/hunter/`; nothing here is on the wire.

- **Dreadlocks.** Eight separate locks a side (`DREADS`, part `Dreads`), rooted under the shell's rim
  from the temple round to the nape, each of its own length with bronze rings. The first three of
  each side fall in front of the shoulder plates onto the chest. They are tubes swept along a curve
  (`sweep()`), hung since 2026-12-24 as the bare head's (`hair.ts`): they swing behind the head, trail
  as he goes, and lie on his back, chest and shoulders (`drape.ts`, a grid of distances baked from the
  sculpt as the rig is built; numbers in `data/hair.ts`). A head cut off keeps them as sculpted, and
  they lie through a harpoon stowed on his back.
  The left ones stay inside the shoulder cannon's post. The far level leaves them out.
- **Helmet.** Narrower (`HELM_WIDTH`). The shell's lower edge dips to the bridge of the nose
  (`brow()`), the eyes are two glossy black slots close to it (`aperture()`, set back under the brow),
  and the two brow bands meet in a V on the bridge and climb to the temples, nearly twice as tall.
- **Body.** The armpit is cut about 9 cm higher (`PIT`, `PIT_ARM`), the upper arm and the shoulders
  are leaner, the chest thinner from the side (`CHEST_THIN`) and the flanks straighter.
- **Hide.** Olive (`HIDE`), lightened to a green beige over the pecs and the abs (`HIDE_LIGHT`), with
  dark green spots gathered on the flanks, the back and the limbs (`HIDE_SPOT`). Painted per vertex.
  The hands (`HUNTER_HAND`, `body/fingers.ts`) take the same olive in both views.
- **Hands** (the user, 2026-11-26). His bare hands on the shared hand (below): long pointed nails,
  thin plates that leave the skin on the last phalanx and run 20 mm past the fingertip (`NAIL`,
  `body/hand-shape.ts`); his hide's spots along the edges of the hand and the sides of the fingers, each
  with its twin across the middle, in a lighter green (`handSpots()`, `body/spots.ts`); a lighter
  band down the middle of the hand and a grain painted per vertex (`hideAt()`, `body/hide.ts`); and
  the shader's skin pass at part strength (`HAND_SKIN`) with a coarser grain of its own
  (`HAND_GRAIN`, `mesh.ts`). The frame's vertices carry no rest place, so the renderer hands the
  shader the two wrists' frames each frame (`Body.palms`, `palmsOf()`, the uniform `Hh`) and the
  vertex shader finds a hand's skin in the hand's own space: the grain stays on the hand as it
  moves. His fist is a true one (`HUNTER_FIST` 1).
- **Spots.** Small round dark green dots (`spots()`, `SPOTS` to a square metre), the same on his two
  sides, thick on the flanks, the back and the limbs and thinning out over the chest. Each is a flat
  hexagon laid on the skin, rigid on its nearest bone. The painted blotches are mirrored too.
- **Net.** The chest's net and the new sleeves (`Arm net`, down to the bracers) follow the skin's
  bones and bends (`BENDY`), so they no longer sink into it as the trunk twists. They are 11 700
  vertices a Hunter in the bands blended on the CPU each frame: nine Hunters within 10 m cost
  4.3 ms a frame (2.1 on master). Riding whole on their nearest bones from 4 to 10 m cost nothing
  but opened the net 23 cm at the elbows, shoulders and waist of a running Hunter (the user,
  2026-11-24: nets that bend).
- **Yoke.** Black leather as the belt's strips over the base of the neck and the collarbones, from
  one shoulder plate to the other (`yoke()`, above `yokeLine()`); the net ends under it.
- **Necklace.** A cord from the neck to the breastbone with four rodent skulls, six fangs and a
  bronze ring round a red stone, laid on the chest's triangles (`front()`), rigid on the chest.
- **Side armour.** A plate over his left pec, from beside the breastbone to the flank and up under
  the yoke, its lower edge drawn to a point, and two lames under it down the side of the abs
  (courses 4 to 6 of the `Rib guard`, cut on the skin's faces in sixteenths). It goes under the
  shoulder plate (`tuck`), and the necklace lies over it.
- **Wrist blades.** They and their housing stand off the back of the hand and sit up the forearm
  (`WRIST_LIFT`, `WRIST_UP`); the cut trail (`hunterWristEnds()`) moves with them.
- **Shoulder plates and belt strips (the user, 2026-11-30).** The plates followed the collarbone
  rigidly while the skin they are fitted to blends the chest and the arm, so a lifted arm's skin
  came through them: they now follow the chest and the arm (`followed()`, in `BENDY`), as the nets
  and the yoke do. The ring of strips under the belt looked puffy: their flare is 2 cm at the
  sides and 2.2 cm front and back (`FLARE`, was 5.5 and 4.1), `OVER_THIGH` 8.5 cm (was 11; at 5 cm
  the thighs came through) and the tassets flare 2 and 3 cm. The strips lie closer to the thighs,
  so at rest some swing out up to 7 degrees, and up to 22 with his legs apart (`stripTurns()`: laid on the skin of the thighs, 2026-12-26). A thin gap shows between two front
  strips with the legs apart.

## Radio, racks and HUD (the user, 2026-11-24)

In conquest's ranked rooms alone (the user, 2026-12-16) there are no racks: his rank gives his
weapons at each spawn (blades 1, pistol 1, wrist laser 2, disc 5, harpoon 6, shoulder cannon 7;
`src/shared/rank/data.ts`). Everywhere else he finds them on the racks, as below.

- **Racks.** Every rack serves both teams (`restock()`, `src/shared/gun/racks.ts`) and stands yellow
  (`RACK_RGB`, `src/client/render/props.ts`). Each class sees the racks its own way (`rackSetOf()`): the
  xenomorph none, since it takes nothing from them, and the Hunter his own weapons.
- **The Hunter's arsenal (the user, 2026-11-26).** He spawns with his wrist blades alone, and loses
  the rest when he dies. A weapon he has not found is not drawn on him either: no harpoon on his
  back, no cannon on his shoulder, no disc at his hip (`soldier.ts`, `body.ts`); the menus'
  pictures show him with all of it (`HUNTER_GEAR`). On arrival at a rack he takes his own weapon and no standard one: the
  katana rack gives the harpoon and refills its bolts, the rail gun rack the shoulder cannon with a
  full battery, the rifle rack the disc (one: no second while the first is out). The gun rack gives
  him his pistol, with the marine's shots and battery. A weapon he has not found reads -1 in its field (`ammo`, `rail`, `rifle`); one
  just found comes to hand (`chosen()`, `src/client/play/input.ts`). Ammo packs fill his harpoon only,
  and rail cells are not his (`Room.heal()`). Bots go to his racks as to the others
  (`harpoon rack`, `cannon rack`, `disc rack` in `src/shared/bot/goal.ts`).
- **Radio.** After each frag the Hunter answers in turn (`HUNTER_CALLS`, `src/client/play/taunt.ts`):
  a spoken line, his victim's own voice mimicked, a line, `SOUND.HUNTER_CLICKS` (a trill of throat
  clicks over a gurgle), a line, `SOUND.HUNTER_GROWL`. The eight lines (the user, 2026-12-23) are in
  the voice of the conquest's Krigare advisor (`scripts/hunter.py`, on `scripts/advisors.py`'s
  settings), in a sprite of their own that loads once a Hunter is in the roster
  (`src/client/voice/hunter-play.ts`); all the Hunters share their turn, so none is said twice
  running. The mimicry is one of the victim's
  taunts said back, as the Predator does: slower and deeper, half ring-modulated at 48 Hz, its
  first 0.13 s stuttered twice (`MIMIC`, `src/client/sfx/mimic.ts`). A victim with no
  voice (a xenomorph, a Hunter) gets the next call instead.
  The screen shows his own 3D model, helmet on (`faceShot()`, `src/client/render/shots.ts`),
  not the HUD's 2D face sprite (the user, 2026-12-23).
- **HUD.** His own glyphs over the counter, one for the weapon in hand (`dl.h0` to `dl.h3`):
  the blades in steel blue, the harpoon in bronze, the cannon in plasma red, the disc in silver.
- **Blades out.** They slide out each time they are taken, not only the first: after the press
  (`pressAt(1)`), once the arm is up, with `SOUND.HUNTER_BLADE_DRAW` in time (`body.ts`,
  `shing()` in `combat/cues.ts`).

## Body motion (the user, 2026-11-30)

The third-person body was too stiff at every level, the arms most of all. Only the Hunter changed;
the first-person view and the other classes did not.

- **Loose arms.** With nothing in his hands he stands with each arm hanging bent and a little apart
  from the other (`HANG`), drifting on slow waves of its own (`DRIFT`), instead of the bare-hands
  guard or straight down. `settle()` eases how much he stands at ease and how much his arms are his
  own (0 on a ledge, a wall, a seat or swimming); `supple()` lays them over the gait
  (`src/client/hunter/motion.ts`). The hand that holds the disc carries it low, trailed on the run.
  On the move his arms follow a man's swing, `swing()` in FK (long arm and small swing walking;
  elbow near a right angle, fist from hip to chest running; against the legs). It replaces the
  runner's pump, which on his longer bones left the left arm nearly straight and threw the pistol
  hand up to his head. The claws' guard drifts (`GUARD_DRIFT` in `carry.ts`), goes with the steps
  at a slow walk (`STEP`) and gives way to `swing()` by `pumping(speed)` on the run. The pistol in
  hand counts as held like the disc: low before him standing, trailed on the run. His baked left
  hand is half closed (curl 0.55).
- **The harpoon in both hands.** Like the marine's long gun: at the ready across the body, levelled
  at the shot by `r.aim`, the right hand on the grip and the left palm up under its body. Both hands
  stay on it while he runs and sprints (`shafted()` in `src/client/soldier/harpoon.ts`, solved on his
  own bones with `hunterPose()`). It is drawn at his own hand, not at the runner's smaller arm.
  The left hand goes to the harpoon where the right hand really has it, and both arms are laid from
  one fixed pose, not from the empty arms' swing under the hold, which rolled them. The hold's pace,
  phase and aim are eased (`shaftOf()`). In his own view the left elbow keeps its bend
  (`HARPOON_LOCK`) and the forearm never turns over (`unwrung()`); `soldier/harpoon.test.ts` holds
  both (issue #797).
- Not yet looked at: the aimed pose and the reload (the left hand leaving for the pouch).
