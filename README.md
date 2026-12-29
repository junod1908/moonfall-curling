# MOONFALL CURLING — gravity drops every end: 8 ends, 128 stones, 12 rival skips, sweep it straighter on lunar ice

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/junod1908/moonfall-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/junod1908/moonfall-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Gravity drops every end.** Start at 1.00g and finish at 0.16g. The same release speed sends a stone farther as gravity falls. Curl grows stronger as the stone slows. Pick a line through the guards, then spend brush heat to carry farther and straighten the finish.

## Play

From this directory run `python3 -m http.server 8000 --directory game` and open [Moonfall Curling](http://localhost:8000). The browser loads native modules from the local server. No build, downloads, or account required.

Choose **Play** for the skip ladder, two-player hotseat, or drills. Select any rival and rink. A skip starts on home ice, where their delivery error is smaller. Win to challenge the next skip.

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Aim | Point on the ice | Up / Down |
| Call | Draw, Guard, Takeout, Freeze | 1 / 2 / 3 / 4 |
| Turn | Spin buttons | Q / E |
| Weight | Drag the meter or select Guard, Draw, Hack, Takeout, Peel | Left / Right |
| Throw | Click the ice or Release | Space |
| Sweep | Hold on the ice or Sweep during the slide | Hold Space after release |
| Pause, help, sound | Top-right controls | Esc or P, H, M |
| Navigate menus | Click a button | Tab or arrows, Enter, Esc |

Hold Shift for larger aim and weight adjustments. The dots show the unswept path, including collisions. Calls set a starting line and speed. The weight meter displays launch speed in sheet pixels per simulation second. Presets compensate for gravity and the rink’s pebble. Change turn before selecting a call to line it up from the other side.

A guard stops short of the rings. Draw into the house, freeze against a rock to make it harder to remove, or throw a takeout through the target. Hack is a softer hit and peel is the heaviest weight. Sweep only your moving shooter. Release to restore full drag and cool the brush. Overheating locks the broom until it cools below 40%.

## Match rules

- Red opens. The hammer icon uses the last thrower’s team color. Each side alternates eight shots. A blank keeps the hammer. Otherwise the side that did not score throws last next end.
- Clear the far red hog line completely or touch a stone. Touching a side or passing completely beyond the back line removes the stone. Removing an opposing free guard during the first five throws restores the position and costs the shooter.
- Count one point per stone touching the house closer to the button than the opponent’s best. Tied matches continue at 0.16g until an extra end decides the winner.
- Pause to review scores, disable impact motion, restart, or concede an end. A concession awards two points to the opponent. Hotseat concessions apply to the active player.

## Scale and verification

- 8 ends × 8 stones × 2 sides = 128 regulation deliveries.
- 8 gravity levels in `data-rinks.js` — 1.00, 0.84, 0.68, 0.52, 0.40, 0.28, 0.21, 0.16.
- 6 selectable rinks with individual drag, curl, and ice tint. 12 skips in `data-skips.js` with preferred calls, aggression, accuracy, sweeping strength, team color, and home rink.
- 24 seeded single-shot challenges in `data-drills.js` — button draw, guard, removal, freeze, hit and stay, and scoring two, each with four setups.
- 4 calls and 5 named weight presets. Preview, rival search, and play share the 120 Hz physics step.

Run `node tests/curling.mjs` with Node 24. Check syntax with `for file in game/src/*.js; do node --check "$file" || exit 1; done`. Reproduce staged views by appending `?shot=cover`, `?shot=aim`, `?shot=sweep`, or `?shot=score` to the game URL.

## Production notes

All visuals and sounds are original and generated locally in code. The 1280 × 720 letterboxed canvas uses a top-down ice surface, cool granite, coral and ice-blue handles, and amber instruments. The Earth, sky, ice and terrain are seeded textures in `render-sheet.js`. Stones, broom, trails and the foreground stone come from `render-stones.js`. The title uses custom vector lettering. Web Audio synthesizes the hum, slide, brush, impacts and chime after the first gesture.

Skills used — **game-feel** for impact feedback, **game-ui-ux** for focus and scaling, **audio-design** for bus routing and dynamics, **create-game-assets** for procedural art direction and in-game checks, and **web-design-guidelines** for the interface review.
