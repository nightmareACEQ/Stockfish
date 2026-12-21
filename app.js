import { Chess } from 'chess.js';
import { StockfishEngine } from './engine.js';
import './styles.css';

const START_FEN = new Chess().fen();
const LESSON_MOVES = ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'];
const LESSON_EVALS = [30, 20, 20, 10, 30, 20, 20, 10, 30, 20];
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const PIECES = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

const MODES = {
  engine: {
    name: 'Engine',
    title: 'Engine coach',
    icon: 'cpu',
    tag: 'PRECISION',
    description: 'Stockfish-first analysis with rating-based restraint.',
    ratings: [
      { rating: '200', name: 'First steps', mistake: 0.72, spread: 8, creativity: 0.05 },
      { rating: '400', name: 'Learning', mistake: 0.55, spread: 6, creativity: 0.08 },
      { rating: '800', name: 'New player', mistake: 0.36, spread: 5, creativity: 0.1 },
      { rating: '1200', name: 'Intermediate', mistake: 0.22, spread: 4, creativity: 0.12 },
      { rating: '1600', name: 'Club player', mistake: 0.12, spread: 3, creativity: 0.14 },
      { rating: '2000', name: 'Expert', mistake: 0.05, spread: 2, creativity: 0.16 },
      { rating: '2400', name: 'Master', mistake: 0.015, spread: 2, creativity: 0.18 },
      { rating: 'MAX', name: 'Full strength', mistake: 0, spread: 1, creativity: 0 },
    ],
  },
  human: {
    name: 'Human',
    title: 'Human coach',
    icon: 'user',
    tag: 'HUMANIZED',
    description: 'Human-like judgment, imagination, and the occasional miss.',
    ratings: [
      { rating: '400', name: 'Beginner', mistake: 0.3, spread: 6, creativity: 0.25 },
      { rating: '800', name: 'New player', mistake: 0.2, spread: 5, creativity: 0.3 },
      { rating: '1000', name: 'Intermediate', mistake: 0.14, spread: 4, creativity: 0.35 },
      { rating: '1600', name: 'Good player', mistake: 0.075, spread: 3, creativity: 0.42 },
      { rating: '2000', name: 'Great player', mistake: 0.035, spread: 3, creativity: 0.5 },
      { rating: '2400', name: 'Amazing player', mistake: 0.015, spread: 2, creativity: 0.58 },
      { rating: '2600–2800', name: 'Grandmaster', mistake: 0.005, spread: 2, creativity: 0.68 },
    ],
  },
  alien: {
    name: 'Alien Player',
    title: 'Alien Player',
    icon: 'sparkles',
    tag: 'EXPERIMENTAL',
    description: 'An unconventional, human-inspired tactical persona.',
    ratings: [
      { rating: '4000+', name: 'Alien Player', mistake: 0, spread: 8, creativity: 1, alien: true },
    ],
  },
};

const ICON_PATHS = {
  analysis: '<path d="M4 19V5m0 14h16M7 15l4-4 3 3 5-7"/><path d="M16 7h3v3"/>',
  practice: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  lessons: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8m-8 4h6"/>',
  settings: '<path d="M4 7h10m4 0h2M4 17h2m4 0h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="M9 7 4 12l5 5"/><path d="M4 12h9a7 7 0 0 1 7 7"/>',
  flip: '<path d="m7 7-4 4 4 4M3 11h14a4 4 0 0 1 4 4v1M17 17l4-4-4-4"/>',
  bulb: '<path d="M9 18h6M10 22h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.9.7-1.5 1.5-1.5 2.5h-4c0-1-.6-1.8-1.5-2.5Z"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 1v3m6-3v3M9 20v3m6-3v3M20 9h3m-3 6h3M1 9h3m-3 6h3M10 10h4v4h-4z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  sparkles: '<path d="m12 3 1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8zM5 2l.8 2.2L8 5l-2.2.8L5 8l-.8-2.2L2 5l2.2-.8z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.01"/>',
  moon: '<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14-4L3 10m0-5v5h5M4 13a8 8 0 0 0 14 4l3-3m0 5v-5h-5"/>',
};

function icon(name, size = 18) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.info}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
}

function moveToUci(move) {
  return `${move.from}${move.to}${move.promotion || ''}`;
}

