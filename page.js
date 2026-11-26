// Runs inside LinkedIn's own page, because that is the only place that sees what LinkedIn
// itself copies ("Copy link to post" puts a lnkd.in/p/ link on the clipboard).
// It never changes or delays LinkedIn's copy. It only tells content.js what was copied,
// and content.js then replaces the clipboard with the full, clean link.
{
  const tell = (text) => {
    try {
      if (typeof text === 'string') document.dispatchEvent(new CustomEvent('unquery-copied', { detail: text }));
    } catch {}
  };
  const clipboard = navigator.clipboard;
  const writeText = clipboard.writeText.bind(clipboard);
  const write = clipboard.write.bind(clipboard);

  clipboard.writeText = (text) => {
    tell(text);
    return writeText(text);
  };
  clipboard.write = (items) => {
    try {
      items?.[0]?.getType('text/plain').then((blob) => blob.text()).then(tell, () => {});
    } catch {}
    return write(items);
  };
}
