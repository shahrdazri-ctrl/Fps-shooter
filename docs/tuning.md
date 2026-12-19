# Tuning notebook

See [events](reference/events.csv) for measurements, [review](reference/review.csv) for sequence notes, [coverage](reference/coverage.csv) for gaps and [sim/tuning.ts](../sim/tuning.ts) for the live parameters. An index in a viewer note refers only to a viewer grid. The PTS columns stay blank for those rows. Observed values are readings, inferred values translate observations into a model, and chosen values are design decisions.

## Scope

V0 shows a green rifle coming out of motion on a balcony. In the viewer, the optic is already moving laterally before 43.88 s. At 43.71 s the housing centre is near (0.907,0.785) in normalized screen space, with a diameter around 0.264 of screen height. At 43.81 s the centre is near (0.747,0.730), but the housing is still small. Around 43.84–43.88 s growth becomes clearer. By 44.08 s the centre is near (0.554,0.528) with diameter 0.528. Around 44.21 s the housing first approaches a plateau at (0.506,0.500) and 1.02 screen heights. Damage and discharge later obscure it. The earlier lateral move could include sprint recovery. The visible rise is an estimated 0.37 s with substantial uncertainty about the input edge. The mid-rise diameter nearly doubles in about 0.13 s. Using the full image scale as camera zoom would move the walls too.

The chosen bolt-rifle rise is 0.370 s. The 120 Hz trace reaches full aim on the 45th tick of held aim (0.375 s). The rear ring is transformed in perspective using a separate viewmodel camera. A secondary camera supplies the magnified lens image. Background and lens magnification are separate choices. A sight does not replace the world camera. [Opening carry](evidence/opening.jpg), [high carry](evidence/sprint.jpg) and [carbine sight](evidence/sight.jpg) show three poses. The opening housing moved from approximately (540,237) with diameter 99 px to (528,217) with diameter 74 px, compared to (528,216) and 76 px in V0. The sprint thumb moved from approximately (410,102) to (455,86) versus (486,115) at V0 1.335 s. Sprint hand error still exceeds the 3% goal.

V0 reload candidates 5345–5415, 6485–6553, 9151–9215 and 9460–9530 span roughly 2.14–2.34 s. These small images time a change of silhouette. The precise ammo-transfer moment is unknown. The rifle uses a 2.4 s reload with a 1.63 s seat and an extra 0.26 s chamber step when empty. Those subdivisions are chosen.

## Automatic fire

| V1 display index | PTS seconds | HUD | Observation |
| --- | --- | --- | --- |
| 3399 | 113.300000 | 35 | Damage already visible |
| 3400 | 113.333333 | 34 | Flash |
| 3402 | 113.400000 | 33 | Flash |
| 3403 | 113.433333 | 33 | Medal and score, no decrement |
| 3405 | 113.500000 | 32 | Flash |
| 3407 | 113.566667 | 31 | Fire continues |
| 3410 | 113.666667 | 30 | Fire continues |

At 30 fps, four intervals in ten displayed frames give 720 rpm. Extending the run to the HUD changes between 3377 and 3413 gives 14 intervals in 36 frames, or 700 rpm. A one-frame endpoint error alone would give roughly 681–720 rpm. For an audio cross-check, take the first difference of the 16 kHz mono samples from 112.70 to 113.73 s, form 1 ms RMS bins, subtract their mean and compute autocorrelation. The strongest lag between 56 and 114 ms is 86 ms (r ≈ 0.307), closely followed by 83 ms (r ≈ 0.294). Mixed combat audio makes this weak evidence. The carbine changed from 720 to 700 rpm. The trace accepts 15 shots from tick 38 to 182 inclusive, exactly 14 intervals in 1.20 s.

The model carries fractional shot debt across consecutive shots in a burst. The first shot is immediate once ready. Trigger edges are buffered for 150 ms and semi-auto needs another press. A nonempty reload can be interrupted. Transfer is atomic at insertion. Swapping after an empty insertion preserves the requirement to chamber. Score and death notifications use separate events. The chosen 35-round capacity is a shorter gameplay magazine. V1 has more than 35 rounds earlier in the same burst.

Extending the ammo check backwards shows the first decrement at 3361 (49 rounds), with 29 left at 3413. Twenty periods in 52 displayed intervals give 692.3 rpm. At 700 rpm these periods would take 51.43 such intervals, within one frame. The original setting stays.

## Gallery sprint

