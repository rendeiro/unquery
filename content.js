// Cleans links as they are pasted into LinkedIn: posts, comments, messages.
{
  let replaying = false;

  function note(text) {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;' +
      'background:#111;color:#fff;font:13px/1.4 system-ui,sans-serif;padding:8px 14px;border-radius:8px;pointer-events:none';
    document.documentElement.append(el);
    setTimeout(() => el.remove(), 2000);
  }

  // Hands the cleaned text to the editor as a normal paste. If the editor ignores that, types it in instead.
  function insert(target, text) {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    replaying = true;
    const ignored = target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true, composed: true }));
    replaying = false;
    if (ignored) document.execCommand('insertText', false, text);
  }

  document.addEventListener('paste', async (e) => {
    if (replaying) return;
    const target = e.composedPath()[0];
    const text = e.clipboardData?.getData('text/plain');
    if (!text || !(target.isContentEditable || target.matches?.('input, textarea'))) return;

    const short = [...new Set(Unquery.links(text).filter(Unquery.isShort))];
    if (!short.length && Unquery.cleanText(text) === text) return; // nothing to do: leave the paste alone

    e.preventDefault();
    e.stopImmediatePropagation();
    const expanded = {};
    await Promise.all(short.map(async (link) => {
      expanded[link] = await chrome.runtime.sendMessage(link).catch(() => null);
    }));
    insert(target, Unquery.cleanText(text, expanded));

    const cleaned = Unquery.links(text).filter((link) => Unquery.cleanUrl(expanded[link] || link) !== link).length;
    const failed = short.filter((link) => !expanded[link]).length;
    const parts = [];
    if (cleaned) parts.push(`cleaned ${cleaned} link${cleaned > 1 ? 's' : ''}`);
    if (failed) parts.push(`could not expand ${failed} lnkd.in link${failed > 1 ? 's' : ''}`);
    note('Unquery: ' + parts.join(', '));
  }, true);
}