function randomItem(items, rng = Math.random) {
  return items[Math.floor(rng() * items.length)];
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed) {
  let value = seed || 1;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function evaluateBoard(game) {
  let score = 0;
  for (const row of game.board()) {
    for (const piece of row) {
      if (!piece) continue;
      const file = FILES.indexOf(piece.square[0]);
      const rank = Number(piece.square[1]);
      let value = PIECE_VALUES[piece.type] || 0;
      if (piece.type !== 'k') {
        const centerDistance = Math.abs(file - 3.5) + Math.abs(rank - 4.5);
        value += Math.max(0, 7 - centerDistance) * 5;
        if (piece.type === 'n' || piece.type === 'b') value += (7 - Math.abs(rank - 4.5)) * 3;
      }
      score += piece.color === 'w' ? value : -value;
    }
  }
  return score;
}

function sanForUci(fen, uci) {
  if (!uci) return '—';
  try {
    const game = new Chess(fen);
    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
    return move.san;
  } catch {
    return uci;
  }
}

function heuristicAnalysis(fen) {
  const game = new Chess(fen);
  const turn = game.turn();
  const legalMoves = game.moves({ verbose: true });
  const candidates = legalMoves.map((move) => {
    const next = new Chess(fen);
    next.move({ from: move.from, to: move.to, promotion: move.promotion });
    const whiteCp = evaluateBoard(next);
    return {
      uci: moveToUci(move),
      san: move.san,
      cp: turn === 'w' ? whiteCp : -whiteCp,
      depth: 1,
      multipv: 1,
      pv: [moveToUci(move)],
    };
  }).sort((a, b) => b.cp - a.cp);
  const best = candidates[0];
  return {
    fen,
    bestMove: best?.uci || null,
    bestSan: best?.san || '—',
    scoreCp: best?.cp || 0,
    whiteCp: evaluateBoard(game),
    pv: best?.pv || [],
    candidates: candidates.slice(0, 8),
    depth: 1,
    source: 'Local estimate',
  };
}

function normalizeEngineResult(result, fen) {
  const turn = new Chess(fen).turn();
  const candidates = (result.candidates || []).map((candidate) => ({
    ...candidate,
    san: sanForUci(fen, candidate.uci),
    whiteCp: turn === 'w' ? candidate.cp : -candidate.cp,
  }));
  const primary = candidates.find((candidate) => candidate.uci === result.bestMove) || candidates[0];
  const rawCp = primary?.cp ?? result.scoreCp ?? 0;
  return {
    ...result,
    fen,
    bestMove: result.bestMove || primary?.uci || null,
    bestSan: sanForUci(fen, result.bestMove || primary?.uci),
    scoreCp: rawCp,
    whiteCp: turn === 'w' ? rawCp : -rawCp,
    candidates,
    source: 'Stockfish 19',
  };
}

function formatEval(cp) {
  if (cp === null || cp === undefined || Number.isNaN(Number(cp))) return '—';
  const value = Number(cp) / 100;
  if (Math.abs(value) >= 90) return value > 0 ? '+M' : '-M';
  return `${value > 0 ? '+' : ''}${value.toFixed(1)}`;
}

function evalPercent(cp) {
  const value = Number.isFinite(Number(cp)) ? Number(cp) : 0;
  return Math.max(4, Math.min(96, 100 / (1 + 10 ** (-value / 400))));
}

function getProfile() {
  return MODES[state.mode].ratings.find((profile) => profile.rating === state.rating) || MODES[state.mode].ratings[0];
}

const state = {
  game: new Chess(),
  entries: [],
  viewIndex: 0,
  mode: 'human',
  rating: '1600',
  orientation: 'w',
  selected: null,
  legalTargets: [],
  hint: null,
  analysis: null,
  analysisStatus: 'loading',
  analysisRequest: 0,
  analysisPromise: null,
  engineStatus: 'loading',
  autoPlay: true,
  showCoords: true,
  theme: 'dark',
  activeTab: 'coach',
  modal: null,
  toast: null,
  toastTimer: null,
  coachToken: 0,
  coachThinking: false,
  pickCache: {},
  lesson: true,
};

function isLive() {
  return state.viewIndex === state.entries.length;
}

function displayGame() {
  if (isLive()) return state.game;
  const fen = state.viewIndex === 0 ? START_FEN : state.entries[state.viewIndex - 1].afterFen;
  return new Chess(fen);
}

function currentEntry() {
  return state.viewIndex > 0 ? state.entries[state.viewIndex - 1] : null;
}

function currentWhiteCp() {
  if (!isLive() && currentEntry()) return currentEntry().eval ?? 0;
  return state.analysis?.whiteCp ?? 0;
}

function loadLesson(shouldRender = true) {
  state.analysisRequest += 1;
  state.coachToken += 1;
  state.game = new Chess();
  state.entries = [];
  LESSON_MOVES.forEach((san, index) => {
    const beforeFen = state.game.fen();
    const move = state.game.move(san);
    state.entries.push({
      san: move.san,
      beforeFen,
      afterFen: state.game.fen(),
      color: move.color,
      move: { from: move.from, to: move.to, promotion: move.promotion },
      eval: LESSON_EVALS[index] ?? 0,
      annotation: index === 9 ? '!?' : '',
    });
  });
  state.viewIndex = state.entries.length;
  state.selected = null;
  state.legalTargets = [];
  state.hint = null;
  state.coachThinking = false;
  state.lesson = true;
  state.pickCache = {};
  state.analysis = heuristicAnalysis(state.game.fen());
  state.analysisStatus = 'loading';
  if (shouldRender) {
    render();
    refreshAnalysis();
  }
}

function newGame(shouldRender = true) {
  state.analysisRequest += 1;
  state.coachToken += 1;
  state.game = new Chess();
  state.entries = [];
  state.viewIndex = 0;
  state.selected = null;
  state.legalTargets = [];
  state.hint = null;
  state.coachThinking = false;
  state.lesson = false;
  state.pickCache = {};
  state.analysis = heuristicAnalysis(state.game.fen());
  state.analysisStatus = 'loading';
  if (shouldRender) {
    render();
    refreshAnalysis();
  }
}

function refreshAnalysis({ depth = 10 } = {}) {
  const fen = state.game.fen();
  const request = ++state.analysisRequest;
  state.analysisStatus = 'loading';
  if (!state.analysis || state.analysis.fen !== fen) state.analysis = heuristicAnalysis(fen);
  render();
  state.analysisPromise = engine.analyze(fen, { depth, multiPv: 4 }).then((result) => {
    if (request !== state.analysisRequest || fen !== state.game.fen()) return;
    state.analysis = normalizeEngineResult(result, fen);
    state.analysisStatus = 'ready';
    const lastEntry = state.entries[state.entries.length - 1];
    if (lastEntry?.afterFen === fen) lastEntry.eval = state.analysis.whiteCp;
    state.pickCache = {};
    render();
  }).catch(() => {
    if (request !== state.analysisRequest || fen !== state.game.fen()) return;
    state.analysis = heuristicAnalysis(fen);
    state.analysisStatus = 'ready';
    const lastEntry = state.entries[state.entries.length - 1];
    if (lastEntry?.afterFen === fen) lastEntry.eval = state.analysis.whiteCp;
    render();
  });
}

function legalMoveFromUci(uci) {
  if (!uci) return null;
  return state.game.moves({ verbose: true }).find((move) => moveToUci(move) === uci) || null;
}

function bestMove() {
  const analysis = state.analysis?.fen === state.game.fen() ? state.analysis : heuristicAnalysis(state.game.fen());
  return legalMoveFromUci(analysis.bestMove) || legalMoveFromUci(heuristicAnalysis(state.game.fen()).bestMove);
}

function chooseCoachMove(game, analysis, profile, rng = Math.random) {
  const legalMoves = game.moves({ verbose: true });
  if (!legalMoves.length) return null;
  const byUci = new Map(legalMoves.map((move) => [moveToUci(move), move]));
  const source = analysis?.fen === game.fen() ? analysis : heuristicAnalysis(game.fen());
  const candidates = (source.candidates?.length ? source.candidates : [{ uci: source.bestMove, cp: source.scoreCp }])
    .map((candidate) => ({ ...candidate, move: byUci.get(candidate.uci) }))
    .filter((candidate) => candidate.move)
    .sort((a, b) => b.cp - a.cp);
  if (!candidates.length) candidates.push({ uci: moveToUci(legalMoves[0]), cp: 0, move: legalMoves[0] });

  if (profile.alien) {
    // Alien is an artistic persona: reward checks, sacrifices, and unconventional
    // piece activity while retaining a little randomness. It is not a strength claim.
    const scored = legalMoves.map((move) => {
      const next = new Chess(game.fen());
      next.move({ from: move.from, to: move.to, promotion: move.promotion });
      const whiteCp = evaluateBoard(next);
      const sideCp = game.turn() === 'w' ? whiteCp : -whiteCp;
      const capture = PIECE_VALUES[move.captured] || 0;
      const moved = PIECE_VALUES[move.piece] || 0;
      const sacrifice = moved > capture ? (moved - capture) * 0.16 : 0;
      const check = next.inCheck() ? 85 : 0;
      const mate = next.isCheckmate() ? 10000 : 0;
      const center = 4 - (Math.abs(FILES.indexOf(move.to[0]) - 3.5) + Math.abs(Number(move.to[1]) - 4.5));
      return { move, score: sideCp + capture * 0.12 + sacrifice + check + mate + center * 12 + rng() * 150 };
    }).sort((a, b) => b.score - a.score);
    return scored[0].move;
  }

  if (rng() < profile.mistake) {
    // Lower-rated profiles occasionally choose a legal but inferior move.
    const pool = legalMoves.filter((move) => !candidates.slice(0, 2).some((candidate) => candidate.move.from === move.from && candidate.move.to === move.to));
    return randomItem(pool.length ? pool : legalMoves, rng);
  }

  const spread = Math.max(1, Math.min(profile.spread, candidates.length));
  const pool = candidates.slice(0, spread);
  if (profile.creativity && pool.length > 1 && rng() < profile.creativity * 0.22) {
    return pool[Math.min(pool.length - 1, 1 + Math.floor(rng() * (pool.length - 1)))].move;
  }
  const weights = pool.map((_, index) => Math.exp(-index * (profile.mode === 'engine' ? 1.8 : 1.1)));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = rng() * total;
  for (let index = 0; index < pool.length; index += 1) {
    roll -= weights[index];
    if (roll <= 0) return pool[index].move;
  }
  return pool[0].move;
}

function getCoachPick() {
  const key = `${state.game.fen()}:${state.mode}:${state.rating}`;
  if (state.pickCache[key]) return state.pickCache[key];
  const analysis = state.analysis?.fen === state.game.fen() ? state.analysis : heuristicAnalysis(state.game.fen());
  const profile = { ...getProfile(), mode: state.mode };
  const pick = chooseCoachMove(state.game, analysis, profile, seededRandom(hashString(key)));
  state.pickCache[key] = pick;
  return pick;
}

function makeMove(from, to, promotion = 'q', { byCoach = false } = {}) {
  if (!isLive()) {
    showToast('Return to the live position to make a move.', 'info');
    return;
  }
  const beforeFen = state.game.fen();
  let move;
  try {
    move = state.game.move({ from, to, promotion });
  } catch {
    showToast('That move is not legal in this position.', 'error');
    return;
  }
  // Any newly played move supersedes a pending automatic reply.
  state.coachToken += 1;
  const nextAnalysis = heuristicAnalysis(state.game.fen());
  state.entries.push({
    san: move.san,
    beforeFen,
    afterFen: state.game.fen(),
    color: move.color,
    move: { from: move.from, to: move.to, promotion: move.promotion },
    eval: nextAnalysis.whiteCp,
    annotation: '',
  });
  state.viewIndex = state.entries.length;
  state.selected = null;
  state.legalTargets = [];
  state.hint = null;
  state.coachThinking = false;
  state.pickCache = {};
  state.analysis = nextAnalysis;
  state.analysisStatus = 'loading';
  render();
  refreshAnalysis();
  if (state.autoPlay && !byCoach && state.game.turn() === 'b' && !state.game.isGameOver()) scheduleCoachMove();
}

function scheduleCoachMove() {
  if (!state.autoPlay || state.game.turn() !== 'b' || state.game.isGameOver()) return;
  const token = ++state.coachToken;
  const fen = state.game.fen();
  state.coachThinking = true;
  render();
  window.setTimeout(async () => {
    if (token !== state.coachToken) return;
    if (!state.autoPlay || state.game.turn() !== 'b' || state.game.isGameOver() || !isLive()) {
      state.coachThinking = false;
      render();
      return;
    }
    let analysis = state.analysis?.fen === fen ? state.analysis : heuristicAnalysis(fen);
    // Give the current engine line a short opportunity to arrive. Human personas
    // still get their rating-based variation, and a busy worker never blocks play.
    if (state.analysisStatus === 'loading' && state.analysisPromise) {
      await Promise.race([
        state.analysisPromise,
        new Promise((resolve) => window.setTimeout(resolve, 900)),
      ]);
      if (token !== state.coachToken || state.game.fen() !== fen) return;
      if (!isLive()) {
        state.coachThinking = false;
        render();
        return;
      }
      if (state.analysis?.fen === fen && state.analysisStatus === 'ready') analysis = state.analysis;
    }
    const move = chooseCoachMove(state.game, analysis, { ...getProfile(), mode: state.mode });
    state.coachThinking = false;
    if (move) makeMove(move.from, move.to, move.promotion || 'q', { byCoach: true });
    else render();
  }, 550);
}

function selectSquare(square) {
  if (state.selected === square) {
    state.selected = null;
    state.legalTargets = [];
  } else {
    state.selected = square;
    state.legalTargets = state.game.moves({ square, verbose: true }).map((move) => move.to);
    state.hint = null;
  }
  render();
}

function handleSquare(square) {
  if (!isLive()) {
    showToast('You are reviewing history. Return to live to play.', 'info');
    return;
  }
  if (state.selected && state.legalTargets.includes(square)) {
    makeMove(state.selected, square);
    return;
  }
  const piece = state.game.get(square);
  if (piece && piece.color === state.game.turn()) selectSquare(square);
  else {
    state.selected = null;
    state.legalTargets = [];
    render();
  }
}

function undo() {
  state.coachToken += 1;
  state.coachThinking = false;
  if (!state.entries.length) return newGame();
  const last = state.entries.pop();
  state.game = new Chess(last.beforeFen);
  state.viewIndex = state.entries.length;
  state.selected = null;
  state.legalTargets = [];
  state.hint = null;
  state.pickCache = {};
  state.analysis = heuristicAnalysis(state.game.fen());
  state.analysisStatus = 'loading';
  render();
  refreshAnalysis();
  showToast('Move undone.', 'info');
}

function goToPly(ply) {
  const wasLive = isLive();
  state.viewIndex = Math.max(0, Math.min(state.entries.length, Number(ply)));
  if (wasLive && !isLive()) {
    state.coachToken += 1;
    state.coachThinking = false;
  }
  state.selected = null;
  state.legalTargets = [];
  state.hint = null;
  render();
}

function showHint() {
  if (!isLive()) state.viewIndex = state.entries.length;
  const move = bestMove();
  if (!move) return showToast('There are no moves in this position.', 'info');
  state.hint = { from: move.from, to: move.to };
  state.selected = move.from;
  state.legalTargets = state.game.moves({ square: move.from, verbose: true }).map((item) => item.to);
  render();
  showToast(`Hint: ${move.san}`, 'success');
}

function playBest() {
  const move = bestMove();
  if (move) makeMove(move.from, move.to, move.promotion || 'q');
}

function playPick() {
  const move = getCoachPick();
  if (move) makeMove(move.from, move.to, move.promotion || 'q');
}

function pgnText() {
  const moves = state.entries.slice(0, state.viewIndex).map((entry) => entry.san);
  let pgn = '';
  for (let index = 0; index < moves.length; index += 2) {
    pgn += `${index / 2 + 1}. ${moves[index]}${moves[index + 1] ? ` ${moves[index + 1]}` : ''} `;
  }
  return pgn.trim() || '1.';
}

async function shareGame() {
  const text = `Gambit Chess Coach\n\n${pgnText()}\n\nClassic analysis, humanized coaching.`;
  try {
    await navigator.clipboard.writeText(text);
    showToast('Game PGN copied to clipboard.', 'success');
  } catch {
    showToast('Copy is unavailable in this browser.', 'error');
  }
}

function showToast(message, type = 'success') {
  window.clearTimeout(state.toastTimer);
  state.toast = { message, type };
  render();
  state.toastTimer = window.setTimeout(() => {
    state.toast = null;
    render();
  }, 3200);
}

function coachCopy() {
  const profile = getProfile();
  const pick = getCoachPick();
  if (state.game.isCheckmate()) return { title: 'Checkmate. Beautifully played.', text: 'The king has no legal escape. Review the final combination and try the position again.' };
  if (state.game.isDraw()) return { title: 'A hard-earned draw.', text: 'The position is balanced. Sometimes the smartest move is the one that avoids unnecessary risk.' };
  if (state.coachThinking) return { title: 'Thinking like a human…', text: `${profile.name} ${profile.rating} is considering the position and looking for a plan beyond the first engine line.` };
  if (state.mode === 'alien') return { title: 'Expect the unexpected.', text: `The Alien persona is looking for a tricky ${pick?.san || 'tactical'} idea: a check, a sacrifice, or a move that changes the whole board.` };
  if (state.mode === 'engine') return { title: 'Follow the strongest line.', text: `Stockfish’s current pick is ${pick?.san || 'the best move'}. Use the hint to see the idea before you commit.` };
  if (!state.entries.length) return { title: 'Make your first move.', text: 'Control the center, develop a piece, and keep your king safe. I’ll help you see the position.' };
  return { title: 'Keep the center tense.', text: `I like the idea of ${pick?.san || 'developing with purpose'}. It improves your position without locking in a passive plan.` };
}

function topbar() {
  const statusLabel = state.engineStatus === 'unavailable' ? 'Local estimates' : state.engineStatus === 'ready' ? 'Stockfish ready' : 'Loading engine';
  return `
    <header class="topbar">
      <button class="brand" data-action="load-lesson" aria-label="Gambit home">
        <span class="brand-mark">♞</span>
        <span class="brand-type"><strong>GAMBIT</strong><small>CHESS COACH</small></span>
      </button>
      <nav class="main-nav" aria-label="Main navigation">
        <button class="nav-link ${!state.modal || state.modal.type === 'analysis' ? 'active' : ''}" data-action="nav" data-view="analysis">${icon('analysis')}Analysis</button>
        <button class="nav-link ${state.modal?.type === 'practice' ? 'active' : ''}" data-action="nav" data-view="practice">${icon('practice')}Practice</button>
        <button class="nav-link ${state.modal?.type === 'lessons' ? 'active' : ''}" data-action="nav" data-view="lessons">${icon('lessons')}Lessons</button>
      </nav>
      <div class="topbar-actions">
        <span class="engine-status ${state.engineStatus}"><i></i>${statusLabel}</span>
        <button class="icon-button" data-action="theme" title="Switch color theme" aria-label="Switch color theme">${icon(state.theme === 'dark' ? 'sun' : 'moon')}</button>
        <button class="icon-button" data-action="settings" title="Settings" aria-label="Settings">${icon('settings')}</button>
        <span class="user-avatar" title="Local player">JD</span>
      </div>
    </header>`;
}

function coachSidebar() {
  const mode = MODES[state.mode];
  return `
    <aside class="coach-sidebar panel">
      <div class="sidebar-heading"><span>COACHING MODE</span><span class="tiny-badge">CHOOSE</span></div>
      <div class="mode-tabs" role="tablist" aria-label="Coach mode">
        ${Object.entries(MODES).map(([key, item]) => `<button role="tab" aria-selected="${state.mode === key}" class="mode-tab ${state.mode === key ? 'active' : ''}" data-action="mode" data-mode="${key}">${icon(item.icon, 16)}<span>${item.name === 'Alien Player' ? 'Alien' : item.name}</span></button>`).join('')}
      </div>
      <div class="mode-intro ${state.mode}">
        <div class="mode-intro-icon">${icon(mode.icon, 21)}</div>
        <div><div class="eyebrow">${mode.tag}</div><h2>${mode.title}</h2><p>${mode.description}</p></div>
      </div>
      <div class="rating-caption"><span>RATING</span><span>ELO</span></div>
      <div class="rating-list" role="list" aria-label="Coach rating">
        ${mode.ratings.map((profile) => `<button role="listitem" class="rating-option ${state.rating === profile.rating ? 'selected' : ''}" data-action="rating" data-rating="${profile.rating}">
          <span class="rating-radio"></span><span class="rating-value">${profile.rating}</span><span class="rating-name">${profile.name}</span>${state.rating === profile.rating ? icon('check', 14) : ''}
        </button>`).join('')}
      </div>
      ${state.mode === 'alien' ? `<div class="alien-traits"><span>BRILLIANT</span><span>TRICKY</span><span>HUMANIZED</span></div><button class="alien-explainer" data-action="about-alien">${icon('info', 15)} How Alien mode works ${icon('arrow', 14)}</button>` : ''}
      <div class="sidebar-spacer"></div>
      <div class="coach-principle"><span class="principle-mark">“</span><p>Play the position,<br/>not the engine.</p><span>HUMANIZED BY DESIGN</span></div>
      <div class="sidebar-footnote">${icon('info', 13)} Personas are simulations, not rating guarantees.</div>
    </aside>`;
}

function playerRow(color) {
  const profile = getProfile();
  const isCoach = color === 'b';
  const name = isCoach ? (state.mode === 'engine' ? 'Stockfish' : state.mode === 'alien' ? 'Alien Player' : 'Coach') : 'You';
  const rating = isCoach ? profile.rating : '1200';
  const avatar = isCoach ? (state.mode === 'alien' ? '✦' : '♞') : 'Y';
  return `<div class="player-row ${color === 'b' ? 'top-player' : 'bottom-player'}">
    <div class="player-identity"><span class="player-avatar ${isCoach ? 'coach-avatar' : ''}">${avatar}</span><div><strong>${name}</strong><span>${isCoach ? `${MODES[state.mode].name} · ${rating}` : 'White · Local player'}</span></div></div>
    <div class="player-meta">${isCoach && state.coachThinking ? '<span class="thinking-dots"><i></i><i></i><i></i></span>' : ''}<span class="captured-pieces">${isCoach ? '♟ ♞' : '♙'}</span><span class="game-clock">${icon('clock', 14)}10:00</span></div>
  </div>`;
}

function squareCenter(square) {
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]);
  const row = state.orientation === 'w' ? 8 - rank : rank - 1;
  const column = state.orientation === 'w' ? file : 7 - file;
  return { x: column * 12.5 + 6.25, y: row * 12.5 + 6.25 };
}

