# Raj Sindhav | Interactive resume

Open `index.html` in a browser to explore experience, projects and credentials. Use the browser print dialog (Ctrl/Cmd+P) to save a PDF; print styles switch the page to a light theme.

The site is plain HTML, CSS and JavaScript with an optional Google font. No build step is required. If JavaScript is disabled, all content is still visible.

## Keeping data in sync

`src/data/resume.json` is the source of truth. When career details change, update the JSON first, then mirror the change in `index.html` and the root `README.md`.

## Publishing

Enable GitHub Pages (Settings → Pages) with the source set to the `main` branch and the `/docs` folder. The site will be served at https://rajsindhav.github.io/RajSindhav/
