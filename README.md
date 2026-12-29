# Miami ring station

Walk, drive, fly and dock around a spinning space station with Miami laid along the inside. The ring goes from 120 m to
2,000 km across. Change its size and spin, and see what that does to gravity.

Press **N** to switch from sunset to night. Take the convertible down Ocean Drive and watch the hotel signs
and passing headlights reflect in the puddles.

It is one web page in plain JavaScript and WebGL2, with no libraries.

**[▶ Play it in your browser](https://jonzobrist.github.io/miami-ring/)** · **[Watch the video demo](https://youtu.be/DpYJrldj22g)**

![Ocean Drive at sunset, with the street and beach curving up and overhead](screenshots/ocean-drive-sunset.jpg)

## Watch the demo

[![Watch the video demo on YouTube](https://img.youtube.com/vi/DpYJrldj22g/maxresdefault.jpg)](https://youtu.be/DpYJrldj22g)

**[▶ Watch it on YouTube](https://youtu.be/DpYJrldj22g)**

## Try it

**[Play it in your browser](https://jonzobrist.github.io/miami-ring/).** Pick a tour under **Facts and tours**, or click
the picture and start walking. It needs WebGL2 and has been tested in Chrome on a Mac and Chromium on Linux.

To keep your own copy, open [`station/dist/index.html`](station/dist/index.html) here on GitHub and click
**Download raw file**. It is the whole thing in one 3.3 MB file. It loads its fonts from Google Fonts and otherwise works
offline.

## Screenshots

| | |
|---|---|
| ![The ring from outside with Earth behind it](screenshots/outside.jpg) | ![The city at noon from above Ocean Drive](screenshots/noon.jpg) |
| The ring from outside, 450 m across | Noon, in "A day in 60 seconds" |
| ![A speedboat in the air beside a cruise ship at night](screenshots/speedboat.jpg) | ![A speedboat heading for the downtown skyline at night](screenshots/skyline.jpg) |
| Weightless for a second off another boat's wake | Racing to downtown across Biscayne Bay |
| ![The shuttle cockpit, lined up with the docking slot in the hub](screenshots/docking.jpg) | ![The shuttle docked in a bay lit teal, with the boarding arm out](screenshots/docked.jpg) |
| Matching the station's spin, as in *2001* | Docked in the hub |
| ![An alligator crossing the road in front of a taxi](screenshots/alligator.jpg) | ![Looking down at the ring and Earth while falling from the hub](screenshots/hub-jump.jpg) |
| Every so often, an alligator crosses | Jumping from the hub |
| ![Neon hotels and traffic on Ocean Drive at night](screenshots/ocean-drive-night.jpg) | ![The page with its controls showing](screenshots/controls.jpg) |
| Ocean Drive at night | The controls: size, spin, time of day and more |

<details>
<summary>On a phone</summary>

<img src="screenshots/phone.jpg" width="320" alt="The page at phone size, with the tour controls above the size and spin sliders">

</details>

## The tours

You can play, pause, rewind and fast-forward every tour, or take over at any point.

- Cruise Ocean Drive at sunset
- Drive until the car floats
- Throw a ball that never lands
- Run until you weigh nothing
- Jump from the hub
- Dock like in *2001*
- Grow from three blocks to the whole city
- Wait for the alligator to cross
- Race a speedboat to downtown at night
- A day in 60 seconds
- See Miami's lights arch overhead

## Ring sizes

The slider covers everything from 120 m to 2,000 km, with shortcuts for these sizes:

| Shortcut | Diameter |
|---|---|
| Small wheel | 120 m |
| *2001*'s Station V | 300 m |
| Easy spin | 450 m |
| Stanford torus | 1.8 km |
| O'Neill cylinder | 8 km |
| City ring | 120 km |
| Bishop ring | 2,000 km |

Thrown balls, jumps and falls follow the true paths for the ring's size and spin.

## Try the throw lab

Drop a ball with **G** on the 120 m wheel. Watch where the pink path meets the floor. Why does it land
behind the spot directly under your hand? Press **P** or click the neon equation to pause the scene.
Switch between **Ring** and **Space** and scrub through the same flight. In space the ball travels straight
while the gold dot marks the release point moving with the ring.

Throw a ball with **F**. Press Esc to free the mouse and click a pink trail. The lab pauses near the point
you clicked. Click the plot or scrub through time to see the numbers in the equation change. If you
select a point after a bounce, the lab starts that flight at the bounce. Press **P** for the latest launch.

The floating equation fades after five seconds. Toggle the pin next to the equation in the scene or the
lab to keep it on the trail. Unpin it to let it fade again. You can still select a trail after the label fades.

The pink trail and its dashed comparison fade together. The closer you are to any part of the pink
trail, the longer it lasts. Allow five minutes under 10 m, three minutes from 10 to 30 m, and one
minute beyond 30 m. Moving changes the fade rate without resetting the timer. Pinning the equation
pauses the fade. After the trail disappears, **P** can still replay the latest throw.

Drag the pink curve in the lab or change the spinward, upward and across speeds. The dashed mint line
keeps the original flight in view.
Try **Stop in space** to cancel the spin, then **Throw in 3D** to replay from the original release point.
**Reset** restores the selected launch before replay. Closing the lab leaves the scene untouched.

The diagram shows the plane of rotation up to the next contact. The 12-second preview extends to include
a later click. Speed across the ring can still bring the ball to a side wall. Short flights start at quarter
speed. With reduced motion, press Play to start.

## Controls

Click the picture to look around with the mouse, and press Esc to free it.

| | Keys |
|---|---|
| On foot | W A S D to walk, Shift to run, Space to jump |
| Driving | W and S for gas and brake, A and D to steer, Space to hop |
| Speedboat | W and S for the throttle, A and D to steer |
| Flying | W A S D to fly, E and Q for up and down, Shift for speed |
| Docking the shuttle | W for forward, S for back, A and D to roll |
| Tours | J, K and L to rewind, pause and fast-forward |
| Anywhere | F throws a ball, G drops one, P opens the latest throw, N changes the time of day, M turns the music on or off, H hides the controls |

Music is off until you turn it on. The page plays it on its own small synth. During the docking tour, that's
*The Blue Danube* (Johann Strauss II, 1867).

## Build it

You need Node 22 or later, and Python 3 for the full rebuild. Run everything from the `station` folder:

```bash
cd station
```

```bash
./rebuild.sh
```

```bash
node build.mjs
```

`rebuild.sh` generates the shaders and the test page, `dist/test.html`. `build.mjs` then makes the finished page,
`dist/index.html`. After changing the source, run `python3 fallbacks.py` as well to refresh the reduced-motion and
older-graphics test pages.

Pushing a new `station/dist/index.html` to `main` updates the [play page](https://jonzobrist.github.io/miami-ring/).

## Where things are

`station/` is the complete working folder, so it keeps every test picture and old version. It takes up about 570 MB.
These paths are inside it:

| Path | What it is |
|---|---|
| `v3/` | The current source |
| `v3/page.html` | The page, buttons and text |
| `v3/main.js` | Controls, camera and main loop |
| `v3/engine.js` | The ring, the hub and 3D drawing |
| `v3/neon.js` | Wet pavement, street lighting, car highlights and projecting hotel signs |
| `v3/_s1.js`, `v3/_f2.js` | Shaders and frame drawing |
| `v3/cast.js`, `gator.js`, `boat.js`, `dock.js`, `day.js` | People and cars, the alligator, the speedboat, the docking, the 60-second day |
| `v3/tours.js` | The guided tours |
| `v3/music.js`, `waltz.js` | The synth and the waltz |
| `v3/phys.js` | Spin and gravity maths |
| `v3/throws.js` | Trail selection, flight diagram and throw replay |
| `osm/`, `convert.mjs` | Map downloads, and the script that lays them along the ring |
| `sculpt/` | Scripts that generate the people, cars and alligator |
| `dist/` | Built pages |
| `v1/`, `v2*/`, `v*-live/`, `v3-pre*/` | Earlier versions |
| `bt/`, `dk/`, `dy/`, `lp/`, `tl*/` and loose files | Test scripts, results and pictures |

**Don't edit `v3/shaders.js` or `v3/frame.js`.** `rebuild.sh` generates them from `_s1.js` and `_f2.js`, and overwrites
any changes.

## Test it

The checks drive a hidden copy of Chrome and expect it in `/Applications` on a Mac. Build the test page first, and stay
in the `station` folder. The full list has 44 checks and takes about two minutes:

```bash
tr '\n' '\0' < dk/run.txt | xargs -0 -P4 -I{} zsh -c '{}'
```

Results go in `tl5/`. To check only the physics:

```bash
node test.mjs v3/phys.js
```

## Credits

Made by [jonzobrist](https://github.com/jonzobrist) with [Claude Code](https://claude.com/claude-code).

The wet asphalt and clear-coat lighting shaders adapt techniques from the MIT-licensed
[Hyper-Realistic 3D Game Engine](https://github.com/palych65/hyper-realistic-3d-game-engine/tree/5e3137b0f07accd129c1adf55ba117df60e09351)
by palych65 and @matthewabides. The [license notice](station/v3/neon.js) is included in the downloadable page.

## License

The code, models and pictures are under the [MIT license](LICENSE). The map data is © OpenStreetMap contributors, under
the ODbL. See [DATA-LICENSE.md](DATA-LICENSE.md).