function hintArrow() {
  if (!state.hint) return '';
  const from = squareCenter(state.hint.from);
  const to = squareCenter(state.hint.to);
  return `<svg class="move-arrow" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="arrow-head" markerWidth="5" markerHeight="5" refX="3" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5 z" fill="#c9ef72"/></marker></defs><line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#c9ef72" stroke-width="1.8" marker-end="url(#arrow-head)"/></svg>`;
}

function renderBoard() {
  const game = displayGame();
  const lastMove = currentEntry()?.move;
  const checked = game.inCheck();
  const squares = [];
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const fileIndex = state.orientation === 'w' ? column : 7 - column;
      const rank = state.orientation === 'w' ? 8 - row : row + 1;
      const square = `${FILES[fileIndex]}${rank}`;
      const piece = game.get(square);
      const isLight = (fileIndex + rank) % 2 === 0;
      const isLast = lastMove && (lastMove.from === square || lastMove.to === square);
      const isSelected = state.selected === square;
      const isTarget = state.legalTargets.includes(square);
      const isHint = state.hint && (state.hint.from === square || state.hint.to === square);
      const isChecked = checked && piece?.type === 'k' && piece.color === game.turn();
      const canDrag = isLive() && piece?.color === game.turn();
      const classes = ['chess-square', isLight ? 'light' : 'dark', isLast ? 'last-move' : '', isSelected ? 'selected' : '', isTarget ? 'legal-target' : '', isHint ? 'hint-square' : '', isChecked ? 'in-check' : ''].filter(Boolean).join(' ');
      squares.push(`<button type="button" class="${classes}" data-square="${square}" aria-label="${square}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}" ${canDrag ? 'draggable="true"' : ''}>
        ${piece ? `<span class="chess-piece ${piece.color}">${PIECES[piece.color][piece.type]}</span>` : ''}
        ${isTarget ? '<span class="move-dot"></span>' : ''}
        ${state.showCoords && row === 7 ? `<span class="coord coord-file">${FILES[fileIndex]}</span>` : ''}
        ${state.showCoords && column === 0 ? `<span class="coord coord-rank">${rank}</span>` : ''}
      </button>`);
    }
  }
  return `<div class="board" role="grid" aria-label="Interactive chess board">${squares.join('')}</div>`;
}

