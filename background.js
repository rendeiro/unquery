importScripts('shared.js');

// Finds where a lnkd.in link really goes. Fetched without cookies, so LinkedIn does not see who asked.
async function expand(url) {
  const res = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(3000) });
  if (!Unquery.isShort(res.url)) { // it redirected straight to the destination, e.g. a LinkedIn post
    res.body?.cancel();
    return /linkedin\.com\/(authwall|login|uas|checkpoint)/.test(res.url) ? null : res.url;
  }
  return Unquery.destination(await res.text());
}

// The content script sends a lnkd.in link and gets back the destination, or null if it can't be found.
// It also reports how many links it swapped on a page, shown as a number on the icon.
chrome.runtime.onMessage.addListener((url, sender, reply) => {
  if (url?.badge) return void chrome.action.setBadgeText({ tabId: sender.tab.id, text: url.badge });
  if (!Unquery.isShort(url)) return;
  expand(url).then(reply, () => reply(null));
  return true;
});
