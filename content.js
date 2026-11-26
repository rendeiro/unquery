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

  // Points a link at its real destination. Links that stay inside LinkedIn are left alone.
  async function fix(a) {
    const href = a.href;
    if (Unquery.isShort(href)) await expand(href);
    const clean = Unquery.cleanUrl(expanded[href] || href);
    if (clean === href || a.href !== href || /(^|\.)linkedin\.com$/.test(new URL(clean).hostname)) return;
    a.href = clean;
    const label = a.childNodes.length === 1 && a.firstChild.nodeType === Node.TEXT_NODE && a.firstChild;
    if (label && label.data.trim() === href) label.data = clean; // the visible lnkd.in text becomes the full link
  }

  let queued = false;
  function scan() {
    queued = false;
    document.querySelectorAll('a[href*="lnkd.in/"], a[href*="/redir/"], a[href*="/safety/go"]').forEach(fix);
  }
  new MutationObserver(() => {
    if (!queued) queued = setTimeout(scan, 300);
  }).observe(document.documentElement, { childList: true, subtree: true });
  scan();

  document.addEventListener('copy', (e) => {
    const box = document.activeElement?.matches?.('input, textarea') && document.activeElement;
    const text = box ? box.value.slice(box.selectionStart, box.selectionEnd) : String(getSelection());
    const short = [...new Set(Unquery.links(text).filter(Unquery.isShort))];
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
