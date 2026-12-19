# Courtyard survey

The map is an estimate. The guide establishes the room graph, two different interior finishes, the low route and the three ways across. Its diagram has no scale. The separate print shop on pages 13–20 contributes no coordinates or geometry. Angles follow the game convention of zero looking toward north and positive yaw turning east. Coordinates use metres, +X east, +Y up and −Z north. The apartment floor is at Y = 0.

![Plan generated from solids and openings](reference/floor.svg)

## The build's actual dimensions

The [full solids table](reference/solids.csv), [negative spaces](reference/openings.csv) and [camera poses](reference/cameras.csv) come directly from [measurements.ts](../map/measurements.ts). Regenerate with `npx tsx tools/survey.ts`. Positions are box centres, widths along X and depths along Z. A roof's surface rises by its listed slope times displacement along Z. An X opening has a fixed X and varies along Z. The last two columns give the unit vector along local X for rotated members. The collision mask adds 1 for bodies, 2 for shots, 4 for thrown objects, 8 for eyes, 16 for traversal probes, 32 for visible cover and 64 for small debris. A value of 127 covers every channel.

The jambs, heads and sills in [frames.ts](../map/frames.ts) protrude beyond the main partitions. Balcony guard volumes constrain movement, throws, eyes and mantles. Shots, sight and casings query individual balusters. Open French doors use the same tilted stiles and rails for drawing and detailed queries. Transformed capsule casts handle projectile width in local space. The circular knobs, narrow accent strips, curved arch moulding and incidental clutter remain decorative. Furniture uses simpler shapes than the rendered detail. The east court leaves angle toward the opening to clear the darkroom wall.

| Space | Footprint and connection | Evidence and confidence |
| --- | --- | --- |
| Living, dining and gallery | West wall X −23. The media wall at X −16.4 has a 2.64 m arch. The dining partition at Z 2.41 has a 2.81 m arch. A 7.30 m gallery leads east from the TV wall to a 1.38 × 2.40 m bedroom opening. | Guide p4, V0 0–2.50, 60.66–63.65 and 340.24–342.98 s. V1 37.97–40.20 s shows the full clockwise turn. Two separate south exits. Gallery's side opening is less certain. |
| Kitchens and entry | Two 9 × 5.4 m bays north of Z −4.6 with an entry hall on either side of the landing. The counters are 0.99–1.00 m high. | Guide p5, V0 312.78 s, V1 79.17–81.10 s, V2 281.20 s. The two kitchens differ at the service opening. [West approach](evidence/service.jpg). |
| Landing, steps, baths | X −5 to 5, Z −10 to −4.6. West washroom off the entry at X −12.35. East washroom faces the landing at X 3.2. Three 0.155 m treads lead to a blocked seat. Take the other flight to the timed roof exit. | Guide p6. Cross-check V1 79.97 s against the opposite approach at 161.43 s. The basin window is visible from the west hall beyond the checkerboard. V5 6768–6857 adds a return flight. Step count and east recess remain provisional. |
| Surveillance, hallway and breach | X 16.4 to 23, Z −4.6 to 10. The 2.19 m breach at Z 2.8, the equipment door and the entrance beside the fireplace are separate. | Guide p7, V1 4241–4588, V3 76.80 and 153.57 s. Two tripods by the east windows. North end less certain. |
| Atrium | Clear span between X ±5. Balconies are 1.85 × 5 m. Vault a side rail and cross either 9.97 × 1.84 m roof at Z ±3.64. The middle drops away. | Guide p8, V1 4605–4769. [Roof approach](evidence/roof.jpg). Slope and side rail height uncertain. |
| Bedrooms | Both run from Z 4.6 to 10. West X −9.1 to −3.3, east X −3.3 to 4.65. | Guide p9, V1 39.4–40.2 s, 5602–5650 and 5810. Western bed on the east wall and lamp by the balcony. [Eastern sightline](evidence/striped.jpg). |
| Office and Dark Room | West office faces paired doors across the court. The [low aperture](evidence/approach.jpg) at X 4.65, Z 6.22 leads into an enclosed elbow. Turn north at X 6.6 to emerge at Z 4.6. | Guide pp9–10, V1 5810–5914 and 7435–7515. Width 1.34 m, height 1.19 m. The 2.58 m spacing from the full door assumes the same wall plane. Grilles and high openings are separate. |
| South route | A 6.6 m terrace serves the living room. Both bedrooms share a 15.9 m terrace. To the west a 3.34 × 1.57 m platform at X −12.75 sits 0.805 m up, between two planter rails at 1.05 m. To the east a 2.52 × 1.72 m scaffold at X 10 sits between two 1.94 m gaps on the way to Surveillance. | Guide p11, V0 62.65 s and 336–341 s, V1 5542–5650, V2 2686–2910, V4 123.88 s. The sofa at V2 2898 identifies the western crossing. Heights and gaps inferred. |

