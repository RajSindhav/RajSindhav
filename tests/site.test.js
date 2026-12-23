// Checks that docs/index.html, docs/src/data/resume.json and README.md agree,
// that links resolve, and that the page renders cleanly on phone and desktop.
// Run: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { renderResume, inputsHash, sha, pdfPath, previewPaths, stampPath } = require('../tools/render-resume.js');

const root = path.join(__dirname, '..');
const docs = path.join(root, 'docs');
const resume = JSON.parse(fs.readFileSync(path.join(docs, 'src/data/resume.json'), 'utf8'));
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
const pageUrl = 'file://' + path.join(docs, 'index.html');
const SITE = 'https://rajsindhav.github.io/RajSindhav/';

// "April 2023 - Present" -> "Apr 2023 – Present", as the page writes dates.
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const pageDate = (s) => MONTHS.reduce((t, m) => t.replace(new RegExp(m, 'g'), m.slice(0, 3)), s).replace(' - ', ' – ');
// Compare text ignoring case, whitespace, and "-" vs "," separators.
const norm = (s) => s.toLowerCase().replace(/[\s,\-–]+/g, ' ').trim();

let browser, page, text;
const errors = [];
const failed = [];

before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => { if (r.url().startsWith('file:')) failed.push(r.url()); });
  // Keep the run offline and deterministic: the only remote requests are fonts.
  await page.route(/^https?:/, (r) => r.abort());
  await page.goto(pageUrl);
  text = norm(await page.innerText('body'));
});
after(() => browser && browser.close());

const has = (s) => text.includes(norm(s));

test('basics match resume.json', async () => {
  assert.equal(await page.innerText('.title'), resume.basics.title);
  assert.match(await page.title(), new RegExp(resume.basics.title.replace(/[|]/g, '\\|')));
  const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')));
  assert.ok(hrefs.includes('mailto:' + resume.basics.email), 'email link');
  for (const link of resume.basics.links) {
    if (link === SITE) assert.equal(await page.getAttribute('link[rel=canonical]', 'href'), SITE);
    else assert.ok(hrefs.includes(link), `missing link ${link}`);
  }
});

test('every role, company and date in resume.json is on the page', () => {
  for (const job of resume.experience) {
    assert.ok(has(job.company), `company ${job.company}`);
    assert.ok(has(job.role), `role ${job.role}`);
    assert.ok(has(pageDate(job.dates)), `dates ${job.dates} (${job.role})`);
  }
});

test('stat counters match resume.json', async () => {
  const n = await page.$$eval('[data-n]', (els) => els.map((e) => [e.nextElementSibling.textContent, +e.dataset.n]));
  const stat = Object.fromEntries(n);
  assert.equal(stat['Roles held'], resume.experience.length);
  assert.equal(stat['Projects'], resume.projects.length);
  assert.equal(new Set(resume.experience.map((j) => j.company)).size,
    (await page.$$('#experience article')).length, 'one card per company');
});

test('company links in resume.json are on the page', async () => {
  for (const j of resume.experience.filter((x) => x.url)) {
    const card = page.locator('#experience article', { has: page.locator('h3', { hasText: j.company }) });
    assert.equal(await card.locator(`a.pl[href="${j.url}"]`).count(), 1, `${j.company} link`);
  }
});

test('the phone number is not published anywhere', async () => {
  // Removed on purpose: only email, LinkedIn and GitHub are public contact routes.
  // The PDF is checked through its layout; the up-to-date test ties the committed PDF to it.
  const { page: pdfPage } = await renderResume(browser);
  const pdfText = await pdfPage.evaluate(() => [...document.querySelectorAll('.page')].map((p) => p.outerHTML).join(''));
  await pdfPage.close();
  const files = { 'index.html': fs.readFileSync(path.join(docs, 'index.html'), 'utf8'), 'README.md': readme,
    'resume.json': JSON.stringify(resume), 'resume.pdf': pdfText };
  for (const [name, body] of Object.entries(files)) {
    assert.ok(!/tel:|9825253982|\+91[\s-]?\d{5}/.test(body), `phone number in ${name}`);
  }
  assert.equal(resume.basics.phone, undefined, 'phone in resume.json');
});

