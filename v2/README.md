# LOCAL RUSH 3D (v2)

Rebuild of Local Rush as a real 3D game with Three.js. Desktop first: full-screen
landscape, WASD + mouse, 60fps target. The 2D canvas version is still in the repo
root as the previous version.

## Run it

ES modules need a server, not file://:

```bash
cd v2
python3 -m http.server 8000
# open http://localhost:8000
```

Dev params: `?s=<metres>` start point, `?t=<seconds>` fast-forward.

## What is in this build

- Three.js r160, vendored in `vendor/` so there is no build step and no CDN at runtime.
- The Kalyan–CSMT corridor as a straight 3D run: three tracks, six rails, ~7800
  sleepers, ballast, catenary masts next.
- **Real buildings**: 7,705 building footprints within 230 m of the Central line,
  extracted from OpenStreetMap (Overpass API) and cached in
  `data/buildings-central.json` as oriented boxes with heights. Height comes from
  the `height` tag, else `building:levels` × 3 m, else a default. The extract is
  committed so the game never calls a live API. © OpenStreetMap contributors, ODbL.
- A 12-car rake: coach bodies, window strip, open doorways with footboards, grab
  poles, and riders hanging out of the doorways.
- Station structures: platforms, platform edge stripes, pillars, roofs, lamps, and
  a foot overbridge carrying the station name board in Marathi and English.
- Morning lighting: hemisphere + directional sun with shadows, exponential-ish fog,
  sky dome with a horizon haze, ACES tone mapping.
- A runner with a run cycle, lane change, jump, sprint and mouse look.

## Not done yet

- Station distances are evenly spaced placeholders, not surveyed. Station lat/lon
  from OSM will replace them.
- No gameplay yet: no obstacles, collisions, scoring or crash.
- Building facades are one of three tiled window textures; no balconies, tanks,
  hoardings or shopfronts.
- Frame budget is untested on real hardware; instanced meshes are in place but the
  sleeper count and shadow map still need a pass.
