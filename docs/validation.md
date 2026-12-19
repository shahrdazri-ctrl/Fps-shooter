# Build and test record

## Reproduce

Use the clean checkout commands in the [README](../README.md). The core checks run with the pinned npm tree. The supplemental browser scripts require Chromium. Set `CHROME` to its executable path if it differs from `/usr/bin/chromium`. Use a writable scratch directory. The recording tool also needs ffmpeg.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npx tsx tools/sustain.ts
COUNT=64 LIMIT=5 npx tsx tools/balance.ts
SEED=104729 COUNT=48 LIMIT=20 npx tsx tools/balance.ts
npx tsx tools/survey.ts .cache/survey
npm start
```

With the development server running, open another terminal in the checkout. The test tools default to loopback port 5173. The diagnostic interface exists in development or builds explicitly instrumented with `VITE_TEST=1`. A normal production build omits it.

```sh
node tools/browser.mjs
node tools/inputs.mjs .cache/timing.csv
WIDTH=640 HEIGHT=360 node tools/compare.mjs .cache/views
node tools/trace.mjs .cache/traces
DURATION=600 node tools/profile.mjs .cache/bench
```

For a separate two-client test, stop the development server and run `VITE_TEST=1 npm run build && TEAM_SIZE=1 SCORE_LIMIT=2 MATCH_SECONDS=10 PORT=5184 npm run serve`, then `URL=http://127.0.0.1:5184 node tools/duel.mjs` in a second shell. Run `npm run build` again to restore a standard production bundle.

## What ran

At `5f11f6d`, TypeScript, ESLint, all 18 tests and Vite production bundling passed on Linux with Node 24.22.3. Vite warned about a single 609 kB JavaScript chunk including Three.js. Lighting and textures are local. The real-input browser smoke used Chromium pointer lock, movement, slide, aiming, firing and reloading. This verifies input plumbing on the test host. Hardware-accelerated feel and a session with two people remain untested.

Two independent Chromium contexts connected to a common authoritative server in a short duel. Both saw movement, a lethal burst, reload, respawn, score, restart, a bot fill on disconnect and a reconnect. The test matched 122 common server ticks and ten confirmed shot IDs in one run. It drives instrumented clients with rendering paused to isolate message delivery. It does not measure internet latency.

[Trace summary](evidence/summary.json), [5,353 individual ticks](evidence/ticks.csv.gz) and [alignment check](evidence/alignment.json) come from scripted commands through the actual game and rig. The 28 traces include both planter crossings, gait, eye recovery, acceleration, reversal, strafe, running turn, sprint into burst, slide, dive, crawl, bed turn, buffered jump, aperture, balcony, mantle, hand plant, blocked jump, scope, bolt, burst, partial and empty reload, cancel and swap. U/V use top-left image origin and unit width/height. Coordinates can leave the screen. In a zero-spread test at 640 × 360, projected optic and hit errors were below 0.001 pixel on all three weapons. This is a geometric test at settled aim. A render-rate regression runs the same fixed commands at 30, 60, 120 and 144 fps and checks matching motion, stance, ammo and 24 shots over two seconds.

## Before and after

| Failure | Change | Repeat result |
| --- | --- | --- |
| Bots stepped off gaps during a 600 s simulation, with 48 falls in 336 deaths | Added braking and then a jump-alignment phase. Braking alone still gave 68 falls in 473 deaths. | Before the dining change, 0 falls in 286 deaths. After the change, 0 falls in 472 deaths, no invalid grounded positions, five rounds completed and 15 named areas visited. |
| Entering a slide changed the eye by about 1 m in one tick | A critically damped eye follows stance, subject to overhead clearance. | First tick near 0.037 m, later increments under 0.115 m in the test. The low passage still prevents standing. |
| A boot hovered around 0.13 m on the step test | Sampled each support point and solved the leg chain against it. | Slope and step tests passed. Moving foot slip remains possible. |
| An empty reload could evade the final chamber step during a switch | Stored chamber state per weapon and restored it on return. | Pre-insert and post-insert cases pass. |
| A single 720 rpm estimate depended on only four shot intervals | Extended the readout sequence and checked mixed audio. | 700 rpm measured and simulated over 14 intervals. See [tuning](tuning.md). |
| Salon looked straight into the kitchen | Fit the furnished wall, relocated the opening and separated dining. | TV error fell from roughly 21 px to 3 px. The [survey](map.md) details the remaining geometry uncertainty. |

The [recording](evidence/round.webm) shows 249 frames of a first-to-five bot round at 960 × 540 with the browser renderer, synthesized sound, normal hit tests and HUD. The viewpoint player goes down near the court, respawns on the south balcony and scores the final point at tick 1055. Run `SEED=9751 node tools/record.mjs .cache/movie` with the development server running. Video frames are separated by five simulation steps and encoded at 24 fps. The clip shows the simulation in game time. The test machine rendered it slower than real time.

## Bot balance after the dining change

The first 64 rounds to five on seeds 9742–9805 exposed a west-side disadvantage. West won 4 rounds, took the first elimination twice and lost 80 lives in under two seconds against just 3 in the east. A spawn-only change left west at 5 wins. The constant burst timing and initial destinations tied to slot numbers were also asymmetric. Making them independent per life, keeping a visible target between scans and adding short flanks after sustained contact produced 26 west wins and 28 first eliminations. Early deaths were 46 on each side. Over the first 32 seeds to 20, west went from 8 to 13 wins.

A separate run on 48 seeds starting at 104729 gave 22 west and 26 east wins to 20. The middle round took about 28 s. West lost 108 lives within two seconds and east lost 78, so a spawn advantage is still possible. Tests exercise all 12 starting positions for headroom, floor, spacing and opposing sightlines. Bots can still arrive together immediately after spawn.

A 600 s repeat with faster engagements exposed one scaffold fall. A wounded bot tapped crouch after landing at running speed and slid off the edge. A regression test now covers that landing. After braking, the simulation finished 8 rounds, with 771 deaths, no falls and no invalid grounded positions across 15 named areas. Timing in ms per tick was 0.050 / 0.422 / 2.258 at median / p95 / p99. All 22 tests, type checking, lint and the production build passed.

## Rendering and cost

This host reports AMD EPYC 9V74 with a four-CPU quota, 16 GiB and no exposed GPU device. Headless Chromium 156 on Linux used ANGLE Vulkan SwiftShader Subzero. Software results fall far short of the 16.67 ms target. A hardware GPU projection would be speculative. The automated camera follows a seeded bot in a 12-character game. Gameplay advances to the benchmark clock even during stalls. Timing starts after a five-second warm-up. The player's interactive loop caps accumulated time to avoid a spiral during a stall.

