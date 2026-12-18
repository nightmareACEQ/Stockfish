/* ALIEN CHESS — 300 to 4000 Elo */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const GLYPH = {k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const GLYPH_W = {k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'};

function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.remove('hidden'); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.add('hidden'),2600); }
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}

/* ---------- Elo mapping ---------- */
function eloInfo(elo){
  elo = clamp(+elo||1800,300,4000);
  const skill = clamp(Math.round((elo-300)/185),0,20);
  let label, desc, blunder, noise, depth;
  if(elo<600){ label='300 Beginner'; desc='😅 Drunk Beginner — hangs pieces, misses tactics, random walks. Great for learning.'; blunder=.45; noise=220; depth=1; }
  else if(elo<1000){ label='Casual Club'; desc='🙂 Casual — knows the moves, blunders often, misses forks and pins.'; blunder=.28; noise=150; depth=2; }
  else if(elo<1400){ label='Club Player'; desc='♟️ Club Player — decent tactics, occasional blunders, punishes hanging pieces.'; blunder=.16; noise=100; depth=2; }
  else if(elo<1800){ label='Strong Club'; desc='🔥 Strong Club — solid calculation, few blunders, good plans.'; blunder=.08; noise=60; depth=3; }
  else if(elo<2200){ label='Expert'; desc='⚡ Expert — precise, rarely blunders, deep tactical vision.'; blunder=.03; noise=30; depth=4; }
  else if(elo<2600){ label='Master'; desc='🏆 Master — machine-like precision, punishes every mistake.'; blunder=.01; noise=12; depth=5; }
  else if(elo<3000){ label='Grandmaster'; desc='👑 Grandmaster — superhuman calculation, only best moves.'; blunder=.002; noise=5; depth=6; }
  else if(elo<3500){ label='Super Alien'; desc='👽 Super Alien — beyond human. Deep plans, cold-blooded sacrifices.'; blunder=0; noise=0; depth=8; }
  else { label='4000 ALIEN GOD'; desc='🛸 ALIEN GOD — out of this world. Only brilliant moves (!!), no mercy, every move is a masterpiece.'; blunder=0; noise=0; depth=10; }
  return {elo, skill, label, desc, blunder, noise, depth};
}

/* ---------- Game state ---------- */
let chess = new Chess();
let orientation = 'w';
let selected = null;
let legalForSelected = [];
let lastMove = null;
let hintMove = null;
let viewPly = null; // null = live
let evalHistory = []; // {ply, cp (white perspective), mate}
let analysis = { lines: [], bestMove: null, evalCp: 0, depth: 0, nodes: 0, nps: 0 };
let engineReady = false;
let engineKind = 'fallback'; // 'stockfish' | 'fallback'
let analyzing = false;
let gameOverMsg = null;

const ELO_PRESETS = [300,600,1000,1400,1800,2200,2600,3000,3500,4000];
const PRESET_LABEL = {300:'300',600:'600',1000:'1000',1400:'1400',1800:'1800',2200:'2200',2600:'2600',3000:'3000 👽',3500:'3500 🛸',4000:'4000 GOD'};

function currentElo(){ return +$('#eloSlider').value; }
function playAs(){ return $('#playAs').value; }
function isEngineTurn(){
  const turn = chess.turn();
  const mode = playAs();
  if(mode==='both') return false;
  if(mode==='engine') return true;
  return turn !== mode;
}

/* ---------- Board rendering ---------- */
function sqColor(file,rank){ return (file+rank)%2===0 ? 'light':'dark'; }
function renderBoard(){
  const board = $('#board');
  board.innerHTML='';
  const files = orientation==='w' ? ['a','b','c','d','e','f','g','h'] : ['h','g','f','e','d','c','b','a'];
  const ranks = orientation==='w' ? [8,7,6,5,4,3,2,1] : [1,2,3,4,5,6,7,8];
  const hist = chess.history({verbose:true});
  const lm = hist.length? hist[hist.length-1] : null;
  for(const r of ranks){
    for(const f of files){
      const sq = f+r;
      const div = document.createElement('div');
      div.className = 'sq '+sqColor(files.indexOf(f), ranks.indexOf(r));
      div.dataset.sq = sq;
      if(selected===sq) div.classList.add('selected');
      if(lm && (lm.from===sq||lm.to===sq)) div.classList.add('last');
      if(hintMove && (hintMove.from===sq)) div.classList.add('hint-from');
      if(hintMove && (hintMove.to===sq)) div.classList.add('hint-to');
      if(selected && legalForSelected.some(m=>m.to===sq)){
        div.classList.add(legalForSelected.some(m=>m.to===sq && m.captured)?'capture':'legal');
      }
      const piece = chess.get(sq);
      if(piece){
        const span=document.createElement('span');
        span.className = piece.color==='w'?'piece-w':'piece-b';
        span.textContent = piece.color==='w'? GLYPH_W[piece.type] : GLYPH[piece.type];
        span.draggable=true;
        span.dataset.sq=sq;
        div.appendChild(span);
      }
      // coords
      if(files.indexOf(f)===0){ const c=document.createElement('span'); c.className='coord rank'; c.textContent=r; div.appendChild(c); }
      if(ranks.indexOf(r)===7){ const c=document.createElement('span'); c.className='coord file'; c.textContent=f; div.appendChild(c); }
      div.addEventListener('click', ()=>onSquareClick(sq));
      div.addEventListener('dragstart', e=>{ e.dataTransfer.setData('text/plain', sq); selectSquare(sq); });
      div.addEventListener('dragover', e=>e.preventDefault());
      div.addEventListener('drop', e=>{ e.preventDefault(); const from=e.dataTransfer.getData('text/plain'); if(from) tryMove(from,sq); });
      board.appendChild(div);
    }
  }
  drawArrow();
  updatePlayerBars();
  updateStatus();
  renderMoveList();
  updateEvalUI();
}

