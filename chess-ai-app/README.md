# ALIEN CHESS — 300 to 4000 Elo

A complete chess AI web app powered by **Stockfish** (WASM, runs 100% in your browser) with a built-in JS fallback engine.

## Features

- **Elo 300–4000 slider** — from drunk beginner to ALIEN GOD
  - 300: hangs pieces, random
  - 1000: club player
  - 1800: expert
  - 2600: grandmaster
  - 3000+: super alien, only brilliant moves (!!)
  - 4000: out-of-this-world, every move is a masterpiece
- **Play vs Engine** as White/Black, **Analysis mode** (both sides), **Engine vs Engine**
- **Real Stockfish** via WASM (`UCI_Elo` + `Skill Level`), MultiPV 3, eval bar, best lines, depth/nodes/NPS, eval graph
- **Brilliant move detection (!!)** — highlights only-move wins and deep sacrifices
- **Image import** — drop/paste a Chess.com or Lichess screenshot, click 4 board corners, auto-detect or manually place pieces, engine calculates instantly
- **Chess.com setup in 10 seconds** — paste FEN/PGN from Analysis → Share → Copy FEN
- **Manual board editor** — pick pieces, click squares, any position
- **FEN/PGN import/export**, move history, undo, flip, hint arrow, opening names, captured pieces, material
- **Offline fallback** — if Stockfish WASM can't load, built-in alpha-beta engine takes over

## Install it on your phone

ALIEN CHESS is an installable **Progressive Web App (PWA)**: it opens full-screen like an app, has a home-screen icon, and caches the app shell for offline use after the first visit. It is not currently packaged as a native App Store / Google Play binary.

1. Host the `chess-ai-app/` folder on an HTTPS site (service workers do not work from a plain `file://` URL).
2. Open that HTTPS URL on your phone and wait for the engine/scripts to finish loading once.
3. **iPhone/iPad:** Safari → Share → **Add to Home Screen**.
4. **Android:** Chrome → menu (⋮) → **Install app** or **Add to Home screen**.

The game interface is optimized for phone-sized screens and touch. The cached built-in engine can be used offline; Stockfish and its dependencies need to have loaded successfully online at least once to be cached.

## Run it locally

```bash
# from repo root
python3 -m http.server 8000 --directory chess-ai-app
# open http://localhost:8000
```

Localhost is treated as a secure context for PWA testing. A public phone install needs HTTPS; a computer's `localhost` URL is not reachable from your phone.

## How to set up from Chess.com

1. Open your game → **Analysis**
2. **Share / Copy FEN** (⋯ menu → Copy FEN)
3. In the app: **Setup tab → paste FEN → Load FEN**
4. Engine shows best move arrow, eval, and brilliant moves instantly

## How image import works

1. Screenshot the Chess.com/Lichess board
2. **📷 Image tab** → drop / paste the image
3. Click 4 board corners (TL → TR → BR → BL)
4. **Auto-detect** (experimental) or pick pieces from the palette and click squares
5. **Load & Calculate** — position loads and engine analyzes

## Files

- `index.html` — UI
- `styles.css` — styling
- `app.js` — game logic, Stockfish wrapper, fallback engine, image detector

## Tech

- Stockfish.js WASM (CDN) + chess.js (CDN)
- No build step, no server, no sign-up
- Works on desktop & mobile
