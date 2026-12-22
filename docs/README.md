# Raj Sindhav | Interactive resume

Open `index.html` in a browser to explore experience, projects and credentials. The "Resume (PDF)" button opens a preview window showing the two pages of `resume.pdf`, a designed A4 resume, with a Download PDF button; tapping a page opens the PDF full size. Without JavaScript the button opens `resume.pdf` directly. Printing the page itself (Ctrl/Cmd+P) still works and switches to a light theme.

The site is plain HTML, CSS and JavaScript with an optional Google font. No build step is required. If JavaScript is disabled, all content is still visible.

## Keeping data in sync

`src/data/resume.json` is the source of truth. When career details change, update the JSON first, then mirror the change in `index.html` and the root `README.md`.

Then run the checks from the repository root:

```bash
npm ci
npx playwright install chromium
npm test
```

They fail if the page or README disagrees with the JSON, a link is broken, the page throws errors, or the phone layout breaks. GitHub Actions runs them on every pull request.

## Link preview image

`og.jpg` is the image shown when the site is shared on LinkedIn, WhatsApp and similar apps. Its layout is `tools/og.html` and its title line comes from `src/data/resume.json`. After changing your title or that file, re-render it with `npm run og`.

## Publishing

Enable GitHub Pages (Settings → Pages) with the source set to the `main` branch and the `/docs` folder. The site will be served at https://rajsindhav.github.io/RajSindhav/

## Resume PDF

`resume.pdf` is built from `src/data/resume.json` using the layout in `tools/resume.html`. After changing the JSON, rebuild it with `npm run resume`. That also writes the preview images `resume-1.jpg` and `resume-2.jpg`; commit `docs/resume.pdf`, `docs/resume-1.jpg`, `docs/resume-2.jpg` and `tools/resume.stamp` together. Companies flow onto page 2 automatically; the build refuses to write a PDF that does not fit on two pages, and the checks fail if the PDF is out of date.

## Visitor counts

Visits are counted with Cloudflare Web Analytics, through the script tag at the end of `<head>` in `index.html`. It sets no cookies and stores no personal data, so the site needs no consent banner. To see the numbers, open the Cloudflare dashboard, go to Analytics & Logs, then Web Analytics, and select `rajsindhav.github.io`. It counts page visits, referrers, countries and devices. It can't count clicks, so résumé previews and downloads aren't counted. The token in the tag is public by design.
