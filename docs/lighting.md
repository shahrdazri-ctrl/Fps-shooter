# Light transport

![Combined salon](evidence/combined.jpg)

The game rasterizes geometry in WebGL 2. It uses two offline ray integrations, cached reflection probes, a directional specular model and an optional live ray pass. There is no live path-traced GI. The base assets needed for play are in Git. For a bake from scratch install g++ with C++17 and OpenMP, run `npm ci` and `npm run bake`, then commit the two binaries in `public/` and `map/irradiance.json`. Run `npm test` for size, chart overlap, probe depth and border checks. A mismatch while loading either binary logs a warning and leaves the coarse lighting active.

## Offline

The western practicals in [lights.ts](../map/lights.ts) and the shade of the opening give the initial warm bias. The southwestern sun direction (−0.79, 0.68, 0.47 before normalization) gives long oblique stripes through the French doors and light from the west openings. Its angles are artistic estimates from V0 and V4. The point under the green wall lamp is an approximation to a broad pool of light. Directional skylight provides cooler open shade. The darker-facing north rooms depend on local practicals. Shadowing of the main source and direct light from the nearest window are static.

* [Visibility](../tools/transport.cpp) uses a CPU bounding volume hierarchy over solid block and major furniture proxies. It integrates soft lamp visibility with up to twelve rays per light, a jittered twelve-ray solar term, and 48 cosine-weighted directions for short-range occlusion and sky escape. RGBA stores compressed practical intensity, sky, ambient visibility and sun. This is the direct shadow map. Two copied edge texels protect each UV island. It uses bounding boxes for some shapes and omits small rotated detail.
* [Diffuse return](../tools/bounce.cpp) builds a second hierarchy with twelve bins per axis for the surface-area split and intersects triangles. The bake includes sloped roofs, rotated trim, door members and larger furnishings. At a receiving texel sample 80 cosine-weighted directions. At each hit evaluate linear albedo, sun and lamp incidence, a cosine-weighted sky direction and visibility from the secondary point. An escaped **first** direction returns zero here because the direct map already accounts for it. Average in linear RGB and store square roots in an independently padded, lower density atlas. A fourth channel records the fraction of valid samples. It is a single diffuse return, with approximate albedos and a small ambient floor. There is residual noise on some ceilings. Runtime sRGB decoding applies only to color textures.
* [Reflection field](../presentation/reflection.ts) stores 49 × 28 × 3 local views at 1 m horizontal and 1.21 m vertical spacing. Each has 14 × 14 octahedral directional samples, a wrapped one-pixel border and hit distances clipped at 5 m. Back-facing hits invalidate unsuitable probes. At a glossy point blend four neighbors of its containing tetrahedron, fading probes when the stored depth is too short. The field misses moving actors, new decals and tiny objects. It is coarse enough to blur windows on polished tiles. A separate 96-direction solid angle average supplies the moving fill and low-cost decoration lighting. This interpolation can still bleed across thin partitions.

For the entry revision these passes used 1,040 direct proxies and 26,296 submitted triangles. There were 1,443 charts, a 2,048 × 1,803 direct atlas and a 1,024 × 304 return atlas. Further changes to the map can change these counts. There is no irradiance chart on a movable object. Wood, ceramic, brushed metal and cloth have separate slope and roughness data. GGX with Smith masking and Schlick Fresnel supplies window and practical glints. A shoulder compresses highlights before sRGB conversion. These are authored, approximate reflectance values. V4 3667–3672 shows a sharp white transient. This build limits highlight clipping instead of reproducing all of that flare.

[Direct and emissive](evidence/direct.jpg) · [Indirect](evidence/indirect.jpg) · [Combined](evidence/combined.jpg) · [Without local reflection](evidence/probe-off.png) · [With reflection](evidence/probe-on.png)

## Runtime

Balanced uses the cached lighting and reflections. Low also uses the two baked atlases, and skips material slope, roughness texture and local reflection lookups. High adds [the live contact pass](../presentation/contact.ts). The static world first writes a half-resolution normal and depth buffer. Invert the camera projection to reconstruct each point. Choose a jittered direction to the local practical or sun, offset from the surface and traverse at most 26 cells of a 384 × 36 × 224 occupancy field. Stop after at most 2.08 m. The near shadows fade between 6.5 and 9 m from the camera. The [field image](evidence/field.png) overlays three occupied layers, red around 0.69 m high, green around 1.56 m and blue around 2.69 m. The geometry includes the collision shell and major low cover. Thin leaves, moving actors and glass are absent. A 12.5 cm voxel and a 16.9 cm offset can miss close contact or produce stepped edges.

