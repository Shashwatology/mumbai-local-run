# LOCAL RUSH — मुंबई लोकल

An endless runner set on the Mumbai suburban railway. Real lines, real station
order, real building footprints from OpenStreetMap, and a clock that decides
whether you are running with the rush or against it.

The working title is **Local Rush**; the name is being decided (Last Local and
Footboard are the other candidates).

| Night, Kalyan Jn | Morning rush |
| --- | --- |
| ![Night at Kalyan Jn](docs/screenshots/night.jpg) | ![Morning rush](docs/screenshots/morning.jpg) |

Both screenshots are from a 390 x 844 phone viewport. Portrait on a phone is the
design target; keyboard and mouse work on a desktop.

## Status

Playable prototype, in active development. Not a finished game yet.

**Working**

- A 3D corridor of the Central line built from real map data: 7,705 building
  footprints within 230 m of the line, placed as oriented boxes with real heights.
- A 12-car rake: open doorways, footboards, grab poles, riders hanging out.
- Stations with platforms, pillars, roofs, foot overbridges and name boards in
  Marathi and English.
- Time of day driven by a real clock, from monsoon morning to last-local night:
  sun angle, sky, fog, sodium lamps, lit windows, coach lights, crowd density.
- Portrait phone layout with touch controls, and a phone-sized pixel budget so a
  mid-range Android can hold frame rate.

**Next**

- Station positions surveyed rather than evenly spaced.
- Facade variety and street-level detail: hoardings, cables, dishes, shop signs.
- Platform crowds tied to the clock.
- Pedestrians, cyclists, dogs, a passing train.
- The story spine: one night, one train, carry something to CSMT before the last
  fast local.

## Play it locally

The game is an ES module that fetches a data file, so it needs a server; opening
`index.html` from disk will not work.

```bash
cd v2
python3 -m http.server 8000
# open http://localhost:8000
```

No build step, no package manager, no CDN at runtime: Three.js is vendored in
`v2/vendor/`.

If you host it on GitHub Pages, publish the `v2/` folder, not the repository root.

Dev parameters: `?s=<metres>` start point, `?t=<seconds>` fast-forward,
`?hour=<0-24>` freeze the clock at a time of day.

## Controls

Phone (portrait):

| Gesture | Action |
| --- | --- |
| Tap, or swipe up | Jump |
| Swipe left / right | Change line |
| Swipe down | Duck |

Desktop: `W A S D` or arrow keys to move, `SPACE` to jump, `SHIFT` to run,
drag with the mouse to look around.

## How the world is built

`v2/fetch_osm.py` queries the Overpass API for building footprints along the
Kalyan–CSMT corridor and writes `v2/data/buildings-central.json`: one oriented box
per building, `[distance_from_line, distance_along_line, width, depth, rotation,
height]`. Height comes from the `height` tag, else `building:levels` x 3 m, else a
default. The extract is committed, so the game never calls a live API while you
play.

Buildings are drawn as instanced meshes in height bands, with procedurally drawn
facade textures: window grids with grilles, curtains and open windows, painted
bands, plaster patches, exposed brick, water staining, and a shopfront row with
awnings and signboards at the base of the low blocks.

Everything else in the corridor, including the track, stations, rake and lamps, is
generated in `v2/src/main.js`.

## Repository layout

```
v2/                     the 3D game (this is the game)
  index.html            portrait shell, HUD, touch hint
  src/main.js           the whole world and the runner
  data/                 committed OpenStreetMap extract
  vendor/three.module.js
  fetch_osm.py          rebuilds the OSM extract
index.html, css/, js/   the earlier 2D canvas prototype, kept for reference
```

## Credits and licences

- Building footprints: © OpenStreetMap contributors, available under the Open
  Database License (ODbL). The extract is used unmodified apart from the box
  simplification described above.
- Three.js: MIT licence, vendored in `v2/vendor/three.module.js`.
- Station names and line order are the real ones on the Central line.

This is a fan project. It is not affiliated with Indian Railways or any transport
authority.
