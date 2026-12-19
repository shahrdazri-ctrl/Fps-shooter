# Parallax handoff

Development stopped on 19 December 2026 at the user's request. The session began at 17:53:26 UTC. The last game revision was verified on GitHub at 23:16:59 UTC, about 5 h 24 min into the planned six hours. There is no continuing development or scheduled work. The next task, if requested, is an independent clean checkout and playthrough.

- **Repository** [shahrdazri-ctrl/Fps-shooter](https://github.com/shahrdazri-ctrl/Fps-shooter/tree/astra/stakeout-fps)
- **Branch** `astra/stakeout-fps`
- **Last game and test revision** [79332706851a8d814fcd95341ca292af0af39cde](https://github.com/shahrdazri-ctrl/Fps-shooter/commit/79332706851a8d814fcd95341ca292af0af39cde)

The handoff commit adds documentation only. Use `git rev-parse HEAD` and `git ls-remote origin refs/heads/astra/stakeout-fps` to compare the tip. No merge to main, deployment or hosted game is implied.

## Launch from a new directory

Use Node 22.12 or newer, npm and a desktop browser supporting WebGL 2 and pointer lock. The development host ran Node 24.22.3. Hardware acceleration is strongly recommended.

```sh
git clone --branch astra/stakeout-fps https://github.com/shahrdazri-ctrl/Fps-shooter.git
cd Fps-shooter
npm ci
npm start
```

Visit [127.0.0.1:5173](http://127.0.0.1:5173). **Play** starts local 6v6 with bots. **Join server** in two separate windows connects opponents with bot fill. One Node process serves a single in-memory match. See the [controls and two-client setup](README.md). Stop the server with Ctrl+C before switching builds. Use `npm run build && npm run serve` for production. Rebuild from source if reusing a workspace, as ignored dist directories may contain an instrumented test bundle.

## What was built

| Milestone | Implementation and where to work |
| --- | --- |
| First playable match, `bf7a277` through `9ab6af0` | Three.js and TypeScript, two apartments, local team deathmatch, three weapons, bots, score, respawn, settings, early networking, first WebGL lighting and a seeded [match recording](docs/evidence/round.webm). The video predates later map and presentation edits. |
| Layout and movement, `fd0937e` through `5fbef10` | [Measurements](map/measurements.ts) and [survey](docs/map.md) define room connections, geometry and camera anchors. Metres, Y up, X east, negative Z north. The [controller](sim/controller.ts) uses a 120 Hz step, swept capsules, distinct collision channels, directional sprint, prone, slides, dives, mantles, sloped roofs and two-stage planter jumps. |
| Animation and combat, `b9d1fcd` through `bb65058` | Reflex carbine, scoped bolt rifle and pistol, aim, recoil, reload interruptions, skinned arms, held grips, actor hit volumes, foot contacts, effects and synthesized sound. Consult [handling](sim/handling.ts), [rig](presentation/rig.ts), [tuning](docs/tuning.md) and [asset sources](ASSETS.md). |
| Finishes and lighting, `3a55518` through `35d5288` | Reworked kitchen, bath, salon, gallery, surveillance room, surrounding street and upper sightlines. [Light transport](docs/lighting.md) combines rasterization, offline traced direct light and diffuse bounce, reflection probes and High-only runtime voxel contact rays. No live path-traced GI. |
| Match and route fixes, `32a673d` through `5a04e37` | Spawn scoring, cover selection, bot paths, low passage, upper timed stairs, server reconnection and local shot prediction. See [match logic](sim/match.ts), [navigation](sim/nav.ts), [server](server/main.ts) and [prediction](net/prediction.ts). The server owns damage and scoring. |
| Last passes, `87a439e` through `7933270` | Reduced Low geometry and shading, moved input and audio servicing across slow draws, fixed leg tuck over rails and a repeated stance lift, rebuilt court lighting and added the continuous route and normal production tests. |

## Evidence at shutdown

- Type checking, lint, all 129 tests and production build passed. Six simulated rounds over 72,000 ticks had zero fall deaths or invalid grounded positions. The [continuous tour](docs/evidence/tour.csv.gz) matched in Node and Chromium. It spans kitchen slide, five aimed shots, interrupted reload, cover, full reload, bedroom and balcony. The other actors were stationary in that test.
- In an ordinary production build, two independent automated browsers plus ten bots agreed on all 66 common snapshots and 908 shared events, the 12–17 final score and restart. Both feeds matched the server journal. No two-person test has been run. [Detailed commands and outcomes](docs/validation.md#shutdown-checkpoint-on-19-december-2026).
- V1 gallery sprint measured 0.901 s against an estimated 0.900 s. The opening camera had 2.24 px median error across 11 selected landmarks at 640 × 360. The [west roof](docs/evidence/roof-west.png) color fit improved from 35 to 17 median channel error over 15 regions. These are calibration measurements. Geometry, light, materials and procedural animation remain estimates.
- All 22 guide pages were reviewed. The separate print shop in the guide is outside this map. [Coverage](docs/reference/coverage.csv), [events](docs/reference/events.csv), [review notes](docs/reference/review.csv) and [methods](docs/reference/README.md) distinguish original display timestamps from viewer samples. All 48,435 decoded V1–V5 frames and 28,281 V0/V6 viewer samples were analyzed and reviewed at overview size. Selected ranges were inspected in detail. Access to original video bytes for V0 and V6 was unavailable. Native counts, exact timing and exhaustive full-size review remain open. Keep private media, extracts, logs and caches outside Git.

## Resume in this order if work restarts

1. **Verify independently.** From the fresh checkout above, follow the opening route in the README. In a second terminal run `npm run typecheck && npm run lint && npm test && npm run build`. Use Chromium via `CHROME` or `/usr/bin/chromium`. Run the [tour and production tests](docs/validation.md#shutdown-checkpoint-on-19-december-2026). Use separate dev and production runs. The previous production test used a separate output directory with available dependencies. A fresh install of the final commit remains unverified.
2. **Compare held-out motion before retuning.** If V6 is available, inspect viewer grid indices 5145–5225 for the low exit and 14108–14179 for a roof sprint at 30 Hz. Both received overview review only. Use `FREE=1 REVERSE=1 node tools/crawl.mjs .cache/low` and `FREE=1 node tools/atrium.mjs .cache/court docs/reference/yard-poses.csv` with the dev server. Record event boundaries, confidence and disagreements. The latter uses fixed comparison poses. Use `npx tsx tools/atrium.ts .cache/roof.csv` for current movement timings.
3. **Prioritize frame time.** The largest unresolved issue is rendering performance. Low at 720 × 405 on four virtual CPU cores with SwiftShader averaged 3.68 fps over 90 s. Median and p95 were 256.9 and 470.4 ms. Balanced and High at 1080p were below 1 fps. Hardware GPU performance is unknown. Profile [render submission](presentation/render.ts), [static batches](presentation/submit.ts) and [shading](presentation/lighting.ts) on a real GPU before tuning. Compare the [recorded intervals](docs/evidence/performance.json) and preserve the camera and route tests.
4. **Finish release evidence.** Have two people verify movement, hit feedback and reconnect on a trusted network. Capture a new round from the final revision with `SEED=9769 node tools/record.mjs .cache/film` on the dev server with ffmpeg installed. Verify the result before replacing the older WebM. This records fixed simulation intervals and cannot establish live frame rate.

Regenerate light data only after geometry or lighting edits, using Linux, g++ with OpenMP and `OMP_NUM_THREADS=2 npm run bake`. Keep `map/irradiance.json`, `public/transport.bin` and `public/radiance.bin` together. Ordinary launches need no bake or reference media.
