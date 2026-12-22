// Renders tools/og.html to docs/og.jpg (1200x630) for link previews.
// The title line comes from docs/src/data/resume.json, so a title change only needs a re-render.
// JPEG keeps the file well under WhatsApp's ~300 KB preview limit.
const { chromium } = require('playwright');
const path = require('path');
const resume = require('../docs/src/data/resume.json');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(__dirname, 'og.html'));
  await page.evaluate((t) => { document.querySelector('.t').textContent = t.split(' | ').join(' · '); }, resume.basics.title);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(__dirname, '..', 'docs', 'og.jpg'), type: 'jpeg', quality: 85 });
  await browser.close();
})();
