// Clicking the toolbar icon copies the clean link for the current tab.
(async () => {
  const status = document.getElementById('status');
  const link = document.getElementById('link');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!/^https?:/.test(tab?.url ?? '')) {
    status.textContent = 'No link to copy on this tab';
    return;
  }
  if (new URL(tab.url).hostname === 'www.linkedin.com') {
    const page = document.getElementById('page');
    const stats = await chrome.tabs.sendMessage(tab.id, 'stats').catch(() => null);
    page.textContent = !stats ? 'Not running on this page yet. Reload the page.'
      : `Running on this page. Outside links found: ${stats.found}, swapped for the real link: ${stats.swapped}, could not expand: ${stats.failed}.`;
  }
  const clean = Unquery.cleanUrl(tab.url);
  link.textContent = clean;
  try {
    await navigator.clipboard.writeText(clean);
    status.textContent = clean === tab.url ? 'Copied (nothing to remove)' : 'Copied clean link';
  } catch {
    status.textContent = 'Could not copy. Select the link below:';
  }
})();
