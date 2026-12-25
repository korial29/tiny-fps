# Characters

The user's direction, 2026-11-05: focus on the characters, realistic bodies and natural movement, procedural, with no assets (the user's choice over a 3D model with motion capture). Budgets stay: client 40 KB gzip (32.2 KB at the start of this phase), local 16 KB.

Prior art, for the ideas only:

- David Rosen's GDC talk _An Indie Approach to Procedural Animation_ (Overgrowth): a few key poses, smooth interpolation, springs and inverse kinematics.
- Biomechanics gait data: hip, knee and ankle angles over a stride for walking and running.

## Steps

| #   | Step                 | What changes                                                                                                                                                                                                                                                                                                                                                                                              |
| --- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Skinned body         | One shared skeleton (`rig.ts`) for the own body and the other runners. A continuous skin, generated from cross-section profiles (shoulders, chest, waist, hips, thighs, calves, arms, hands, head), weighted to the bones and deformed on the CPU each frame: no gaps at the joints, no capsules. Clothes as colour regions on the same skin: jacket in the team colour, trousers, shoes, gloves, a hood. |
| C2  | Natural gait         | Walk, run and sprint cycles from gait tables, with cadence and stride from the speed. Feet planted by inverse kinematics (no sliding). The pelvis drops and rotates, the shoulders counter-rotate, the arms swing with a bent elbow, the head stays steady. A lean with acceleration and in turns. Springs for secondary motion (hood, flag). Inertialised transitions between modes.                     |
| C3  | Moves on the new rig | Jump, double jump, fall, landing, dash, hang, climb, wall-run, slide, crouch, stumble, re-posed on the new skeleton with the C2 layers. The own first-person arms and legs use the same rig and skin, seen from the eye.                                                                                                                                                                                  |

C1, C2 and C3 are done. The other runners wear the skin and move with the gait, and their parkour moves are posed for real (`MOVES`, plus two-bone IK for the hands and feet that touch the world: the lip of a ledge, a wall, the floor of a slide; see `reach()` in `gait/reach.ts`). The own first-person body runs its own gait from the predicted state and draws the same skin without the head (`body(2)`) and with fingered gloves: each frame it puts the head at the camera, leans the trunk with the look, solves the legs again onto the feet the gait planted, and reaches the hands for goals in the camera's space.

The look of the runners (the user, 2026-11-07): the sleeves hang from armpits 10 cm under the shoulder joints, so the arms stand apart from the chest; each runner has two eyes (a white almond with a dark iris, in place of the shades) and a hair colour of his own, picked from eight by his id (`hairOf()` in `skin.ts`), the same for every viewer. The near skin was 3 867 vertices, its budget 3 900.

Looking down in first person (the user, 2026-12-08): the render camera pivots about the neck joint like a real head (`src/client/body/head.ts`, tuned in `body/data/head.ts`: `TILT_MOST`, `TILT_EASE`, `NECK_SHARE`), so the whole chest plate and the boots stay in view and the near plane never cuts the body. Only the render camera moves; the simulation eye, the aim and the shot origin do not, and `pose.ts` takes the same offset off so the body keeps its real height. The gun wrist is kept within a man's bend when aiming low (`src/client/body/wrist.ts`, limits in `body/data/wrist.ts`): the shoulder and elbow carry the move. The flak shotgun is left out until its folded arm pose is reworked.

The hand (the user, 2026-11-26, "a more real hand"), from the proportions of a reference mesh measured in Blender and written again as code (`src/client/body/`): the fingers turn out of the palm over two rings with the head of the knuckle on the back (`KNUCKLE`, `fingers.ts`), flesh under each phalanx and a head on each joint; the palm goes on past the knuckles in webs between the fingers (`webs.ts`), has a man's flesh on it (the pad along the little finger, the hollow, the pads under the knuckles: `palm.ts`) and a back level with the fingers; the thumb's mound is twice as fine and sits on the palm's own skin with its normals, drawn out into the skin toward the index (`mound.ts`); the weld to the fingers is `weld.ts`, the glove's shell, plate and strap `gear.ts`. Past a grip's curl (0.9) the hand closes into a square fist: the first bone at a right angle to the back of the hand, the joints beyond tighter and pressed flat inside (`FIST_JOINTS`, `CREASE`). A gloved hand is 8 652 vertices (6 930 before), the Hunter's 9 912, a near runner's 624 as before.

