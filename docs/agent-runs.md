# Agent runs

One row per sculpt or workflow run, to calibrate the route (sculptor alone,
`sculpt-loop`, blockout first) on numbers. Get the figures with
`python3 scripts/agent-cost.py <session-id | --last N>` (tokens, wall time,
model time against tool time, tool calls). Append a row after each run; keep
`?` for a figure you do not have.

| Date | Task | Route | Model / effort | Tokens (out) | Time | Passes | Approved |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-10 | Xeno shoulders A | sculptor alone | opus / medium | 37k (64 calls) | 8 min | ? | yes |
| 2026-12-10 | Xeno shoulders B | sculptor alone | opus / high | 97k (57 calls) | 13 min | ? | yes |
| 2026-12-10 | Xeno shoulders C | workflow | ? | 48k | ~7 min | ? | yes |
| 2026-12-10 | Xeno shoulders D | ? | ? | ? | ? | ? | ? |
| 2026-12-10 | Xeno shoulders E | sculpt-loop | sonnet maker, opus critic | ~11k | 2.2 min | 1 | yes |
| 2026-12-10 | Xeno abs F | sculpt-loop | sonnet maker, opus critic | 642k | 12 min | 5 rounds, never clean | no |
| 2026-12-10 | Xeno abs follow-up | sculptor alone | opus / medium | 78k + 40k | ? | 2 + 2 | yes |
| 2026-12-10 | Xeno torso (#738) | sculptor alone | opus / medium | ? | ? | ? | yes |
| 2026-12-11 | Ninja shoulder pads, smaller cap, then more cover in front (twice) | sculptor opus medium alone | opus / medium | ? (about 36 calls) | 12 min | 4 | ? |
| 2026-12-11 | Ninja dark sheet under the raised arm at full bow draw (#753): armpit skin weights | sculptor opus medium alone | opus / medium | 12.1M in, 66k out (about 120 calls) | 19 min | 2 | ? |
| 2026-12-11 | Bump: partial-ragdoll stagger on his feet, every human role, own view jolt and dip | sculptor opus medium alone | opus / medium | 25.7M in, 95k out (about 145 calls) | 27 min | 2 | ? |
| 2026-12-11 | Bump stagger leftovers: every joint back to idle by 0.8 s, the ninja's bow hand pronation | sculptor opus medium alone (resumed) | opus / medium | 14.1M in, 72k out (about 95 calls) | 30 min | 1 | ? |
| 2026-12-11 | Xeno toes apart (≥ 3 mm at mid-length), knuckled and faceted, a quarter longer; nails longer, rooted further back, hooked down | sculptor opus medium alone | opus / medium | about 2M in, 25k out (about 35 calls; agent-cost.py did not list this run) | 12 min | 2 | ? |
| 2026-12-12 | Survival crawler latch: body curved over the face brow to chin, eight bent legs round skull, jaw and throat, squeeze beats; zombie rider seated on the head; own view fills past the near plane; helmet and Hunter fits | sculptor opus medium alone | opus / medium | 20.1M in, 108k out (about 150 calls) | 32 min | 2 | ? |
| 2026-12-12 | Crawler victim struggle (recoil, hands on it, wrench, stumble, down on one knee) on every role; zombie Hunter talons on his baked hands | sculptor opus medium (resumed) | opus / medium | about 15M in, 90k out (about 130 calls; agent-cost.py did not list this run) | 45 min | 2 | ? |
| 2026-12-12 | Crawler design proposals: three code blockouts (husk, palm, tick) behind a scratch DESIGN flag in a scratch worktree, turntable, walk, leap and latch sheets beside the stand-in | sculptor opus alone | opus / low | not measured | not measured | 2 | ? |
| 2026-12-12 | Husk crawler wired in (walk, leap, latch, rider), the Hunter's own head profile, lazy chunk fix | sculptor opus alone (resumed) | opus / low | not measured | not measured | 4 | ? |
| 2026-12-13 | Husk 1.5 times bigger on the ground and in the leap, longer legs, feet that stay put, shrinking onto the head as it lands | sculptor opus alone (resumed) | opus / low | not measured | not measured | 1 | ? |
| 2026-12-12 | Zombie rise in three phases (still, convulsions with the talons growing, push-up and get-up) | sculptor opus medium (resumed) | opus / medium | not measured | not measured | 3 | ? |
| 2026-12-13 | Zombie rise finished: limbs on the floor, back/side falls, talons scaled in place (no rebuild) | sculptor opus medium (resumed) | opus / medium | not measured | not measured | 2 | ? |

Findings so far: medium effort matched high at 40 % of the tokens on the
shoulders; `sculpt-loop` suits a tweak held by numbers, not a shape to build
(the abs).
| 2026-12-12 | Xeno abs smoothing: rectus as two smooth columns out of the skin, then packed close (user feedback mid-run) | sculptor alone | opus / medium | about 3M in, 40k out (about 60 calls; agent-cost.py did not list this run) | 12 min | 2 | ? |
| 2026-12-12 | Xeno hips: thighs' tops flared into marked hips, fibre grooves down the thighs | sculptor alone (same agent as the abs) | opus / medium | about 2M in, 20k out (about 35 calls; agent-cost.py did not list this run) | 10 min | 1 | ? |
| 2026-12-12 | Xeno pelvis front: hollow between the hip bones, ASIS points, groin V, plate and tubes removed (after a rejected thigh flare) | sculptor alone (same agent) | opus / medium | about 4M in, 45k out (about 70 calls; agent-cost.py did not list this run) | 25 min | 2 | ? |
| 2026-12-12 | Xeno hips/pelvis, whole run: rejected thigh flare, pelvis hollow and V, hip ledge erased, thighs' tops proud, belly plate back (wider, shorter), hip spikes removed | sculptor alone (same agent) | opus / medium | about 9M in, 90k out in all (about 160 calls; agent-cost.py did not list this run) | 50 min | 7 | yes, step by step |
| 2026-12-12 | Pistol reload from a reference video: keyed first-person path, third-person raise, sounds and battery on its own beats | sculptor alone | opus / medium | about 8.1M in, 76k out | 25 min | 2 | ? |
| 2026-12-12 | Pistol reload, feedback: the palm slaps the battery home as before, in first and third person; reload 1.5 to 1.67 s | sculptor alone (same agent) | opus / medium | ? | about 25 min | 2 | ? |
| 2026-12-13 | Rifle reload from the same video (cell pulled, thrown, slapped home; 96 ticks kept), pistol's left hand dropped at once after the slap (88 ticks), Hunter's pistol drawn 27 cm off his hand: cause found, fix left as a patch | sculptor alone (same agent) | opus / medium | ? | about 1 h 30 | 3 | ? |
| 2026-12-13 | Xeno armpit bars: the arm's opening closed under the deltoid (ARM_HOLE, ARM_CAP), no skin from the ribs to the arm | sculptor alone | opus / medium | ? | about 25 min | 2 | ? |
| 2026-12-13 | Xeno, four lots: finer and denser tubes on the neck and jaw, one darker body colour, forearms without windows and fins, a muscled belly baked into the skin (no floating ribs) | sculptor alone (same agent) | opus / medium | about 13.6M in, 107k out in all (96 calls) | about 50 min | tubes 3, colour 2, forearms 1, belly 5 (3 allowed) | ? |
| 2026-12-14 | Xeno, last pass: forearms' striated tube gone, own-view tail drawn plain (its grain swam in a strike), belly checked on all fours (camera bellyfours) | sculptor alone (same agent) | opus / medium | ? | about 10 min | 1 | ? |
| 2026-12-13 | Rifle reload (#796): the stock out of the right arm, in third person (CRADLE, the elbow tucked under) and the own view (RIFLE_KEYS, RIFLE_TUCK); clearance held by two tests; second job (2026-12-14): the aim's butt on the front of the shoulder (RIFLE_POCKET), the blends over the arm, crouched too, the own view's covered area back near the base | sculptor alone (same agent) | opus / medium | about 14.7M in, 101k out, then ? | about 1 h 30, then about 1 h 30 | 2 + 2 | ? |
| 2026-12-14 | Hunter's left arm on the harpoon (#797): elbow opening and closing each stride and forearm turning over in his own view; hold laid from fixed arms, eased pace and aim, no slide in third person | sculptor alone | opus / medium | about 8.3M in, 67k out since the last count (48 calls), more before | ? | 2 | ? |
| 2026-12-15 | Gait set-off and turn-back trunk drop (#810): planted foot gives up its weight when the body pulls away faster than the eased stride velocity (PULL), stride speed eased as a scalar so a turn back no longer passes through a stop; test setoff.test.ts | sculptor alone | opus / medium | about 8.6M in, 51k out | about 15 min | 1 | ? |
| 2026-12-15 | Plasma pistol after a reference picture: deck with panel, rod, front block with sight and fins, wheel, lights, screen housing with big battery digits and small spare shots, header bar and frame (cameras plasmatop, plasmadeck, plasmaside) | sculptor alone | opus / medium | about 11.6M in, 60k out (87 calls) | about 25 min | 2 | ? |
| 2026-12-15 | Plasma pistol follow-ups: screen moved and shrunk, greebles, faceted grip and crescent, scratched chrome grey | sculptor alone (feedback passes) | opus / medium | ? | ? | 5 | ? |
| 2026-12-15 | Seraphfall ruins: Gothic choir walls in a U round both camps (shared/seraph/ruins.ts, client/seraph/ruins/), 14 brushes a side, rose, lancets, arcade, buttress stubs | sculptor alone | opus / medium | ? | about 1 h | 3 | ? |
| 2026-12-15 | Seraphfall ruins rework after the user's review: low wall sections apart, relief blocks (tight within SKIN, loose out of reach), broken lancets and arch haunches, rubble heaps; 445 794 vertices | sculptor alone (feedback) | opus / medium | ? | about 40 min | 2 | ? |
| 2026-12-15 | Xeno feral claw swipe (CLAW_L/R) in first and third person: keyed clip over the prowl (hips, chest, arm by reach, head staggered), forepaw other arm, curved own-view arc through the centre at the strike, view dip and roll; pose-report move claw, scenes swipe and swipefp | sculptor alone | opus / medium | ? (not yet listed by agent-cost.py) | about 75 min (25 min waiting for another worktree's perf run) | 3 | ? |
| 2026-12-15 | Xeno feedback: own-view swipe in view 0.16 s (>= 9 frames) with the paw raised; flat tapered wrists (WRIST_X, width:depth 1.59, ulnar knob) instead of balls, named crop wrist | sculptor alone (feedback) | opus / medium | ? | about 45 min | 3 | ? |
| 2026-12-17 | Ranked marine's armour pieces visible: combat helmet (rank 2), trunk and leg plates (5), bells and arm plates (9), jacket at rank 1; own view and character screen; armor camera set with menu portraits | sculptor alone | opus / medium | ? (session id unknown to the agent) | about 35 min | 2 | ? |
| 2026-12-17 | Landfall and Tranquility seams: map-report overlaps, cracks and cracks.ghost to 0 (bunker roof over the rooms only, tape cabinets' collision, rock seams filled by shut(), first palm 0.05 m off the nose, station wing roots and command wall) | level-designer alone | opus / ? | ? (session id unknown to the agent) | about 25 min | 1 | ? |
| 2026-12-18 | Own first-person grip eased in steps (GRIP_STEPS 8, exact at rest): hands built through a switch to the katana 136 to 13, to the fists 118 to 6, pistol reload 32 to 8 | sculptor alone | opus / ? | ? (session id unknown to the agent) | about 30 min | 2 | ? |
| 2026-12-19 | Hunter champion: armour (plates, bracers, mask) alone in gold, split into own pieces and bands, same vertices; champion-hunter target | sculptor alone | opus / ? | ? (session id unknown to the agent) | about 15 min | 1 | ? |
| 2026-12-19 | Ranked marine's combat helmet redesigned after the user's film still and CAD views: tall dome on a grey brimmed band (5 cm, brim 1.3 cm), front vents and back vent block, deep ear guards with cups, cheek frame to a chin cup, face open | sculptor alone | opus / medium | ? (session id unknown to the agent) | about 30 min | 2 | ? |
| 2026-12-19 | Combat helmet lower half after the user's feedback: ear guards hug the head (half width 0.123 to 0.106 m), flat 1.7 cm chin strap 2-5 mm off the jaw and chin, fitted per build; fit test on both skins, rest and run | sculptor (feedback) | opus / medium | ? (session id unknown to the agent) | about 35 min | 3 | ? |
| 2026-12-19 | Landfall buggy rounded (no square surface): hull sections chamfered, bowed doors, curved shoulders, crowned tops, ends rolled in; arched scoop and humps; rounded seats, engine, gun boxes; bent gun shield; buggy shots target | sculptor alone | opus / ? | ? (session id unknown to the agent) | about 25 min | 2 | ? |