## Scale and camera fit

The metric scale assumes a standing eye of 1.62 m. The ceiling is 3.55 m. A monocular video cannot distinguish a uniform rescale of the map and velocity. Absolute measurements remain estimates.

The historical `python tools/fit.py` fit a 70° vertical field of view with a 3.25 m ceiling. A less constrained fit near 73.5° also gave low reprojection error. Both incorrectly placed the bedroom directly beyond the bright living room doors.

[Perspective fitting](../tools/perspective.py) now uses the agreement of line segments with three perpendicular architectural directions. It minimizes a Cauchy loss on the endpoint residual, excluding most HUD and weapon pixels. On nine V0 viewer samples at 0–0.267 s the median focal length was 187.06 pixels at 640 × 360. On 13 V1 images at indices 1139–1151 the median was 189.36 pixels. The default is now 88° vertical, 119.6° horizontal at 16∶9. Near head-on views are ill-conditioned. V1's pre-round wait gives a different projection, and a zoomed sight uses another lens. The model holds this projection for movement and uses a separate weapon camera.

[The original 11 landmarks](reference/opening70.csv) had a median error of 4 pixels and a worst error of 16. See [the updated measurements](reference/opening.csv) and [render](evidence/opening.jpg). The median is now 2.24 px (0.30% of the image diagonal), worst 10.82 px (1.47%) on the right-hand door. These are in-sample, hand-read landmarks with 3–8 pixel uncertainty. A second check in the [tuning notes](tuning.md) evaluates door growth during an actual sprint. The reverse approach in V0 shows the windows on the left, the coat recess to the right and a sofa in front. [Camera 17](evidence/reverse.jpg) tests that relationship. Window fabrics, storage and lighting still differ.

## Testing the connections

`tests/traversal.test.ts` exercises the negative spaces both ways, the blocked stair, step and cover heights, jumps and misses, a dive, two roof bands, the open void, and a low eye under the crawl lintel. An upright capsule sweeps against the static solids including inclined roof faces. Rounded ends also test overhead edges. Diagonal motion is normalized. A 0.21 m step cannot clear a cabinet. A mantle sweeps each segment of the proposed arc to supported cover, then repeats the sweep during movement. Floors end at the balcony edges. Falling below −3.4 m ends the life. Glass is intact and solid. Shots pass between the rail bars. A continuous body and throw proxy keeps players and grenades behind the rails.

The [camera table](reference/cameras.csv) contains the stationary views, including low and reverse inspections. Run `WIDTH=640 HEIGHT=360 node tools/compare.mjs .cache/views` with the development server running. Camera 0 is the fitted opening. The remaining cameras are inspection poses. No claim of 12 independently calibrated views is supported. A route test checks connectivity in this build. It cannot recover the source's lengths.

### The west kitchen return

V0 viewer samples 54–60 establish a checker floor, a fridge and cooker opposite the dining arch and a tall cabinet just outside on the right. The runner turns right at the threshold. In 65–77 only the **north** edge of the service opening has a short worktop. V1 display frames 2399 and 4843 show its wood back from the entry. The initial model had a second 3.12 m run of cabinets opposite the cooker which closed this route. Removing it opens the floor below the picture and puts the muzzle obstruction at the service opening instead. West and east kitchens are now asymmetric.

At the assumed 0.99 m height, the floor contact, lip and tilt give camera height in [counter.csv](reference/counter.csv). Run `python tools/checkers.py ../native0 docs/reference/counter.csv` on the 640 × 360 viewer images to reproduce [kitchen.csv](reference/kitchen.csv). Project a 64 samples/m plane into each view, mask the gun and the area above the floor, remove local mean luma and measure the two dominant orthogonal spatial frequencies. For a checkerboard the two fundamentals are on the diagonals, with period √2 times the edge length. The measured edges span 0.287–0.316 m, median 0.301 m. They share the counter and focal length assumptions. The two frequency axes line up with the worktop directions, which puts the **tile edges** at 45 degrees. Fitting unmasked Manhattan lines alone can snap to the wrong family during the turn.

