const appUrl = chrome.runtime.getURL('app/index.html');
const msg = document.getElementById('message');
function launch(text='') {
  const value = text.trim();
  const query = value ? `?position=${encodeURIComponent(value)}` : '';
  chrome.tabs.create({url: appUrl + query});
  window.close();
}
document.getElementById('analyze').addEventListener('click', () => {
  const value = document.getElementById('position').value.trim();
  if (value && !value.includes('/') && !value.includes('1.')) {
    msg.textContent = 'That doesn’t look like FEN or PGN. Paste a full position or game.';
    return;
  }
  launch(value);
});
document.getElementById('current').addEventListener('click', async () => {
  msg.textContent = 'Checking this tab…';
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  if (!tab?.id) { msg.textContent='Could not access this tab.'; return; }
  try {
    const result = await chrome.tabs.sendMessage(tab.id, {type:'ALIEN_GET_REVIEW_FEN'});
    if (result?.fen) launch(result.fen);
    else msg.textContent = result?.message || 'Open a Chess.com or Lichess analysis/review board first.';
  } catch (_) {
    msg.textContent = 'Position import works on Chess.com/Lichess review pages. Paste FEN above on other pages.';
  }
});