function boardColumn() {
  const game = displayGame();
  const cp = currentWhiteCp();
  const percent = evalPercent(cp);
  const turn = game.turn() === 'w' ? 'White' : 'Black';
  const topColor = state.orientation === 'w' ? 'b' : 'w';
  const bottomColor = state.orientation === 'w' ? 'w' : 'b';
  return `
    <section class="board-column">
      <div class="board-titlebar">
        <div><div class="eyebrow">GAME ANALYSIS <span class="live-pill"><i></i> LIVE</span></div><h1>${state.lesson ? 'Sicilian Defense' : 'Friendly Game'}</h1><p>${state.lesson ? 'Najdorf Variation · Lesson 04' : 'A fresh position · Take your time'}</p></div>
        <div class="title-actions"><button class="button button-quiet" data-action="share">${icon('share', 16)}Share</button><button class="button button-primary" data-action="new-game">${icon('plus', 16)}New game</button></div>
      </div>
      ${playerRow(topColor)}
      <div class="board-with-eval">
        <div class="eval-rail" title="White evaluation: ${formatEval(cp)}"><div class="eval-rail-fill" style="height:${percent}%"></div><span class="eval-rail-label">${formatEval(cp)}</span></div>
        <div class="board-frame">${renderBoard()}${hintArrow()}</div>
      </div>
      ${playerRow(bottomColor)}
      <div class="board-controls">
        <div class="control-group"><button class="control-button" data-action="undo" title="Undo move (U)">${icon('undo', 17)}<span>Undo</span></button><button class="control-button" data-action="flip" title="Flip board (F)">${icon('flip', 17)}<span>Flip</span></button><button class="control-button" data-action="hint" title="Show a hint (H)">${icon('bulb', 17)}<span>Hint</span></button></div>
        <button class="button button-primary play-best" data-action="play-best">${icon('play', 15)}Play best move</button>
      </div>
      <div class="board-subcontrols"><button class="toggle-button ${state.autoPlay ? 'on' : ''}" data-action="toggle-auto" aria-pressed="${state.autoPlay}"><span class="toggle-track"><i></i></span>Coach replies</button><span class="turn-label">${!isLive() ? `Viewing move ${state.viewIndex}` : `${turn} to move${state.coachThinking ? ' · coach thinking' : ''}`}</span>${!isLive() ? `<button class="text-button" data-action="return-live">Return to live ${icon('arrow', 13)}</button>` : `<button class="text-button" data-action="load-lesson">Load lesson ${icon('refresh', 13)}</button>`}</div>
    </section>`;
}