test('every project and its tags are on the page', async () => {
  const cards = await page.$$eval('#projects article', (as) => as.map((a) => ({
    desc: a.querySelector('.pb p').textContent,
    tags: [...a.querySelectorAll('.pt span')].map((s) => s.textContent),
    url: a.querySelector('a.pl')?.getAttribute('href'),
    status: a.querySelector('.ps')?.textContent,
  })));
  assert.equal(cards.length, resume.projects.length);
  for (const p of resume.projects) {
    const card = cards.find((c) => norm(c.desc).includes(norm(p.description)));
    assert.ok(card, `project ${p.name}`);
    assert.deepEqual(card.tags, p.tags, `tags for ${p.name}`);
    // resume.json lists outside links; a link to a page on this site (a case study) is checked separately.
    assert.equal(/^https?:/.test(card.url || '') ? card.url : undefined, p.url, `link for ${p.name}`);
    assert.equal(card.status, p.status, `status for ${p.name}`);
  }
});

test('every skill group and skill is on the page', async () => {
  const groups = await page.$$eval('#skills .grp', (gs) => gs.map((g) => ({
    label: g.querySelector('small').textContent,
    chips: [...g.querySelectorAll('.chips span')].map((s) => s.textContent),
  })));
  assert.deepEqual(groups, resume.skills.map((g) => ({
    label: g.group.toUpperCase().replace(' & ', ' AND '),
    chips: g.skills,
  })));
});

test('education and certifications are on the page', () => {
  for (const e of resume.education) {
    assert.ok(has(e.degree), `degree ${e.degree}`);
    assert.ok(has(`${e.institution}, ${pageDate(e.dates)}`), `school ${e.institution} ${e.dates}`);
  }
  for (const c of resume.certifications) assert.ok(has(c.replace(/\s*\(.*\)$/, '')), `cert ${c}`);
});

test('README matches resume.json', () => {
  assert.ok(readme.includes(`**${resume.basics.title}**`), 'title');
  assert.ok(readme.includes(resume.basics.email), 'email');
  assert.ok(readme.includes(SITE), 'site link');
  for (const [, target] of readme.matchAll(/\]\((?!https?:|mailto:)([^)]+)\)/g)) {
    assert.ok(fs.existsSync(path.join(root, target)), `README link ${target}`);
  }
});

test('search data: structured profile and sitemap match resume.json', async () => {
  const blocks = await page.$$eval('script[type="application/ld+json"]', (els) => els.map((e) => e.textContent));
  assert.equal(blocks.length, 1, 'one JSON-LD block');
  const ld = JSON.parse(blocks[0]);
  assert.equal(ld['@type'], 'Person');
  assert.equal(ld.name, resume.basics.name);
  assert.equal(ld.url, SITE);
  assert.equal(ld.email, 'mailto:' + resume.basics.email);
  for (const l of resume.basics.links.filter((l) => l !== SITE)) assert.ok(ld.sameAs.includes(l), 'sameAs has ' + l);
  const works = [].concat(ld.worksFor);
  const current = [...new Set(resume.experience.filter((e) => /Present$/.test(e.dates)).map((e) => e.company))];
  assert.deepEqual(works.map((o) => o.name).sort(), current.sort(), 'worksFor lists every current employer');
  assert.equal(works.find((o) => o.url).url, resume.experience.find((e) => e.url).url);
  assert.ok(resume.basics.location.startsWith(ld.address.addressLocality), 'address matches location');
  assert.equal(ld.alumniOf.name, resume.education[0].institution);
  assert.ok(resume.certifications.some((c) => c.startsWith('ISTQB Foundation Level')) && /ISTQB.*Foundation Level/.test(ld.hasCredential.name));
  const sitemap = fs.readFileSync(path.join(docs, 'sitemap.xml'), 'utf8');
  for (const loc of sitemap.match(/<loc>[^<]+<\/loc>/g).map((m) => m.slice(5, -6))) {
    assert.ok(loc.startsWith(SITE), loc + ' is under the site');
    assert.ok(fs.existsSync(path.join(docs, loc.slice(SITE.length) || 'index.html')), loc + ' exists in docs/');
  }
});

