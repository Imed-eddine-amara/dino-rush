# Dino Rush

**▶ [Play it live](https://imed-eddine-amara.github.io/dino-rush/)**

![Dino Rush gameplay](screenshot-play.png)

An endless runner in the spirit of Chrome's offline dinosaur — rebuilt with a bit more
life: a parallax pixel world that cycles through day, dusk, night and dawn, coins with
combo multipliers, four power-ups, bird stomps, near-miss bonuses, meteors that leave
burning craters, in-run missions, awards, a skin shop and a synthesised soundtrack.

No build step, no dependencies, no asset files. Open `index.html` in a browser, or serve
the folder locally (recommended — `file://` blocks `localStorage` in some browsers, so
your best score won't persist):

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

<img src="screenshot-menu.png" alt="Dino Rush menu" width="420">

## Play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Jump | `Space` / `↑` / `W` | Tap the stage, or JUMP button |
| Double jump | Press again in mid-air | Tap again |
| Duck / fast-fall | `↓` / `S` | Swipe down, or DUCK button |
| Pause | `P` / `Esc` | ⏸ button |
| Mute | `M` | 🔊 button |

- **Stomp** a bird by landing on it while falling: +120 and a bounce.
- **Coins** are +10 × multiplier. Consecutive coins raise the multiplier (up to ×5);
  miss the window and it resets.
- **Power-ups**: Shield (blocks one hit), Magnet (pulls coins), Rocket (invincible,
  double points), Slow-mo (calms the world).
- **Near misses** award +30 and a little flash.
- **Missions** are rolled per run; each one completed pays bonus coins at the end.
- **Coins persist** — spend them on skins in the shop.

## Code map

```
index.html      markup, fonts, script order
style.css       presentation: HUD, overlays, shop, responsive/mobile layout
js/core.js      math helpers, weighted random, localStorage wrapper
js/audio.js     WebAudio synth: all sound effects + optional chiptune
js/config.js    physics/balance constants, colour themes, missions, awards
js/sprites.js   pixel-art sprite factory (rects on a low-res grid -> cached canvas)
js/world.js     parallax background, day/night palette, entities, spawner
js/engine.js    game loop, dino physics, collisions, power-ups, rendering
js/ui.js        screens, HUD sync, shop/awards/stats/help
js/main.js      bootstrap, canvas DPR sizing, portrait rotation gate
```

Sprites are declared as grids of characters (`F` body, `S` shade, `E` eye, `P` pupil)
and rendered at integer scale, so they stay crisp at any device pixel ratio. At night
they are lit with a soft skin-coloured glow.

## Tuning

Most difficulty lives in `js/config.js`: gravity and jump velocity, base/max speed,
obstacle spacing, power-up durations. The sky changes theme every `cycleMeters`, and
speed ramps over the first ~2200 m.