function evaluationCard() {
  const cp = currentWhiteCp();
  const percent = evalPercent(cp);
  const label = Math.abs(cp) < 35 ? 'Position is equal' : cp > 0 ? 'White is slightly better' : 'Black is slightly better';
  return `<div class="evaluation-card"><div class="evaluation-top"><span class="eyebrow">POSITION EVALUATION</span><span class="analysis-state ${state.analysisStatus}">${state.analysisStatus === 'loading' ? '<i></i>Analyzing' : icon('check', 12) + 'Analyzed'}</span></div><div class="evaluation-number">${formatEval(cp)}<span>${label}</span></div><div class="eval-track"><div class="eval-track-white" style="width:${percent}%"></div><div class="eval-track-marker" style="left:${percent}%"></div></div><div class="eval-labels"><span>WHITE</span><span>BLACK</span></div></div>`;
}

function recentMoves() {
  const recent = state.entries.slice(-4);
  if (!recent.length) return '<div class="empty-moves">Your moves will appear here.</div>';
  return `<div class="recent-moves">${recent.map((entry, index) => {
    const actualIndex = state.entries.length - recent.length + index;
    return `<button class="recent-move ${state.viewIndex === actualIndex + 1 ? 'active' : ''}" data-action="ply" data-ply="${actualIndex + 1}"><span class="recent-move-number">${Math.floor(actualIndex / 2) + 1}${actualIndex % 2 === 0 ? '.' : '…'}</span><strong>${entry.san}</strong><span class="move-eval">${formatEval(entry.eval)}</span></button>`;
  }).join('')}</div>`;
}

