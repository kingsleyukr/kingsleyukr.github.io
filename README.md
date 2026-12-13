# kingsleyukr.github.io

Personal site of Kingsley Mgbachi, DevOps Engineer at Swisscom: <https://kingsleyukr.github.io/>

Plain HTML, CSS and small vanilla scripts (`script.js`, `kit.js`): no libraries, no build step. GitHub Pages serves the `main` branch as is.

- `index.html`: page content and the link-preview tags (`og:*`)
- `style.css`: layout, type and motion
- `script.js`: the motion. The name's full stop becomes a red line that follows the scroll down past each job, plus the photo's colour reveal and tilt. With JavaScript off, or reduced motion set in the OS, the page shows everything at once with a static red line.
- `kit.js`: the light/dark toggle (follows the OS setting until you pick one) and the "Email me" link. The address is only put together when someone clicks, so it never appears whole in the files.
- `img/og.jpg`: the 1200×630 image LinkedIn shows when the link is shared

Preview locally with `python3 -m http.server 8080` and open http://localhost:8080.

Earlier versions: tag `pre-redesign-2026-12` (the original), branches `redesign-v1-pipeline` and `original-fixed`.
