# Miami ring station

Walk, drive, fly and dock around a spinning space station with Miami Beach and downtown laid along the inside. The ring
goes from 120 m to 2,000 km across, and you can change its spin and feel what that does to gravity.

![The ring from outside, a speedboat at night, parked cars, the docking shuttle's cockpit, Ocean Drive at night and an alligator](preview.jpg)

It is one web page written in plain JavaScript and WebGL2, with no libraries.

## Run it

Open `dist/index.html` in a browser that supports WebGL2. Nothing needs installing. The page loads its fonts from
Google Fonts and otherwise works offline.

It has only been tested in Chrome on a Mac.

## What's in it

- **Ways to look around:** on foot, driving, riding a lift to the hub, flying, or from outside. Click for mouse look and
  press Esc to let go.
- **Eleven guided tours** with play, pause, rewind and fast forward. You can take over at any point.
  They include a night speedboat race, a jump from the hub, a day in 60 seconds, an alligator crossing the road, and
  docking a shuttle with the spinning hub.
- **Real physics:** thrown balls, jumps and falls follow the true paths for the ring's size and spin.
- **Music**, off until you press the button. It is played by a small synth in the page. The docking tour plays
  *The Blue Danube* (Johann Strauss II, 1867).

## Build it

You need Node 22 or later, and Python 3 for the full rebuild.

```bash
./rebuild.sh
```

```bash
node build.mjs
```

`rebuild.sh` generates the shaders and the test page, `dist/test.html`. `build.mjs` then makes the finished page,
`dist/index.html`. After changing the source, run `python3 fallbacks.py` as well to refresh the reduced-motion and
older-graphics test pages.

## Where things are

| Path | What it is |
|---|---|
| `v3/` | The current source |
| `v3/page.html` | The page, buttons and text |
| `v3/main.js` | Controls, camera and main loop |
| `v3/engine.js` | The ring, the hub and 3D drawing |
| `v3/_s1.js`, `v3/_f2.js` | Shaders and frame drawing |
| `v3/cast.js`, `gator.js`, `boat.js`, `dock.js`, `day.js` | People and cars, the alligator, the speedboat, the docking, the 60-second day |
| `v3/tours.js` | The guided tours |
| `v3/music.js`, `waltz.js` | The synth and the waltz |
| `v3/phys.js` | Spin and gravity maths |
| `osm/`, `convert.mjs` | Map downloads, and the script that lays them along the ring |
| `sculpt/` | Scripts that generate the people, cars and alligator |
| `dist/` | Built pages |
| `v1/`, `v2*/`, `v*-live/`, `v3-pre*/` | Earlier versions |
| `bt/`, `dk/`, `dy/`, `lp/`, `tl*/` and loose files | Test scripts, results and pictures |

**Don't edit `v3/shaders.js` or `v3/frame.js`.** `rebuild.sh` generates them from `_s1.js` and `_f2.js`, and overwrites
any changes.

This is a complete working folder, so it keeps every test picture and old version. It takes up about 570 MB.

## Test it

The checks drive a hidden copy of Chrome and expect it in `/Applications` on a Mac. Build the test page first. The full
list has 38 checks and takes about two minutes:

```bash
tr '\n' '\0' < dk/run.txt | xargs -0 -P4 -I{} zsh -c '{}'
```

Results go in `tl5/`. To check only the physics:

```bash
node test.mjs v3/phys.js
```

## License

The code, models and pictures are under the [MIT license](LICENSE). The map data is © OpenStreetMap contributors, under
the ODbL. See [DATA-LICENSE.md](DATA-LICENSE.md).