function selectSquare(sq){
  const piece = chess.get(sq);
  if(!piece || piece.color!==chess.turn()){ selected=null; legalForSelected=[]; renderBoard(); return; }
  if(isEngineTurn() && playAs()!=='both'){ toast('Engine is thinking…'); return; }
  selected = sq;
  legalForSelected = chess.moves({square:sq, verbose:true});
  renderBoard();
}
function onSquareClick(sq){
  if(selected && legalForSelected.some(m=>m.to===sq)){ tryMove(selected,sq); return; }
  if(selected===sq){ selected=null; legalForSelected=[]; renderBoard(); return; }
  selectSquare(sq);
}
function tryMove(from,to){
  if(from===to) return;
  // promotion: default queen, or prompt if pawn to last rank
  const piece = chess.get(from);
  let promotion = 'q';
  if(piece && piece.type==='p' && (to[1]==='8'||to[1]==='1')){
    const choice = prompt('Promote to: q=Queen, r=Rook, b=Bishop, n=Knight','q');
    if(choice) promotion = choice.toLowerCase().slice(0,1);
    if(!['q','r','b','n'].includes(promotion)) promotion='q';
  }
  const mv = chess.move({from,to,promotion});
  if(!mv){ toast('Illegal move'); return; }
  selected=null; legalForSelected=[]; hintMove=null; viewPly=null;
  lastMove=mv;
  onPositionChanged(mv);
}
function onPositionChanged(mv){
  renderBoard();
  analyze();
  if(!chess.game_over() && isEngineTurn()){
    setTimeout(enginePlay, 350);
  }
  checkGameEnd();
}
function checkGameEnd(){
  gameOverMsg=null;
  if(chess.in_checkmate()) gameOverMsg = `Checkmate — ${chess.turn()==='w'?'Black':'White'} wins`;
  else if(chess.in_stalemate()) gameOverMsg='Stalemate — Draw';
  else if(chess.in_threefold_repetition()) gameOverMsg='Draw — threefold repetition';
  else if(chess.insufficient_material()) gameOverMsg='Draw — insufficient material';
  else if(chess.in_draw()) gameOverMsg='Draw';
  if(gameOverMsg){
    $('#boardOverlayMsg').textContent = gameOverMsg;
    $('#boardOverlayMsg').classList.remove('hidden');
    toast(gameOverMsg);
  } else {
    $('#boardOverlayMsg').classList.add('hidden');
  }
}

/* ---------- Player bars / captured ---------- */
const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
function updatePlayerBars(){
  const elo = currentElo(); const info=eloInfo(elo);
  const mode=playAs();
  const topIsEngine = orientation==='w' ? (mode==='engine'||mode==='b') : (mode==='engine'||mode==='w');
  // Simplify labels
  $('#topName').textContent = topIsEngine? 'Engine' : 'You';
  $('#bottomName').textContent = topIsEngine? 'You' : 'Engine';
  $('#topAvatar').textContent = topIsEngine? '🤖':'👤';
  $('#bottomAvatar').textContent = topIsEngine? '👤':'🤖';
  $('#topElo').textContent = topIsEngine? `${elo} ${info.label}` : (orientation==='w'?'Black':'White');
  $('#bottomElo').textContent = topIsEngine? (orientation==='w'?'White':'Black') : `${elo} ${info.label}`;
  // captured
  const start={p:8,n:2,b:2,r:2,q:1};
  const cur={w:{p:0,n:0,b:0,r:0,q:0},b:{p:0,n:0,b:0,r:0,q:0}};
  chess.board().flat().forEach(p=>{ if(p) cur[p.color][p.type]++; });
  function capturedBy(color){ // pieces color captured (opponent missing)
    const opp = color==='w'?'b':'w'; const out=[];
    for(const t of ['q','r','b','n','p']){ const missing=start[t]-cur[opp][t]; for(let i=0;i<missing;i++) out.push(t); }
    return out;
  }
  function renderCaptured(el, color){
    const caps=capturedBy(color);
    el.textContent = caps.map(t=> color==='w'? GLYPH_W[t]:GLYPH[t]).join('');
  }
  // top player color
  const topColor = orientation==='w'?'b':'w';
  const botColor = orientation==='w'?'w':'b';
  renderCaptured($('#topCaptured'), topColor);
  renderCaptured($('#bottomCaptured'), botColor);
  // material diff from white perspective
  let mat=0;
  chess.board().flat().forEach(p=>{ if(p) mat += (p.color==='w'?1:-1)*VAL[p.type]; });
  $('#topMaterial').textContent = mat<0? `+${-mat}`:'';
  $('#bottomMaterial').textContent = mat>0? `+${mat}`:'';
}
function updateStatus(){
  const turn = chess.turn()==='w'?'White':'Black';
  $('#turnIndicator').textContent = chess.game_over()? (gameOverMsg||'Game over') : `${turn} to move`;
  $('#checkBadge').classList.toggle('hidden', !chess.in_check());
  $('#openingName').textContent = openingName();
}
function openingName(){
  const h=chess.history().join(' ');
  const map=[
    ['e4 e5 Nf3 Nc6 Bb5','Ruy Lopez'],['e4 e5 Nf3 Nc6 Bc4','Italian Game'],['e4 e5 Nf3 Nc6','Two Knights / Four Knights'],
    ['e4 e5 Nf3 Nf6','Petrov'],['e4 e5','King\'s Pawn Opening'],['e4 c5','Sicilian Defense'],['e4 e6','French Defense'],
    ['e4 c6','Caro-Kann'],['e4 d5','Scandinavian'],['e4 d6','Pirc Defense'],['e4 Nf6','Alekhine'],['e4 g6','Modern Defense'],
    ['e4','King\'s Pawn'],['d4 d5 c4','Queen\'s Gambit'],['d4 Nf6 c4 e6','Indian Defense'],['d4 d5','Queen\'s Pawn Game'],
    ['d4','Queen\'s Pawn'],['c4','English Opening'],['Nf3','Réti Opening'],['g3','King\'s Fianchetto'],
  ];
  for(const [k,v] of map){ if(h.startsWith(k)) return '• '+v; }
  return '';
}

/* ---------- Move list ---------- */
function renderMoveList(){
  const hist=chess.history({verbose:true});
  const el=$('#moveList');
  if(!hist.length){ el.innerHTML='<div class="muted">No moves yet. White to play.</div>'; return; }
  el.innerHTML='';
  for(let i=0;i<hist.length;i+=2){
    const row=document.createElement('div'); row.className='move-row';
    const num=document.createElement('span'); num.className='num'; num.textContent=(i/2+1)+'.';
    const w=document.createElement('span'); w.className='move-san'; w.textContent=hist[i].san; w.title=hist[i].from+'-'+hist[i].to;
    const b=document.createElement('span'); b.className='move-san';
    if(hist[i+1]){ b.textContent=hist[i+1].san; b.title=hist[i+1].from+'-'+hist[i+1].to; }
    row.append(num,w,b); el.appendChild(row);
  }
  el.scrollTop=el.scrollHeight;
}

