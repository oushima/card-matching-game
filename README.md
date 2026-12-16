<p align="center">
  <img src="static/img/sun.svg" width="72" alt="Trio">
  &nbsp;
  <img src="static/img/moon.svg" width="72" alt="Quartet">
  &nbsp;
  <img src="static/img/saturn.svg" width="72" alt="Classic">
</p>

<h1 align="center">Card Match</h1>
<p align="center">
  <a href="https://oushima.github.io/card-matching-game/"><strong>Play the game</strong></a>
  <br>
  Nederlands &nbsp; / &nbsp; English (US) &nbsp; / &nbsp; 日本語
</p>

I built this solo card matching game to demonstrate the fundamentals of **HTML, CSS, and vanilla JavaScript**. The whole game runs in your browser without a framework or backend.

Pick **Trio** for 9 cards, **Quartet** for 16, or **Classic** for all 52. Find three cards of the same rank in Trio and four in the other decks. A set earns 20 points. A miss costs one.

| Source                           | What happens when you flip a card                                                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [HTML](index.html)               | A `<template>` gives each card a keyboard-accessible button. A live region announces the next move.                                                       |
| [CSS](static/css/style.css)      | Grid keeps each card in place. A 3D transform turns it over. Reduced motion shows the other side immediately.                                             |
| [JavaScript](static/js/index.js) | One listener handles the entire board. A separate [game module](static/js/game.js) shuffles the deck, checks ranks, and tracks completed sets in a `Set`. |

Try **Restart** with one ace face up. The deal stays the same, but that ace no longer counts toward a set. [See the test](test/game.test.js).

## Run locally

Use Node.js 24.15 or later. Run `npm ci`, then `npm run dev` or `npm run dev:lan`.

```sh
npx playwright install chromium firefox webkit
npm run check
```

Checks include linting, W3C validation, game rules, and browser tests. `npm run build` copies the static site to `dist/` unchanged.