Using the counter tip at X −14.58, Z −7.56 anchors the local solution. Samples 65–71 imply a path near X −18.4, too close to the original right jamb at −18.28 for a 0.32 m radius. The revised dining arch spans −21.32 to −17.76. Scale and absolute positions have lower confidence than the visible widths. Compression, camera roll and slight magnification limit the single-frame estimates, especially as the scope rises after sample 74. The last three positions should not be used as velocity measurements. Cameras 38–41 cover the counter, slide entry, reverse and dining approach. Covered checks include straight sprint in both directions, crossing the south side while aimed in each stance, blocking prone bullets and throws on the north, clearing a standing line and mantling the lip.

In a 640 × 360 browser capture of camera 38, the end of the new counter is at about (297, 174), floor (297, 222). Those are fit constraints. The clock at (200, 120) and pendant at (308, 131) compare with approximately (202, 122) and (302, 115) in V0 sample 74. The pendant appears too low. The modeled worktop meets the north bank too far right in the image, near X 219 versus 177. Camera 41 places the dining arch inside edges around 133 and 359 px horizontally and the cooker at 291. The same landmarks are around 137, 370 and 295 px in V0 sample 56. The estimates leave room for a different depth or a separate end panel.

[Return width estimates](reference/return.csv) use both ends of the bottom edge on the same X plane. Run `python tools/return.py`. Nine V0 estimates span 2.19–2.43 m with median 2.306 m. In V2 at frames 4125, 4126 and 4129, the lower corner is harder to locate and the floor fit is degraded by occlusion. The median is 2.57 m with a range of 2.41–3.17 m. Treat V2 as support for widening the face, with weak evidence for the absolute dimension.

### Height of the west crossing

[Eight views](reference/planter.csv) cover the first pause and the approach to the second jump. The [estimator](../tools/planter.py) uses the turquoise front edge and the tile line below it. It removes camera roll and pitch using architectural verticals. With a common depth the difference of the two vertical slopes gives the height of one rail in depth units. Dividing apparent width by that difference gives the span in rail heights. The near edge of the planter projects out in front of the floor line. The growing bias as it approaches the camera is visible in the last two estimates.

At 1.095 m above the terrace the seven approach samples give a median 1.672 m span, compared with 1.736 m modeled. Including V2 2772 gives 1.704 m. Using that shared span at 2772 puts the eye 2.471 m above the terrace and predicts platform Y = 2.471 − 1.62 − 0.045 = 0.806 m. Frames 2877–80 give 2.51–2.55 m above the terrace. Raising the platform from 0.485 to 0.805 m reduces the first error from 321 to 1 mm, well inside the estimated 250 mm uncertainty. This uses assumed eye and rail heights and includes 2772 in the span fit. It does not establish millimeter accuracy. The inferred approach from 2880 to 2885 exceeds 12 m/s at fixed focus. The camera is leaving a zoomed state and the face is partly hidden. This short segment is excluded from speed fitting.

### Green entry, second view of the landing

V3 4493–4532 and 4593–4612 look down the landing from the west. A green wall has a paired coat hook and an ochre switch plate on the right of a high transomed door. Its left panel opens onto a dark chevron runner. An enemy starts crossing from the right around 4507 and gets to the left half by 4513. The player shoots through the opening at 4526. The second pass is especially useful for occlusion. Near the horizontal midline, the clear opening narrows from about 310 to 184 to 86 px at 4597, 4607 and 4612. At 4607 the inside edge of the jamb is near x=339 and the switch plate x=449. The far threshold disappears first. The changing yaw and camera origin limit absolute inference. This is an additional shape and occlusion check for the landing.

### A wider kitchen return

The [new view](evidence/galley.jpg) keeps the end and the measured floor unchanged. I extended the face to 2.306 m and moved the bank, rear wall and ceiling 0.811 m north, leaving the walking lane open. The closer end of the top is still at Z −7.56. The pendant is now at about (301, 119). Run `npx tsx tools/galley.ts` to reproduce the [inner edge projection](reference/galley.csv). Holding the visible tip and camera solution fixed gives the following absolute errors in pixels at 640 × 360.

| Set | N | Earlier median | Revised median | Earlier worst | Revised worst |
| --- | ---: | ---: | ---: | ---: | ---: |
| V0 66–75, used to fit | 9 | 35.90 | 1.39 | 38.47 | 6.81 |
| V2 4125–29, separate check | 3 | 23.89 | 5.95 | 47.76 | 24.61 |

The third V2 sample still disagrees. Apparent camera roll, blur, a partially hidden base and a different face thickness can all contribute. These are conditional horizontal errors on one edge. The extent of the bank along the north wall remains less certain. The worktop and shelf changes include physical collision, material and light data. Individual brass pulls and crockery are decorative.