test('case study page: linked, readable on a phone, nothing private', async () => {
  const file = 'local-ai-testing.html';
  assert.ok(await page.$(`a[href="${file}"]`), 'linked from the projects section');
  const html = fs.readFileSync(path.join(docs, file), 'utf8');
  assert.ok(html.includes(`<link rel="canonical" href="${SITE}${file}">`), 'canonical URL');
  assert.ok(fs.readFileSync(path.join(docs, 'sitemap.xml'), 'utf8').includes(SITE + file), 'in the sitemap');
  for (const bad of [/jansetu/i, /LAPTOP-/i, /\\Users\\/i, /127\.0\.0\.1/, /\+91/, /sindhav-group/i]) assert.doesNotMatch(html, bad);
  const p = await browser.newPage({ viewport: { width: 375, height: 740 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:/, (r) => r.abort());
  await p.goto('file://' + path.join(docs, file));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375, 'no sideways scroll on a phone');
  for (const href of await p.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')))) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    assert.ok(fs.existsSync(path.join(docs, href.replace(/^\.\//, '').split('#')[0] || 'index.html')), `link ${href}`);
  }
  assert.deepEqual(errs, []);
  await p.close();
});

test('résumé counter: counts preview, download and open on the live site only', async () => {
  const COUNTER = 'https://resume-counter.rajsindhav77.workers.dev/hit?k=';
  const ctx = await browser.newContext({ acceptDownloads: true });
  const hits = [];
  // Serve the live site's address from docs/, record counter calls, block everything else.
  await ctx.route(/^https?:/, (r) => {
    const u = new URL(r.request().url());
    if (r.request().url().startsWith(COUNTER)) { hits.push(u.searchParams.get('k')); return r.fulfill({ status: 204 }); }
    if (u.hostname === 'rajsindhav.github.io' && u.pathname.startsWith('/RajSindhav/')) {
      const f = path.join(docs, decodeURIComponent(u.pathname.slice('/RajSindhav/'.length)) || 'index.html');
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ path: f });
    }
    return r.abort();
  });
  const p = await ctx.newPage();
  await p.goto(SITE);
  await p.click('#cv');
  await p.click('#cvd a[download]');
  const [tab] = await Promise.all([ctx.waitForEvent('page'), p.click('#cvd .cvb a[href="resume.pdf"] >> nth=0')]);
  await tab.close();
  await p.keyboard.press('Escape');
  await p.click('#cv', { modifiers: ['Control'] }).catch(() => {});
  await p.click('#cv', { button: 'middle' });
  await p.waitForTimeout(300);
  assert.deepEqual(hits, ['preview', 'download', 'open', 'open', 'open']);

  // Opened from a file (as in every other test), nothing is sent.
  hits.length = 0;
  const local = await ctx.newPage();
  await local.goto(pageUrl);
  await local.click('#cv');
  await local.waitForTimeout(300);
  assert.deepEqual(hits, []);
  await ctx.close();
});

test('the test count on the page matches this file', async () => {
  const count = (fs.readFileSync(__filename, 'utf8').match(/^test\(/gm) || []).length;
  assert.equal(Number(await page.textContent('#test-count')), count);
  assert.ok(readme.includes(`[${count} automated checks]`), 'README states the same count');
});

test('404 page links back to the site and is not indexed', async () => {
  const html = fs.readFileSync(path.join(docs, '404.html'), 'utf8');
  assert.match(html, /<meta name="robots" content="noindex">/);
  const base = new URL(SITE).pathname;
  const hrefs = [...html.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(hrefs.includes(base), 'links to ' + base);
  for (const h of hrefs) assert.ok(fs.existsSync(path.join(docs, h.slice(base.length) || 'index.html')), h + ' exists in docs/');
  const p = await browser.newPage({ viewport: { width: 375, height: 700 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:/, (r) => r.abort());
  await p.goto('file://' + path.join(docs, '404.html'));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375, 'no sideways scroll on a phone');
  assert.deepEqual(errs, []);
  await p.close();
});

test('in-page links and local files resolve', async () => {
  const anchors = await page.$$eval('a[href^="#"]', (as) => as.map((a) => a.getAttribute('href')));
  for (const a of anchors) assert.ok(await page.$(a), `anchor ${a}`);
  const og = await page.getAttribute('meta[property="og:image"]', 'content');
  assert.ok(og.startsWith(SITE), 'og:image is on the site');
  const ogFile = path.join(docs, og.slice(SITE.length).split('?')[0]);
  assert.ok(fs.existsSync(ogFile), `og:image file ${og}`);
  assert.ok(fs.statSync(ogFile).size < 300 * 1024, 'og:image under 300 KB (WhatsApp limit)');
  for (const h of await page.$$eval('a[target=_blank]', (as) => as.map((a) => [a.href, a.rel]))) {
    if (h[0].startsWith('file:')) assert.ok(fs.existsSync(new URL(h[0])), `new-tab link to a missing file ${h[0]}`);
    else assert.match(h[0], /^https:\/\//, `external link ${h[0]}`);
    assert.match(h[1], /noopener/, `rel on ${h[0]}`);
  }
});

test('no script errors or failed local requests', () => {
  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
});

test('phone layout: no sideways scroll, menu opens and closes', async () => {
  const p = await browser.newPage({ viewport: { width: 375, height: 800 } });
  await p.route(/^https?:/, (r) => r.abort());
  await p.goto(pageUrl);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375);
  assert.ok(!(await p.isVisible('#sections')), 'links hidden until menu opens');
  await p.click('.menu');
  assert.ok(await p.isVisible('#sections'));
  assert.equal(await p.getAttribute('.menu', 'aria-expanded'), 'true');
  await p.keyboard.press('Escape');
  assert.ok(!(await p.isVisible('#sections')));
  await p.close();
});

test('content is visible without JavaScript', async () => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.route(/^https?:/, (r) => r.abort());
  await p.goto(pageUrl);
  assert.ok(await p.isVisible('#contact h2'));
  assert.ok(await p.isVisible('#sections a[href="#about"]'));
  await ctx.close();
});

test('printed copy keeps contact details', async () => {
  const p = await browser.newPage();
  await p.route(/^https?:/, (r) => r.abort());
  await p.goto(pageUrl);
  await p.emulateMedia({ media: 'print' });
  assert.ok(await p.isVisible('#contact a[href^="mailto:"]'), 'email');
  assert.ok(await p.isVisible('#contact a[href*="linkedin.com"]'), 'LinkedIn');
  assert.ok(await p.isVisible('#contact a[href*="github.com"]'), 'GitHub');
  assert.ok(!(await p.isVisible('.hero .cta')), 'hero buttons hidden');
  const printed = await p.$$eval('#contact a[target]', (as) => as.map((a) => getComputedStyle(a, '::after').content));
  for (const link of resume.basics.links.filter((l) => /linkedin\.com|github\.com/.test(l))) {
    assert.ok(printed.some((c) => c.includes(link)), `printed address ${link}`);
  }
  await p.close();
});

test('phone menu: Tab moves into the section links, leaving closes it', async () => {
  const p = await browser.newPage({ viewport: { width: 375, height: 800 } });
  await p.route(/^https?:/, (r) => r.abort());
  await p.goto(pageUrl);
  await p.focus('.menu');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement.getAttribute('href')), '#about');
  for (let i = 0; i < 6; i++) await p.keyboard.press('Tab'); // past the 5 links and "Hire me"
  assert.ok(!(await p.evaluate(() => document.querySelector('.nav').classList.contains('open'))), 'menu closes when focus leaves');
  await p.close();
});