function coachTab() {
  const copy = coachCopy();
  const profile = getProfile();
  const pick = getCoachPick();
  const best = bestMove();
  return `${evaluationCard()}
    <div class="coach-card ${state.mode}">
      <div class="coach-card-heading"><div class="coach-mini-avatar">${state.mode === 'alien' ? '✦' : state.mode === 'engine' ? '♞' : '♟'}</div><div><span class="eyebrow">${MODES[state.mode].name.toUpperCase()} · ${profile.rating}</span><h3>${copy.title}</h3></div><span class="persona-badge">${MODES[state.mode].tag}</span></div>
      <p class="coach-description">${copy.text}</p>
      <div class="suggestion-box"><div><span class="eyebrow">COACH’S PICK</span><strong>${pick?.san || '—'}</strong><span class="suggestion-note">${state.mode === 'alien' ? 'Unconventional idea' : state.mode === 'human' ? 'Humanized suggestion' : 'Engine recommendation'}</span></div><button class="button button-primary" data-action="play-pick">Play move ${icon('arrow', 14)}</button></div>
      <button class="thought-link" data-action="why">${icon('bulb', 15)} Why this move? <span>View coaching note ${icon('chevron', 13)}</span></button>
    </div>
    <div class="metrics-grid"><div><span>DEPTH</span><strong>${state.analysis?.depth || '—'}</strong></div><div><span>BEST MOVE</span><strong>${best?.san || '—'}</strong></div><div><span>SOURCE</span><strong class="source-value">${state.analysis?.source === 'Stockfish 19' ? 'Stockfish' : 'Estimate'}</strong></div></div>
    <div class="recent-section"><div class="section-label"><span>RECENT MOVES</span><button data-action="tab" data-tab="moves">View all ${icon('chevron', 12)}</button></div>${recentMoves()}</div>`;
}

function moveCell(index) {
  const entry = state.entries[index];
  if (!entry) return '<span class="move-cell empty"></span>';
  return `<button class="move-cell ${state.viewIndex === index + 1 ? 'active' : ''}" data-action="ply" data-ply="${index + 1}"><span>${entry.san}${entry.annotation ? `<sup>${entry.annotation}</sup>` : ''}</span><span class="move-eval">${formatEval(entry.eval)}</span></button>`;
}

function fullMoveList() {
  const rows = [];
  for (let index = 0; index < state.entries.length; index += 2) rows.push(`<div class="move-row"><span class="move-number">${index / 2 + 1}.</span>${moveCell(index)}${moveCell(index + 1)}</div>`);
  return `<div class="move-list-header"><div><span class="eyebrow">GAME RECORD</span><h3>Move history</h3></div><button class="icon-button small" data-action="copy-pgn" title="Copy PGN" aria-label="Copy PGN">${icon('copy', 16)}</button></div><div class="move-list-head"><span>MOVE</span><span>WHITE</span><span>BLACK</span></div><div class="full-move-list">${rows.join('') || '<div class="empty-moves">Make a move to begin the game record.</div>'}</div><div class="move-list-footer"><span>${state.entries.length} plies</span><button data-action="share">${icon('share', 13)} Share game</button></div>`;
}

