![thumbnail](./screenshots/rewire-screen-big.png)
# js13k-rewire
A puzzle game for the js13kGames 2018 Development Competition (https://js13kgames.com/). 

Bring the system back online by rewiring the power nodes.

This game is written in typescript.

You can play the game here: https://js13kgames.com/entries/re-wire


## Build
```
$ npm install
$ npm run BUILD
```




## Open Web Arcade — Arcade Edition

This fork is hosted at https://openwebarcade.com/games/re-wire. Original game by Jan Mankopf (MIT License, see `LICENSE`).

Arcade Edition enhancements:
- **Full-viewport responsive scaling**: Scales the 1280×720 blueprint board cleanly to any desktop or mobile viewport with zero scrollbars.
- **Unified Mouse & Touch Pointer Drag**: Replaces legacy mouse-only events with scaled Pointer Events and generous touch hitboxes so dragging cables works smoothly with both mouse and finger.
- **Phone layout**: On narrow screens, and on touch screens that are low, the texts and buttons keep their real size. Held upright, the board stands on its short side, with the cable starting at the bottom, and the plug slides out from under the thumb. One media query switches it (`#phoneCss` in `src/index.html`), so a computer keeps the scaled board.
- **Procedural Industrial Web Audio SFX**: Tactile plug clicks, ascending power-node chimes, short-circuit buzzes, and level-clear power chords (toggle with `M` or HUD button).
- **Keyboard Controls, Level Select & OWA Scoring**: `Space`/`Enter` starts/advances, `R` resets, `Esc` opens Pause & Level Select, and live progress/completion scores report to `window.OWA.score` while preserving saved level progress.

Run `./build-owa.sh` to create the self-contained static bundle in `owa/`.
