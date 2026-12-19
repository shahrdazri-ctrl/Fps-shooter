# Courtyard survey

The map is an estimate. The guide establishes the room graph, two different interior finishes, the low route and the three ways across. Its diagram has no scale. The separate print shop on pages 13–20 contributes no coordinates or geometry. Angles follow the game convention of zero looking toward north and positive yaw turning east. Coordinates use metres, +X east, +Y up and −Z north. The apartment floor is at Y = 0.

![Plan generated from solids and openings](reference/floor.svg)

## The build's actual dimensions

The [full solids table](reference/solids.csv), [negative spaces](reference/openings.csv) and [camera poses](reference/cameras.csv) come directly from [measurements.ts](../map/measurements.ts). Regenerate with `npx tsx tools/survey.ts`. Positions are box centres, widths along X and depths along Z. A roof's surface rises by its listed slope times displacement along Z. An X opening has a fixed X and varies along Z. Mesh trim and clutter aren't collision. A mask of 1 blocks bodies, 2 stops bullets, 4 blocks throws and 7 does all three.

| Space | Footprint and connection | Evidence and confidence |
| --- | --- | --- |
| Living, dining and gallery | West wall X −23. The media wall at X −16.4 has a 2.64 m arch. The dining partition at Z 2.41 has a 2.81 m arch. A 7.30 m gallery leads east from the TV wall to a 1.38 × 2.40 m bedroom opening. | Guide p4, V0 0–2.50, 60.66–63.65 and 340.24–342.98 s. V1 37.97–40.20 s shows the full clockwise turn. Two separate south exits. Gallery's side opening is less certain. |
| Kitchens and entry | Two 9 × 5.4 m bays north of Z −4.6 with an entry hall on either side of the landing. The counters are 0.92–0.99 m high. | Guide p5, V0 312.78 s, V1 79.17–81.10 s, V2 281.20 s. Symmetry is inferred. The leaf stays open here. |
| Landing, steps, baths | X −5 to 5, Z −10 to −4.6. West washroom off the entry at X −12.35. East washroom faces the landing at X 3.2. Six 0.155 m treads lead to a barrier. | Guide p6. Cross-check V1 79.97 s against the opposite approach at 161.43 s. The basin window is visible from the west hall beyond the checkerboard. Step count and east recess remain provisional. |
| Surveillance, hallway and breach | X 16.4 to 23, Z −4.6 to 10. The 2.19 m breach at Z 2.8, the equipment door and the entrance beside the fireplace are separate. | Guide p7, V1 4241–4588, V3 76.80 and 153.57 s. Two tripods face the balcony. North end less certain. |
| Atrium | Clear span between X ±5. Balconies are 1.85 × 5 m. Vault a side rail and cross either 9.97 × 1.84 m roof at Z ±3.64. The middle drops away. | Guide p8, V1 4605–4769. [Roof approach](evidence/roof.jpg). Slope and side rail height uncertain. |
| Bedrooms | Both run from Z 4.6 to 10. West X −9.1 to −3.3, east X −3.3 to 4.65. | Guide p9, V1 39.4–40.2 s, 5602–5650 and 5810. Western bed on the east wall and lamp by the balcony. [Eastern sightline](evidence/striped.jpg). |
| Office and Dark Room | West office faces paired doors across the court. The [low aperture](evidence/approach.jpg) at X 4.65, Z 6.22 leads into an enclosed elbow. Turn north at X 6.6 to emerge at Z 4.6. | Guide pp9–10, V1 5810–5914 and 7435–7515. Width 1.34 m, height 1.19 m. The 2.58 m spacing from the full door assumes the same wall plane. Grilles and high openings are separate. |
| South route | A 6.6 m terrace serves the living room. Both bedrooms share a 15.9 m terrace. A 2.52 × 1.72 m scaffold at X 10 sits between two 1.94 m gaps on the way to Surveillance. | Guide p11, V0 62.65 s and 336–341 s, V1 5542–5650, V4 123.88 s. Number and shape of footholds inferred. |

## Scale and camera fit

The metric scale assumes a standing eye of 1.62 m. The ceiling is 3.55 m. A monocular video cannot distinguish a uniform rescale of the map and velocity. Absolute measurements remain estimates.

The historical `python tools/fit.py` fit a 70° vertical field of view with a 3.25 m ceiling. A less constrained fit near 73.5° also gave low reprojection error. Both incorrectly placed the bedroom directly beyond the bright living room doors.

[Perspective fitting](../tools/perspective.py) now uses the agreement of line segments with three perpendicular architectural directions. It minimizes a Cauchy loss on the endpoint residual, excluding most HUD and weapon pixels. On nine V0 viewer samples at 0–0.267 s the median focal length was 187.06 pixels at 640 × 360. On 13 V1 images at indices 1139–1151 the median was 189.36 pixels. The default is now 88° vertical, 119.6° horizontal at 16∶9. Near head-on views are ill-conditioned. V1's pre-round wait gives a different projection, and a zoomed sight uses another lens. The model holds this projection for movement and uses a separate weapon camera.

[The original 11 landmarks](reference/opening70.csv) had a median error of 4 pixels and a worst error of 16. See [the updated measurements](reference/opening.csv) and [render](evidence/opening.jpg). The median is now 2.24 px (0.30% of the image diagonal), worst 10.82 px (1.47%) on the right-hand door. These are in-sample, hand-read landmarks with 3–8 pixel uncertainty. A second check in the [tuning notes](tuning.md) evaluates door growth during an actual sprint. The reverse approach in V0 shows the windows on the left, the coat recess to the right and a sofa in front. [Camera 17](evidence/reverse.jpg) tests that relationship. Window fabrics, storage and lighting still differ.

## Testing the connections

`tests/traversal.test.ts` exercises the negative spaces both ways, the blocked stair, step and cover heights, jumps and misses, a dive, two roof bands, the open void, and a low eye under the crawl lintel. Body support uses a vertical round footprint with conservative flat caps. Diagonal motion is normalized. A 0.21 m step cannot clear a cabinet. A mantle tests a sampled arc to supported cover before moving. Floors end at the balcony edges. Falling below −3.4 m ends the life. Glass is intact and solid. Shots pass between the rail bars. A continuous body and throw proxy keeps players and grenades behind the rails.

The [camera table](reference/cameras.csv) contains the 38 stationary views, including low and reverse inspections. Run `WIDTH=640 HEIGHT=360 node tools/compare.mjs .cache/views` with the development server running. Camera 0 is the fitted opening. The remaining cameras are inspection poses. No claim of 12 independently calibrated views is supported. A route test checks connectivity in this build. It cannot recover the source's lengths.