test('resume PDF is up to date with resume.json and its template', () => {
  const stamp = Object.fromEntries(fs.readFileSync(stampPath, 'utf8').trim().split('\n').map((l) => l.split(' ')));
  for (const f of [pdfPath, ...previewPaths]) {
    assert.equal(stamp[path.basename(f)], sha(fs.readFileSync(f)), `docs/${path.basename(f)} was changed without npm run resume`);
  }
  assert.equal(stamp.inputs, inputsHash(), 'docs/resume.pdf is out of date: run npm run resume');
});

test('resume PDF layout fits two pages and includes everything', async () => {
  const { page: pdfPage, overflow, overflowPx, layout, fontsOk } = await renderResume(browser);
  assert.ok(fontsOk, 'resume fonts did not load');
  // Every character must come from the bundled Latin fonts: anything else falls back to the
  // machine's own fonts, so the layout (and whether it fits) would differ between machines.
  const latin = (c) => { const n = c.codePointAt(0); return n <= 0xff || (n >= 0x2000 && n <= 0x206f) || [0x20ac, 0x2122, 0x2191, 0x2193, 0x2212].includes(n); };
  const shown = await pdfPage.evaluate(() => document.body.innerText + [...document.querySelectorAll('*')]
    .map((e) => getComputedStyle(e, '::before').content + getComputedStyle(e, '::after').content).join(''));
  assert.deepEqual([...new Set(shown)].filter((c) => !latin(c)), [], 'characters missing from the bundled fonts');
  assert.deepEqual(overflow, [false, false], `a page overflows by ${overflowPx.join(' / ')}px (${layout}): shorten text in resume.json`);
  const text = norm(await pdfPage.innerText('body'));
  const has = (s, what) => assert.ok(text.includes(norm(s)), `${what}: ${s}`);
  const b = resume.basics;
  [b.name, b.title, b.email, b.summary].forEach((s) => has(s, 'basics'));
  for (const j of resume.experience) {
    has(j.company, 'company'); has(j.role, 'role'); has(j.location, 'location');
    j.bullets.forEach((x) => has(x, 'bullet'));
  }
  for (const p of resume.projects) { has(p.name, 'project'); has(p.description, 'project text'); p.tags.forEach((t) => has(t, 'tag')); }
  for (const g of resume.skills) g.skills.forEach((x) => has(x, 'skill'));
  for (const e of resume.education) { has(e.degree, 'degree'); has(e.institution, 'school'); }
  resume.certifications.forEach((c) => has(c, 'certification'));
  assert.ok(!/undefined|NaN/.test(text), 'template printed undefined');
  const cur = resume.experience.filter((j) => /present/i.test(j.dates)).map((j) => j.company);
  assert.equal(await pdfPage.locator('.tag.now').count(), new Set(cur).size, 'CURRENT tags');
  await pdfPage.close();
});

