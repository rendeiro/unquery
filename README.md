# Unquery

A tiny Chrome extension that cleans the links you share on LinkedIn. It expands `lnkd.in` short links to the real address and removes tracking parameters (`utm_*`, `fbclid`, `gclid`, LinkedIn's `trk`, `rcm` and the like).

Paste `https://example.com/post?utm_source=x&id=7` into a LinkedIn post and you get `https://example.com/post?id=7`.

## Install

1. Clone or download this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder.

## Use

- **Paste into LinkedIn.** Posts, comments and messages. Every link in what you paste is cleaned, `lnkd.in` links are expanded, and LinkedIn redirect links (`linkedin.com/redir/...`, `linkedin.com/safety/go?url=...`) are unwrapped. A short note at the bottom of the page says what changed. If there is nothing to clean, the paste is left alone.
- **Copy link to post.** The link LinkedIn puts on your clipboard loses its `utm_source`, `utm_medium` and `rcm`.
- **Toolbar icon.** Click it on any site to copy the clean link for the current tab.

## Details

- Only known tracking parameters are removed. Parameters a page needs, like `youtube.com/watch?v=...`, stay. The list is at the top of `shared.js`.
- To expand a `lnkd.in` link, the extension fetches it without your cookies and reads the destination from LinkedIn's "you are leaving LinkedIn" page. If that fails or takes more than 3 seconds, the link is pasted as it was.
- LinkedIn shortens long links to `lnkd.in` again when a post is published. The extension cannot stop that, but the destination behind it is clean.
- It cannot read your clipboard. It sees text only at the moment you paste it into LinkedIn. Nothing is logged or stored.
- Permissions: LinkedIn pages (to clean pastes), `lnkd.in` (to expand short links), the current tab when you click the icon, and writing to the clipboard.

## Tests

```bash
node --test
```

## License

MIT
