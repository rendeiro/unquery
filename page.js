// Runs inside LinkedIn's own page, because that is the only place that sees what LinkedIn
// itself copies. "Copy link to post" puts a lnkd.in/p/ link on the clipboard; this swaps it
// for the full post link without tracking. Expanding needs content.js, so it is asked by event.
{
  const write = navigator.clipboard.writeText.bind(navigator.clipboard);
  let count = 0;

  navigator.clipboard.writeText = async (text) => {
    if (typeof text !== 'string' || !Unquery.links(text).length) return write(text);
    const id = ++count;
    const clean = await new Promise((resolve) => {
      const done = (e) => {
        const reply = JSON.parse(e.detail);
        if (reply.id !== id) return;
        document.removeEventListener('unquery-cleaned', done);
        resolve(reply.text);
      };
      document.addEventListener('unquery-cleaned', done);
      setTimeout(() => resolve(Unquery.cleanText(text)), 4000); // content.js never answered
      document.dispatchEvent(new CustomEvent('unquery-clean', { detail: JSON.stringify({ id, text }) }));
    });
    return write(clean);
  };
}
