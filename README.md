# MOONFALL CURLING: same throw, two gravities — 24 skips × 12 venues = 288 matchups, 160 stones, 90 drills

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/junod1908/moonfall-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/junod1908/moonfall-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Play it here: [junod1908.github.io/moonfall-curling/game](https://junod1908.github.io/moonfall-curling/game/)** — the make.fun entry page shows cover and screenshots only, so this link is the playable game. How to play is in the game (**?** button) and summarised below.

**Same throw, two gravities.** Watch the solid line stop in the house at 1.00g and the dashed line run out at 0.16g. Before the first match throw, the two lanes show a fixed, unswept Draw on empty ice at your chosen venue. Adjust your own throw on the sheet below. Gravity then drops at every half-end break — the first drop, 1.00g to 0.84g, lands midway through end 1, with a DROP IN countdown on the gravity panel. As gravity falls, reduce weight and allow room for the late curl.

## Play

**▶ Play now (online): [junod1908.github.io/moonfall-curling/game](https://junod1908.github.io/moonfall-curling/game/)** — no build, downloads, or account required.

**Offline play** requires a browser that supports service workers and has storage available. After the worker installs and activates online, it can reload the entire game offline. For local play run `python3 -m http.server 8000 --directory game` and open `http://localhost:8000/`.

Choose **Play** for the skip ladder, two-player hotseat, or drills. Twenty-four rival skips — the Cartographer, the Avalanche, the Far-Side Anchor, Vera Moon the Featherfall and twenty more, each with a temperament, a home venue, an emblem on their stones and a declared intent before every rival shot — across twelve lunar venues from Tranquility Bay's habitat domes to Mons Huygens' dust-heavy peak. A skip starts on home ice, where their delivery error is smaller. Win to challenge the next skip.

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Aim | Drag on the ice | Up / Down |
| Call | Draw, Guard, Takeout, Freeze | 1 / 2 / 3 / 4 |
| Turn | Spin buttons | Q / E |
| Weight | Drag the one weight slider | Left / Right |
| Throw | Release button (clicking the ice only aims) | Space |
| Sweep | Hold inside the moving oval or hold SWEEP to stay centred | Hold Space to centre or A / D to steer up / down |
| Pause, help, sound | Top-right controls | Esc or P, H, M |
| Navigate menus | Click a button | Tab or arrows, Enter, Esc |

Hold Shift for larger aim and weight adjustments. Choose spin before selecting a call to set the starting line. Draw aims for the house, Guard stops short of it, Takeout tries to remove a target and Freeze aims to settle beside it. Takeout and Freeze default to Draw without a target.

The ghost dots show the full unswept predicted path to its stop ring or OUT exit. The unswept forecast accounts for collisions and rule violations. A legal stop shows radial distance from the button and direction, with “on the button” reserved for stops within 10px. Bend and simulation time measure free ice until first contact, exit or rest. Playback accelerates in lower gravity and near rest.

## Playing the gravity

Check the tip under the calls each end. Brush near the centre of the moving oval to cut drag and curl. Hold toward the upper or lower edge to steer. Brushing has the strongest effect at medium speed. Release to cool the brush. Overheating locks it until heat falls below 40%.

Rivals use one planner with different preferences and error levels. Home ice reduces delivery error. The angular error range increases as gravity falls. Rival sweeping uses a timed, centred brush with profile strength, the same heat rule as the player, and a duration cap that keeps low-gravity sweep time near the player's.

## Match rules

- Red opens. The hammer icon uses the last thrower’s team color. Each side alternates eight shots. A blank keeps the hammer. Otherwise the side that did not score throws last next end.
- Clear the far red hog line completely or touch a stone. Touching a side or passing completely beyond the back line removes the stone. Removing an opposing free guard during the first five throws restores the position and costs the shooter.
- Count one point per stone touching the house closer to the button than the opponent’s best. Tied matches continue at 0.16g until an extra end decides the winner.
- Pause to review scores, disable impact motion, restart, or concede an end. A concession awards two points to the opponent. Hotseat concessions apply to the active player.

## Scale and verification

- 10 regulation ends × 8 stones × 2 sides = 160 deliveries in full play. Concessions shorten ends and ties add extra ends at 0.16g.
- Gravity drops at every half-end break through 20 states: 1.00, 0.84, 0.77, 0.70, 0.64, 0.58, 0.53, 0.48, 0.44, 0.40, 0.37, 0.33, 0.30, 0.28, 0.25, 0.23, 0.21, 0.19, 0.17, 0.16g. At equal speed on the same surface the ideal free-ice travel multiplier is 1/g. The sheet has boundaries, so the actual throw can exit much earlier. The curl multiplier compares coefficients at equal speed.
- 24 rival skips × 12 venues = 288 selectable pairings. Select a rival first to load their home venue, then choose any venue. Each surface sets drag, curl and dust.
- 90 seeded single-shot challenges in `data-drills.js` — nine shot types (button draw, guard, removal, freeze, hit and stay, scoring two, corner guard, raise the guard, double clear) at each of the 10 ends' opening gravities.
- The 4 calls, weight slider, forecast, rival search and live throws share 120 Hz physics. The test suite measures UI Draw error for both spins at all 240 venue and gravity-state combinations (480 draws) and searches for a passing shot in each of the 90 drills.

Run `node tests/curling.mjs` with Node 24. Check syntax with `for file in game/src/*.js game/sw.js tests/curling.mjs; do node --check "$file" || exit 1; done`. Reproduce the staged views by appending `?shot=cover`, `?shot=aim`, `?shot=sweep`, or `?shot=score` to the game URL.

## Production notes

All visuals and sounds are original and generated locally in code. The 1280 × 720 letterboxed canvas uses a top-down ice surface, cool granite, coral and ice-blue handles, and amber instruments. The Earth, sky, ice and terrain are seeded textures in `render-sheet.js`. Stones, broom and the curved swept trail come from `render-stones.js`. The cover is a staged mid-match sheet: both teams' stones, brush trail, END/HAMMER/SCORE HUD, and the same throw's STOP 1.00g and OUT 0.16g ghost paths curved on the real ice, simulated by the game. The other screenshots use staged positions and example statistics. None are match recordings. The title uses custom vector lettering. Web Audio synthesizes the hum, slide, brush, impacts and chime after the first gesture.

Skills used — **game-feel** for impact feedback, **game-ui-ux** for focus and scaling, **audio-design** for bus routing and dynamics, **create-game-assets** for procedural art direction and in-game checks, and **web-design-guidelines** for the interface review.