| Build and preset | Drawing buffer | Seconds / frames | Median / p95 / p99 ms | Over 50 ms | Mean calls / triangles | Sampled JS heap MiB |
| --- | --- | --- | --- | --- | --- | --- |
| e9e9c39 Balanced | 1920 × 1080 | 600.2 / 279 | 2054.9 / 3429.2 / 4447.6 | 279 | 228 / 104418 | 36–41 |
| 5f11f6d Low | 720 × 405 | 121.0 / 464 | 233.6 / 489.0 / 825.9 | 464 | 79 / 99129 | 60 then 34–38 |
| 5f11f6d Balanced | 1920 × 1080 | 120.6 / 86 | 1283.2 / 2376.6 / 2929.7 | 86 | 110 / 100479 | 60 then 34–39 |
| 5f11f6d High | 1920 × 1080 | 121.1 / 64 | 1804.6 / 3281.0 / 3958.1 | 64 | 117 / 101343 | 44–63 |

The ten-minute run covered both sides, court and exterior, four completed rounds, 4,072 shot events and 353 downs. Other work ran on the shared CPU during parts of the tests. The second set ran one graphics preset at a time with an instrumented production build. Cameras, number of visible characters and processor contention varied. The results are descriptive. The 600 s headless simulation after the layout change took 0.043 / 0.377 / 2.065 ms per tick at median / p95 / p99, excluding graphics and networking.

The renderer rasterizes geometry. Offline CPU tracing supplies shadow and ambient-visibility charts plus a diffuse irradiance grid. At this checkpoint the bake traversed 712 proxy solids for 915 charts at 2048 × 1180. The probe lattice is 31 × 25 × 3. Probe interpolation can leak across thin partitions. Static High shadows add a screen-fragment ray through an 8-cells-per-metre occupancy field, up to 20 voxel transitions near the camera. These rays approximate directional occlusion. There is no hardware RT or per-frame multi-bounce GI. Specular accents approximate reflected light. See [direct](evidence/direct.jpg), [indirect](evidence/indirect.jpg), [High combined](evidence/rays.jpg) and [ordinary gameplay](evidence/living.jpg). The layer tests isolate the apartment materials, while unlit effects and sky have their own paths.

## Outstanding gaps

The full-detail frame review is incomplete, especially for viewer-only recordings. Scale, reverse-route distances, viewmodel hand contacts and hallway connectivity need further verification. The fitted opening does not certify the rest of the map. Materials, sound and faces are procedurally approximated. Thin trim, rapid movement, high-latency peers and time spent in unsupported browser states may expose errors beyond the tests. No real GPU or human multiplayer performance measurement was available.

## West apartment and projection pass

The new route, sprint and paired door leaves passed 23 tests, lint, type checks, Vite production bundling and 19 instrumented Chromium traces. Unit tests exercise four takeoff times in both directions. The [tick series](evidence/ticks.csv.gz) includes one west-to-east crossing in Chromium. All 11 [opening landmarks](reference/opening.csv) are inside 3% of the 640 × 360 diagonal. [The gallery timing](tuning.md) is an in-sample fit with uncertain end planes. The latest static lighting bake uses 846 proxy solids, 1,214 surface charts in a 2,048 × 1,503 atlas and a 40 × 28 × 3 probe lattice. The match recording and performance samples above predate these geometry changes.

Two of 742 deaths in a 600 s simulation happened when a bot tried to cross the scaffold while crouched. Tracing body velocity and stance showed that crouch limited its speed below the jump cutoff. A second 600 s run after the navigation fix had 708 deaths and zero falls or invalid grounded poses. This comparison preceded the final bathroom move. The regression starts a crouched, fully aimed defender on either side of the gap. It checks that the actor gets airborne and lands on the middle platform standing.

Reviewing the [dining return](evidence/dining.jpg) against V0 at 342.23 s revealed a picture across the window and a dresser inside the kitchen opening. Both were moved, then the same view was recaptured. [The entry](evidence/foyer.jpg) now has the sink in the sightline V1 shows at frames 2399 and 4843. The west floor area remains an estimate. In V1 around 195 s the low route appears to turn inside the wall. The current straight test aperture needs a separate geometric pass.

### East wing and elbow

Replaced the straight aperture with a left turn and tested it in both directions. The 20 browser traces include a slide, a turn and a standing exit. The 26 tests also include vaults across both ends of both roof bands. Ten simulated minutes gave six rounds, 630 deaths, zero falls and zero invalid poses. The rebuilt static lighting uses 983 proxies, 1,399 charts in a 2,048 × 1,771 atlas and a 49 × 28 × 3 probe lattice. The earlier film and GPU timings precede this change.

### Sliding, sprinting and foot contacts

The 28 tests now check the rifle cadence and the low-to-high profile separately. All passed, along with type checking, lint, production build and 23 browser traces. The new runs in [the compressed trace](evidence/ticks.csv.gz) are `rise`, `gait` and `gait-rifle`. The final four columns are distance phase in radians, projected support wrist band coordinates and world vertical FOV in degrees. [Tuning](tuning.md) separates the trials used for fitting from two checks on other footage. The V0 counter comparison exposed a missing return at the kitchen exit. The clip predates these controller changes.

## Timed input replay

[The 600 rows](evidence/timing.csv.gz) come from the development browser in [inputs.mjs](../tools/inputs.mjs). Chromium acquired pointer lock, then delivered 27 synthetic timestamped DOM events in batches to the game's handlers. One second of gameplay was simulated with the same event times at four presentation rates and with 15 uneven intervals, the longest 123 ms. The test includes a 0.8 ms trigger tap, aim, mouse motion under changing sensitivity, direction changes, crouch, wheel and reload. It also releases pointer lock on a blur with movement and trigger pending.

| Presentation schedule | Different ticks vs 120 Hz before | Different ticks after |
| --- | ---: | ---: |
| 30 Hz | 120 | 0 |
| 60 Hz | 112 | 0 |
| 120 Hz | 0 | 0 |
| 144 Hz | 119 | 0 |
| Stalls | 120 | 0 |

The earlier version at `36bc1a7` buffered press edges, then read the live axes and pointer for every catch-up tick. Its stalled run ended about 0.42 m from the baseline. All revised runs finish at X −9.8712, Z −7.3509 with 34 rounds left in the carbine. These are **simulated schedules**, independent of GPU speed. A separate continuous browser smoke passed real click, movement, aim, fire and reload on SwiftShader, at hundreds of milliseconds per frame.

[Commands](../sim/commands.ts) accumulates mouse deltas once at the simulation boundary using the aim weight and current weapon at tick start. Immediate presentation starts from the last committed direction and previews only later samples. Blur, visibility loss, capture changes and respawn clear queued and held inputs. The sequence number stays monotonic. [The clock](../sim/clock.ts) tracks dropped time and resets on lock changes. Its default 15-tick limit drops 875 ms from a one-second stall. The later foreground change below increases the local budget while locked. [Render history](../presentation/interpolate.ts) interpolates body position, eye, stride and orientation across the last two simulation ticks. Current ammo and action state remain authoritative. Local look skips interpolation. History resets at life and round changes. Network players interpolate between received snapshots.

## Continuous contact pass

