// Fails when a gzipped browser entry, shared chunks included, grows past its budget.
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGETS = [
  // 76 KB until the detailed hands (the user, 2026-11-09: "peu importe le budget").
  // 92 and 18 KB until the moon's crater, rovers and base (the user, 2026-11-10: weight does not matter).
  // 110 KB until the space trooper's armour (the user, 2026-11-10: weight does not matter).
  // 144 KB until the woman's own helmet, 100 B under it (the user: weight does not matter).
  // 170 KB until the fist combos, the frags, the death falls and the runners' fingers (the user, 2026-11-13).
  // 174 KB until the ninja's belt, buckle, back and gold pads (the user, 2026-11-14).
  // 176 KB until 8 HP and the armour pickups (the user, 2026-11-14).
  // 177 KB until the pieces kept on the GPU (the user, 2026-11-14: a step of that plan at a time).
  // 178 KB until the runners' skin and armour posed by the vertex shader (the same plan).
  // 180 KB until the green armour, the pickups' sounds, the vehicles' changes and the marine's
  // reworked armour (the user, 2026-11-14).
  // 182 KB until the orbit over the moon (the user, 2026-11-14).
  // 183 KB until the stars at infinity and the craters drawn by the shader (the user, 2026-11-14: up to 20 KB more for a better look).
  // 186 KB until the orbital station, its mission and its strike (the user, 2026-11-14).
  // 190 KB until the loading screen (the user, 2026-11-15).
  // 191 KB until the players' spoken taunts and death cries (the user, 2026-11-15).
  // 192 KB until the allies' radio and its screen (the user, 2026-11-15).
  // 193 KB until every class's armour wear (the user, 2026-11-15).
  // 194 KB until the strand hair (the user, 2026-11-15: 3 KB more for it).
  // 197 KB until the xeno's class (the user, 2026-11-15: 2 KB more for it).
  // 199 KB until the skin texture and each runner's marks (the user, 2026-11-15).
  // 200 KB until the xeno's own body (the user, 2026-11-15).
  // 202 KB until its spine, toes and tendons (the user, 2026-11-15).
  // 203 KB until its rib cage, longer legs, bigger hands and more detail (the user, 2026-11-15: 5 KB more).
  // 209 KB until the xeno made cheap to draw: its spine baked in, its pieces made at load (the user, 2026-11-16).
  // 212 KB until the xeno on all fours (the user, 2026-11-16).
  // 214 KB until its tail fought as the katana, seen in first person, its blade and its vertebrae (the user, 2026-11-16: 1 KB more).
  // 215 KB until the orbital strike's light and the red halo of any hit (the user, 2026-11-16: 256 B more).
  // 216 KB until the xeno's own picture in the menu, no style or gender for it (#291, the user, 2026-11-16: 1 KB more).
  // 216 KB + 256 B until the glory kills, the xeno's and the katana's, its vision through walls (the user, 2026-11-16: 217 KB).
  // 217 KB until the xeno's view turned over onto a wall and its glory kill from afar (the user, 2026-11-16: 218 KB).
  // 218 KB until the xeno's bigger narrower head, its chitin and striated tubes (the user, 2026-11-16: 219 KB).
  // 219 KB until its chitin's plates read from a 3D texture made at load (the user, 2026-11-17: 256 B more).
  // 4 KB more for the glory kills (the user, 2026-11-16 and 17, from 218 to 222 KB before the head above): watched in
  // third person, the xeno seizing its prey, his panic and blood, the katana's execution and the floor under
  // the bodies that are down. 512 B more for the two together, which pack less tight than apart
  // (the user, 2026-11-17: 223.5 KB).
  // 223.5 KB until the E prompt under the crosshair and the glory kill's that pulses (the user, 2026-11-17: 224.5 KB).
  // 224.5 KB until the xeno's fixes: no vehicles, a glory kill up close that heals it, G held for the tail
  // (the user, 2026-11-17: 225 KB), then 226.5 KB for the fists' glory kill, its bound, its blows and its
  // sounds (the user, 2026-11-17: up to 2 KB more).
  // 226.5 KB until the synth's brief death cries and groans in place of the spoken screams
  // (the user, 2026-11-17: 227 KB).
  // 227 KB until the xeno's bladed spine, hips, limbs, feet and hands (the user, 2026-11-17: 2 KB more).
  // 229 KB until the ninja's rework: the cloth hood, the textures, the sash and its blades, the
  // muscled body (the user, 2026-11-18: 233 KB).
  // 233 KB until the more natural gait: the lean into an acceleration, the hips trailing a turn, the
  // steps on the spot (the user, 2026-11-19: 234 KB).
  // 234.5 KB until the scene's shader compiled per part and the moon's globe at half size, for
  // the GPU (the user, 2026-11-19).
  // 235 KB until the ships' predictive targeting, loaded lazily (the user, 2026-11-20: 256 B more).
  // 235 KB + 384 B until the tail's aim and flash, and the fists' weapon slot (the user, 2026-11-20: 128 B more).
  // 235 KB + 384 B until the bot and vehicle simulation speed-ups (the user, 2026-11-20: 384 B more).
  // 235 KB + 2816 B until the Hunter's class, HUD portrait, weapons and vision (#334/#338/#339, 2026-11-20).
  // 243 KB + 2816 B until the Hunter's full 3D model is used in the menu and match (#341, 2026-11-21).
  // 235 KB + 2816 B until the audio engine: levels in dB, sounds placed in 3D (the user, 2026-11-20: 1 KB more).
  // 243 KB + 2816 B until the pistol's burst and the rail gun's ring (the user, 2026-11-23: 256 B more).
  // 146 B for the lazy, animated character previews (the user, 2026-11-23).
  // 1319 B for the scalloped Hunter blades and folding harpoon (the user, 2026-11-23).
  // 2031 B for the Hunter carried by the runner's animated skeleton (the user, 2026-11-23).
  // 2900 B for the Hunter's ribbed harpoon, fitted bracers and sliding wrist blades (the user, 2026-11-23).
  // 223 B for the menu's picture moving on smoothly at its card's size (the user, 2026-11-23).
  // 260,223 B (260,000 B and the menu picture's 223 B) for the Hunter's shoulder cannon, sniper scope, blade guard and harpoon reload (the user, 2026-11-23).
  // 897 B for the Hunter's view hint, flash, heartbeat and radio growl (the user, 2026-11-23).
  // 262,000 B for the Hunter's cannon fired on the click, its post, its lock and three-slot loadout (the user, 2026-11-23).
  // 264,000 B for the Hunter's disc weapon, thermal and alien-scan palettes, cannon ball and disc grip (the user, 2026-11-23).
  // 267,000 B for the Hunter's unmasked HUD face (the user, 2026-11-24).
  // 268,024 B for the ninja's wide pleated sash, quilted tabard and skirt (the user, 2026-11-24: 1 KB more).
  // 268,100 B for his skirt kept narrow at the sides, clear of the hands (the user, 2026-11-24: 76 B more).
  // 268,800 B for the two together with the Hunter's disc throw and harpoon shock, merged meanwhile
  // inside the room the sash was counted in (the user, 2026-11-24: 700 B more).
  // 270,336 B for the polished harpoon (#376, 2026-11-24).
  // 272,896 B: 2,560 B more for the Hunter's dreadlocks, netted sleeves, yoke, necklace, spots,
  // side armour and olive hide (the user, 2026-11-24: raise it, 268,800 to 271,360 before #376).
  // 274,432 B: 1,536 B more for the Hunter's drum-fed shoulder cannon, its jointed arm and its
  // foot moulded to the shoulder plate (the user, 2026-11-24: raise it).
  // 275,456 B: 1,024 B more for the Hunter's wrist computer and wrist blades after the user's
  // references (the user, 2026-11-24: a small raise, the least seen details taken out first).
  // 279,552 B: 4,096 B more for the full-page character screen before a match, its own preview
  // renderer and the classes' strengths and weaknesses (the user, 2026-11-24: raise it).
  // 280,576 B: 1,024 B more for the racks open to both teams, the Hunter's radio calls and
  // mimicry, and his own HUD glyphs (the user, 2026-11-24: raise it).
  // 281,088 B: 512 B more for the menus' 8-bit theme (the user, 2026-11-24: raise it).
  // 281,344 B: 256 B more for the character screen opened from the pause menu (the user, 2026-11-25: raise it).
  // 281,600 B: 256 B more for the Hunter's steadier arms and the long guns' hold in the hand (the user, 2026-11-25: raise it).
  // 282,112 B: 512 B more for the Hunter's strips and tassets hung on hinges, out of his thighs' way (the user, 2026-11-25: raise it).
  // 282,112 B until Landfall, the beach level: its sand, sea, forest and headlands (the user, 2026-11-25: 292,000 B).
  // 292,000 B until its wreck drawn on the map's boxes, its surf and its smoke (the user, 2026-11-25: 298,000 B).
  // 298,000 B until Highline's own music (the user, 2026-11-25: 299,000 B).
  // 299,000 B until Landfall's ship drawn smooth and gloss white on a hollow hull, and the ash under it
  // (the user, 2026-11-25: 5,000 B more, agreed as 303,000 B before the music's 1,000 B landed).
  // 278,400 B: Tranquility's and Landfall's scenery loaded in their own chunks (the user, 2026-11-25: lower it, then 278,400 B after Landfall's reworked ship).
  // 278,528 B: the scene's targets in 11-11-10 bit floats (the user, 2026-11-25).
  // 279,168 B: the map cut into runs that each pass culls (the user, 2026-11-25).
  // 279,296 B: Landfall's see-through canopy, its glass drawn in two blended passes (the user, 2026-11-26).
  // 279,424 B: with the sand's dunes and the water's chop (#414) (the user, 2026-11-26).
  // 279,552 B: the Hunter's disc reaching bodies 0.5 m off its line (the user, 2026-11-26).
  // 280,704 B: Landfall's swimming, its breaststroke and the view under the water (the user, 2026-11-26: raise; 280,400 B before the merged changes of #413 and #414).
  // 280,960 B: the water's splash and swim sounds (the user, 2026-11-26).
  // 281,344 B: Landfall 25 % longer, its lattice laid on the centre line and its blocks of granite (the user, 2026-11-26).
  // 281,728 B: each class's racks and the Hunter's weapons found on them (the user, 2026-11-26).
  // 284,096 B: the Hunter's pistol, its model, its glyph screen and its slot (the user, 2026-11-26).
  // 284,224 B: the Hunter's weapons on him only once found (the user, 2026-11-26).
  // 286,528 B: footprints in the sand and the regolith (the user, 2026-11-26).
  // 287,552 B: the glass and steel mirror the boxes near the eye (the user, 2026-11-26).
  // 290,816 B: a more real hand, and the Hunter's nails, spots and hide on his (the user, 2026-11-27).
  // 291,328 B: the porthole's glints (#455).
  // 291,584 B: Landfall's airliner cabin, its cloth and leather textures and its tints (the user, 2026-11-27).
  // 292,352 B: Landfall's buggies, the rover's model shared with their chunk (the user, 2026-11-27).
  // 292,416 B: the splice of the moon base's traced window reflections (fragOf()'s glaze; the user, 2026-11-27).
  // 297,536 B: the dead captain in the marine's body, posed once by Landfall's chunk (the user, 2026-11-27).
  // 298,368 B: the station's command room, its red button, beacons, red beams and klaxon (the user, 2026-11-27).
  // 299,264 B: Landfall's palms near and far and its undergrowth drawn near the eye only, culled by distance (the user, 2026-11-27).
  // 300,544 B: things drawn by instance, culled and faded one by one (src/client/instances/: Landfall's palms) (the user, 2026-11-27).
  // 301,568 B: Tranquility's rift, its cracks, sinkholes, pylons and islands (the user, 2026-11-27).
  // 301,824 B: the moon bases' wall coat (TEX.WALL), the flag's dais, no zone square on the moon (the user, 2026-11-28).
  // 302,592 B: the pistol's and the rifle's finer impacts and their molten marks (src/client/melt/) (the user, 2026-11-28).
  // 304,640 B: the melee hits' scars, blood, sounds, hit-stop and zoom, and the daze (the user, 2026-11-28).
  // 305,152 B: the Hunter's pistol as a hand cannon: its grooved slide, yellow shots, kick, burst and damage (the user, 2026-11-28).
  // 305,920 B: Landfall's islets behind the tail and climbing out of the water (the user, 2026-11-28).
  // 307,712 B: the power-ups, the double damage and the super armour, on every map (the user, 2026-11-28).
  // 308,480 B: combat and moon split by responsibility, a pure move: module seams gzip worse (the user, 2026-11-28).
  // 311,296 B: the match split into src/client/play/ pieces (the user, 2026-11-29).
  // 313,344 B: survival's xenos bursting the limb a shot hits (the user, 2026-11-29).
  // 317,440 B: Landfall's bunker, its mission's flash and texts (the user, 2026-11-29).
  // 318,464 B: the Hunter's disc taken off his belt and unfolding, with its sound (the user, 2026-11-30).
  // 319,488 B: the Hunter's loose arms and two-handed harpoon (the user, 2026-11-30).
  // 320,512 B: Landfall's buggy road for the bots and the burnt wing piece (the user, 2026-11-30).
  // 321,024 B: the Hunter's arm swing on the move, with claws and pistol (the user, 2026-11-30).
  // 347,600 B: the ninja's draw hand, approved by the user 2026-12-02 (347,000 B: the flak shotgun, 2026-12-01).
  // 354,560 B: the ninja's modern recurve bow, approved by the user 2026-12-02.
  // 355,072 B: the client API's role option, setRole and the map, mode and class catalogue, approved by the user 2026-12-03.
  // 355,584 B: the palms' own light fragment program, approved by the user 2026-12-03.
  // 355,840 B: the ring of three frame buffers, approved by the user 2026-12-03.
  // 360,448 B: the ninja's wind-up throws and own-view grip (PR #574).
  // 363,520 B: the split of src/client into folders, approved by the user 2026-12-03.
  // 365,568 B: the long functions cut into stages (#606-#609) and the re-export files removed, approved by the user 2026-12-03.
  // 366,592 B: the deathmatch mode, approved by the user 2026-12-03.
  // 385,024 B: the ninja's grapple, approved by the user 2026-12-04.
  // 389,120 B: the blade duel's struggle and sounds, approved by the user 2026-12-04.
  // 393,728 B: Seraphfall's materials and see-through feathers (the user, 2026-12-04).
  // 294,912 B: the page checks a tactics map against the server's, its scenery asked for twice (+43 B; 294,455 B measured locally, 2026-12-23).
  // 297,984 B: the same on master's trenches (297,622 B measured locally, room left for CI's 300 B; raised
  // under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23).
  // 298,752 B: the same on master's respawns (298,414 B measured locally, room left for CI's 300 B; raised
  // under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23).
  // 300,032 B: the landing's crests and its holder told to the scenery (emblem/crests.ts, play/ctf.ts; +26 B over master's
  // 299,715 B, 299,741 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23).
  // 305,152 B: the Dictator's fight reworked (docs/BOSS.md: the storm phase, his acts on the wire, the segmented bar); +1,560 B over master's 303,156 B, 304,716 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-25. Before, 303,616 B: the landing's points to take (assault/objective/) and its score bar (hud/scorebar/landing.ts); +1,745 B over master's 301,411 B, 303,156 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24. Before, 301,824 B: the conquest's landing in one round (Rules.landOnce, roundTicks()/roundsOf(), the only-round wire value and score bar; +136 B over master's 301,275 B, 301,411 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 301,312 B: the squads' roles, no one-hit kill in tactics, the arrow's damage by draw and the bow's gauge (+367 B over master's 300,501 B, 300,868 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, Before, 300,288 B: the tactics start of one Scouts squad and a jeep, squads bought from the panel, the insignia and the sounds rendered behind the loading bar (+424 B over master's 300,077 B, 300,501 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 300,032 B: the racks and pick-ups left out of the tactics view (render/pickups.ts, play/ctf.ts `bare`; +65 B over master's 299,741 B, 299,806 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 299,776 B: the bases' emblems following the match (emblem/crests.ts, decor()'s cache by pair; +661 B over master's 298,564 B, 299,225 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 299,264 B: the Hunter's spoken taunts wired in (play/taunt.ts, voice/hunter.ts; +313 B over master's 298,533 B, 298,846 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 298,496 B: the 10 s respawns, the killer camera and the deathmatch recap (+876 B over master's 297,300 B, 298,176 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 297,728 B: the landing's trenches (the trench ground and parapets in the shared step, dressing drawn in steps by distance; +2,780 B over master's 294,480 B, 297,260 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23); before 294,912 B: +256 B for the xeno's charged claws heard (combat/claws.ts, sfx/layers/claws.ts, what cuts a played sound short; +372 B over master's 294,113 B (7cf49a34), 294,485 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 294,656 B: the landing's rework merged with master's charged claws and the last landing changes (1.4 m barriers, guns, respawns; 294,115 B measured locally, room left for CI's 300 B; agreed by the user, about 294 KB and 137 KB, 2026-12-22); before 293,888 B: +512 B for the landing's respawn counts (assault/back.ts, play/back.ts) and the 1.4 m barriers (293,450 B measured locally, room left for CI's 300 B; agreed by the user up to about 294 KB, 2026-12-22); before 293,376 B: +7,805 B over master for the rework of the Landfall landing, Overlord (the field's arms, beach, cliffs, bunkers, rocks, machine guns, barge and bots; 292,894 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-22); before 288,000 B: +1,653 B over the base's 285,815 B for the landing barges' solid decks (the riders' steps, the grounded hull and its sweep, the barge's drawn clock; 287,468 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 286,208 B: +741 B over the base's 285,074 B for the landing's rules of 2026-12-22 (starting weapons, the defenders' random seats, barbed wire in the shared step and the bots; 285,815 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10). 285,440 B: +2,227 B over master's 282,836 B for the landing map's dune scenery (palm thickets, ferns, marram, concrete barriers, gabions; 285,063 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 283,392 B: +1,536 B over master's 281,856 B for the landing barges heard and the riders' deck gait (282,831 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 282,368 B: +512 B for the landing barges heard (Loop.set()'s placed loops, sfx/pan.ts, the barges' sound ids and levels, the wake chunk's import; +297 B over the branch base's 281,727 B (c6ecc545), 282,024 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 281,856 B: +256 B for tactics as a Battle mode (the title screen's TACTICS_GOAL, the conquest's tables over GameMode; +145 B over master's 281,183 B (6722ff81), 281,328 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-21); before 281,600 B: +512 B for the tactics view's cut-away (render/cut/: the CUT twins' GLSL, the spots filled from the runners drawn, the overhead pass moved out of render.ts; +365 B over master's 280,758 B (32803817), 281,123 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-20); before 281,088 B: +512 B for the game's radio lines (Audio.radio(), TinyFps.radio(): the squads' order acknowledgements through the player's volume, mute and the announcer's turn; +166 B over master's 280,408 B, 280,574 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-20); before 280,576 B: +256 B for the palace fight in the conquest (the Dictator's XP deed and his stars, the boss's red bots of the player's class; +58 B over master's 280,093 B, 280,151 B measured locally, room left for CI's 300 B; the user's rule of 2026-12-19: no budget limit for the boss, 2026-12-20); before 280,320 B: +512 B for the landing's barge and laser gun (drawn from the match clock, PlayerState.gun; 279,809 B measured locally against the 279,808 B budget, room left for CI; raised under 3 KB, 2026-12-20); before 279,808 B: the Dictator's palace and its crowd over the HUD faces (279,259 B measured locally, room left for CI's 300 B; the user's rule of 2026-12-19: no budget limit for the boss); before 276,736 B: +2,560 B for the HUD faces' pushed details and the Hunter's and xeno's 36 by 44 sprites (face/, per-look sizes; 276,393 B measured locally over 273,734 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, the user accepted any face budget, 2026-12-20); before 274,176 B: +768 B for the landing's shell fire (client warning and wire; 273,734 B measured locally, room left for CI; raised under 3 KB, 2026-12-20); before 273,408 B: +768 B for the landing's march (sfx/songs/landing/, in the entry like the other songs; 272,995 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 272,640 B: +768 B for the HUD face's light (face/light.ts, the key and rim light, the colour ramps and 12 colours; +854 B over master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 272,128 B: +1,536 B for the landing's mounted guns (shared/assault/gun, predicted; 271,438 B measured locally, room left for CI; raised under 3 KB, 2026-12-19); before 270,592 B: +5,376 B for the landing's map's shared world (shared/beachhead/, in the prediction; 270,194 B measured in CI over 265,216 B; raised over 3 KB, the user's delegation for the landing project, 2026-12-19); before 265,216 B: +1,024 B for the landing's client (shared/assault/ in the predictor, protocol/assault.ts, the score bar's landing lines; +1,003 B, 264,662 B measured locally over master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 264,192 B: +512 B for the boss fight's crowd excitement in the entry (boss/excite.ts and its data, fed from the snapshots; its crowd sound removed, the user, 2026-12-19: too much parasitic noise; 263,630 B measured locally over 263,257 B, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 263,680 B: +1,280 B for the Dictator's fight's music in the entry (sfx/boss/: Audio.stage(), the cue on Snapshot.boss, the player switching on a bar line, its numbers; +1,223 B, 263,257 B measured locally over 262,034 B on master, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 262,400 B: the Dictator's fight's client (+1,452 B over master's 260,582 B; 262,034 B measured locally, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 261,120 B: +768 B for the anti-aliasing option (options/aa.ts, the Display list, Renderer.aa(), the sample count per mode in render/targets.ts; 260,582 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 260,352 B: +512 B for the character screen's task queue, pictureSteps() and loadPixel() (render/tasks.ts, render/shots.ts; 260,018 B measured in CI over 259,455 B on master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 259,840 B: +512 B for the combat helmet's load-time fitting (Renderer.wear() fitting() in ranked rooms; 259,455 B measured in CI, 385 B room; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 259,328 B: +768 B for the escort mode's client (the VIP's kit for his bar and tag, the score bar's VIP and DOWNS lines, his and the extraction's compass marks, the extraction ring, the kill feed's VIP down and extracted, the title screen's rules; +654 B, 258,883 B measured locally over 258,229 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 258,560 B: +256 B for assassination in the conquest (the third star's officer downs in profile/events.ts and stars.ts, the pool and rules in conquest/; +65 B, 258,222 B measured locally over 258,157 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 258,304 B: +768 B for the assassination mode's client (the officer's kit in the predictor, his gold and bar, the score bar's OFFICER line, his compass mark, the kill feed's note, the end text's winner; +506 B, 257,886 B measured locally over 257,380 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 257,536 B: +768 B for the zone mode's rules, snapshot byte, HUD bar and compass mark (shared/zone/, protocol/zone.ts; 257,191 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 256,768 B: +512 B for the conquest stars (profile/stars.ts, Conquest.stars, TinyFps.stars(); 255,826 B measured in CI before the champion, 82 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 256,256 B: +512 B for the capital's champion (the roster's flag, Renderer.gild() and the Au gold in the bodies' shader, his health bar over his name in play/tags.ts; +513 B, 255,472 B measured locally over 254,959 B on master, CI reads about 480 B above; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 255,744 B: +512 B for the load-time warm (sfx/pace.ts, sfx/warm, render/programs.ts prime, HUD chunks in idle time; 255,442 B measured in CI, 210 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 255,232 B: +512 B for the radio faces read at draw time and the roster runners fitted at load (hud/comm.ts, soldier/rehearse.ts, Renderer.wear(); 254,932 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 254,720 B: +256 B for the frame buffer's GPU grow() and the ninja guard's load-time build (render/buffers.ts, render/shots.ts; 254,477 B measured in CI, 13 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 254,464 B: +512 B for the radio's faces drawn at load (radio.warm(), play/radio.ts; 254,279 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 253,952 B: +512 B for the Landfall and Tranquility seam fixes (shut(), CABINETS, the bunker roof pieces; 253,620 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 253,440 B: +512 B for the Render list and the look cycle (options/pixel.ts, hud menu, the COMIC flag in programs.ts; 252,937 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 252,928 B: +256 B for the generated Landfall's hooks in the entry (WorldDef.cove, the relief ground a spawn stands on; +160 B over master, about 252,320 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 252,672 B: +2,560 B for the weapon racks back outside conquest (the user, 2026-12-16: ranks are conquest's alone; +2,661 B, 252,157 B measured locally over 249,496 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 250,112 B: +1,280 B for the capture the flag score bar (hud/scorebar/; 249,496 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 248,832 B: +2,304 B for the rank progression UI (the user, 2026-12-16) insignia, XP accounting and events stay in the entry; preview panel, end summary and live bar are lazy chunks; measured 248,310 B locally over 245,046 B on master, room left for CI's 300 B; before 246,528 B: +2,304 B for the deathmatch's two chips, the 24 weapon glyphs and the weapon credited on a frag (deathmatch/board.ts, hud/glyphs/, shared/protocol/arm.ts, room/arm.ts; +2,252 B, 246,015 B measured locally over 243,763 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 244,224 B: +256 B for the maps drawn from a seed (the conquest's lesser territories: gen/registry.ts, mapOf()'s seed, the generated routes' links in nav/build.ts and Leg.rush; the generators themselves in their lazy chunk; +300 B, 243,763 B measured locally over 243,463 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 243,968 B: +768 B for the Auto pixel size (options/pixel.ts, the Art.begin hook, the menu's option; 243,443 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 243,200 B: +256 B for the pixel-art mode on by default since V3 (options/pixel.ts: ?pixel=0, the kept choice read as '1' or '0'; play/entry.ts fetches its chunk at mount; 242,624 B measured locally, about 242,924 B in CI, too close to 242,944 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,944 B: +512 B for the Options tab's pixel-art switch and P key (options/pixel.ts), the master volume (LEVELS[7], its trim gain) and their tests' wiring (+398 B, 242,400 B measured locally over 242,002 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,432 B: +256 B for the pixel mode's stable turns in the entry (Art.lens, the true view kept for project(); +53 B, 241,988 B measured locally over 241,935 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,176 B: +768 B for the pixel mode's effects in the entry (Targets.art, the glows' floor beams/floor.ts, the post program's stepped bloom Bl, the puffs' dither Pd and DITHER; +608 B, 241,622 B measured locally over 241,014 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 241,408 B: +256 B for the pixel mode's render seams (programs' twins by flag mask, swappable resolve, drawBuffers around the blended draws, PIXEL_LIGHT/PIXEL_OUT markers; +344 B, 240,907 B measured locally over 240,563 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 241,152 B: +1,024 B for the ruins' shared data and collision boxes (shared/seraph/ruins.ts, in the prediction; +733 B, 240,563 B measured locally over 239,830 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 240,128 B: +1,536 B for the 8-bit Seraphfall and Landfall pieces (sfx/songs/; 239,683 B measured locally, under 3 KB over master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 238,592 B: +2,304 B for what survival's crawlers and zombies leave in the entry (shared/survival/crawler/ in the prediction, who is one in crawler/kin.ts, the sounds' voices in sfx/presence/, the guarded hooks), their drawing in the lazy survival chunk (238,110 B measured locally over 235,898 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 236,288 B: +256 B for the glory kill seen by its victim (play/victim/, the kill camera choice; +103 B, 235,898 B measured locally over master, 236,059 B in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 236,032 B: +1,024 B for the pistol's click queue, charge and punch (play/clicks.ts, combat/pistol.ts, the shot and hit sounds; 235,583 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 235,008 B: +256 B for the xeno's hips rework, whose test and data the entry pulls in (234,802 B measured in CI, 50 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 234,752 B: +2,048 B for the Tesla gun's cone, sounds and feel (shared/rail.ts seek margin, the bolt's hit, the gun tremor, sfx/layers/tesla.ts; +2,151 B, 234,305 B measured locally over 232,154 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 232,704 B: +512 B for the station's button that serves once and Tranquility's survival variant (Station.used on the wire, the spent button and HUD line, MOON_SURVIVAL, mapOf()'s mode; 232,153 B measured locally over 231,672 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-11); before 232,192 B: +512 B for the others drawn on the host's clock (play/clock.ts, Predictor.stamp(); +196 B, 231,672 B measured locally over 231,476 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-11); before 231,680 B: +256 B for the swimmer's corner grab (physics/probe.ts catchAt, cornerHold; +251 B, 231,308 B measured locally over 231,057 B on master, 231,476 B in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 231,424 B: +256 B for the rocks' hitbox (the islets' wall and foot, SCREE, the FOOT data; 231,235 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 231,168 B: +2,048 B for the bump and its stagger (shared/bump rules, the snapshot byte, the wire, the client's predict and gait/stagger.ts; +2,036 B, 230,705 B measured locally over 228,669 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 229,120 B: +256 B for the soft player collision, which the client's prediction runs (physics/crowd.ts; +200 B, 228,669 B measured locally over 228,469 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 228,864 B: +768 B for the wall steps under Seraphfall's drawn walls (228,646 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 228,096 B: +2,944 B for the ninja's bombs (#693): the clay shell's shader layers, the draw from the sash and the charged throw (227,728 B measured locally over 225,112 B on master; raised under 3 KB without asking, the user's rule of 2026-12-10); before 225,152 B: +640 B for the xeno's proportions (225,112 B measured locally; the user, 2026-12-10, xeno proportions); before 224,512 B: +256 B because the wind (#707) and the impact sounds (#708) each raised the budget over the same base, so master measured 224,267 B in CI (the user's agreement, 2026-12-09); before 224,256 B: +640 B for the impact sounds by the material a shot hits (sfx/surface/hit.ts, combat/impact.ts, sfx/layers/impacts.ts; 224,241 B measured in CI; the user's agreement, 2026-12-09); before 223,616 B: 223,616 B: +256 B for the own player's wind (sfx/wind/: rush, whistle, buffet; 223,474 B measured in CI; the user's agreement, 2026-12-09); before 223,360 B: +640 B for the footsteps by surface and the landings by height (sfx/surface/, sfx/layers/steps.ts; 222,998 B measured locally, 223,294 B in CI; the user's agreement, 2026-12-09); before 222,720 B: +980 B for the damage direction arcs (the user, 2026-12-09); before 221,740 B: +300 B for the kill confirmation (marker, sound, rocket throw, gun hit-stop; about 420 B measured in CI over the same base; the user's agreement, 2026-12-09); before 221,440 B: the leg fixes, with room for CI noise (220,947 then 221,162 B measured in CI on the same source; the user's agreement, 2026-12-09); before 221,056 B: the leg fixes of fix/pose-legs (kneePole, strafe step sides, wall palm; 220,947 B measured in CI, the user's agreement, 2026-12-09); before 220,800 B: raised again (220,537 B measured in CI, which reads about 300 B above a local build; the user's agreement, 2026-12-09); before 220,416 B: raised for the xeno's body rework and upper body (220,127 B measured in CI; the user's agreement, 2026-12-09); before: 219,136 B: +1,280 B for the ledge animations (clip/ledge.ts, ledge-eye.ts; 219,103 B measured, the user's agreement, 2026-12-09); before: 217,856 B: +1,280 B for the vault (physics/vault.ts, the clips and the gait; 217,828 B measured, the user's agreement, 2026-12-08); before: 216,576 B: raised 2026-12-08 for the parkour animations and the landings of a big drop (clip/, the jump's eye, the roll; 216,257 B measured, the user's agreement, +512 B over 216,064 B); before: 216,064 B: the clips (+1,024 B) and the landings (+512 B) over master's 214,528 B (the user, 2026-12-08); before: 214,528 B: the maps' GLSL and shader capabilities (Decor.shader: moonscape/, landfall/, seraph-sky/, city/ shader.ts) out of the entry, in each map's lazy decor chunk (214,430 B measured, the user, 2026-12-07); before: 220,288 B: the city's skyline, street, trees and numbers (city/skyline.ts, street.ts, data.ts, drawn.ts) out of the entry, in Highline's lazy decor chunk (220,205 B measured, the user, 2026-12-07); before: 222,592 B: the stations' button, beacons, bunker screen and lamps (station/button.ts, lamps.ts, bunker/screen.ts, font.ts, lamps.ts) out of the entry, in a chunk Tranquility's and Landfall's decor share (222,466 B measured, the user, 2026-12-07); before: 225,152 B: Landfall's sand, sea and smoke geometry (landfall/shore.ts, smoke.ts) out of the entry, in its lazy decor chunk (225,086 B measured, the user, 2026-12-07); before: 226,688 B: Highline's traffic (city/traffic.ts) out of the entry, in its lazy decor chunk (226,562 B measured, the user, 2026-12-07); before: 227,840 B: Seraphfall's motes (seraph-sky/motes.ts) out of the entry, in its lazy decor chunk (227,829 B measured, the user, 2026-12-07); before: 229,120 B: the guns (gun/, katana/sword.ts, duel/) out of the entry, in the lazy weapons chunk (228,954 B measured, the user, 2026-12-07); before: 264,448 B: the runners in third person (soldier/, katana/, duel/, ...) out of the entry, in the lazy weapons chunk (264,359 B measured, the user, 2026-12-07); before: 322,688 B: the own body in first person (body/) out of the entry, in the lazy weapons chunk (322,605 B measured, the user, 2026-12-07); before: 336,512 B: the vehicles' drawing code (rover/, craft/, vehicle/ but its aim's physics) out of the entry, in the lazy weapons chunk (336,482 B measured, the user, 2026-12-07); before: 344,448 B: the tracer's drawing code (beams, rockets, tesla, the ninja's flight, smoke and bomb fuse) out of the entry, in the lazy weapons chunk (344,418 B measured, the user, 2026-12-07); before: 355,968 B: the melee hits' and the wrecks' drawing code out of the entry, in the lazy weapons chunk (355,914 B measured, the user, 2026-12-07); before: 359,680 B: the classes' pose code out of the entry, in their lazy chunk too (359,577 B measured, 2026-12-07); before: 388,864 B: the classes' models out of the entry, in their lazy chunk (388,667 B measured, the user, 2026-12-07); before: 434,176 B; 433,152 B until the Landfall forest bound fix: sheer brushes and the canopy height shared (+1,024 B, the user, 2026-12-07); before: 433,408 B until the helper dedup took the copies of the kit's helpers out (−483 B gzip, 2026-12-07); before: 433,152 B until the refactor PR 3's data files (+256 B, the user, 2026-12-06); before: 432,640 B until the refactor PR 7's data files (+512 B, the user, 2026-12-06); before: 432,128 B until the refactor PR 6's data files (+512 B, the user, 2026-12-06); before: 431,616 B until the refactor PR 5's data files (+512 B, the user, 2026-12-06); before: 431,104 B until the refactor PR 2's data files (+512 B, the user, 2026-12-06); before: 421,888 B until the ninja armour detail pass (+9,216 B, the user, 2026-12-06); before: 420,352 B until Highline's look plumbing: lazy decor chunk and shared-chunk split (+1,536 B, the user, 2026-12-06); before: 418,048 B until the steel bow, its third-person renock, its satin steel shading, its sight and its eased draw (+2,304 B, the user, 2026-12-06); before: 417,024 B until the xeno swim animation and swim navigation (+1,024 B, the user, 2026-12-06); before: 413,696 B until Seraphfall's Hell and islets (+1,024 B, the user, 2026-12-06), then the plasma pistol detail pass and the wrist laser (the user, 2026-12-06)
  // 306,176 B: the marine's shoulder bells bent in the vertex shader (Sm 7, armor/bell/); +1,455 B over master's 304,641 B, 306,096 B measured on CI, the right bell's give at the rifle's butt included; raised under 3 KB without asking (the user's rule of 2026-12-10, 2026-12-25).
  // 306,432 B: the ids, levels and fades of his shell's sounds (sfx/); 306,010 B measured locally over
  // 305,676 B, room left for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-25.
  // 306,688 B: the throws told to his poses (play/net.ts); 306,183 B measured locally, room left for CI's
  // 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-25.
  // 306,944 B: his shell solid (boss/ward.ts); 306,551 B measured locally, room left for CI's 300 B; raised under 3 KB, 2026-12-25.
  // 308,480 B: his shell's work and master's shoulder bells together; 308,001 B measured locally, room left for CI's 300 B; 2026-12-25.
  // 310,272 B: the Jarl's fight predicted and shown (docs/JARL.md: his grip, throw and howl in
  // play/predict.ts, the wire, the segmented bar and its lines); +1,847 B over 307,916 B, 309,763 B
  // measured locally, room left for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-25.
  // 311,296 B: the Jarl's den, the map his fight takes place on (shared/den/); +1,168 B, 310,929 B measured locally over
  // 309,761 B before, room left for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-25.
  // 312,064 B: the Jarl's sounds' ids, levels and reach (sfx/), and what his music's chunk shares with the entry; +659 B
  // over 310,959 B, 311,618 B measured locally, room left for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-25.
  // 315,648 B: the Jarl drawn and felt in a match (his chunk's hooks, the held view, his effects, the end screen in a short view); 315,294 B measured locally, room left for CI's 300 B; the user agreed to raise every
  // budget the three bosses need, 2026-12-25.
  // 319,488 B: the Dreadnought's rules, bar and wire in the entry, and master's briefings; 319,171 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 323,840 B: Kazehime's rules, bar, wire and prediction in the entry; 323,416 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // 325,888 B: the katana's own steel (sfx/katana/) and chained cuts (the user, 2026-12-26); +1,858 B over master's 323,496 B, 325,354 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10.
  // 326,400 B: the first-person kick's banner and kill marker wait, its camera and view (client/glory/); +437 B, 326,040 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-26.
  // 328,704 B: the katana's guard and parry, its poses, sounds and bots' play (2026-12-27); CI measured
  // 328,447 B, +2,469 B over master's 325,978 B; raised under 3 KB without asking.
  // 330,240 B: the xeno's prey fading to a yellow contour (render/prey/) and its glory kill's own view in the
  // camera; +1,225 B over b66cf4a7's 328,529 B, 329,754 B measured locally, room left for CI's 300 B; raised under
  // 3 KB without asking, 2026-12-27.
  // 327,424 B: the blades' glory kills' own sounds (sfx/gore/; the user, 2026-12-27); +882 B, 327,088 B measured locally over 326,206 B on its base, room left for CI's 300 B; raised under 3 KB without asking, the user's rule.
  // 331,264 B: those sounds on master's, the raw neck of a trophy and the glory kills' chunk asked for and waited
  // for (glory/kit.ts, play/entry.ts); +1,168 B over master's 329,754 B, 330,922 B measured locally, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-27.
  // 331,776 B: the stomp's three sounds (sfx/gore/); +355 B over 62b007883's 330,929 B, 331,284 B measured locally,
  // room left for CI's 300 B; the user agreed to the stomp's cost, even above 3 KB, 2026-12-27.
  // 332,032 B: less garbage for the browser's collection mid-match (verts.ts scratch(), one level array in
  // render/buffers.ts, hud/dom.ts's translate and style caches); +242 B over master's 331,284 B, 331,526 B measured
  // locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-27.
  // 332,800 B: the crush's three sounds (sfx/gore/) and its hooks in the soldier's drawing; 332,269 B measured
  // locally over master's 331,526 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-28.
  // 335,616 B: who joins or changes class in a match built a slice a frame (render/late/,
  // shape/slices.ts); +2,899 B over master's 332,269 B with the crush, 335,168 B measured locally, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-28.
  // 336,896 B: Ultra (options/pixel.ts, the menu's entry, render/programs.ts FINE) with the Details option; +298 B over
  // master's 336,127 B, 336,425 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2026-12-28.
  // 348,416 B: the night infiltration (docs/INFILTRATION.md), what the page plays ahead and shows of it;
  // 347,955 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-28.
  // 352,256 B: the caves' level in the entry: its rules, wire, brood under the ceiling predicted, hints, radio call and
  // sounds' ids; +3,438 B over the budget, 351,854 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-29 (the budgets may be passed for the caves).
  // 352,512 B (2026-12-29): the ids of the caves' landing and of the echo of his own feet there, about 170 B; 352,024 B measured locally, room left for CI's 300 B.
  // 353,024 B: the rest of the caves' feedback round in the entry (the wall of eggs and the landing on the wire, the caller's face, the faces after the render mode); 352,692 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  // 353,792 B: the arm a rifle's round bursts off a living xenomorph (room/maim.ts, ragdoll/off.ts, clawSide()); 353,298 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  // 364,288 B: the guards' chief's fight in the entry (his wire, his yellow bar, the pilots' calls, the laser's key and rockets, sounds' ids); 363,902 B measured locally, +2,686 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30.
  // 364,800 B: the landing's storm heard, its ids, levels and wiring (sfx/storm/ is a chunk); +346 B over master's 364,020 B, 364,366 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 365,312 B: the first barge's leader asked for by the own class (play/leader.ts), the ids of the bursts round it; +151 B, 364,836 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 364,800 B: the guards' chunk loaded for the palace too, its sounds and its buffers (guards/kit.ts, play/den.ts, render/buffers.ts), +373 B; 364,393 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 366,080 B: the marine's sabre and shield, the caves' third weapon and the guards' chunk together; +1,277 B over master's 364,393 B (97ccfd370), 365,670 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 366,080 B: the landing's storm and first crossing merged with the palace guards' wiring; 365,550 B measured locally, +1,157 B over master's 364,393 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 366,336 B: the ninja's repeating crossbow (its trigger, prediction, input and sounds' wiring); 365,990 B measured locally, room left for CI's 300 B; under 3 KB over master's budget, raised without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 366,848 B: the landing merged with the ninja's crossbow; 366,307 B measured locally, +317 B over master's 365,990 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 375,296 B: the insurgent city's rules, lamps and card in the entry, its maps in a chunk (docs/UPRISING.md); 374,782 B measured locally, +2,321 B over master's 372,461 B (191d37c6f), room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01.
  { file: 'dist/index.js', max: 376_064 }, // the landing's wider, deeper trenches, its horns and its bots' ways out (+896 B over master); 375,678 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-02. Before, 375,296 B: 372,992 B: the line below merged with the dead that burn away in red (+362 B of master's own); 372,461 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 372,480 B: the guards a capital's boss sends before he fights, and the Jarl's cinematic (the prediction, the bar's lines, the page's hooks); +424 B over the base's 371,704 B (de3e0ca96), 372,128 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 372,224 B: the marine's jaw, neck weights and lips; 371,704 B measured locally, +1,961 B over master's 369,743 B in CI (4f628f17d), room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 371,200 B: the caves' chief gets away (the user, 2026-12-31); 370,507 B measured locally, +224 B, room left for CI's 300 B; raised under 3 KB without asking. 370,688 B: the marine's laser sabre merged with the man's haircuts; 370,283 B measured locally, +1,776 B over master's 368,507 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31. Before, 368,896 B: the marine's Short and Full haircuts, shapes of their own (hair/men/), and their warm-up; +2,160 B over master's 366,347 B, 368,507 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31. Before, 366,848 B: 361,216 B: the living fauna's wiring (render/wild.ts, Programs.bring(), what startles it), +605 B over master's 360,240 B; 360,845 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 360,704 B: the weapons' boot sound eased onto a lower note, with air (sfx/boot/); +340 B over master's 359,900 B, 360,240 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 360,448 B: Details' hook of its light shafts (render/air.ts) over the marine's guns; 359,900 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 359,936 B: the marine's pistol and rifle heard as real guns (combat/gunfire.ts, their ids and levels); 359,260 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 358,912 B: the first-person arms (Hunter's folded wrist laser, the xeno's forearms and run, the marine's gloves); +44 B over master's 358,501 B (ecd827035), 358,545 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 356,608 B: automatic display settings' hooks in the entry (Options' Auto and "Test my machine", the loading screen's wait, the frames drawn to be timed; the measure is a chunk of its own, auto/); +1,213 B over master's 356,409 B, 357,622 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29. Before, 354,816 B: the sun's fine shadows up close (render/cascade/, render/shadows.ts, the Shadows option); +1,908 B over 68ebe6878's 354,340 B, 356,248 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29. Before, 353,792 B: the breath under the water, its oxygen gauge and the gasp (water/breath.ts, client/water/lungs.ts, sfx/breath/); 354,340 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29. Before, 353,024 B. Before, 336,896 B. Before, 336,640 B. Before, 335,616 B: the Details option and what tells the marks of shots their hits (options/detail.ts, render/scars.ts; the marks are a chunk of their own, marks/); +1,034 B over master's 335,093 B, 336,127 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-28. Before, 332,800 B. Before, 332,032 B. Before, 331,776 B. Before, 331,264 B. Before, 306,176 B: the drawn shell's hooks in the frame (Decor.shell, boss/shell/) and what the palace's chunk now shares with the entry; +773 B over the branch's 304,903 B, 305,676 B measured locally, room left for CI's 300 B; the user lifted every budget for the boss work (2026-12-19), 2026-12-25. Before, 305,152 B: the Dictator's fight reworked (docs/BOSS.md: the storm phase, his acts on the wire, the segmented bar); +1,560 B over master's 303,156 B, 304,716 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-25. Before, 303,616 B: the landing's points to take (assault/objective/) and its score bar (hud/scorebar/landing.ts); +1,745 B over master's 301,411 B, 303,156 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24. Before, 301,824 B: the conquest's landing in one round (Rules.landOnce, roundTicks()/roundsOf(), the only-round wire value and score bar; +136 B over master's 301,275 B, 301,411 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 301,312 B: the squads' roles, no one-hit kill in tactics, the arrow's damage by draw and the bow's gauge (+367 B over master's 300,501 B, 300,868 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, Before, 300,288 B: the tactics start of one Scouts squad and a jeep, squads bought from the panel, the insignia and the sounds rendered behind the loading bar (+424 B over master's 300,077 B, 300,501 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 300,032 B: the racks and pick-ups left out of the tactics view (render/pickups.ts, play/ctf.ts `bare`; +65 B over master's 299,741 B, 299,806 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 299,776 B: the bases' emblems following the match (emblem/crests.ts, decor()'s cache by pair; +661 B over master's 298,564 B, 299,225 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 299,264 B: the Hunter's spoken taunts wired in (play/taunt.ts, voice/hunter.ts; +313 B over master's 298,533 B, 298,846 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 298,496 B: the 10 s respawns, the killer camera and the deathmatch recap (+876 B over master's 297,300 B, 298,176 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 297,728 B: the landing's trenches (the trench ground and parapets in the shared step, dressing drawn in steps by distance; +2,780 B over master's 294,480 B, 297,260 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23); before 294,912 B: +256 B for the xeno's charged claws heard (combat/claws.ts, sfx/layers/claws.ts, what cuts a played sound short; +372 B over master's 294,113 B (7cf49a34), 294,485 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 294,656 B: the landing's rework merged with master's charged claws and the last landing changes (1.4 m barriers, guns, respawns; 294,115 B measured locally, room left for CI's 300 B; agreed by the user, about 294 KB and 137 KB, 2026-12-22); before 293,888 B: +512 B for the landing's respawn counts (assault/back.ts, play/back.ts) and the 1.4 m barriers (293,450 B measured locally, room left for CI's 300 B; agreed by the user up to about 294 KB, 2026-12-22); before 293,376 B: +7,805 B over master for the rework of the Landfall landing, Overlord (the field's arms, beach, cliffs, bunkers, rocks, machine guns, barge and bots; 292,894 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-22); before 288,000 B: +1,653 B over the base's 285,815 B for the landing barges' solid decks (the riders' steps, the grounded hull and its sweep, the barge's drawn clock; 287,468 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 286,208 B: +741 B over the base's 285,074 B for the landing's rules of 2026-12-22 (starting weapons, the defenders' random seats, barbed wire in the shared step and the bots; 285,815 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10). 285,440 B: +2,227 B over master's 282,836 B for the landing map's dune scenery (palm thickets, ferns, marram, concrete barriers, gabions; 285,063 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 283,392 B: +1,536 B over master's 281,856 B for the landing barges heard and the riders' deck gait (282,831 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 282,368 B: +512 B for the landing barges heard (Loop.set()'s placed loops, sfx/pan.ts, the barges' sound ids and levels, the wake chunk's import; +297 B over the branch base's 281,727 B (c6ecc545), 282,024 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 281,856 B: +256 B for tactics as a Battle mode (the title screen's TACTICS_GOAL, the conquest's tables over GameMode; +145 B over master's 281,183 B (6722ff81), 281,328 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-21); before 281,600 B: +512 B for the tactics view's cut-away (render/cut/: the CUT twins' GLSL, the spots filled from the runners drawn, the overhead pass moved out of render.ts; +365 B over master's 280,758 B (32803817), 281,123 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-20); before 281,088 B: +512 B for the game's radio lines (Audio.radio(), TinyFps.radio(): the squads' order acknowledgements through the player's volume, mute and the announcer's turn; +166 B over master's 280,408 B, 280,574 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-20); before 280,576 B: +256 B for the palace fight in the conquest (the Dictator's XP deed and his stars, the boss's red bots of the player's class; +58 B over master's 280,093 B, 280,151 B measured locally, room left for CI's 300 B; the user's rule of 2026-12-19: no budget limit for the boss, 2026-12-20); before 280,320 B: +512 B for the landing's barge and laser gun (drawn from the match clock, PlayerState.gun; 279,809 B measured locally against the 279,808 B budget, room left for CI; raised under 3 KB, 2026-12-20); before 279,808 B: the Dictator's palace and its crowd over the HUD faces (279,259 B measured locally, room left for CI's 300 B; the user's rule of 2026-12-19: no budget limit for the boss); before 276,736 B: +2,560 B for the HUD faces' pushed details and the Hunter's and xeno's 36 by 44 sprites (face/, per-look sizes; 276,393 B measured locally over 273,734 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, the user accepted any face budget, 2026-12-20); before 274,176 B: +768 B for the landing's shell fire (client warning and wire; 273,734 B measured locally, room left for CI; raised under 3 KB, 2026-12-20); before 273,408 B: +768 B for the landing's march (sfx/songs/landing/, in the entry like the other songs; 272,995 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 272,640 B: +768 B for the HUD face's light (face/light.ts, the key and rim light, the colour ramps and 12 colours; +854 B over master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 272,128 B: +1,536 B for the landing's mounted guns (shared/assault/gun, predicted; 271,438 B measured locally, room left for CI; raised under 3 KB, 2026-12-19); before 270,592 B: +5,376 B for the landing's map's shared world (shared/beachhead/, in the prediction; 270,194 B measured in CI over 265,216 B; raised over 3 KB, the user's delegation for the landing project, 2026-12-19); before 265,216 B: +1,024 B for the landing's client (shared/assault/ in the predictor, protocol/assault.ts, the score bar's landing lines; +1,003 B, 264,662 B measured locally over master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 264,192 B: +512 B for the boss fight's crowd excitement in the entry (boss/excite.ts and its data, fed from the snapshots; its crowd sound removed, the user, 2026-12-19: too much parasitic noise; 263,630 B measured locally over 263,257 B, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 263,680 B: +1,280 B for the Dictator's fight's music in the entry (sfx/boss/: Audio.stage(), the cue on Snapshot.boss, the player switching on a bar line, its numbers; +1,223 B, 263,257 B measured locally over 262,034 B on master, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 262,400 B: the Dictator's fight's client (+1,452 B over master's 260,582 B; 262,034 B measured locally, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 261,120 B: +768 B for the anti-aliasing option (options/aa.ts, the Display list, Renderer.aa(), the sample count per mode in render/targets.ts; 260,582 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 260,352 B: +512 B for the character screen's task queue, pictureSteps() and loadPixel() (render/tasks.ts, render/shots.ts; 260,018 B measured in CI over 259,455 B on master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 259,840 B: +512 B for the combat helmet's load-time fitting (Renderer.wear() fitting() in ranked rooms; 259,455 B measured in CI, 385 B room; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 259,328 B: +768 B for the escort mode's client (the VIP's kit for his bar and tag, the score bar's VIP and DOWNS lines, his and the extraction's compass marks, the extraction ring, the kill feed's VIP down and extracted, the title screen's rules; +654 B, 258,883 B measured locally over 258,229 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 258,560 B: +256 B for assassination in the conquest (the third star's officer downs in profile/events.ts and stars.ts, the pool and rules in conquest/; +65 B, 258,222 B measured locally over 258,157 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 258,304 B: +768 B for the assassination mode's client (the officer's kit in the predictor, his gold and bar, the score bar's OFFICER line, his compass mark, the kill feed's note, the end text's winner; +506 B, 257,886 B measured locally over 257,380 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 257,536 B: +768 B for the zone mode's rules, snapshot byte, HUD bar and compass mark (shared/zone/, protocol/zone.ts; 257,191 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 256,768 B: +512 B for the conquest stars (profile/stars.ts, Conquest.stars, TinyFps.stars(); 255,826 B measured in CI before the champion, 82 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 256,256 B: +512 B for the capital's champion (the roster's flag, Renderer.gild() and the Au gold in the bodies' shader, his health bar over his name in play/tags.ts; +513 B, 255,472 B measured locally over 254,959 B on master, CI reads about 480 B above; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 255,744 B: +512 B for the load-time warm (sfx/pace.ts, sfx/warm, render/programs.ts prime, HUD chunks in idle time; 255,442 B measured in CI, 210 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 255,232 B: +512 B for the radio faces read at draw time and the roster runners fitted at load (hud/comm.ts, soldier/rehearse.ts, Renderer.wear(); 254,932 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 254,720 B: +256 B for the frame buffer's GPU grow() and the ninja guard's load-time build (render/buffers.ts, render/shots.ts; 254,477 B measured in CI, 13 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 254,464 B: +512 B for the radio's faces drawn at load (radio.warm(), play/radio.ts; 254,279 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 253,952 B: +512 B for the Landfall and Tranquility seam fixes (shut(), CABINETS, the bunker roof pieces; 253,620 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 253,440 B: +512 B for the Render list and the look cycle (options/pixel.ts, hud menu, the COMIC flag in programs.ts; 252,937 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 252,928 B: +256 B for the generated Landfall's hooks in the entry (WorldDef.cove, the relief ground a spawn stands on; +160 B over master, about 252,320 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 252,672 B: +2,560 B for the weapon racks back outside conquest (the user, 2026-12-16: ranks are conquest's alone; +2,661 B, 252,157 B measured locally over 249,496 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 250,112 B: +1,280 B for the capture the flag score bar (hud/scorebar/; 249,496 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 248,832 B: +2,304 B for the rank progression UI (the user, 2026-12-16) insignia, XP accounting and events stay in the entry; preview panel, end summary and live bar are lazy chunks; measured 248,310 B locally over 245,046 B on master, room left for CI's 300 B; before 246,528 B: +2,304 B for the deathmatch's two chips, the 24 weapon glyphs and the weapon credited on a frag (deathmatch/board.ts, hud/glyphs/, shared/protocol/arm.ts, room/arm.ts; +2,252 B, 246,015 B measured locally over 243,763 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 244,224 B: +256 B for the maps drawn from a seed (the conquest's lesser territories: gen/registry.ts, mapOf()'s seed, the generated routes' links in nav/build.ts and Leg.rush; the generators themselves in their lazy chunk; +300 B, 243,763 B measured locally over 243,463 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 243,968 B: +768 B for the Auto pixel size (options/pixel.ts, the Art.begin hook, the menu's option; 243,443 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 243,200 B: +256 B for the pixel-art mode on by default since V3 (options/pixel.ts: ?pixel=0, the kept choice read as '1' or '0'; play/entry.ts fetches its chunk at mount; 242,624 B measured locally, about 242,924 B in CI, too close to 242,944 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,944 B: +512 B for the Options tab's pixel-art switch and P key (options/pixel.ts), the master volume (LEVELS[7], its trim gain) and their tests' wiring (+398 B, 242,400 B measured locally over 242,002 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,432 B: +256 B for the pixel mode's stable turns in the entry (Art.lens, the true view kept for project(); +53 B, 241,988 B measured locally over 241,935 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,176 B: +768 B for the pixel mode's effects in the entry (Targets.art, the glows' floor beams/floor.ts, the post program's stepped bloom Bl, the puffs' dither Pd and DITHER; +608 B, 241,622 B measured locally over 241,014 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 241,408 B: +256 B for the pixel mode's render seams (programs' twins by flag mask, swappable resolve, drawBuffers around the blended draws, PIXEL_LIGHT/PIXEL_OUT markers; +344 B, 240,907 B measured locally over 240,563 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 241,152 B: +1,024 B for the ruins' shared data and collision boxes (shared/seraph/ruins.ts, in the prediction; +733 B, 240,563 B measured locally over 239,830 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 240,128 B: +1,536 B for the 8-bit Seraphfall and Landfall pieces (sfx/songs/; 239,683 B measured locally, under 3 KB over master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 238,592 B: +2,304 B for what survival's crawlers and zombies leave in the entry (shared/survival/crawler/ in the prediction, who is one in crawler/kin.ts, the sounds' voices in sfx/presence/, the guarded hooks), their drawing in the lazy survival chunk (238,110 B measured locally over 235,898 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 236,288 B: +256 B for the glory kill seen by its victim (play/victim/, the kill camera choice; +103 B, 235,898 B measured locally over master, 236,059 B in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 236,032 B: +1,024 B for the pistol's click queue, charge and punch (play/clicks.ts, combat/pistol.ts, the shot and hit sounds; 235,583 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 235,008 B: +256 B for the xeno's hips rework, whose test and data the entry pulls in (234,802 B measured in CI, 50 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 234,752 B: +2,048 B for the Tesla gun's cone, sounds and feel (shared/rail.ts seek margin, the bolt's hit, the gun tremor, sfx/layers/tesla.ts; +2,151 B, 234,305 B measured locally over 232,154 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 232,704 B: +512 B for the station's button that serves once and Tranquility's survival variant (Station.used on the wire, the spent button and HUD line, MOON_SURVIVAL, mapOf()'s mode; 232,153 B measured locally over 231,672 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-11); before 232,192 B: +512 B for the others drawn on the host's clock (play/clock.ts, Predictor.stamp(); +196 B, 231,672 B measured locally over 231,476 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-11); before 231,680 B: +256 B for the swimmer's corner grab (physics/probe.ts catchAt, cornerHold; +251 B, 231,308 B measured locally over 231,057 B on master, 231,476 B in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 231,424 B: +256 B for the rocks' hitbox (the islets' wall and foot, SCREE, the FOOT data; 231,235 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 231,168 B: +2,048 B for the bump and its stagger (shared/bump rules, the snapshot byte, the wire, the client's predict and gait/stagger.ts; +2,036 B, 230,705 B measured locally over 228,669 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 229,120 B: +256 B for the soft player collision, which the client's prediction runs (physics/crowd.ts; +200 B, 228,669 B measured locally over 228,469 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 228,864 B: +768 B for the wall steps under Seraphfall's drawn walls (228,646 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 228,096 B: +2,944 B for the ninja's bombs (#693): the clay shell's shader layers, the draw from the sash and the charged throw (227,728 B measured locally over 225,112 B on master; raised under 3 KB without asking, the user's rule of 2026-12-10); before 225,152 B: +640 B for the xeno's proportions (225,112 B measured locally; the user, 2026-12-10, xeno proportions); before 224,512 B: +256 B because the wind (#707) and the impact sounds (#708) each raised the budget over the same base, so master measured 224,267 B in CI (the user's agreement, 2026-12-09); before 224,256 B: +640 B for the impact sounds by the material a shot hits (sfx/surface/hit.ts, combat/impact.ts, sfx/layers/impacts.ts; 224,241 B measured in CI; the user's agreement, 2026-12-09); before 223,616 B: 223,616 B: +256 B for the own player's wind (sfx/wind/: rush, whistle, buffet; 223,474 B measured in CI; the user's agreement, 2026-12-09); before 223,360 B: +640 B for the footsteps by surface and the landings by height (sfx/surface/, sfx/layers/steps.ts; 222,998 B measured locally, 223,294 B in CI; the user's agreement, 2026-12-09); before 222,720 B: +980 B for the damage direction arcs (the user, 2026-12-09); before 221,740 B: +300 B for the kill confirmation (marker, sound, rocket throw, gun hit-stop; about 420 B measured in CI over the same base; the user's agreement, 2026-12-09); before 221,440 B: the leg fixes, with room for CI noise (220,947 then 221,162 B measured in CI on the same source; the user's agreement, 2026-12-09); before 221,056 B: the leg fixes of fix/pose-legs (kneePole, strafe step sides, wall palm; 220,947 B measured in CI, the user's agreement, 2026-12-09); before 220,800 B: raised again (220,537 B measured in CI, which reads about 300 B above a local build; the user's agreement, 2026-12-09); before 220,416 B: raised for the xeno's body rework and upper body (220,127 B measured in CI; the user's agreement, 2026-12-09); before: 219,136 B: +1,280 B for the ledge animations (clip/ledge.ts, ledge-eye.ts; 219,103 B measured, the user's agreement, 2026-12-09); before: 217,856 B: +1,280 B for the vault (physics/vault.ts, the clips and the gait; 217,828 B measured, the user's agreement, 2026-12-08); before: 216,576 B: raised 2026-12-08 for the parkour animations and the landings of a big drop (clip/, the jump's eye, the roll; 216,257 B measured, the user's agreement, +512 B over 216,064 B); before: 216,064 B: the clips (+1,024 B) and the landings (+512 B) over master's 214,528 B (the user, 2026-12-08); before: 214,528 B: the maps' GLSL and shader capabilities (Decor.shader: moonscape/, landfall/, seraph-sky/, city/ shader.ts) out of the entry, in each map's lazy decor chunk (214,430 B measured, the user, 2026-12-07); before: 220,288 B: the city's skyline, street, trees and numbers (city/skyline.ts, street.ts, data.ts, drawn.ts) out of the entry, in Highline's lazy decor chunk (220,205 B measured, the user, 2026-12-07); before: 222,592 B: the stations' button, beacons, bunker screen and lamps (station/button.ts, lamps.ts, bunker/screen.ts, font.ts, lamps.ts) out of the entry, in a chunk Tranquility's and Landfall's decor share (222,466 B measured, the user, 2026-12-07); before: 225,152 B: Landfall's sand, sea and smoke geometry (landfall/shore.ts, smoke.ts) out of the entry, in its lazy decor chunk (225,086 B measured, the user, 2026-12-07); before: 226,688 B: Highline's traffic (city/traffic.ts) out of the entry, in its lazy decor chunk (226,562 B measured, the user, 2026-12-07); before: 227,840 B: Seraphfall's motes (seraph-sky/motes.ts) out of the entry, in its lazy decor chunk (227,829 B measured, the user, 2026-12-07); before: 229,120 B: the guns (gun/, katana/sword.ts, duel/) out of the entry, in the lazy weapons chunk (228,954 B measured, the user, 2026-12-07); before: 264,448 B: the runners in third person (soldier/, katana/, duel/, ...) out of the entry, in the lazy weapons chunk (264,359 B measured, the user, 2026-12-07); before: 322,688 B: the own body in first person (body/) out of the entry, in the lazy weapons chunk (322,605 B measured, the user, 2026-12-07); before: 336,512 B: the vehicles' drawing code (rover/, craft/, vehicle/ but its aim's physics) out of the entry, in the lazy weapons chunk (336,482 B measured, the user, 2026-12-07); before: 344,448 B: the tracer's drawing code (beams, rockets, tesla, the ninja's flight, smoke and bomb fuse) out of the entry, in the lazy weapons chunk (344,418 B measured, the user, 2026-12-07); before: 355,968 B: the melee hits' and the wrecks' drawing code out of the entry, in the lazy weapons chunk (355,914 B measured, the user, 2026-12-07); before: 359,680 B: the classes' pose code out of the entry, in their lazy chunk too (359,577 B measured, 2026-12-07); before: 388,864 B: the classes' models out of the entry, in their lazy chunk (388,667 B measured, the user, 2026-12-07); before: 434,176 B; 433,152 B until the Landfall forest bound fix: sheer brushes and the canopy height shared (+1,024 B, the user, 2026-12-07); before: 433,408 B until the helper dedup took the copies of the kit's helpers out (−483 B gzip, 2026-12-07); before: 433,152 B until the refactor PR 3's data files (+256 B, the user, 2026-12-06); before: 432,640 B until the refactor PR 7's data files (+512 B, the user, 2026-12-06); before: 432,128 B until the refactor PR 6's data files (+512 B, the user, 2026-12-06); before: 431,616 B until the refactor PR 5's data files (+512 B, the user, 2026-12-06); before: 431,104 B until the refactor PR 2's data files (+512 B, the user, 2026-12-06); before: 421,888 B until the ninja armour detail pass (+9,216 B, the user, 2026-12-06); before: 420,352 B until Highline's look plumbing: lazy decor chunk and shared-chunk split (+1,536 B, the user, 2026-12-06); before: 418,048 B until the steel bow, its third-person renock, its satin steel shading, its sight and its eased draw (+2,304 B, the user, 2026-12-06); before: 417,024 B until the xeno swim animation and swim navigation (+1,024 B, the user, 2026-12-06); before: 413,696 B until Seraphfall's Hell and islets (+1,024 B, the user, 2026-12-06), then the plasma pistol detail pass and the wrist laser (the user, 2026-12-06) Remeasured after the rebase on 2026-12-30: 359,490 B, +705 B over master's 358,785 B (97b78cc79). Before, on the sabre's branch, 364,288 B: the marine's laser sabre and shield (Kit.sabre, shields(), its words, its wiring in the combat; its drawing and sounds are in `weapons`); +824 B over master's 364,020 B (652d8c97d), 364,844 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31. Before, 361,216 B: the living fauna's wiring (render/wild.ts, Programs.bring(), what startles it), +605 B over master's 360,240 B; 360,845 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 360,704 B: the weapons' boot sound eased onto a lower note, with air (sfx/boot/); +340 B over master's 359,900 B, 360,240 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 360,448 B: Details' hook of its light shafts (render/air.ts) over the marine's guns; 359,900 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 359,936 B: the marine's pistol and rifle heard as real guns (combat/gunfire.ts, their ids and levels); 359,260 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 358,912 B: the first-person arms (Hunter's folded wrist laser, the xeno's forearms and run, the marine's gloves); +44 B over master's 358,501 B (ecd827035), 358,545 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 356,608 B: automatic display settings' hooks in the entry (Options' Auto and "Test my machine", the loading screen's wait, the frames drawn to be timed; the measure is a chunk of its own, auto/); +1,213 B over master's 356,409 B, 357,622 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29. Before, 354,816 B: the sun's fine shadows up close (render/cascade/, render/shadows.ts, the Shadows option); +1,908 B over 68ebe6878's 354,340 B, 356,248 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29. Before, 353,792 B: the breath under the water, its oxygen gauge and the gasp (water/breath.ts, client/water/lungs.ts, sfx/breath/); 354,340 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29. Before, 353,024 B. Before, 336,896 B. Before, 336,640 B. Before, 335,616 B: the Details option and what tells the marks of shots their hits (options/detail.ts, render/scars.ts; the marks are a chunk of their own, marks/); +1,034 B over master's 335,093 B, 336,127 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-28. Before, 332,800 B. Before, 332,032 B. Before, 331,776 B. Before, 331,264 B. Before, 306,176 B: the drawn shell's hooks in the frame (Decor.shell, boss/shell/) and what the palace's chunk now shares with the entry; +773 B over the branch's 304,903 B, 305,676 B measured locally, room left for CI's 300 B; the user lifted every budget for the boss work (2026-12-19), 2026-12-25. Before, 305,152 B: the Dictator's fight reworked (docs/BOSS.md: the storm phase, his acts on the wire, the segmented bar); +1,560 B over master's 303,156 B, 304,716 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-25. Before, 303,616 B: the landing's points to take (assault/objective/) and its score bar (hud/scorebar/landing.ts); +1,745 B over master's 301,411 B, 303,156 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24. Before, 301,824 B: the conquest's landing in one round (Rules.landOnce, roundTicks()/roundsOf(), the only-round wire value and score bar; +136 B over master's 301,275 B, 301,411 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 301,312 B: the squads' roles, no one-hit kill in tactics, the arrow's damage by draw and the bow's gauge (+367 B over master's 300,501 B, 300,868 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, Before, 300,288 B: the tactics start of one Scouts squad and a jeep, squads bought from the panel, the insignia and the sounds rendered behind the loading bar (+424 B over master's 300,077 B, 300,501 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 300,032 B: the racks and pick-ups left out of the tactics view (render/pickups.ts, play/ctf.ts `bare`; +65 B over master's 299,741 B, 299,806 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 299,776 B: the bases' emblems following the match (emblem/crests.ts, decor()'s cache by pair; +661 B over master's 298,564 B, 299,225 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 299,264 B: the Hunter's spoken taunts wired in (play/taunt.ts, voice/hunter.ts; +313 B over master's 298,533 B, 298,846 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 298,496 B: the 10 s respawns, the killer camera and the deathmatch recap (+876 B over master's 297,300 B, 298,176 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 297,728 B: the landing's trenches (the trench ground and parapets in the shared step, dressing drawn in steps by distance; +2,780 B over master's 294,480 B, 297,260 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23); before 294,912 B: +256 B for the xeno's charged claws heard (combat/claws.ts, sfx/layers/claws.ts, what cuts a played sound short; +372 B over master's 294,113 B (7cf49a34), 294,485 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 294,656 B: the landing's rework merged with master's charged claws and the last landing changes (1.4 m barriers, guns, respawns; 294,115 B measured locally, room left for CI's 300 B; agreed by the user, about 294 KB and 137 KB, 2026-12-22); before 293,888 B: +512 B for the landing's respawn counts (assault/back.ts, play/back.ts) and the 1.4 m barriers (293,450 B measured locally, room left for CI's 300 B; agreed by the user up to about 294 KB, 2026-12-22); before 293,376 B: +7,805 B over master for the rework of the Landfall landing, Overlord (the field's arms, beach, cliffs, bunkers, rocks, machine guns, barge and bots; 292,894 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-22); before 288,000 B: +1,653 B over the base's 285,815 B for the landing barges' solid decks (the riders' steps, the grounded hull and its sweep, the barge's drawn clock; 287,468 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 286,208 B: +741 B over the base's 285,074 B for the landing's rules of 2026-12-22 (starting weapons, the defenders' random seats, barbed wire in the shared step and the bots; 285,815 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10). 285,440 B: +2,227 B over master's 282,836 B for the landing map's dune scenery (palm thickets, ferns, marram, concrete barriers, gabions; 285,063 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 283,392 B: +1,536 B over master's 281,856 B for the landing barges heard and the riders' deck gait (282,831 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 282,368 B: +512 B for the landing barges heard (Loop.set()'s placed loops, sfx/pan.ts, the barges' sound ids and levels, the wake chunk's import; +297 B over the branch base's 281,727 B (c6ecc545), 282,024 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 281,856 B: +256 B for tactics as a Battle mode (the title screen's TACTICS_GOAL, the conquest's tables over GameMode; +145 B over master's 281,183 B (6722ff81), 281,328 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-21); before 281,600 B: +512 B for the tactics view's cut-away (render/cut/: the CUT twins' GLSL, the spots filled from the runners drawn, the overhead pass moved out of render.ts; +365 B over master's 280,758 B (32803817), 281,123 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-20); before 281,088 B: +512 B for the game's radio lines (Audio.radio(), TinyFps.radio(): the squads' order acknowledgements through the player's volume, mute and the announcer's turn; +166 B over master's 280,408 B, 280,574 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-20); before 280,576 B: +256 B for the palace fight in the conquest (the Dictator's XP deed and his stars, the boss's red bots of the player's class; +58 B over master's 280,093 B, 280,151 B measured locally, room left for CI's 300 B; the user's rule of 2026-12-19: no budget limit for the boss, 2026-12-20); before 280,320 B: +512 B for the landing's barge and laser gun (drawn from the match clock, PlayerState.gun; 279,809 B measured locally against the 279,808 B budget, room left for CI; raised under 3 KB, 2026-12-20); before 279,808 B: the Dictator's palace and its crowd over the HUD faces (279,259 B measured locally, room left for CI's 300 B; the user's rule of 2026-12-19: no budget limit for the boss); before 276,736 B: +2,560 B for the HUD faces' pushed details and the Hunter's and xeno's 36 by 44 sprites (face/, per-look sizes; 276,393 B measured locally over 273,734 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, the user accepted any face budget, 2026-12-20); before 274,176 B: +768 B for the landing's shell fire (client warning and wire; 273,734 B measured locally, room left for CI; raised under 3 KB, 2026-12-20); before 273,408 B: +768 B for the landing's march (sfx/songs/landing/, in the entry like the other songs; 272,995 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 272,640 B: +768 B for the HUD face's light (face/light.ts, the key and rim light, the colour ramps and 12 colours; +854 B over master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 272,128 B: +1,536 B for the landing's mounted guns (shared/assault/gun, predicted; 271,438 B measured locally, room left for CI; raised under 3 KB, 2026-12-19); before 270,592 B: +5,376 B for the landing's map's shared world (shared/beachhead/, in the prediction; 270,194 B measured in CI over 265,216 B; raised over 3 KB, the user's delegation for the landing project, 2026-12-19); before 265,216 B: +1,024 B for the landing's client (shared/assault/ in the predictor, protocol/assault.ts, the score bar's landing lines; +1,003 B, 264,662 B measured locally over master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 264,192 B: +512 B for the boss fight's crowd excitement in the entry (boss/excite.ts and its data, fed from the snapshots; its crowd sound removed, the user, 2026-12-19: too much parasitic noise; 263,630 B measured locally over 263,257 B, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 263,680 B: +1,280 B for the Dictator's fight's music in the entry (sfx/boss/: Audio.stage(), the cue on Snapshot.boss, the player switching on a bar line, its numbers; +1,223 B, 263,257 B measured locally over 262,034 B on master, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 262,400 B: the Dictator's fight's client (+1,452 B over master's 260,582 B; 262,034 B measured locally, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss work); before 261,120 B: +768 B for the anti-aliasing option (options/aa.ts, the Display list, Renderer.aa(), the sample count per mode in render/targets.ts; 260,582 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 260,352 B: +512 B for the character screen's task queue, pictureSteps() and loadPixel() (render/tasks.ts, render/shots.ts; 260,018 B measured in CI over 259,455 B on master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 259,840 B: +512 B for the combat helmet's load-time fitting (Renderer.wear() fitting() in ranked rooms; 259,455 B measured in CI, 385 B room; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 259,328 B: +768 B for the escort mode's client (the VIP's kit for his bar and tag, the score bar's VIP and DOWNS lines, his and the extraction's compass marks, the extraction ring, the kill feed's VIP down and extracted, the title screen's rules; +654 B, 258,883 B measured locally over 258,229 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 258,560 B: +256 B for assassination in the conquest (the third star's officer downs in profile/events.ts and stars.ts, the pool and rules in conquest/; +65 B, 258,222 B measured locally over 258,157 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 258,304 B: +768 B for the assassination mode's client (the officer's kit in the predictor, his gold and bar, the score bar's OFFICER line, his compass mark, the kill feed's note, the end text's winner; +506 B, 257,886 B measured locally over 257,380 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 257,536 B: +768 B for the zone mode's rules, snapshot byte, HUD bar and compass mark (shared/zone/, protocol/zone.ts; 257,191 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 256,768 B: +512 B for the conquest stars (profile/stars.ts, Conquest.stars, TinyFps.stars(); 255,826 B measured in CI before the champion, 82 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 256,256 B: +512 B for the capital's champion (the roster's flag, Renderer.gild() and the Au gold in the bodies' shader, his health bar over his name in play/tags.ts; +513 B, 255,472 B measured locally over 254,959 B on master, CI reads about 480 B above; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 255,744 B: +512 B for the load-time warm (sfx/pace.ts, sfx/warm, render/programs.ts prime, HUD chunks in idle time; 255,442 B measured in CI, 210 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 255,232 B: +512 B for the radio faces read at draw time and the roster runners fitted at load (hud/comm.ts, soldier/rehearse.ts, Renderer.wear(); 254,932 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 254,720 B: +256 B for the frame buffer's GPU grow() and the ninja guard's load-time build (render/buffers.ts, render/shots.ts; 254,477 B measured in CI, 13 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 254,464 B: +512 B for the radio's faces drawn at load (radio.warm(), play/radio.ts; 254,279 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 253,952 B: +512 B for the Landfall and Tranquility seam fixes (shut(), CABINETS, the bunker roof pieces; 253,620 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 253,440 B: +512 B for the Render list and the look cycle (options/pixel.ts, hud menu, the COMIC flag in programs.ts; 252,937 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 252,928 B: +256 B for the generated Landfall's hooks in the entry (WorldDef.cove, the relief ground a spawn stands on; +160 B over master, about 252,320 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 252,672 B: +2,560 B for the weapon racks back outside conquest (the user, 2026-12-16: ranks are conquest's alone; +2,661 B, 252,157 B measured locally over 249,496 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 250,112 B: +1,280 B for the capture the flag score bar (hud/scorebar/; 249,496 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 248,832 B: +2,304 B for the rank progression UI (the user, 2026-12-16) insignia, XP accounting and events stay in the entry; preview panel, end summary and live bar are lazy chunks; measured 248,310 B locally over 245,046 B on master, room left for CI's 300 B; before 246,528 B: +2,304 B for the deathmatch's two chips, the 24 weapon glyphs and the weapon credited on a frag (deathmatch/board.ts, hud/glyphs/, shared/protocol/arm.ts, room/arm.ts; +2,252 B, 246,015 B measured locally over 243,763 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 244,224 B: +256 B for the maps drawn from a seed (the conquest's lesser territories: gen/registry.ts, mapOf()'s seed, the generated routes' links in nav/build.ts and Leg.rush; the generators themselves in their lazy chunk; +300 B, 243,763 B measured locally over 243,463 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 243,968 B: +768 B for the Auto pixel size (options/pixel.ts, the Art.begin hook, the menu's option; 243,443 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 243,200 B: +256 B for the pixel-art mode on by default since V3 (options/pixel.ts: ?pixel=0, the kept choice read as '1' or '0'; play/entry.ts fetches its chunk at mount; 242,624 B measured locally, about 242,924 B in CI, too close to 242,944 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,944 B: +512 B for the Options tab's pixel-art switch and P key (options/pixel.ts), the master volume (LEVELS[7], its trim gain) and their tests' wiring (+398 B, 242,400 B measured locally over 242,002 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,432 B: +256 B for the pixel mode's stable turns in the entry (Art.lens, the true view kept for project(); +53 B, 241,988 B measured locally over 241,935 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 242,176 B: +768 B for the pixel mode's effects in the entry (Targets.art, the glows' floor beams/floor.ts, the post program's stepped bloom Bl, the puffs' dither Pd and DITHER; +608 B, 241,622 B measured locally over 241,014 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 241,408 B: +256 B for the pixel mode's render seams (programs' twins by flag mask, swappable resolve, drawBuffers around the blended draws, PIXEL_LIGHT/PIXEL_OUT markers; +344 B, 240,907 B measured locally over 240,563 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 241,152 B: +1,024 B for the ruins' shared data and collision boxes (shared/seraph/ruins.ts, in the prediction; +733 B, 240,563 B measured locally over 239,830 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 240,128 B: +1,536 B for the 8-bit Seraphfall and Landfall pieces (sfx/songs/; 239,683 B measured locally, under 3 KB over master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 238,592 B: +2,304 B for what survival's crawlers and zombies leave in the entry (shared/survival/crawler/ in the prediction, who is one in crawler/kin.ts, the sounds' voices in sfx/presence/, the guarded hooks), their drawing in the lazy survival chunk (238,110 B measured locally over 235,898 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 236,288 B: +256 B for the glory kill seen by its victim (play/victim/, the kill camera choice; +103 B, 235,898 B measured locally over master, 236,059 B in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 236,032 B: +1,024 B for the pistol's click queue, charge and punch (play/clicks.ts, combat/pistol.ts, the shot and hit sounds; 235,583 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 235,008 B: +256 B for the xeno's hips rework, whose test and data the entry pulls in (234,802 B measured in CI, 50 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 234,752 B: +2,048 B for the Tesla gun's cone, sounds and feel (shared/rail.ts seek margin, the bolt's hit, the gun tremor, sfx/layers/tesla.ts; +2,151 B, 234,305 B measured locally over 232,154 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 232,704 B: +512 B for the station's button that serves once and Tranquility's survival variant (Station.used on the wire, the spent button and HUD line, MOON_SURVIVAL, mapOf()'s mode; 232,153 B measured locally over 231,672 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-11); before 232,192 B: +512 B for the others drawn on the host's clock (play/clock.ts, Predictor.stamp(); +196 B, 231,672 B measured locally over 231,476 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-11); before 231,680 B: +256 B for the swimmer's corner grab (physics/probe.ts catchAt, cornerHold; +251 B, 231,308 B measured locally over 231,057 B on master, 231,476 B in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 231,424 B: +256 B for the rocks' hitbox (the islets' wall and foot, SCREE, the FOOT data; 231,235 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 231,168 B: +2,048 B for the bump and its stagger (shared/bump rules, the snapshot byte, the wire, the client's predict and gait/stagger.ts; +2,036 B, 230,705 B measured locally over 228,669 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 229,120 B: +256 B for the soft player collision, which the client's prediction runs (physics/crowd.ts; +200 B, 228,669 B measured locally over 228,469 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 228,864 B: +768 B for the wall steps under Seraphfall's drawn walls (228,646 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 228,096 B: +2,944 B for the ninja's bombs (#693): the clay shell's shader layers, the draw from the sash and the charged throw (227,728 B measured locally over 225,112 B on master; raised under 3 KB without asking, the user's rule of 2026-12-10); before 225,152 B: +640 B for the xeno's proportions (225,112 B measured locally; the user, 2026-12-10, xeno proportions); before 224,512 B: +256 B because the wind (#707) and the impact sounds (#708) each raised the budget over the same base, so master measured 224,267 B in CI (the user's agreement, 2026-12-09); before 224,256 B: +640 B for the impact sounds by the material a shot hits (sfx/surface/hit.ts, combat/impact.ts, sfx/layers/impacts.ts; 224,241 B measured in CI; the user's agreement, 2026-12-09); before 223,616 B: 223,616 B: +256 B for the own player's wind (sfx/wind/: rush, whistle, buffet; 223,474 B measured in CI; the user's agreement, 2026-12-09); before 223,360 B: +640 B for the footsteps by surface and the landings by height (sfx/surface/, sfx/layers/steps.ts; 222,998 B measured locally, 223,294 B in CI; the user's agreement, 2026-12-09); before 222,720 B: +980 B for the damage direction arcs (the user, 2026-12-09); before 221,740 B: +300 B for the kill confirmation (marker, sound, rocket throw, gun hit-stop; about 420 B measured in CI over the same base; the user's agreement, 2026-12-09); before 221,440 B: the leg fixes, with room for CI noise (220,947 then 221,162 B measured in CI on the same source; the user's agreement, 2026-12-09); before 221,056 B: the leg fixes of fix/pose-legs (kneePole, strafe step sides, wall palm; 220,947 B measured in CI, the user's agreement, 2026-12-09); before 220,800 B: raised again (220,537 B measured in CI, which reads about 300 B above a local build; the user's agreement, 2026-12-09); before 220,416 B: raised for the xeno's body rework and upper body (220,127 B measured in CI; the user's agreement, 2026-12-09); before: 219,136 B: +1,280 B for the ledge animations (clip/ledge.ts, ledge-eye.ts; 219,103 B measured, the user's agreement, 2026-12-09); before: 217,856 B: +1,280 B for the vault (physics/vault.ts, the clips and the gait; 217,828 B measured, the user's agreement, 2026-12-08); before: 216,576 B: raised 2026-12-08 for the parkour animations and the landings of a big drop (clip/, the jump's eye, the roll; 216,257 B measured, the user's agreement, +512 B over 216,064 B); before: 216,064 B: the clips (+1,024 B) and the landings (+512 B) over master's 214,528 B (the user, 2026-12-08); before: 214,528 B: the maps' GLSL and shader capabilities (Decor.shader: moonscape/, landfall/, seraph-sky/, city/ shader.ts) out of the entry, in each map's lazy decor chunk (214,430 B measured, the user, 2026-12-07); before: 220,288 B: the city's skyline, street, trees and numbers (city/skyline.ts, street.ts, data.ts, drawn.ts) out of the entry, in Highline's lazy decor chunk (220,205 B measured, the user, 2026-12-07); before: 222,592 B: the stations' button, beacons, bunker screen and lamps (station/button.ts, lamps.ts, bunker/screen.ts, font.ts, lamps.ts) out of the entry, in a chunk Tranquility's and Landfall's decor share (222,466 B measured, the user, 2026-12-07); before: 225,152 B: Landfall's sand, sea and smoke geometry (landfall/shore.ts, smoke.ts) out of the entry, in its lazy decor chunk (225,086 B measured, the user, 2026-12-07); before: 226,688 B: Highline's traffic (city/traffic.ts) out of the entry, in its lazy decor chunk (226,562 B measured, the user, 2026-12-07); before: 227,840 B: Seraphfall's motes (seraph-sky/motes.ts) out of the entry, in its lazy decor chunk (227,829 B measured, the user, 2026-12-07); before: 229,120 B: the guns (gun/, katana/sword.ts, duel/) out of the entry, in the lazy weapons chunk (228,954 B measured, the user, 2026-12-07); before: 264,448 B: the runners in third person (soldier/, katana/, duel/, ...) out of the entry, in the lazy weapons chunk (264,359 B measured, the user, 2026-12-07); before: 322,688 B: the own body in first person (body/) out of the entry, in the lazy weapons chunk (322,605 B measured, the user, 2026-12-07); before: 336,512 B: the vehicles' drawing code (rover/, craft/, vehicle/ but its aim's physics) out of the entry, in the lazy weapons chunk (336,482 B measured, the user, 2026-12-07); before: 344,448 B: the tracer's drawing code (beams, rockets, tesla, the ninja's flight, smoke and bomb fuse) out of the entry, in the lazy weapons chunk (344,418 B measured, the user, 2026-12-07); before: 355,968 B: the melee hits' and the wrecks' drawing code out of the entry, in the lazy weapons chunk (355,914 B measured, the user, 2026-12-07); before: 359,680 B: the classes' pose code out of the entry, in their lazy chunk too (359,577 B measured, 2026-12-07); before: 388,864 B: the classes' models out of the entry, in their lazy chunk (388,667 B measured, the user, 2026-12-07); before: 434,176 B; 433,152 B until the Landfall forest bound fix: sheer brushes and the canopy height shared (+1,024 B, the user, 2026-12-07); before: 433,408 B until the helper dedup took the copies of the kit's helpers out (−483 B gzip, 2026-12-07); before: 433,152 B until the refactor PR 3's data files (+256 B, the user, 2026-12-06); before: 432,640 B until the refactor PR 7's data files (+512 B, the user, 2026-12-06); before: 432,128 B until the refactor PR 6's data files (+512 B, the user, 2026-12-06); before: 431,616 B until the refactor PR 5's data files (+512 B, the user, 2026-12-06); before: 431,104 B until the refactor PR 2's data files (+512 B, the user, 2026-12-06); before: 421,888 B until the ninja armour detail pass (+9,216 B, the user, 2026-12-06); before: 420,352 B until Highline's look plumbing: lazy decor chunk and shared-chunk split (+1,536 B, the user, 2026-12-06); before: 418,048 B until the steel bow, its third-person renock, its satin steel shading, its sight and its eased draw (+2,304 B, the user, 2026-12-06); before: 417,024 B until the xeno swim animation and swim navigation (+1,024 B, the user, 2026-12-06); before: 413,696 B until Seraphfall's Hell and islets (+1,024 B, the user, 2026-12-06), then the plasma pistol detail pass and the wrist laser (the user, 2026-12-06) Remeasured after the rebase on 2026-12-30: 359,490 B, +705 B over master's 358,785 B (97b78cc79).
  // 40 KB until the bots after UT2004's (the user, 2026-11-13).
  // 44 KB until the bots that fly the orbital station's mission (the user, 2026-11-15).
  // 46 KB until the ninja's parry (the user, 2026-11-16).
  // 47 KB until the xeno's walk on a wall, its jump where it looks and its glory kill's dash (the user, 2026-11-16: 48 KB).
  // 48 KB until the bots' navigation mesh (the user, 2026-11-19: 50 KB, then 51 for CI's zlib, 2026-11-20).
  // 51 KB until the bots' fair fights and team play (the user, 2026-11-20: 52 KB).
  // 52 KB + 1024 B until the bot and vehicle simulation speed-ups and the Hunter's weapons (#338, 2026-11-20).
  // 53 KB until Landfall's map, its relief, wreck and debris (the user, 2026-11-25: 58,000 B).
  // 58,000 B until Landfall's hollow hull and the bots' pull ups through its decks (the user, 2026-11-25: 58,500 B).
  // 58,500 B until that hull rebased on the ws-free room entry (#399) and the fires' damage (#400) (the user, 2026-11-25: 58,700 B).
  // 58,950 B: Landfall's swimming (the user, 2026-11-26).
  // 59,392 B: Landfall 25 % longer, its lattice on the centre line and its blocks of granite (the user, 2026-11-26).
  // 59,520 B: the bots swimming back to shore (the user, 2026-11-26).
  // 59,776 B: the Hunter's pistol in the step and the snapshot (the user, 2026-11-26).
  // 60,800 B: the bots at the wheel of the moon's rovers (the user, 2026-11-26).
  // 60,928 B: the cloth and leather textures and a world's own tints (the user, 2026-11-27).
  // 61,184 B: the station's command room and its window (the user, 2026-11-27).
  // 62,208 B: Tranquility's rift and the bots' jumps between its islands (the user, 2026-11-27).
  // 62,464 B: the survivors' camp laid round each hearth on Landfall (the user, 2026-11-27).
  // 62,592 B: the flag's command dais in each moon hall (shared/moon.ts DAIS; the user, 2026-11-28).
  // 62,656 B: the Hunter's pistol's own damage and burst (Kit.pistol, Kit.burst; the user, 2026-11-28).
  // 63,424 B: Landfall's islets and climbing out of the water (the user, 2026-11-28).
  // 63,808 B: the power-ups on the host (the user, 2026-11-28).
  // 65,024 B: survival's waves and lairs on the host (the user, 2026-11-29).
  // 68,096 B: Landfall's buggy road for the bots (valet roads, nav) and the burnt wing piece (the user, 2026-11-30).
  // 73,100 B: the flak shotgun, approved by the user 2026-12-01.
  // 73,230 B: the bots' miss share.
  // 75,136 B: the xeno bots' climbs, ambush and flight up a wall (the user, 2026-12-02).
  // 75,776 B: the ninja's wind-up throws (PR #574).
  // 81,408 B: the bots' stairs, low openings and fewer falls (the user, 2026-12-04).
  // 130,048 B: +2,560 B for the ordered bots' sure jumps and shortest way (shared/bot/sure/,
  // shared/nav/short.ts; the user, 2026-12-22; +2,663 B, 129,731 B measured locally over 127,068 B on
  // master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10).
  // 130,560 B: +512 B for the room's vehicle slots, crews' minds and hulls of the tactics
  // (Room.slots, minds, plating, pierce, blasted; 130,150 B measured locally over 127,068 B on master
  // with the bots' part above, room left for CI's 300 B; the user agreed, 2026-12-22).
  // 140,544 B: the tactics' vehicles, the plane a last chance (140,060 B measured locally; the user, 2026-12-22).
  // 143,104 B: the same on master's trenches, with the jeep loaded as a squad is (tactics/loading.ts); 142,781 B
  // measured locally, room left for CI's 300 B (the vehicles' raise agreed by the user, 2026-12-22; 2026-12-23).
  // 143,616 B: the same on master's respawns (143,126 B measured locally, room left for CI's 300 B; the
  // vehicles' raise agreed by the user, 2026-12-22; 2026-12-23).
  // 153,344 B: his shell solid (boss/ward.ts); 152,932 B measured locally, room left for CI's 300 B; raised under 3 KB, 2026-12-25.
  // 160,000 B: the Jarl's fight, a boss with its own rules, bots and den (shared/boss/jarl/, room/boss/jarl/, bot/boss/jarl.ts,
  // shared/den/); 159,428 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-25.
  // 166,144 B: the Dreadnought's rules and bots; 165,618 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 173,568 B: Kazehime's rules and bots; 173,024 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // 174,080 B: the guard's rules and the bots' guard in the local host (2026-12-27); CI measured
  // 174,024 B, +605 B over master's 173,419 B; raised under 3 KB without asking.
  // 188,160 B: the night infiltration's rules, senses, garrison, searchlights, weak spots and fort in the
  // local host; 187,810 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-28.
  // 191,744 B: the same on the host; 191,207 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-29 (the budgets may be passed for the caves).
  // 192,256 B: the arm a rifle's round bursts off a living xenomorph (room/maim.ts); 191,798 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  // 196,864 B: the guards' halberd, their chief's special attacks and arena in the local host; 196,282 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-30.
  // 197,632 B: the sabre merged with the ninja's crossbow and the landing; 197,282 B measured locally, room left for CI's 300 B; 2026-12-31.
  // 203,008 B: the same on the host, with its bots' orders; 202,505 B measured locally, +2,115 B over master's 200,390 B (191d37c6f), room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01.
  { file: 'dist/local.js', max: 203_776 }, // the landing's wider, deeper trenches, its horns and its bots' ways out (+959 B over master); 203,464 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-02. Before, 203,008 B: 200,704 B: the guards a capital's boss sends before he fights, and the Jarl's cinematic (shared/boss/wave.ts, room/boss/); +840 B over the base's 199,550 B (de3e0ca96), 200,390 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 199,936 B: the guards' chief leads the Dictator's last wave in the palace (the user, 2026-12-31); 199,550 B measured locally, +1,785 B over master's 197,765 B (8d11c2403), room left for CI's 300 B; raised under 3 KB without asking (the user, 2026-12-10). Before, 198,144 B: the caves' chief gets away and his guards' blows throw a man off a trunk (the user, 2026-12-31); 197,765 B measured locally, room left for CI's 300 B; raised under 3 KB without asking. 196,864 B: the marine's shield before the shots (gun/shield.ts, room/shots.ts); +196 B over master's 196,434 B (652d8c97d), 196,630 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31. Before, 192,256 B: the breath under the water, its oxygen gauge and the gasp (water/breath.ts, client/water/lungs.ts, sfx/breath/); 192,258 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29. Before, 191,744 B. Before, 174,080 B. Before, 152,832 B: the Dictator's shell of stones and balls of energy, its rules and the bots' dodges (shared/boss/, room/boss/shell.ts); 152,389 B measured locally, room left for CI's 300 B; the user lifted every budget for the boss work (2026-12-19), 2026-12-25. Before, 151,296 B: the Dictator's fight reworked (room/boss/, shared/boss/, the bots' dodges); +6,842 B over master's 144,072 B, 150,914 B measured locally, room left for CI's 300 B; over 3 KB, the user lifted every budget for the boss work (2026-12-19), 2026-12-25. Before, 144,128 B: the squads' roles, no one-hit kill in tactics, the arrow's damage by draw and the bow's gauge (+338 B over master's 143,265 B, 143,603 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 140,544 B: the 10 s respawns and the camps away from the flag (+307 B over master's 139,723 B, 140,030 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 140,032 B: the landing's trenches (ground, parapets, equipment boxes and the bots' way through; +2,703 B over master's 137,020 B, 139,723 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23); before 137,472 B: the landing's rework merged with master's charged claws and the last landing changes (1.4 m barriers, guns, respawns; 137,020 B measured locally, room left for CI's 300 B; agreed by the user, about 294 KB and 137 KB, 2026-12-22); before 136,960 B: +9,400 B over master for the rework of the Landfall landing, Overlord (the field's arms, beach, cliffs, bunkers, rocks, machine guns, barge and bots; 136,468 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-22); before 130,048 B: +1,424 B over the base's 128,322 B for the landing barges' solid decks (129,746 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 128,768 B: +1,254 B over the base's 127,068 B for the landing's rules of 2026-12-22 (the same shared code, and the shells kept off the covers; 128,322 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10). 127,488 B: +2,287 B over master's 124,781 B for the landing map's dune scenery (the shared map data; 127,068 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 125,184 B: +256 B for the commanders' tactics messages (Room.tactics in room/receive.ts, Player.driven and the hero driven in room/bots.ts; +70 B over master's 124,590 B (9e48ca79), 124,660 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-21); before 124,928 B: +256 B for the snapshot per team under a fog of war (room/view.ts, Room.view, room/broadcast.ts; +188 B over master's 124,402 B (b832e07a), 124,590 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-21); before 124,672 B: +1,024 B for the tactics demo's hooks in the host's room (bot/order.ts, bot/unstick.ts, bot/height/, Room.orders; 124,329 B measured locally, room left for CI's 300 B; raised under 3 KB, 2026-12-20); before 123,648 B: +3,072 B for the bots of the Dictator's fight in the host's room (bot/boss/: the guards' posts, red's spots round him and his bunker, his duel and his rockets; the launcher's arm; +3,033 B, 123,273 B measured locally over 120,240 B on master, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss, 2026-12-20); before 120,576 B: +3,328 B for the landing's bots in the host's room (bot/assault/; +3,567 B, 120,240 B measured locally over 116,673 B on master, room left for CI's 300 B; raised over 3 KB under the main session's delegation for issue #965, 2026-12-20); before 117,248 B: the Dictator's palace in the host's room (116,673 B measured locally, room left for CI's 300 B; the user's rule of 2026-12-19: no budget limit for the boss); before 114,944 B: +768 B for the landing's shell fire in the host (114,423 B measured locally, room left for CI; raised under 3 KB, 2026-12-20); before 114,176 B: +1,024 B for the mounted guns in the host's room (113,546 B measured locally; raised under 3 KB, 2026-12-19); before 113,152 B: +4,352 B for the landing's map in the host's room (shared/beachhead/; 112,758 B measured in CI over 108,800 B; raised over 3 KB, the user's delegation for the landing project, 2026-12-19); before 108,800 B: +1,792 B for the landing's rules in the host's room (shared/assault/; +1,772 B, 108,421 B measured locally over master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 107,008 B: +1,536 B for the Dictator's fight in the host's room (shared/boss/: his phases, waves of guards drawn from the seed, his pool of health; room/boss.ts, ctf.ts, the snapshot's boss field; +1,499 B, 106,649 B measured locally over 105,150 B on master, room left for CI's 300 B; raised without asking, the user's rule of 2026-12-19: no budget limit for the boss); before 105,472 B: +768 B for the bots riding as passengers and the generated Landfall's roads in the host's room (bot/lift/, bot/ride.ts, gen/beach roads; 105,150 B measured in CI, about +550 B over master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 104,704 B: +1,536 B for the escort bots in the host's room (bot/vip/: roles round the VIP, guards' spots and legs taken with him, scouts, ambushes, defence, regroup; the route's legs; +1,577 B, 104,325 B measured locally over 102,748 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 103,168 B: +1,280 B for the escort mode in the host's room (shared/vip/: the route on the nav, the VIP's walk, downs and extraction; room/vip.ts, ctf.ts; bot/vip/; +1,241 B, 102,748 B measured locally over 101,507 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 101,888 B: +1,536 B for the assassination bots in the host's room (bot/assassination/: roles, the officer's spots, guards, regroup; +1,410 B, 101,507 B measured locally over 100,097 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 100,352 B: +512 B for the assassination mode's rules in the host's room (shared/assassination/, room/officer.ts, ctf.ts; +471 B, 100,035 B measured locally over 99,564 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 99,840 B: +768 B for the zone bots (bot/zone/, goal.ts roles; +958 B, 99,473 B measured locally over 98,515 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 99,072 B: +768 B for the zone mode's rules in the host's room (shared/zone/, ctf.ts, the snapshot byte; 98,515 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 98,304 B: +512 B for the conquest's region bonuses in the host's room (shared/perks/, kitOf()'s bonuses, the sooner respawn in gun.ts, the escort from rank 1; +251 B over master's 97,584 B measured in CI, about 97,835 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 97,792 B: +256 B for the conquest collapse the host's room bundles (state.ts collapse(); 97,584 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18); before 97,536 B: +256 B for headshots in the host's room (shared/headshot/, 2x damage on the head; 97,444 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 97,280 B:+512 B for the Landfall seam fixes in the host's physics (shut(), CABINETS; 97,032 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 96,768 B: +1,792 B for the weapon racks back outside conquest in the host's room (gun/racks.ts, the bots' rack detours, the deathmatch sidearm, beside the ranked paths; +1,717 B, 96,327 B measured locally over 94,610 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17); before 94,976 B: +1,024 B for the officer's escort in the host's room (shared/escort/, room/escort.ts, bot/follow.ts; +966 B, 94,424 B measured locally over 93,458 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 93,952 B: +256 B for the maps drawn from a seed in the host's room (mapOf()'s seed and registry, the generated routes' links in nav/build.ts, Leg.rush, localSocket()'s map; the generators stay out: the page hands the room the map it drew; +236 B, 93,494 B measured locally over 93,258 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 93,696 B: +512 B for Rules.botRoles (foes classes taken in turn by name, shared/room/bots.ts fixedRole) in the host's room (93,258 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16); before 93,184 B: +512 B for the bots' ways out of Landfall's water in the host's room (#795; +348 B, 92,617 B measured locally over 92,269 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 92,672 B: +2,560 B for survival's crawlers and zombies in the host's room (shared/survival/crawler/: their leaps, latch, rise, hitbox and bots; 92,269 B measured locally over 90,041 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13); before 90,112 B: +256 B for the pistol's fire on the press and the charged release in the host's room (89,951 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 89,856 B: +256 B for the station's once-a-match rule and Tranquility's survival variant in the host's room (89,523 B measured locally over 89,236 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-11); before 89,600 B: +512 B for the host loop's tick statistics in Room (room/tickstats.ts, Room.stats; +408 B, 89,236 B measured locally over 88,828 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 89,088 B: +256 B for the swimmer's corner grab in the host's physics (+246 B, 88,828 B measured locally over 88,582 B on master; raised under 3 KB without asking, the user's rule of 2026-12-10); before 88,832 B: +256 B for the bump in the host's physics (+233 B, 88,453 B measured locally over 88,220 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 88,576 B: +512 B for the soft player collision in the host's physics (physics/crowd.ts, the bots' way to the station's console; +116 B, 88,145 B measured locally over 88,029 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10); before 88,064 B: +704 B for the wall steps under Seraphfall's drawn walls, which the host's physics builds (88,027 B measured in CI; raised under 3 KB without asking, the user's rule of 2026-12-10); before 87,360 B: +256 B for the ninja's charged bomb throw (#693; local.js measured 136 B over 87,104 B; the user's agreement, 2026-12-10); before: 87,104 B: +64 B for Brush.fixture, no vault over a station's console (87,046 B measured in CI; the user's agreement, 2026-12-09); before: 87,040 B: +256 B for each team's bots taking one of each class and their routes by their place in the team (#690; 86,881 B measured in CI; the user's agreement, 2026-12-09); before: 86,784 B: +768 B for the vault's physics (86,715 B measured, the user's agreement, 2026-12-08); before: 86,016 B: raised 2026-12-08 for the roll out of a big drop, the host's physics and the bots' (85,815 B measured, the user's agreement); before: 85,504 B; 84,736 B until the Landfall forest bound fix: sheer brushes and the canopy height shared (+768 B, the user, 2026-12-07); before: 84,480 B until the refactor PR 7's data files (+256 B, the user, 2026-12-06); before: 83,456 B until the xeno swim animation and swim navigation (+1,024 B, the user, 2026-12-06); before: 82,432 B until the wrist laser's rounds and rocket (the user, 2026-12-06)
];