The head and the face (the user, 2026-11-07, "a more realistic body, many more polygons"): the head is no longer rings written by hand but a surface (`section()`, `face()`, `jaw()` in `skin.ts`). Per height a cross-section of the skull, flatter at the front; the face carved into it along its normal: the nose with its bridge set in and its wings, the brow, sockets and lids over the irises, cheekbones, lips, the chin; under a jaw line it blends into the neck, sharp under the chin, soft at the nape. The ears are pieces of their own, like the eyes. Colours are per triangle corner, so the hairline, the brows and the lips blend instead of stepping. Three levels for the other runners: far (beyond `NEAR`, 10 m) 1 716 vertices drawn, near 7 494, close (within `CLOSE`, 4 m) 21 942, with twice the rings (Catmull-Rom, `finer()`) and half more sides; about 1.5 ms of skinning a close runner. The own body keeps the near rings: 2 628.

The marine's face, 2026-12-04 (the user: a better face, male and female; "relaxed and happy is odd in a fight"). The hairline now fades per vertex across its edge (`Wa` in `vert.ts`, read in `frag.ts`) instead of switching hair and skin material per triangle, which drew stair steps; its curve (`hairline()`, `skin/head.ts`) is a monotone cubic, with a tapered sideburn and a fade on the sides and the nape. The eyes have darker shaded whites, a lower upper lid with a crease shadow, a deeper socket, a caruncle and a lash line. What sets his face from hers is one table, `skin/traits.ts` (`MALE`, `FEMALE`, picked by `fem`): his square jaw, defined angle and broad square chin, her softer jaw, small chin, flatter brows and less pouty lips. At rest the face is stern (`POSE.NEUTRAL`: brows down, lids tense, lips pressed, a slight frown, no smile), and a face starts at it. A man who carries the cigar (`smokes()` in `soldier/cigar.ts`; never the woman or the ninja) grips it in clenched teeth (`CH.BITE`, mouth half open on the premolars added in `skin/shape/face.ts`). Expression lines are baked into the skin shading (`skin/shape/lines.ts`, strengths in `traits.ts`): frown, forehead, under-eye shadows, faint nasolabial folds and a crow's-foot crease, marked on him and very light on her. Vertices drawn with the pieces, before to after, him: close 118 065 to 118 479, near 27 960 to 27 990, far 7 686; her: close 188 082 to 188 496, near 30 660 to 30 690, far 8 154. Limits: the buzz cut reads paler than before, the upper teeth read as a band up close, and the lines are soft creases (the close mesh cannot hold millimetre lines).

Combat-ready idles (the user, 2026-12-21: the idles read as mannequins, "something more warlike"): each class stands in its own stance, in a match (third person) and in the preview. The rows are in `src/client/ready/data.ts` (feet, knees, trunk, sway, scan, breath, arms), picked by `stanceOf()`: the marine (and the astronaut) braced behind a gun at the low ready, the ninja low and bladed behind his katana, the Hunter wide with his claws off his sides, the xenomorph coiled on its prowl with a lashing tail. The stance is a layer on a spring over the plain guard (`gait.ready`): it goes as he sets off, and the hands leave it for a shot, a reload or a look well up or down. Its life is seeded noise, dwells and settles (`life.ts`). The Dictator, crawlers and zombies have none, nor the calm pictures (`Shot.calm`: the head and the face). `pose-report --measure` measures the plain guard (`plain`).

