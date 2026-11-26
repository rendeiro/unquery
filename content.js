// Makes every link you copy on LinkedIn the real, clean one.
// 1. Links on the page are swapped for their destination as they appear, so right-click
//    "Copy link address" (which no script can intercept) already copies the clean link.
// 2. Copied text (Cmd+C on a selection) has its links cleaned on the way to the clipboard.
{
  const expanded = {}; // lnkd.in link -> real destination, once known
  const asked = {};

  function expand(link) {
    return asked[link] ??= chrome.runtime.sendMessage(link).catch(() => null).then((dest) => {
      if (dest) expanded[link] = dest;
    });
  }

  function note(text) {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;' +
      'background:#111;color:#fff;font:13px/1.4 system-ui,sans-serif;padding:8px 14px;border-radius:8px;pointer-events:none';
    document.documentElement.append(el);
    setTimeout(() => el.remove(), 2000);
  }

  const seen = new WeakSet();
  const stats = { found: 0, swapped: 0, failed: 0 }; // shown in the toolbar popup and on the icon

  // Points a short or redirect link at its real destination. LinkedIn's ordinary links are left alone.
  async function fix(a) {
    const href = a.href;
    let clean = Unquery.cleanUrl(href); // unwraps LinkedIn redirects, which may hold a lnkd.in link
    const counted = seen.has(a);
    if (!counted && (Unquery.isShort(clean) || clean !== href)) { seen.add(a); stats.found++; }
    if (Unquery.isShort(clean)) {
      await expand(clean);
      if (!expanded[clean] && !counted) stats.failed++;
      clean = Unquery.cleanUrl(expanded[clean] || clean);
    }
    const page = (url) => new URL(url).origin + new URL(url).pathname;
    if (clean === href || a.href !== href || page(clean) === page(href)) return; // only tracking differs: LinkedIn's own link
    a.href = clean;
    const label = a.childNodes.length === 1 && a.firstChild.nodeType === Node.TEXT_NODE && a.firstChild;
    if (label && label.data.trim() === href) label.data = clean; // the visible lnkd.in text becomes the full link
    stats.swapped++;
    chrome.runtime.sendMessage({ badge: String(stats.swapped) }).catch(() => {});
  }

  // The toolbar popup asks how this page is doing.
  chrome.runtime.onMessage.addListener((msg, _sender, reply) => { if (msg === 'stats') reply(stats); });

  // Puts text on the clipboard, trying the modern way first and the old way if Chrome refuses.
  function put(text) {
    return navigator.clipboard.writeText(text).catch(() => {
      const box = document.createElement('textarea');
      const active = document.activeElement;
      box.value = text;
      box.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.append(box);
      box.select();
      const ok = document.execCommand('copy');
      box.remove();
      active?.focus?.();
      if (!ok) throw new Error('copy refused');
    });
  }

  const shortIn = (text) => [...new Set(Unquery.links(text).map(Unquery.cleanUrl).filter(Unquery.isShort))];

  // Looks up any lnkd.in links in the text, then replaces the clipboard with the clean version.
  async function replace(text) {
    const short = shortIn(text);
    await Promise.all(short.map((link) => { if (!expanded[link]) delete asked[link]; return expand(link); }));
    const clean = Unquery.cleanText(text, expanded);
    const failed = short.filter((link) => !expanded[link]).length;
    if (clean !== text) await put(clean).catch(() => { throw note('Unquery: could not update the clipboard'); });
    note(failed ? `Unquery: could not expand ${failed} lnkd.in link${failed > 1 ? 's' : ''}` : 'Unquery: copied clean link');
  }

  // page.js reports what LinkedIn itself copied ("Copy link to post" gives a lnkd.in/p/ link).
  document.addEventListener('unquery-copied', (e) => {
    const text = e.detail;
    if (typeof text !== 'string' || (!shortIn(text).length && Unquery.cleanText(text) === text)) return;
    replace(text).catch(() => {});
  });

  let queued = false;
  function scan() {
    queued = false;
    document.querySelectorAll('a[href*="lnkd"], a[href*="/redir/"], a[href*="/safety/go"]').forEach(fix);
  }
  new MutationObserver(() => {
    if (!queued) queued = setTimeout(scan, 300);
  }).observe(document.documentElement, { childList: true, subtree: true });
  scan();

  document.addEventListener('copy', (e) => {
    const box = document.activeElement?.matches?.('input, textarea') && document.activeElement;
    const text = box ? box.value.slice(box.selectionStart, box.selectionEnd) : String(getSelection());
    const short = shortIn(text);
    const clean = Unquery.cleanText(text, expanded);
    if (!short.length && clean === text) return; // nothing to do: leave the copy alone

    e.clipboardData.setData('text/plain', clean); // what is known right now goes on the clipboard at once
    e.preventDefault();
    if (short.some((link) => !expanded[link])) replace(text).catch(() => {}); // the rest follows after the lookup
    else note('Unquery: copied clean link');
  }, true);
}
