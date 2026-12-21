/**
 * A small UCI client for the single-threaded Stockfish web build.
 * The engine runs in a worker so analyzing never blocks board interaction.
 */
export class StockfishEngine {
  constructor() {
    this.worker = null;
    this.current = null;
    this.queue = [];
    this.failed = false;
    this.ready = false;
    this.stopping = false;
    this.onStatus = null;
    this.requestId = 0;

    try {
      const engineUrl = new URL('engine/stockfish-19-lite-single.js', document.baseURI);
      this.worker = new Worker(engineUrl.href);
      this.worker.onmessage = (event) => this.handleMessage(String(event.data));
      this.worker.onerror = (event) => this.handleError(event);
      this.send('uci');
      this.send('setoption name Hash value 16');
      this.send('setoption name MultiPV value 4');
      this.send('isready');
    } catch (error) {
      this.handleError(error);
    }
  }

  send(command) {
    if (this.worker && !this.failed) this.worker.postMessage(command);
  }

  handleError(event) {
    this.failed = true;
    this.ready = false;
    this.stopping = false;
    if (this.onStatus) this.onStatus('unavailable');
    const error = new Error(event?.message || 'The Stockfish worker could not be loaded.');
    if (this.current) {
      this.current.reject(error);
      this.current = null;
    }
    while (this.queue.length) this.queue.shift().reject(error);
  }

  handleMessage(line) {
    if (line === 'uciok') this.ready = true;
    if (line === 'readyok' && this.onStatus) this.onStatus('ready');

    if (!this.current) return;

    if (line.startsWith('info ')) {
      this.parseInfo(line);
      return;
    }

    if (line.startsWith('bestmove ')) {
      const request = this.current;
      this.current = null;
      this.stopping = false;
      const bestMove = line.split(/\s+/)[1];
      const candidates = [...request.candidates.values()]
        .sort((a, b) => (b.depth - a.depth) || (b.multipv - a.multipv) || (b.cp - a.cp))
        .map((candidate) => ({ ...candidate }));
      const primary = candidates.find((candidate) => candidate.multipv === 1) || candidates[0];
      request.resolve({
        bestMove: bestMove && bestMove !== '(none)' ? bestMove : primary?.uci || null,
        scoreCp: primary?.cp ?? 0,
        mate: primary?.mate ?? null,
        depth: primary?.depth ?? 0,
        pv: primary?.pv || (bestMove ? [bestMove] : []),
        candidates,
      });
      this.startNext();
    }
  }

  parseInfo(line) {
    const request = this.current;
    if (!request) return;
    const depth = Number(line.match(/\bdepth (\d+)/)?.[1] || 0);
    const multipv = Number(line.match(/\bmultipv (\d+)/)?.[1] || 1);
    const cp = Number(line.match(/\bscore cp (-?\d+)/)?.[1]);
    const mateMatch = line.match(/\bscore mate (-?\d+)/);
    const mate = mateMatch ? Number(mateMatch[1]) : null;
    const pv = line.match(/\bpv (.+)$/)?.[1]?.trim().split(/\s+/) || [];
    if (!depth || !pv.length || (Number.isNaN(cp) && mate === null)) return;

    const key = String(multipv);
    const previous = request.candidates.get(key);
    // Stockfish emits increasingly deeper lines. Keep the deepest line for each root move.
    if (!previous || depth >= previous.depth) {
      request.candidates.set(key, {
        uci: pv[0],
        pv,
        depth,
        multipv,
        cp: Number.isNaN(cp) ? (mate === null ? 0 : mate * 10000) : cp,
        mate,
      });
    }
  }

  analyze(fen, { depth = 10, multiPv = 4 } = {}) {
    if (this.failed || !this.worker) return Promise.reject(new Error('Stockfish is unavailable.'));
    const request = {
      id: ++this.requestId,
      fen,
      depth,
      multiPv,
      candidates: new Map(),
      resolve: null,
      reject: null,
    };
    const promise = new Promise((resolve, reject) => {
      request.resolve = resolve;
      request.reject = reject;
    });

    if (this.current) {
      // Only the newest position matters to the interface. Replace any queued
      // request, then stop the active search before changing position/MultiPV.
      while (this.queue.length) this.queue.shift().reject(new Error('Analysis superseded.'));
      this.queue.push(request);
      if (!this.stopping) {
        this.stopping = true;
        this.send('stop');
      }
    } else {
      this.start(request);
    }
    return promise;
  }

  start(request) {
    this.current = request;
    this.stopping = false;
    this.send(`setoption name MultiPV value ${request.multiPv}`);
    this.send(`position fen ${request.fen}`);
    this.send(`go depth ${request.depth}`);
  }

  startNext() {
    const next = this.queue.shift();
    if (next) this.start(next);
  }

  terminate() {
    this.worker?.terminate();
    this.worker = null;
    this.failed = true;
  }
}