### From the entry to the washroom

V4 1815–1868 provides a second view of the kitchen and resolves the fixtures. Approaching the [green wall](evidence/green.jpg) from the hall, the checkered floor is left, the brown reverse of the counter faces right, then the framed print and white arched shelf are right of the bath opening. The [vanity](evidence/basin.jpg) is against the east wall with a toilet beyond. The shower and the open leaf are on the west side. Low shelves sit below the window. [Looking back](evidence/bath-return.jpg), the vanity is left and the leaf is on the right. The visibility ray past the long hall ends at a shutter. Compare the [landing side](evidence/coat-door.jpg) to V3 4512.

`python tools/perspective.py ../sources 4 1655-1894` gives [11 usable oblique views](reference/fov4.csv). Median focal length 328.22 px, interquartile range 309.57–344.72. None in the straight 1815–1840 run qualified. The extrapolation to cameras 46–48 gives about 57.5° vertical for these three comparison views alone. At 1815 the outer door goes from roughly x 288 to 367 and the poster and niche center on 401 and 468. Camera 46 yields about 281–367, 400 and 479. For 1860 the inner jamb and leaf are around 220 and 446. In the first reverse estimate they were around 127 and 449. Moving the eye 68 cm back and correcting heading placed them near 226 and 446. The camera poses are fitted, not independent validation. The ceiling, shower partition, curtain shape and brightness down the hall still differ.

### Salon and gallery

The reverse bath view V4 #1860 resolves a narrow line into the bedroom. The return arch now spans x −15.86 to −13.28. Its right-hand reveal in that view is fixed, with the other reveal constrained by the coat closet. A similar rounded spring detail on the larger openings has nine solid steps per corner behind the curved face. The opening shape and furniture sizes remain estimates. [Door return](evidence/passage.jpg) and [reverse salon](evidence/salon-back.jpg) show the two sides of this circulation loop.

The sofa and armchair have independent cushions, backs and arms for cover. At the dining table the apron, posts, seat rows and chair backs have separate bounds. A prone shot along the centre can pass below it. The prone body cannot follow. A shot offset into the seat row meets the back, and a throw intersecting a post stops there. The test runs in both directions in tests/dining.test.ts. [Dining line](evidence/dinner.jpg).

### Surveillance room

V4 frames 6581, 6585 and 6600 show the breach, a turn towards the windows and a turn towards the balcony. At 6581 the left return of the kitchen opening projects at about 131 and the right at 311 of 640. The updated build puts them near 130 and 308. At 6585 the visible bank of drawers and electronics spans roughly 277–388. In the earlier build the equipment ran onto the left edge. Moving the desk to the glazed wall puts the rack between the windows around 274–388. At 6600 the mobile pinboard is at about 212–312, just left of the balcony door. The updated board appears around 214–315. These are hand registrations using the breach as the turning point and fitting view direction and focal length from surrounding openings. Camera poses 50–53 are provisional. The floor level, camera height and prop depth remain coupled. V4 frame 6420 also informs the Dark Room connection. The door to its left needs more work.

Desk, terminals, drawers, pinboard and rack share query geometry. A low shot can go under the worktop between drawers. The chairs, cables and tripod legs are cosmetic. One spawn was relocated clear of the new furniture. See the [wide view](evidence/watch.jpg), [desk](evidence/stations.jpg) and [balcony sightline](evidence/board.jpg).

### Exterior sightlines

Cameras 54–57 use angular estimates from vanishing points, then a robust fit of perspective projection against selected corners. The solve allows movement in head position and puts a soft constraint on angles. The camera fits and dimensions are correlated. Residuals from points used in the fit are registration checks, not independent scale measurements.

| Camera | Evidence and fit | What changed |
| --- | --- | --- |
| [54](evidence/trellis.jpg) | V5 597–605. The potted flowers at 598 are near (283, 269). Focal length roughly 232 px. Lower confidence because the floor and sky are clipped. | Added the iron grille, removed a false blind from the wall, placed the pot and changed the tile scale and angle. |
| [55](evidence/shutter.jpg) | V2 2772. The planter spans about 255–334 px. Clear evidence for one pair of projecting shutters, with less certainty about the exact hinge plane. | Moved to a single pair opposite the platform, removed the second narrow recess. The bank of buildings opposite the rail includes side streets, varied eaves and lower levels. |
| [56](evidence/ledge.jpg) | V2 5408. The far opening spans x≈267–313. The door, pitched roof and far blind give a provisional focal length of 263 px. | Removed the west wall shutter to leave the one light-colored doorway. Restored the projecting trim. |
| [57](evidence/court.jpg) | V1 4729. A closer view from the same run shows the west lantern and projecting surround. The measured lantern center is near (262, 102). The higher jamb is occluded in part. | Added cast frames, lower-story shadow, closed the vertical seams, added niches and hanging vines. |

