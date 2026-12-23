// Run before pushing: node check.js （失敗條件見 failure-conditions.md）
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const units = JSON.parse(fs.readFileSync('data/syllabus-litlab.json', 'utf8'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const file = path.join(__dirname, req.url === '/' ? 'index.html' : path.normalize(req.url));
  fs.readFile(file, (error, body) => {
    res.writeHead(error ? 404 : 200, { 'content-type': `${types[path.extname(file)] || 'text/plain'}; charset=utf-8` });
    res.end(body);
  });
});

(async () => {
  await new Promise((done) => server.listen(0, done));
  const browser = await chromium.launch();
  try {
    for (const width of [320, 390, 768, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      // 先用「減少動態」檢查版面，最後再開動畫捲一遍。
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`http://localhost:${server.address().port}/`);
      await page.waitForSelector('body[data-ready]');
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
      const r = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        split: [...document.querySelectorAll('.w')].filter((w) => w.getClientRects().length > 1).map((w) => w.textContent),
        orphan: [...document.querySelectorAll('.w')].filter((w) => /^[，。？！：、；）」』》]/.test(w.textContent)).map((w) => w.textContent),
        shown: [...document.querySelectorAll('#syllabus > li')].filter((li) => li.checkVisibility({ opacityProperty: true })).length,
        stacked: [...document.querySelectorAll('#syllabus > li')].every((li) => li.querySelector('img').getBoundingClientRect().bottom <= li.querySelector('.box').getBoundingClientRect().top),
        sides: [...document.querySelectorAll('#syllabus > li')].map((li) => (li.querySelector('img').offsetLeft > li.querySelector('.box').offsetLeft ? '右' : '左')).join(''),
        noAlt: [...document.images].filter((i) => !i.alt).length,
        hidden: document.querySelectorAll('dialog, details').length,
        moving: document.getAnimations().length,
      }));
      assert(r.overflow <= 0, `${width}px：要左右滑（多出 ${r.overflow}px）`);
      assert.deepStrictEqual(r.split, [], `${width}px：詞被拆行`);
      assert.deepStrictEqual(r.orphan, [], `${width}px：標點在詞首`);
      assert.strictEqual(r.shown, units.length, `${width}px：課表沒有全部顯示`);
      assert.strictEqual(r.hidden, 0, '不用彈窗或收合，內容直接看得到');
      assert.strictEqual(r.moving, 0, '開啟「減少動態」時不可有動畫');
      assert.strictEqual(r.noAlt, 0, '圖片缺替代文字');
      if (width < 640) assert(r.stacked, `${width}px：手機要圖在上、字在下`);
      else assert.strictEqual(r.sides, '右左右左右左右左右', `${width}px：圖文要左右交錯`);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.reload();
      await page.waitForSelector('body[data-ready]');
      for (const item of await page.locator('.reveal').all()) {
        await item.evaluate((n) => n.scrollIntoView({ block: 'center' }));
        await page.waitForFunction((n) => !n.classList.contains('wait'), await item.elementHandle());
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px：動畫造成左右滑`);
      await page.close();
    }
    console.log('OK');
  } finally {
    await browser.close();
    server.close();
  }
})().catch((error) => { console.error(error.message); process.exit(1); });
