// The link-cleaning rules. Used by every part of the extension and by the tests. No Chrome APIs here.

const Unquery = (() => {
  // Removed on every site. Anything starting with utm_ is removed too.
  const TRACKING = new Set([
    'fbclid', 'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'msclkid', 'twclid', 'ttclid', 'yclid',
    'igshid', 'igsh', 'si', 'mc_cid', 'mc_eid', '_hsenc', '_hsmi', '__hstc', '__hsfp', 'mkt_tok',
    'li_fat_id', 'ref_src',
  ]);
  // Removed on linkedin.com only: the names are too generic to remove elsewhere.
  const LINKEDIN_ONLY = new Set([
    'trk', 'trackingId', 'refId', 'rcm', 'lipi', 'licu', 'midToken', 'midSig', 'trkEmail', 'eid', 'otpToken',
  ]);
  const LINK = /https?:\/\/[^\s<>"']+/g;
  const TRAILING = /[.,;:!?)\]]+$/; // punctuation that ends a sentence, not a link

  const isLinkedIn = (host) => host === 'linkedin.com' || host.endsWith('.linkedin.com');

  function parse(url) {
    try {
      const u = new URL(url);
      return /^https?:$/.test(u.protocol) ? u : null;
    } catch {
      return null;
    }
  }

  function isShort(url) {
    return parse(url)?.hostname === 'lnkd.in';
  }

  // Unwraps LinkedIn redirect links and removes tracking parameters. Anything else comes back unchanged.
  function cleanUrl(url) {
    const u = parse(url);
    if (!u) return url;
    const linkedIn = isLinkedIn(u.hostname);

    if (linkedIn && /^\/(redir\/|safety\/go)/.test(u.pathname)) {
      const inner = u.searchParams.get('url');
      if (inner && parse(inner)) return cleanUrl(inner);
    }

    // Filter the raw query so the parameters that stay are not re-encoded.
    const all = u.search.slice(1).split('&').filter(Boolean);
    const kept = all.filter((part) => {
      let key = part.split('=')[0];
      try { key = decodeURIComponent(key); } catch {}
      return !(key.startsWith('utm_') || TRACKING.has(key) || (linkedIn && LINKEDIN_ONLY.has(key)));
    });
    if (kept.length === all.length) return url;
    u.search = kept.join('&');
    return u.href;
  }

  // Every link in a piece of text, without trailing punctuation.
  function links(text) {
    return (text.match(LINK) ?? []).map((l) => l.replace(TRAILING, ''));
  }

  // Cleans every link in the text. `expanded` maps lnkd.in links to their real destination.
  function cleanText(text, expanded = {}) {
    return text.replace(LINK, (match) => {
      const link = cleanUrl(match.replace(TRAILING, '')); // may unwrap a redirect to a lnkd.in link
      return cleanUrl(expanded[link] || link) + match.slice(match.replace(TRAILING, '').length);
    });
  }

  // The real destination, read from the "you are leaving LinkedIn" page that lnkd.in serves.
  function destination(html) {
    const href = html.match(/<a\b[^>]*external_url_click[^>]*>/)?.[0].match(/href="([^"]+)"/)?.[1];
    const url = href
      ?.replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
      .replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    return url && parse(url) ? url : null;
  }

  return { isShort, cleanUrl, links, cleanText, destination };
})();

if (typeof module !== 'undefined') module.exports = Unquery;
