# AGENTS.md

How we work on Miami ring station. This is for anyone changing the code, human or AI. The [README](README.md) covers
what the project is, how to play it and where each file is.

## The short version

1. Work in `station/`. Change the source in `station/v3/`, never the built files.
2. Build, run all 38 checks, read the results, and look at pictures of what you changed.
3. Keep it to one self-contained page: no libraries, no network calls, 60 frames a second.
4. Get the facts right. Real places, real physics, nothing made up.
5. Say what you didn't test.

## Changing the code

- **Never edit `v3/shaders.js` or `v3/frame.js`.** `rebuild.sh` generates them. Edit `v3/_s1.js` (shaders) and
  `v3/_f2.js` (frame drawing) instead.
- `rebuild.sh` then runs `edit_shaders2.py`, `edit_shaders3.py` and `edit_shaders4.py`, which find and replace exact
  text in those files. If you change a line that one of them looks for, update the script too. The build stops with an
  error if the text isn't found.
- Use plain JavaScript, WebGL2, and the Node and Python standard libraries. There is no `package.json`, and we want to
  keep it that way.
- Give a big feature its own file, like `boat.js`, `day.js` and `dock.js`. Then add it to the list in `build.mjs` and
  put its `//@NAME` marker in `page.html` or in the file it belongs inside.
- Match the code around you: compact, with a short plain comment on what each part is for. Distances are in metres,
  times in seconds.
- `v1/`, `v2*/`, `v*-live/` and `v3-pre*/` are snapshots from before the project used git. Leave them alone and don't
  add more. Use commits and branches.

## Building

Run these from `station/`, in this order:

```bash
./rebuild.sh
```

```bash
node build.mjs
```

```bash
python3 fallbacks.py
```

They make the test page, the finished page, and the reduced-motion and older-graphics test pages. Commit the rebuilt
`dist/` files with the source change that caused them.

## Testing

Run the full list before every push. It needs Google Chrome on a Mac and takes about two minutes:

```bash
tr '\n' '\0' < dk/run.txt | xargs -0 -P4 -I{} zsh -c '{}'
```

**The commands don't fail when a check does, so read the results in `tl5/`.** Start by looking for errors:

```bash
grep -nE 'EXC |EVAL |FAIL|LOG ' tl5/*.txt
```

The only line you should see is `Blocked pointer lock` in `refused.txt`. That check blocks mouse look on purpose. Then
check that every tour rewinds exactly:

```bash
grep -oE '"(seekDiff|freshDiff)":[0-9.e-]+|"pauseHolds":[a-z]+' tl5/t[abcd].txt tl5/tdock.txt
```

Both differences should be 0 and every `pauseHolds` should be `true`, for all eleven tours.

- **Look at pictures.** Passing checks don't show that something looks right. Use `node shot.mjs jobs.json` to
  photograph the change by day, at sunset and at night, and at more than one ring size.
- **Watch moving things for flicker.** `dk/jump0.json` to `dk/jump2.json` compare one frame with the next. The picture
  should only jump at planned camera cuts.
- **Measure speed** with `dk/fps.json` if you add anything that is drawn.
- **Add a check for each new feature** and put it in `dk/run.txt`.
- **Test a release from a fresh clone.** That catches files you forgot to commit. It also keeps your own copy clean,
  because a full run retakes about 70 pictures and rewrites the results. Only commit those when they show something new,
  since each set makes the repo bigger for good.

## Rules for the page

The page has to work as one downloaded file, on GitHub Pages and as a Claude artifact. So:

- Everything goes inside the one HTML file, which must stay under 16 MB. The only thing it loads is Google Fonts.
- Sound, full screen and mouse capture only start from a click. The page must carry on normally if the browser refuses.
- It works at 360, 390 and 700 pixels wide with no sideways scrolling.
- Text is at least 13 px, and buttons are at least 44 px tall.
- Every feature has a calm version for people who ask for reduced motion. In the code, that is `calm`.
- It still runs on older graphics hardware. The `none`, `nohdr` and `noclip` pages in `dist/` test this.
- Settings saved by earlier versions still load.
- It draws 60 frames a second, which leaves 16.7 ms for each one.

## Tours

Every tour can be played, paused, rewound, fast-forwarded and taken over at any moment. To make that work, the scene
must depend only on the tour's time, so the same second always looks the same. Don't use random numbers or the clock.

To add one:

1. Define it in `v3/tours.js`. Give it an `at(t)` function if you can work out the scene from the time. Otherwise the
   page records it as it plays.
2. Add its button to `v3/page.html`, with `data-t` set to the tour's name.
3. Write short captions. Work out any numbers in them from the ring's real size and spin.
4. Make sure Take over hands control to the player smoothly, and that switching to another view or tour leaves nothing
   behind.
5. Add checks for rewinding, phone sizes, reduced motion and older graphics. `dk/tj.json`, `dk/phone.json` and
   `dk/fcalm.json` are good ones to copy.
6. Update the tour count and list in the README and in the page's search description.

## Look, sound and content

- **The setting is the real Miami.** Streets, shoreline, buildings and hotel names come from OpenStreetMap at true
  scale. Don't invent places.
- **The mood is Miami Vice in the 90s:** neon, pastels, sunsets and synths. Don't use the show's music, logo or
  characters, and don't put real brand badges on cars.
- **The physics is real.** Anything thrown, dropped or jumping goes through `v3/phys.js`, which `test.mjs` checks
  against a separate calculation.
- **Every stated fact is true.** If you can't confirm it, leave it out.
- **Mouse look works like a normal video game:** click to capture the mouse, Esc to free it.
- **Music is off until someone presses the button.** `AUTO_MUSIC` in `v3/tours.js` controls this. Keep it `false` during
  development.
- **Music is original or out of copyright,** and is played by the page's own synth. No recordings.

## Licenses and privacy

- Our code, models and pictures are MIT. Map data is ODbL, as [DATA-LICENSE.md](DATA-LICENSE.md) explains. Keep
  "Map © OpenStreetMap contributors" visible on the page and in every picture.
- Don't add anything we don't have the right to share under those licenses.
- The repo is public. Keep out personal details, private addresses, passwords and keys. Never commit the `prof-*`
  folders, which are Chrome profiles left behind when a check is interrupted.

## Commits and releases

- Keep the top level small, because GitHub lists it above the README. Working files go in `station/`.
- Say what changed and why in the commit message. If Claude helped, keep its `Co-Authored-By` line.
- **Pushing a changed `station/dist/index.html` to `main` publishes it** to the
  [play page](https://jonzobrist.github.io/miami-ring/). Only push a build that has passed the checks.
- After a release, confirm that the play page is the same file as your build:

```bash
curl -s https://jonzobrist.github.io/miami-ring/ | cmp - dist/index.html && echo "live page matches"
```

- When you report on your work, say what you tested and what you didn't. So far we have only tested in Chrome on a Mac,
  not in Safari, Firefox or on a real phone.