// The chunks loaded on demand (import()), by name (the file's, less its hash): each is measured
// with the chunks it imports statically that its entry has not loaded already. A chunk with no
// budget fails, and so does a budget whose chunk is no longer built.
const LAZY = {
  // The announcer's sprite, Ogg Opus then MP3 (sfx/sprites.ts).
  // 2,816 B: the FXAA and SMAA passes and SMAA's area table built at load (render/aa/; the user,
  // 2026-12-19: an anti-aliasing choice, FXAA by default); 2,499 B measured locally, rounded up to
  // the next 256 B with room left for CI's 300 B.
  aa: 2_816,
  // 5,888 B: the marks shots leave on the world (marks/, docs/GRAPHICS.md "Marks of shots": the faces'
  // index, the cutting, the shapes' shader, pale stone on Seraphfall's walls); agreed by the user,
  // 2026-12-28; 5,536 B measured locally.
  marks: 5_888,
  // The sun's light in the air (shafts/, docs/GRAPHICS.md "Light shafts"), Details' High alone;
  // the moon bases' portholes included; 3,918 B measured locally, room left for CI's 300 B; a new
  // chunk over 3 KB, agreed by the user, 2026-12-30.
  shafts: 4_352,
  // 12,288 B: the living fauna (fauna/), Landfall's gulls, crabs and butterflies: their meshes, lives and shaders, the low
  // flights along the shore and the crabs' contact shade; 11,806 B measured locally, room left for CI's 300 B; a new chunk
  // over 3 KB, agreed by the user, 2026-12-30.
  fauna: 12_288,
  // The night fort of the infiltration (fort/, docs/INFILTRATION.md), loaded in that mission alone: its
  // scenery, searchlights and weak spots, 39,916 B measured locally; the dress of the Hyoko's (21,536 B) or
  // of the Krigare's (35,147 B), the one of who holds it; and its night's sounds (sfx/night/, 4,424 B).
  // Room left for CI's 300 B; agreed by the user, 2026-12-28.
  // 40,960 B: the fort's lamps shared with the insurgent city; 40,410 B measured locally, +205 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01.
  fort: 40_960,
  // The insurgent city (docs/UPRISING.md; 2027-01-01), loaded in a match on it alone, room left for CI's 300 B:
  // its maps, in the page's bundle and in the host's (12,706 and 12,208 B measured locally), out of both entries;
  'revolt-maps': 13_056,
  // its scenery: 99,531 B while the entry held the numbers of its blocks and cars, agreed by the user; 107,952 B now that
  // they count here, though the page has them already from the chunk above;
  revolt: 108_288,
  // and its transmitters, their masts' lights and the leader's gate (client/uprising/), 5,417 B measured locally.
  relays: 5_888,
  // The caves, the conquest's first level (docs/CAVES.md), all agreed by the user, 2026-12-29 (the budgets may be passed for the caves), measured locally with room for CI's 300 B:
  // their rock, light, crystals, scenes, sounds, music and what the rock hides (80,495 B);
  // 100,352 B: the outfit of the Dictator's guards (guards/), 9,983 B of it; 90,026 B without it, already over the budget before; 100,009 B measured locally; agreed by the user, 2026-12-29 (the budgets may be passed for the caves);
  // 109,568 B: the drowned tunnel's crystals, weed, living water and caustics (caves/dive/), the guards' cinematic and its sounds; 109,031 B measured locally; agreed by the user, 2026-12-29 (the budgets may be passed for the caves);
  // 111,104 B: the evacuation ships' four legs and heavier hulls (#1221), the part of them the caves' chunk holds; +1,580 B
  // over 68ebe6878's 109,031 B, 110,611 B measured locally, room left for CI's 300 B; raised under 3 KB without asking,
  // the user's rule of 2026-12-10, 2026-12-29.
  // 161,536 B: the Dictator's guards (#1225): their model and their chief's face, the laser halberd, its moves, effects and sounds, his special attacks; 161,005 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-30.
  // 162,304 B: the rockfall that shuts the gorge behind him (sfx/caves/rockfall/) and the chief's sounds cleaned; +900 B by esbuild
  // over bd2d34fa6's 161,005 B, 161,905 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 175,104 B: the rockfall that shuts the guards' arena, its blast and sound, and the chief's own moves for his three special attacks; 173,863 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-31.
  // 161,280 B: the guards but their chief gone to a chunk of their own (guards/index.ts), -13,398 B; 160,794 B measured locally, room left for CI's 300 B, 2026-12-31.
  // 162,304 B: the third weapon by its fallen guard and the light over it (caves/dead/); +1,053 B over master's 160,794 B (97ccfd370), 161,847 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 172,032 B: the chief's escape (docs/CAVES.md "He gets away"; the user, 2026-12-31): his acting, sounds and teleport of light, and the plain's higher
  // rocks; 171,030 B measured locally, +9,183 B; agreed by the user the same day.
  // 159,488 B: the chief's head, special attacks and their sounds gone to the guards' chunk, which the palace loads too (#1225);
  // 159,061 B measured locally, room left for CI's 300 B, 2027-01-01.
  caves: 159_488,
  // 47,104 B: the Dictator's guards, drawn, posed and heard, in the caves as in the palace (guards/index.ts), out of the caves' chunk;
  // 46,725 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-31.
  // 47,872 B: the chief's escape (docs/CAVES.md "He gets away"; the user, 2026-12-31); 47,452 B measured locally, +727 B; raised under 3 KB without asking.
  // 69,376 B: the chief leads the palace's third wave (#1225): his head, his three special attacks and their sounds, from the caves' chunk;
  // 68,931 B measured locally, room left for CI's 300 B; agreed by the user, 2027-01-01.
  // 70,144 B: the halberd's currents in a chunk the Jarl's axe shares (sfx/boss/jarl/arcs.ts); +439 B, 69,646 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01.
  guards: 70_144,
  // the ships that wait at the mouth, about 15 KB of their own counted with the caves' chunk they lean on (99,504 B);
  // 119,040 B: the same guards in the chunk it leans on; 118,669 B measured locally;
  // 128,000 B: the same in the chunk it leans on; 127,634 B measured locally;
  // Since 2026-12-29 (#1221) each faction's ship is a chunk of its own (ONE_OF below): the budget counts what a caves
  // player downloads, the common part with the caves' chunk it leans on, and his faction's ship, each faction checked.
  // 135,680 B: the three redesigned faction ships with their unfolding legs (#1221); a player downloads his own
  // faction's ship only. CI reads Terran 129,487 B, Hyoko 134,045 B and Krigare 134,768 B; agreed by the user,
  // 2026-12-29.
  // 186,368 B: the same guards, in the caves' chunk it leans on; 186,051 B measured locally for the Krigare's, room left for CI's 300 B; agreed by the user with the caves', 2026-12-30.
  // 200,192 B: the same, in the caves' chunk it leans on; 198,846 B for the Krigare's, the largest, measured locally, room left for CI's 300 B; agreed by the user, 2026-12-31.
  // 186,368 B: the same, in the caves' chunk it leans on; 186,014 B for the Krigare's, the largest, measured locally, room left for CI's 300 B, 2026-12-31.
  // 187,392 B: the same, in the caves' chunk it leans on; +1,064 B, 187,078 B for the Krigare's, the largest, measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 196,864 B: the caves' chunk in it grew by the chief's escape (docs/CAVES.md "He gets away"; the user, 2026-12-31);
  // Terran 190,919 B, Hyoko 195,428 B, Krigare 196,181 B measured locally; agreed by the user the same day.
  ship: 196_864,
  // the map, in the page's bundle and in the host's (9,589 and 9,215 B);
  // 11,776 B: the gorge, the drowned tunnel and the guards' places; 11,409 B measured locally;
  // 12,544 B: the plain's rocks nobody can climb (the user, 2026-12-31); 12,107 B measured locally, +698 B; raised under 3 KB without asking.
  level: 12_544,
  // and the host's rules, scenes and minds of the brood (5,892 B).
  // 6,912 B: the wall of eggs and the landing on the host (room/caves/); 6,586 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  // 9,984 B: the guards' arena, their chief and his special attacks on the host; 9,442 B measured locally, +2,530 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30.
  // 10,496 B: the rules of the chief's escape (docs/CAVES.md "He gets away"; the user, 2026-12-31); 10,064 B measured locally, +622 B; raised under 3 KB without asking.
  host: 10_496,
  hyoko: 22_016,
  krigare: 35_584,
  night: 4_864,
  opus: 41_216,
  mp3: 98_560,
  // The players' voices, the same two ways.
  'cast-opus': 148_992,
  'cast-mp3': 365_824,
  // The threat of the chief of the Dictator's guards in the caves, the same two ways (voice/guard/play.ts), loaded with
  // the level: 5,997 B and 14,820 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-29 (the
  // budgets may be passed for the caves).
  'threat-opus': 6_400,
  // Before, 15,360 B: his voice made anew, 0.18 s longer (the user, 2026-12-30); 15,732 B measured locally, +732 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10.
  'threat-mp3': 16_128,
  // His last words as he gets away, the same two ways (voice/guard/parting.ts), loaded with the level; 5,965 B and 15,395 B measured on the sources, room left for CI's 300 B; agreed by the user, 2026-12-31.
  'parting-opus': 6_400,
  'parting-mp3': 15_872,
  // His grunts in the fight, the same two ways, loaded with the level; 4,385 B and 10,976 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-30.
  'grunts-opus': 4_864,
  'grunts-mp3': 11_520,
  // The Hunter's own taunts, the same two ways (voice/hunter-play.ts), loaded once a Hunter is in the
  // roster (24,201 B and 66,451 B measured locally, room left for CI's 300 B;
  // the user agreed about 24 KB and 67 KB, 2026-12-23).
  'hunter-opus': 24_576,
  'hunter-mp3': 66_816,
  // The character screen's tiles, pixel art (hud/lobby.ts; the user, 2026-11-26), redrawn by the
  // user at 128 px (21,282 B measured locally, room left for CI's 300 B; the user agreed about
  // 22 KB, 2026-12-29).
  'cast-art': 21_760,
  // The ships' predictive targeting (play/match.ts).
  targeting: 1_792,
  // The Dictator's fight's music (sfx/boss/dictator.ts: its three variations and two fills, and
  // the conquest's tracker that plays them), loaded on his fight's first snapshot. 2,560 B: 2,132 B
  // measured locally, rounded up to the next 256 B with room left for CI's 300 B (the user's rule
  // of 2026-12-19: no budget limit for the boss work). Back from 3,072 B once the crowd's sounds
  // left it (the user, 2026-12-19: too much parasitic noise).
  // 4,864 B: the storm's variation and its fill, his acts' and his lightning's sounds (sfx/boss/blows/;
  // the user, 2026-12-24); 4,504 B measured locally over 2,132 B before, room left for CI's 300 B;
  // raised under 3 KB without asking, the user's rule of 2026-12-10.
  // 6,656 B: his shell's sounds (sfx/boss/blows/shell/; the user, 2026-12-25); 6,313 B measured
  // locally over 4,315 B, room left for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10.
  // 6,912 B: what he shares with the Jarl's fight now apart (sfx/boss/blows/{common,hearing}.ts, organ.ts); 6,569 B
  // measured locally over 6,311 B, room left for CI's 300 B; raised under 3 KB, 2026-12-25.
  dictator: 6_912,
  // The Jarl's fight's music and sounds (sfx/boss/jarl-fight.ts, sfx/boss/jarl/), loaded in his fight alone; 6,260 B measured
  // locally, room left for CI's 300 B; decided by the main session under the user's delegation, 2026-12-25.
  // 6,912 B: what the Dreadnought's fight's sounds share with his; 6,466 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 11,520 B: his cinematic's sounds, his axe's and claws' red energy, his steel steps; 11,153 B measured locally, room left
  // for CI's 300 B; the user agreed, 2027-01-01.
  'jarl-fight': 11_520,
  // 59,136 B: the Jarl's model, his poses and his acts (client/jarl/), loaded in his fight alone; 58,677 B measured locally, room left for CI's 300 B; the user agreed to raise every
  // budget the three bosses need, 2026-12-25.
  // 59,392 B: what he shares with the Dreadnought's acts and effects; 58,879 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 59,648 B: who joins or changes class in a match built a slice a frame (render/late/,
  // shape/slices.ts); +109 B over 3d346b24e's 59,020 B, 59,129 B measured locally, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-28.
  // 61,184 B: what he shares, cut anew by the guards' chunk, +203 B; 60,719 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 61,952 B: the Jarl's cinematic on the page (client/boss/intro/); +945 B over the base's 60,688 B (de3e0ca96), 61,633 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 61,184 B.
  // 69,120 B: the Jarl in steel, his laser axe and claws on the guards' forge and light; 68,474 B measured locally over 65,261 B, room left for CI's 300 B; agreed by the user, 2027-01-01. Before, 61,952 B.
  // 71,936 B: his helmet a forged steel skull, two rows of white teeth, his plates' seams, rivets and scars; 71,572 B
  // measured locally, room left for CI's 300 B; the user agreed, 2027-01-01.
  // 74,240 B: the boss struggles in a xeno's teeth (boss/bite/); +2,253 B, 73,850 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01.
  jarl: 74_240, // 60,672 B: the first-person arms (Hunter's folded wrist laser, the xeno's forearms and run, the marine's gloves); +1,124 B over master's 59,221 B (ecd827035), 60,345 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before,
  // 6,912 B: The Dreadnought's fight's music and sounds (sfx/boss/dread*), loaded in its fight alone; 6,585 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 7,168 B: what its sounds share with Kazehime's fight's; 6,689 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  'dread-fight': 7_168,
  // 35,328 B: The Dreadnought's model, its poses and its acts (client/dread/), loaded in its fight alone; 34,969 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 35,584 B: what its acts share with Kazehime's; 35,228 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // 35,840 B: who joins or changes class in a match built a slice a frame (render/late/,
  // shape/slices.ts); +116 B over 3d346b24e's 35,305 B, 35,421 B measured locally, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-28.
  // a boss's execution in his killer's eyes (docs/WEAPON.md, glory/boss/): where it is struck and held; +189 B over master's 35,708 B, 35,897 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 35,840 B.
  // 37,120 B: the Dreadnought sends its guards and looks on (dread/acts/command.ts, boss/gaze.ts); +1,051 B over the base's 35,709 B (6d62a0db2), 36,760 B measured locally, room left for CI's 300 B (2027-01-01).
  // 37,376 B: both, its guards' order and the execution: 36,948 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 37,120 B.
  // 40,704 B: the boss struggles in a xeno's teeth (boss/bite/); +3,412 B, 40,357 B measured locally, room left for CI's 300 B; the user agreed, 2027-01-01.
  dread: 40_704,
  // 34,304 B: The Dreadnought's yard on Highline and its effects drawn there (client/yard/, client/boss/dread/), loaded in its fight alone; 33,823 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 34,560 B: what its effects share with the nave's; 34,249 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // 35,072 B: the Dreadnought's reactor dark while its guards fight (boss/dread/heat.ts); +22 B over the base's 34,542 B (de3e0ca96), 34,564 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 34,560 B.
  // a boss's execution in his killer's eyes (docs/WEAPON.md, glory/boss/): the chunks' names and shared pieces alone; +55 B over master's 34,542 B, 34,597 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 34,560 B.
  yard: 35_072,
  // 7,936 B: Kazehime's fight's music and sounds (sfx/boss/kaze*), loaded in her fight alone; 7,480 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  'kaze-fight': 7_936,
  // 37,376 B: Kazehime's model, her poses and her acts (client/kaze/), loaded in her fight alone; 36,850 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // a boss's execution in his killer's eyes (docs/WEAPON.md, glory/boss/): where she is struck and held; +229 B over master's 37,166 B, 37,395 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 37,376 B.
  // 38,400 B: Kazehime sends her guards and looks on (kaze/acts/command.ts, boss/gaze.ts); +760 B over the base's 37,162 B (6d62a0db2), 37,922 B measured locally, room left for CI's 300 B (2027-01-01).
  // 38,656 B: both, its guards' order and the execution: 38,144 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 38,400 B.
  // 41,984 B: the boss struggles in a xeno's teeth (boss/bite/); +3,380 B, 41,524 B measured locally, room left for CI's 300 B; the user agreed, 2027-01-01.
  kaze: 41_984,
  // 43,520 B: Kazehime's nave on Seraphfall and her effects drawn there (client/altar/, client/boss/kaze/), loaded in her fight alone; 43,178 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  altar: 43_520,
  // The landing's mounted-gun model (client/assault/gunpost.ts, placeholder; 2,057 B measured; 2026-12-19).
  // The landing's laser machine gun (client/assault/gunpost.ts; 6,349 B measured locally; raised +4,096 B, over 3 KB, the user's delegation for the landing project to the main session, 2026-12-19/20).
  // 6,912 B: the nests' guns on their tripod (6,606 B measured locally over 6,344 B before, room left
  // for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-22).
  // 8,448 B: the guns' aim and feel (ring sight and cheeks, round barrels, reddening muzzles, reticle,
  // muzzle flash, kick; +1,425 B over master's 6,644 B (6308d577), 8,069 B measured locally, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23).
  // 8,704 B: the bunker guns' punch (their shot played with the drawn kick, assault/report.ts, its sounds
  // banked here, harder kick; 8,601 B measured locally and on CI; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2026-12-24).
  gunpost: 8_704,
  // The landing's shell fire (client/assault/shells/; 2,605 B measured; raised under 3 KB, 2026-12-20).
  // 3,328 B: several shells at once, the oldest crater shrinking away (2,948 B measured locally over 2,663 B before, room left
  // for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-22).
  // 4,864 B: the shells in the sea round the first barges, felt and heard (assault/approach/); 4,392 B measured locally over
  // 2,948 B, room left for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-31.
  shells: 4_864,
  // The landing barges' engine loop and ramp slam (sfx/barge/, assault/barge/wake.ts; 3,095 B gzip measured; the user agreed, 2026-12-22).
  // 3,840 B: the engines by each lane's own times (3,294 B measured locally over 3,145 B before, room left
  // for CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-22).
  // 4,864 B: the first crossing longer, the hull rocked by the bursts; 4,425 B measured locally over 3,294 B, room left for
  // CI's 300 B; raised under 3 KB, the user's rule of 2026-12-10, 2026-12-31.
  wake: 4_864,
  // The landing's storm heard (sfx/storm/: rain, wind, swell, thunder), a new chunk, 3,535 B measured
  // locally; the user agreed to 3,840 B, 2026-12-31.
  // 5,632 B: the bursts beside the first barge and its hull knocked (burst.ts), +676 B over the branch's 4,653 B; 5,329 B
  // measured locally, room left for CI's 300 B; the user agreed to 5.6 KB, 2026-12-31.
  storm: 5_632,
  // The first barge's leader (voice/leader/chief.ts), a new chunk, 546 B measured locally, room left for CI's 300 B
  // (2026-12-31). His words, one sprite a player, his own faction's alone: the user agreed to 12 KB in Opus and
  // 30 KB in MP3, 2026-12-31. The takes he chose the same day are longer (7.6 to 8.7 s, from 5.8 to 7.7): 11,934, 13,795 and
  // 12,375 B in Opus, 30,012, 34,547 and 31,327 B in MP3 measured locally; raised past those by under 3 KB without asking, the
  // user's rule of 2026-12-10, room left for CI's 300 B. The Krigare's MP3 would take over 3 KB: left for the user to settle.
  chief: 1_024,
  // Who crosses with him (assault/leader/crew.ts), a new chunk, 1,468 B measured locally, room left for CI's 300 B; under
  // 3 KB, the user's rule of 2026-12-10, 2026-12-31.
  crew: 1_792,
  // His body, his poses and his gestures (assault/leader/figure.ts), a new chunk, 15,634 B measured locally; the user agreed to
  // 16 KB, 2026-12-31.
  figure: 16_384,
  'terran-leader-opus': 12_288,
  'krigare-leader-opus': 14_336,
  'hyoko-leader-opus': 12_800,
  'terran-leader-mp3': 30_720,
  // 35,072 B: his words in his mentor's clean voice, 8.69 s; 34,547 B measured locally, room left for CI's 300 B; the user agreed,
  // 2026-12-31.
  'krigare-leader-mp3': 35_072,
  'hyoko-leader-mp3': 31_744,
  // The landing's storm seen (weather/downpour.ts: rain, lightning, swell, sunbeam), a new chunk, 12,310 B measured
  // locally; the user agreed to 12.5 KB, 2026-12-31. 16,384 B: the columns of water round the first barges
  // (assault/approach/pass.ts); 15,562 B measured locally; the user agreed to 16 KB, 2026-12-31.
  // 17,408 B: the trenches' mud and its water in the storm's shader (beachhead/trench/glsl.ts): +1,269 B, 16,899 B measured
  // locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-02.
  // 18,176 B: the hill's earth and grass in the landing's GLSL (beachhead/trench/glsl.ts): +907 B, 17,806 B measured locally, room
  // left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-02; before 17,408 B.
  downpour: 18_176,
  // Tranquility's and Landfall's scenery (render/scenery/decor.ts decor()), the rounded stones that both draw
  // counted in each (the user, 2026-11-25: watch the chunks' budgets too).
  // 20,096 B: the base's bevelled kit and round lit buttons (moonbase/round.ts; the user, 2026-11-27).
  // 21,120 B: the reflections traced in the base's windows (moonbase/mirror.ts; the user, 2026-11-27).
  // 21,504 B: the hall's round control station (moonbase/console.ts; the user, 2026-11-27).
  // 23,936 B: the station's command room, its window and its computer (the user, 2026-11-27).
  // 24,192 B: the rift, its ground and walls drawn round the cracks and islands (moonscape/rift.ts; the user, 2026-11-27).
  // 30,976 B: the bases dressed: the dais, desks, statues, banners, corridors, shelves and suit (moonbase/; the user, 2026-11-28).
  // 31,360 B: the mezzanine's stairs as a steel gangway and the dais round (moonbase/gangway.ts, dais.ts; the user, 2026-11-28).
  // 31,488 B: the rille's two spires with the power-ups (the user, 2026-11-28).
  // 31,616 B: the flak shotgun, approved by the user 2026-12-01.
  // 33,792 B: the stations' button, beacons and lamps in too, in a chunk shared with Landfall's
  // (station/draw.ts; 33,697 B measured, the user, 2026-12-07).
  // 35,456 B: its GLSL and shader capabilities in too (moonscape/shader.ts, glsl.ts; 35,351 B
  // measured, the user, 2026-12-07).
  // 36,096 B: +640 B for the scenery drawn from a map's crater (moonscape reads craterOf(def), the
  // rift built by riftOf(), a generated moon's regolith tint; 35,557 B measured locally, room left
  // for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-16).
  // 36,608 B: +512 B for the generated moon's rock shelves (moonscape/rocks.ts shelf(); CI read
  // 36,168 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18).
  // 38,144 B: +1,622 B for the drawn strokes on the base's panels (moonbase/drawn.ts, the moon's own
  // copy of the shared layers, and the stroke kit drawn/ now shared with Highline's chunk; 37,785 B
  // measured locally over 36,163 B on master, room left for CI's 300 B; raised under 3 KB without
  // asking, the user's rule of 2026-12-10, 2026-12-19); before 36,608 B.
  // 38,400 B: +242 B when Landfall's drawn strokes came to share the stroke kit (drawn/stroke.ts
  // streak(), stain(); 38,024 B measured locally over 37,782 B on master, room left for CI's 300 B;
  // raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 38,144 B.
  // 39,168 B: what it shares with the tactics' open map (client/moonscape/) went to chunks of their
  // own (38,711 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2026-12-22). Before 38,400 B.
  // 41,216 B: the factions' emblems as statues and banners at the bases (client/emblem/; +2,151 B
  // over master's 38,762 B, 40,913 B measured locally, room left for CI's 300 B; raised under 3 KB
  // without asking, the user's rule of 2026-12-10, 2026-12-23). Before 39,168 B.
  // 41,728 B: what the chunk shares with Kazehime's nave; 41,216 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // 43,008 B: the sun through the bases' portholes (moonbase/sunbeams.ts); +1,159 B over ecd827035's 41,465 B, 42,624 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30.
  // 48,896 B: the craters in the moon's look, the ground without repeating squares, the base's mark on the
  // globe and the pads cut flat (moonscape/craters.ts, rims.ts, drape.ts, regolith.ts, mark.ts, pad.ts);
  // 48,412 B measured locally, room left for CI's 300 B; agreed by the user, 2027-01-02. Before 43,008 B.
  tranquility: 48_896,
  // 39,424 B: Tranquility's open tactics maps (client/moonscape/open/), loaded on them alone (38,925 B
  // measured locally; the user, 2026-12-22).
  // 40,704 B: its regolith's own shader at eye height (moonscape/open/shader.ts), 1.4 KB: 40,306 B
  // measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-23. Before 39,424 B.
  // 42,240 B: the emblems' code it shares with Tranquility's chunk (+1,639 B over master's
  // 40,295 B, 41,934 B measured locally, room left for CI's 300 B; raised under 3 KB without
  // asking, the user's rule of 2026-12-10, 2026-12-23). Before 40,704 B.
  // 42,752 B: what the chunk shares with Kazehime's nave; 42,264 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // 45,056 B: what the chunk shares with Tranquility's new craters and ground; 44,618 B measured locally
  // over 42,264 B at the last raise, room left for CI's 300 B; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2027-01-02. Before 42,752 B.
  outpost: 45_056,
  // 41,984 B: Landfall's open tactics maps (client/landfall/open/), loaded on them alone (41,621 B
  // measured locally, room left for CI's 300 B; the user, 2026-12-22).
  // 42,240 B: room for CI, which reads about 300 B above (+23 B; 41,879 B measured locally, 2026-12-23).
  // 42,496 B: +252 B, what Landfall's chunks share for the camps' emblems (42,132 B measured locally, room left
  // for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23); before 42,240 B.
  // 43,008 B: 42,513 B measured locally on the living fauna's branch, 17 B over (master's not measured beside it), room
  // left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30; before 42,496 B.
  clearing: 43_008,
  // 14,464 B: the wreck's cockpit, troop seats and canopy glass (the user, 2026-11-26).
  // 15,616 B: Landfall's headland of granite blocks and the granite's shader, out of the main bundle (the user, 2026-11-26).
  // 15,744 B: the camps' torn tents, wooden poles and battens, the steel containers (the user, 2026-11-26).
  // 16,256 B: torn metal in petals, the doors' frames, the dull steel cases (the user, 2026-11-27).
  // 19,456 B: an airliner's cabin, its seats, galleys, luggage, trim and dead captain (the user, 2026-11-27).
  // 21,888 B: a buggy for each camp, its body, pods and sand tyres (the user, 2026-11-27; armoured 2026-11-28, buggy/).
  // 22,400 B: the dead captain in the marine's body, the pilots' seats rounded (the user, 2026-11-27).
  // 22,912 B: no box left on the flight deck, and room after the moon base's decor (the user, 2026-11-27).
  // 24,960 B: palms only, ferns and red flowers, the burnt trees and their fires, the sand banked round the crates (the user, 2026-11-27).
  // 25,600 B: the palms by instance, their shader code, bark and ferns' blades (the user, 2026-11-27).
  // 26,624 B: the carpet burnt round the decks' holes, the pylons out of the cabin (the user, 2026-11-27).
  // 27,648 B: a volcano in the island's middle, scenery only (src/client/volcano/; the user, 2026-11-27).
  // 28,672 B: the camps' stretch tents, their leaning masts and guy ropes (hulk/tent.ts; the user, 2026-11-27).
  // 30,208 B: the survivors' camp in place of the escape pods (hulk/camp.ts; the user, 2026-11-27).
  // 31,232 B: the lagoon's pebbles, shells and laminaria (src/client/seabed/; the user, 2026-11-28).
  // 31,360 B: the islets behind the tail, with the armoured buggy (the user, 2026-11-28).
  // 31,488 B: the two tall islets with the power-ups on the centre line (the user, 2026-11-28).
  // 32,000 B: soot round the hull's tears, fires on the gaps' frames (the user, 2026-11-29).
  // 45,056 B: the bunker's dead man, the marine's body baked, his hair and jumpsuit (bunker/corpse.ts; the user, 2026-11-30).
  // 47,104 B: wide-footed rocks and the torn turbofan engine (the user, 2026-12-06).
  // 47,232 B: 47,215 B measured once the guns leave the entry: the kit's shape helpers they used
  // there (shape/emit.ts) now come in a chunk shared with the weapons chunk, counted here too (the
  // user, 2026-12-07).
  // 47,360 B: 47,234 B measured once Seraphfall's motes leave the entry: the shared chunks' names
  // shuffled (the user, 2026-12-07).
  // 48,768 B: its sand, sea and smoke geometry in too (landfall/shore.ts, smoke.ts; 48,693 B
  // measured, the user, 2026-12-07).
  // 51,328 B: the stations' button, screen and lamps in too, in a chunk shared with Tranquility's
  // (station/draw.ts; 51,202 B measured, the user, 2026-12-07).
  // 54,528 B: its map GLSL in too, the sea, sand, smoke, clouds and the wreck's surfaces
  // (landfall/shader.ts, glsl.ts, water.ts; 54,479 B measured, the user, 2026-12-07).
  // 54,656 B: +128 B over 54,528 B; 54,529 B measured, +1 B is a compression side effect of the code
  // it shares with the slide pose (the user's agreement, 2026-12-08).
  // 54,784 B: +128 B, the seabed refraction under the waves (landfall/water.ts; 54,706 B measured,
  // the user, 2026-12-09).
  // 55,296 B: +512 B for the pixel mode's seams in its sea and smoke (PIXEL_DEPTH, PIXEL_PLUME) and
  // the caustics' tint shared with it (landfall/water.ts, data.ts; +206 B, 54,829 B measured locally
  // over 54,623 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's
  // rule of 2026-12-10, 2026-12-15); before 54,784 B.
  // 57,088 B: +1,024 B for the ruins' mossy stone tinted by the palette (granite.ts' ruins branch)
  // and the plaza's flagstones (landfall/flagstones.ts); 56,636 B measured locally, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10 (2026-12-17).
  // Before, 56,064 B: +512 B for a forest seed's ruins (landfall/ruins.ts: bevelled granite blocks) and its
  // paths' trunks left out; 55,740 B measured locally, room left for CI's 300 B; raised under 3 KB
  // without asking, the user's rule of 2026-12-10 (2026-12-17). Before, 55,552 B: +256 B for a generated beach's palette and field (landfall/shader.ts' sea defines,
  // jungle's rocks, islets and palms, hulk's debris from WorldDef.cove; +311 B, 55,233 B measured
  // locally over 54,922 B on master, room left for CI's 300 B; raised under 3 KB without asking,
  // the user's rule of 2026-12-10, 2026-12-17); before 55,296 B.
  // 59,392 B: +2,318 B for the drawn strokes on the beach's metal and wood (landfall/drawn.ts,
  // Landfall's own copy of the shared layers, the stroke kit drawn/ now shared with it too; 58,933 B
  // measured locally over 56,615 B on master, room left for CI's 300 B; raised under 3 KB without
  // asking, the user's rule of 2026-12-10, 2026-12-19); before 57,088 B.
  // 61,696 B: +2,304 B for the buggy's rounded hull, humps, seats and boxes (src/client/buggy/; 61,308 B measured in CI,
  // about 2.1 KB over master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 59,392 B.
  // 72,192 B: +1,024 B for the Dictator's model (his armour's dark scratches in armor/data/plates.ts and the
  // skin's shader land in a chunk Landfall's counts too; +662 B measured locally; raised without asking, the
  // user's rule of 2026-12-19: no budget limit for the boss work); before 71,168 B.
  // 79,104 B: +1,217 B for what it shares with the tactics' open map (client/landfall/open/), in chunks of
  // their own now, and its shader's water level and flags of stone (78,650 B measured locally, room left
  // for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22). Before 77,824 B.
  // 95,232 B: the same on master's trenches (94,623 B measured locally, room left for CI's 300 B; raised
  // under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23).
  // 100,352 B: the factions' emblems at the camps, a banner and a statue each (landfall/crest.ts and emblem/,
  // Landfall's own copy): +5,664 B, 100,287 B measured locally with the trunks' rule (99,818 B without;
  // agreed by the user, 2026-12-23). Before 95,232 B.
  // 100,608 B: room for CI, which reads about 300 B above (100,293 B measured locally). The user agreed to the
  // raise of about 5.2 KB on 2026-12-23; the last 256 B pay for the forest fixes the user asked for.
  // 100,864 B: the defenders' banners on the landing's bunkers (beachhead/banners.ts; +217 B over master's 100,293 B, 100,510 B
  // measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23).
  // 102,144 B: the emblems and the wreck's pieces in chunks the Jarl's den (client/den/, loaded in his fight alone)
  // shares; +1,280 B, 101,799 B measured locally over 100,519 B before, room left for CI's 300 B; raised under 3 KB,
  // the user's rule of 2026-12-10, 2026-12-25.
  // 102,656 B: 102,146 B measured locally, +1 B for the first-person kick, master already 1 B over the old budget; room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-26.
  // 103,168 B: the caustics' creases shared with the caves (client/water/caustics.ts), +69 B; 102,714 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  // 105,216 B: the frigate far out at sea and the storm's hooks; 104,697 B measured locally, room left for CI's 300 B; raised
  // under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 106,240 B: the leader's hook on the barge and the hull rocked by the bursts; 105,873 B measured locally, about 3.2 KB over
  // master with the frigate; the user agreed, 2026-12-31.
  // 116,224 B: the landing's wider muddy trenches, bunkers, barbed wire and rocks, about +10 KB over master; 115,903 B
  // measured locally, room left for CI's 300 B; the user agreed, 2027-01-02.
  // 118,784 B: the trenches' own textures, mud, woven cloth and rusty sheets painted at load (beachhead/trench/): +2,540 B,
  // 118,443 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-02.
  // 120,320 B: the hill's ground, its earth and grass painted at load, short tufts (beachhead/hill/): +1,585 B, 119,907 B measured
  // locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-02; before 118,784 B.
  landfall: 120_320, // Before, 93,952 B: the trenches' dressing and equipment, +15,925 B over master's 77,450 B (93,375 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-23); before 77,824 B: +2,902 B over master for the rework of the Landfall landing, Overlord (the field's arms, beach, cliffs, bunkers, rocks, machine guns, barge and bots; 77,433 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 75,008 B: +2,753 B over master's 71,778 B for the landing map's dune scenery (landfall/turf.ts, beachhead/marram.ts, thickets, barriers; 74,531 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 71,168 B: +6,144 B for the landing's barge (client/assault/barge/; 70,722 B measured locally over 64,731 B; raised over 3 KB, the user's delegation for the landing project to the main session, 2026-12-20); before 65,024 B: +3,328 B for the landing's scenery (client/beachhead/; 64,731 B measured in CI over 61,696 B; raised over 3 KB, the user's delegation for the landing project, 2026-12-19); before 61,696 B:
  // Seraphfall's sculpture (seraph/, render/scenery/decor.ts decor()): the angel over the map's ghost brushes.
  // The user agreed to up to 45,568 B for this chunk (2026-11-30); 8,594 B as first built, 11,361 B
  // with the underwing, the curtain and the stair's collars (polish pass 2, 2026-12-01).
  // 13,444 B with round links, the collarbone, the heart and the sword (polish pass 3, 2026-12-01).
  // 14,928 B with fluted plates and their blades, the round broken ring (polish pass 4, 2026-12-01).
  // 16,937 B with the skull's face, the camps' relief, ruff and knuckles (polish pass 5, 2026-12-01).
  // 20,564 B with its materials, its stairs and its walked bones (the user, 2026-12-04: raise it as needed).
  // 24,448 B: 24,358 B measured once the guns leave the entry: the kit's shape helpers they used
  // there (shape/emit.ts, grid.ts, sweep.ts) now come in a chunk shared with the weapons chunk,
  // counted here too (the user, 2026-12-07).
  // 25,600 B: its motes in too, the embers and feathers drawn each frame (seraph-sky/motes.ts;
  // 25,498 B measured, the user, 2026-12-07).
  // 26,752 B: its GLSL in too, its sky, haze and light (seraph-sky/shader.ts, glsl.ts; 26,653 B
  // measured, the user, 2026-12-07).
  // 27,008 B: the wall steps under the drawn walls (26,797 B measured in CI; the user's rule of 2026-12-10).
  // 31,232 B: the ruins' relief blocks, arches and rubble builders (client/seraph/ruins/; 30,916 B
  // measured locally, +4,170 B over 26,746 B on master; the user's agreement, 2026-12-15).
  // 31,488 B: the ranks and the forge's super armours (+24 B, 30,936 B measured locally over 30,912 B
  // on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-16).
  // 32,512 B: the generated nave's chain strands and the cross-guard (seraph/remains.ts strands(),
  // crossguard(); +1,180 B in all, 32,116 B measured locally over 30,936 B on master, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-17). Before,
  // 32,000 B: a generated Seraphfall's scenery (seraph/remains.ts: the bodies in the void and
  // the palette's tints, the heart split out of the basin; +731 B, 31,667 B measured locally over 30,936 B on master,
  // room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10,
  // 2026-12-17). Before 31,488 B.
  // 33,792 B: +1,280 B for the generated Seraphfall's masonry terraces' drawing (seraph/ruins/pier.ts, the
  // 'terrace' piece; 33,364 B measured; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-18). Before 32,512 B.
  // 36,352 B: +2,536 B for the drawn strokes on the ruins' stone and blocks and on the iron
  // (seraph/drawn.ts and the stroke kit, drawn/stroke.ts, baked at load, and their GLSL; 35,898 B
  // measured locally over 33,362 B on master, room left for CI's 300 B; raised under 3 KB without
  // asking, the user's rule of 2026-12-10, 2026-12-19). Before 33,792 B.
  // 37,888 B: +1,548 B as what it shares with the tactics' open map (seraph/look.ts, remains.ts, chain.ts)
  // went to chunks of their own (37,462 B measured locally over 35,914 B, room left for CI's 300 B;
  // raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22). Before 36,352 B.
  // 38,400 B: room for CI, which reads about 300 B above (37,883 B measured locally, 2026-12-23).
  // 43,776 B: the factions' banners and statues at the camps, on shrines hung by chains
  // (seraph/crest/; 43,240 B measured locally, room left for CI's 300 B; the user agreed to about
  // 43,800 B, 2026-12-23). Before 38,400 B.
  // 44,800 B: what the map shares with Kazehime's nave; 44,482 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  seraphfall: 44_800,
  // 30,464 B: Seraphfall's open tactics maps (client/seraph/open/), loaded on them alone (30,118 B
  // measured locally; the user, 2026-12-22).
  // 30,976 B: its drawing kit shared with the open Tranquility, in a chunk of its own (30,492 B
  // measured locally, room left for CI's 300 B; the user's rule of 2026-12-10, 2026-12-22). Before 30,464 B.
  // 31,232 B: the katana's step in (gun/lunge.ts stepIn()) in the simulation it takes in; 30,979 B
  // read by CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-26.
  sanctuary: 31_232,
  // The classes' models (classes/classes.ts, loaded by classes/kit.ts right after the menu's first
  // picture): the ninja's, the xeno's and the Hunter's pieces built once, and the code that
  // poses them each frame (the user, 2026-12-07).
  // 81,664 B: their pose code in too (81,466 B measured, 2026-12-07); before: 52,608 B: 52,580 B as
  // first built, their pose code still in the entry (the user, 2026-12-07).
  // 83,328 B: 83,227 B measured with the rovers' kit of shapes too (rover/mesh.ts, 449 B), shared
  // with the weapons chunk and Landfall's, counted in each (2026-12-07); before: 82,944 B: 82,883 B
  // measured with the bomb's fuse (ninja/bomb/fuse.ts, 1,555 B), in a chunk it shares with the
  // weapons chunk and counted in each (2026-12-07); before: 81,792 B: 81,756 B measured once the
  // weapons chunk is split off, the shared chunks' names shuffled (2026-12-07).
  // 83,712 B: 83,589 B measured once the own body's code (body/) leaves the entry: the pieces the
  // classes share with it come in a chunk shared with the weapons chunk, counted in each (the
  // user, 2026-12-07).
  // 98,176 B: 98,097 B measured once the runners' code (soldier/) leaves the entry too, in the
  // chunks the classes share with the weapons chunk (the user, 2026-12-07).
  // 119,296 B: 119,113 B measured once the xeno's head is reshaped after a reference sculpt and
  // a drawing (dome, side tubes, near-human teeth, cheek folds; the user, 2026-12-08); before:
  // 117,760 B: 117,720 B measured once the guns leave the entry too, in the same shared chunks (the
  // user, 2026-12-07).
  // 122,880 B: the xeno's body rework and upper body (122,708 B measured; the user's agreement,
  // 2026-12-09); before:
  // +512 B for the bow draw forearm (ninja/pose.ts, view.ts; 123,092 B measured in CI; the user, 2026-12-09).
  // 123,904 B: +512 B for the bow draw limits, the eased string and the first-person cycle smoothing
  // (ninja/pose.ts, view.ts; 123,861 B measured in CI; the user, 2026-12-10); before 123,392 B:
  // 125,056 B: +1,152 B for the xeno's proportions, hands, feet and deltoids (124,946 B measured locally,
  // on top of the bow draw limits; the user, 2026-12-10, xeno proportions); before 123,904 B.
  // 125,696 B: +640 B for the xeno's abdomen (xeno/abdomen.ts: costal margin and rectus blocks; 125,426 B
  // measured in CI, under 3 KB so raised without asking, the user's rule of 2026-12-10); before 125,056 B.
  // 126,208 B: +512 B for the xeno's one-skin foot, its parted toes and hooked nails (xeno/foot.ts,
  // toe.ts; 125,962 B measured in CI over 125,426 B on master, under 3 KB so raised without asking, the
  // user's rule of 2026-12-10, 2026-12-12); before 125,696 B.
  // 126,720 B: +512 B for the xeno's smooth rectus columns (xeno/abdomen.ts, 8 steps a block;
  // 126,546 B measured in CI over 125,962 B on master, under 3 KB so raised without asking, the
  // user's rule of 2026-12-10, 2026-12-12); before 126,208 B.
  // 127,232 B: +512 B for the pistol's and rifle's reloads (third person; 126,788 B measured in CI over 126,313 B on master; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-13).
  // 128,256 B: +1,024 B for the zombie Hunter's talons (hunter/marine.ts, model.ts), the one-handed
  // knelt() and what survival's chunk poses with (`kit.poses`); 127,882 B measured locally over
  // 126,827 B on master, room left for CI's 300 B (the user, 2026-12-13: up to 133,120 B).
  // 130,560 B: +2,304 B for the plasma pistol's redesign seen in third person (gun/plasma/
  // builders; 129,964 B measured locally over 127,547 B on master, +2,417 B, room left for CI's 300 B;
  // raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 128,256 B.
  // 131,584 B: +1,024 B for the xeno's feral claw swipe (xeno/swipe/) and flat wrists (skin/data/arm.ts);
  // 131,270 B measured in CI, about 1 KB over master; raised under 3 KB without asking, the user's rule
  // of 2026-12-10, 2026-12-15); before 130,560 B.
  // 132,096 B: +512 B for the gold armour pieces (Draw.g on the soldier's and the Hunter's plates and
  // mask, split into their own pieces; 131,640 B measured locally, 56 B over the old budget, room left
  // for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19);
  // before 131,584 B.
  // 155,136 B: the Hunter's living idle on his bare head in the conquest's picture (dreadlocks hung from the scalp, looks aside, blink: hunter/{hair,regard}.ts; +4,458 B over master's 150,319 B (9cacc99b), 154,777 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-23). Before: 150,784 B: the Hunter's bare head in the conquest's character preview and his reworked neck, shoulders, arms and chest (hunter/model/; +6,877 B over master's 143,368 B (d7fdf3f8), 150,245 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-23); before 143,616 B: +5,376 B for the animation of the xenomorph's charged claws (xeno/swipe/charge/: wind-up, hold, blow and return in both views, the other arm's fold, the torso's tilt; 143,065 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-22); before 138,240 B: +256 B for the xenomorph's charged claws (gun/swing.ts, CLAW_HEAVY, bound(); +71 B on top of the strike and idle's 137,677 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 137,984 B: +768 B for the xeno's own-view strike and resting gestures (xeno/swipe/: +797 B over master's 136,880 B (544fe2c7), 137,677 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before 137,216 B: +512 B for the xeno guard hands and the melee hit-stop (136,884 B measured locally, room left for CI; raised under 3 KB without asking, the user rule of 2026-12-10, 2026-12-22); before 136,704 B: +4,096 B for the marine's combat uniform (client/fatigues/; +4,071 B, 136,149 B measured locally; agreed by the user, 2026-12-21); before 132,608 B: +512 B for the mounted guns' shared code (132,138 B measured locally; raised under 3 KB, 2026-12-19); before 132,096 B
  // 166,400 B: what the bodies share with the Jarl's, on top of the Hunter's closed helmet; 165,887 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 175,104 B: the poses of the fists' glory kill seen in first person, the kick (client/glory/); +8,917 B, 174,802 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-26.
  // 180,224 B: the xeno's glory kill in its killer's own eyes (xeno/feast/eyes/); +3,181 B over b66cf4a7's
  // 176,632 B, 179,813 B measured locally, room left for CI's 300 B; the user agreed, 2026-12-27.
  // 168,960 B: the glory kills' moves gone to a chunk of their own (kills, below), 168,386 B measured locally
  // (194,713 B with them, 2026-12-27), room left for CI's 300 B.
  // 169,216 B: who joins or changes class in a match built a slice a frame (render/late/,
  // shape/slices.ts); +519 B over 3d346b24e's 168,386 B, 168,905 B measured locally, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-28.
  // 169,984 B: what the caves' poses share with the classes; 169,485 B measured locally; agreed by the user, 2026-12-29 (the budgets may be passed for the caves).
  // 183,296 B: the ninja's repeating crossbow (model, reload and shot poses in both views); 182,996 B measured locally, room left for CI's 300 B; about +8 KB, agreed by the user, 2026-12-31.
  classes: 183_296, // 174,592 B: the first-person arms (Hunter's folded wrist laser, the xeno's forearms and run, the marine's gloves): the fitted gloves and the xeno's plated forearms; +4,204 B over master's 169,818 B (ecd827035), 174,022 B measured locally; agreed by the user, 2026-12-30. Before, 185,600 B: the fists' twist glory kill (glory/twist/), agreed by the user, 2026-12-27, in the kills' chunk since. Before, 180,224 B. Before, 175,104 B: the Hunter's belt strips laid on the posed skin of his thighs (hunter/strip.ts); +1,823 B over master's 174,802 B (dfb30371), 176,625 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-26. Before, 165,632 B: the Hunter's helmet closed round the back of his head (hunter/model/{shell,head}.ts); +659 B over master's 164,683 B, 165,342 B measured by CI; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-25. Before, 164,864 B: the ninja dressed after the archer of the Dictator's scene (+2,533 B over master's 161,938 B (0ff922647), 164,471 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-25). Before, 162,304 B: the Hunter's arms, shoulders, bare head, hung dreadlocks (hunter/{drape,hair}.ts) and knee caps; +6,375 B over master's 155,557 B, 161,932 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-25. Before, 155,648 B: the marine's shoulder bells bent (armor/bell/); +740 B over master's 154,776 B, 155,516 B measured on CI, the right bell's give included; raised under 3 KB without asking (the user's rule of 2026-12-10, 2026-12-25).
  // The weapons' and vehicles' drawing code (weapons/weapons.ts, loaded by weapons/kit.ts next to
  // the classes' chunk) (the user, 2026-12-07).
  // 138,240 B: raised 2026-12-08 for the wall-run rework and the weapon stow on every parkour move
  // (137,675 B measured, the user's agreement); before: 137,216 B: raised 2026-12-08 for the wall jump (its push-off legs, hand and camera kick,
  // 136,763 B measured, the user's agreement); before: 136,192 B: raised 2026-12-08 for the landings pass 2 (open palms, the hard landing's squat,
  // 135,698 B measured, the user's agreement); before: 135,680 B: raised 2026-12-08 for the landings of a big drop (the roll and the hard landing's
  // body and hands, 135,307 B measured, the user's agreement); before: 134,144 B: raised 2026-12-08
  // for the parkour animation clips (the jump's body and hands, 133,905 B measured, the user's
  // agreement); before: 132,608 B: the guns in too (gun/, katana/sword.ts, duel/), their racks and what combat/ reads of
  // them (132,543 B measured, the user, 2026-12-07); before: 98,432 B: the runners in third person
  // in too (soldier/, katana/, duel/, ..., 98,324 B measured, the user, 2026-12-07); before: 40,704
  // B: the own body in first person in too (body/, 40,623 B measured, the user, 2026-12-07); before:
  // 26,752 B: the vehicles in too, the rovers, the ships, their dust, headlights and chase camera
  // (26,634 B measured, 2026-12-07); before: 17,920 B: the tracer in too, its beams, rockets, tesla
  // and the ninja's flight, smoke and bomb fuse (17,900 B measured, 2026-12-07); before: 4,608 B:
  // 4,561 B as first built, the melee hits and the wrecks (the user, 2026-12-07).
  // 132,736 B: 132,599 B measured with the head's shared scale and tint layer (the user,
  // 2026-12-08); before: 132,608 B: the guns in too (see above).
  // 138,368 B: plus the parkour animations (the jump's body and hands, the roll, the wall-run; 137,643 B
  // measured, +5,632 B over master's 132,736 B, the user's agreement, 2026-12-08).
  // 138,496 B: +128 B for the slide pose and the weapon hold in the slide (body/, gait/slide.ts;
  // 138,413 B measured, the user's agreement, 2026-12-08).
  // 139,136 B: +640 B for the first-person head pivot and wrist limits (body/head.ts, wrist.ts; 139,039 B
  // measured, the user, 2026-12-08: first-person head pivot and wrist limits).
  // 140,288 B: +1,152 B for the vault's animation (gait/vault.ts, clip/vault.ts; 140,278 B measured,
  // the user's agreement, 2026-12-08).
  // 141,952 B: +1,664 B for the ledge animations (clip/ledge*.ts, gait/ledge.ts, gait/joints.ts,
  // body/ledge.ts; 141,866 B measured, the user's agreement, 2026-12-09).
  // 143,232 B: +1,280 B for gait/floor.ts floorPose (143,096 B measured, raised 2026-12-09 with the
  // user's agreement).
  // 144,128 B: the xeno's body rework and upper body in the shared chunks (144,062 B measured; the
  // user's agreement, 2026-12-09).
  // 144,640 B: +512 B for the leg fixes (kneePole, strafe step sides, wall palm; 144,555 B measured in
  // CI, the user's agreement, 2026-12-09).
  // 145,152 B: +512 B for the backpedal, crouch-walk and roll fixes (gait/land.ts tuck(), build.ts leg();
  // 144,781 B measured in CI, with room for CI noise; the user's agreement, 2026-12-09).
  // 145,664 B: +512 B for the hands' grips (soldier/carry.ts, body/wield.ts hinged(), the vault hand; 145,154 B
  // measured in CI, 2 B over 145,152 B; the user's agreement, 2026-12-09).
  // 147,712 B: +1,280 B for the Tesla gun's braided bolt, strikes, arcs and tremor (beams/tesla drawing; +1,954 B, 147,352 B measured locally over 145,398 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-12); before 146,432 B: +768 B for the wall-run ankle, hard-landing arm and hip-fire wrist fixes (146,087 B
  // measured in CI, with room for CI noise; the user's agreement, 2026-12-09).
  // 151,808 B: +4,096 B for the pistol's and rifle's reloads (body/data/pistol.ts, swap-hand.ts, reload-view.ts, third person; 151,454 B measured in CI over 147,506 B on master; the user's agreement, 2026-12-13).
  // 153,344 B: +1,536 B for survival's crawlers and zombies in the runners (a zombie's talons in
  // body/glove.ts, soldier/talons.ts, disarm.ts, the own player as his killer's mate; 152,929 B measured
  // locally over 151,602 B on master, room left for CI's 300 B; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2026-12-13); before 151,808 B.
  // 157,824 B: +4,480 B for the plasma pistol's redesign (gun/plasma/ body, flank, prism, greebles,
  // the screen housing, 200 scratches; 157,314 B measured locally over 153,218 B on master, +4,096 B,
  // room left for CI's 300 B; the user agreed, 2026-12-15); before 153,344 B.
  // 158,080 B: +256 B for the flat wrist cuff the palm starts on (body/glove.ts); 157,839 B measured in CI,
  // 15 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 157,824 B.
  // 158,464 B: +384 B for the ranks, which give each spawn its weapons in place of the racks
  // (shared/rank/, the client's kit by rank; +86 B, 158,040 B measured locally over 157,954 B on
  // master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-16); before 158,080 B.
  // 160,000 B: +1,536 B for the ranked armour's pieces on the marine, ninja and Hunter models
  // (armor/rank/; 159,719 B measured in CI over 157,888 B on master, +1,831 B; raised under 3 KB
  // without asking, the user's rule of 2026-12-10, 2026-12-17); before 158,464 B.
  // 160,256 B: +256 B for the hand's build split into body/hand-shape.ts (160,064 B measured in
  // CI, 64 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18);
  // before 160,000 B.
  // 160,768 B: +512 B for the own grip's steps (body/grip-steps.ts, body/data/steps.ts; 160,337 B
  // measured in CI, 81 B over; raised under 3 KB without asking, the user's rule of 2026-12-10,
  // 2026-12-18); before 160,256 B.
  // 161,280 B: +512 B for the held weapons' warm at load (gun/warm.ts armsSteps, soldier/hunter.ts;
  // 160,829 B measured in CI, 61 B over; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-18); before 160,768 B.
  // 162,816 B: +1,536 B for the combat helmet's redesign (armor/rank/: band, brim, ear guards, cheek
  // frame, strap by build; 162,386 B measured in CI, 430 B room; raised under 3 KB without asking,
  // the user's rule of 2026-12-10, 2026-12-19); before 161,280 B.
  // 163,072 B: +256 B for the glove's upload (#960; 162,855 B measured in CI on master's weapons chunk,
  // 39 B over; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before
  // 162,816 B.
  // 163,584 B: +512 B for the landing's shell fire (163,161 B measured locally; raised under 3 KB, 2026-12-20); before 163,072 B.
  // 164,864 B: +1,280 B for the laser gun's first-person gloves and gunner pose (164,474 B measured locally; raised under 3 KB, 2026-12-20).
  // 177,152 B: +1,024 B for the human pistol hold in third person (soldier/brace.ts and its data, the Hunter's
  // one-handed pistol, gun/held.ts aimed(); 176,947 B measured in CI; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2026-12-22); before 176,128 B: +4,352 B for the warlike idles (ready/: each class's low ready, guard and stance; 175,681 B
  // measured in CI, 171,489 B on master; the user agreed to the raise, 2026-12-21); before 171,776 B:
  // +6,912 B for the Dictator's model (dictator/: collar, mantle, belt, coat tails, beard, throne and
  // seated laugh; +6,828 B measured locally; raised without asking, the user's rule of 2026-12-19: no budget
  // limit for the boss work); before 164,864 B.
  // 178,432 B: already over its 177,152 B on master by the merged pistol hold's pieces (177,756 B measured locally on this rebase, CI reads about 300 B above a local build); this PR adds about +34 B; raised under 3 KB, 2026-12-22.
  // 183,296 B: +1,792 B for the xeno's own-view strike and guard, its claws blended each frame (body/claws.ts)
  // (+1,743 B over master's 181,171 B (544fe2c7), 182,914 B measured locally, room left for CI's 300 B;
  // raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22); before
  // 181,504 B: master's 179,712 B (xeno guard hands, 179,299 B measured locally; 181,171 B with this change, +1,872 B) plus the rocket launcher on the shoulder in
  // third person (soldier/shoulder.ts, its data and the grips and sight of gun/rocket: +1,872 B), room left for CI's
  // 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-22; before 179,712 B.
  // 183,808 B: +512 B for the Hunter's reworked body and bare head (+172 B over master's 183,140 B (d7fdf3f8),
  // 183,312 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-23); before 183,296 B.
  // 202,752 B: the Dictator's new poses (client/dictator/acts/); +15,193 B over master's 187,110 B, 202,303 B measured locally, room left for CI's 300 B; over 3 KB, the user lifted every budget for the boss work (2026-12-19), 2026-12-25.
  // 208,128 B: the Dictator's own motion in his stone shell (dictator/acts/, +4,883 B); 207,635 B measured
  // locally, room left for CI's 300 B; no size limit on the boss's work (the user, 2026-12-19), 2026-12-25.
  // 209,152 B: the ninja's outfit and the Jarl's work together; 208,611 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 209,408 B: what the chunk shares with the Dreadnought's; 208,960 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 209,920 B: the pose of a red hung in an updraft (gait/borne.ts) and what the chunk shares with Kazehime's; 209,581 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // 214,528 B: the katana's kenjutsu cuts, chained cuts, smooth trail and the execution's own keys (katana/, the user, 2026-12-26); 213,392 B measured locally, +3.8 KB over master's 209,589 B; the user agreed to the raise, 2026-12-26.
  // 218,112 B: the katana's guard, block and parry, the blocked cut's rebound and the wider own cuts (katana/{ward,own,stop}); +3,712 B over master's 214,295 B, 218,007 B measured on CI; the user agreed to the raise, 2026-12-27.
  // 219,136 B: the runners under a blade's glory kill (soldier/: the trophy in its killer's hand, the blades slid out,
  // the raw neck); 218,608 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2026-12-27.
  // 219,392 B: who joins or changes class in a match built a slice a frame (render/late/,
  // shape/slices.ts); +307 B over 3d346b24e's 218,612 B, 218,919 B measured locally, room left for
  // CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-28.
  // 219,904 B: with the night infiltration's branch merged; 219,421 B measured locally, 29 B over; raised under 3 KB without asking, 2026-12-28.
  // 220,672 B: a living xenomorph drawn without the arm burst off it (ragdoll/arm.ts, skin/gash.ts); 220,132 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  // 220,928 B: whether a runner is a guard of the Dictator's, and the helpers his outfit is posed with (guards/); 220,511 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  // 228,352 B: what the guards' halberd and poses ask of the runners' drawing; 227,843 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30.
  // 228,608 B: the soldier's files split (soldier/{huntsman,bosses,beast,brandish}.ts), +414 B; 228,149 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 243,588 B measured locally with master's split of the soldier's files (97ccfd370), 124 B under it.
  // 244,736 B: his saber lock with the sabre and the shield (gladius/motion/lock.ts); +645 B over 0c7f9b90e's 243,692 B, 244,337 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, 2026-12-31.
  // 233,984 B: the ninja's repeating crossbow (the classes chunk's share and its sounds); 233,667 B measured locally, room left for CI's 300 B; about +5 KB, +4.75 KB agreed by the user, 2026-12-31.
  // 250,368 B: the sabre merged with the ninja's crossbow and the landing; 249,910 B measured locally, room left for CI's 300 B; 2026-12-31.
  // 252,416 B: the Dictator struggles in a xeno's teeth (boss/bite/); +2,377 B, 251,914 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01.
  weapons: 252_416, // 251,136 B: the dead burn away in red (the user, 2026-12-31, soldier/ember/); 250,637 B measured locally, +1,149 B of its own, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before, 243,214 B: the marine's laser sabre and its shield drawn (+12,662 B) and their sounds (+2,817 B), 227,735 B on master (the user, 2026-12-31: 243,712 agreed). Before, 226,304 B: the laser behind the marine's shots (sfx/guns/beam.ts); 225,975 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 226,048 B: the marine's pistol and rifle and their reloads rendered (sfx/guns/); 225,414 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 222,976 B: the first-person arms (Hunter's folded wrist laser, the xeno's forearms and run, the marine's gloves); +1,851 B over master's 220,702 B (ecd827035), 222,553 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-30. Before, 220,672 B. Before, 219,904 B. Before, 219,392 B. Before, 218,624 B: with the fists' twist glory kill, 2026-12-27. Before, 218,112 B. Before, 209,920 B. 208,640 B: the chunks the weapons share with the classes, with the ninja's outfit (+192 B over master's 207,986 B (0ff922647), 208,178 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-25). Before, 187,392 B: the tracer's discs, ribbons, spun discs and crescents built without garbage (beams/geometry.ts; +813 B over master's 186,276 B (7559aa0d), 187,089 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-24). Before, 186,624 B: the bunkers' guns' zoom, braced gunner, recoil and bolts from the barrel (+2,114 B over master's 184,147 B (6308d577), 186,261 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Before: 184,576 B: the chunks the weapons share with the classes, grown by the Hunter's living idle on his bare head (+708 B over master's 183,439 B (9cacc99b), 184,147 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23). Remeasured after the rebase on 2026-12-30: 225,544 B, +2,900 B over master's 222,644 B (97b78cc79).
  // Survival's crawlers and zombies (survival/survival.ts, loaded by survival/kit.ts for that game
  // alone; the user, 2026-12-13: their own chunk, of about 13 KB). 14,336 B: 13,864 B as first built,
  // room left for CI's 300 B.
  // 14,592 B: +256 B for the zombie's rider and talons kept built (survival/crawler/rider.ts, warm.ts;
  // 14,269 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's
  // rule of 2026-12-10, 2026-12-13); before 14,336 B.
  // 15,616 B: the crawler on a scene's actor and the zombie it leaves (caves/cast/); 15,143 B measured locally; agreed by the user, 2026-12-29 (the budgets may be passed for the caves).
  // 16,640 B: the caves' feedback round; 16,194 B measured locally, about 1 KB more than before it, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  survival: 16_640,
  // Highline's look (highline/highline.ts, render/scenery/decor.ts decor()): its bevelled brushes, dressing, surfaces and their shader code,
  // loaded when a match starts on a city map. 14,746 B as first built (the user, 2026-12-06).
  // 16,128 B: its traffic in too, the cars drawn each frame (city/traffic.ts; 16,063 B measured,
  // the user, 2026-12-07).
  // 18,304 B: the skyline, the street, the parks' trees and the city's numbers in too
  // (city/skyline.ts, street.ts, data.ts, drawn.ts; 18,195 B measured, the user, 2026-12-07).
  // 18,688 B: +22 B of its imports from the shared chunks, renamed when the pixel chunk's own
  // imports split them anew (no code of its own; 18,314 B measured locally over 18,292 B on master,
  // room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10,
  // 2026-12-15); before 18,304 B.
  // 20,224 B: +1,591 B for the drawn strokes in its surfaces (src/client/drawn/: seams, rivets,
  // cracks, chips, the walls' painted band; 19,893 B measured locally over 18,302 B on master,
  // room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10,
  // 2026-12-19); before 18,688 B.
  // 20,480 B: +239 B as the stroke kit (drawn/) went to a chunk shared with Tranquility's and gained
  // arc() (20,132 B measured locally over 19,893 B on master, room left for CI's 300 B; raised under
  // 3 KB without asking, the user's rule of 2026-12-10, 2026-12-19); before 20,224 B.
  // 22,272 B: +1,355 B as its bevel (highline/bevel.ts) went to a chunk shared with the palace's
  // (21,835 B measured locally over about 20,480 B, room left for CI's 300 B; raised without asking,
  // the user's rule of 2026-12-19: no budget limit for the boss); before 20,480 B.
  // 26,112 B: +3,840 B for the dress of the open maps' town (highline/open/, highline/town.ts; 25,601 B
  // measured locally over 21,913 B on master, room left for CI's 300 B; the user agreed, 2026-12-22).
  // Before 22,272 B.
  // 32,256 B: the factions' emblems at the bases, their code and placement (highline/crest.ts; +6,018 B,
  // 25,822 -> 31,840 B measured locally; agreed by the user, 2026-12-23). Before 26,112 B.
  // 32,768 B: what the yard shares with the map; 32,337 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 33,280 B: no change of its own (client/highline/ untouched), the build's split of what it shares with the insurgent city; 32,952 B measured locally, +250 B, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01. Before 32,768 B.
  highline: 33_280,
  // The Dictator's palace's scenery (palace/, render/scenery/decor.ts decor()): the bevelled
  // brushes, the hall's columns, throne and banners, the stands and their crowd, the volcano. 8,845 B
  // as first built, room left for CI's 300 B (the user, 2026-12-19: no budget limit for the boss);
  // 9,216 B until the fortified bunker, the throne's canopy and backdrop, the round plinths, fluted
  // shafts and round cover (the shared kit's texSweep counted here; 10,739 B measured locally, room
  // left for CI's 300 B, the same rule, 2026-12-19); 11,264 B until the squat bunker and the dark
  // cover's gold bead (shape/sweep.ts tube() now in the chunk; 11,845 B measured locally, room left
  // for CI's 300 B, the same rule, 2026-12-19); 12,288 B until the crowd's motion in the vertex
  // shader (palace/crowd.ts: its GLSL and marks, the figures' arms; 13,065 B measured locally, room
  // left for CI's 300 B, the same rule, 2026-12-19).
  // 18,688 B: the Dictator's storm drawing and fight (client/boss/); +4,837 B over master's 13,406 B, 18,243 B measured locally, room left for CI's 300 B; over 3 KB, the user lifted every budget for the boss work (2026-12-19), 2026-12-25.
  // 28,160 B: the great stair (stair.ts, 19,071 B measured with it), then the Dictator's shell of
  // stones and his balls of energy as they are drawn (boss/shell/; +8,561 B, 27,632 B measured
  // locally, room left for CI's 300 B; the user lifted every budget for the boss work, 2026-12-19), 2026-12-25.
  // 28,928 B: what the palace's chunk shares with the bosses' work; 28,471 B measured locally, room left for CI's 300 B; the user agreed to raise every
  // budget the three bosses need, 2026-12-25.
  palace: 28_928,
  // The Jarl's den (client/den/), loaded in his fight alone; 25,616 B measured locally, room left for CI's 300 B; agreed
  // by the user, 2026-12-25.
  // 31,744 B: his effects drawn there (the axe in flight, the mark, the howl, what feeds him) with the den; 31,405 B measured locally, room left for CI's 300 B; the user agreed to raise every
  // budget the three bosses need, 2026-12-25.
  // 32,512 B: what its effects share with the yard's; 32,212 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25.
  // 32,768 B: what its effects share with the nave's; 32,330 B measured locally, room left for CI's 300 B; the user agreed to raise every budget the three bosses need, 2026-12-25; written 2026-12-26.
  // 39,424 B: the laser pass that blends his axe's and claws' blades (guards/laser/, jarl/blades.ts); 38,833 B measured locally over 32,551 B, room left for CI's 300 B; agreed by the user, 2027-01-01. Before, 32,768 B.
  // 35,328 B: the den in steel, lighter than its logs, hides and skulls; 34,908 B measured locally, room left for CI's 300 B, 2027-01-01.
  den: 35_328,
  // The pixel-art mode's targets and resolve (render/pixel/pixel.ts, loaded by Renderer.pixel()).
  // 768 B: 313 B as first built, rounded up with room for CI's 300 B (2026-12-15).
  // 3,072 B: its G-buffer twins' GLSL, the lines' pass (outlines, creases, the foes' team line,
  // the foliage's and the sea's exceptions) and the foes' marks (render/pixel/gbuffer.ts, edges.ts,
  // marks.ts; +2,226 B, 2,539 B measured locally over 313 B on master, room left for CI's 300 B;
  // raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 768 B.
  // 3,584 B: the light, the haze and the sky cut into bands in its twins (render/pixel/bands.ts;
  // +764 B, 3,303 B measured locally over 2,539 B on master, room left for CI's 300 B; raised under
  // 3 KB without asking, the user's rule of 2026-12-10, 2026-12-15); before 3,072 B.
  // 4,096 B: the sea's steps (PIXEL_SEA), the band's index in the G-buffer and the lines' pass
  // clean-up of a lone band's pixel (+1,053 B over master, 3,592 B measured locally over 2,539 B,
  // room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10,
  // 2026-12-15); before 3,584 B.
  // 4,352 B: the effects (render/pixel/: glows' floor, weaker stepped bloom, dithered smoke, the
  // sea's depth and caustics, the lava's glow in steps; +456 B, 4,049 B measured locally over
  // 3,593 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule
  // of 2026-12-10, 2026-12-15); before 4,096 B.
  // 4,864 B: the stable turns (render/pixel/turn.ts: the look snapped to whole art pixels, the
  // target's margin, the picture shifted by the rest; +292 B, 4,432 B measured locally over 4,140 B
  // on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-16); before 4,352 B.
  // 5,888 B: the pixel chunk after the Comic look and the Auto grain were deleted (user, 2026-12-18);
  // 5,548 B measured locally, rounded up to the next 256 B with room left for CI's 300 B.
  // 6,400 B: +512 B for the soft ambient occlusion in the lines' pass (render/pixel/edges.ts, data.ts AO_*,
  // marks.ts view rays; 6,126 B measured in CI; raised under 3 KB without asking, the user's rule of
  // 2026-12-10, 2026-12-19). Before 5,888 B.
  // 6,912 B: +332 B as the chunks shuffled when Landfall's drawn strokes came to share the stroke
  // kit (drawn/stroke.ts streak(), stain()); 6,456 B measured locally over 6,124 B on master, room
  // left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10,
  // 2026-12-19. Before 6,400 B.
  // 7,168 B: +267 B, helpers it shares with Landfall's emblems (6,823 B measured locally, room left for CI's
  // 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-23); before 6,912 B.
  // 7,680 B: the prey's contour in the ink pass; +81 B, 7,167 B measured locally, room left for CI's 300 B;
  // raised under 3 KB without asking, 2026-12-27.
  // 7,936 B: Ultra, the mode at the screen's own pixels (render/pixel/size.ts native(), the lines' pass twice as
  // fine, the moon's ground); 7,630 B measured locally over 7,150 B, room left for CI's 300 B; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2026-12-28.
  // 8,704 B: High, Medium and Low never shade more art pixels than the canvas shows, and the frames Auto times
  // (render/pixel/); +560 B over master's 7,717 B, 8,277 B measured locally, room left for CI's 300 B; raised
  // under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-29.
  pixel: 8_704,
  // The maps drawn from a seed (shared/gen/generators.ts, loaded by gen/registry.ts
  // loadGenerators() before a conquest's lesser territory; the user, 2026-12-16). 19,712 B: +4,608 B
  // 31,232 B: the generated Seraphfall (gen/seraph/: its lanes, centre and nave, bodies, palettes
  // and routes; +4,205 B, 30,697 B measured locally over 26,492 B on master, room left for CI's
  // 300 B; the user agreed, 2026-12-17). Before,
  // 27,136 B: 26,902 B measured in CI after the rebase on master (2026-12-17), over the 26,880 B the
  // user agreed to for the generated Landfall. Before, 26,880 B (2026-12-17, the user agreed to the raise): the generated Landfall (gen/beach/: its
  // sand, field, set pieces, and its forest seeds' plaza, pyramid, ruins and sight checks);
  // 26,492 B measured locally, room left for CI's 300 B. Before, 19,712 B
  // for the Tranquility generator (gen/moon/: its rille, field, cracks, craters, palettes and
  // routes); the user agreed 2026-12-16 to the Tranquility generator's cost; 19,379 B measured
  // locally, room left for CI's 300 B. Before 15,104 B: 14,647 B as first built from the client
  // (8,091 B from the local host, which shares more of it), room left for CI's 300 B.
  // 32,256 B: +1,024 B for the rock shelves (gen/moon/shelves.ts, field and routes changes); CI
  // read 31,868 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-18.
  // 33,280 B: +1,024 B for the generated Seraphfall's terraces (gen/seraph/terraces.ts, TERRACE; 32,768 B
  // measured locally with the Tranquility heights, room left for CI's 300 B; raised under 3 KB without
  // asking, the user's rule of 2026-12-10, 2026-12-18). Before 32,256 B.
  // 33,792 B: +512 B for Highline's terraces and climbing jumps (gen/highline/tiers.ts, the climb links;
  // 33,317 B measured locally, about 1.5 KB over master, room left for CI's 300 B; raised under 3 KB
  // without asking, the user's rule of 2026-12-10, 2026-12-18); before 33,280 B.
  // 35,328 B: +1,536 B for the VIP's route check (gen/index.ts routed(): the route on the nav, vip/route.ts,
  // that the conquest's uprising escort asks of each generated map; +1,708 B, 35,025 B measured locally
  // over 33,317 B on master, room left for CI's 300 B; raised under 3 KB without asking, the user's rule
  // of 2026-12-10, 2026-12-19). Before 33,792 B.
  // 36,864 B: +1,536 B for generated Landfall in the forest (gen/beach/: home clearings, flagstone
  // court, terraces, routes flag to flag; 36,459 B measured locally, under 3 KB over master, room
  // left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10,
  // 2026-12-19). Before 35,328 B.
  // 37,120 B: +256 B for the generated Tranquility's jump ramps (gen/moon/kickers.ts, rampsOf() out of
  // rift.ts; CI read 36,914 B, 50 B over the old budget; raised under 3 KB without asking, the user's
  // rule of 2026-12-10, 2026-12-21). Before 36,864 B.
  // 38,400 B: +1,280 B for the ordered bots' shortest way in the nav it carries (shared/nav/short.ts;
  // the user, 2026-12-22; +992 B, 37,916 B measured locally over 36,924 B on master, room left for CI's
  // 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10). Before 37,120 B.
  // 54,784 B: +16,384 B for the tactics' open maps (gen/open/: districts, relief, routes and motor
  // pools; 54,367 B measured locally over 36,924 B on master, room left for CI's 300 B; the user agreed,
  // 2026-12-22). Before 38,400 B.
  // 56,576 B: the tactics' open maps on master's landing rework (56,217 B measured locally; the user, 2026-12-22).
  // 59,136 B: the open Tranquility (gen/open/moon/: its craters, rilles, cover and palettes; 58,459 B
  // measured locally, room left for CI's 300 B; the user agreed to the open maps' raises, 2026-12-22).
  // Before 56,576 B.
  // 61,440 B: the open Landfall (gen/open/beach/: its bays, cenotes, rivers, cover and palettes; 60,998 B
  // measured locally, room left for CI's 300 B; the user agreed to the open maps' raises, 2026-12-22).
  // Before 59,136 B.
  // 62,208 B: the insurgent city in capture the flag, whose ways the map's shared helpers serve (+378 B over its
  // base's 61,316 B, 61,694 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the
  // user's rule of 2026-12-10, 2027-01-01).
  generators: 62_208,
  // The glory kills' moves, in their killer's eyes and as the others see them, and the xeno's own view of its kill
  // (glory/kills.ts; the user's agreement to a chunk, 2026-12-27): 54,557 B measured locally, room left for CI's
  // 300 B. Over half of its source is the arms' and the guns' code it shares with the classes and the weapons, which are
  // loaded with it: counted in each. Before 55,040 B: the fists' twist moved in from the classes (58,930 B measured
  // locally; agreed by the user, 2026-12-27).
  // 63,232 B: the fists' stomp glory kill (glory/stomp/); +3,787 B over 62b007883's 59,010 B, 62,797 B measured
  // locally, room left for CI's 300 B; the user agreed to its cost, even above 3 KB, 2026-12-27. Before, 59,392 B.
  // 69,376 B: the fists' crush glory kill (glory/crush/), its foe's grip and falling cigar; +6,238 B over
  // 479da4a25's 62,797 B, 69,035 B measured locally, room left for CI's 300 B; agreed by the user, 2026-12-28.
  // 69,888 B: the katana's and the marine's parts drawn into the sun's near map too (cascade/); +72 B over 68ebe6878's
  // 69,335 B, 69,407 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, 2026-12-29.
  // 70,144 B: what they share with the soldier's split files, +183 B; 69,662 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2026-12-31.
  // 72,704 B: the marine's executions with his sabre in one hand (glory/sabre/); +2,548 B over 0c7f9b90e's 69,662 B, 72,210 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, 2026-12-31.
  // 80,896 B: the four bosses executed in their killer's eyes with every arm, the old outside executions gone from the
  // other chunks (about 7.9 KB less there); 80,550 B measured locally, room left for CI's 300 B; the user agreed, 2027-01-01.
  // 81,152 B: the katana's dead lie on the floor, each body by its own bulk; +428 B, 80,836 B measured locally, room left for CI's 300 B; raised under 3 KB without asking, the user's rule of 2026-12-10, 2027-01-01.
  kills: 81_152,
  // The rank UI (profile/; the user, 2026-12-16), each loaded on demand. Measured locally, room
  // left for CI's 300 B: the character screen's rank panel 1,403 B, the end screen's XP summary
  // 1,091 B, the live XP bar 1,657 B.
  // 13,568 B: the class's weapons as pixel art icons on the rank panel (profile/weapons/art.ts), +11.6 KB; 13,241 B
  // measured locally, room left for CI's 300 B: the user agreed 2026-12-31.
  panel: 13_568,
  summary: 1_536,
  hud: 2_048,
  // The character screen's armour paper doll (hud/inventory/; the user, 2026-12-19): the nine
  // pixel-art icons, their slots and styles, with the shared classKey() chunk. The user agreed to
  // 3,584 B for the first icons (3,232 B, 2026-12-19). The 64 px icons the user asked for the same
  // day (one art pixel a CSS pixel, with a halved copy for short screens) measure 7,918 B locally
  // (4,696 B at 32 px), room left for CI's 300 B: the user agreed 2026-12-19.
  // 19,200 B: the icons from the user's own pictures, up to 98 px and 24 colours each (inventory/art.ts), +10 KB; 18,757 B
  // measured locally, room left for CI's 300 B: the user agreed 2026-12-31.
  slots: 19_200,
  // 3,584 B: the automatic display settings (auto/): the loading screen's measure and the levels it picks;
  // a new chunk, 3,037 B measured locally, room left for CI's 300 B; under 3 KB, the user's rule of
  // 2026-12-10, 2026-12-29.
  auto: 3_584,
};

