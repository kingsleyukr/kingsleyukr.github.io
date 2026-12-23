# kingsleyukr.github.io

Personal site of Kingsley Mgbachi, DevOps Engineer: <https://kingsleyukr.github.io/>

It looks and works like the "save file" menu of a retro game. Plain HTML, CSS and JavaScript, with no libraries and no build step. GitHub Pages serves the `main` branch as is.

## Files

- `index.html`: all the content, the link-preview tags (`og:*`), and a short script that sets the theme before the first paint
- `style.css`: both themes, layout and motion. Everything that moves sits in one "motion" block near the end.
- `script.js`: the menu, screen changes, dialogue box, title screen, starfield, and keyboard and gamepad control
- `kit.js`: the theme switch and the "Email me" link. The address is only put together when someone uses the link, so it never appears whole in the files.
- `fonts/`: the three fonts, with their licences (SIL Open Font License)
- `img/og.jpg`: the 1200×630 image shown when the link is shared

## Good to know

- **Dates:** "Time in this chapter" and the chapter bars are worked out from `data-since`, `data-start` and `data-end` in `index.html`. When a job ends, fill in its `data-end`.
- **New job:** add a slot at the top of Chapters, then update the Continue screen, the first dialogue message and the title screen (both in `script.js`).
- **Direct links:** `#chapters`, `#inventory`, `#extras`, `#options` and `#contact` open a screen. `#chapter-1` to `#chapter-5` open Chapters at that entry. Direct links skip the title screen.
- **Title screen:** plays once per browser session. To see it again, open the site in a new tab.
- **Numbers:** Pixelify Sans draws 5 like S and 2 like 8, so the "Digits" font (Silkscreen) comes first in the `--pix` stack.
- **Theme and motion:** both follow the system until the visitor picks something in Options. A system setting for reduced motion always wins.
- **Without JavaScript:** every screen is shown, one below the other. Only the "Email me" link, the switches and the calculated lengths are missing.

## Preview locally

```bash
python3 -m http.server 8795 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8795>.

## Earlier versions

Tag `pre-redesign-2026-12` is the original site. Branches `original-fixed`, `redesign-v1-pipeline` and `route-v3` are earlier redesigns.
