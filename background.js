importScripts('shared.js');

// Finds where a lnkd.in link really goes. Fetched without cookies, so LinkedIn does not see who asked.
async function expand(url) {
  const res = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(3000) });
  if (!Unquery.isShort(res.url)) return res.url; // it redirected straight to the destination
  return Unquery.destination(await res.text());
}

// The content script sends a lnkd.in link and gets back the destination, or null if it can't be found.
chrome.runtime.onMessage.addListener((url, _sender, reply) => {
  if (!Unquery.isShort(url)) return;
  expand(url).then(reply, () => reply(null));
  return true;
});