V1 38.5–39.43 s shows a full-speed approach along the gallery. The door grows from 57 pixels wide at frame 1166 to 310 at 1180. Fit a straight line to inverse height (1166, 1169, 1172, 1175–1177) and separately to inverse width (the same six frames plus 1178–1181). With focal length 189 px, the assumed 2.4 m height and 1.38 m width yield roughly 8.25 m/s and 8.27 m/s. The projected plane lies just before frame 1183 on both fits. Width and height share scale and camera errors. A 10% change in assumed door size changes inferred speed by 10%.

Run `npx tsx tools/crossing.ts .cache/crossing.csv` for the [paired trial](reference/crossing.csv). Each run starts 2.25 m behind the TV arch, holds forward sprint on the ground and interpolates plane crossings between physics ticks. Frame 1156 is the estimated starting plane. The two jambs disappear near 1155 and 1182, about a frame before physical crossing. Allow 1–2 frames per endpoint. Dividing 7.30 m by 0.90 s gives 8.11 m/s. This is a calibration check on the same sequence, with a small yaw approximation near the last jamb.

| Ground target | Travel | Error vs 0.90 s | Median absolute width error, 11 samples | Worst |
| --- | --- | --- | --- | --- |
| 6.25 m/s | 1.168 s | +29.8% | 56.9 px | 317.0 px |
| 8.10 m/s | 0.901 s | +0.14% | 3.5 px | 27.7 px |

## Controller and loadout

| Setting | Value | Basis |
| --- | --- | --- |
| Simulation | 120 Hz | Chosen to keep individual steps short and fractional cycles accurate. Render cadence does not select the tick size. |
| Collider and eyes | 0.32 m radius, heights 1.80 / 1.24 / 0.70, eyes 1.62 / 1.07 / 0.52 m | Inferred human scale for standing, crouching and prone. V2 281.20 s has a give-up prompt and cannot calibrate prone. V6 361.10 s also has uncertain posture. |
| Walking and sprint | 3.55 and 8.1 m/s, crawl 2.21 m/s, crouch 2.83 m/s | Sprint inferred above. Air target 6.25 m/s with limited acceleration preserves double jumps. Other speeds chosen for short cross-room engagements. Rifle factor 0.93. Upright aimed 2.91 m/s. The V0 reverse thresholds still need a calibrated input match. |
| Acceleration and stopping | 29 and 36 m/s² at hip, 21 and 8.75 m/s² when aiming | Chosen to allow reversal over a short kitchen approach. Velocity is capped along the input vector. |
| Footfall travel | 2.18 m sprint, 1.27 walk, 0.91 crouch, 0.69 crawl | Chosen distances drive both sound and stride. |
| Slide | 8.46 m/s entry, 0.54 s, drag 1.38/s | Chosen for entry through the low passage and sideways cover changes. Eye follows an analytic damped step with rate 34/s. |
| Dive and jump | 7.2 m/s dive with 4.45 m/s up, 5.55 m/s jump, 18 m/s² gravity | Chosen for the roof and double jump. Low landing and failed leaps are tested. |
| Weapon timing | Carbine aim 196 ms, insert 1.12 s, reload 1.73 s. Pistol aim 147 ms, insert 0.82 s, reload 1.31 s. Swap 380 ms, nominal sprint recovery 106 ms. | Chosen for readable hand motion and responsiveness. The later compact comparison below evaluates visible aim timing. |
| Damage and spread | Carbine 27, bolt 112, pistol 39 before hit modifiers. Hip spreads 0.041, 0.075 and 0.032 radians. | Chosen against 100 HP. Hit tracing checks the muzzle against nearby cover. First shot kick exceeds follow-up kick. Spring constants and kick strengths are playtest settings. |
| Sound | Filtered noise and oscillators, pan, distance and occlusion filtering, limiter | Chosen synthesis. Supplies shot, mechanism, movement, surface and hit cues. No copied audio. |

The accompanying [test record](validation.md) explains the deterministic traces and their limitations. No model weights were trained.

## The low turn

In V1 the camera drops at 5843–5849 and passes the near plane around 5853 heading 81°. It turns left to face north and passes the second jamb around 5897. Using a 2.44 m standing opening as a scale anchor and three views around 5810, 5834 and 5837 gives a separation near 2.61 m and a low width near 1.38 m. The model uses 2.58 and 1.34 m. The lintel at 1.19 m leaves clearance only when prone. The apparent height near 1.28 m depends on which edge of the trim is read.

