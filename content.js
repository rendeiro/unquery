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

  // page.js asks for help when LinkedIn itself copies a link ("Copy link to post" gives a lnkd.in/p/ link).
  document.addEventListener('unquery-clean', async (e) => {
    const { id, text } = JSON.parse(e.detail);
    await Promise.all(Unquery.links(text).map(Unquery.cleanUrl).filter(Unquery.isShort).map(expand));
    const clean = Unquery.cleanText(text, expanded);
    document.dispatchEvent(new CustomEvent('unquery-cleaned', { detail: JSON.stringify({ id, text: clean }) }));
    if (clean !== text) note('Unquery: copied clean link');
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
    const short = [...new Set(Unquery.links(text).map(Unquery.cleanUrl).filter(Unquery.isShort))];
    const clean = () => Unquery.cleanText(text, expanded);
    if (!short.length && clean() === text) return; // nothing to do: leave the copy alone

    e.clipboardData.setData('text/plain', clean());
    e.preventDefault();
    const report = () => {
      const failed = short.filter((link) => !expanded[link]).length;
      note(failed ? `Unquery: could not expand ${failed} lnkd.in link${failed > 1 ? 's' : ''}` : 'Unquery: copied clean link');
    };
    const unknown = short.filter((link) => !expanded[link]);
    if (!unknown.length) return report();
    // Not expanded yet: look them up now, then put the finished text on the clipboard.
    Promise.all(unknown.map((link) => { delete asked[link]; return expand(link); }))
      .then(() => navigator.clipboard.writeText(clean()))
      .then(report, () => note('Unquery: could not update the clipboard'));
  }, true);
}