/* ---------- Eval UI ---------- */
function updateEvalUI(){
  const cp = analysis.evalCp||0; // white perspective
  const pct = 50 + 50*(2/(1+Math.exp(-0.004*cp))-1); // sigmoid
  $('#evalFill').style.height = clamp(pct,2,98)+'%';
  $('#evalNum').textContent = (cp>=0?'+':'')+(cp/100).toFixed(1);
  $('#depthInfo').textContent = `depth ${analysis.depth||'—'} • ${analysis.nodes? (analysis.nodes/1000).toFixed(0)+'k nodes':'—'} • ${analysis.nps? (analysis.nps/1000).toFixed(0)+'k nps':''} • ${engineKind==='stockfish'?'Stockfish':'Built-in'}`;
  const linesEl=$('#bestLines');
  if(!analysis.lines.length){ linesEl.innerHTML='<div class="muted">Analyzing…</div>'; }
  else{
    linesEl.innerHTML='';
    analysis.lines.slice(0,3).forEach((ln,idx)=>{
      const div=document.createElement('div'); div.className='best-line';
      const score=document.createElement('span'); score.className='score';
      score.textContent = ln.mate? `#${ln.mate}` : ((ln.cp>=0?'+':'')+(ln.cp/100).toFixed(2));
      const moves=document.createElement('span'); moves.className='moves';
      moves.textContent = ln.pvSan? ln.pvSan.join(' ') : ln.pv.join(' ');
      div.append(score,moves);
      if(idx===0 && isBrilliantLine(ln)) div.insertAdjacentHTML('beforeend','<span class="badge brilliant">!! BRILLIANT</span>');
      linesEl.appendChild(div);
    });
  }
  drawEvalGraph();
  // brilliant badge
  const showBrilliant = analysis.lines.length>1 && isBrilliantLine(analysis.lines[0]);
  $('#brilliantBadge').classList.toggle('hidden', !showBrilliant);
}
function isBrilliantLine(ln){
  if(!ln || !analysis.lines.length) return false;
  if(analysis.lines.length<2) return false;
  const diff = Math.abs(analysis.lines[0].cp - analysis.lines[1].cp);
  // mate in 1 etc also brilliant if only winning move
  if(ln.mate && Math.abs(ln.mate)<=2) return true;
  return diff>90;
}
function drawEvalGraph(){
  const c=$('#evalGraph'); if(!c) return;
  const ctx=c.getContext('2d');
  const W=c.width,H=c.height;
  ctx.clearRect(0,0,W,H);
  ctx.strokeStyle='#2e3444'; ctx.beginPath(); ctx.moveTo(0,H/2); ctx.lineTo(W,H/2); ctx.stroke();
  if(evalHistory.length<2) return;
  ctx.strokeStyle='#00d4a6'; ctx.lineWidth=2; ctx.beginPath();
  evalHistory.forEach((e,i)=>{
    const x=10+ (W-20)*(i/(Math.max(1,evalHistory.length-1)));
    const y=H/2 - clamp(e.cp,-600,600)/600*(H/2-6);
    i===0? ctx.moveTo(x,y):ctx.lineTo(x,y);
  });
  ctx.stroke();
  ctx.lineWidth=1;
}
function pushEval(cp){
  evalHistory.push({cp});
  if(evalHistory.length>120) evalHistory.shift();
}

/* ---------- Arrows ---------- */
function drawArrow(){
  const svg=$('#arrowLayer');
  svg.innerHTML='';
  const mv = hintMove || (analysis.bestMove? {from:analysis.bestMove.slice(0,2), to:analysis.bestMove.slice(2,4)}:null);
  if(!mv) return;
  const toXY = sq=>{
    const f='abcdefgh'.indexOf(sq[0]); const r=8-+sq[1];
    const x = orientation==='w'? f : 7-f;
    const y = orientation==='w'? r : 7-r;
    return {x:x*100+50, y:y*100+50};
  };
  const a=toXY(mv.from), b=toXY(mv.to);
  const dx=b.x-a.x, dy=b.y-a.y; const len=Math.hypot(dx,dy)||1;
  const ux=dx/len, uy=dy/len;
  const ex=b.x-ux*28, ey=b.y-uy*28;
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');
  line.setAttribute('x1',a.x); line.setAttribute('y1',a.y); line.setAttribute('x2',ex); line.setAttribute('y2',ey);
  line.setAttribute('stroke','#00d4a6'); line.setAttribute('stroke-width','14'); line.setAttribute('stroke-linecap','round'); line.setAttribute('opacity','.85');
  svg.appendChild(line);
  const ang=Math.atan2(dy,dx);
  const p1={x:ex+Math.cos(ang+2.6)*34, y:ey+Math.sin(ang+2.6)*34};
  const p2={x:ex+Math.cos(ang-2.6)*34, y:ey+Math.sin(ang-2.6)*34};
  const poly=document.createElementNS('http://www.w3.org/2000/svg','polygon');
  poly.setAttribute('points',`${ex},${ey} ${p1.x},${p1.y} ${p2.x},${p2.y}`);
  poly.setAttribute('fill','#00d4a6'); poly.setAttribute('opacity','.9');
  svg.appendChild(poly);
}