[The jamb series](reference/duct.csv) uses the difference of the tangents of the two edge angles relative to north. Divide assumed width by that difference to estimate normal distance. Run `npx tsx tools/lowpass.ts`. Estimated approach speed was 2.12 m/s on 5870–5890 and 2.29 on 7477–7488, uncertainty at least 0.3 m/s. Both informed the final 2.21 m/s. The second approach stops inside. The first has an appreciable turn and a clipped final edge. The straight simulation starts at the first estimated distance with velocity already established. Median / worst absolute residuals in metres changed from 0.094 / 0.529 to 0.226 / 0.321 on the first and 0.244 / 0.377 to 0.051 / 0.068 on the second. The initial residual worsened on the turn. Neither trial independently measures acceleration or crouch speed.

## Measuring the eye through a slide

[Vertical lines](../tools/eyeline.py) provide pitch and roll with fixed focal length. To remove tilt, rotate the left jamb back around the principal point, then subtract pitch from the angles to its foot and lintel. The eye fraction is the foot's tangent divided by the difference of the two tangents. The scale assumes a 2.40 m opening. The [source measurements](reference/eyeline.csv) contain the input coordinates, angle estimates and a second calculation without zoom. Treat the results as estimates with roughly 0.12–0.15 m uncertainty. Distant lintels and nearly vertical lines make small changes noisy. V2's short sight lift is especially uncertain. Testing a peak focal length of 219 px against a constant 187 px changes the estimate by up to 8.5 cm.

[Replay before](reference/slide-previous.csv) and [after](reference/slide.csv) with the same button sequence. The threshold for the reported comparison is 20 verticals within two pixels and an unobstructed reading. The omitted rows stay in the tables. The simulation column measures the physical eye at each source time before small presentation offsets.

| Approach | Readings used | Median / worst absolute height error before | After |
| --- | ---: | ---: | ---: |
| V1 1166–1177 sprint | 12 | 0.167 / 0.303 m | 0.039 / 0.118 m |
| V2 1131–1160 slide and brief aim | 22 of 30 | 0.347 / 0.650 m | 0.028 / 0.100 m |
| V1 5508–5528 different rifle | 21 | — | 0.045 / 0.264 m |

The first two sets informed the sprint eye of 1.435 m and low slide eye of 0.874 m. The last is an independent check. The greatest difference there is at 5508, immediately past the arch. The left arm and weapon start coming down before the bedroom. The simulated depth at 5528 was 2.03 m versus about 1.65 m from apparent jamb height. Preserve that discrepancy rather than extrapolating through a deceleration.

V2 shows the barrel dropping at 1131 while moving through the arch. During the low part at 1140–1143 the camera stays above a crawl. The measured recovery crosses approximately 10%, 50% and 90% of the return to sprint near 1145, 1149 and 1154. The controlled run starts a slide at 1133.5 and holds aim from 1142 to 1147. It crosses in 1.034 s against about 1.033 s measured. Both endpoints have 1–2 frames of uncertainty. Keeping the physical slowdown and changing the eye separately preserved the timing. The eye rises toward 1.15 m after 0.344 s, with an overhead ray limiting the lift under a lintel. Under the duct the player finishes in a crawl.

[Another check](reference/counter.csv) uses V0's half-height return during a slide, with a 0.99 m work surface. The onset is uncertain. Starting on samples 58, 60 or 62 gives median errors of 6.1, 3.6 and 8.3 cm and worst errors of 16.7, 11.0 and 16.6 cm respectively. The last few points overlap the beginning of a zoom. This checks the vertical curve only. The original timing here comes from the viewer.

## Cadence

[The bracelet track](reference/rhythm.csv) isolates the gold band against the dark sleeve. Dense wood and an offscreen wrist can fool the detector. A second measurement uses 125–310 Hz peaks in 30 ms windows of mono audio, every 5 ms. On V1 the wrist reaches three clear high points at frames 5500, 5508 and 5517. Nearest sound peaks are 8 ms earlier, 50 ms later and 5 ms later. Listening to 5480–5546 confirms a run of distinct impacts. Five candidates across the run give four intervals of 310, 325, 255 and 280 ms. Other runs include a voice or nearby players. These timings do not isolate a universal boot sound.

At a simulated 7.53 m/s the chosen 2.18 m step gives 0.289 s between contacts. Chromium measured 34–35 ticks at 120 Hz after the change, previously 26. The interval shortens to 32–33 ticks at full carbine sprint. Stride integrates supported distance, blends with speed, and freezes in the air and during slides. The same contacts drive directional audio. The support hand rises near that contact. V0's green weapon has a different grip from the ten-round rifle in V1. The latter informs cadence, not absolute wrist position. In V0 the exposed thumb moves about 90 pixels vertically. Our scoped weapon's wrist proxy travels roughly 81 pixels peak-to-peak on the scripted sprint, previously 28 pixels. These are different anatomical points.