Ledge grab, hang and climb (the user, 2026-12-09, after a Mirror's Edge reference): keyframe clips in first and third person, animation only (physics, timings, prediction and bots unchanged, no vertices added). First person, `src/client/clip/ledge.ts`: the hands catch the edge (left a beat before the right), palms on the top with the fingers forward, a press-out on the climb. While hanging the drawn eye sits 0.45 m above the sim eye (`clip/ledge-eye.ts`, render only, shots keep the sim eye) so the top reads as a thin strip; looking down slides the render camera onto the nose so the body is never seen from inside. Third person: `src/client/gait/ledge.ts` (feet meet the wall, the hang breathes, the climb pivots the hands on the top and steps the left foot onto it), `gait/joints.ts` (joint limits, wrists within human range) and `body/ledge.ts`. `body/ledge-look.test.ts` checks the view and the wrist limits; `gait/contacts.test.ts` bounds the hands (0.38 to 0.55 m apart) and feet.

## Character animation rules

Moved from `AGENTS.md` (2026-12-17); the `animator` agent holds them (the `sculptor` keeps shapes).

Character movement follows the human anatomy and skeleton, and looks fluid, flexible and natural.
Stiff movements and stiff postures are not allowed.

- Move the whole body, the back included: the pelvis, spine and shoulders bend and turn with every
  effort, within what the joints allow.
- Stagger the joints: the hips lead, then the chest, the arms and the head. Let each move overshoot
  a little and settle.
- Keep a held pose alive with breathing, weight shifts and small tremors.
- Always add imperfections to the movement to soften stiffness, and move the whole body even where
  it is barely visible (the user, 2026-12-19, on the Dictator's throne laugh, which passed
  pose-report and still read as stiff): layered frequencies that do not divide each other,
  amplitudes that vary from burst to burst, irregular timing, a little left/right asymmetry, a
  smooth seeded drift. `npm run motion-report` ([motion-report](#motion-report)) gates it.
- Judge it in motion, at normal speed and slowed down, as well as on stills.
- Before rendering a pose or a clip, run `npm run pose-report -- --role <r> --move <m>`
  ([pose-report](#pose-report)) and fix the joints out of range and the contacts off that the
  change adds.
- Show a movement to the user as GIFs (the user, 2026-12-08): render every frame at 60 fps from the
  harness cameras, master on the left and the branch on the right, one GIF at real speed and one at
  a quarter speed, in first and third person. Encode them in the scratchpad without external tools,
  and open them in the browser (the preview pane, or `open -a "Google Chrome"`), not as a path or a
  still strip.

## Design tools

**The turntable** (`demo/turntable.html`, served by `npm start`): one character through the game's
own renderer, a row per level of detail at a distance that picks it in a match (close 3.2 m, near
7 m, far 14 m), seen from several angles, with the vertices each level writes. Use it to check a
model change from every side and at every level before and after:
`?role=hunter&views=0,90,180&lods=close,far&set=wield:1`. The page's head comment lists every
parameter. `move=1` has him run on at his speed with the camera alongside, instead of on the
spot (which reads as a jump). `live=1` plays a real-time loop instead of the sheet: one Hunter per
hold side by side, standing then running, to judge his motion (`holds`, `period`, `speed`, `away`).
It needs a GPU: in headless Chrome, `--use-angle=metal`, not swiftshader.

**The shots harness** (`scripts/shots/`, dev tooling outside the game bundle, Node built-ins only).
One headless Chrome on the GPU, one page (`demo/shots.html`, a fake clock stepped 1/60 s by hand),
Vite's dev server on the worktree. Targets and their fixed cameras are in `scripts/shots/cameras/`
(`ninja`, `marine`, `astro`, `hunter`, `xeno`: far, near, close at 14, 7 and 3.2 m, plus front, side and
back; `highline`: wide, both camps, Spine, Midtown, plaza). Never move a camera to flatter a result:
add one under a new name. The `marine` cameras `fpturn` and `fpturnstill` play a fixed mouse
script in first person, with and without the weapon sway; `fpturnbare` plays it without his own
body, and `highline`'s `spineturn` plays it on the Spine's view. The cameras `tilel` and `tiler` frame a
class's portrait from each side: the class tiles (`scripts/art/`) are traced from their captures.
The targets `radio` and `radio-astro` show the radio screen's face of each class and body.

```
npm run shots -- --target hunter --cams far,near,close --ref master      # sheet.png, master | branch
npm run shots -- --target hunter --cams near --frames 60 --ref master    # GIFs (1x, 0.25x) + strip
npm run shots -- --target highline --diff <earlier run dir>              # % of pixels changed per camera
npm run shots -- --target highline --cams spine --ref master --pixel     # the pixel-art mode (render/pixel/) on
npm run shots -- --target highline --cams spineturn --pixel --frames 180 --ref master
node scripts/shots/pops.mjs <run dir> [--hands fpturn:fpturnbare]       # % of pixels popping a frame, after the best shift
npm run shots -- --sheet-only <run dir>                                  # rebuild a sheet (stale renders refused)
```

**Sweeps, crops and overlays** (one call instead of a loop of `sed` and renders):

```
npm run shots -- --target xeno --cams front --ref master \
  --sweep HEAD_UP=0.065,0.14 --file src/client/xeno/data/head.ts      # a column per value, ref first
npm run shots -- --target xeno --cams front --sweep 'STAND=[0.1,-0.2];[0.3,0.4]'  # arrays: separate with ;
npm run shots -- --target xeno --cams close --crop 0.3,0.05,0.4,0.4       # every cell zoomed on the head
npm run shots -- --target xeno --cams front --overlay ref.png --overlay-alpha 0.4 --overlay-box 0.2,0,0.6,1
npm run shots -- --sheet-only <run dir> --crop 0.3,0.05,0.4,0.4          # re-crop a finished run, no render
npm run shots -- --target ninja --scene bowdraw                       # a named pose (idle, fp, overhead, bowdraw, throw); --scene list
```

`--sweep NAME=v1,v2` rewrites the initializer of `export const NAME` in the working tree for each
value, renders the cameras and puts the file back byte for byte (also on an error or Ctrl-C). Values
split on `;` when the text has one, else on `,`. `--file` names the file; without it the constant
must be declared in exactly one file of `src/` (the error lists the files otherwise). The sheet has a
row per camera and a column per value, stamped `NAME=value`; with `--ref` the ref's column comes
first (its cached build is reused). Stills only, not with `--frames`. `--crop x,y,w,h` and
`--overlay-box` are fractions of the frame (0-1); a crop keeps its aspect, centred in the cell. The
overlay is blended over the branch and sweep cells only, before the crop.

Output goes to `--out`, else `$SHOTS_OUT`, else `.shots/<target>/<stamp>/` at the worktree root (git-ignored)
(`branch/`, `ref/`, `run.json`, `sheet.png`). `--ref` builds the ref once per commit into
`.shots/ref/<sha>/` from a temporary worktree, and reuses it. Tiles are stamped
with label, git short sha (and DIRTY) and render time. Cameras at 0 % in `--diff` read "unchanged,
skip". GIFs run at 50 fps at real speed (GIF delays are whole centiseconds). Only one Chrome and
one Vite at a time; the CLI runs under `caffeinate` and closes both when done. `npm run shots --
--help` lists every option.

**Blender, as a sketchbook** (the user, 2026-11-24). Blender and the
[blender-mcp](https://github.com/ahujasid/blender-mcp) server let an agent block out a shape in
Blender (volumes, proportions, sections, seen from any side) before it is written as code. Nothing
made in Blender enters the game: no `.blend`, glTF or OBJ file and no exported vertex array in the
repo. A shape agreed in Blender is written again with the procedural builders of the model's own
module (rings, sections, `mesh()` pieces), in metres with y up, then compared side by side with
its Blender render on the turntable.

Setup, once: Blender (`brew install --cask blender`), `uv` (`brew install uv`), then the add-on
(`DISABLE_TELEMETRY=true uvx mcp-for-blender install-addon`; on a fresh install, open Blender once
first, or create `~/Library/Application Support/Blender/<version>/scripts/addons` and pass it as
`BLENDERMCP_ADDONS_DIR`: the command finds no add-ons folder otherwise) and the server in Claude Code
(`claude mcp add blender -s user -e DISABLE_TELEMETRY=true -- uvx mcp-for-blender`, then restart
it). The variable turns off the anonymous usage record the server sends by default; the add-on's
content telemetry and its asset and generator integrations (Poly Haven, Sketchfab, Hyper3D, Meshy,
Tripo…) stay off. Each session: in Blender's 3D view, `N`, the BlenderMCP tab, "Connect to Claude".
The server runs any Python inside Blender: keep it to that sketching.

**Durable references** (the user, 2026-12-08). Reference pictures and Blender blockout scripts of a
feature live in `~/dev/tiny-fps-refs/<feature>/`, outside the repo, so they survive a reboot. Never
commit them. The scratchpad holds renders only, which a cleanup may clear.

**Pixel-art page** (dev only). `npm start`, then `/demo/pixel.html?split=1` (third person) or
`?fp=1` (arms, rifle, Highline rooftop). It renders the marine in a 3D pixel-art style inspired by
t3ssel8r, in its own WebGL2 pipeline over the game's vertices: a low-res G-buffer under a texel-snapped
ortho camera, a sun shadow map, 4 light bands, one-pixel outlines and crease highlights, then a
nearest-neighbour upscale. `P` toggles game and pixel render, `[` and `]` step the scale (2 to 4,
default 2). Params: `split`, `mode`, `scale`, `bands`, `outline`, `palette`, `spin`, `anim`. Nothing
enters the game bundle.

### pose-report

A pose or a clip is checked in numbers before a render is spent on it (the user, 2026-12-08).
`npm run pose-report -- --role hunter --move run` plays a move with the real physics (`move()`) in
a small yard (a hurdle, a 5 m roof, a 2 m ledge, a long wall) and the real runner code
(`animate()` and `stance()`, as another player is drawn) at a fixed dt, then prints only what is
wrong, grouped by joint with the frame ranges, and a one-line summary:

```
marine vault (kit, male, 60 fps): 90 frames (ground,vault)
joint    what    frames  worst   limit        over
wrist.R  ulnar   23-27   130°    [-20°, 35°]  +95°
foot.L   ball    44-54   28.0cm  ≤ 1.5cm      +26.5cm
```

Options: `--role` and `--move` take a comma list or `all` (`--help` lists them), `--weapon`
(`kit`, the class's own, or `pistol`, `rail`, `rifle`, `flak`, `rocket`, `katana`, `fists`,
`none`), `--build female`, `--frames`, `--fps`, `--json`, `--twist`. It exits 1 when anything is
out.

**Proportions** (`--measure`): `npm run pose-report -- --role xeno --measure` plays 30 frames of
`idle` (no weapon unless `--weapon` says so) and prints, from the last pose's world joint positions
(`proportions.ts`), `height`, `head` (crown to chin, from the model's head tables, as the skeleton
has no crown joint), `height_head`, `trunk` (pelvis to neck joint), `neck` and `neck_angle` (from the
vertical, degrees), `upper_arm`, `forearm`, `thigh`, `shin`, `thigh_shin`, `shoulder_w`, `hip_w` and
`span_height` (shoulders plus both arms to the wrists, over the height). Round the shoulder: `shoulder_fore`
(the joints' fore-aft offset from the chest's mid-depth, along the chest's own forward, %H),
`shoulder_h` (their height, %H), `arm_fore` (the upper arm from the vertical seen from the side,
the elbow ahead positive, degrees) and `arm_tilt` (the same in space, the outward spread included). Metres and ratios, left and
right averaged; the idle pose is the stance as played, so a crouching class reads shorter than its
rest pose. `--targets <file.json>` holds them to `{name: [target, tolerance]}` (example:
[xeno-targets.example.json](xeno-targets.example.json)), prints each delta with OK or FAIL and exits 1
on a FAIL. `--json` gives the numbers and the checks.

`--clearance a:b[,c:d] [--min 0.005] [--lod 1]` measures how close two parts of the skin come over
every frame of `--move` (`clearance.ts`): the skin posed as the game draws it, cut into parts by
the joint each vertex hangs on most (`--clearance list` names them: the joints lower case, and
the shoulders' `swing_r` and `swing_l`). Per pair it prints the least signed distance in metres,
negative where a vertex has gone through the other part's surface, and the frame it came on; a
pair under `--min` (default 0) is a FAIL and exits 1. The skin between two neighbouring parts
(vertices with weight on both, or on a third joint both are tied to, as the xenomorph's arm and
chest through the collarbone) and the vertices already inside the other part in the rest mesh
(a loft's root sunk in its neighbour; the xenomorph's deltoid in the trunk, with its socket's rim)
are left out. A `--targets` file takes the same pairs as
`"clearance": {"a:b": min}`, run over `--move` (idle by default), so `sculpt-loop`'s gate holds
them. The sign comes from the surface's normal at the nearest point, so a vertex more than half
the other part's thickness through reads outside: the measure catches a collision as it starts.
The marine's shoulder bells are no part of the skin and have pairs of their own (`bells.ts`):
`--clearance bell_r:sleeve_r,bell_l:sleeve_l` prints the least depth of the upper arm (its skin and
the biceps' plate) under the bell's outer face, negative where it has come out through it, and the
most the lower rim stands off the arm on its outer side (4 cm with the arm down) and the inner edge
off the trunk (0 where it is sunk in it).

What it checks (`src/client/pose/report/`): each joint's angle against a man's active range
(`data.ts`, `HUMAN`; the xenomorph has its own table, `XENO`) as `angles.ts` reads it (trunk,
neck, collarbone, shoulder, elbow, forearm turn, wrist, hip, knee, ankle, toes), reported only past
the range by more than `MARGIN` (5 degrees), and the contacts
(`contacts.ts`): the support hand's palm on a long gun's fore-end, knock-knees (a knee inside its
hip-ankle line, or the knees narrower than both the hips and the ankles), heels, balls of the feet
and joints sunk into the floor the body stands on (only over the top under its feet, and not while
a hand or a foot is on a wall: hang, climb, wall-run, vault), forearms, hands and shins sunk into
the trunk, the legs through each other and a held gun's barrel through the body, each reported only
past its bound by more than `CONTACT_MARGIN` (1 cm). `--twist` adds
the `plane` of each elbow and knee, how far its bend leaves the plane the parent bone's frame
gives it: the rig's twist, not anatomy, but the skin's crease follows the frame, so past 30
degrees the joint reads wrung (fix the arm's pole, not the hand). It is off by default.

How an agent uses it: run it on the move before the change and after, fix what the change adds
or worsens, then render. `report.test.ts` runs every class through every move (and the marine
with each long gun and the katana, and the woman) and fails on anything not in `known.ts`, or
worse than there by a quarter plus 2 degrees or 2 cm. `known.ts` is master's state as the tool
came in; once a fix clears an entry, regenerate it with
`npm run -s pose-report -- --known > src/client/pose/report/known.ts`.

The limits are judgment calls at the wide end of the clinical tables: a deep guard's ankle is
allowed 45 degrees of dorsiflexion, the shoulder 95 of rotation. The angles are measured on the
skeleton's segments, not on the skin, and the floor is the yard's. First-person poses are not
checked yet: only the runner as others see him.

### motion-report

`npm run motion-report -- --role marine --move idle [--frames n] [--fps n] [--allow-symmetric] [--json]`
plays a move as pose-report does and reads, for each of the rig's 21 joints, one angle curve (its
rotation in its parent's frame, away from the first frame, along the axis it moves about most). It
flags, with the thresholds of `src/client/pose/report/motion/data.ts`, and exits 1 on any flag:

- `frozen`: the joint never leaves its first or middle frame's rotation by 0.5 degrees.
- `periodic`: over 90 % of its energy (Hann window, no DC) in one frequency and its two
  neighbouring bins: a single sine. Judged from 2 degrees of range up.
- `lockstep`: two joints of a chain (spine, arm, leg) at a correlation over 0.98 at zero lag, the
  best lag within 20 ms: no follow-through. Judged when both move 2 degrees or more.
- `mirror`: a left and a right joint of alike amplitude (over 85 %) at a correlation over 0.98,
  at zero lag or half a cycle apart. `--allow-symmetric` skips it for a move symmetric by design.

pose-report says a pose is possible, this says the motion is alive; run both before any render.
The rig has no finger joints (hands are drawn by `body/fingers.ts`): fingers are not read. A
move with no frame range (a cyclic one) is read over `--frames`, or the move's own seconds.
`scripts/motion-report.test.ts` holds each flag on synthetic curves.

### Blender for agents: keeping the tokens down

Every picture costs about a thousand tokens and every script is sent in full, so:

- **Pick the tool.** A small piece (a buckle, a strap, a plate) goes straight to code and the
  turntable. Blender pays for a large shape whose silhouette takes several tries (a weapon, a
  helmet, a creature's body).
- **Keep the sketch in a file.** Write the blockout as one parametric Python script in the
  scratchpad (sizes as named numbers at its top) and run it with a one-line
  `execute_blender_code`: `exec(open('<path>').read())`. Change it with small edits to the file,
  not by sending the whole script again. The script clears what it built before it builds again.
- **Numbers before pictures.** Have the script print what decides a choice (dimensions, bounding
  boxes, a section's radii at given heights) and read that text. Take a picture only to judge a
  silhouette, after a change worth seeing.
- **Small pictures, few of them.** `look` with `max_size` 512 to 640 and `shading` `solid` (drawn
  at once; `rendered`, the default, renders every tile and adds nothing to a silhouette). Several
  sides in one picture: `mode` `angles` with `views` (for instance `front`, `right`, `top`), rather
  than one `look` each. The scene holds the sketch alone.
- **Ask for little.** `get_scene_info` with the `fields` needed and a `query` or `root` for one
  object; anything else, printed by the script. No `search_assets`, `import_asset`,
  `generate_3d` or `generate_gaussian_world`: their sources are off and their output never ships.
  Leave the tools' optional `user_prompt` empty: repeating the request on every call costs tokens
  and goes only to the server's telemetry records, which are off.
- **Stop at the silhouette.** Colours, materials, levels of detail and fine features are worked out
  in the game's code, where they ship. Once the shape is agreed, have the script print the numbers
  the procedural builder needs (profiles, offsets, radii), write the builder from them and finish
  on the turntable.
