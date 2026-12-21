# Gambit Chess Coach

A browser-based chess analysis workspace built around the Stockfish WebAssembly engine.

## Run

```bash
npm install
npm run dev
```

Open the local Vite URL. `npm run build` creates a production build in `dist/`.
The `predev` and `prebuild` scripts copy the single-threaded Stockfish worker and
WASM binary into `public/engine/`; those generated files are intentionally ignored
by Git.

## Included

- Legal chess moves with click or drag interaction, hints, undo, board flip, and move review
- A playable Sicilian Najdorf lesson and a fresh-game mode
- Stockfish evaluation, principal variation, depth, and move history
- Engine profiles from 200 Elo through full engine strength
- Humanized profiles from 400 through 2600–2800 Elo
- An experimental Alien Player persona focused on checks, sacrifices, and unconventional ideas
- Automatic coach replies, PGN sharing, light/dark themes, and responsive layouts

Human and Alien profiles are move-selection simulations for coaching and experimentation.
The Alien “4000+” label is creative branding, not a guarantee of superhuman playing strength.

## Install on a phone

The app includes a web app manifest, home-screen icons, and a service worker. Open the
HTTPS preview in a phone browser, then use:

- **Chrome / Android:** browser menu → **Install app** or **Add to Home screen**
- **Safari / iPhone:** Share → **Add to Home Screen**

This creates a home-screen web app (PWA), not a native App Store or Play Store binary.
A native APK/IPA or store release would require additional native packaging and developer accounts.
