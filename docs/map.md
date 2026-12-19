# Courtyard survey

The map is an estimate. The guide establishes the room graph, two different interior finishes, the low route and the three ways across. Its diagram has no scale. The separate print shop on pages 13–20 contributes no coordinates or geometry. Angles follow the game convention of zero looking toward north and positive yaw turning east. Coordinates use metres, +X east, +Y up and −Z north. The apartment floor is at Y = 0.

![Plan generated from solids and openings](reference/floor.svg)

## The build's actual dimensions

The [full solids table](reference/solids.csv), [negative spaces](reference/openings.csv) and [camera poses](reference/cameras.csv) come directly from [measurements.ts](../map/measurements.ts). Regenerate with `npx tsx tools/survey.ts`. Positions are box centres, widths along X and depths along Z. A roof's surface rises by its listed slope times displacement along Z. An X opening has a fixed X and varies along Z. Mesh trim and clutter aren't collision. A mask of 1 blocks bodies, 2 stops bullets, 4 blocks throws and 7 does all three.

| Space | Footprint and connection | Evidence and confidence |
| --- | --- | --- |
| Living, dining and gallery | West wall X −23. The media wall at X −16.4 has a 2.64 m arch. The dining partition at Z 2.41 has a 2.81 m arch. A 7.30 m gallery leads east from the TV wall to a 1.38 × 2.40 m bedroom opening. | Guide p4, V0 0–2.50, 60.66–63.65 and 340.24–342.98 s. V1 37.97–40.20 s shows the full clockwise turn. Two separate south exits. Gallery's side opening is less certain. |
| Kitchens and entry | Two 9 × 5.4 m bays north of Z −4.6, with a separate 9 m green entry hall on the west. The west and east landing doors are offset by 0.11 m. The counters are 0.92–0.99 m high. | Guide p5, V0 312.78 s, V1 79.17–81.10 s, V2 281.20 s. Kitchen width and symmetry are inferred. V1 opens a door while sprinting. Here the leaf stays open. |
| Landing, steps, baths | X −5 to 5, Z −10 to −4.6. West washroom off the entry at X −12.35. East washroom faces the landing at X 3.2. Six 0.155 m treads lead to a barrier. | Guide p6. Cross-check V1 79.97 s against the opposite approach at 161.43 s. The basin window is visible from the west hall beyond the checkerboard. Step count and east recess remain provisional. |
| Surveillance, hallway and breach | East 9 × 9.2 m bay. A 2.19 m breach at X 8.02 connects the desk area to the short passage. | Guide p7, V1 56.77 s, V3 76.80 and 153.57 s. Equipment visible. Inner partitions uncertain. |
| Atrium | Clear span between X ±5. Balconies are 1.85 × 3.8 m. Traverse by either 7.12 × 1.5 m roof at Z ±3.81, with side ledges. The middle drops away. | Guide p8, V0 opening balcony sequence. Traversal graph stronger than slope or scale. |
| Bedrooms | Both run from Z 4.6 to 10. West X −9.1 to −3.3, east X 5 to 14. Each has a 0.64 m bed, an adjoining study and a south exit. | Guide p9, V1 39.4–40.2 s, V2 160.70 s, V5 54.69 s. Western bed on the east wall and lamp by the balcony. East partitions more tentative. |
| Office and Dark Room | Office west of the court with a separate archive by the bedroom. The 1.19 × 0.84 m opening at X 5, Z 7.76 joins the eastern bedroom and Dark Room beside the full door. | Guide pp9–10, V1 159.60 s and 198.60 s, V4 216.77 s, V6 103.20 s. One low opening is traversable. Other high cutouts allow throws and sight. Exact duct positions uncertain. |
| South route | A 6.6 m terrace with an end rail serves the living room. The bedroom platforms span 5.9 m to the west and 10.8 m to the east. A 2.52 × 1.72 m scaffold separates two 1.94 m gaps. | Guide p11, V0 62.65 s and 336–341 s, V4 123.88 s. The return rail appears when turning along the terrace. Number and shape of footholds inferred. |

## Scale and camera fit

The metric scale assumes a standing eye of 1.62 m. The ceiling is 3.55 m. A monocular video cannot distinguish a uniform rescale of the map and velocity. Absolute measurements remain estimates.

The historical `python tools/fit.py` fit a 70° vertical field of view with a 3.25 m ceiling. A less constrained fit near 73.5° also gave low reprojection error. Both incorrectly placed the bedroom directly beyond the bright living room doors.

[Perspective fitting](../tools/perspective.py) now uses the agreement of line segments with three perpendicular architectural directions. It minimizes a Cauchy loss on the endpoint residual, excluding most HUD and weapon pixels. On nine V0 viewer samples at 0–0.267 s the median focal length was 187.06 pixels at 640 × 360. On 13 V1 images at indices 1139–1151 the median was 189.36 pixels. The default is now 88° vertical, 119.6° horizontal at 16∶9. Near head-on views are ill-conditioned. V1's pre-round wait gives a different projection, and a zoomed sight uses another lens. The model holds this projection for movement and uses a separate weapon camera.

[The original 11 landmarks](reference/opening70.csv) had a median error of 4 pixels and a worst error of 16. See [the updated measurements](reference/opening.csv) and [render](evidence/opening.jpg). The median is now 2.24 px (0.30% of the image diagonal), worst 10.82 px (1.47%) on the right-hand door. These are in-sample, hand-read landmarks with 3–8 pixel uncertainty. A second check in the [tuning notes](tuning.md) evaluates door growth during an actual sprint. The reverse approach in V0 shows the windows on the left, the coat recess to the right and a sofa in front. [Camera 17](evidence/reverse.jpg) tests that relationship. Window fabrics, storage and lighting still differ.

## Testing the connections

`tests/traversal.test.ts` exercises the negative spaces both ways, the blocked stair, step and cover heights, jumps and misses, a dive, two roof bands, the open void, and a low eye under the crawl lintel. Body support uses a vertical round footprint with conservative flat caps. Diagonal motion is normalized. A 0.21 m step cannot clear a cabinet. A mantle tests a sampled arc to supported cover before moving. Floors end at the balcony edges. Falling below −3.4 m ends the life. Glass is intact and solid. Shots pass between the rail bars. A continuous body and throw proxy keeps players and grenades behind the rails.

The [camera table](reference/cameras.csv) contains the 30 stationary views, including low and reverse inspections. Run `WIDTH=640 HEIGHT=360 node tools/compare.mjs .cache/views` with the development server running. Camera 0 is the fitted opening. The remaining cameras are inspection poses. No claim of 12 independently calibrated views is supported. A route test checks connectivity in this build. It cannot recover the source's lengths.
