# Parallax

A first-person team deathmatch in two apartments across a courtyard. Cut through the kitchens, fight across the tiled roofs, or take the two jumps between the rear balconies. For a harder crossing, take the left stair on the landing. Turn right at the window, sprint through the upper doorway and jump as your feet leave the cap. You have three seconds to get back in bounds. The apartments and the three weapons were built in Three.js using the supplied Stakeout field guide and gameplay recordings as references. Their dimensions and timings are estimates.

![Opening view with HUD and Kestrel carbine in the living room](docs/evidence/living.jpg)

[Watch a short round](docs/evidence/round.webm) with a carbine, respawn and last-second win. This earlier seeded bot match was rendered at fixed simulation intervals. See the [performance measurements](docs/validation.md) for real frame times.

## Play locally

Use Node.js 22.12 or newer, npm, and a desktop browser with WebGL 2, pointer lock, keyboard, and mouse. Hardware acceleration is strongly recommended. Install dependencies once with an internet connection. The game serves its own assets and sound.

```sh
git clone --branch astra/stakeout-fps https://github.com/shahrdazri-ctrl/Fps-shooter.git
cd Fps-shooter
npm ci
npm start
```

Open [127.0.0.1:5173](http://127.0.0.1:5173) and click **Play**. The click captures the mouse and starts audio. Play runs the match in this tab. The default is six per team, first to 50, with a six-minute limit and automatic respawn. Settings changes to team size and score apply to the next new local match. Use Esc and **Leave** to return to the title screen. Select **New round** to restart.

At the default spawn, turn left toward the dining arch. Keep moving through the checkerboard kitchen. Turn right to look along the counter toward the landing. Try a sideways slide across the opening and aim while moving. For the balcony crossing, return to the TV and follow the arch beside it down the gallery. Cross the bedroom and turn right through the double doors. Turn right again for the living-room shortcut. Stay a step out from the wall and press Space facing the turquoise planter to climb it. Sprint and jump a couple of steps later. Stop on the yellow-tipped planks to aim, then sprint and jump over the next planter. Turning left at the bedroom doors takes you along the shared terrace to two level jumps toward Surveillance.

| Action | Default input |
| --- | --- |
| Move, look | W A S D, mouse |
| Sprint in any direction | Left Shift |
| Crouch or stand, slide at speed | Tap C |
| Prone, dive at speed | Hold C |
| Dedicated slide, dive, prone toggle | X, V, Left Ctrl |
| Stand, jump or mantle low cover | Space |
| Fire, aim | Left, right mouse button |
| Reload, throw grenade | R, G |
| Automatic carbine, scoped bolt rifle, pistol | 1, 2, 3 or wheel |
| Scoreboard, release mouse | Tab, Esc |

Use **Settings** for key bindings, sensitivity, aimed sensitivity, aim and sprint toggles, camera motion, flash intensity, volume, vertical field of view, minimap and graphics. Low caps the render budget at 291,600 pixels, uses a diffuse material for scenery and simplifies characters and weapons. On first launch the game selects Low if it recognizes a software renderer. Other systems start on Balanced. Your saved choice takes priority. It retains direct and indirect lightmaps and skips hidden triangles inside batches. Balanced targets up to 2,073,600 pixels. High adds [temporally filtered voxel ray shadows](docs/lighting.md). All presets use the baked lighting. Turn on hardware acceleration and try Low if the frame rate is poor.

To cross the atrium quickly, sprint out of the double doors and turn toward either tiled ledge. Press Space about two metres before the side rail. Steer along the tiles, then turn diagonally and jump from the last part of the roof onto the opposite balcony. A closer approach to either side rail gives a slower climb. The center drops away.

## Play with another client

Start one server. Open the same URL in two separate browser windows or profiles and click **Join server** in each. The first two clients are opponents. A bot takes over a departed player's slot. Rejoining takes an available seat with its current health, ammunition and respawn timer. In a duel the first life starts on the north sightline. Respawns favor cover. Esc leaves the network match running. Use **Leave** to disconnect. A client can start another round after the score or time limit.

For a short two-player session, stop the dev server and run the following from the project directory. The environment variable syntax is for a POSIX shell.

```sh
npm run build
TEAM_SIZE=1 SCORE_LIMIT=2 npm run serve
```

For the standard production build and full teams use `npm run build && npm run serve`. By default the server binds to loopback on port 5173. Set `HOST` to a trusted LAN interface and `PORT` to change the listener. Connect both clients to the same host and port. Use a secure origin where required for browser features. The Node process serves both the build and the authoritative WebSocket match at `/match`. A static host alone can run local play. This is one in-memory room for trusted play, without accounts, matchmaking or persistent stats. Two automated browser clients have been exercised. A session with two people remains untested.

## Inspect the build

Run `npm run typecheck && npm run lint && npm test && npm run build`. Launch with `npm start` for the development camera. While playing, F2 enters or exits free flight. Use the number keys for the first ten cameras, left and right brackets to cycle through the full set, Space and C for height, and F3 for collision geometry. Production does not expose the inspection controls.

See the [map](docs/map.md), [tuning](docs/tuning.md), [test record and limitations](docs/validation.md), [reference coverage](docs/reference/coverage.csv) and [asset notes](ASSETS.md). The map is an estimate and character animation is procedural. The [reference review](docs/reference/README.md) covered each available overview image and selected full-size sequences. On the test machine with software rendering, even Low averaged only 3.7 frames per second in a 90-second run. Hardware GPU performance remains unmeasured.

For the next development session, see the [agent handoff](HANDOFF.md) for the revision history, test results and remaining checks.
