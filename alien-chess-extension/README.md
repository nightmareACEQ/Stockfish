# ALIEN CHESS — Chrome extension

An original chess-study extension inspired by the attached reference's browser-extension format, built under the ALIEN CHESS name. It does not reuse Chess Assist's code, branding, or artwork.

## Install (desktop Chrome / Chromium)

1. Extract the `Alien-Chess-Extension.zip` file.
2. In desktop Chrome, open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Choose **Load unpacked** and select the extracted `alien-chess-extension` folder.
5. Pin the ALIEN CHESS icon. Tap it to open the launcher.

To remove it later: `chrome://extensions` → ALIEN CHESS → **Remove**.

> Standard Chrome extensions do not install in Chrome on iPhone or standard Chrome on Android. This package is for desktop Chrome/Chromium. Use the ALIEN CHESS mobile web app on phones instead.

## What it does

- Toolbar launcher for a full local ALIEN CHESS analysis page.
- 300–4000 Elo control, Stockfish WASM bundled locally, plus lightweight JS fallback.
- Paste FEN/PGN, edit a position, analyze lines, or import a screenshot in the app.
- On Chess.com/Lichess **analysis and review pages**, the launcher can try to import the board position. It deliberately does not provide move hints on live-play pages.
- No account, remote analytics, or remote engine scripts. Position extraction runs locally in the page.

The extension has its own locally bundled copies of chess.js 0.10.3 (BSD-2-Clause) and Stockfish.js 10.0.2 (GPL-3.0-or-later); license notices are included under `app/lib/`.
