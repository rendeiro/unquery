// Drives selftest.html. Loaded before page.js and content.js so it can record what they put on the clipboard.
const MEDIUM = 'https://medium.com/@elitamosauskas/top-5-lessons-learned-from-2-years-building-react-design-systems-c8cb7f5d81f3';
const MICROSOFT = 'https://learn.microsoft.com/api/credentials/share/en-us/corycalahan/DF7C6F80E7351FA3?sharingId';
const POST = 'https://www.linkedin.com/posts/catbrito_mcp-agenticcommerce-productmanagement-share-7531694791403966465-8VZn/';
const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ORIGINAL = {};

let written = null; // last text sent to the clipboard by script
let copied = null;  // text the copy handler put on the clipboard
const realWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
navigator.clipboard.writeText = async (text) => { written = text; return realWrite(text).catch(() => {}); };
document.addEventListener('copy', (e) => { copied = e.clipboardData.getData('text/plain'); });

// Waits up to 5 seconds for a value to become what is expected.
async function until(read, expected) {
  for (let i = 0; i < 25 && read() !== expected; i++) await wait(200);
  return read();
}

async function run() {
  const rows = [];
  const check = (name, got, expected) => rows.push({ name, got, expected, pass: got === expected });
  $('verdict').className = '';
  $('verdict').textContent = 'Running… (about 5 seconds)';
  for (const a of $('samples').children) { // put the sample links back, so "Run again" starts fresh
    ORIGINAL[a.id] ??= { href: a.getAttribute('href'), text: a.textContent };
    a.setAttribute('href', ORIGINAL[a.id].href);
    a.textContent = ORIGINAL[a.id].text;
  }
  document.body.append(document.createComment('rescan')); // nudges content.js to look at the page again

  check('lnkd.in/p/ link points to the full post link, no tracking', await until(() => $('post').href, POST), POST);
  check('lnkd.in link points to the real page', await until(() => $('short').href, MEDIUM), MEDIUM);
  check('…and its visible text shows the real link', $('short').textContent, MEDIUM);
  check('Redirect link unwrapped, tracking removed', await until(() => $('redir').href, 'https://example.com/a?id=1'), 'https://example.com/a?id=1');
  check('Short link inside a redirect link expanded', await until(() => $('wrapped').href, MICROSOFT), MICROSOFT);
  check('Safety link unwrapped, tracking removed', await until(() => $('safety').href, 'https://example.com/b'), 'https://example.com/b');
  check('Dead lnkd.in link left as it was', $('dead').href, 'https://lnkd.in/zzzzzzzz');
  check('Link inside LinkedIn left as it was', $('internal').href, 'https://www.linkedin.com/in/someone/?trk=feed');

  const sentence = `Read ${MICROSOFT} and https://example.com/x?v=1.`;
  written = copied = null;
  getSelection().selectAllChildren($('sentence'));
  document.execCommand('copy');
  getSelection().removeAllRanges();
  check('Copying text cleans the links in it', await until(() => written ?? copied, sentence), sentence);

  written = null;
  await navigator.clipboard.writeText('https://lnkd.in/p/eqW-7j2i');
  check('"Copy link to post" gives the full post link, no tracking', await until(() => written, POST), POST);

  const failed = rows.filter((r) => !r.pass).length;
  $('verdict').className = failed ? 'fail' : 'pass';
  $('verdict').textContent = failed ? `${failed} of ${rows.length} checks FAILED` : `All ${rows.length} checks passed. Unquery works.`;
  $('results').replaceChildren($('results').firstElementChild, ...rows.map((r) => {
    const tr = document.createElement('tr');
    const result = r.pass ? r.got : `got: ${r.got}\nexpected: ${r.expected}`;
    for (const text of [r.name, result, r.pass ? 'PASS' : 'FAIL']) tr.append(Object.assign(document.createElement('td'), { innerText: text }));
    tr.lastChild.className = r.pass ? 'pass' : 'fail';
    return tr;
  }));

  // Lets an automated run collect the results: selftest.html?report=http://127.0.0.1:<port>/
  const report = new URLSearchParams(location.search).get('report');
  if (/^http:\/\/127\.0\.0\.1:\d+\/$/.test(report ?? '')) fetch(report, { method: 'POST', mode: 'no-cors', body: JSON.stringify(rows) }).catch(() => {});
}

$('again').onclick = run;
addEventListener('load', run);

// "Clean any link": expands and cleans whatever is typed or pasted in.
$('any').oninput = async () => {
  const typed = $('any').value.trim();
  let link = Unquery.cleanUrl(typed);
  if (Unquery.isShort(link)) {
    $('anyOut').textContent = 'Looking up…';
    link = Unquery.cleanUrl((await chrome.runtime.sendMessage(link).catch(() => null)) || link);
  }
  if ($('any').value.trim() === typed) $('anyOut').textContent = typed && link;
};
