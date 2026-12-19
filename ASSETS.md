# Assets and provenance

The application uses generated art, animation and sound made for this project. No source-video frames, ripped models, original recordings, branded UI, game code, proprietary sound libraries or downloaded texture packs ship with it. The seven supplied videos and field guide were private visual and measurement references. Their rights remain with their respective owners. The game is an independent study. The original project contributions have no separate redistribution license in this repository.

| Material | Authoring and reproduction |
| --- | --- |
| Apartment geometry, collision, trim, furniture, city and lighting fixtures | Project geometry in `map/measurements.ts`, `presentation/world.ts`, `presentation/interior.ts`, `presentation/streets.ts`, `presentation/foliage.ts` and the imported room modules. Constructed at startup. |
| Surface patterns and material shaders | Project Canvas 2D patterns and WebGL shader code under `presentation/`. Generated locally. |
| Weapons, arms, third-person characters and animations | Project modeling, skinning and pose code in `presentation/rig.ts` and `presentation/actors.ts`. No animation downloads. |
| Audio, effects, HUD and interface | Project Web Audio synthesis, geometry and canvas drawing. Fonts resolve from the browser's system fonts. |
| Lighting data | Generated from this map with `npm run bake` on Linux using g++ with C++17 and OpenMP. Commit `map/irradiance.json`, `public/radiance.bin` and `public/transport.bin` after a geometry or lamp change. The included files suffice for normal builds. |
| Evidence | Project renders generated from the game, including its real simulation and renderer. The comparison and recording tools are in `tools/`. Numeric observations are transcribed or computed from the supplied sources. |

Three.js (three.js authors), ws (Einar Otto Stangvik and contributors), Vite (Evan You and contributors) and tsx (Hiroki Osame) are MIT-licensed packages installed via npm. See the pinned versions and dependency licenses in `package-lock.json`. TypeScript and Playwright are Apache-2.0 tools. No third-party authors endorse this project. Preserve applicable license notices when redistributing packages or bundles.
