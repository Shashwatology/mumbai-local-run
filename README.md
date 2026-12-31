# LOCAL RUSH — मुंबई लोकल

An endless runner on the Mumbai suburban railway, in the spirit of Subway Surfers.
Three tracks, real lines, real station order, and a paper ticket for a start screen.

**Play:** https://shashwatology.github.io/mumbai-local-run/

## What is in v1

- **Three lines, real station order**
  - Central: Kalyan Jn → Thakurli → Dombivli → … → Dadar → CSMT
  - Western: Virar → Nallasopara → … → Bandra → Mumbai Central → Churchgate
  - Harbour: Panvel → Kharghar → … → Vashi → Kurla → Sewri → CSMT
  Station names appear on an overhead gantry in Marathi and English as you pass.
- **Endless runner core:** three tracks, lane change, jump, slide, speed ramp,
  distance score in km, tickets as pickups, crash and retry.
- **Track furniture:** ballast and sleepers, six rails, catenary masts, signals,
  km posts, platform lamps, foot-overbridge gantries, monsoon puddles, litter,
  slums, mill chimneys, water tanks, palms, refineries, mangroves.
- **Obstacles:** striped barriers (jump), caution banners (slide), parked rakes
  (change track), a cow on the track, and oncoming locals that come at you with
  a horn.
- **Three runners** — Aarav (college), Meera (office), Bunty (chai) — each with a
  procedural run cycle, lean, jump and slide poses.
- **Sound** is synthesised in the browser (no audio files): rail clatter tied to
  speed, horn, ticket chime, jump, slide, crash.
- **Ticket screen** in Marathi/Hindi and English, second-class ticket styling,
  best distance per line and a running ticket count, saved locally.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Change track | swipe left / right | ← → or A D |
| Jump | swipe up or tap | ↑ / W / space |
| Slide | swipe down | ↓ / S |
| Pause | ❚❚ | P or Esc |

## Run it locally

No build step, no dependencies. Open `index.html`, or:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Layout

```
index.html      screens: ticket, HUD, pause, journey ended
css/style.css   ticket-paper UI, HUD, cards
js/config.js    lines, station lists, runners, tuning, palettes
js/audio.js     WebAudio synth (rail clatter, horn, chimes)
js/art.js       sky, skyline, track-side props, runner rig, ticket pickup
js/game.js      projection, world, spawning, collision, render loop, UI
```

Everything is drawn procedurally on a 2D canvas with a real perspective
projection, so the whole game is a few text files with no image or audio assets.
