# Atithi

A 3D hotel management game for phones and laptops. You inherit a four-room guest house in Paharganj, Delhi, with ₹90,000, and grow it into a six-star palace. Later you can sell up and open in Goa or Udaipur.

## Run it

It is a static site with no build step:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. It needs a browser with WebGL 2. Any static host works.

The game saves in the browser as you play. When it runs as a Claude artifact, it also saves to your Claude account.

## What is in here

| File | What it does |
|---|---|
| `js/data.js` | Cities, rooms, staff, stars and prices: the numbers to tweak |
| `js/events.js` | Story events and goals |
| `js/sim.js` | The simulation: guests, staff, lift and money. No drawing |
| `js/ui.js`, `css/game.css` | Menus and dialogs |
| `js/main.js` | Start-up, clock, touch controls and saving |
| `js/kit.js`, `rooms.js`, `hotel3d.js`, `people.js`, `env.js`, `world.js` | The 3D view |
| `js/audio.js` | Music and sounds, all synthesised |
| `js/lib/three.min.js` | three.js r159 (MIT licence) |

## Test

Needs only Node. An auto-player runs seven full games and checks that the rules and the money hold:

```
node test/check.js 170
node test/bot.js 84 1 good delhi
```
