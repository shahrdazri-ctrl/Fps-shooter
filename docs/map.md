# Courtyard survey

The map is an estimate. The guide establishes the room graph, two different interior finishes, the low route and the three ways across. Its diagram has no scale. The separate print shop on pages 13–20 contributes no coordinates or geometry. Angles follow the game convention of zero looking toward north and positive yaw turning east. Coordinates use metres, +X east, +Y up and −Z north. The apartment floor is at Y = 0.

![Plan generated from solids and openings](reference/floor.svg)

## The build's actual dimensions

The [full solids table](reference/solids.csv), [negative spaces](reference/openings.csv) and [camera poses](reference/cameras.csv) come directly from [measurements.ts](../map/measurements.ts). Regenerate with `npx tsx tools/survey.ts`. Positions are box centres, widths along X and depths along Z. A roof's surface rises by its listed slope times displacement along Z. An X opening has a fixed X and varies along Z. Mesh trim and clutter aren't collision. A mask of 1 blocks bodies, 2 stops bullets, 4 blocks throws and 7 does all three.

| Space | Footprint and connection | Evidence and confidence |
| --- | --- | --- |
| Living, hall, dining | West bay X −14 to −5 and Z −4.6 to 4.6. The media wall at X −7.41 has a 2.13 m arch. The dining partition at Z −1.77 has a 2.64 m arch. | Guide p4, V0 0–2.50 and 340.6–342.85 s. Strong local composition. Corridor length uncertain. |
| Kitchens | Two 9 × 5.4 m bays north of Z −4.6. The opposed 2.12 m openings are offset by 0.23 m. Counters are 0.92–0.99 m high. | Guide p5, V0 312.78 s, V2 281.20 s. Checker pattern and green return are cues. Bay symmetry is inferred. |
| Landing, steps, baths | X −5 to 5 and Z −10 to −4.6. Opposed kitchens join here. Each washroom opens at Z −8.45 through 1.34 m. Six 0.155 m treads lead to a barrier. | Guide p6, V4 61.94 s. Step count, back wall and duplicate bath are provisional. |
| Surveillance, hallway and breach | East 9 × 9.2 m bay. A 2.19 m breach at X 8.02 connects the desk area to the short passage. | Guide p7, V1 56.77 s, V3 76.80 and 153.57 s. Equipment visible. Inner partitions uncertain. |
| Atrium | Clear span between X ±5. Balconies are 1.85 × 3.8 m. Traverse by either 7.12 × 1.5 m roof at Z ±3.81, with side ledges. The middle drops away. | Guide p8, V0 opening balcony sequence. Traversal graph stronger than slope or scale. |
| Bedrooms | Flanking bays Z 4.6 to 10 and abs(X) 5 to 14. Each has a 0.64 m bed, a regular door to the adjoining study and a south exit. | Guide p9, V2 160.70 s, V5 54.69 s. Position relative to living room needs another view. |
| Office and Dark Room | West and east inner bays, each 5 × 5.4 m. A 1.19 × 0.84 m opening at X 5, Z 7.76 joins the eastern bedroom and Dark Room beside the full door. | Guide pp9–10, V1 198.60 s, V4 216.77 s and V6 103.20 s. One low opening is traversable. Other high cutouts allow throws and sight. Exact duct positions uncertain. |
| South route | Beds and studies open onto platforms 10.8 × 2.3 m with a 2.52 × 1.72 m scaffold in between. Each gap is 1.94 m. | Guide p11, V0 336–341 s and V4 123.88 s. Number and shape of footholds inferred. |

## Scale and camera fit

A 1.62 m standing eye, 3.25 m ceiling, 70° vertical FOV and approximately metre-high kitchen units provide the scale prior. At 16:9 this gives about 102° horizontal FOV. The source cannot distinguish a uniform length rescale from the same rescale in velocity. Treat the fit as relative. It does not prove metre accuracy.

`python tools/fit.py` fits V0's opening with a bounded robust reprojection loss, soft constraints on spacing and an optional `--free-fov` alternative. A free vertical FOV near 73.5° also fits. The optimization uses proxies for landmarks such as lintels. The implementation rounds and adjusts those proxies to fit the actual trim, doors and placements. The camera and the map share a wall position. Recheck both directions after editing that wall.

The first camera had the opening composition reversed. At the next trial the TV projected to about (247,189) and the arch looked directly toward the kitchen. In the [revised view](evidence/opening.jpg) the TV is at (225,198), against (228,198) in V0. The lamp is (140,184), against (142,180). [Eleven hand-read correspondences](reference/opening.csv) give a median Euclidean error of 4 px or 0.54% of the 734.3 px diagonal, worst 16 px or 2.18% at the arch foot. Landmark ambiguity is about 3–8 px. This is training-view error for one frame. It says little about depth or held-out views. The right door is much brighter in the reference. The hallway and bed connection remain uncertain.

## Testing the connections

`tests/traversal.test.ts` exercises the negative spaces both ways, the blocked stair, step and cover heights, jumps and misses, a dive, two roof bands, the open void, and a low eye under the crawl lintel. Body support uses a vertical round footprint with conservative flat caps. Diagonal motion is normalized. A 0.21 m step cannot clear a cabinet. A mantle tests a sampled arc to supported cover before moving. Floors end at the balcony edges. Falling below −3.4 m ends the life. Glass is intact and solid. Shots pass between the rail bars. A continuous body and throw proxy keeps players and grenades behind the rails.

The [camera table](reference/cameras.csv) contains the 20 stationary views, including low and reverse inspections. Run `WIDTH=640 HEIGHT=360 node tools/compare.mjs .cache/views` with the development server running. Camera 0 is the fitted opening. The remaining cameras are inspection poses. No claim of 12 independently calibrated views is supported. A route test checks connectivity in this build. It cannot recover the source's lengths.
