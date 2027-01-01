NOW (2027-01-01): message 62 (모든 화질 요소 총동원). Shared hero materials/rooms/people DONE and live (caf0d83); ward office = model. Six agents running on worktrees wt/up-{east=yeouido,eunpyeong,west=hapjeong,ydp=ydp+sinchon,jongno=itaewon+yeonnam,yongsan=yongsan+jongno}, brief S/BRIEF3.md. Main: as each reports, look at its sheets, merge its branch up/* into vis/n, check (tsc, st2 counts, obs boxes, in-game), build, push both branches, remove the worktree. Next round: gwanghwamun, seoulstn, euljiro, gongdeok, hongdae.
# 2026-12-31 USER ORDER (message 56) round 1 DONE: 13 districts, 194 buildings, 157 facade rows merged into vis/n; deploy, then round 2: heights, GONE outlines, box checks, all districts seen in game DONE (vis/n). 내숲도서관 DONE. 용산구청 DONE. Next: other section-3 buildings with photos (당인동 발전소 공원, 창천 park block, 충정로 red-panel office), then the list below.

# 지금 순서 (2026-12-31, 66d1b2d 배포 뒤: 걸음새·내던지기·전철·헬기 모두 끝)
1. 성능 (156) 배포됨 eee3c35: 옷 재단 워커, 역 안쪽 컬링, pool.ts 묶어 그리기, farcells. 다음: 사람 층 그리기(체형×옷 칸, 그림자 포함 200~500), 먼 상자 127, 간판, GC. 사용자의 새 F3 값 기다림
2. (종로 1가 외벽 끝, 문서 155) 남은 것: 가로수 철제 덮개, 조업 주차 칸, 시장 간판, 명동 수레 옆 행인
배포는 claude/korea-gta-implementation-plan-cu0rom (= kta-245.pages.dev) 와 claude/visual-quality-perf 둘 다.

# 2026-12-31 USER'S NEW ORDER (typed): (1) walk and run motion much better, (2) subway trains can be hijacked and driven, (3) taking a car: the hero grabs the driver and throws them out (not: driver runs off by himself); same for every other vehicle, (4) helicopters, standing at sensible natural places. Do these first. Pushes go to the game branch claude/korea-gta-implementation-plan-cu0rom (+ claude/visual-quality-perf).
Parked, Jongno 1-ga facades from photos 2474916006022271 (4801,-1441), 325986303544168 (4894,-1441): (4863,-1471) dark glass curtain with silver vertical fins, glass shopfronts (now an olive wall); south: (4908,-1389) white panel punched, (4937,-1384) white ribbon with green glass, (5003,-1370) green glass with pale vertical fins, (about 5045,-1360) red-brown granite punched. Pavement there: warm grey granite slabs, no tactile strip along it, iron tree grates. Photos in ref-jn, ref-jn2, ref-jn3.

# 2026-12-31 LATEST: 149+150 done, commit 5c46a57. The USER SAID to push to the branch of kta-245.pages.dev = claude/korea-gta-implementation-plan-cu0rom (done; push finished, checked work there and to claude/visual-quality-perf, fast-forward, withdrawn.py each commit). Next: flower pots standing in the lanes at 서울역 (4290,80); walkers at (-1225,-890); 종로 by photographs; lobby glass at night; stair house climb

# 2026-12-31 vis/n: 149 done (서울로 girders and stair house, green bands and 50s, stop lines). User said push to claude/visual-quality-perf (done, keep pushing there); NOT the deployment branch. Next: walkers standing on the 한강대로 busway at 서울역; 종로 by photographs; walkers round the carts; flat white lobby glass at night; stair house climb

# 2026-12-31 vis/n: 148 done (숭례문 square, 80 mapped crossings added). push to claude/visual-quality-perf waits for the user. Next: green guide bands and stop lines at the added crossings; 서울로 stair house + steel girders; 종로 by photographs; walkers round the carts; flat white lobby glass at night

# 2026-12-31 vis/n: 147 done (서울로 7017 deck dressed, 6 facades at 서울역/숭례문). push to claude/visual-quality-perf waits for the user. Next: 숭례문 low shop row, lawn and railing, green guide bands; 서울로 stair house + steel girders; 종로 by photographs; walkers round the carts; flat white lobby glass at night

# 2026-12-31 vis/n: 146 done (명동: car-free paving, shops, police box, carts, gate). push to claude/visual-quality-perf waits for the user. Next: 숭례문/서울역 (picks sn_pick.json, ss_pick.json), 종로 by photographs; walkers round the carts; no-turn signs; box on the 세종대로 plaza; flat white lobby glass at night

# 2026-12-31 vis/n: 145 done (서울광장 beds, tower podiums). push to claude/visual-quality-perf waits for the user. Next: 명동, 숭례문/서울역, 종로 by photographs; no-turn signs; box on the 세종대로 plaza; flat white lobby glass at night

# 2026-12-31 00:10Z vis/n tip 139d2c4 (street signs, rail, 72 towers whole), backed up; push to claude/visual-quality-perf waits for the user. Next: rest of 을지로 (forecourt hedges and pines, window sheets), 신촌 density after photographs, box on the 세종대로 plaza, wall backs and roofs

# 2026-12-25 09:00Z user message 42: how the reels/sites are made; limit reset, 11 agents resumed
- bikenyc: Anmol Tukrel, three.js on WebGPU (WebGL fallback); OSM + Overture (outlines, heights, colours) + NYC Open Data (kerbs, heights, use, trees); roof colour per building read from aerial pictures; faces MakeHuman; recorded motion; Maya-1 voices; Film quality step
- Sweet Roam: three.js + meshoptimizer; OSM; Poly Haven, ambientCG, Rocketbox, CC0 Freesound recordings, ElevenLabs; small area Gahoe-dong to Gwanghwamun
- Earlyshine (DhVI0CVP0YM, 이태원): Opus 5.6 code, OSM + Overture, ~20,000 buildings, CC BY models; caption says staged screen (연출된 화면)
- rideseoul: Opus 5.6, Muse TTS, ChatGPT billboard pictures, OSM; Vite; engine NOT confirmed; its server refuses script files to our client since 08:53Z: do not work around, do not retry
- isekaiparkour (DhDLzrCh8GS): free first-person parkour browser game, no login; engine not named anywhere

- 07:00Z 사용자: 최적화·눈에 보이는 디테일 먼저, GTA 요소 맨 마지막. 목록 docs/visual-elements.md (batch/m). 영상 프레임 S/rideseoul/frames (보기만)
- 06:45Z 사용자: "뿌옇고 심심해, density가 가장 중요, 사진에 보이는 건 닥치는대로" → S/DENSITY.md, 모든 에이전트에 적용. 14 = 용산 아이파크몰
# Next rounds of work

All proposals but one survived checking, and several are merged below. There are three rounds of six tasks, and no file has two owners within a round. The order puts optimisation and roads first, then controls and chases, then realism and activities.

I read code, git and the worktrees. I built and measured nothing, so all counts come from the audit and its verifiers.

## Rules for every brief

**Start gates**
- Base every task on the working branch after the `fin/*` branches it depends on are merged. When I looked:

| State | Branches |
|---|---|
| Commits ahead of `fe0dfca` | rail-heights, road-ends, side-activities, slope-attachments, station-overlaps, street-people |
| No commits yet | core-boot, frame-cost, junctions, load-time, openings, roadblocks |

- Recount each "before" number on the merged base. road-ends already changes the tiles.
- Line numbers below are for `fe0dfca`.

**Shared files**
- `web/src/main.ts` has one owner per round, named below. Every other task puts its logic in its own files and returns the exact `main.ts` lines as a **wiring note**, which the main session applies at merge.
- `crates/kta-core/src/lib.rs` and `crates/kta-wasm/src/lib.rs` follow the same rule. A non-owner writes a new module with its own `impl` block, and its wiring note is the `mod x;` line.
- Nobody commits `web/src/wasm`, `docs/implementation-plan.md` or `CLAUDE.md`. The main session rebuilds wasm once per merge and writes the docs from the reports.

**Constraints**
- Ultra is never lowered.
- An optimisation keeps the same picture, or states and measures its rounding difference.
- Brands are fictional, and assets are CC0, MIT or open. Nothing non-commercial.
- Every new object has its own texture.
- Look at 10 or more real photographs before building something new. View them only and never commit them.
- Label estimates as estimates.
- Shader loops use no `texture()`, `dFdx` or `fwidth`.
- Run one browser at a time.

**Common checks**
- `npx tsc --noEmit`, `cargo test -q -p kta-core` if the core changed, and `npm run build`.
- There is no GPU here. Report counts and image comparisons, never frame times as if they came from a real card.

---

## Round 1: roads, full-screen cost, hitches, controls

### 1A. Traffic lanes joined by road topology (L, highest priority)

**Goal:** cars never vanish in view, use tunnels, keep to the right lane, run at road speed and ignore other levels.

**Evidence** (`web/src/render/traffic.ts`)
- `trim()` (297) returns null for short roads. `buildLanes` (330) links lanes by a 30 m proximity search, and `advance()` calls `spawn()` when `next` is empty, so the car teleports.
- 412 of 3,615 car roads have no lane. Of 1,255 dead ends, 757 have a legal road at the same node. 713 links jump more than 3 m in height.
- 58 car tunnels joined at both ends carry no traffic.
- `vmax` is 11.5 m/s for every primary road (349). Every lane end brakes over its last 18 m (874), including 357 of 664 expressway ends that are plain two-road joints.
- The gap test (796-843) and `setSignals` (524-553) compare x and z only. 55 lanes more than 3 m off grade hold a signal.
- The next lane is picked at random (about 923). 1,350 of 3,394 left links leave from the kerb lane.

**Approach**, as separate commits in this order. No core change is needed: `minimap_roads`, `lane_plan`, `road_ext`, `road_levels` and `tunnels` are all exported.
1. **Topology.**
   - Build nodes from shared vertices and contract stubs too short for a lane.
   - Cut lanes only where three or more roads meet. Keep the proximity search only inside a junction cluster.
   - Reject links whose heights differ by more than 1.5 m.
   - Add tunnels only where both ends join drivable streets. Their profiles sit in `road_levels` at road count + tunnel index. Give them low spawn weight, because only 72 cars exist.
   - At a real map edge, retire the car only when it is out of view.
2. **Levels.**
   - Store a height per lane vertex, interpolated on joining curves, and set the car's `y` from it. `liftCars` must stop overwriting it.
   - Require |dy| under 2.5 m for cars, player, obstacles and crowd.
   - Require |dy| under 2 m in `setSignals`, `setBusStops`, `setKerbStops` and street-people's `setCrossings`.
3. **Lane matching.**
   - Straight keeps its lane index. Left goes innermost to innermost, right goes kerb to kerb.
   - Choose the turn on entering the lane, weighted by road class.
4. **Speed.**
   - Take curve speed from the radius, with no slowdown at plain joints.
   - Check `ext::RAMP` before `ext::MOTORROAD`, because ramps carry both flags.
   - Grow the look-ahead and both 40 m pre-filters with speed and `brakeK`.
   - Leave `MAX_MOVING` alone. Document class speeds as estimates.

**Owns:** `web/src/render/traffic.ts`, `web/src/render/overpass.ts` (`liftCars` only), `web/src/sim/nav.ts`, `web/src/sim/taxi.ts`, new `tools/checks/lanes.mjs`.
**Wiring:** the new `buildLanes` arguments (main.ts:442) and the player's height in `traffic.update` (3180).
**Gate:** street-people, road-ends, junctions, roadblocks, side-activities.

**Checks** (Node, real `Traffic` class)
- Dead ends with a legal continuation: 0. Links jumping more than 3 m: 0.
- Raised lanes holding a street signal: 0.
- Left links from the kerb lane and right links from the innermost lane, on approaches with two or more lanes: 0.
- 2 min at Seoul Station, Jongno and Hongdae: no teleport in view.
- Expressway mean at (1100, 2100) without signals: at least 60 km/h, with no overlapping cars in 5 min.
- `nav.mjs` and the taxi routes still work.

### 1B. The player on decks, in cuttings, and dying aboard a train (M)

**Goal:** camera, exit and respawn use the level the player is really on.

**Evidence**
- `play.ts:2021` raises only the car. `vehicle_deck` (wasm lib.rs:698, core 442) never writes the player's height, so `state[1]` eases to street level and the camera aims about 6.5 m below the car.
- `finishExit` (about play.ts:1580) calls `game.spawn`, which drops the player to the street.
- `camera_clear` (core lib.rs:1060) tests street walls even on a deck.
- `endScreen` (play.ts:2596-2641) respawns the player, but `ride.inside` stays true, so `ride.clamp` pulls them back into the carriage.

**Approach**
- Add `set_level(y, on)` rather than a side effect in `vehicle_deck`, and keep `World::vehicle_deck` pure.
- Add `spawn_level(x, z, y)`. Plain `spawn()` must clear `on_level`.
- Make `camera_clear` use `levels.grid(y)` when on a level.
- Use `spawn_level` for exits when the car is off street height and not `c.under`. Check seat, throw and door heights.
- Add public `Ride.abandon()` that reuses `leave()`'s clean-up without the alight cue. Choose the hospital or police station from the train's real position.
- Preparatory work for round 2, same behaviour:
  - Fix the wrong "X 기폭" texts (play.ts:432 and 1121). The key is G.
  - Export `engineHealth()` from the formula in `stepFire`.
  - Split a pure `nearestRide()` out of `use()`, with a cheap |dx|, |dz| reject.

**Owns:** both `lib.rs` files, `web/src/play/play.ts`, `web/src/play/tumble.ts`, `web/src/sim/metro.ts`, new `crates/kta-core/examples/deckdrive.rs`.
**Wiring:** the `abandon` dependency.
**Gate:** road-ends, rail-heights, side-activities, core-boot.

**Checks**
- `deckdrive`: while driving, the player's height is within 0.1 m of the deck at every step. After `spawn_level` and 60 steps they are still on it. Repeat in a cutting.
- `drivecheck`, `rampwalk` and `stairwalk` match the merged base.
- Light map: player, car and camera heights agree on a ramp. Death aboard, standing or seated, ends within 60 m of the hospital.

### 1C. Shader height tests, and a sharper High and Basic (M)

**Goal:** wet streets reflect again, headlights work in underpasses, and lowering the scale really makes the frame cheaper.

**Evidence**
- `post.ts:311` reflects only where `wp.y < 0.3`, but post runs in the land-bent world. 91.5 % of carriageway length has land above 0.25 m, so the reflection never starts there.
- `lampgrid.ts:47` and `102` and `headbeams.ts:46` return 0 below -1.5 m, so nothing lights the 16.9 km of sunk road and the tunnels.
- High has no TAA, so the composite draws straight to the canvas at full size. FXAA, reflections and fog cost the same at 0.6 scale, and the picture is only stretched.

**Approach**, one commit each
1. **Reflections.** Read the terrain texture from `TERRAIN_U` (terrain.ts:144) with `texelFetch` and test |wp.y - T| < 0.3 with an upward normal. Use the terrain normal. Switch reflections off underground, on trains and indoors, and skip near-zero strength early. Leave the fog height for a separate commit, since it changes dry hill views.
2. **Night light.** Replace the -1.5 m cut with a vertical distance to each lamp and a "player is in a station" flag for beams. Station frames must not change. First confirm whether `wp` there is local or bent.
3. **Upscale.** When scale is below 1 and TAA is off, composite at scene size, then run one FSR 1 style edge-aware upscale with sharpening (MIT; use the 12-tap form). Serve High, and Basic if it is cheap enough. Keep Low as it is. Set a scale threshold where it pays off. Keep the scale 1 path bit-identical. Dither and lens drops run after the upscale. Warm up both programs.

**Owns:** `web/src/render/post.ts`, `lampgrid.ts`, `headbeams.ts`, `docs/licenses.md`.
**Wiring:** the under, inside and riding flags beside main.ts:3335.
**Gate:** frame-cost.

**Checks**
- Share of road centre points accepted by the reflection test: about 8 % before, near 100 % after.
- Rain at 21:00 matches the `?flat` view. Clear weather at land height 0 is pixel-identical.
- A tunnel at night is lit, and three station frames are unchanged.
- At `scale=0.6`, six fixed views beat the bilinear picture on PSNR against scale 1. The scale 1 checksum is unchanged.
- Report the extra rain cost honestly.

### 1D. Streaming hitches: photo uploads, street furniture, far shadow (M)

**Goal:** no single frame carries a huge upload or a full rescan.

**Evidence**
- `textures.ts` `upgradeTextures()` calls `initTexture` on a whole array. The wall albedo is 48 MB in one frame of play, on High and Ultra. `signs.ts` already fixed this fault with `addLayerUpdate`.
- `models.ts:209` `flush()` walks every item once per dirty model, then culls all of them at once, bypassing the three-per-frame limit. `cull()` (244) filters repeatedly and uploads the whole oversized buffer.
- `cellcull.ts` turns every cell on whenever the far shadow redraws. By day the sun's turn triggers that about every 1.6 s.

**Approach**
- Upload one layer per frame, about 5.3 MB. Release the mip data only after the last layer, then swap. Keep the whole-array path for the uncompressed fallback. Spread the merge copy by layer.
- In `models.ts`, sort items in one pass. `flush()` marks models for recull under the per-frame limit, except at start and teleport. Upload with `addUpdateRange`. Replace the per-instance bounding sphere with cell bounds. Go to typed-array cells only if p99 stays above about 1 ms.
- Give `cellcull` the far frustum as an extra test. Keep "all on" for the spot light. Measure the remaining spike and report it, but do not build strip rendering yet.

**Owns:** `web/src/render/textures.ts`, `signs.ts`, `ktx2.ts`, `models.ts`, `cellcull.ts`, `farshadow.ts`.
**Gate:** slope-attachments, load-time, frame-cost.

**Checks**
- With `?hdnow`: at most about 6 MB uploaded per frame, the same total, and matching texel readback.
- Node: old and new `ModelLayer` give equal sorted matrices along a 2 km path. Report time and bytes per step.
- `__kta.walk.check().bad` is empty, and the finished far half is texel-identical.

### 1E. Controls, sound and resume that do not lose the session (M, many small fixes)

**Goal:** no accidental tab close, a proper pause, silence when hidden, and the right place after a reload.

**Evidence**
- Roll is `ControlLeft` (settings.ts:219), and Ctrl also dives (main.ts:2811, swim.ts:290) while W is held, so Ctrl+W closes the tab.
- There is no `pointerlockchange` handler. Panels exit the lock at main.ts:627, 733, 947, 1003 and 1361, and nothing relocks it.
- The `visibilitychange` handlers (main.ts:1355 and 3436) never touch sound, so loops hold their last volume.
- `muted` is not saved, and no setting drives the `sfx` gain.
- The save's quiet test (main.ts:1327) accepts the off-map train room at (9060, 9000) and rooftops. Load (main.ts:196) rejects anything beyond 8,000 m, which includes 23 real tiles around Gupabal.
- `kta.ctxLost` (glcontext.ts:109-114, settings.ts:377-396) overrides a later explicit choice of Ultra.

**Approach**
- **Keys.** Move the default roll and dive key to X. Keep the internal action code, and swap if a saved bind already uses X. Prompt before unload only while Ctrl is held or was just pressed, and never on the game's own reloads, including glcontext.ts:80 and 133.
- **Pointer lock.** Add one `Input.release()` that marks the game's own exits. An unexpected loss opens settings. After a script exit try to relock, otherwise show a "click the screen" chip. Closing settings with Esc cannot relock, so rely on the resume click or the chip.
- **Sound.** Suspend from one set of reasons (hidden, settings open). Pause the radio too. Save mute. Add an effects slider with a preview. Give `Voice` its own gain first, because speech currently runs through `sfx`.
- **Resume.** One pure function chooses the safe position. Exclude `ride.inside` and river or track modes. Use the same spot on a quality reload. Test against the loaded tile boxes, and reject the off-map rooms explicitly. After `Facilities` exists, run `safeSpot` on load, which also repairs old saves.
- **Context loss.** Applying anything in the settings panel clears the note, losses age by timestamp, and one line explains a lowered tier. Keep the automatic step down.

**Owns:** `web/src/main.ts`, `platform/input.ts`, `platform/glcontext.ts`, `settings.ts`, `hud/settingsPanel.ts`, `save.ts`, `audio/audio.ts`, `play/swim.ts`, `style.css`, new `web/src/resume.ts`.
**Gate:** side-activities, load-time, street-people.

**Checks**
- Node: no default key is Ctrl, Alt or Meta. Resume table: train gives the last street spot; (9060, 9000) is rejected; (-590, -8802) is accepted. The suspend-reason table and the tier decision pass.
- Light map: an outside lock loss opens settings. A hidden page suspends sound and stays suspended with settings open. A rooftop save reloads outside a footprint.
- State that a real Esc press needs one manual check in Chrome.

### 1F. Depth-first walls: measure, then build only if it pays (M)

**Goal:** find out whether hidden wall pixels are a real cost, and remove them if so.

**Evidence**
- `docs/implementation-plan.md` (66) records 2.32 shaded fragments per pixel on Ultra. Sorting cannot help, because walls are merged.
- The facade shader is the heaviest one and contains `discard`.
- `measureOverdraw` is at `web/src/render/budget.ts:39`.

**Approach**
1. Extend `measureOverdraw` to count hidden facade and ground fragments separately at five street spots. **Stop and report if walls and ground waste less than about 0.5 fragments per pixel.**
2. Otherwise add a pre-pass for buildings only: meshes sharing the geometry, early `renderOrder`, no colour writes, position-only.
   - Match every facade discard, the terrain warp and the pad.
   - Mark `gl_Position` invariant in both programs.
   - Do not call `renderer.render` twice.
   - Run it only when the GPU is the limit.

**Owns:** `web/src/render/budget.ts`, `web/src/render/world.ts`, new `web/src/render/depthfirst.ts`.
**Wiring:** the switch.
**Gate:** openings, frame-cost.

**Checks**
- Zero differing pixels with jitter frozen.
- Keep it only if shaded fragments fall by at least 30 %. Report added draws and triangles.

---

## Round 2: road paint, drivers, police, on-screen help

### 2A. One stop line, and paint that gets wet and snowy (M)

**Goal:** crossings look right up close in any weather.

**Evidence**
- `props.rs` (about 1902) places 1,082 stop lines drawn by `signals.ts:327`. `lanes.rs:311` and `427` paint 2,899 more without looking at crosswalks. 528 lie on a zebra, and 546 have a second line within 12 m.
- The crosswalk and tactile materials in `props.ts` and the one in `lanemarks.ts` read no `SURFACE` uniforms, while `surfacedecals.ts:206-208` shows how.

**Approach**
- Pass crosswalks to `lanes::road_marks`, as is done for `guide::cell`, and end each approach 1.5 m before its zebra. Handle unsignalled zebras too. Arrows, the solid stretch and the guide lines move with the line.
- Hide the `signals.ts` lines only inside the 2 x 2 decal cells, as `uLaneMk` does, so distant ones remain. Keep Jongno's red band tied to the new line.
- Export the stop distance per approach for 2B.
- Put wetness and an approximate snow fade in one snippet in `surface.ts`. Carriageway cover is thin, so expect full cover only in heavy snow. Add tyre-worn tone per crossing.
- Bump cache keys and add no program.

**Owns:** `lanes.rs`, `guide.rs`, `props.rs`, both `lib.rs` files, `web/src/render/signals.ts`, `lanemarks.ts`, `guidelines.ts`, `props.ts`, `surface.ts`.
**Gate:** 1A, 1B, junctions, street-people.

**Checks**
- Stop lines on a zebra: 0. Double lines within 12 m: 0. Exactly one per signalled approach.
- `lanes_svg` at (-1961, -2134), (-1943, -2145) and (-1714, -1892).
- Snow and rain pairs at one junction, with the program count unchanged.

### 2B. Drivers with sense: pass obstacles, change lanes, signal, honk, fear (L)

**Goal:** streets stop jamming, and traffic becomes readable.

**Evidence** (`traffic.ts`, before 1A)
- `stuck` counts only behind another traffic car (about 880). A car behind a wreck or the player waits for ever, and those behind it ghost through after 6 s.
- There is no lane change, horn or reaction to gunfire, and no indicator or brake light state in `traffic.ts`, `cars.ts` or `carlights.ts`.

**Approach**, in stages
1. Build a table of neighbour and oncoming lanes at load. Pass a stopped obstacle with a lateral offset when it is clear of walls, parked cars, busways and parapets. The offset returns to zero before a junction. No passing at a red light, in a queue or for people on a zebra. Then remove ghosting.
2. Change lanes over 3-4 s when the chosen turn needs it, never in the last solid stretch.
3. Add one float attribute for lamp state to the lights part, and edit the existing shaders. Meshes without it read 0. Brake lamps show by day. Check that procedural cars have amber parts before promising indicators.
4. Add positional horns, at most two voices.
5. On shots within 45 m, drivers speed off, turn away or abandon the car.

**Owns:** `web/src/render/traffic.ts`, `cars.ts`, `carlights.ts`, `web/src/sim/taxi.ts`, new `web/src/sim/drivers.ts`, new `web/src/audio/horns.ts`.
**Contract:** `traffic.scare(x, z, r)` for 2C and 2D to call.
**Gate:** 1A.

**Checks**
- Node: an obstacle in a lane for 5 min. Report cars passed per minute and longest wait. Ghosts are 0, and boxes never overlap while passing.
- Every turn matches its lane arrow, and the indicator is on at least 30 m before.
- Update time is within 10 % at 72 cars.

### 2C. Police that can lose you, and that drive the roads (L)

**Goal:** breaking line of sight matters, and chases use the streets and levels.

**Evidence** (`play.ts`)
- `lastSeen` follows the player's true position every frame (2181-2184), and `seen` feeds only the star timer (2222-2229).
- `policeAI` (1935-1972) steers straight at the player.
- Arrest is 2D only (2230, 2234).
- `spawnPolice` (1917-1933) scans the whole city and may appear in view.

**Approach**, in this order
1. **Search state.** Work out sightings (range, `camera_clear`, height) before choosing the target. Officers' foot targets and the helicopter circle use the last seen point. States are pursuit, search and gone, with one table of ranges. A changed car or outfit shortens recognition. Reuse `play.sighted` and `loseHeat` from side-activities.
2. **Levels and spawning.** Move police with `vehicle_deck`, not just `level_y`. Require |dy| under 2.5 m for arrest and ramming. Spawn through `Traffic.ringAt`, only out of view.
3. **Routing.** Follow the lane graph, refreshed about every 1.5 s, and steer directly only within 25 m with a clear line. Leave roadblocks for later.

**Owns:** `web/src/play/play.ts`, new `web/src/play/pursuit.ts`, `web/src/play/clothes.ts`.
**Contract for 2D:** `play.pursuit()` returns `{state, units: [{x, z, yaw, kind, sees}], centre, radius, progress}` with progress 0-1. It lists only units in the chase.
**Gate:** 1A, 1B, side-activities.

**Checks**
- Stubbed sight: the target stays at the last sighting while the player moves 80 m.
- 100 hides against 100 runs in the open give clearly different escape rates.
- 200 chases: share within 15 m after 40 s and seconds stuck, before and after.
- A police car under a deck or roof never arrests. No spawn is visible.

### 2D. On-screen help: messages, prompts, speed, chase map (M)

**Goal:** the player knows what the keys do here, how fast they are going and whether hiding works.

**Evidence**
- `Hud.toast` is one element that every call overwrites, and it cannot wrap.
- `shopPanel.ts:13` and `worldmap.ts:225` name wrong keys, and M opens the bag over an open map.
- `main.ts:3205` overwrites the view with `chaseYaw` every frame, and no speed is shown.
- `drawMinimap` draws no police.

**Approach**
- **First:** the text and map fixes. Use `keyLabel(action)` everywhere a key is named.
- **Queue:** alerts at once, tasks in a stack of up to three, chatter replaces only chatter. Tag the noisy callers, merge repeats and wrap.
- **Prompt:** one line on the 100 ms tick from `nearestRide()` and the existing near states, at most two actions. Hide it when `.bm-help` or the gate charger prompt shows.
- **Driving:** hold the view for about 1.2 s after a look of more than 2-3 degrees and while aiming, relative to the car's heading. Show km/h, plus an engine mark from `engineHealth()`. No mark for bicycles or boats.
- **Chase map:** draw `play.pursuit()` markers clamped to the rim, the search circle and progress by the stars. No sight cones, because police sight has no facing. Hide units on another level when underground.

**Owns:** `web/src/main.ts`, `hud/hud.ts`, `hud/shopPanel.ts`, `hud/worldmap.ts`, `play/handling.ts`, `platform/input.ts`, `settings.ts`, `play/sit.ts`, `style.css`.
**Gate:** 1B, 1E. Stub `pursuit()` until 2C merges.

**Checks**
- Queue as a pure class: an alert survives chatter 100 ms later.
- With no mouse input the yaw trace is bit-identical to today.
- 13.9 m/s reads 50. With no stars the minimap pixels are unchanged.
- Rebinding a key changes the prompt.

### 2E. Cheaper Ultra passes with the same samples (M)

**Goal:** fewer texture reads and less maths on every Ultra frame.

**Evidence** (`post-ultra.ts`)
- `aoBlurDepthFs` reads 16 AO and 16 depth texels per pixel.
- `taaFs` reads 9 colours and 9 depths, while the composite's alpha is a constant 1.
- `viewPos` does a full matrix multiply per tap, `volLight` multiplies in each of 16 steps, and `lampHaze` does two `atan` for each of 24 lamps.

**Approach**
- Pack view depth into the AO target (RGBA8) and into `ldr.a`, behind a define used only for that target. The canvas still needs alpha 1.
- Use the closed-form `viewPos` in both AO shaders, step the haze coordinates, and use one `atan2` per lamp.
- Leave reflections and the canvas depth buffer alone, because `__kta.shot` needs that buffer.
- If 1D still measured a large far-shadow spike, redraw the far half in strips. Lay the map out 2 x 2, since 12,288 px exceeds some limits. Recompute the near-to-far matrix every frame.

**Owns:** `web/src/render/post-ultra.ts`, `post.ts`, `ultramat.ts`, `farshadow.ts`, `cellcull.ts`.
**Gate:** 1C, 1D.

**Checks**
- Texture reads: blur 16, TAA loop 9 + 1.
- Still scene after 32 frames: PSNR above 50 dB. Also compare a moving camera.
- 1e6 random inputs confirm the closed forms.
- Total bytes per frame fall, not only fetches.
- Do not claim a gain for office laptops: High runs neither GTAO nor the volumetric march.

### 2F. Sharp vertical blade signs (M)

**Goal:** readable blade signs in Hongdae, Sinchon and Jongno.

**Evidence**
- All 6,089 `vflex` labels in `web/public/data/seoul.signs.json` are 16 px wide for 0.72 m.
- `withBlades` (signs.ts:233-290) adds them beside 62 % of eligible upper panels.

**Approach**
- Bake 300-500 labels at 64-96 px with `tools/signgen` into one extra array texture, fetched after the first screen on High and Ultra.
- Make `withBlades` choose only from them. Map-placed signs keep the old atlas for now.
- Use `textureGrad` for both arrays and add no program. Names stay fictional.
- State that the names on added blades will change.

**Owns:** `tools/signgen/*`, `web/src/render/signs.ts`, `web/public/data/seoul.signs.json`, new `web/public/textures/blades/*`.
**Gate:** slope-attachments, 1D.

**Checks**
- Median at least 88 px per metre, against 22 now.
- Old and new contact sheet of 40 labels. Ultra street shot at 21:00 from 6 m.
- Draw calls and programs unchanged. `check-sizes.mjs` passes, and the extra GPU bytes are reported.

---

## Round 3: junction rules, signs, bridges, night, stakes

### 3A. Signal phases without head-on conflict (L)

**Goal:** no two crossing movements are green together.

**Evidence**
- `signals.ts:12-17` and `30-34` run one 60 s two-phase cycle, with opposing green and left arrow together.
- At 108 of 209 sites a left turner faces released oncoming traffic.

**Approach**
- The core computes one phase table per site, and `signals.ts`, traffic and `crossing.rs` all read it. Drive lamp roles 2 and 3 separately.
- Cars enter only if the exit lane has room. Right turns on red stop first and yield.
- Label cycle lengths as estimates. No yellow box, because there is no photograph evidence.

**Owns:** `crates/kta-core/src/crossing.rs`, new `crates/kta-core/src/phases.rs`, new `crates/kta-wasm/src/phases.rs`, `web/src/render/signals.ts`, `web/src/render/traffic.ts`, `web/src/sim/crossings.ts`. Read `props.rs`, do not edit it.
**Gate:** 1A, 2A, 2B.

**Checks**
- Conflicting sites: 0. `crosscheck` passes.
- 10 min at five busy sites: no car stands in the box for more than 5 s. Measure throughput and ghosting before and after.

### 3B. School zones, kerb gratings and the first road signs (M to L)

**Goal:** use the finished marks module, then add street-name plates and speed limits.

**Evidence**
- `crates/kta-core/src/marks.rs` is complete, and `marks_cell` is exported (wasm lib.rs:192), but nothing in `web/src` calls it and `roadmarks.ts` never existed.
- No road sign exists in the client or the core. The tiles hold 2,756 road names.

**Approach**
- **Marks.**
  - Drop what is already drawn: SLOW, manholes, drains and stop lines, per road class.
  - Skip or lift raised roads. Cut red surfacing into pieces of about 4 m so it follows slopes.
  - Reuse the lane-mark atlas pattern and the 2A weather snippet.
  - Zones are drawn around building centroids. Label that as an estimate.
- **Signs, stage 1 only.**
  - Plates where two named roads meet, and limits after main junctions.
  - One small shared atlas, instanced posts, own textures.
  - Filter road names that carry real university names, and record that in `docs/brand-bible.md` first.

**Owns:** `marks.rs`, new `roadsigns.rs`, both `lib.rs` files, new `web/src/render/roadmarks.ts` and `roadsigns.ts`, `docs/brand-bible.md`.
**Gate:** 2A, junctions.

**Checks**
- Report how many of 218 schools have a zone mark within 230 m. No mark on a zebra or off the carriageway.
- No post in a carriageway or building. `lanecheck` and `drivecheck` no worse.
- One school shot and one junction shot, with the extra draw calls stated.

### 3C. Mapo bridge over the riverside road: pilot (L)

**Goal:** the bridge passes over Gangbyeonbuk-ro as in reality.

**Evidence**
- `roadlevel.rs` pins every `ext::RIVER` road to height 0.
- 36 crossings between main roads or ramps have under 3.9 m, for example (1393, 2274), (1412, 2291) and (1566, 2431).

**Approach**
- Release the pin only for bridge ways (BRIDGE and RIVER) that cross a riverside road. The riverside road and park stay at 0.
- Raise the landward span to at least 5.8 m at 6 % or less, together with its loop ramps.
- Extend rail-heights' `Deck.up` in `hanriver.ts` instead of adding a second mechanism.
- Parapets, walking, swimming and obstacles must follow the new profile.
- Do Mapo only, judge the frames, then propose the rest.

**Owns:** `crates/kta-core/src/roadlevel.rs`, `web/src/render/hanriver.ts`, `overpass.ts`, `web/src/play/swim.ts`, `examples/levelcheck.rs`.
**Gate:** road-ends, rail-heights, 1A.

**Checks**
- `levelcheck` with `LAND=web/public/data/seoul.terrain.bin`: the Mapo points are clear.
- `deckwave`, `rampwalk` and `drivecheck` no worse.
- One frame from under the bridge and one from the deck.

### 3D. Lights where they belong, and in dark weather (M)

**Goal:** tunnels and decks have lamps, and storms by day have lit cars and signs.

**Evidence**
- `props.rs:2044-2061` places lamps from height 0 without reading levels: 777 heads over raised roads and 362 over sunk ones.
- `environment.ts:373-375` takes night from the sun alone, and `carlights.ts:83` lights cars only when night > 0.04.
- `topsnow.ts` samples snow at world position, so patches slide across moving cars and cover their glass.

**Approach**
- Lamps: parapet lamps on decks, ceiling lights in tunnels a player can reach (56 car tunnels join nothing), and no street lamp under a deck. Share the grid slots by level. Give ceiling lamps their own kind, because kind follows height. Give each car's painted light pool its own height.
- Gloom: a smoothed value from cloud, fog and precipitation, with its own uniform for cars and for signs. Never drive a three.js light's visibility from it. Leave windows and street lamps for later.
- Snow: a cars-only patch samples in body space, and moving cars collect none on the glass. Wiper arcs are optional.

**Owns:** `crates/kta-core/src/props.rs`, `web/src/render/lampgrid.ts`, `headbeams.ts`, `carlights.ts`, `cars.ts`, `environment.ts`, `topsnow.ts`.
**Gate:** 1C, 2A, 2B.

**Checks**
- Lamps at the wrong level: 0. Spacing on decks and in tunnels under 40 m.
- Gloom is 0 at clear noon and that frame is identical. Program count unchanged when weather switches.
- `lanecheck` and `drivecheck` no worse. Station frames unchanged.

### 3E. Crime with stakes (M)

**Goal:** witnesses matter, robbed shops remember and arrest costs something.

**Evidence**
- `crime()` (play.ts:1219-1225) adds stars at once for running people over, carjacking and unseen killings.
- Clerk state is deleted when a room unloads (75 m in `storefront.ts`, 70 m in `walkin.ts`), so a robbery repeats for 60,000-250,000 won.
- Fines stop at 50,000 won, and `endScreen` keeps every weapon.

**Approach**
- Add line of sight to the existing `witnesses` test. For hit-and-run, carjacking and killing, a caller takes 4-8 s and can be stopped. The victim is a witness. An empty crowd is not proof that nobody saw. Shots stay heard.
- Keep a shop ledger keyed by map and rounded position: at most 64 entries, saved as an optional field, expiring after 3-7 game days.
- Convenience stores need a new closed state: door gap removed and a shutter or tape with its own texture.
- Scale the fine and any weapon confiscation with the stars held.

**Owns:** `web/src/play/play.ts`, `resist.ts`, `stores.ts`, `walkin.ts`, `web/src/render/storefront.ts`, `web/src/save.ts`.
**Gate:** 2C, openings.

**Checks**
- Table test of offence, witness and sight against stars and delay.
- Rob, leave, return: 0 won and shut, the same after a reload, open again after expiry.
- Old saves load.

### 3F. A first path into the game, and late code that recovers (M)

**Goal:** a newcomer reaches a first paid job, and a dropped download does not remove a feature.

**Evidence**
- `hintText` (main.ts:1390) is one line of 26 entries, and no guide exists. Delivery work sits unannounced in `phone/delivery.ts`.
- `trackLoad`, the outfit and `use.ts` keep a rejected promise, and `tumbleLoad` is set before an import with no catch.

**Approach**
- First, a hint of 4-6 items for the current mode that fades. The full list goes into settings, and the `hint` setting keeps working.
- Then `firstrun.ts`: one skippable card at a time (move, phone, accept an order, take a vehicle, deliver), completed by the real action and only without a save. Guarantee a nearby order or allow waiting. Reuse the side-job card style and the delivery app's real phone id.
- One `vite:preloadError` handler saves and shows a single reload message. Clear the cached promise in track, tumble, outfit and held goods, with a delay between tries, because `loadTrack` runs every frame underground.

**Owns:** `web/src/main.ts`, new `web/src/play/firstrun.ts`, `web/src/phone/delivery.ts`, `web/src/play/use.ts`, `web/src/play/shopping.ts`, `web/src/hud/settingsPanel.ts`, `web/src/style.css`.
**Contract:** `save.ts` belongs to 3E, so 3F asks it for one optional `firstrun` field.
**Gate:** 1E, 2D.

**Checks**
- Step machine in Node: order, skip, resume.
- With a save the card never appears. At most six hint entries per mode, showing rebound keys.
- One aborted track chunk recovers in Chromium.

---

## Reserve

These survived but did not fit in three rounds. They come in this order.

| Item | When |
|---|---|
| Gwanghwamun gate (L), then the Namsan tower silhouette | Any round: mostly separate files (`landmarks.ts`, its json, a new builder). Keep the model under about 8 MB. Blender is not installed here, so use bpy or build it in code. The old block needs the core's building mask. |
| Street lamp types by street (M) | After 3D, which owns lamp placement. Follow photographs, not a quota, and keep head height at first. |
| Overhead direction boards (L) | After 3B. Choosing destinations is the risky part. |
| Remaining Han bridges | After the 3C pilot is judged. |
| Patrol cars and traffic stops | After 2B, 2C and 3E. |
| Police following into stations (L) | After 2C and station-overlaps. Use `under_point`, never `place_under`. Stations only at first. |
| One rented home: bed, save, one parked car (L) | After openings, slope-attachments and 3E. |
| One ambulance and one fire engine (L) | After 2B, which supplies the yielding. |
| Fog measured from the land height | Follow-up to 1C, because it changes every dry hill view. |
| National Assembly dome | Separate, last. |

## Dropped, merged or cut

**Dropped**
- **Colour picture in the sun shadow map:** already being done in the uncommitted `fin/frame-cost` worktree (`depthonly.ts`). Note for that agent: detaching the remaining R8 texture, or `drawBuffers([NONE])`, would save another 32 MB on Ultra.

**Merged**
- **Hidden-tab sound:** proposed twice, now one item in 1E.
- **Train and far-north saves with rooftop saves:** one resume function in 1E.
- **Five traffic proposals:** four and the lane-matching half of the fifth are in 1A and 3A; lane changes and lamps are in 2B.
- **Lost-sight display:** split between 2C (rules) and 2D (drawing).

**Parts cut from surviving items**
- **`depth: false` on the canvas:** `__kta.shot` and `stationTop` draw straight to it.
- **Cheaper reflection maths:** runs only on wet ground, and its thresholds use world distances.
- **Content version for the far shadow:** by day the sun's turn triggers the redraw first.
- **Police sight cones:** police sight has no direction, so they would mislead.
- **Yellow box marking:** no photograph evidence.
- **128-slot streaming pool for blade signs:** a small fixed subset does the job.
- **"No lamp type above 60 %" target:** the mix must follow photographs.
- **Retrying every dynamic import:** unreliable outside Chromium and useless after a deploy.
- **Clearing all 110 low crossings:** 48 of the 103 recounted ones involve tunnels, which are unrelated.
## 2026-12-23 11:45Z: user request, goes first
Geography (streams, hills), buildings really there?, plains really empty?, Daerim is the named worst case; study https://bikenyc.netlify.app/ closely.
Agents: a415ef884dae22bb5 fin/streams; a9a8a200ec276d595 fin/mapcheck; aa91c2d213cfacfd0 survey -> S/geo/*.md; a2ba2f2d57b718806 -> S/bikenyc/REPORT.md.
Finishing: side-activities, roadblocks. Waiting for a slot: openings (50ed9bd), load-time (88075e0), frame-cost (f013a30, dirty), core-boot.
Merged and pushed: lanes (94), junctions (95) = e37d987.

## Queued: fin/campus (starts when side-activities or roadblocks finishes)
University and particular buildings redone from published plans, whole views and detail pictures. First a dossier S/campus/<building>.md each:
Yonsei, Ewha (ECC), Sogang, Hongik, Kyonggi Seoul (no pictures so far), the 7 universities with only walls and name stones, then
Gwanghwamun, Sejong Center, Kyobo, Jongno Tower, City Hall and other named buildings. Then rebuild ranked by difference and visibility (bpy or code).

## 2026-12-23 user: "bikenyc의 방식 굉장히 많이 참고해서 채택하도록"
Adopt its methods widely: S/bikenyc/REPORT.md becomes the adoption plan; its task groups go before old rounds 2-3. Methods rebuilt from scratch, no code or assets copied
(CC0 materials from ambientCG / Poly Haven directly). load-time and frame-cost: read the loading/batching part of the report before resuming.

## bikenyc group 1 (S/bikenyc/REPORT.md section 2)
One agent, branch fin/light: L2 (exposure, local tone) then L1 (street light grid), then L3. L4 goes to frame-cost. Start as soon as one running agent finishes. 1C/2E: post.ts now belongs to fin/light.
Gate for L2: the user had called daytime dull; mean brightness within 10 %, night unchanged.
ORDER (files clash): next slot = frame-cost, only finish its open changes in post.ts/post-ultra.ts/ultramat.ts + Traffic cost, merge. Then fin/light (L2, L1, L3). fin/campus takes the slot after.
roadblocks rewrites most tiles: merge it BEFORE mapcheck patches tiles; tell mapcheck to merge then.
bikenyc group 2 (REPORT.md section 3): S3 decals (fin/marks, no clashes) = FIRST free slot, together with frame-cost. S1 -> S2 -> S4 one agent (fin/surfaces) after openings + frame-cost + load-time are merged; replaces PLAN 2A's paint part. Before S1: compare chosen CC0 layers with Seoul reference photos; HD set 66 -> ~112 MB, so packing from the loading section comes first.
bikenyc group 3 (REPORT.md section 4): load-time blocks D1-D4 and S1, frame-cost blocks L1-L3 and S1: these two get the first two free slots, then S3.
D1 CANCELLED by the user (keep first screen, add a very light minigame: main session builds it, fin/boot-game).
After load-time: D2 same agent; D3 trial on two layers (before S1); D1 fin/cover beside D3; D4 alone, after every branch that edits main.ts.
bikenyc group 4 (REPORT.md sections 5-7):
 free now: T1+T2+T4 trees (fin/trees, small) ; R2+R3 sound (fin/sound). Slot order overall: load-time, frame-cost, S3 marks, trees, campus, sound.
 later: F1-F4 after S1/S2/S4 (world.ts) ; F5 sign letters: count distinct letters first, after load-time ; F6 after frame-cost ; T3 after load-time ; R1 after main.ts branches ; R4 after side-activities.

## Landforms (S/geo/landforms.md has the order of work, 11 tasks)
G1 fin/banks: bank fade, Yeouido ring, levee crests. The contour grid is gone (user's sheets, only on the PC), but the fade is a known factor: T = T_faded / f(d) recovers the land wherever f is not tiny;
fill the strip next to the water from GEDTM30/Copernicus with a levee line. Only if that fails ask the user for the sheets. Start early: later work stands on it. Tell streams when merged.
Then G5 stairs (1,841 OSM stairways), G4 Jeoldusan, G6 city wall, G7 tunnels, G8 rail levels, retaining walls by district.
2026-12-23 12:15Z user: "간판도 지금 아무 건물에나 다 들러붙는 것 같거든 동적으로? 수정해봐" -> fin/signs. D1 of bikenyc is cancelled (user): main session makes a minigame instead (web/public/boot/metrostop.js).
bikenyc study done: S/bikenyc/REPORT.md sections 8, 9.

## User requests 2026-12-23 16:40Z (come before everything else)
1. Transfer system and multi-line station structure exactly as in reality; looks of each station from real photographs found on the web. -> survey agent (S/transfer/), then builders on fin/transfer (core), fin/stationlook (client).
2. "Player judged to be on the surface" still happens -> fin/levels.
3. Duplicated names of public places and complexes -> main session, fin/names. Is housing swollen? -> main session (complexes) + mapcheck (footprints/heights against the register).
Paused until those stand: load-time (a1118b9c7afdf24b9; found 1.46 % pixels differing up to 21/255 from its own change), frame-cost (a59a531bf7b7e8b26; three runs left), banks (a842a36579f17b5ac), openings, core-boot.

- 병합할 때: 자유 이용이 아닌 안내도로 그린 역 평면 JSON(9호선·신림선·공항철도·KRIC)은 사용자 답 전에는 배포 브랜치에 파일도 넣지 않는다(web/public이면 꺼져 있어도 공개됨).

## 역 배포 목록 (2026-12-24)
- 제한 안내도(사용자 답 전에는 병합 때 파일도 뺌): dangsan gukhoe seonyudo sinmokdong saetgang boramae byeongmu daebang dmc gongdeok seoul, KRIC: 용산(배포됨) 영등포 이촌(30) 신촌(30) DMC(30) 가좌 서빙고 한남 수색
- 자유 안내도 + 실제 걷기 0: aeogae ahyeon beotigogae bulgwang chungjeongno cityhall daeheung daerim dokbawi dorimcheon edae euljiro3ga euljiroipgu eungam gupabal gurodigital gusan gwangheungchang gwanghwamun hangangjin hapjeong hoehyeon hongik
- 나머지 35곳은 코어 담당의 걷기 결과 대기. DMC는 (-2417,-2215) 환승 개찰구 -11 m에서 41개 막힘
- **사용자 결정(2026-12-24): 허락이 확인되지 않은 안내도로 만든 역은 자유 자료로 다시 짓는다.** 안내도를 안 본 에이전트가 새로(용산·영등포·경의중앙: a7eee, 9호선·신림선·공항철도: acf30). 옛 평면은 트리에서 뺀다. 용산(배포됨)부터 바꾼다.
- **병합 규칙:** fin/plans·stationlook·surface(그 기록에 뺀 평면이 있음)는 `git merge --squash`로만 합친다. S/backup.sh는 그 가지들을 부모로 넣어 원격에 올리니 이 가지들은 빼고 돌린다.
- 병무청(신림선): 안내도·옛 명세를 전혀 안 본 새 에이전트에게(자리 나면). 당산 9호선 절반: acf30. a384가 용산 전환 스위치를 생성자 앞으로 옮기는 중(그 전에는 용산 ready=false 금지).
- 12179f9 배포됨(경복궁, 건물 쓰임새). 다음 문서 번호 (115).
- 푸시 전 검사: fin/plans c0d3da3의 `python3 tools/world/stationplan/withdrawn.py [revision]`(0이어야 함, 새로 그린 역은 --remade <key>).
- 역사 도면(2D·3D)은 data.go.kr 15179304·15179308 '이용허락범위 제한 없음'으로 공개됨(받은 곳 대조 남음).
- KRIC 오픈API(15041682·83·77·91·76, 자유 이용)는 개인 키 필요: 사용자에게 선택 사항으로 알림(2026-12-24).
- 13:00Z: batch/b = 홍대입구 엔진 합침(검사: exitwalk 1곳 SHUT(3번 출구가 55 m 건물 안), stationhalls 오류 남음 → a918). 이어 갈 차례(자리 나면): a7eee(가좌·서빙고·한남·수색), ac150(불광·구산·서울역 새 안내도 변화 반영), a415(샛강), ae6963(평면 전부 켜면 부팅 +3초, 거리 계단 난간 충돌).
- 13:1xZ 전체 실제 걷기 완료(plans e353491): 0 = aeogae beotigogae bulgwang daeheung daerim dokbawi dorimcheon edae euljiroipgu eungam gupabal gurodigital gusan gwangheungchang gwanghwamun hangangjin hapjeong hoehyeon hongik hyochang itaewon jeungsan mangwon mapo mapogu mullae myeongdong nokbeon noksapyeong saejeol samgakji sangsu seogangdae sinchon sindorim singil sinpung sinyongsan sukdae worldcup yangpyeong ydpmarket yeokchon yeongdeungpogu yeonsinnae yeouido yeouinaru (47). 겹침 고칠 것: ahyeon chungjeongno cityhall euljiro3ga jonggak seodaemun jongno3ga(ac150). 거리 출구 32곳 막힘·난간·부팅(ae6963). 이촌은 30호선과 한 번에.
- 14:0xZ 배포 7798f0b: 전봇대 정리(115), 국회 5동·월대 걷기, 한강(103). 홍대입구는 ready:false(4번 출구 화면 확인 뒤 켬, a918 2162439까지 들어 있음). 다음: 용산(a384 다음 커밋) → 홍대입구 → 샛강(a415) → plans-all 0d2aebc + 출구 32곳(ae6963).
- 14:36Z 배포 32094c1: 용산 자유 평면.
- 15:50Z 배포 d756c16: 샛강, 국회 앞마당. 다음 묶음 S/wt/next(batch/n 6237e8d + run17): 평면 79개, 홍대입구 켬.
- 16:2xZ 배포 d756c16: 홍대입구 켬, 평면 79개. 다음 = fin/surface 94d99a1(지상역 7) 걷기 두 검사 뒤.
- 16:5xZ batch18 = 톤(a2b9e40)+하천 3+세종문화회관+지상역 7 검사 중 (wt/next). fin/groundfloor 3520519은 다음.
- b13dd81+신길 끔으로 batch18 다시 시작 17:0xZ. 대방 2번 출구·4번 승강장 간판 화면 확인 필요
- 배포(ffdf51b) 성공 즉시 S/hongdae/BRIEF.md로 홍대 다듬기 시작(사용자 지시): signs=aa1880d669e222bf3, ground/people/sound=새 에이전트
- 18:1xZ 배포 ffdf51b: 지상역 6, 하천 3, 세종문화회관, 낮 톤. 다음 batch19 = fin/stationlook 727144a(신촌 합정 을지로입구) + fin/streams(안양천 하구, 고가 밑면) + fin/groundfloor
- 18:2xZ 홍대 다듬기 시작: ground aac3bd304deadd03a (wt/banks fin/hd-ground), people af6c73f27f668f18f (wt/free9 fin/hd-people), sound a0aa5230d6ea3f731 (wt/plans fin/hd-sound), signs aa1880d669e222bf3 (wt/storeys fin/hd-signs). campus·streams는 하던 것 마치고 멈춤.
- 포트 5237 = wt/next/web/dist(ffdf51b) '이전' 사진용: 다시 빌드하지 말 것. batch19는 wt/batch에서 만듦(5236).
- batch19 = fin/stationlook 727144a squash(신촌 합정 을지로입구) + fin/streams(하구, 뒤집힌 면) + 신도림 승강기/닫힌 출구 2곳(ae6963) + 관공서(fin/groundfloor)
- 20:1xZ 배포 093345e(교보·종로·관공서). batch20 = 역 12곳 더 + 하구·상판 밑면 + 거리 소리 검사 중(run20). 톤: 광화문 보도가 높음에서 거의 흰색 -> fin/light에 확인
- 21:4xZ 배포 dc1944c (batch20: 역 20곳, 안양천 하구, 거리 소리)
- 홍대 네 갈래: 소리 배포됨. 바닥·간판·행인은 dc1944c 병합 뒤 다음 배포(batch21)로. streams 7d74de5(차 높이) 합칠 것
- 21:4xZ 배포 453b0d4 (시작 시간: 지상역마다 온 도시 건물을 훑던 것 50초->2.5초, 네이티브)
- 02:30Z(25일) 사용자: 당산 2->9 역내 환승(평면에 있음, 켜기: ae6963), 역을 미리 지은 구조물로 내보내기(ae6963이 재고 시제품), 애겸타워 비어 있음(a9a8 fin/aq). 쉬는 중: a918(stationlook), a384(surface), a59(light) - 자리 나면 이어 가기
- 02:50Z 사용자: 눈 연출 아님, CC BY 허용, 원하는 것은 눈에 보이는 품질. 건물 쓰임이 안 보임, 실제 거리 사진을 안 본 것 같음, 골목 디테일 부족. 홍대 핵심 구간 Mapillary 0장(9번 출구 2019년 51장). -> fin/hd-fronts(wt/plans, 건물별 근거표+정면), fin/hd-alley(wt/roadblocks, CC BY 모델+골목). 사용자 현장 사진/영상을 부탁함
- 02:58Z batch/m 176de11 = 453b0d4 + CLAUDE.md(CC BY) + fin/hd-signs. run21 돌리는 중(check/run21.txt). 통과하면 화면 보고 푸시. 다음 병합 후보: hd-people b851e95, hd-ground, light, streams (에이전트 보고 뒤)
- 03:10Z 사용자 현장 사진 33장 -> S/userphotos (보기만). 6156은 낙산 성곽길 근처(사용자 확인). fin/photo-places(wt/levels): 경복궁·광화문광장·종각·인사동 입구.
  자리가 나면 이어서(사진 번호): 노량진 1호선 승강장 13(스크린도어 흰 틀·역명 띠·노란 대기선 띠·지붕 트러스·둥근 기둥)과 용산역 앞 14(거울 천장 대지붕·큰 계단·굵은 원기둥·광장) = fin/surface 에이전트(멈춰 있음); 여의도 63·주거탑 12; 청와대·북악산 원경 15; 한강 다리 위 난간·중앙분리대 07; 비 오는 밤 젖은 바닥 반사 11 = fin/light; 먼 산 능선(북한산) 03.
  지도 밖: 낙산·혜화문, 잠실, 청담대교. 모르는 곳: 01 무빙워크, 16 흉상 전시, 19 바닥분수 광장
- 사진 34: 호텔 객실(위치 모름) -> 숙박업 방(나무 창틀·흰 침구·천장형 에어컨), 뒷벽 실외기 줄·임대 현수막·옥상 배관 참고
- 03:15Z fin/streams 319838b(차 높이·램프) 병합 대기: batch22. 하천 지어진 화면과 도로 턱 14곳 고치는 중
- 03:16Z hd-fronts 1단계 끝: 184동 중 사진 확인 72동(전체 32·일부 40), 핵심 구간 화면은 거의 전부. 사진 없음: z>720 남쪽 끝, 공원 옆길, 홍익로 비탈. 2·3단계 시작
- 03:20Z 사용자가 장소를 알려 줌: 01 = 김포공항(지도 밖, 무빙워크 참고만), 19 = 광화문역 9번 출구 둥근 분수, 34 = 세종대로 80에서 본 건너편(게임 x 4544, z -660), 16 = 국립중앙박물관(지도에 건물이 있는지 확인할 것). 19와 34는 fin/photo-places에 전달
- 03:24Z 배포: 176de11(간판)
- 03:30Z batch/m = 176de11 + fin/hd-ground + wasm(배포 전, batch22: 하천·사람·빛과 함께). fin/surface 재개: 노량진·용산역 앞 사진, 국립중앙박물관 확인
- 03:30Z fin/transfer: 당산 걷기 검사 통과(역내 환승 114 m, 실제 105 m), 화면 확인 뒤 켤 것. 모든 평면 79 중 76 깨끗(신대방·오목교·남구로는 지도 밖). 환승 42쌍 모두 이어짐, 37쌍 실제 걷는 시간을 길찾기에. 구운 역: 텍스처 칠하기가 비용의 절반 넘음 -> (a)(b)(c) 비교
- 03:45Z fin/aq 0257632: 바깥 + 몰 5개 층 63점포(중간 그림을 사용자에게 보냄). 나무 줄기·화분·점포 구분·바닥 고치고 밤·승강기 확인 뒤 병합
- 04:55Z 점검: 모두 진행 중. wt/banks의 빌드 캐시 지움
- 05:10Z 당산·시청·종각·종로3가·공덕·충정로·을지로3가 그림 봄: 빈 상자 없음. 고칠 것(계단 밑 얼룩, 문 띠 색, 빈 벽, 간판 작은 글자, 바닥 줄, 당산 지붕 이음) 전달. 타일 칠하기는 워커로(승인). 애겸 상자 넣은 lanecheck·drivecheck 결과 같음. hd-alley 에이전트는 Bash 허가 대기(사용자에게 알림)
- 05:25Z batch/m += fin/hd-people. 남은: fin/streams, fin/light -> batch22 전체 검사
- 05:35Z batch/m += fin/streams; batch22 검사 시작
- 06:10Z 사용자 보고(가게 위아래에서 안으로 판정) 고침: fin/shop-height 병합
- 06:00Z 사용자가 rideseoul.asapai.co.kr(ai.asap.kr, 12-24 공개, 따릉이로 서울 달리기, OSM, 겨울밤)을 알려 줌. 볼 점: 밝은 외벽 하나의 빛이 바닥·사람에 번짐, 젖은 길 반사, 평범한 겨울 옷의 사람. 베끼지 않음. 우선순위: 홍대 핵심 80 m(z 400~480)를 끝까지 완성(hd-fronts + light + hd-people), 공통 시험 화면 core 13:00·17:40·21:00
- batch22 전체 검사 깨끗(실패 0). 화면(smoke/d22)만 보면 배포
- 06:15Z surface: 노량진 1호선 승강장(6d0ed7d)·용산역 앞(55b96de) 됨, 병합 전(계단 검사·문 열림·ultra 화면 남음). 국립중앙박물관 짓기 승인
- 06:35Z 배포: 705b7d2 (홍대 바닥·사람·하천/도로 높이·가게 높이 판정)
- rideseoul: 소프트웨어 렌더러로는 하늘 화면까지만 열림(460초). 다시 시도하지 않음