Reproduce after running the local analyzer with the two directories in the [reference notes](reference/README.md).

```sh
python tools/eyeline.py ../sources > .cache/eyeline.csv
python tools/rhythm.py ../sources ../analysis > .cache/rhythm.csv
npx tsx tools/glide.ts .cache/slide.csv
npx tsx tools/counter.ts .cache/counter.csv
```

### Sighted movement and stopping

In V1 Gunfight, an automatic with a circular sight moves down the tiled landing and approaches the bedroom from the balcony. Its background focal length is different from hip fire. At 640 × 360, the landing at 206–248 gives a median 298.4 px (middle half 288.8–305.5). The balcony at 1399–1456 gives 294.1 px (244.8–315.9). Fits close to head-on are weak in isolation. The opposite approach with the heavier 50-round gun at 2451–2473 gives 263.4 px and slower travel. That setup is excluded. The first carbine fit used 1.599× focal scaling for 298.0 px at the default 88° vertical setting. The separate viewmodel projection stays fixed. The previous fixed 8° reduction gave only 214.5 px.

Reproduce [floor measurements](reference/ground.csv) with `OPENBLAS_NUM_THREADS=1 python tools/ground.py ../sources`. Pyramidal Lucas–Kanade tracks candidate floor patches over 3 or 4 display intervals. Reject tracks with more than 1.05 px round trip error, then intersect the start rays with a horizontal floor. Fit translation and small angle corrections by robust reprojection, with architectural directions as priors. Retain windows with at least 12 tracked corners and over 53% within 1.75 px. Rails, the gun and the player's own shadow can contaminate the estimate. Windows overlap. Speed assumes a level 1.62 m eye and fixed zoom over each window. Neither the stick position nor the exact release is visible.

Use `npx tsx tools/stop.ts .cache/brake.csv` for [the current trace](reference/brake.csv). The [baseline](reference/brake-before.csv) used 2.059 m/s, braking at 36 m/s². Hold a diagonal on the terrace, then release near frame 1411. The new run brakes from 2.90 m/s over about 0.47 m. It comes to rest at 1421, with very small visual motion around 1424–1427. Changing inferred release by two frames moves the mean absolute error from 0.236 to 0.406 or 0.289 m/s. A continuing diagonal on the landing checks speed in another room. Both sequences informed the choice.

| Clip at a 300 px focal length | Retained windows | Median sustained speed | Mean absolute speed error before → after | Largest error before → after |
| --- | ---: | ---: | ---: | ---: |
| V1 1401–1429 terrace | 24 | 2.83 m/s before braking | 0.921 → 0.236 | 2.188 → 0.548 |
| V1 229–248 landing | 14 | 3.24 m/s | 1.177 → 0.384 | 1.487 → 0.662 |

At focal lengths of 270 and 330 px, the new mean errors on the terrace are 0.326 and 0.351 m/s. At a fixed 300 px but varying eye height from 1.45 to 1.72 m, the mean error at those endpoints is 0.277 and 0.279 m/s. These alternatives also improve on the baseline. Directional factors, aimed acceleration and the dead zone are engineering choices. Side and back sprint targets are 96.9% and 93.1% of forward speed. A small dead zone below 0.02 prevents analog creep. Hip braking remains quick above established aimed speed.

### Near cover

[The world bore](../sim/barrel.ts) follows the direction of the sight before applying spread, with a weapon-specific sight height, forward reach and hip offset. Values are chosen relative to the three rig dimensions. A 16 mm sweep tests the line from the eye. A second ray from the clear tip to the selected target catches a lip farther forward. The shot event carries its own muzzle and endpoint to remote flash, smoke and impact playback. Orange marks near the reticle warn of a close obstruction. A shorter visual rig with the same angular sight alignment retracts into the shoulder. Its position is excluded from authoritative shot evaluation. Brass and sparks use swept contacts, including sloped roofs.

### Traversal choices

The 120 ms jump buffer retains a press at tick 69 for a level landing at tick 73. A press at tick 46 expires. A second jump spends up to 9.5% vertical impulse with a linear 0.96 s recovery, retaining enough height for successive balcony launches. The 213 ms low hold separates tap from dive. A shared 880 ms cooldown prevents repeated launch. These are design values, tested with [deterministic input](../tests/stance.test.ts).

