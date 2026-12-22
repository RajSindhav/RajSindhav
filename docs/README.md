# Raj Sindhav | Interactive resume

Open `index.html` in a browser to explore experience, projects and credentials. Use the browser print dialog (Ctrl/Cmd+P) to save a PDF; print styles switch the page to a light theme.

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
