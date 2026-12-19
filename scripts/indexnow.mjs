#!/usr/bin/env node
// Tells IndexNow (Bing, Yandex, Seznam, Naver, ...) which URLs exist or changed, so new
// and renamed pages get recrawled within days instead of whenever Bing gets to them.
// Bing's index also feeds ChatGPT search, Copilot and DuckDuckGo.
//
// Usage:
//   node scripts/indexnow.mjs                 # every URL in the live sitemap
//   node scripts/indexnow.mjs /content /about # only these paths
//
// The key must match public/<key>.txt, which is served at the site root.

const SITE = process.env.INDEXNOW_SITE || 'https://www.mfrashad.com';
const KEY = '9232525a45d7915d236ddb600bb09ba0';

async function sitemapUrls() {
    const index = await (await fetch(`${SITE}/sitemap-index.xml`)).text();
    // sitemap-extra.xml lists the server-rendered pages @astrojs/sitemap leaves out.
    const maps = [...[...index.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]), `${SITE}/sitemap-extra.xml`];
    const urls = [];
    for (const map of maps) {
        const xml = await (await fetch(map)).text();
        urls.push(...[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]));
    }
    return urls;
}

const paths = process.argv.slice(2);
const urlList = paths.length ? paths.map((p) => new URL(p, SITE).toString()) : await sitemapUrls();
if (!urlList.length) {
    console.error('No URLs to submit');
    process.exit(1);
}

const { host } = new URL(SITE);
const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urlList.slice(0, 10000) }),
});

// 200 = accepted, 202 = accepted and the key is still being validated.
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} URLs`);
if (res.status >= 300) {
    console.error(await res.text());
    process.exit(1);
}
