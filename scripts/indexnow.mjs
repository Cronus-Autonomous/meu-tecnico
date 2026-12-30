// IndexNow: run only after the canonical production deployment is live.
const origin = 'https://meu-tecnico.vercel.app';
const key = '8aaeb211ce22d709de453def1a29bb78';
const keyLocation = origin + '/' + key + '.txt';
const args = process.argv.slice(2);

async function getText(url) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(url + ': HTTP ' + response.status);
  return response.text();
}

async function main() {
  if (!args.length || (args.includes('--all') && args.length !== 1)) {
    throw new Error('Usage: node scripts/indexnow.mjs --all OR node scripts/indexnow.mjs /changed-page/ ...');
  }
  if ((await getText(keyLocation)).trim() !== key) throw new Error('Production key does not match');
  const rawUrls = args[0] === '--all'
    ? [...(await getText(origin + '/sitemap.xml')).matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(match => match[1].trim().replaceAll('&amp;', '&'))
    : args;
  const urls = [...new Set(rawUrls.map(raw => {
    const url = new URL(raw, origin);
    if (url.origin !== origin || url.hash || url.username || url.password) {
      throw new Error('Invalid production URL: ' + raw);
    }
    return url.href;
  }))];
  if (!urls.length || urls.length > 10000) throw new Error('Invalid number of URLs: ' + urls.length);
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(origin).hostname, key, keyLocation, urlList: urls }),
    signal: AbortSignal.timeout(30000)
  });
  if (![200, 202].includes(response.status)) throw new Error('IndexNow HTTP ' + response.status);
  console.log('IndexNow HTTP ' + response.status + ' — ' + urls.length + ' URLs submitted (not an indexing guarantee).');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