The [capsule kernel](../physics/capsule.ts) expands each solid downward by the spine length and queries the lower sphere centre against this finite prism. For pitched roofs it projects onto the sloping edge in the YZ section, clamping to the end points. The closest-point normal defines a separating plane. The sweep advances only as far as that plane allows, up to 16 iterations with a 0.002 mm stopping tolerance. A grazing failure to converge stops conservatively. [The controller](../physics/world.ts) uses a 2 m spatial grid, resolves up to eight initial penetrations, projects the remaining travel against contact normals and sweeps again, up to seven contacts. A sphere uses zero spine length, including grenade paths. Static grounded step-up requires head clearance, a swept horizontal leg and supported landing on a floor or stair tread. Ground snapping is 88 mm except at a descending stair nose. The eye retains its previous world location on discrete steps, then damps to the new height.

At `1d38740` the 600 s bot simulation had one fall in 600 deaths. On simulation step 57372 bot 6 was 0.64 mm above the south roof at Z 3.36998, moving toward the higher end. A horizontal update put the new surface above the old floor query limit. The next sample was already below the surface. The simultaneous XYZ sweep catches this landing. [Regression cases](../tests/contacts.test.ts) include this approach on both slopes, high-speed diagonal passage through cabinet cover, deeply embedded starts, a two-wall corner, a rising head under the duct, roof bounce normals, both stair directions and 320 fixed-seed sweeps against a separate distance formula. The first replay after the sweep change finished six rounds with no falls in 594 deaths. Inspection of individual ticks then found a one-tick support loss on a step. Rechecking tread support against the prior foot height fixed this. The next run had no falls or invalid grounded samples in 610 deaths. At 120 Hz the latter simulation measured about 0.092 ms median, 1.03 ms p95 and 3.22 ms p99 per match tick while other tools were running. These costs exclude rendering.

### Low turns and mantle regression

With per-member casements, the first expanded layer tests found an east court leaf crossing into the darkroom wall. During a north roof traverse, glancing off the sill also left an upward tangent velocity after support contact. After adjusting that hinge and preserving slope support, both cases pass. The 54 tests include a complete turn against the west bed, a chord across a solid obstacle between two empty endpoints, an interrupted mantle, timed tap versus hold in four directions, and a jump buffered before touchdown. Type checking, lint, production bundling and all 26 Chromium traces passed.

The [hand projection](evidence/palm.json) gives the distance in pixels from the left palm origin to the independently projected top edge at 640 × 360 over ticks 8–18 of the pitched mantle. Maximum error is below 0.001 px. This is a controlled rig constraint, independent of the source recordings. The skinned third-person hand also meets the contact in the unit test. On the 600 s, 12-bot simulation the controller completed six rounds with 592 deaths, zero falls and zero invalid supported poses. Tick times were 0.097, 0.894 and 2.664 ms at median, p95 and p99, excluding rendering.

### West balcony

V2 2704–2723 shows the step up to the first planter. A rise and fall over the planks from about 2728–2752 suggests 0.80 ± 0.16 s in the air. The controlled path leaves on tick 70 and lands on 148 (0.650 s), stops for a shot on tick 230, leaves again on 324 and clears the opposite planter on 412. The second landing in the footage is obscured by the turn. The reverse trace uses the same controls facing the other way. Five launch offsets work in each direction. With only 18 ticks of run-up the player touches the top at tick 385 and reaches the floor at 429. The four later starts land directly on the terrace. A walk off the edge misses the platform. [Platform](evidence/planks.jpg) and [reverse](evidence/planter-reverse.jpg) use inspection cameras 43 and 45.

After rebuilding 1,424 charts in a 2,048 × 1,781 atlas and routing bots over the new platform, 57 tests and 28 browser traces passed. At the initial platform height, six rounds over 600 simulated seconds gave 605 deaths and a 1.074 ms p95 simulation time. At the measured height a second run gave 589 deaths, six rounds and a 0.964 ms p95. Neither run had falls or invalid grounded poses. The two comparison views still show a simplified street and pale plaster.

With the development server running, `node tools/grasp.mjs` sweeps 121 samples each of high carry, empty reload, aim, bolt and slide on both arms and three weapons in Chromium. It checks the actual Three bone endpoints and projected fingertips. At the first articulated revision, all 3,630 arm samples passed with maximum endpoint separation below 1e-12 m and the two default-motion V0 landmarks within 9 px. It measures bone closure, which cannot demonstrate that every mesh clears every other mesh. See [contact](evidence/seat.jpg) and [sprint](evidence/sprint.jpg).

The action pass extends `node tools/grasp.mjs` with 1,590 dominant-grip and 160 support-magazine contacts. Both have sub-micrometre target errors. A ±π wrap in the forearm twist previously produced up to 90° between adjacent poses. A periodic limit brought that to 11.36° over all 120 intervals per sweep. The largest bend from the forearm axis to the palm centerline is 72.36°. Intervals are uniformly spaced by action phase and have different durations across actions.

In the 640×360 V1 7194 check, simulated empty reload sample 68/120, the muzzle and bottom of the grip moved from (326, 159) and (307, 245) to (337,162) and (321,249), within 9 px of the two landmarks. [Latch](evidence/latch.jpg), [magazine removed](evidence/extract.jpg), [seat](evidence/seat.jpg) and [chamber](evidence/rack.jpg) are captures of the authored model. The whole 28-route browser trace and all 69 tests passed on this pass. In the empty trace reload is tick 12, release 45, present 106, seat 147, close 221 and grip 245. Cancel on tick 94 in a separate partial reload trace fires once at tick 110, without a seat.

The burst and bolt cases in `node tools/trace.mjs .cache/traces` now check the [effect groups](evidence/effects.json) for 17 distinct shots. Each Kestrel emits one casing on fire. The Morrow releases it at the extraction marker and retains the shot ID. The trace stops before the second extraction. The checks also compare decal orientation against surface normals, validate tracer presence and reject casing duplication. [Hip](evidence/flash.jpg) and [aimed](evidence/flash-aim.jpg) shots use the cosmetic muzzle projected between the two cameras. The server uses the physical barrel. The 74-test run includes a blocked barrel with a clear view and countersteering tests for each weapon.

Camera 4, standing still, shows the [40%](evidence/raise04.jpg), [60%](evidence/raise06.jpg), [80%](evidence/raise08.jpg) and [aligned](evidence/raise10.jpg) phases at 640×360. These are optical inspection images across the courtyard. V0 is on the outside balcony. For the moving pose use the numeric walk replay in [tuning](tuning.md). The [rifle at rest](evidence/scope-hip.jpg) and [pistol in aim](evidence/ADS-3.jpg) show the separate controls and sight plates. At the [bolt stroke](evidence/cycle.jpg) the glove initially overlapped the glass. Moving the lever outward by 21 mm and reducing the angle of lift to 0.65 rad moved the thumb outside the clear aperture in this image. The continuous 3,630-sample arm sweep still passes. The support palm can overlap the pistol grip or the other glove during exchange.

## Audio

`node tools/listen.mjs .cache/audio` uses Chromium OfflineAudioContext, stereo, 48 kHz, full volume. The [22 one-second windows](evidence/mix.csv) include isolated reports, remote sources, five floor finishes, handling, duplicate delivery, worst-case overlapping shots and mute. Columns use peak sample amplitude and RMS dB relative to full scale. Early tail is 210–450 ms into the window and late tail is 460–800 ms. Onset means the first sample over 0.008 after the requested time. A tail may extend into the following window. The 6.02 ms first local audio onset includes compressor lookahead. It excludes browser input, rendering and physical output latency.