The [rear clearance model](../sim/footprint.ts) sweeps 1.26 m behind the shoulder capsule at radius 0.277 m. Boots tuck when the path is short. Aiming past a wall rolls the shoulders with a 16/s blend. Yaw stays under player control. The hit volumes and third-person knees follow the same available length. This remains an approximation for poses tightly folded against a wall. The 450 ms climb validates 24 swept chords, checks support from above and rechecks at 120 Hz. The support palm plants between 13% and 35% and releases by 59%. At takeoff a mantle interrupts reload, with any seated ammunition preserved. An empty chamber still requires closing after the climb.

### Compact optical fit

V1 6828 identifies the Jackal loadout with the rectangular window. The 30-round and heavy optics in earlier rounds are separate. The Kestrel keeps the custom magazine and cadence, with this smaller window and its associated zoom. [Architectural line fits](reference/compact-focus.csv) give a median focal length of 189.469 px over 22 usable samples in 6991–7028 and 255.384 px over 13 usable samples in 7034–7046. Zoom now uses 1.354× instead of 1.599×. The idle view down the arch has poor vanishing-point support and was excluded from the focal estimate.

[Run the comparison](../tools/compact.mjs) against a dev server with `node tools/compact.mjs .cache/hold.csv`. At 640 × 360 the projected center of the rear window is compared to its visible outline. Width uses two rear edges 68 mm apart. Source picks have about 6 px uncertainty at rest and up to 15 px in motion. The width of the whole silhouette also varies with yaw. See [previous](reference/compact-before.csv) and [fitted](reference/compact.csv) ticks. This isolates the pose with constant heading and simulates the inputs at 120 Hz. Firing, hit effects, the changing view direction and the source's underlying inputs are uncontrolled differences.

| V1 action | Samples | Previous median error, px | New median / worst, px | New median width error, px |
|---|---:|---:|---:|---:|
| Idle 6828 | 1 | 86.59 | 10.40 / 10.40 | 1.25 |
| Raise 7028–7035 | 8 | 64.45 | 8.29 / 12.41 | 9.99 |
| Release 7047–7053 | 7 | 55.93 | 15.62 / 28.31 | 11.83 |
| Separate slide 7098–7107 | 10 | 6.18 | 5.73 / 70.71 | 28.23 |

The first trial put the resting point at (433,191). Lowering it another 4 mm improved both moving fits while increasing idle error from 7 to 10 px. Centering precedes the close approach. X passes about 10%, 50% and 90% by 7029, 7030 and 7032. The reference centers in about four frames, enlarges toward the eye through 7034 and has a small left overshoot. The controlled path goes from U 433 to 408, 362, 332, 322 and 320 over five intervals. On release a separate weight lowers the stock. Phase survives reversal, including a single tick of aim. All slots are exercised at every partial tick by [this test](../tests/aim.test.ts).

On the slide, high carry begins dropping at 7096. Six ticks of aim before the first legible window at 7098 are inferred. Center error clears the 19.2 px threshold after the first sample, but the simulated housing is already 101 px wide at 7102 versus roughly 41 px. It reaches its final size about four frames early. The late correction to release and a shared 4 mm vertical adjustment followed the first slide evaluation. The approach timing was held fixed. This is not a blind test of the entire pose.

### Support hand

[V0 rifle sprint](evidence/sprint.jpg) targets the visible thumb at (486,115) and (447,56) on samples 40 and 48. These are inferred trough and crest poses over eight viewer intervals. On the first articulated build at full motion, the simulated thumbnail rose above the image. The projected tip errors were 58 and 76 px. Moving the stock down and adjusting the lateral and vertical travel for the default 76% motion setting gave (487,115) and (455,58). The two points are fits. Forearm rotation and the exact finger curls are authored. V1 6869 shows the compact vertical with an exposed grip, so its [sprint](evidence/rush.jpg) releases the support hand. V2 2881–2885 shows the hand on its return arc.

The 335 and 314 mm segments swivel about a shared pole, with shoulder travel for the close lens. Bones drive the rolled cuff, inset dial, gathered sleeve, thumb and finger crease loops. The glove retains a partly exposed thumb. The rifle flattens the support palm, the pistol overlaps the hands and the compact wraps the vertical handle. There is no dynamic finger collision solver. Compressing the rig against a wall or crossing the thumb over the wrist can produce glove overlap.

### Reloads and return to fire

The [timelines](../sim/handling.ts) sample the same 120 Hz player fields in both rigs. Times in seconds are chosen, with these measured constraints.

| Weapon | Release latch | Out of view | Present | Seat | Partial grip | Partial ready | Empty close | Empty ready |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Kestrel | .268 | .532 | .777 | 1.120 | 1.504 | 1.730 | 1.738 | 1.990 |
| Morrow | .473 | .812 | 1.200 | 1.630 | 2.105 | 2.400 | 2.457 | 2.760 |
| Lark | .177 | .411 | .541 | .820 | 1.132 | 1.310 | 1.330 | 1.577 |

