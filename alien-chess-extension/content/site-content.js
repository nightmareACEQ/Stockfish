(()=>{
  const adapters=globalThis.AlienAdapters, model=globalThis.AlienBoardModel, hostname=location.hostname.toLowerCase();
  const adapter=Object.values(adapters).find(a=>a.matches(hostname));
  const tracker=new model.PositionTracker(globalThis.Chess);
  let lastSignature='',lastSnapshot=null,timer=0,resizeObserver=null;
  function publish(snapshot,force=false){const signature=JSON.stringify({ok:snapshot.ok,fen:snapshot.fen,diagnostic:snapshot.diagnostic,orientation:snapshot.orientation,source:snapshot.source});if(!force&&signature===lastSignature)return;lastSignature=signature;lastSnapshot=snapshot;try{chrome.runtime.sendMessage({type:'ALIEN_POSITION_UPDATE',snapshot:{...snapshot,url:location.href,title:document.title,site:adapter?.label||hostname,updatedAt:Date.now()}}).catch(()=>{});}catch(_){} }
  function scan(){if(!adapter){publish({ok:false,diagnostic:'This website has no ALIEN CHESS adapter.'});return lastSnapshot;}const board=adapters.common.findElement(adapter.selectors);const observation=adapters.common.observeBoard(board,adapter.label);if(!observation.ok){publish({ok:false,...observation});return lastSnapshot;}const result=tracker.update(observation);if(!result.ok){publish({ok:false,boardFound:true,site:adapter.label,orientation:observation.orientation,diagnostic:result.reason});return lastSnapshot;}publish({ok:true,site:adapter.label,fen:result.fen,placement:observation.placement,directFen:observation.directFen||null,orientation:observation.orientation,pieceCount:observation.pieceCount,rect:observation.rect,source:result.source,confidence:result.confidence,move:result.move,warning:result.warning,turn:result.fen.split(/\s+/)[1],sequence:tracker.sequence});return lastSnapshot;}
  function schedule(){clearTimeout(timer);timer=setTimeout(scan,100);}
  chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{if(message?.type==='ALIEN_GET_POSITION'){sendResponse(scan()||{ok:false,diagnostic:'Position scan has not started.'});return false;}if(message?.type==='ALIEN_RESCAN'){sendResponse(scan()||{ok:false,diagnostic:'Position scan has not started.'});return false;}});
  const observer=new MutationObserver(schedule);observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','fen','data-fen','data-square','data-piece','position','data-position','aria-label']});
  window.addEventListener('resize',schedule,{passive:true});window.addEventListener('popstate',schedule);window.addEventListener('hashchange',schedule);
  scan();setInterval(scan,1200);
})();