/* ---------- Built-in engine (fallback) ---------- */
const PST={
  p:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
  n:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  b:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  r:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
  q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  k:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
};
function evalBoard(c){
  if(c.in_checkmate()) return c.turn()==='w'? -99999:99999;
  if(c.in_draw()||c.in_stalemate()||c.insufficient_material()) return 0;
  let score=0;
  const b=c.board();
  for(let r=0;r<8;r++) for(let f=0;f<8;f++){
    const p=b[r][f]; if(!p) continue;
    const idx = p.color==='w'? r*8+f : (7-r)*8+f;
    const v = VAL[p.type]*10 + PST[p.type][idx];
    score += p.color==='w'? v : -v;
  }
  return score;
}
function search(c, depth, alpha, beta){
  if(depth===0 || c.game_over()) return evalBoard(c);
  const moves=c.moves({verbose:true});
  if(!moves.length) return evalBoard(c);
  if(c.turn()==='w'){
    let best=-Infinity;
    for(const m of moves){ c.move(m); best=Math.max(best, search(c,depth-1,alpha,beta)); c.undo(); alpha=Math.max(alpha,best); if(beta<=alpha) break; }
    return best;
  } else {
    let best=Infinity;
    for(const m of moves){ c.move(m); best=Math.min(best, search(c,depth-1,alpha,beta)); c.undo(); beta=Math.min(beta,best); if(beta<=alpha) break; }
    return best;
  }
}
function builtinBestMove(fen, elo){
  const info=eloInfo(elo);
  const c=new Chess(fen);
  const moves=c.moves({verbose:true});
  if(!moves.length) return null;
  // blunder?
  if(Math.random()<info.blunder){
    return moves[Math.floor(Math.random()*moves.length)];
  }
  let best=null, bestScore = c.turn()==='w'? -Infinity: Infinity;
  const scored=[];
  for(const m of moves){
    c.move(m);
    // Keep the JS fallback deliberately shallow: synchronous deep search can lock up phones.
    let s=search(c, 1, -Infinity, Infinity);
    // noise for human-like play
    if(info.noise) s += (Math.random()*2-1)*info.noise*10;
    c.undo();
    scored.push({m,s});
    if(c.turn()==='w'){ if(s>bestScore){bestScore=s;best=m;} } else { if(s<bestScore){bestScore=s;best=m;} }
  }
  scored.sort((a,b)=> c.turn()==='w'? b.s-a.s : a.s-b.s);
  // At alien levels, only best. At lower, sometimes 2nd/3rd best.
  if(elo<1800 && scored.length>1 && Math.random()<0.25) return scored[1].m;
  if(elo<1000 && scored.length>2 && Math.random()<0.2) return scored[2].m;
  return best;
}

