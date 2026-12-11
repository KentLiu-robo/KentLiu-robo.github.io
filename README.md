# Taowen Liu — personal homepage

Source of https://kentliu-robo.github.io/. Plain HTML/CSS/JS, no build step: push to `main` and GitHub Pages serves it.

```
index.html          page + detail pages (<template id="tpl-…">, opened via #/anchorpoint, #/cgfm-nav, #/melon-bench)
css/style.css       dark "robot console" theme
js/main.js          scan background, hover video previews, detail router, lightbox, slides, quick-jump palette (/ or Ctrl+K)
assets/video/       *_demo.mp4 full demos (720p) and *_loop.mp4 hover previews
assets/img/         posters, figures, logos, profile photo, favicon
assets/slides/      MELON-Bench slides as JPG
assets/cv/          Taowen_Liu_CV.pdf (built from the LaTeX resume)
```

Preview locally: `python3 -m http.server` and open http://localhost:8000.

Adding a publication: copy an `<article class="card pub">` block, give it `data-route="my-paper"`, and add a matching `<template id="tpl-my-paper">`.