V1 7160–7207, 238.667–240.233 s, shows the compact at empty. Frame 7164 starts the roll, the hand reaches the well near 7168, the rail peaks at 7173–7175 and settles through 7188–7195. The grip is occupied again near 7206. There is voice overlap, damage and a round ending. High-pass transients around 0.16, 0.26, 0.855, 1.24 and 1.34 s after 7160 support a multi-part action but cannot establish the exact fill tick. The Morrow timing uses the upper end of V0's visible durations, leaving time to reposition the hand. The Lark is an authored faster action.

For an independent contrast, V2 1569–1640 shows a 50-round grip-fed gun. The support handle is bare by 1573. The HUD jumps from 12 to 50 at 1626, about 1.90 s after the lift. The gun returns upright 0.47 s later. This take informs the separation of fill and settle. The extended magazine and device differ from the Kestrel.

At seat, transfer exactly the smaller of available reserve and missing rounds. Before seat a trigger tap on a partial reload returns the current magazine. While the magazine is out, returning it takes 125 ms and the 150 ms input buffer holds the tap. After seat the transfer stands, with the empty lock held until closure. Swapping stores the unpaid bolt movement. Death discards pending commands and restores the next life's inventory on spawn. A fired Morrow pulls at .406 s, ejects at .496 s and locks at .763 s, with grip restored at .907 s. These are authored markers. On interruption the remaining stroke resumes, preserving the one-ejection rule. The magazine stays under a single parent, slides clear along the well, then passes below frame in the hand. No second magazine is visible.

## Sight motion during a burst

The [frame pairs](reference/kick.csv) come from `python tools/kick.py ../sources`. I marked the V1 sight edges on the 640×360 images and checked the remaining ammo separately. The last columns track static-looking patches high in the image, excluding the HUD and central weapon. A forward and backward tracking error under one pixel precedes a robust similarity fit. Vertical motion is positive down. Motion includes the player's aim, parallax and weapon effects. A low residual tests agreement of the patches and cannot distinguish the source of movement.

* **Observed** V1 3360–61 gives +4.81 px on the first display change of the long hip burst, but even the next five changes have mixed signs. V1 7036, 7039, 7041 and 7044 give −0.15, +3.68, +1.98 and +3.16 px in aim. A check against V2 2844–63 showed four stationary pairs at the beginning and a large turn. I excluded that sequence from the fit.
* **Inferred** A few pixels of displacement is a reasonable starting range. V1 7034–46 has a median 93 px housing width. Its range of 72–105 px includes blur and lateral steering. The largest narrowing occurs near a display change. I prioritized the typical size and alignment.
* **Chosen** `sim/recoil.ts` gives each weapon an initial impulse, a horizontal sequence, remaining random-looking variation keyed to shot serial and a delayed damped return. Aim, speed and burst length affect the cone. Rotation about the camera axis is cosmetic. The Kestrel extends its support arm during aimed bursts and returns part of the distance on each shot. The Morrow and Lark return more slowly and have larger isolated impulses for readability. Their profiles are design values.
* **Replay** With the browser fixture `node tools/compact.mjs .cache/compact.csv`, firing starts one display interval before 7034. Against commit 953f1f5 the [matched samples](reference/compact.csv) reduce median width error from 18.80 to 4.94 px and maximum from 50.07 to 23.55 px. Median center error remains 8.60 px. The simulated sight stays aligned through firing without copying the reference player's lateral input. In the fixed-step burst with no countersteering the first kick is 0.009575 rad (2.4 px), the fifteenth leaves 0.016583 rad (4.2 px), and 29 ticks later 0.000273 rad remains.

## Balcony acquisition and optical scale

The original opening pose remains the idle pose. Walking shifts the housing in and down. In V0 the camera is turning on the balcony, the left hand comes up and the glass changes from gold to dark. The first unambiguous growth is between viewer samples 1314 and 1315, 43.844–43.877 s. The lateral move starts several samples earlier. The glass first resolves a railing around 1317 and a facade around 1318. The intersection of two visible posts appears near the aiming ray by 1322, with the rim still about 20 px right of center. The rim holds essentially the same width from 1325 to 1333. Damage is visible at 1334. Those are viewer times. The actual input press is unobservable.

