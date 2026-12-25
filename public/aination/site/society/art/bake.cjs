#!/usr/bin/env node
/* Saves the pictures of bake.html. The dev server has to run (node dev-server.js).   NODE_PATH=<dir with playwright> node site/society/art/bake.cjs [sheet.png] */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1000, height: 900 } }); p.on('pageerror', (e) => console.error(e.message)); p.on('console', (m) => console.log(m.text()));
  await p.goto('http://localhost:8765/site/society/art/bake.html'); await p.waitForFunction(() => window.__baked); const d = await p.evaluate(() => window.__baked);
  for (const k of ['folk', 'places']) { const f = path.join(__dirname, k + '.webp'); fs.writeFileSync(f, Buffer.from(d[k].split(',')[1], 'base64')); console.log(k, fs.statSync(f).size); }
  fs.writeFileSync(path.join(__dirname, 'atlas.js'), '/* Made by bake.cjs. Where everything is in folk.webp and places.webp. */\nwindow.SocietyArt = ' + JSON.stringify(d.atlas) + ';\n');
  if (process.argv[2]) await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close();
})();