/* ---------- Stockfish WASM ---------- */
let sf=null, sfReady=false, sfBuffer='';
function initStockfish(){
  const status=$('#engineStatus');
  if(typeof STOCKFISH==='undefined'){ engineKind='fallback'; status.textContent='● Built-in engine (offline)'; status.className='engine-status fallback'; return; }
  try{
    sf = STOCKFISH();
    sf.onmessage = e=>{
      const msg = typeof e==='string'? e : (e.data||'');
      handleEngineMsg(msg);
    };
    sf.onerror = ()=>{ engineKind='fallback'; status.textContent='● Built-in engine (Stockfish failed)'; status.className='engine-status fallback'; };
    sf.postMessage('uci');
    // timeout fallback
    setTimeout(()=>{ if(!sfReady){ engineKind='fallback'; status.textContent='● Built-in engine (Stockfish timeout)'; status.className='engine-status fallback'; } }, 6000);
  }catch(err){
    engineKind='fallback'; status.textContent='● Built-in engine'; status.className='engine-status fallback';
  }
}
function handleEngineMsg(msg){
  if(msg==='uciok'){
    sf.postMessage('setoption name Threads value 1');
    sf.postMessage('setoption name Hash value 32');
    sf.postMessage('setoption name MultiPV value 1');
    sf.postMessage('isready');
  } else if(msg==='readyok'){
    sfReady=true; engineKind = ($('#engineMode').value==='builtin')? 'fallback':'stockfish';
    const status=$('#engineStatus');
    if(engineKind==='stockfish'){ status.textContent='● Stockfish ready'; status.className='engine-status ready'; }
    else { status.textContent='● Built-in engine'; status.className='engine-status fallback'; }
    analyze();
  } else if(msg.startsWith('info depth')){
    parseInfo(msg);
  } else if(msg.startsWith('bestmove')){
    const bm=msg.split(' ')[1];
    analysis.bestMove=bm;
    analyzing=false;
    drawArrow(); updateEvalUI();
    if(pendingEngineMove && bm){
      pendingEngineMove=null;
      const from=bm.slice(0,2), to=bm.slice(2,4), promo=bm[4]||'q';
      const mv=chess.move({from,to,promotion:promo});
      if(mv){ lastMove=mv; onPositionChanged(mv); }
    }
  }
}
let pendingEngineMove=null;
function parseInfo(msg){
  // info depth 12 seldepth ... multipv 1 score cp 35 nodes ... pv e2e4 ...
  const parts=msg.split(' ');
  const get=(k)=>{ const i=parts.indexOf(k); return i>=0? parts[i+1]:null; };
  const depth=+get('depth')||0;
  const multipv=+get('multipv')||1;
  const nodes=+get('nodes')||0;
  const nps=+get('nps')||0;
  let cp=null, mate=null;
  const si=parts.indexOf('score');
  if(si>=0){ if(parts[si+1]==='cp') cp=+parts[si+2]; else if(parts[si+1]==='mate') mate=+parts[si+2]; }
  const pvi=parts.indexOf('pv');
  const pv = pvi>=0? parts.slice(pvi+1):[];
  if(cp!==null || mate!==null){
    // convert to white perspective
    const turn=chess.turn();
    let whiteCp = cp!==null? (turn==='w'? cp : -cp) : null;
    let whiteMate = mate!==null? (turn==='w'? mate : -mate) : null;
    // pv SAN
    let pvSan=[];
    try{
      const tmp=new Chess(chess.fen());
      for(const u of pv){ const m=tmp.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'}); if(m) pvSan.push(m.san); else break; }
    }catch(e){}
    const line={cp:whiteCp??0, mate:whiteMate, pv, pvSan, depth};
    analysis.lines[multipv-1]=line;
    analysis.lines=analysis.lines.filter(Boolean);
    analysis.depth=depth; analysis.nodes=nodes; analysis.nps=nps;
    if(multipv===1){ analysis.evalCp=whiteCp?? (whiteMate? (whiteMate>0?9999:-9999):0); analysis.bestMove=pv[0]||null; pushEval(analysis.evalCp); }
    updateEvalUI(); drawArrow();
  }
}
function analyze(){
  if(chess.game_over()) return;
  const mode=$('#engineMode').value;
  if(mode==='builtin' || engineKind!=='stockfish' || !sfReady){
    // builtin analysis (quick)
    const elo=currentElo();
    const bm=builtinBestMove(chess.fen(), elo);
    if(bm){
      analysis.bestMove=bm.from+bm.to+(bm.promotion||'');
      // eval via search depth 2
      const tmp=new Chess(chess.fen()); tmp.move(bm);
      const cp=evalBoard(tmp);
      analysis.evalCp=cp; analysis.lines=[{cp, mate:null, pv:[analysis.bestMove], pvSan:[bm.san], depth:eloInfo(elo).depth}];
      analysis.depth=eloInfo(elo).depth; pushEval(cp);
      updateEvalUI(); drawArrow();
    }
    return;
  }
  // Stockfish. Cancel any previous search before replacing its position.
  if(analyzing) { sf.postMessage('stop'); pendingEngineMove=null; }
  const elo=currentElo(); const info=eloInfo(elo);
  const think=+$('#thinkTime').value;
  sf.postMessage(`setoption name UCI_LimitStrength value ${elo<3500?'true':'false'}`);
  sf.postMessage(`setoption name UCI_Elo value ${elo}`);
  sf.postMessage(`setoption name Skill Level value ${info.skill}`);
  sf.postMessage(`setoption name MultiPV value 1`);
  sf.postMessage(`position fen ${chess.fen()}`);
  analyzing=true;
  // Use movetime for responsiveness; alien gets deeper via think time
  sf.postMessage(`go movetime ${think}`);
}
function enginePlay(){
  if(chess.game_over()) return;
  const mode=$('#engineMode').value;
  if(mode==='builtin' || engineKind!=='stockfish' || !sfReady){
    const bm=builtinBestMove(chess.fen(), currentElo());
    if(bm){ const mv=chess.move(bm); if(mv){ lastMove=mv; onPositionChanged(mv); } }
    return;
  }
  const elo=currentElo(); const info=eloInfo(elo);
  const think=+$('#thinkTime').value;
  pendingEngineMove=true;
  sf.postMessage(`setoption name UCI_LimitStrength value ${elo<3500?'true':'false'}`);
  sf.postMessage(`setoption name UCI_Elo value ${elo}`);
  sf.postMessage(`setoption name Skill Level value ${info.skill}`);
  sf.postMessage(`position fen ${chess.fen()}`);
  sf.postMessage(`go movetime ${think}`);
}

/* ---------- Controls ---------- */
function newGame(){
  chess.reset();
  selected=null; legalForSelected=[]; hintMove=null; viewPly=null; evalHistory=[]; analysis={lines:[],bestMove:null,evalCp:0,depth:0,nodes:0,nps:0};
  $('#boardOverlayMsg').classList.add('hidden');
  $('#fenInput').value=chess.fen();
  renderBoard(); analyze();
  if(isEngineTurn()) setTimeout(enginePlay,400);
  toast('New game — good luck!');
}
function loadFen(fen){
  try{
    const ok=chess.load(fen);
    if(ok===false) throw new Error('bad fen');
    selected=null; hintMove=null; evalHistory=[]; analysis.lines=[];
    $('#fenInput').value=chess.fen();
    renderBoard(); analyze();
    if(isEngineTurn()) setTimeout(enginePlay,400);
    toast('Position loaded');
  }catch(e){ toast('Invalid FEN'); }
}
function loadPgn(pgn){
  try{
    chess.reset();
    const ok=chess.load_pgn(pgn);
    if(ok===false) throw new Error('bad pgn');
    selected=null; hintMove=null; evalHistory=[];
    renderBoard(); analyze();
    toast('PGN loaded');
  }catch(e){ toast('Invalid PGN'); }
}

/* ---------- Elo UI ---------- */
function renderElo(){
  const elo=currentElo(); const info=eloInfo(elo);
  $('#eloBig').textContent=elo;
  $('#eloDesc').innerHTML=`<strong>${info.label}</strong> — ${info.desc}<br><span class="muted small">Skill Level ${info.skill}/20 • Depth ~${info.depth} • Blunder rate ${(info.blunder*100).toFixed(info.blunder<0.01?1:0)}%</span>`;
  $$('#eloPresets button').forEach(b=> b.classList.toggle('active', +b.dataset.elo===elo));
}
function initEloPresets(){
  const wrap=$('#eloPresets');
  ELO_PRESETS.forEach(e=>{
    const b=document.createElement('button'); b.textContent=PRESET_LABEL[e]; b.dataset.elo=e;
    b.onclick=()=>{ $('#eloSlider').value=e; renderElo(); };
    wrap.appendChild(b);
  });
}

/* ---------- Tabs ---------- */
function initTabs(){
  $$('.tab').forEach(t=> t.onclick=()=>{
    $$('.tab').forEach(x=>x.classList.remove('active')); t.classList.add('active');
    $$('.tab-pane').forEach(p=>p.classList.remove('active'));
    $('#tab-'+t.dataset.tab).classList.add('active');
  });
}

/* ---------- Board Editor ---------- */
let editorSelection='wP';
let editorPieces={}; // sq -> 'wP' etc
function initPalette(elId, onPick){
  const el=$(elId); el.innerHTML='';
  const pieces=['wP','wN','wB','wR','wQ','wK','bP','bN','bB','bR','bQ','bK','empty'];
  pieces.forEach(code=>{
    const b=document.createElement('button');
    if(code==='empty'){ b.textContent='⌫'; b.title='Eraser'; }
    else b.textContent = code[0]==='w'? GLYPH_W[code[1].toLowerCase()] : GLYPH[code[1].toLowerCase()];
    b.dataset.code=code;
    b.onclick=()=>{ $$('#'+elId.slice(1)+' button').forEach(x=>x.classList.remove('active')); b.classList.add('active'); onPick(code); };
    el.appendChild(b);
  });
  el.querySelector('button').classList.add('active');
}
function editorFen(){
  const rows=[];
  for(let r=8;r>=1;r--){
    let row='', empty=0;
    for(const f of 'abcdefgh'){
      const sq=f+r; const p=editorPieces[sq];
      if(!p){ empty++; } else { if(empty){row+=empty;empty=0;} row+= p[0]==='w'? p[1] : p[1].toLowerCase(); }
    }
    if(empty) row+=empty;
    rows.push(row||'8');
  }
  const turn=$('#editorTurn').value;
  // castling: detect king/rook on start squares
  let cast='';
  if(editorPieces['e1']==='wK'){ if(editorPieces['h1']==='wR') cast+='K'; if(editorPieces['a1']==='wR') cast+='Q'; }
  if(editorPieces['e8']==='bK'){ if(editorPieces['h8']==='bR') cast+='k'; if(editorPieces['a8']==='bR') cast+='q'; }
  if(!cast) cast='-';
  return `${rows.join('/')} ${turn} ${cast} - 0 1`;
}
function syncEditorFromChess(){
  editorPieces={};
  chess.board().forEach((row,r)=> row.forEach((p,f)=>{ if(p) editorPieces['abcdefgh'[f]+(8-r)] = p.color+p.type.toUpperCase(); }));
  $('#editorTurn').value=chess.turn();
}
function initEditor(){
  initPalette('#palette', code=> editorSelection=code);
  // editor board is the main board in edit mode? We use a separate mini handling: clicking board while editor tab active places pieces.
  // Simpler: editor uses its own overlay: when Setup tab active, board clicks place pieces.
  // We'll add a mode flag.
  $('#clearBoardBtn').onclick=()=>{ editorPieces={}; toast('Board cleared — pick pieces and click squares'); };
  $('#startPosBtn').onclick=()=>{ const c=new Chess(); editorPieces={}; c.board().forEach((row,r)=> row.forEach((p,f)=>{ if(p) editorPieces['abcdefgh'[f]+(8-r)] = p.color+p.type.toUpperCase(); })); $('#editorTurn').value='w'; toast('Start position in editor'); };
  $('#randomPosBtn').onclick=()=>{ editorPieces={}; const sqs=[]; for(const f of 'abcdefgh') for(let r=1;r<=8;r++) sqs.push(f+r); sqs.sort(()=>Math.random()-.5); const codes=['wP','wN','wB','wR','wQ','bP','bN','bB','bR','bQ']; codes.forEach((c,i)=> editorPieces[sqs[i]]=c); editorPieces['e1']='wK'; editorPieces['e8']='bK'; toast('Random position'); };
  $('#applyEditorBtn').onclick=()=>{ const fen=editorFen(); loadFen(fen); };
  // Patch board click for editor mode: if Setup tab active, intercept
  const origOnSquare = onSquareClick;
  // We'll handle via a flag checked in onSquareClick wrapper below (see board click listener replacement)
  // Instead, add a capture listener:
  $('#board').addEventListener('click', e=>{
    const setupActive = $('#tab-setup').classList.contains('active');
    if(!setupActive) return;
    const sq=e.target.closest('.sq')?.dataset.sq; if(!sq) return;
    e.stopPropagation();
    if(editorSelection==='empty') delete editorPieces[sq];
    else editorPieces[sq]=editorSelection;
    // preview on main board
    const fen=editorFen();
    try{ const tmp=new Chess(fen); chess=tmp; renderBoard(); }catch(err){}
    $('#fenInput').value=fen;
  }, true);
}

/* ---------- Openings presets ---------- */
const OPENINGS=[
  {name:'Start', fen:START_FEN},
  {name:'Italian', pgn:'1. e4 e5 2. Nf3 Nc6 3. Bc4'},
  {name:'Sicilian', pgn:'1. e4 c5'},
  {name:'French', pgn:'1. e4 e6'},
  {name:'Queen Gambit', pgn:'1. d4 d5 2. c4'},
  {name:'London', pgn:'1. d4 d5 2. Bf4'},
  {name:'K vs K Endgame', fen:'8/8/4k3/8/8/4K3/8/8 w - - 0 1'},
  {name:'Mate in 1', fen:'6k1/5Q2/6K1/8/8/8/8/8 w - - 0 1'},
  {name:'Brilliant Sacrifice', fen:'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'},
];
function initOpenings(){
  const wrap=$('#openingPresets');
  OPENINGS.forEach(o=>{
    const b=document.createElement('button'); b.textContent=o.name;
    b.onclick=()=>{ if(o.fen) loadFen(o.fen); else if(o.pgn) loadPgn(o.pgn); };
    wrap.appendChild(b);
  });
}

/* ---------- Image Import ---------- */
let imgCorners=[]; // [{x,y} normalized 0-1]
let imgPieces={}; // sq -> code
let imgSelection='wP';
let imgNatural={w:0,h:0};
let settingCorners=true;

function bilinear(u,v){
  const [tl,tr,br,bl]=imgCorners;
  if(!tl||!tr||!br||!bl) return null;
  return {
    x:(1-u)*(1-v)*tl.x + u*(1-v)*tr.x + (1-u)*v*bl.x + u*v*br.x,
    y:(1-u)*(1-v)*tl.y + u*(1-v)*tr.y + (1-u)*v*bl.y + u*v*br.y,
  };
}
function squarePolygon(file,rank){ // file 0-7 left->right, rank 0-7 top->bottom
  const u0=file/8, u1=(file+1)/8, v0=rank/8, v1=(rank+1)/8;
  return [bilinear(u0,v0),bilinear(u1,v0),bilinear(u1,v1),bilinear(u0,v1)];
}
function pointInPoly(pt, poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const xi=poly[i].x, yi=poly[i].y, xj=poly[j].x, yj=poly[j].y;
    const intersect=((yi>pt.y)!==(yj>pt.y)) && (pt.x < (xj-xi)*(pt.y-yi)/(yj-yi)+xi);
    if(intersect) inside=!inside;
  }
  return inside;
}
function squareAtPoint(pt){
  for(let r=0;r<8;r++) for(let f=0;f<8;f++){
    const poly=squarePolygon(f,r);
    if(poly.every(Boolean) && pointInPoly(pt,poly)){
      const file='abcdefgh'[f]; const rank=8-r;
      return file+rank;
    }
  }
  return null;
}
function drawGrid(){
  const svg=$('#gridOverlay'); svg.innerHTML='';
  const dots=$('#cornerDots'); dots.innerHTML='';
  imgCorners.forEach(p=>{
    const d=document.createElement('div'); d.className='corner-dot';
    d.style.left=(p.x*100)+'%'; d.style.top=(p.y*100)+'%'; dots.appendChild(d);
  });
  if(imgCorners.length<4) return;
  // grid lines
  for(let i=0;i<=8;i++){
    // vertical-ish line u=i/8
    let pts=[];
    for(let j=0;j<=8;j++){ const p=bilinear(i/8,j/8); if(p) pts.push(`${p.x*100},${p.y*100}`); }
    const pl=document.createElementNS('http://www.w3.org/2000/svg','polyline');
    pl.setAttribute('points',pts.join(' ')); pl.setAttribute('fill','none'); pl.setAttribute('stroke','rgba(0,212,166,.9)'); pl.setAttribute('stroke-width','.6');
    svg.appendChild(pl);
    pts=[];
    for(let j=0;j<=8;j++){ const p=bilinear(j/8,i/8); if(p) pts.push(`${p.x*100},${p.y*100}`); }
    const pl2=document.createElementNS('http://www.w3.org/2000/svg','polyline');
    pl2.setAttribute('points',pts.join(' ')); pl2.setAttribute('fill','none'); pl2.setAttribute('stroke','rgba(0,212,166,.9)'); pl2.setAttribute('stroke-width','.6');
    svg.appendChild(pl2);
  }
  // pieces
  Object.entries(imgPieces).forEach(([sq,code])=>{
    const f='abcdefgh'.indexOf(sq[0]); const r=8-+sq[1];
    const c=bilinear((f+.5)/8,(r+.5)/8); if(!c) return;
    const t=document.createElementNS('http://www.w3.org/2000/svg','text');
    t.setAttribute('x',c.x*100); t.setAttribute('y',c.y*100+3);
    t.setAttribute('text-anchor','middle'); t.setAttribute('font-size','7');
    t.setAttribute('fill', code[0]==='w'?'#fff':'#111');
    t.setAttribute('stroke', code[0]==='w'?'#000':'#fff'); t.setAttribute('stroke-width','.3');
    t.textContent = code[0]==='w'? GLYPH_W[code[1].toLowerCase()] : GLYPH[code[1].toLowerCase()];
    svg.appendChild(t);
  });
}
function imageFen(){
  const rows=[];
  for(let r=8;r>=1;r--){
    let row='',empty=0;
    for(const f of 'abcdefgh'){
      const p=imgPieces[f+r];
      if(!p) empty++; else { if(empty){row+=empty;empty=0;} row+= p[0]==='w'? p[1]:p[1].toLowerCase(); }
    }
    if(empty) row+=empty;
    rows.push(row||'8');
  }
  const turn=$('#imageTurn').value;
  let cast='';
  if(imgPieces['e1']==='wK'){ if(imgPieces['h1']==='wR') cast+='K'; if(imgPieces['a1']==='wR') cast+='Q'; }
  if(imgPieces['e8']==='bK'){ if(imgPieces['h8']==='bR') cast+='k'; if(imgPieces['a8']==='bR') cast+='q'; }
  if(!cast) cast='-';
  const fen=`${rows.join('/')} ${turn} ${cast} - 0 1`;
  $('#detectedFen').textContent='FEN: '+fen;
  return fen;
}
function handleImageFile(file){
  if(!file || !file.type.startsWith('image/')){ toast('Please drop an image'); return; }
  const url=URL.createObjectURL(file);
  const img=$('#sourceImage');
  img.onload=()=>{
    imgNatural={w:img.naturalWidth,h:img.naturalHeight};
    $('#imageEditor').classList.remove('hidden');
    imgCorners=[]; imgPieces={}; settingCorners=true;
    $('#imageHint').textContent='Click the image to mark Top-Left → Top-Right → Bottom-Right → Bottom-Left of the board.';
    drawGrid(); imageFen();
    toast('Image loaded — click 4 corners');
  };
  img.src=url;
}
function autoDetect(){
  if(imgCorners.length<4){ toast('Mark 4 corners first'); return; }
  const img=$('#sourceImage');
  const canvas=document.createElement('canvas');
  canvas.width=imgNatural.w; canvas.height=imgNatural.h;
  const ctx=canvas.getContext('2d'); ctx.drawImage(img,0,0);
  imgPieces={};
  for(let r=0;r<8;r++) for(let f=0;f<8;f++){
    const poly=squarePolygon(f,r);
    // sample center region
    const c=bilinear((f+.5)/8,(r+.5)/8);
    const cx=c.x*imgNatural.w, cy=c.y*imgNatural.h;
    const size=Math.min(imgNatural.w,imgNatural.h)/16; // half square approx
    const x0=Math.max(0,cx-size), y0=Math.max(0,cy-size), w=Math.min(size*2, imgNatural.w-x0), h=Math.min(size*2, imgNatural.h-y0);
    const data=ctx.getImageData(x0,y0,w,h).data;
    let sum=0, sum2=0, n=0, dark=0;
    for(let i=0;i<data.length;i+=16){ const lum=0.299*data[i]+0.587*data[i+1]+0.114*data[i+2]; sum+=lum; sum2+=lum*lum; n++; if(lum<70) dark++; }
    const mean=sum/n; const variance=sum2/n-mean*mean; const std=Math.sqrt(variance);
    const darkRatio=dark/n;
    // Heuristic: piece present if std high or darkRatio moderate
    if(std>28 || (darkRatio>0.08 && darkRatio<0.6)){
      // color guess: if mean is bright-ish and darkRatio low -> white piece on dark square etc. Use darkRatio: black pieces have more very dark pixels
      const isBlack = darkRatio>0.18;
      const color = isBlack? 'b':'w';
      // type guess by darkRatio area
      let type='P';
      if(darkRatio>0.38) type='Q';
      else if(darkRatio>0.28) type='R';
      else if(darkRatio>0.18) type='N';
      else if(darkRatio>0.12) type='B';
      // kings often near center back ranks — keep as K if on e1/e8 and large
      const sq='abcdefgh'[f]+(8-r);
      if((sq==='e1'||sq==='e8') && darkRatio>0.25) type='K';
      imgPieces[sq]=color+type;
    }
  }
  drawGrid(); imageFen();
  toast('Auto-detect done — fix any mistakes with the palette');
}
function initImage(){
  initPalette('#imagePalette', code=> imgSelection=code);
  const dz=$('#dropZone'), inp=$('#imageInput');
  dz.onclick=()=>inp.click();
  inp.onchange=()=>handleImageFile(inp.files[0]);
  ['dragover','dragenter'].forEach(ev=> dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('drag');}));
  ['dragleave','drop'].forEach(ev=> dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('drag');}));
  dz.addEventListener('drop',e=> handleImageFile(e.dataTransfer.files[0]));
  document.addEventListener('paste',e=>{
    const item=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));
    if(item) handleImageFile(item.getAsFile());
  });
  $('#imageStage').addEventListener('click', e=>{
    const rect=e.currentTarget.getBoundingClientRect();
    const pt={x:(e.clientX-rect.left)/rect.width, y:(e.clientY-rect.top)/rect.height};
    if(settingCorners){
      imgCorners.push(pt);
      if(imgCorners.length===4){ settingCorners=false; $('#imageHint').textContent='Board aligned! Pick a piece and click squares, or Auto-detect.'; toast('Board aligned — now place pieces'); }
      else $('#imageHint').textContent=`Corner ${imgCorners.length+1}/4 — keep clicking…`;
      drawGrid(); return;
    }
    const sq=squareAtPoint(pt);
    if(!sq) return;
    if(imgSelection==='empty') delete imgPieces[sq];
    else imgPieces[sq]=imgSelection;
    drawGrid(); imageFen();
  });
  $('#setCornersBtn').onclick=()=>{ imgCorners=[]; settingCorners=true; drawGrid(); $('#imageHint').textContent='Click 4 corners: TL → TR → BR → BL'; };
  $('#autoDetectBtn').onclick=autoDetect;
  $('#clearDetectBtn').onclick=()=>{ imgPieces={}; drawGrid(); imageFen(); };
  $('#loadFromImageBtn').onclick=()=>{ const fen=imageFen(); loadFen(fen); };
}

