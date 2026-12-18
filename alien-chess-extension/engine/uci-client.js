(() => {
  const get=(parts,key)=>{const i=parts.indexOf(key);return i>=0?parts[i+1]:null;};
  function parseUciInfo(line,turn='w'){
    if(!line.startsWith('info '))return null;
    const p=line.trim().split(/\s+/),depth=Number(get(p,'depth'))||0,multipv=Number(get(p,'multipv'))||1,nodes=Number(get(p,'nodes'))||0,nps=Number(get(p,'nps'))||0,seldepth=Number(get(p,'seldepth'))||0;
    let cp=null,mate=null;const si=p.indexOf('score');if(si>=0){if(p[si+1]==='cp')cp=Number(p[si+2]);if(p[si+1]==='mate')mate=Number(p[si+2]);}
    const pvIndex=p.indexOf('pv'),pv=pvIndex>=0?p.slice(pvIndex+1):[];
    return {depth,seldepth,multipv,nodes,nps,cp:cp===null?null:(turn==='w'?cp:-cp),mate:mate===null?null:(turn==='w'?mate:-mate),pv,lowerbound:p.includes('lowerbound'),upperbound:p.includes('upperbound')};
  }
  class UciClient{
    constructor(callbacks={}){this.callbacks=callbacks;this.worker=null;this.ready=false;this.dead=false;this.generation=0;this.turn='w';this.restartCount=0;this.searching=false;this.pendingSearch=null;this.startTimer=null;this._start();}
    _emit(name,data){this.callbacks[name]?.(data);}
    _start(){this.dead=false;this.ready=false;try{this.worker=new Worker(chrome.runtime.getURL('engine/stockfish-19-lite-single.js'));this.worker.onmessage=e=>this._message(typeof e.data==='string'?e.data:String(e.data));this.worker.onerror=e=>{this._emit('error',{message:e.message||'Stockfish worker failed.'});this._restart();};this.worker.postMessage('uci');this._emit('status',{status:'loading'});this.startTimer=setTimeout(()=>{if(!this.ready)this._restart();},15000);}catch(error){this._emit('error',{message:error.message||String(error)});}}
    _message(line){if(!line)return;if(line==='uciok'){this.worker.postMessage('setoption name Threads value 1');this.worker.postMessage('setoption name Hash value 64');this.worker.postMessage('isready');return;}if(line==='readyok'){clearTimeout(this.startTimer);this.startTimer=null;this.ready=true;this._emit('status',{status:'ready'});return;}
      const info=parseUciInfo(line,this.turn);if(info){if(this.searching&&!this.pendingSearch)this._emit('info',{...info,generation:this.generation});return;}
      if(line.startsWith('bestmove')){const p=line.split(/\s+/);this.searching=false;if(this.pendingSearch){const next=this.pendingSearch;this.pendingSearch=null;this._startSearch(next);return;}this._emit('bestmove',{move:p[1]==='(none)'?null:p[1],ponder:p[3]||null,generation:this.generation});}
    }
    analyze(fen,config={}){if(!this.ready||!this.worker)return false;const request={fen,config,generation:++this.generation,turn:fen.split(/\s+/)[1]||'w'};if(this.searching){this.pendingSearch=request;this.worker.postMessage('stop');}else this._startSearch(request);this._emit('status',{status:'thinking'});return request.generation;}
    _startSearch(request){if(!this.ready||!this.worker)return;this.searching=true;this.turn=request.turn;this.generation=request.generation;const {fen,config}=request;this.worker.postMessage('ucinewgame');this.worker.postMessage(`setoption name MultiPV value ${Math.max(1,Math.min(5,Number(config.multipv)||3))}`);const elo=Number(config.elo)||4000,skill=Math.max(0,Math.min(20,Math.round((elo-300)/185)));this.worker.postMessage(`setoption name Skill Level value ${skill}`);const limit=elo>=1320&&elo<=3190;this.worker.postMessage(`setoption name UCI_LimitStrength value ${limit?'true':'false'}`);if(limit)this.worker.postMessage(`setoption name UCI_Elo value ${Math.max(1320,Math.min(3190,elo))}`);this.worker.postMessage(`position fen ${fen}`);const depth=Math.max(1,Math.min(40,Number(config.depth)||16)),time=Math.max(250,Math.min(30000,(Number(config.time)||3)*1000));this.worker.postMessage(`go depth ${depth} movetime ${time}`);}
    stop(){this.pendingSearch=null;if(this.worker&&this.ready&&this.searching)this.worker.postMessage('stop');}
    restart(){this.restartCount=0;this._terminate();this._start();}
    _restart(){if(this.restartCount>=2){this.dead=true;this._emit('status',{status:'error'});return;}this.restartCount++;this._terminate();setTimeout(()=>this._start(),350);}
    _terminate(){clearTimeout(this.startTimer);this.startTimer=null;if(this.worker){this.worker.onmessage=null;this.worker.onerror=null;this.worker.terminate();this.worker=null;}this.ready=false;this.searching=false;this.pendingSearch=null;}
    destroy(){this.dead=true;this.stop();this._terminate();}
  }
  globalThis.AlienUci={UciClient,parseUciInfo};
})();