The shutters outside the glass grow from roughly 8–9 to 43 px high. Adjacent openings have different paint boundaries and the view is yawing. Allow 3–5 px uncertainty and use the trend. The end of the planter inside the lens grows from roughly 22 to 43 px from 1321 through 1326. This prompted a much larger change in outside magnification. The reference is consistent with a nearly continuous image across the housing. I chose 4.56× outside and 5.06× inside to retain a clear distinction. Before the change those ratios were 1.213× and about 4.32×. The two tracks constrain the relative growth more strongly than absolute focal length.

The new lead-in, late acceleration and settle use separate monotone curves for projected center, diameter and each camera's scale. The aperture comes from the depth of the rotated and retracted rear anchor. A laterally shifted pinhole projection puts the same world ray on the reticle within the moving aperture. The off-axis shadow fades as the eye comes into line. The physical bell, focus ring, inner lip and curved reflective glass remain in the rig. The reflection on the glass is an analytic sky approximation.

The [13 phase samples](reference/optic.csv) use 640×360 Chromium, a level walk at 3.55 m/s entering the command, default motion, and four ticks per observation. Run `node tools/optic.mjs .cache/optic.csv`. This isolates the weapon from balcony geometry and the player's turn. Over this fit interval, median and worst center error fell from 3.70 and 80.39 px on 389d9dc to 2.70 and 4.40 px. Median error in projected horizontal diameter fell from 4.61 to 1.75 px. The measured reference center remains 4 px right when the simulated sight settles exactly on the center ray. A separate [zero-spread test](evidence/alignment.json) checks aim.

## Sound and timing

I filtered the privately decoded mono mixes in three bands, measuring 8 ms RMS at prominent high-frequency attacks. Run `python tools/timbre.py ../analysis > envelope.csv` after the analyzer. The [result](reference/envelope.csv) includes weak peaks and overlaps. Both audited streams have zero reported start-time difference. Capture, editing and mixing can still offset a particular sound from its visible cause.

The four louder attacks in V1 7039–47 span 261.6 ms, giving 87.2 ms per interval. Their levels 30 ms after each attack are roughly 4–10 dB lower. The game uses the same simulation time base as the 700 rpm cadence (85.7 ms nominal) and generates a new mixture of filtered noise, pressure oscillation, mechanical contacts, tube resonance and stereo early and late reflections. The compact shot dropped only 2.63 dB after 30 ms in an initial pass. Shortening the low-frequency decay and emphasizing the crack gave 3.90 dB in the single-shot test. The pistol return is earlier and less resonant. The bolt rifle has a lower, longer report, then separate extraction and closing contacts. The 8 ms volumes are mixed evidence, not a recording-level calibration.

V3 3291 shows a muzzle flash and 2→1 HUD change at 109.700 s. The nearby high-band peak at 109.686 s is quiet. By 3295 there is visible incoming damage. A much louder transient at 109.846 and a second bright reflection at 3296 overlap an opponent firing. The HUD remains at one. Treating every loud peak as a shot from the player would produce a false cadence. The score appears at 3299 and emblem at 3304. The game separates dry report, physical impact and confirmed feedback by shot ID. Synthetic layers use no recorded samples.

## Third-person timing and contact

V3 8008–8019 (266.93–267.30 s) gives a short look at a crossing actor through the bedroom door. The lowered head, pale mask, dark hood, contrasting eye strip and two-handed turn are useful cues at this distance. Motion toward the camera by both parties makes a velocity estimate unreliable. Both teams now have a shaped hood, banded helmet, radio, tinted shield, respirator, segmented carrier, protected knees and different sleeve markings. The three weapons have different bodies and moving mechanisms. They use one shared draw per visible skinned figure plus a soft foot shadow. These are stylized procedural models.

V3 8029–8036 (267.63–267.87 s) shows incoming damage, a flash and then a change of camera. The on-screen actor buckles over the next 14 frames, disappearing at 8051 before ground contact. I chose a small directional impulse that peaks in about 27 ms, then a 51 ms delay and a 527 ms ease toward the floor after lethal damage. The last part of the fall is inferred. Damage direction drives the shoulders and head. Weapon recoil, the bolt, the exchange and the off-hand track use the same action phase as the first-person rig. Respawn remains a rules choice at 2.3 s. The short V3 return after 8036 could include an edit.

The stride period comes from ground distance. Each stationary shoe stays on its contact point as the hips advance, then swings forward to prepare for the next step. Plant distances range from 23 to 36 cm either side of the hips, shorter when crouching or strafing. The support query runs separately under each ankle. The server and skinned rig share the same head, knee and ankle solver for upright movement. The torso and arms use spheres placed at and between shared bone targets. The tests below measure their correspondence. Prone legs use a swept body envelope for collision with walls and a line of hit volumes down that envelope. Shoulder twists, loose equipment, stretched elbows and outer edges of the hands are imperfect fits.