/* ---------- Wiring ---------- */
function init(){
  initEloPresets(); renderElo(); initTabs(); initEditor(); initOpenings(); initImage();
  syncEditorFromChess();
  $('#eloSlider').addEventListener('input', renderElo);
  $('#applyEloBtn').onclick=newGame;
  $('#newGameTop').onclick=newGame;
  $('#flipBtn').onclick=()=>{ orientation=orientation==='w'?'b':'w'; renderBoard(); };
  $('#undoBtn').onclick=()=>{ chess.undo(); if(playAs()!=='both'&&playAs()!=='engine'){ chess.undo(); } selected=null; hintMove=null; renderBoard(); analyze(); };
  $('#hintBtn').onclick=()=>{ if(analysis.bestMove){ hintMove={from:analysis.bestMove.slice(0,2),to:analysis.bestMove.slice(2,4)}; renderBoard(); toast('Hint: '+analysis.bestMove); } else toast('Engine still thinking…'); };
  $('#resignBtn').onclick=()=>{ $('#boardOverlayMsg').textContent='You resigned'; $('#boardOverlayMsg').classList.remove('hidden'); };
  $('#engineMoveBtn').onclick=()=>{ if(!chess.game_over()) enginePlay(); };
  $('#playAs').onchange=()=>{ renderBoard(); if(isEngineTurn()) setTimeout(enginePlay,400); };
  $('#engineMode').onchange=()=>{ if($('#engineMode').value==='builtin'){ engineKind='fallback'; $('#engineStatus').textContent='● Built-in engine'; $('#engineStatus').className='engine-status fallback'; } else if(sfReady){ engineKind='stockfish'; $('#engineStatus').textContent='● Stockfish ready'; $('#engineStatus').className='engine-status ready'; } analyze(); };
  $('#loadFenBtn').onclick=()=>loadFen($('#fenInput').value.trim());
  $('#copyFenBtn').onclick=()=>{ navigator.clipboard.writeText(chess.fen()); toast('FEN copied'); };
  $('#loadPgnBtn').onclick=()=>loadPgn($('#pgnInput').value.trim());
  const copyPgn=()=>{ const pgn=chess.pgn({newline_char:' '}); navigator.clipboard.writeText(pgn); toast('PGN copied'); };
  $('#copyPgnBtn').onclick=copyPgn; $('#copyPgnBtn2').onclick=copyPgn;
  $('#downloadPgnBtn').onclick=()=>{ const blob=new Blob([chess.pgn()],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='alien-chess.pgn'; a.click(); };
  $('#quickLoadBtn').onclick=()=>{
    const t=$('#quickPaste').value.trim(); if(!t) return;
    if(t.includes('1.')||t.includes('[Event')) loadPgn(t); else loadFen(t);
  };
  $('#goImageTab').onclick=()=>{ $$('.tab').find(t=>t.dataset.tab==='image')?.click(); };
  $('#helpBtn').onclick=()=>$('#helpModal').classList.remove('hidden');
  $('#closeHelp').onclick=()=>$('#helpModal').classList.add('hidden');
  $('#helpModal').addEventListener('click',e=>{ if(e.target.id==='helpModal') $('#helpModal').classList.add('hidden'); });
  $('#firstBtn').onclick=()=>toast('Use Undo to go back');
  $('#prevBtn').onclick=()=>{ chess.undo(); renderBoard(); analyze(); };
  $('#nextBtn').onclick=()=>toast('Live position — make a move');
  $('#lastBtn').onclick=()=>toast('Already at live position');
  renderBoard();
  initStockfish();
  // FEN/PGN can be passed by the extension popup or review-board helper.
  const incoming = new URLSearchParams(location.search).get('position');
  if (incoming) {
    setTimeout(() => {
      if (incoming.includes('1.') || incoming.includes('[Event')) loadPgn(incoming);
      else loadFen(incoming);
    }, 0);
  }
  // fallback analyze if stockfish slow
  setTimeout(()=>{ if(!sfReady) analyze(); }, 1500);
}
document.addEventListener('DOMContentLoaded', init);

// Installable mobile web app (PWA). Service workers require HTTPS or localhost.
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  const button = document.querySelector('#installAppBtn');
  if (button) button.classList.add('install-ready');
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  const button = document.querySelector('#installAppBtn');
  if (button) button.textContent = '✓ Installed';
});
document.addEventListener('DOMContentLoaded', () => {
  const button = document.querySelector('#installAppBtn');
  if (!button) return;
  button.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
    } else {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      toast(ios ? 'Install: tap Share, then “Add to Home Screen”.' : 'Install: open browser menu ⋮, then “Install app” or “Add to Home screen”.');
    }
  });
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