Reproject the world point into the previous frame and compare its distance against stored depth. Ignore out-of-frame, disoccluded or inconsistent points. Average up to twelve samples. Invalidate all history on resize, quality exit, camera change greater than 0.265 rad or about 0.91 m, player change, weapon change, death, new life or new round. Surface history never contains moving weapon pixels, particles or characters. They are drawn separately and receive no temporal filter. A second depth check when applying the result protects full-resolution edges. Shadows under moving characters are approximated separately.

[High off](evidence/trace-off.png) · [High on](evidence/trace-on.png) · [Ray occlusion, brighter means more blocked](evidence/occlusion.png) · [Raw measurements](evidence/light.json)

### Reproduce

With `npm start` running, use another terminal. Chromium or `CHROME` is required. Both tools wait for the lighting files. The second additionally checks the load flags.

```sh
WIDTH=640 HEIGHT=360 ONLY=00,direct,indirect,rays,38,46,47,48 node tools/compare.mjs .cache/views
COUNT=16 node tools/lightcheck.mjs .cache/shadows
```

The second tool renders the identical camera on the same simulation tick. It toggles local probes in the kitchen, switches between Balanced and High in the salon and reads the completed pixel buffer. It checks history after a lateral translation, fast turn, respawn, weapon change and new round. Times include driver synchronization via one pixel readback per frame. This isolates rendering with no weapon or bots in view. Use the gameplay run for full frame timing.

The east workroom has an art-directed directional source from the long bank of windows to represent reflected daylight. It uses the normalized direction (0.936, 0.671, −0.043) and gain 2.39 with the same geometry tests for receiver visibility, first bounce and the specular lobe. The exterior reflector itself is assumed. Twelve jittered direct samples give the two bands of light a small penumbra. The change improved the bright bands while making part of the floor by the rack too bright.

The exterior revision has 1,605 direct and return charts, 1,241 direct proxies and 46,040 triangles submitted for diffuse transport. The two light fields are 2,048 × 1,824 and 1,024 × 311 before reflection data. The thin rendered outer plaster reuses the wall chart behind it. Small decorative meshes are shaded at vertices. Lower stories have a separate depth falloff. A perspective sky at far depth uses directional gradients, multiscale noise and the direct light control. It follows the main or scope camera. This sky shader supplies background color only. The bake uses analytic sky illumination.

The stairwell update includes 1,866 charts on a 2,048 × 1,890 direct atlas and a 1,024 × 326 return atlas. Direct tracing uses 1,355 proxies at 48 rays. The offline bounce hierarchy receives 49,508 triangles at 80 samples. Three sconces illuminate the two flights. Upper-level views above the ordinary room portals fall back to frustum culling. The reflection field still has its original three vertical layers. The highest roof views sample clamped heights.

### West roof and court

[From the near rail](evidence/roof-west.png) · [Above the tiles](evidence/roof-crossing.png) · [Measured patches](reference/court-color.csv)

The V6 crossing at viewer indices 8636, 8652, 8664 and 8674 shows a bright upper doorway and a diagonal shadow on the plaster. The court now uses an art-directed daylight direction of (0.96, 0.444, 0.81) before normalization, with 1.42 gain. This applies within |X| < 4.97 m and |Z| < 4.566 m. Both offline integrators use the court direction. The shading, character light and High contact rays follow it. The new western ridge is decorative. The doorway in the game is still too pink, the sky is bluer and the roof pitch is an estimate.

Run `OMP_NUM_THREADS=2 npm run bake` to regenerate the shipped fields. The bake used 1,382 direct proxies, 48 direct samples, 50,432 submitted triangles, 80 bounce samples and 1,866 charts. The direct atlas measures 2,048 × 1,890 and the return atlas 1,024 × 326, before reflection data. The binary files and grid are checked in.

With the development server running, use `FREE=1 node tools/atrium.mjs .cache/court docs/reference/yard-poses.csv`. These fixed earlier camera positions hold pitch at −0.118 radians. They differ slightly from the tuned sprint trajectory. With the V6 viewer images available, run `python tools/yard.py VIEWER_DIR OLD_DIR .cache/court`, where OLD_DIR contains renders from before the court relighting. See the [camera samples](reference/yard-poses.csv). For each hand-matched rectangle the comparison takes median sRGB per channel and then mean absolute channel error, on a 0–255 scale. Across 15 patches the median error fell from 35 to 17, the worst from 84 to 28.33. The regions were used for tuning. This measures selected colors only.
