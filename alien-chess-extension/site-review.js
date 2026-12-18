// Review-only helper: no move automation and no overlays on live-play routes.
function isReviewRoute() {
  const p = location.pathname.toLowerCase();
  return /analysis|review|study|game-review/.test(p);
}
function validFen(value) {
  return typeof value === 'string' && /^[rnbqkpRNBQKP1-8/]+\s+[wb]\s+/.test(value.trim()) && value.trim().split(/\s+/).length >= 4;
}
function findFen() {
  for (const el of document.querySelectorAll('[fen],[data-fen]')) {
    const value = el.getAttribute('fen') || el.getAttribute('data-fen');
    if (validFen(value)) return value.trim();
  }
  for (const el of document.querySelectorAll('wc-chess-board,chess-board')) {
    for (const value of [el.fen, el.getAttribute('fen'), el.getAttribute('position'), el.getAttribute('data-fen')]) {
      if (validFen(value)) return String(value).trim();
    }
  }
  // Lichess board DOM: square-xy plus piece color/type classes.
  const board = document.querySelector('cg-board');
  if (board) {
    const grid = Array.from({length:8},()=>Array(8).fill(''));
    const map = {pawn:'p',knight:'n',bishop:'b',rook:'r',queen:'q',king:'k'};
    for (const piece of board.querySelectorAll('.piece')) {
      const square = [...piece.classList].find(x=>/^square-[1-8][1-8]$/.test(x));
      const color = piece.classList.contains('white')?'w':piece.classList.contains('black')?'b':null;
      const type = [...piece.classList].map(x=>map[x]).find(Boolean);
      if (!square || !color || !type) continue;
      const file=Number(square.at(-2))-1, rank=Number(square.at(-1))-1;
      grid[7-rank][file] = color==='w' ? type.toUpperCase() : type;
    }
    const placement=grid.map(row=>{let out='',empty=0;for(const cell of row){if(!cell)empty++;else{if(empty)out+=empty;out+=cell;empty=0}}if(empty)out+=empty;return out}).join('/');
    const side=document.querySelector('.turn-white')?'w':document.querySelector('.turn-black')?'b':'w';
    return `${placement} ${side} - - 0 1`;
  }
  return null;
}
chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
  if(message?.type!=='ALIEN_GET_REVIEW_FEN') return;
  if(!isReviewRoute()) { sendResponse({message:'For fair play, position import is enabled on analysis/review pages, not live games.'}); return; }
  const fen=findFen();
  sendResponse(fen?{fen}:{message:'Could not read the board position. Copy its FEN and paste it into ALIEN CHESS.'});
});
