# MOONFALL CURLING — gravity drops every end: 8 ends, 128 stones, 16 rival skips × 8 lunar venues, sweep it straighter as gravity falls to 0.16g

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/junod1908/moonfall-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/junod1908/moonfall-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Gravity drops every end.** Start at 1.00g and finish at 0.16g. The same release speed sends a stone farther as gravity falls. Curl grows stronger as the stone slows. Pick a line through the guards, then spend brush heat to carry farther and straighten the finish.

## Play

From this directory run `python3 -m http.server 8000 --directory game` and open [Moonfall Curling](http://localhost:8000). The browser loads native modules from the local server. No build, downloads, or account required.

Choose **Play** for the skip ladder, two-player hotseat, or drills. Sixteen rival skips — the Cartographer, the Avalanche, Vera Moon the Featherfall and thirteen more, each with a temperament, a home venue, an emblem on their stones and a declared intent before every rival shot — across eight lunar venues from Tranquility Bay's habitat domes to Aristarchus Glow's bending plateau. A skip starts on home ice, where their delivery error is smaller. Win to challenge the next skip.

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Aim | Point on the ice | Up / Down |
| Call | Draw, Guard, Takeout, Freeze | 1 / 2 / 3 / 4 |
| Turn | Spin buttons | Q / E |
| Weight | Drag the one weight slider | Left / Right |
| Throw | Click the ice or Release | Space |
| Sweep | Hold on the ice ahead of the stone; brush position, timing and side steer the line | Hold Space, steer with A / D |
| Pause, help, sound | Top-right controls | Esc or P, H, M |
| Navigate menus | Click a button | Tab or arrows, Enter, Esc |

Hold Shift for larger aim and weight adjustments. The dots show the unswept path, including collisions, and the forecast under the slider states the stop point, bend in pixels and hang time before you throw. Calls set a starting line and speed; there is exactly one weight control — the slider — so no duplicate presets fight the call buttons. Change turn before selecting a call to line it up from the other side.

A guard stops short of the rings. Draw into the house, freeze against a rock to make it harder to remove, or throw a takeout through the target. Sweep only your moving shooter, and sweep with intent: brush centred in the marked lane ahead of the stone to carry farther and run straighter, brush left or right of the lane to steer the line that way. Timing matters — brushing at full speed barely bites, brushing as the stone slows bends the line most, and the live readout states the straightening and carry percentages. Release to restore full drag and cool the brush. Overheating locks the broom until it cools below 40%.

## Match rules

- Red opens. The hammer icon uses the last thrower’s team color. Each side alternates eight shots. A blank keeps the hammer. Otherwise the side that did not score throws last next end.
- Clear the far red hog line completely or touch a stone. Touching a side or passing completely beyond the back line removes the stone. Removing an opposing free guard during the first five throws restores the position and costs the shooter.
- Count one point per stone touching the house closer to the button than the opponent’s best. Tied matches continue at 0.16g until an extra end decides the winner.
- Pause to review scores, disable impact motion, restart, or concede an end. A concession awards two points to the opponent. Hotseat concessions apply to the active player.

## Scale and verification

- 8 ends × 8 stones × 2 sides = 128 regulation deliveries.
- 8 named gravity events in `data-rinks.js` — Earthweight 1.00g down to Featherfall 0.16g. Same launch speed carries ×6.3 farther in the last end, hang time grows 3.0s → 7.4s and bend 15px → 252px on a draw (measured in `tests/curling.mjs`); regolith dust kicked off the sheet hangs longer as gravity falls.
- 8 selectable venues with individual drag, curl, dust level, landmark and character. 16 skips in `data-skips.js` with epithet, trait, quote, emblem, preferred call, aggression, accuracy, sweeping strength, team color, and home venue — 128 rival × venue matchups.
- 36 seeded single-shot challenges in `data-drills.js` — nine shot types (button draw, guard, removal, freeze, hit and stay, scoring two, corner guard, raise the guard, double clear) at four gravity steps each.
- 4 shot calls, 1 weight slider, interactive sweeping (position / timing / brush side, measured steer Δy=95px in tests). Preview, forecast, rival search, and play share the 120 Hz physics step. Pause and end screens show the per-end score table with hammer row plus match statistics (thrown, in-house %, contact, lost out, sweep time).

Run `node tests/curling.mjs` with Node 24. Check syntax with `for file in game/src/*.js; do node --check "$file" || exit 1; done`. Reproduce staged views by appending `?shot=cover`, `?shot=aim`, `?shot=sweep`, or `?shot=score` to the game URL.

## Production notes

All visuals and sounds are original and generated locally in code. The 1280 × 720 letterboxed canvas uses a top-down ice surface, cool granite, coral and ice-blue handles, and amber instruments. The Earth, sky, ice and terrain are seeded textures in `render-sheet.js`. Stones, broom, trails and the foreground stone come from `render-stones.js`. The title uses custom vector lettering. Web Audio synthesizes the hum, slide, brush, impacts and chime after the first gesture.

Skills used — **game-feel** for impact feedback, **game-ui-ux** for focus and scaling, **audio-design** for bus routing and dynamics, **create-game-assets** for procedural art direction and in-game checks, and **web-design-guidelines** for the interface review.