### Entering the light at the window

In V5 frames 792–800 (26.43–26.69 s) a dark jacket, tan patterned thighs and a long barrel pass in front of the windows. V3 8017 gives a second view of the narrow eye strip, bent leg and weapon near chest height. The old upright torso and rifle pointing above the head made the movement hard to read. [The new stance](../sim/posture.ts) drops the muzzle during long strides, brings the support elbow closer, then raises the barrel as the player slows down. The runner leans forward 22.3 cm at full speed. Contact sweeps shorten the lean near walls. These are animation choices. The actor's exact speed and yaw cannot be recovered from those views.

In the [window check](evidence/actor-window.jpg) at full run and stride phase 1.1781 rad, the rifle moved from +41.31° to −10.71°. The tip marker (56 cm from grip) moved from 29 px above head centre to 40 px below at 640 × 360. Maximum shoulder to support grip distance went from 85.85 cm to 57.92 cm over [816 sampled poses](evidence/carry.csv.gz). Run `npx tsx tools/carry.ts` to sample 16 stride phases, 17 blends and three weapons. Muzzle graphics can clip a tight corner. Firing clearance uses the separate bore test. The wearer’s headgear, straps and pack have no extra damage multiplier.

### Around the bend

The independent check after setting crawl speed with V1 used V6 at 1490–1536 and 4503–4552 on the 30 Hz viewer grid. The first view starts when the entry lintel leaves the picture and ends with the right jamb nearly clear. The second view takes the upper outside corner of the right jamb as the end marker. Estimated durations are 1.533 and 1.633 s, with roughly ±0.133 s uncertainty from view rotation, stance change and depth. The first pass has an oncoming player, the second has a later turn toward a door. These proxy intervals are less certain than exact plane crossings.

`npx tsx tools/elbow.ts docs/reference/elbow.csv` starts a settled prone carbine at the centre of each opening, looks around the corner in advance and steers through a short curved turn. It crosses the opposite wall plane at 1.56248 s forward and 1.56250 s backward. Both endpoints are 44 mm to one side of centre. For the two forward passes that is approximately +1.9% and −4.3%, with much greater uncertainty in the reference. No retuning. [Every control and position](reference/elbow.csv) is in simulation tick order. Direction 0 means bedroom to darkroom, 1 is the opposite route. The last two columns are local forward and strafe. The yaw column is in radians. The tall clearance test on exit is separate from this speed check.

## Running the atrium roof

V6 shows three runs from the French doors to the Office along the shutter side. I used the first view clear of the near leaves and the last visible sliver of outside trim on entry. These cues can shift with yaw. The weapon stays up and no hand plant is evident during either hop. Foot and button timing are unknown.

| Viewer samples | Seconds | Evidence |
| --- | ---: | --- |
| 8636–8693 | 1.900 ± 0.167 | A backpack briefly obscures the far jamb. |
| 10027–10094 | 2.233 ± 0.167 | Wider sidestep, raises the sight at entry. |
| 11105–11158 | 1.767 ± 0.133 | Separate take, inspected after selecting the fast inputs. |
| 11898–11964 | Excluded | Stops outside and shoots. |

The earlier version could climb each rail. It took 3.458 s with the two deliberate approaches in [the trial](../tools/atrium.ts). The quick sequence fell short on both bands. On a moving sprint jump the new controller checks for a side rail or the adjacent end of the front railing within 3.46 m of travel. A player moving at least 4.25 m/s can fold the legs by 0.548 m over 210 ms. Extension runs from 405 to 605 ms and sweeps for contact. Moving the feet up shortens the capsule below the chest. This keeps the same 5.55 m/s jump impulse, 18 m/s² gravity and camera arc on a clear path. Midair acceleration at a railing is 16.5 m/s² toward a 7.32 m/s sprint target. These are chosen approach tolerances and steering settings. They are inferred from the two arcs, the length of the roof and repeated playable attempts. A jump from very close to the side still plants the hand and climbs.

A controlled run with the carbine, separate movement and view axes and two jump presses now takes 2.000 s from plane to plane, 5.26% above the three-run median. The [per-tick data](evidence/atrium.csv.gz) include feet, eye offset, collision height, inputs and both directions. Using W and Shift with a bounded mouse turn instead takes 1.975 s going west and 1.967 s coming back. The faster reference take remains 208 ms quicker than the westward keyboard trial. These trials match the visible waypoints, with a different long gun and estimated starting momentum. They are independent of real frame rate.