async function checkPreview(p, label, requested) {
  const btn = p.locator('#cv');
  assert.equal(await btn.getAttribute('href'), 'resume.pdf', `${label}: without JavaScript the button opens the PDF`);
  // The page images are only fetched once the preview opens
  assert.deepEqual(requested.filter((u) => /resume-\d\.jpg/.test(u)), [], `${label}: images load before opening`);
  await btn.click();
  const d = p.locator('#cvd');
  assert.ok(await d.evaluate((el) => el.open), `${label}: preview opens`);
  // Both page images load and fit inside the window, with no sideways scroll
  await p.waitForFunction(() => [...document.querySelectorAll('#cvd img')].every((i) => i.complete && i.naturalWidth > 0));
  const box = await d.evaluate((el) => {
    const r = el.getBoundingClientRect(), b = el.querySelector('.cvb');
    const h = el.querySelector('.cvh'), on = (q) => { const x = el.querySelector(q).getBoundingClientRect(); return x.left >= 0 && x.right <= innerWidth + 1; };
    return { fits: r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && Math.abs(r.left - (innerWidth - r.right)) < 2,
      sideways: b.scrollWidth > b.clientWidth + 1 || h.scrollWidth > h.clientWidth + 1 || !on('a[download]') || !on('[data-close]'),
      imgs: [...el.querySelectorAll('img')].map((i) => i.getBoundingClientRect().width) };
  });
  assert.ok(box.fits && !box.sideways, `${label}: preview fits the screen ${JSON.stringify(box)}`);
  assert.ok(box.imgs.every((w) => w > 250), `${label}: pages are readable sizes ${box.imgs}`);
  // Each page opens the PDF itself (full size, zoomable) in a new tab
  const pages = d.locator('.cvb a');
  assert.equal(await pages.count(), 2, `${label}: two page links`);
  for (const a of await pages.all()) assert.equal(await a.getAttribute('href'), 'resume.pdf', `${label}: page opens the PDF`);
  assert.equal(await d.locator('.cvb').getAttribute('role'), 'region', `${label}: scroll area is a named region`);
  const dl = d.locator('a[download]');
  assert.ok(await dl.isVisible(), `${label}: download button visible`);
  assert.ok(fs.existsSync(path.join(docs, await dl.getAttribute('href'))), `${label}: download target exists`);
  // Clicking starts a download (browsers apply the file name only over http(s), not file://)
  assert.equal(await dl.getAttribute('download'), 'Raj-Sindhav-Resume.pdf', `${label}: file name`);
  await Promise.all([p.waitForEvent('download'), dl.click()]);
  // Escape closes and focus returns to the button; the close button and backdrop also close it
  await p.keyboard.press('Escape');
  assert.ok(!(await d.evaluate((el) => el.open)), `${label}: Escape closes`);
  assert.equal(await p.evaluate(() => document.activeElement.id), 'cv', `${label}: focus returns to the button`);
  await btn.click(); await d.locator('[data-close]').click();
  assert.ok(!(await d.evaluate((el) => el.open)), `${label}: close button closes`);
  await btn.click(); await p.mouse.click(3, 3);
  assert.ok(!(await d.evaluate((el) => el.open)) || label !== 'desktop', `${label}: clicking outside closes`);
  if (await d.evaluate((el) => el.open)) await p.keyboard.press('Escape');
  // Ctrl/Cmd-click keeps normal link behaviour: the PDF opens in a new tab, no preview
  const [tab] = await Promise.all([p.context().waitForEvent('page'), btn.click({ modifiers: [process.platform === 'darwin' ? 'Meta' : 'Control'] })]);
  assert.ok(!(await d.evaluate((el) => el.open)), `${label}: modifier click does not open the preview`);
  await tab.close();
}

test('resume preview opens, shows both pages and downloads the PDF', async () => {
  for (const [label, viewport] of [['desktop', { width: 1280, height: 800 }], ['phone', { width: 375, height: 700 }], ['small phone', { width: 320, height: 640 }]]) {
    const p = await browser.newPage({ viewport, acceptDownloads: true });
    await p.route(/^https?:/, (r) => r.abort());
    const requested = [];
    p.on('request', (q) => requested.push(q.url()));
    await p.goto(pageUrl);
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await p.waitForTimeout(200);
    await checkPreview(p, label, requested);
    await p.close();
  }
});