I submitted each of two shots twice in one frame. The graph admitted both original attacks, skipped the two retransmissions and scheduled 11 simulation ticks of separation (91.67 ms). The stress case submits 31 simultaneous volleys by 12 actors with no distance relief at 700 rpm including impacts. A run on the older graph exceeded full scale at peak 3.311. After revising the graph the peak was 0.8491. No local dry report was refused, the maximum simultaneous voice count was 53 and 926 individual layers were skipped across the probe. Distant tails, impacts and even distant dry reports are expendable when crowded. The ceiling bounds sample values, without a claim about intersample peaks.

The two lateral probes gave greater than 12 dB separation. The obstructed shot was about 14 dB down on the louder channel compared with the open route. The court's early return was 10.6 dB stronger than outside. The muted sample was silent. The output is authored synthesis. It does not reproduce a measured room impulse response.

`node tools/relock.mjs` drives Play, releases and reacquires pointer lock, resizes and restarts twice. With the render loop frozen the probe steps a two-player local match, sends its actual four shot events through the live context and checks that the context is running on all four presses. The two shots in round one and first shot in rounds two and three each increased the live dry report count by one. The project also passed 78 unit tests after this change.

## Moving opponents

Run `npx tsx tools/plants.ts > .cache/plants.csv` for the constant-speed [boot trace](evidence/plants.csv). Maximum horizontal drift of a planted ankle over the first 29% of one footfall interval, including both sides, in millimetres follows.

| Mode | Samples | b3187de | Revised |
| --- | ---: | ---: | ---: |
| Walk | 26 | 170.30 | <0.001 |
| Sprint | 20 | 311.88 | <0.001 |
| Strafe | 32 | 209.23 | <0.001 |
| Back | 36 | 221.88 | <0.001 |
| Crouch | 24 | 109.65 | <0.001 |

The fixture tests steady straight travel on an unbroken plane. The boots can still slip under a rapid change of heading, speed or stance. Tests also check two roof slopes and steps, the muzzle direction over 81 turned poses, movement of the bolt hand relative to its grip, recovery from side hits, the height of the falling head at two different respawn delays and coincidence of server and skin joint positions. A scoped shot over the kitchen lip hits the exposed head. The lower shot at the same actor stops on the counter.

`node tools/actors.mjs .cache/actors` exercises 16 views of the rig, including [a close pass](evidence/close.jpg), [the roof](evidence/slope.jpg), [sprint](evidence/stride.jpg) and [prone](evidence/prone.jpg). These are posed views in the real renderer, separate from live match footage.

A 72,000 tick replay with the new hit tests exposed a missed east crossing about 163 s in. The bot was airborne at 3.55 m/s with a reload in progress. It clipped the platform edge and fell. Both directions now have a regression starting during the exchange. Bot inputs postpone the jump until sprint is available. On rerun of `npx tsx tools/sustain.ts`, six rounds completed, 22 named zones visited, 6,235 shots, 588 deaths, zero drops below the map and no invalid grounded capsules. This is 600 seconds of simulation time.

### Entry and kitchen revision

