// Clicking the toolbar icon copies the clean link for the current tab.
(async () => {
  const status = document.getElementById('status');
  const link = document.getElementById('link');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!/^https?:/.test(tab?.url ?? '')) {
    status.textContent = 'No link to copy on this tab';
    return;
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
