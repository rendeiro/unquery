# Unquery

A tiny Chrome extension that cleans the links you copy on LinkedIn. It expands `lnkd.in` short links to the real address and removes tracking parameters (`utm_*`, `fbclid`, `gclid`, LinkedIn's `trk`, `rcm` and the like).

Copy `https://lnkd.in/dNUJ-fuE` from a post and you paste the full `https://medium.com/...` link, anywhere.

## Install

1. Clone or download this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder.

## Use

- **Copy a link on LinkedIn.** Right-click a link and choose "Copy link address", or select text and copy it. `lnkd.in` links are expanded, LinkedIn redirect links (`linkedin.com/redir/...`, `linkedin.com/safety/go?url=...`) are unwrapped, and tracking is removed. Paste it wherever you like.
- **Links on the page.** `lnkd.in` links in posts are swapped for the real address as they appear, so you see where they go and a click skips LinkedIn's "leaving LinkedIn" page.
- **Copy link to post.** The link LinkedIn puts on your clipboard loses its `utm_source`, `utm_medium` and `rcm`.
- **Toolbar icon.** Click it on any site to copy the clean link for the current tab. On LinkedIn it also says whether Unquery is running on the page and how many links it swapped; the same number shows on the icon.

## Details

- Only known tracking parameters are removed. Parameters a page needs, like `youtube.com/watch?v=...`, stay. The list is at the top of `shared.js`.
- To expand a `lnkd.in` link, the extension fetches it without your cookies and reads the destination from LinkedIn's "you are leaving LinkedIn" page. If that fails or takes more than 3 seconds, the link is left as it was.
- LinkedIn shortens long links to `lnkd.in` again when a post is published. The extension cannot stop that, but the destination behind it is clean.
- It works on linkedin.com in Chrome. A `lnkd.in` link copied in another app is not seen.
- It cannot read your clipboard. It sees text only at the moment you copy it on LinkedIn. Nothing is logged or stored.
- Permissions: LinkedIn pages (to clean what you copy), `lnkd.in` (to expand short links), the current tab when you click the icon, and writing to the clipboard.

## Tests

Click the icon, then **Open the test page**. It runs the extension's own code against real `lnkd.in` and tracked links and shows pass or fail for each check. It also has sample links to copy by hand and a box that cleans any link you paste in.

The link rules alone can be tested without Chrome:

```bash
node --test
```

## License

MIT