function insightsTab() {
  const values = [0, ...state.entries.map((entry) => entry.eval || 0)].slice(-14);
  const points = values.map((value, index) => `${(index / Math.max(1, values.length - 1)) * 100},${50 - Math.max(-45, Math.min(45, value / 12))}`).join(' ');
  const profile = getProfile();
  return `<div class="insights-hero"><div class="eyebrow">POSITION INSIGHTS</div><h3>${state.entries.length ? 'A game taking shape.' : 'A blank canvas.'}</h3><p>${state.entries.length ? 'Track the evaluation and see how the position evolves.' : 'Your next move will start the story.'}</p><svg class="eval-sparkline" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c9ef72" stop-opacity=".25"/><stop offset="100%" stop-color="#c9ef72" stop-opacity="0"/></linearGradient></defs><line x1="0" y1="50" x2="100" y2="50" stroke="#354239" stroke-dasharray="3 3"/><polyline points="${points}" fill="none" stroke="#c9ef72" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><div class="spark-labels"><span>START</span><span>CURRENT</span></div></div>
    <div class="insight-stats"><div><span>PLIES PLAYED</span><strong>${state.entries.length}</strong></div><div><span>CURRENT EVAL</span><strong>${formatEval(currentWhiteCp())}</strong></div><div><span>COACH DEPTH</span><strong>${state.analysis?.depth || '—'}</strong></div></div>
    <div class="insight-card"><span class="insight-icon">${icon(MODES[state.mode].icon, 20)}</span><div><span class="eyebrow">HOW THIS COACH THINKS</span><h3>${MODES[state.mode].title} · ${profile.rating}</h3><p>${MODES[state.mode].description}</p></div></div>
    <div class="lesson-tip"><span class="eyebrow">COACHING TIP</span><h3>Control before attack.</h3><p>Develop your pieces toward the center. A active piece is usually better than a passive one.</p></div>`;
}

function analysisPanel() {
  return `<aside class="analysis-panel panel"><div class="analysis-heading"><div><span class="eyebrow">YOUR ANALYSIS</span><h2>Coach & insights</h2></div><button class="icon-button small" data-action="settings" aria-label="Analysis settings">${icon('settings', 17)}</button></div><div class="panel-tabs" role="tablist"><button role="tab" aria-selected="${state.activeTab === 'coach'}" class="${state.activeTab === 'coach' ? 'active' : ''}" data-action="tab" data-tab="coach">Coach</button><button role="tab" aria-selected="${state.activeTab === 'moves'}" class="${state.activeTab === 'moves' ? 'active' : ''}" data-action="tab" data-tab="moves">Moves <span>${state.entries.length}</span></button><button role="tab" aria-selected="${state.activeTab === 'insights'}" class="${state.activeTab === 'insights' ? 'active' : ''}" data-action="tab" data-tab="insights">Insights</button></div><div class="panel-tab-content">${state.activeTab === 'coach' ? coachTab() : state.activeTab === 'moves' ? fullMoveList() : insightsTab()}</div></aside>`;
}

function modalTemplate() {
  if (!state.modal) return '';
  const type = state.modal.type;
  let title = '';
  let eyebrow = '';
  let content = '';
  if (type === 'settings') {
    title = 'Make it yours.';
    eyebrow = 'WORKSPACE SETTINGS';
    content = `<div class="setting-row"><div><strong>Coach replies</strong><span>Let the selected persona answer as Black.</span></div><button class="toggle-button ${state.autoPlay ? 'on' : ''}" data-action="toggle-auto" aria-pressed="${state.autoPlay}"><span class="toggle-track"><i></i></span></button></div><div class="setting-row"><div><strong>Board coordinates</strong><span>Show files and ranks around the board.</span></div><button class="toggle-button ${state.showCoords ? 'on' : ''}" data-action="toggle-coords" aria-pressed="${state.showCoords}"><span class="toggle-track"><i></i></span></button></div><div class="setting-row"><div><strong>Color theme</strong><span>Classic dark or warm light workspace.</span></div><button class="button button-quiet" data-action="theme">${icon(state.theme === 'dark' ? 'sun' : 'moon', 15)}${state.theme === 'dark' ? 'Light' : 'Dark'}</button></div><div class="modal-note">${icon('cpu', 17)} Analysis runs locally in your browser with Stockfish 19 WebAssembly.</div>`;
  } else if (type === 'practice') {
    title = 'Practice with purpose.';
    eyebrow = 'PRACTICE MODE';
    content = `<p class="modal-copy">Start a fresh game and let your coach reply as Black. Try a rating profile, ask for hints, and learn from every move.</p><div class="modal-feature-list"><span>${icon('check', 15)} Legal moves and automatic replies</span><span>${icon('check', 15)} Engine and humanized coaching</span><span>${icon('check', 15)} Undo, hints, and move review</span></div><button class="button button-primary modal-action" data-action="practice-start">Start a practice game ${icon('arrow', 15)}</button>`;
  } else if (type === 'lessons') {
    title = 'Learn the Najdorf.';
    eyebrow = 'LESSON 04';
    content = `<p class="modal-copy">The Sicilian Najdorf is a rich, tactical opening. This short lesson puts you in a real middlegame position with a coach beside you.</p><div class="lesson-modal-card"><span class="lesson-number">04</span><div><strong>Sicilian Defense</strong><span>Najdorf Variation · 10 plies</span></div></div><button class="button button-primary modal-action" data-action="load-lesson">Open the lesson ${icon('arrow', 15)}</button>`;
  } else if (type === 'about-alien') {
    title = 'Alien, not algorithm.';
    eyebrow = 'EXPERIMENTAL PERSONA';
    content = `<p class="modal-copy">Alien Player is a creative coaching persona: it looks for checks, sacrifices, and unconventional tactical ideas with a human-inspired sense of risk.</p><div class="modal-note">${icon('sparkles', 17)} The “4000+” label is a creative concept, not a claim of guaranteed superhuman strength. Every move remains legal and position-based.</div><button class="button button-primary modal-action" data-action="close-modal">Back to the board ${icon('arrow', 15)}</button>`;
  } else {
    title = 'The thought behind the move.';
    eyebrow = 'COACHING NOTE';
    const copy = coachCopy();
    content = `<div class="modal-note">${icon(MODES[state.mode].icon, 18)} ${MODES[state.mode].title} · ${getProfile().rating}</div><h3 class="modal-quote">${copy.title}</h3><p class="modal-copy">${copy.text}</p><p class="modal-copy">Look at the center, check which pieces are attacked, and consider the opponent’s strongest reply before choosing. The suggestion is a starting point for your own thinking.</p><button class="button button-primary modal-action" data-action="close-modal">Got it ${icon('check', 15)}</button>`;
  }
  return `<div class="modal-backdrop" data-modal-backdrop><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="icon-button modal-close" data-action="close-modal" aria-label="Close dialog">${icon('close', 18)}</button><span class="eyebrow">${eyebrow}</span><h2 id="modal-title">${title}</h2>${content}</section></div>`;
}

