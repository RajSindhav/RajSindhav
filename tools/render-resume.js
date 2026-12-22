// Renders tools/resume.html, filled from docs/src/data/resume.json, to docs/resume.pdf (A4, 2 pages)
// and to docs/resume-1.jpg and resume-2.jpg, the page images in the site's preview window.
// Run after editing resume.json or the template: npm run resume
const { chromium } = require('playwright');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const root = path.join(__dirname, '..');
const jsonPath = path.join(root, 'docs', 'src', 'data', 'resume.json');
const pdfPath = path.join(root, 'docs', 'resume.pdf');
// Page images for the site's preview window (browsers on phones cannot show a PDF inside a page).
const previewPaths = [1, 2].map((n) => path.join(root, 'docs', `resume-${n}.jpg`));
// Records which inputs the committed files were built from, and each output file's checksum.
const stampPath = path.join(__dirname, 'resume.stamp');
const resume = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
// Line endings are normalised so a Windows checkout (CRLF) gives the same hash as CI (LF).
const text = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
function inputsHash() {
  return sha(JSON.stringify(resume) + '\0' + text(path.join(__dirname, 'resume.html')) + '\0' + text(__filename));
}

async function renderResume(browser) {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.goto('file://' + path.join(__dirname, 'resume.html'));
  // Load every font before laying out: the page split is measured during render(), and measuring
  // while fonts are still loading uses the machine's fallback font, which differs between machines.
  await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
  const fontsLoadedFirst = await page.evaluate(() => [...document.fonts].every((f) => f.status === 'loaded'));
  await page.evaluate((r) => window.render(r), resume);
  await page.evaluate(() => document.fonts.ready);
  const fontsOk = await page.evaluate(() =>
    ['400 10pt Inter', '700 10pt Inter', '800 10pt Inter', '500 10pt "JetBrains Mono"'].every((f) => document.fonts.check(f))
    && [...document.fonts].every((f) => f.status !== 'error')) && fontsLoadedFirst;
  const overflowPx = await page.$$eval('.page', (ps) => ps.map((p) => Math.max(0, p.scrollHeight - p.clientHeight)));
  const overflow = overflowPx.map((px) => px > 1);
  // For failure messages: how tall each column's content is against the space it has.
  const layout = await page.$$eval('.page', (ps) => ps.map((p, i) => `page ${i + 1}: ` + [...p.querySelectorAll('.main,.side')]
    .map((c) => `${c.className} ${c.scrollHeight}/${c.clientHeight}px, ${c.querySelectorAll('.co').length} companies`).join('; ')).join(' | '));
  return { page, overflow, overflowPx, layout, fontsOk };
}

module.exports = { renderResume, inputsHash, sha, pdfPath, previewPaths, stampPath };

if (require.main === module) {
  (async () => {
    const browser = await chromium.launch();
    const { page, overflow, fontsOk } = await renderResume(browser);
    if (!fontsOk) {
      console.error('Fonts did not load: run npm ci first. docs/resume.pdf was not changed.');
      process.exitCode = 1;
    } else if (overflow.some(Boolean)) {
      console.error('Content does not fit on two pages (page ' + overflow.map((o, i) => (o ? i + 1 : null)).filter(Boolean).join(', ') +
        ' overflows). Shorten text in resume.json. docs/resume.pdf was not changed.');
      process.exitCode = 1;
    } else {
      await page.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
      const pages = page.locator('.page');
      for (let i = 0; i < previewPaths.length; i++) {
        await pages.nth(i).screenshot({ path: previewPaths[i], type: 'jpeg', quality: 72 });
      }
      const outputs = [pdfPath, ...previewPaths].map((f) => `${path.basename(f)} ${sha(fs.readFileSync(f))}`);
      fs.writeFileSync(stampPath, [`inputs ${inputsHash()}`, ...outputs].join('\n') + '\n');
      console.log('docs/resume.pdf and its preview images written');
    }
    await browser.close();
  })();
}