Passed 88 tests and 28 instrumented browser routes. The [washroom tests](../tests/rooms.test.ts) sweep standing, crouched and low profiles both ways at three positions across the threshold. They check collision, shots, line of sight, throws, the textile underfoot and the hard kitchen surface after the wall shift. I inspected 12 engine views at 640 × 360, then recaptured the reverse and the landing from revised camera positions. The preceding [error table](map.md#a-wider-kitchen-return) records the change on two takes. At this point the direct visibility bake used 1,039 proxies, 1,443 charts and 48 hemisphere rays per texel.

## Triangle lighting and shadow history

See [the algorithm and reproduction steps](lighting.md). The first integrated build passed the build, type and lint checks, 91 tests, 28 browser traces and 72,000 ticks with 5,437 shots, 600 deaths, six rounds and no falls or invalid positions across 22 areas. The latter is 600 seconds of simulation.

* [Thirty fixed color patches](reference/tones.csv) across cameras 00, 38 and 46–48 compare the renders before and after direct lighting, bounce, cabinet and material changes. Sources are V0 viewer samples 0 and 74 and V4 frames 1815, 1833 and 1860. Baseline is 3a55518 except for 00 from bb65058. The mean absolute difference of patch median sRGB channels fell from 50.29 to 31.85 out of 255, median from 40.67 to 24.84, worst from 111 to 89.67. Twenty improved. Dark cabinet glass improved from 109 to 5 while the chandelier patch regressed from 10.67 to 49. The far hall and checker floor still differ strongly. The statistic includes changes in object coverage as well as lighting.
* [Shadow test](evidence/light.json) uses 32 synchronized static renders per preset at 640 × 360 on Chromium SwiftShader. Balanced drew 130,672 triangles in 52 calls at median 411.05 ms, p95 704.3 ms. High drew 261,346 in 105 calls at 452.95 ms, p95 804.6 ms. The median difference was 41.9 ms with substantial variance. This falls well short of real time even without actors. Reflection changed 121,554 pixels, 45,167 by at least five levels. High changed 59,782, 21,446 by at least five levels. Fourteen stationary samples reduced successive differences to a mean 0.0133, maximum five. From 53,734 accepted histories while stationary, 50,765 of 53,194 survived the 235 mm strafe. None survived the large turn, weapon swap, new life or round change. No GL error.

### West return and salon

At 640 × 360, compare identical fixed inputs and regions in [west.csv](reference/west.csv). tools/tones.py takes the local reference root and two engine capture folders, here 2bd54ab and the revised salon. Values are median sRGB channels within each rectangle and mean absolute error over those channels. The [opening view](evidence/salon.jpg) uses the V0 opening fit. The ceiling glow error fell from 49 to 28.33, panel from 39 to 12.67, floor from 37.67 to 22.33. The west wall worsened from 4 to 5.67. A brighter intermediate light reached 15.33 at the ceiling but overlit the reverse passage. Splitting the ceiling and practical lighting, widening the bedroom reveal and lowering the wash toward the gallery brought the reverse V4 #1860 far arch from 89.67 to 18.33 and switch wall from 56.33 to 6.33. The foyer worsened from 5.33 to 10.33. The V0 #74 wainscot darkened too much (44.33 to 72), and the tile pattern is out of phase. Patches measure appearance and can straddle edges, especially at uncertain fits. They cannot establish lighting accuracy in isolation.

Rebuilt both light assets (30,508 triangles, 1,555 charts), passed lint, types, build, 93 tests and all 28 browser routes. The close reading of V4 #6411–6428 also shows a second low, dark-edged opening against patterned wallpaper.

The east furniture revision passed 95 tests and the 28 browser routes. The station tests cover both sprint directions, three firing heights, the desk knee gap, thrown objects and cover. [East color samples](reference/watch.csv) compare median sRGB patches on the same cameras before and after moving and relighting the equipment. Mean absolute channel error fell from 85 to 2.67 at the rack and from 115.67 to 3.67 at the drawers. The lit floor still misses by 75 on camera 51. Floor shadow error rose from 14.67 to 40.33 there. The source includes motion, HUD, weapons and compression. The comparisons omit those overlays in the build.

### Exterior comparison

The [21 sampled areas](reference/court.csv) use cameras 54–57 at 640 × 360. The reference images stay local. Run `python tools/tones.py <local references> <old camera directory> <new camera directory> --court`. The local folder layout for these cases is v5ref598.png and referenceN/frame.png for V1 and V2. The pre-change capture uses aa8657f with only the four new camera entries and FOV values backported. Absolute channel error at the shutter on camera 55 fell from 188.33 to 25.67. At the V5 planter and tile it fell from 123.33 to 12.33 and from 57 to 11.67. Camera 56 has the left and right jambs near 268 and 310. The shutter on 55 begins too far left, hiding part of the siding. The sunlit plaster in the damaged V1 near view is 80.33 off, previously 53.33. Bright floor glare is understated. The comparison does not grade the sky through white-clipped regions, and no reference color LUT is applied.

The baked update passed 97 tests and the browser replay suite. Two early lighting checks flagged the old 1,825-row texture while the new data was still being generated. Both passed after the last baking step produced 1,824 rows. Check the [well](evidence/atrium.jpg), [balcony](evidence/balcony.jpg) and [east scaffold](evidence/scaffold.jpg) from the separate inspection cameras. The new court tests include both directions through the opening, blocked shutters, unbroken walls and a crouching shot across the void.

### Operators at the window and across the atrium

`node tools/actors.mjs .cache/actors` compares stationary scripted poses at 960 × 540. See the [visor](evidence/actor-visor.jpg), [crossing](evidence/actor-window.jpg), [team colours](evidence/actor-back.jpg), [sprint](evidence/actor-sprint.jpg) and [far side of the atrium](evidence/actor-distant.jpg). The detailed model adds a respirator, comms gear, webbing, pack and clothing seams in the existing skinned draw. The observer sees local baked light and a coarse glazing visibility check. A simpler mesh replaces fine details below 72 projected pixels on Balanced and High or 156 on [Low](evidence/actor-low.jpg). The return threshold is 12 pixels higher to avoid switching on each step.

| Whole scene | Earlier triangles | Revised triangles |
|---|---:|---:|
| Two operators close | 203370 | 208930 |
| Across atrium | 180098 | 174832 |
| Same corridor on Low | 194350 | 184106 |

All 100 tests passed, including 852 arm joint centres in 142 poses, clearance at four wall positions with all three weapons and the sprint-to-aim sweep. Joint centres check pose agreement. A sphere chain can still miss a strip of sleeve or cover empty space inside a bent elbow. The 28 browser traces completed after the change.

### Spawn safety and seat handoff

`npx tsx tools/spawns.ts` shuffles eleven players around 26 authored points every 30 ticks and marks an additional point dangerous. Player positions, facing angles and firing times use a separate random stream. The game tracks recent positions using its actual decisions. A point counts as visible when an opposing eye has a clear ray to the new head or chest. Facing means within 1.1 radians either side of the opponent's aim. Shooting also requires a shot within 0.30 s. The trials cover post-death selection, excluding round openings.

| 2,400 placements each | Visible | Facing | Shooting | Within 2 m of marked danger | Consecutive repeat | Free, supported |
|---|---:|---:|---:|---:|---:|---:|
| Earlier rule, seed 883 | 21 | 12 | 7 | 53 | 68 | 2400 |
| Rank by risk, shared history cost | 11 | 0 | 0 | 24 | 100 | 2400 |
| [Separate death and spawn costs](evidence/spawns.csv.gz) | 11 | 0 | 0 | 27 | 51 | 2400 |
| [Held out](evidence/spawns-held.csv.gz), SEED=104729 | 23 | 0 | 0 | 32 | 59 | 2400 |

A visible point may still win if the alternatives are occupied or exposed. Static checks reject unsupported footprints, walls and isolated navigation nodes. Enemy field of view, firing, nearby live grenades and occupancy take priority. The second pass weights distance from nearby engagements, routes out, friendly spacing, recent danger and repeats. In 96 more rapid deaths the selected site matched the least exposure across all free alternatives. The simulation uses current opponents, without forecasting their movement. The shortest enemy distance on seed 883 decreased from 4.77 to 3.07 m. A corner can separate two close spawns.

In `COUNT=32 LIMIT=20 npx tsx tools/balance.ts` on seeds 9742–9773, deaths inside two seconds of a new life dropped from 58 of 1,141 to 52 of 1,144. Median duration rose from 37.16 to 38.62 s. The revised run split 16 wins each, 573–571 kills. This small sample cannot establish competitive balance.

A ten-second duel ended at tick 1200 with 1–0. Both Chromium contexts agreed on 276 common snapshots and all five shot IDs. The second player returned behind cover. The first reloaded. Both saw a reset, a bot take over, the returning client take its seat and movement on the peer. The client now inherits the seat's current life without a free respawn on reconnect. All 103 tests, lint, type checks and the instrumented Vite build passed.

### V5 return route

The wall behind the stair meant a route near the end of V5 was missing. The [new flights](map.md#stairwell-and-timed-roof-route) permit a complete turn, roof exit and jump using normal inputs. Run `npx tsx tools/stairs.ts` for 46 launch ticks by 19 headings, using the same arrival state every time. The first attempt with just the coping stopped the runner 0.32 m from its near face. Compare [before slats](evidence/stairs-early.csv.gz) and [after](evidence/stairs-new.csv.gz). Opposite roof contacts increased from 0 to 25 of 874. Straight takeoffs 36 through 40 ticks after the upper doorway landed. Some earlier oblique jumps reach a side balcony. The labels distinguish the first contact from subsequent recovery. No capsule failed its clearance check. This sweep intentionally includes misses.

`tests/stairs.test.ts` records 20 rises, a maximum eye displacement under 5 cm per tick, the first warning at tick 71 and the full path with a 35-tick braking interval at the door. V5 6775–6857 spans 2.736 s with roughly one frame uncertainty. The fitted interval is 2.742 s. Without braking it is 2.408–2.442 s. Timing the pause to this example makes it an in-sample check. Separate tests cover turning back, falling short, the three-second limit and clean respawn. A full 72,000 tick bot run with this geometry produced 6,217 shots, 600 eliminations, six rounds, 23 room labels and no void deaths or invalid supported positions. All 28 browser action traces and 107 tests passed after rebaking both lighting fields.

### Online firing and agreement

[West player at tick 1000](evidence/live-tide.jpg) · [East player at tick 995](evidence/live-ember.jpg) · [Ten-shot measurements](evidence/network-cues.csv)

The server runs a single room at 120 simulation steps per second and targets 30 snapshots per second. The command and snapshot tests use separate browser contexts on loopback. A command releases all held inputs on pointer unlock. New connections inherit the current seat. A short silence repeats held state without repeating button edges. At 100 ms of silence it releases the holds. Commands are scoped to a round and life. Snapshots include a sequential tick and an acknowledgement. Remote poses interpolate over the measured snapshot interval, clamped to 16–80 ms. Death, respawn, teleport and round transitions do not blend. The client replays up to 48 unacknowledged inputs after correction. The server bounds its queue to 32, consuming at most one per step. The server waits when four snapshots have not yet been acknowledged. A client confirms receipt after parsing. Final scores bypass throttling once per round. A backed-up socket skips poses and retains at most 128 effects. These limits can discard older inputs and effects under severe congestion.

The owner's immediate prediction emits a local sound and muzzle flash. The confirmed shot supplies the trace, impact, hit cue, damage and score. A rejected prediction can still make a sound. Only the authority updates the official ammunition count. Shot rewind is zero. Ten single presses, with 80 ms added only to the firing browser's incoming snapshots, measured median time from the prediction call to the first cue in the effects queue of 118.55 ms before prediction, 0.30 ms with prediction and 0.60 ms after the server changes. Median confirmation was 120.60 ms in the last run. All ten produced one flash and one contact. Each client reported 25 rounds left. This is software timing and excludes actual audio output, display and scanout.

One early test grouping events by 260 ms windows reported two identities in a window. A stress run reproduced a 290.2 ms delay and a missed prediction with the simulation frozen between individual presses. The revised test pairs events by identity. With continuous idle ticks and deliberately delayed collection across pairs of trigger pulls, 304 commands were acknowledged and all ten shot keys, previews and contacts agreed. Paired collection intentionally inflates its timing numbers. The separate live run uses normal browser draws and keys.

Before limiting the number of unacknowledged snapshots, in a 10-second duel both clients agreed on 274 common server samples and all seven authoritative shot event IDs. Both saw movement, death, a reload, respawn, the 1–0 result at tick 1,200, restart, bot substitution and a returning seat. In two independent live Chromium processes on Low with ten bots, both clients agreed on 714 full player snapshots through 11–12 at tick 3,600. Both received 929 unique event IDs. Each window captured and released the pointer, advanced 90 locked frames and issued 160 inputs. These tiny 512 × 320 software-rendered windows were severely frame limited. The wall time exceeded the simulated round duration. Some low-priority sound layers were culled. No local shot sound was reported lost.

Run `npx tsx tools/wire.ts` for 360 measured updates after 60 warmup updates. Formatting the 12 packets separately took 1.619 ms median and 4.186 ms p95. Sharing the full-precision body took 0.087 ms median and 0.537 ms p95. These are synchronous serialization costs. The mean first-seat payload grew from 10,680 to 13,327 bytes. The server offers per-message deflate. A separate level-two raw deflate estimate is 2,980 bytes per frame before protocol overhead. Actual bandwidth also depends on negotiation and framing.

### Avoiding a stalled roof crossing

`npx tsx tools/patrol.ts` tracks a six-round group from seeds 9742–9747. Every 100 ms it checks progress of a grounded bot without an active target, mantle, slide, recent shot or reload. A sample counts as stalled after 1.5 seconds within a 0.36 m radius. These overlapping samples measure time spent waiting and include intentional stops.

| Revision | Stalled samples / eligible | Longest | Blocked muzzle / shots | Falls |
| --- | --- | --- | --- | --- |
| Before | 156 / 40,641 | 7.8 s | 187 / 5,104 | 0 |
| Restrict ledge steering to combat or absence of a path | 65 / 41,814 | 2.2 s | 239 / 5,248 | 0 |
| Also wait for mantle reach and allow the supported descent | 43 / 36,488 | 2.1 s | 182 / 5,433 | 0 |

At the inner corners around X ±4, Z 3, anti-fall steering opposed a safe path. Its lateral pressure kept the bot off the first tile. A second failure occurred when a bot jumped before its hands could reach the rail. The fixed-goal test in `tests/patrol.test.ts` drives 24 combinations of side, band, access via the balcony or along the tiles. Originally 4 reached the intended endpoint within 830 steps, 16 with the steering fix alone and 24 after both changes. All final arrivals were within 41 cm without an unplanned jump.

Reproduce the online timing checks on a test-instrumented build. In one terminal run `VITE_TEST=1 npm run build && TEAM_SIZE=1 MATCH_SECONDS=10 SCORE_LIMIT=2 PORT=5184 npm run serve`. In a second terminal run the following separately while the room is otherwise empty.

```sh
URL=http://127.0.0.1:5184 node tools/duel.mjs
URL=http://127.0.0.1:5184 node tools/latency.mjs
URL=http://127.0.0.1:5184 LUMP=1 node tools/latency.mjs
```

For a live match start `MATCH_TRACE=.cache/state.ndjson TEAM_SIZE=6 MATCH_SECONDS=30 SCORE_LIMIT=24 PORT=5208 npm run serve` with the same test bundle. Create `.cache` first. Run `MATCH_TRACE=.cache/state.ndjson node tools/live.mjs .cache/live` for both browser processes. The local journal is optional and writes each complete broadcast state to disk for the duration of the test. Omit the variable on both processes in normal play. A shipping build uses `npm run build` with no VITE_TEST variable.

### Slow clients and restarts

In the original live run above, and again with a 13–14 finish, the restart request was observed on the wire while both windows were still on the old round after 60 seconds. Sending the same final snapshot continuously made this worse. In the new test, each browser may receive a different subset of ticks. Compare each full state against the server journal, check equality on all common ticks, and compare every event from the first common ID. The two earlier screenshots show [Tide](evidence/live-tide.jpg) at tick 1000 and [Ember](evidence/live-ember.jpg) at tick 995.

With acknowledgements, the two-seat rerun had 275 common samples and seven shot IDs in agreement. The 80 ms test measured a median 0.45 ms to enqueue a local cue and 112.7 ms to the confirmed contact. A concurrent stress run with two more browser processes playing a live 12-seat match delayed one confirmation to 597.6 ms. It produced all ten authoritative contacts and exactly ten flashes with correct ammunition, but only nine immediate previews. In that same run the bot match ended before the slow windows completed the unlock and resume sequence. The test now takes its screenshots after resume. Neither severe CPU contention nor arbitrarily delayed input is a supported latency target.

In the isolated live rerun all 91 and 84 received states matched the journal. Both browsers agreed on all 13 shared ticks, the entire 876-event stream and the 10–17 finish at tick 3,600. They issued 571 and 417 inputs with 162 and 126 movement commands, released the pointer once each before the final score, and drew 53 and 52 locked frames. One window requested a restart. Both observed round 4 after round 3. The browser making the request captured its pointer again and the other window stayed at Resume. This run took about 50 seconds including startup. Both mixers reported zero local misses, with 412 and 310 lower priority layers skipped. This demonstrates synchronization and restart under severe rendering load. It does not demonstrate a smooth match on this machine.

Repeating the paired collection case without the live match acknowledged command 314. All ten previews, flashes and contacts passed. The slowest collected confirmation measured 535.1 ms. [Raw cue times](evidence/network-cues.csv) retain both runs.

## Cover and visibility

The navigation graph now searches up to four ordinary floor links for cover when a bot with a recent visual observation is badly hurt or starts reloading. It checks the head, shoulders and chest against the last position it saw. It can walk behind a wall or get down behind a counter. A noise alone cannot select a hiding place. The bot may still be hit on the way there or by a flanker. A retreat lasts about one second, longer on reload. No special movement or damage rule applies.

`npx tsx tools/shelter.ts` and `SEED=104729 npx tsx tools/shelter.ts` compare ordinary combat steering to this retreat on identical open sightlines. The injured character starts facing a stationary threat with the reaction delay already met. The test suppresses shooting. At 102 ticks, 0.85 s, the sightlines broken were 2 → 143 of 175 in 13 rooms and 1 → 124 of 175 in 12 rooms. The two tests selected 241 standing positions and 26 prone ones, no crouch positions. No invalid or falling endpoint. A separate test starts empty, actually reloads and moves behind a jamb.

| Full simulations | Earlier steering | With retreats |
|---|---:|---:|
| Unopposed stalls in six rounds from 9742 | 43 of 36,488 | 43 of 41,740 |
| Same check from 104729 | 50 of 37,354 | 46 of 41,592 |
| Longest stall, both groups | 2.1 s | 1.8 s |
| Falls in those groups | 0 | 0 |
| 32 races to 20, wins by side | 12–20 | 14–18 |
| Deaths within two seconds of spawn | 59 of 1,170 | 44 of 1,157 |

Use `npx tsx tools/patrol.ts` with each seed and `COUNT=32 LIMIT=20 npx tsx tools/balance.ts`. The first 100 ms sample after a retreat starts can include travel. Of 3,332 samples taken during retreats, 2,016 were already out of the remembered sightline. A bot was exposed to at least one live enemy in 448 of 1,137 sampled reload poses. The two sides still vary across seeds. The rolls after the initial state can diverge where these decisions affect the match.

The short search increased the cost of sight tests. The game now walks the 2 m grid up to the first obstruction for yes/no visibility. The closest-impact query still handles projectiles. In `npx tsx tools/sight.ts`, 375 of 2,048 lines were clear in both methods. With five warmups and 24 timed batches, median batch time fell from 33.281 to 3.240 ms. Separate regression cases include 12,000 randomly oriented segments and 2,772 grid, vertical, corner and zero-length queries.

The six-round check at seed 104729 produced identical counts, location rankings and occupancy totals before and after this optimization. In a 72,000 tick `npx tsx tools/sustain.ts` check both versions visited 23 areas and completed six rounds, 5,629 shots and 576 deaths with zero falls and zero invalid grounded positions. Tick cost in ms at median / p95 / p99 measured 0.149 / 2.126 / 8.272 before and 0.100 / 0.820 / 2.207 after. Other jobs were active during both traces. These CPU times exclude rendering.

The V6 material pass used samples 4504, 4537 and 4552 at 150.13, 151.23 and 151.73 seconds on the viewer grid. For [nine corresponding patches](reference/ductcolor.csv) median absolute RGB channel error across patches fell from 18.33 to 3.67 and worst from 46.67 to 12.67, 0–255 units. The first panel change made the ceiling too bright at 29.67. Darker overhead lining reduced this to 0.67. This is a surface fit on selected pixels. It does not measure whole-image agreement. Use `python tools/ductcolor.py viewer-png-directory before-directory after-directory` with V6 PNGs named by seconds with nine decimal places and free camera runs before and after the lining change. The baked scene has 49,928 triangles in the indirect solver and 1,358 direct occlusion proxies. The 123 tests include replay of every tick in both directions.

## Low graphics and foreground timing

The old Low preset still ran much of the surface shader on every fragment. The smaller program reads both traced diffuse terms, uses the same chart coordinates and keeps fog and a vertex approximation of the firing flash. It drops relief, the reflection field and per-pixel practical lights. A second change keeps static vertex buffers and streams a subset of visible indices. Triangles are grouped by spatial cell and room. Large triangles and those outside the measured height range get no extra room rejection. Two-sided foliage bypasses backface rejection. Switching out of Low restores the original index and draw range.

On the same CPU and Chromium described above, the [paired trial](evidence/readback.csv) compares `5a04e37` with this change in two runs of 18 frames each per build, in reverse order on the second pair. Run the current `PASSES=full COUNT=3 URL=http://127.0.0.1:5173 node tools/split.mjs .cache/readback` script against each server with a `VITE_TEST=1` build. Six poses of one fixed match, 1920 × 1080 viewport, Low 720 × 405. The elapsed interval includes a synchronous one-pixel GPU readback. Other builds and browser trials were stopped for these samples.

| Low, 36 samples each | Original | Revised |
| --- | ---: | ---: |
| Median elapsed in ms, averaging middle two | 438.0 | 249.55 |
| p95 elapsed in ms | 870.8 | 623.4 |
| Median CPU submission in ms | 5.8 | 8.3 |
| Mean draw calls | 102.33 | 102.33 |
| Mean triangles | 205,877 | 87,799 |

The CPU submits more slowly. Savings come from the work done after submission. Synchronized times on this host do not predict hardware GPU performance. See the separate continuous test for actual frame intervals.

`node tools/cull.mjs .cache/cull` checks the same diffuse shader with filtering disabled and enabled in the same browser. Originally, changing draw order caused a 44-pixel patch at camera 49. Keeping the original order reduced that difference to zero. [66 fixed views](evidence/cull.csv) at 640 × 360 submitted 10,015,294 vs 2,510,492 triangles in total. Five pixel locations out of 15,206,400 disagreed, at most one per view. Maximum single channel error 94. No GL errors. This test does not cover all possible peeks.

### Missed frames

`node tools/pacing.mjs` keeps browser timers, pointer lock and Web Audio running while withholding animation callbacks. Run against an instrumented server, with `BASELINE=1` to collect old results without the new assertions. In about one second, four press/release pairs 250 ms apart resulted in zero ticks and no shots during the interruption at `5a04e37`. With the same inputs, the foreground timer advanced 123 ticks in 1,018 ms with four shots and four reports. Local pause then advanced zero ticks in 500 ms.

The draw callback and a timer share one monotonic clock. Events go to audio immediately and are queued once for presentation. The timer only services the match if the last update was at least 16 ms ago. Unlock clears it and a fresh capture discards any time spent away. A visible, captured offline game can process up to 60 overdue ticks. Online prediction keeps its 15-tick limit and leaves commands queued while 48 inputs are outstanding. Five-second ordinary Low samples dropped 3.775 s before, 1.971 s with the timer and new shader, and 0.148 s with the larger local budget. Endpoints can straddle a delayed frame. Rendering and main-thread stalls can still delay input.

### Atrium sprint regression

`npx tsx tools/atrium.ts .cache/roof.csv` drives the 120 Hz controller. Create `.cache` first. `KEYS=1 npx tsx tools/atrium.ts` restricts movement to forward sprint, two jumps and yaw changes capped at 0.088 rad/tick. All four mirrored runs completed in both modes. Repeating both input sets using the pre-change controller resulted in eight misses on the fast route. Slow climbs still pass. The tests also compare the head and upper body with a standard jump, check the center of the guard and deliberately miss a roof landing.

With `KEYS=1 SWEEP=1`, 763 of 1,488 variations across initial steering, two takeoff positions and the angle and timing of the turn made two jumps and finished within five seconds without a failed body or eye clearance check. Median among these completions was 2.142 s. The sweep includes intentionally bad approaches. It does not estimate a human success rate. A direct sprint over the center of the shaft is still lethal.

Holding a folded stance during a running jump uncovered a second problem. Toggling prone at ticks 33 and 35 cleared the fold without moving the feet back. The top of the capsule rose from 2.5875 to 3.1355 m. On the corrected run the top stayed at 2.5875 m. A single press waits for landing. A second cancels the request. The [test](../tests/vault.test.ts) compares the hip joint, eye and top of the body to a free jump and checks lower-leg length. At tick 35 the hip dropped from an implausible 1.939 m to 1.719 m on the same trajectory.

## Browser frame intervals after the Low changes

[Raw results](evidence/performance.json) use headless Chromium 156 on Linux, ANGLE Vulkan SwiftShader on four AMD EPYC 9V74 virtual CPUs, 16 GiB RAM and **no hardware GPU**. Each trial uses a 1920 × 1080 viewport, a five-second warm-up and 12 simulated players. Times are frame intervals including the running simulation, scene, effects, weapon and HUD. The spectator benchmark catches up in fixed 120 Hz steps. It does not discard slow frames. Region and tick totals include warm-up. Measurements are samples from one machine.

| Trial | Buffer | Seconds / frames | Median / p95 / p99 ms | Over 50 ms | Calls / triangles, mean | JS heap MiB, first to last |
| --- | --- | --- | --- | --- | --- | --- |
| Sustained Low | 720 × 405 | 600.0 / 1,664 | 297.1 / 779.0 / 1,143.6 | 1,664 | 114 / 75,851 | 133 to 111 |
| Low | 720 × 405 | 90.0 / 331 | 256.9 / 470.4 / 591.9 | 331 | 112 / 77,604 | 135 to 110 |
| Balanced | 1920 × 1080 | 94.8 / 26 | 4,015.8 / 6,132.8 / 6,318.7 | 26 | 155 / 214,856 | 131 to 111 |
| High | 1920 × 1080 | 91.8 / 24 | 4,001.9 / 5,351.6 / 5,555.7 | 24 | 256 / 369,294 | 110 to 111 |

The sustained test at `87a439e` completed six rounds. After warm-up the match produced 5,256 shots and 553 downs. The camera visited the salon, surveillance room, north and south rooms, atrium and balconies. The heap samples settled around 105–111 MiB. Shader comparison and the courtyard bake shared CPU time during the longer test. The three shorter samples ran consecutively on the first court lighting revision without a concurrent bake or another browser test. There was light analysis and command-line work. They precede the final ridge, plaster tint and leg adjustments. The high-resolution samples are particularly small and different scenes were in view on individual frames. They do not establish a speed ranking for the two larger presets. Every preset missed 60 fps. Use hardware acceleration. The game selects Low automatically on a fresh profile with a recognized software renderer.

To repeat with an instrumented build, set `URL` to that server and run the following.

```sh
DURATION=600 ONLY=Low node tools/profile.mjs .cache/sustained
DURATION=90 ONLY=Low,Balanced,High node tools/profile.mjs .cache/presets
```

## Shutdown checkpoint on 19 December 2026

TypeScript, ESLint, all 129 tests and both Vite builds passed. The ordinary build emitted a chunk-size warning for the 815.74 kB main script (252.72 kB gzip). The [court bake](lighting.md#west-roof-and-court) is included. The 72,000-tick bot simulation in `tools/sustain.ts` completed six rounds with 576 deaths, zero fall deaths and zero invalid grounded positions. This was ten minutes of simulated time. The rendered frame intervals above came from separate runs.

### One continuous life

[Shot five](evidence/tour-burst.jpg) · [Far balcony](evidence/tour-landing.jpg) · [Every input and state sample](evidence/tour.csv.gz)

The instrumented browser and Node replay produced byte-identical CSVs. The script uses the original opening spawn, disables autonomous bot decisions and drives the regular controller with fixed inputs. It advances the game one tick at a time, with the display clock stopped. There are 2,331 ticks in the same life. After the slide, shots at ticks 454, 465, 475, 485 and 496 were fully aimed. The reload was still active at 581. A fire request cancelled the reload and the sixth shot left 29 rounds at 598. The player crouched, went prone behind cover, returned to a full 35, passed the gallery and bedroom and landed on the far balcony at X 15.572, Z 11.380. All 28 separate movement and weapon traces passed. The [66 Low camera pairs](evidence/court-cull.csv) averaged 152,753 triangles with filtering off and 38,272 with filtering on. Five individual pixels differed across all pairs.

To repeat against `npm start` from another terminal, run the following.

```sh
node tools/tour.mjs .cache/tour
NODE_ONLY=1 npx tsx tools/tour.mjs .cache/node
cmp .cache/tour/tour.csv .cache/node/tour.csv
gzip -dc docs/evidence/tour.csv.gz | cmp - .cache/tour/tour.csv
node tools/trace.mjs .cache/traces
```

### Ordinary production clients

[Client on Tide](evidence/production-tide.jpg) · [Client on Ember](evidence/production-ember.jpg)

A separate production output directory used the current source and available dependencies. The smoke test fetched all five served resources, matched their SHA-256 digests against disk and checked the decompressed lengths of both lighting fields. It verified that the diagnostic interface was absent, software rendering selected Low, pointer capture and pause worked, the HUD resized, two restarts succeeded and the quality choice persisted after leaving and reloading. No client or WebGL errors were reported.

Two independent Chromium processes joined opposite teams alongside ten bots. The server journal matched all 215 and 227 snapshots received by the clients. The 66 shared ticks agreed exactly. Both received the same 908 events in the shared interval and displayed 12–17 at tick 3,600. One client started the next round and both entered it. This exercised real rendering, pointer input and WebSocket traffic on loopback. Two people have yet to play together.

Stop the dev server. In a clean shell without VITE_TEST, run the following.

```sh
mkdir -p .cache
npm run build
PORT=5219 TEAM_SIZE=6 SCORE_LIMIT=24 MATCH_SECONDS=30 MATCH_TRACE=.cache/production.ndjson npm run serve
```

From the same checkout in a second terminal run the following. End the server with Ctrl+C afterwards.

```sh
export URL=http://127.0.0.1:5219
node tools/release.mjs .cache/production
PRODUCTION=1 MATCH_TRACE=.cache/production.ndjson node tools/live.mjs .cache/clients
```

Development stopped at the user's request before the independent fresh-clone walkthrough, held-out comparison and replacement recording. The linked WebM shows an earlier build. The two production stills and the tour captures above are from the shutdown revision.