function render() {
  const app = document.querySelector('#app');
  if (!app) return;
  app.innerHTML = `<div class="app ${state.theme}">${topbar()}<main class="workspace">${coachSidebar()}${boardColumn()}${analysisPanel()}</main><footer class="app-footer"><span>GAMBIT / CHESS COACH</span><span>Made for the love of the game <i>♞</i></span></footer>${modalTemplate()}${state.toast ? `<div class="toast ${state.toast.type}">${icon(state.toast.type === 'error' ? 'info' : 'check', 16)}<span>${escapeHtml(state.toast.message)}</span></div>` : ''}</div>`;
}

function changeMode(mode) {
  if (!MODES[mode]) return;
  state.mode = mode;
  state.rating = MODES[mode].ratings[0].rating;
  if (mode === 'human') state.rating = '1600';
  state.pickCache = {};
  state.modal = null;
  render();
  showToast(`${MODES[mode].title} selected.`, 'success');
}

function changeRating(rating) {
  if (!MODES[state.mode].ratings.some((profile) => profile.rating === rating)) return;
  state.rating = rating;
  state.pickCache = {};
  render();
  showToast(`Coach rating set to ${rating}.`, 'success');
}

function handleAction(action, element) {
  switch (action) {
    case 'load-lesson': state.modal = null; loadLesson(); break;
    case 'new-game': state.modal = null; newGame(); showToast('Fresh game ready. White to move.', 'info'); break;
    case 'practice-start': state.modal = null; newGame(); showToast('Practice game started. Good luck!', 'success'); break;
    case 'undo': undo(); break;
    case 'flip': state.orientation = state.orientation === 'w' ? 'b' : 'w'; render(); break;
    case 'hint': showHint(); break;
    case 'play-best': playBest(); break;
    case 'play-pick': playPick(); break;
    case 'return-live':
      goToPly(state.entries.length);
      if (state.autoPlay) scheduleCoachMove();
      break;
    case 'toggle-auto':
      state.coachToken += 1;
      state.coachThinking = false;
      state.autoPlay = !state.autoPlay;
      render();
      if (state.autoPlay) scheduleCoachMove();
      break;
    case 'toggle-coords': state.showCoords = !state.showCoords; render(); break;
    case 'theme': state.theme = state.theme === 'dark' ? 'light' : 'dark'; render(); break;
    case 'settings': state.modal = { type: 'settings' }; render(); break;
    case 'close-modal': state.modal = null; render(); break;
    case 'about-alien': state.modal = { type: 'about-alien' }; render(); break;
    case 'why': state.modal = { type: 'coach' }; render(); break;
    case 'share': shareGame(); break;
    case 'copy-pgn': shareGame(); break;
    case 'mode': changeMode(element.dataset.mode); break;
    case 'rating': changeRating(element.dataset.rating); break;
    case 'tab': state.activeTab = element.dataset.tab; render(); break;
    case 'ply': goToPly(element.dataset.ply); break;
    case 'nav':
      if (element.dataset.view === 'analysis') { state.modal = null; render(); }
      else { state.modal = { type: element.dataset.view }; render(); }
      break;
    default: break;
  }
}

const app = document.querySelector('#app');
app.addEventListener('click', (event) => {
  if (event.target.matches('[data-modal-backdrop]')) {
    state.modal = null;
    render();
    return;
  }
  const square = event.target.closest('[data-square]');
  if (square) {
    handleSquare(square.dataset.square);
    return;
  }
  const element = event.target.closest('[data-action]');
  if (element) handleAction(element.dataset.action, element);
});

app.addEventListener('dragstart', (event) => {
  const square = event.target.closest('[data-square]');
  if (!square || !isLive()) return event.preventDefault();
  const piece = state.game.get(square.dataset.square);
  if (!piece || piece.color !== state.game.turn()) return event.preventDefault();
  event.dataTransfer.setData('text/plain', square.dataset.square);
  event.dataTransfer.effectAllowed = 'move';
  state.selected = square.dataset.square;
  state.legalTargets = state.game.moves({ square: square.dataset.square, verbose: true }).map((move) => move.to);
  // Keep the drag source mounted until the browser finishes the drag operation.
});

app.addEventListener('dragover', (event) => {
  if (event.target.closest('[data-square]')) event.preventDefault();
});

app.addEventListener('drop', (event) => {
  const target = event.target.closest('[data-square]');
  if (!target) return;
  event.preventDefault();
  const from = event.dataTransfer.getData('text/plain');
  const to = target.dataset.square;
  if (from && state.legalTargets.includes(to)) makeMove(from, to);
});

app.addEventListener('dragend', () => {
  if (state.selected) render();
});

window.addEventListener('keydown', (event) => {
  if (['INPUT', 'TEXTAREA'].includes(event.target.tagName)) return;
  if (event.key === 'Escape') { state.modal = null; state.selected = null; state.legalTargets = []; render(); }
  if (event.key.toLowerCase() === 'f') { state.orientation = state.orientation === 'w' ? 'b' : 'w'; render(); }
  if (event.key.toLowerCase() === 'u') undo();
  if (event.key.toLowerCase() === 'h') showHint();
});

const engine = new StockfishEngine();
engine.onStatus = (status) => {
  state.engineStatus = status;
  render();
};
if (engine.failed) state.engineStatus = 'unavailable';

loadLesson(false);
render();
refreshAnalysis();

// Enables Install app / Add to Home Screen on supported phone browsers.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href).catch(() => {
      // The app remains fully usable as a regular web preview if registration fails.
    });
  });
}
