const keyFor=id=>`alien-position-${id}`;
const dashboardUrl=chrome.runtime.getURL('workspace/index.html');
async function sendToWorkspaces(sourceTabId,message){try{const tabs=await chrome.tabs.query({});for(const tab of tabs){if(tab.id&&tab.url?.startsWith(dashboardUrl)){const sid=Number(new URL(tab.url).searchParams.get('sourceTabId'));if(!sourceTabId||sid===sourceTabId)chrome.tabs.sendMessage(tab.id,message).catch(()=>{});}}}catch(_){}}
chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(message?.type==='ALIEN_POSITION_UPDATE'&&sender.tab?.id){const tabId=sender.tab.id;const snapshot={...message.snapshot,tabId};chrome.storage.session.set({[keyFor(tabId)]:snapshot}).then(()=>{sendToWorkspaces(tabId,{type:'ALIEN_POSITION_UPDATE',snapshot});sendResponse({ok:true});}).catch(error=>sendResponse({ok:false,error:error?.message||'Could not store position.'}));return true;}
  if(message?.type==='ALIEN_OPEN_WORKSPACE'){
    (async()=>{try{const tabId=Number(message.sourceTabId);if(!Number.isInteger(tabId)){sendResponse({ok:false,error:'No source tab selected.'});return;}const tab=await chrome.tabs.get(tabId);let snapshot=null,screenshot=null;try{snapshot=await chrome.tabs.sendMessage(tabId,{type:'ALIEN_GET_POSITION'});}catch(_){}try{screenshot=await chrome.tabs.captureVisibleTab(tab.windowId,{format:'jpeg',quality:76});}catch(_){}await chrome.storage.session.set({'alien-active-source-tab-id':tabId,[`alien-window-${tabId}`]:tab.windowId,...(snapshot?{[keyFor(tabId)]:{...snapshot,tabId}}:{}),...(screenshot?{[`alien-capture-${tabId}`]:screenshot}:{})});try{await chrome.sidePanel.setOptions({tabId,path:'workspace/index.html',enabled:true});await chrome.sidePanel.open({tabId});}catch(_){}sendResponse({ok:true,sourceTabId:tabId});}catch(error){sendResponse({ok:false,error:error?.message||'Could not initialize ALIEN CHESS.'});}})();return true;
  }
  if(message?.type==='ALIEN_GET_SOURCE_STATE'){
    (async()=>{const tabId=Number(message.sourceTabId);const stored=await chrome.storage.session.get(keyFor(tabId));let snapshot=stored[keyFor(tabId)]||null;try{const fresh=await chrome.tabs.sendMessage(tabId,{type:'ALIEN_GET_POSITION'});if(fresh){snapshot={...fresh,tabId};await chrome.storage.session.set({[keyFor(tabId)]:snapshot});}}catch(_){}sendResponse({snapshot});})();return true;
  }
  if(message?.type==='ALIEN_RESCAN_SOURCE'){
    (async()=>{try{const snapshot=await chrome.tabs.sendMessage(Number(message.sourceTabId),{type:'ALIEN_RESCAN'});sendResponse({snapshot});}catch(error){sendResponse({error:error?.message||'Could not reach the source page. Reload it and try again.'});}})();return true;
  }
  if(message?.type==='ALIEN_WORKSPACE_CLOSE')return false;
});
chrome.tabs.onRemoved.addListener(async tabId=>{const active=await chrome.storage.session.get('alien-active-source-tab-id');const keys=[keyFor(tabId),`alien-capture-${tabId}`,`alien-window-${tabId}`];if(Number(active['alien-active-source-tab-id'])===tabId)keys.push('alien-active-source-tab-id');await chrome.storage.session.remove(keys);});
chrome.tabs.onUpdated.addListener((tabId,change,tab)=>{if(change.status==='loading'&&tab.url&&!tab.url.startsWith(dashboardUrl))sendToWorkspaces(tabId,{type:'ALIEN_SOURCE_NAVIGATING',url:tab.url});});
