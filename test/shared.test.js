// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const { isShort, cleanUrl, links, cleanText } = require('../shared.js');

test('removes tracking parameters and keeps the rest', () => {
  assert.equal(cleanUrl('https://example.com/post?utm_source=x&id=7&fbclid=abc#top'), 'https://example.com/post?id=7#top');
  assert.equal(cleanUrl('https://example.com/post?utm_source=x&utm_medium=y'), 'https://example.com/post');
  assert.equal(cleanUrl('https://youtu.be/abc123?si=XYZ&t=42'), 'https://youtu.be/abc123?t=42');
});

test('leaves links with nothing to remove exactly as they were', () => {
  for (const url of [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://example.com',
    'https://example.com/search?q=a+b%20c&trk=x',
    'not a link',
    'mailto:someone@example.com?utm_source=x',
  ]) assert.equal(cleanUrl(url), url);
});

test('does not re-encode the parameters it keeps', () => {
  assert.equal(cleanUrl('https://example.com/?q=a+b%20c&utm_campaign=z'), 'https://example.com/?q=a+b%20c');
});

test('removes LinkedIn tracking on linkedin.com only', () => {
  assert.equal(
    cleanUrl('https://www.linkedin.com/posts/someone_topic-activity-123-abcd?utm_source=share&utm_medium=member_desktop&rcm=ACoAA'),
    'https://www.linkedin.com/posts/someone_topic-activity-123-abcd',
  );
  assert.equal(cleanUrl('https://www.linkedin.com/in/someone/?trk=feed&lipi=x'), 'https://www.linkedin.com/in/someone/');
  assert.equal(cleanUrl('https://www.linkedin.com/jobs/view/1?currentJobId=1&refId=x'), 'https://www.linkedin.com/jobs/view/1?currentJobId=1');
});

test('unwraps LinkedIn redirect links, then cleans the destination', () => {
  const target = encodeURIComponent('https://example.com/a?id=1&utm_source=li');
  assert.equal(cleanUrl(`https://www.linkedin.com/redir/redirect?url=${target}&urlhash=abc&trk=x`), 'https://example.com/a?id=1');
  assert.equal(cleanUrl(`https://www.linkedin.com/safety/go?url=${target}&trk=x`), 'https://example.com/a?id=1');
  const bad = 'https://www.linkedin.com/safety/go?url=javascript%3Aalert(1)';
  assert.equal(cleanUrl(bad), bad);
});

test('recognises lnkd.in links', () => {
  assert.equal(isShort('https://lnkd.in/dNUJ-fuE'), true);
  assert.equal(isShort('https://example.com/lnkd.in/x'), false);
  assert.equal(isShort('lnkd.in'), false);
});

test('cleans every link inside text and keeps the punctuation', () => {
  const text = 'Read https://a.com/x?utm_source=li, then (https://b.com/y?v=1&gclid=2). Done.';
  assert.deepEqual(links(text), ['https://a.com/x?utm_source=li', 'https://b.com/y?v=1&gclid=2']);
  assert.equal(cleanText(text), 'Read https://a.com/x, then (https://b.com/y?v=1). Done.');
  assert.equal(cleanText('No links here.'), 'No links here.');
});

test('swaps in expanded lnkd.in links and cleans them', () => {
  const text = 'See https://lnkd.in/abc and https://lnkd.in/zzz.';
  const expanded = { 'https://lnkd.in/abc': 'https://example.com/p?utm_source=linkedin&id=3', 'https://lnkd.in/zzz': null };
  assert.equal(cleanText(text, expanded), 'See https://example.com/p?id=3 and https://lnkd.in/zzz.');
});

test('expands a lnkd.in link hidden inside a LinkedIn redirect', () => {
  const wrapped = 'https://www.linkedin.com/redir/redirect?url=' + encodeURIComponent('https://lnkd.in/abc') + '&urlhash=x';
  assert.equal(cleanUrl(wrapped), 'https://lnkd.in/abc');
  assert.equal(cleanText(`Go ${wrapped}.`, { 'https://lnkd.in/abc': 'https://example.com/p?utm_source=li' }), 'Go https://example.com/p.');
});