Louver panels and render follow existing solid walls and shut openings. Decorative projections such as flower clusters and spikes are excluded from the movement and shot queries. The street is distance scenery. V5 1567–1594 only showed part of the red warning area. The later view at 6768–6857 establishes how to reach it. The model now includes a timed route. The playable roof keeps its analytic incline. Small curved caps are visual. The camera can still see farther across the city than can be measured precisely.

### Stairwell and timed roof route

V5 display frames 6768–6857 show a route through a part of the building which appeared blocked in the main landing views. The seating still blocks the right side at the bottom. On the left, climb ten 188.5 mm rises with a 280 mm going, turn around the end of the rail under the window and climb ten more to the 3.77 m level. Return through a 1.348 m door. The slats stand 163 and 326 mm above that floor under the 490 mm coping. The step counts, lip heights and three-second duration are estimates. The video shows a warning, a second doorway, a drop and a re-entry. It does not give surveyed elevations.

[Left flight](evidence/stair-58.jpg) · [Half landing](evidence/stair-59.jpg) · [Second flight](evidence/stair-60.jpg) · [Upper exit](evidence/stair-61.jpg) · [Across the court](evidence/stair-62.jpg) · [Reverse](evidence/stair-63.jpg) · [Looking in](evidence/stair-64.jpg)

Camera 65, standing partway up, uses a provisional 245 px focal length. Compare the [prior wall and cabinet](evidence/stair-before.jpg) with the [new landing](evidence/stair-65.jpg). V5 6768 places the central bright pane near (422, 96) and the first lamp near (306, 71) at 640 × 360. The render has them near (410, 111) and (308, 52), about 19 px off each with roughly 8 px reading uncertainty. Neither was present before. The render has brighter plaster, a heavier barrier and the upper flight obscures more of the right side. Two useful points cannot validate the whole view.

The clock starts at Z −10.23 on the climb, remains on through the turn and upper terrace, and clears while dropping back into the court or retreating downstairs. Waiting three seconds costs one life without a team point. This is a risky player shortcut. Bots avoid planning a stop inside the timed area. The floor diagram marks the upper path with dashes. The [solid inventory](reference/solids.csv) includes both levels.

### East low passage

In V6 the second clear left turn leads to two rows of photos, low storage and a noticeboard by a door toward a lit breach. The two wall openings are 1.34 × 1.19 m, with centres (4.65, 6.22) and (6.60, 4.60) in X,Z. The [crawl trace](reference/elbow.csv) holds a 0.52 m eye and a 0.70 m capsule. The frame and edge strips cover the exposed wallpaper without changing the sweep.

[Looking toward the photos](evidence/low-print.png) and [emerging into the bedroom](evidence/low-bedroom.png) use the same simulated path in opposite directions. Run `FREE=1 REVERSE=1 node tools/crawl.mjs .cache/duct` with the dev server. Omit FREE to see the weapon. On the forward comparison only, the camera adds a 0.046 radian pitch and a gradual look to the right to see the exit. The width of the view and both room planes are unchanged. In the reference the shelves and noticeboard are further left. A bright breach can be seen more clearly through the second door. The white leaf and the fixture above the exit in the game take up more space in the frame. The view agrees on the turn and the location of the darkroom in the graph. The difference in the long sightline remains unresolved.

### Crossing the open court

The two door planes at X ±5 are 10 m apart. The balconies have 5 m frontage. Their side rails are at Z ±2.5. The bands of tile run between them at Z ±3.64 with 1.84 m width and 0.182 m rise per metre toward the outer wall. A direct run at the middle rail stops. A failed jump from either band can end in the shaft. Lower landings and shutters visible below are scenery. V6 at viewer samples 8636–8693 shows a running route to the west apartment. The [timed trial](tuning.md#running-the-atrium-roof) and [inputs](evidence/atrium.csv.gz) include the mirror direction, which is a geometry test.

The southwest wall has plain plaster between the shutters. The opposite wall has a recessed pot and medallions. The west roofline, ridge and chimneys are inferred from the silhouette toward the Office. The roof angle and back face are uncertain. A separate route drops onto the northern apron from the timed stairwell. The high clay ridge above the Office is outside the play area.
