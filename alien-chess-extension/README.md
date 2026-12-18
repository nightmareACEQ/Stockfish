# ALIEN CHESS — real-time Chrome analysis extension

Manifest V3 extension with a browser side-panel workspace, modular per-site DOM adapters, a local screenshot-to-FEN CNN fallback, legal-position tracking, and Stockfish running in its own Web Worker. It displays analysis only: no move submission, page control, stealth, or protection bypass.

## Install from source

1. Extract `Alien-Chess-Extension.zip`.
2. Desktop Chrome → `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select the extracted `alien-chess-extension` folder.
3. Open a supported chessboard tab and click the ALIEN CHESS extension icon. It opens the full analysis workspace.

The previous v1 folder should be removed/replaced before installing v2. Standard Chrome on iOS/Android does not load desktop extensions.

## Architecture

- `manifest.json`: MV3 with `activeTab`, `tabs`, `storage`, and `sidePanel`; no debugger or scripting permission.
- `background/service-worker.js`: keeps per-tab position state, connects workspaces, and handles navigation/reconnect lifecycle.
- `content/adapters/`: independent host adapters for Chess.com, Lichess, ChessArena, and Immortal.
- `content/site-content.js`: throttled DOM observation, deduplication, diagnostics, orientation, FEN tracking.
- `core/board-model.js`: position validation, FEN placement conversion, and legal-move transition matching.
- `engine/`: Stockfish 19 Lite single-threaded WebAssembly worker and `uci-client.js` UCI/session parser.
- `vision/`: MIT-licensed Fenshot CNN + ONNX Runtime Web, used for local screenshot recognition while the analysis side panel is open if DOM extraction cannot produce a position.
- `workspace/`: responsive analysis dashboard with MultiPV, evaluation graph, candidate lines, variation board, engine controls, manual FEN recovery, and an in-page best-move arrow overlay.
- `tests/`: Node built-in tests (`npm test`).

## Recognition and known limits

Chess.com, Lichess, ChessArena, and Immortal each have an adapter module and separate host matching. The first two adapters target common public DOM board/piece encodings; ChessArena and Immortal use site-specific selector sets plus the shared DOM-class/coordinate parser. Tests verify each adapter’s host match and selector declarations, plus a mocked DOM-piece fixture for the shared parser. They have **not** been validated against live websites or every account mode and board theme. ChessArena and Immortal selectors are best-effort until tested against their current rendered boards. DOM changes can require adapter updates.

The screenshot fallback captures the visible source tab when the user opens ALIEN CHESS, then repeats local board detection while the source tab remains active and the panel is open if DOM recognition is still unavailable. It is CPU intensive and loads its local model/runtime only when needed. The UI labels this fallback; images stay on-device. It pauses when the user switches away from the source tab. It can read 2D chessboard screenshots; a low-confidence scan is not analyzed until the user explicitly accepts it. A screenshot does not contain move history, so castling/en-passant rights are conservative estimates unless the site exposes a complete FEN. While a DOM-recognized board is available, move-by-move updates are tracked by matching each observed board against legal chess moves; if multiple moves were missed, the extension explicitly reports a history rebase and resets unknown rights.

The extension cannot recognize pieces if a site renders the board in a protected/closed canvas inaccessible to the adapter and the local screenshot scan fails. It reports that failure instead of guessing. No credentials, screenshots, positions, or analysis are sent to a remote service.

## Tests

```sh
cd alien-chess-extension
npm test
```

Covers FEN conversion/validation, orientation-aware placement, legal move tracking and rebase, independent site adapter matching and selectors, DOM recognition fixtures, UCI score/MultiPV parsing, and stale-search cancellation.

## Bundled dependencies and licenses

- chess.js 0.10.3 — BSD-2-Clause (`app/lib/chess.js-LICENSE.txt`)
- Stockfish.js 19 Lite single-thread — GPLv3 (`engine/Stockfish-LICENSE.txt`)
- Fenshot 0.1.6 — MIT (`vision/Fenshot-LICENSE.txt`)
- ONNX Runtime Web 1.17.3 — MIT (`vision/ONNX-Runtime-LICENSE.txt`; runtime notice also in `vision/recognizer.js`)