// A chunk that loads one of several on demand, by what the player plays: its budget is held with each of them added
// to it, what they share counted once; none of them has a budget of its own.
const ONE_OF = {
  ship: ['terran-ship', 'krigare-ship', 'hyoko-ship'],
};
const CHOICES = new Set(Object.values(ONE_OF).flat());
const nameOf = chunk => basename(chunk).replace(/-[\w-]{8}\.js$/, '');

const imports = src => [
  ...src.matchAll(/from\s*["'](\.\/[^"']+)["']|import\s*["'](\.\/[^"']+)["']/g),
];
const dynamic = src => [...src.matchAll(/import\(\s*[`"'](\.\/[^`"']+)[`"']\s*\)/g)];

// A chunk plus every chunk it statically imports that is not in `seen`, concatenated. `lazy`
// gathers the chunks they load on demand.
const collect = (file, seen = new Set(), lazy = new Set()) => {
  if (seen.has(file)) {
    return '';
  }
  seen.add(file);
  const src = readFileSync(file, 'utf8');
  dynamic(src).forEach(m => lazy.add(join(dirname(file), m[1])));
  return (
    src +
    imports(src)
      .map(m => collect(join(dirname(file), m[1] ?? m[2]), seen, lazy))
      .join('')
  );
};

let failed = false;
const report = (file, raw, max) => {
  const gz = gzipSync(raw, { level: 9 }).length;
  const ok = max !== undefined && gz <= max;
  failed ||= !ok;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${file}: ${raw.length} B raw, ${gz} B gzip (${max === undefined ? 'no budget' : `budget ${max} B`})`,
  );
};
const built = new Set();
for (const { file, max } of BUDGETS) {
  const [seen, lazy] = [new Set(), new Set()];
  report(file, collect(file, seen, lazy), max);
  // A chunk loaded on demand may load others: the entry's static chunks are there already.
  for (const chunk of lazy) {
    const name = nameOf(chunk);
    if (CHOICES.has(name)) {
      continue;
    }
    built.add(name);
    const had = new Set(seen);
    const raw = collect(chunk, had, lazy);
    if (!ONE_OF[name]) {
      report(chunk, raw, LAZY[name]);
      continue;
    }
    for (const choice of ONE_OF[name]) {
      const own = [...lazy].find(c => nameOf(c) === choice);
      if (own) {
        report(`${chunk} + ${choice}`, raw + collect(own, new Set(had), lazy), LAZY[name]);
      } else {
        failed = true;
        console.log(`FAIL ${choice}: counted with ${name}, but it loads no such chunk`);
      }
    }
  }
}
for (const name of Object.keys(LAZY).filter(n => !built.has(n))) {
  failed = true;
  console.log(`FAIL ${name}: budgeted, but no entry loads such a chunk`);
}
process.exit(failed ? 1 : 0);
