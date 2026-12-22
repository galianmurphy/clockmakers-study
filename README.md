[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/galianmurphy/clockmakers-study/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/galianmurphy/clockmakers-study/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

# The Clockmaker's Study

A one-room escape game, entered in the make.fun bounty "Make the best escape
room game" (best-escape-room-game-20261221-1600).

You are locked in a clockmaker's study at night. Three locks stand between
you and the door:

1. A brass key hidden under the rug opens the desk drawer.
2. The torn note inside points at the stopped clock and the four burning
   candles — together they give the wall safe's four-digit keypad code.
3. The safe holds the heavy iron key (and a small green gem) for the door.

The whole room is one frame: painting with a clue in plain sight, stopped
clock, mantel candles, desk, safe, bookshelf, rug, sleeping cat, and an
inventory bar showing what you have found. Click to explore (or press 1–9),
H for a hint, R to play again after escaping. Sounds are synthesized with
WebAudio; the game makes no network requests.

## Play

    node serve.ts        # then open http://localhost:8080

or open `game/index.html` directly in a desktop browser.

## Entry program

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` using
`vendor/makefun-game.ts`, copied unchanged from the official kit. Locally:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

MIT licensed.
