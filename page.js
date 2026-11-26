// Runs inside LinkedIn's own page, because that is the only place that sees what LinkedIn
// itself copies. Cleans the link from "Copy link to post" before it reaches the clipboard.
{
  const write = navigator.clipboard.writeText.bind(navigator.clipboard);
  navigator.clipboard.writeText = (text) => write(typeof text === 'string' ? Unquery.cleanText(text) : text);
}
