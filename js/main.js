/* Taowen Liu — site interactions. Vanilla JS, no dependencies. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = matchMedia("(hover: hover)").matches;

  /* ---------- 1. LiDAR-style scan background ---------- */
  function initScan() {
    const cv = $("#scan");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    let w, h, dpr, pts = [], angle = 0, mouse = { x: -9999, y: -9999 }, running = true;
    const origin = () => ({ x: w * 0.72, y: h * 0.55 });

    function build() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      const gap = w < 700 ? 30 : 26;
      for (let y = gap / 2; y < h; y += gap)
        for (let x = gap / 2; x < w; x += gap)
          pts.push({ x: x + (Math.random() - .5) * 6, y: y + (Math.random() - .5) * 6, glow: 0 });
      // a few "obstacle" walls that light up stronger, like a scanned room
      walls = Array.from({ length: 7 }, () => {
        const x = Math.random() * w, y = Math.random() * h, len = 80 + Math.random() * 220, horiz = Math.random() > .5;
        return { x, y, x2: horiz ? x + len : x, y2: horiz ? y : y + len };
      });
    }
    let walls = [];
    function nearWall(p) {
      for (const s of walls) {
        const dx = s.x2 - s.x, dy = s.y2 - s.y, l2 = dx * dx + dy * dy;
        const t = Math.max(0, Math.min(1, ((p.x - s.x) * dx + (p.y - s.y) * dy) / l2));
        const qx = s.x + t * dx - p.x, qy = s.y + t * dy - p.y;
        if (qx * qx + qy * qy < 140) return true;
      }
      return false;
    }

    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      const o = origin();
      angle = (angle + 0.012) % (Math.PI * 2);

      // sweep wedge
      const grad = ctx.createConicGradient ? ctx.createConicGradient(angle - 0.6, o.x, o.y) : null;
      if (grad) {
        grad.addColorStop(0, "rgba(94,234,212,0)");
        grad.addColorStop(0.095, "rgba(94,234,212,0.07)");
        grad.addColorStop(0.1, "rgba(94,234,212,0)");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      }
      // range rings
      ctx.strokeStyle = "rgba(94,234,212,0.06)"; ctx.lineWidth = 1;
      for (let r = 120; r < Math.max(w, h); r += 140) { ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.stroke(); }

      for (const p of pts) {
        const a = Math.atan2(p.y - o.y, p.x - o.x);
        let d = (angle - a) % (Math.PI * 2); if (d < 0) d += Math.PI * 2;
        if (d < 0.05) p.glow = p.wall ? 1 : 0.55;
        const mdx = p.x - mouse.x, mdy = p.y - mouse.y, md = Math.sqrt(mdx * mdx + mdy * mdy);
        const m = md < 140 ? (1 - md / 140) : 0;
        p.glow *= 0.985;
        const g = Math.max(p.glow, m * 0.9);
        const base = p.wall ? 0.12 : 0.07;
        ctx.fillStyle = g > 0.02 ? `rgba(94,234,212,${base + g * 0.85})` : `rgba(148,163,184,${base})`;
        const s = p.wall ? 2 : 1.4;
        ctx.fillRect(p.x - s / 2 + (m ? mdx * m * 0.08 : 0), p.y - s / 2 + (m ? mdy * m * 0.08 : 0), s, s);
      }
      // robot marker at the origin
      ctx.fillStyle = "#5eead4"; ctx.beginPath(); ctx.arc(o.x, o.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(94,234,212,.5)"; ctx.beginPath(); ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + Math.cos(angle) * 26, o.y + Math.sin(angle) * 26); ctx.stroke();
      requestAnimationFrame(frame);
    }
    build();
    pts.forEach(p => (p.wall = nearWall(p)));
    addEventListener("resize", () => { build(); pts.forEach(p => (p.wall = nearWall(p))); });
    cv.parentElement.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    cv.parentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
    // pause when hero is off-screen
    new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) requestAnimationFrame(frame); }).observe(cv);
    if (reduceMotion) { angle = 1; running = false; requestAnimationFrame(() => { running = true; frame(); running = false; }); }
    else requestAnimationFrame(frame);
  }

  /* ---------- 2. typewriter ---------- */
  function initType() {
    const el = $(".type");
    if (!el) return;
    const words = el.dataset.words.split("|");
    if (reduceMotion) { el.textContent = words[0]; return; }
    let wi = 0, ci = 0, del = false;
    (function tick() {
      const word = words[wi];
      el.textContent = word.slice(0, ci);
      if (!del && ci === word.length) { del = true; return setTimeout(tick, 1800); }
      if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; }
      ci += del ? -1 : 1;
      setTimeout(tick, del ? 22 : 45 + Math.random() * 40);
    })();
  }

  /* ---------- 3. count-up numbers ---------- */
  function countUp(el) {
    const target = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), pre = el.dataset.prefix || "";
    if (reduceMotion) { el.textContent = pre + target.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1200;
    (function step(t) {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + (target * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- 4. reveal-on-scroll (also triggers counters & bars) ---------- */
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      $$("[data-count]", e.target).forEach(countUp);
      if (e.target.matches("[data-count]")) countUp(e.target);
      io.unobserve(e.target);
    }
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  const observeIn = root => $$(".reveal, [data-bars], .ablations", root).forEach(el => io.observe(el));

  /* ---------- 5. nav: scrollspy + progress + shadow ---------- */
  function initNav() {
    const bar = $(".topbar"), prog = $(".scroll-progress");
    const links = $$(".nav a"), secs = links.map(a => $(a.getAttribute("href")));
    let ticking = false;
    function update() {
      ticking = false;
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      prog.style.setProperty("--p", max > 0 ? y / max : 0);
      bar.classList.toggle("scrolled", y > 10);
      let cur = -1;
      secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
      links.forEach((a, i) => a.classList.toggle("active", i === cur));
    }
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- 6. cards: hover video, spotlight, tilt, click → detail ---------- */
  function playCard(card, on) {
    const v = $("video", card);
    if (!v) return;
    if (on) {
      if (!v.src && v.dataset.src) v.src = v.dataset.src;
      v.play().then(() => card.classList.add("playing")).catch(() => {});
    } else { v.pause(); card.classList.remove("playing"); }
  }
  function initCards() {
    $$(".card").forEach(card => {
      if (canHover) {
        card.addEventListener("pointerenter", () => playCard(card, true));
        card.addEventListener("pointerleave", () => { playCard(card, false); card.style.transform = ""; });
        card.addEventListener("pointermove", e => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - r.left}px`);
          card.style.setProperty("--my", `${e.clientY - r.top}px`);
        });
      }
      card.addEventListener("click", e => {
        if (e.target.closest("button, a")) return;
        goDetail(card.dataset.route);
      });
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" && e.target === card) goDetail(card.dataset.route);
      });
    });
    // touch devices: autoplay preview while the card is on screen
    if (!canHover) {
      const vio = new IntersectionObserver(es => es.forEach(e => playCard(e.target, e.isIntersecting)), { threshold: 0.6 });
      $$(".card").forEach(c => vio.observe(c));
    }
    // hero photo tilt
    const photo = $(".hero-photo.tilt");
    if (photo && canHover && !reduceMotion) {
      photo.addEventListener("pointermove", e => {
        const r = photo.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        photo.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
      });
      photo.addEventListener("pointerleave", () => (photo.style.transform = ""));
    }
  }

  /* ---------- 7. lightbox ---------- */
  const lb = $(".lightbox"), lbVideo = $(".lightbox video");
  let lbReturn = null;
  function openLightbox(src, poster) {
    lbReturn = document.activeElement;
    lbVideo.poster = poster || ""; lbVideo.src = src;
    lb.hidden = false; document.body.classList.add("locked");
    lbVideo.play().catch(() => {});
    $(".close", lb).focus();
  }
  function closeLightbox() {
    lbVideo.pause(); lbVideo.removeAttribute("src"); lbVideo.load();
    lb.hidden = true;
    if (detail.hidden) document.body.classList.remove("locked");
    lbReturn && lbReturn.focus();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-lightbox]");
    if (b) { e.stopPropagation(); openLightbox(b.dataset.lightbox, b.dataset.poster); }
    if (e.target.closest("[data-close-lb]")) closeLightbox();
  });

  /* ---------- 8. detail pages (hash router: #/anchorpoint) ---------- */
  const detail = $(".detail-layer"), dContent = $(".detail-content"), dCrumb = $(".detail-bar .crumb");
  let lastFocus = null, lastScroll = 0;
  function openDetail(route) {
    const tpl = $("#tpl-" + route);
    if (!tpl) return closeDetail(true);
    if (detail.hidden) { lastFocus = document.activeElement; lastScroll = scrollY; }
    $$("video", dContent).forEach(v => v.pause());
    dContent.replaceChildren(tpl.content.cloneNode(true));
    const src = $(".crumb-src", dContent);
    dCrumb.textContent = "~/" + (src ? src.textContent : route);
    document.title = `${$("h1", dContent).textContent} · Taowen Liu`;
    detail.hidden = false; detail.classList.remove("closing");
    document.body.classList.add("locked");
    dContent.scrollTop = 0;
    initTabs(dContent); initSlides(dContent); observeIn(dContent);
    $(".back", detail).focus({ preventScroll: true });
  }
  function closeDetail(silent) {
    if (detail.hidden) return;
    $$("video", dContent).forEach(v => v.pause());
    const finish = () => {
      detail.hidden = true; dContent.replaceChildren();
      document.body.classList.remove("locked");
      document.title = "Taowen Liu";
      scrollTo({ top: lastScroll, behavior: "instant" });
      lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
    };
    if (reduceMotion || silent) finish();
    else { detail.classList.add("closing"); setTimeout(finish, 240); }
  }
  function route() {
    const m = location.hash.match(/^#\/([\w-]+)/);
    if (m) openDetail(m[1]); else closeDetail();
  }
  detail.addEventListener("click", e => {
    if (e.target.closest("[data-close]")) leaveDetail();
  });
  // opened from a card on this page → go back in history; opened from a shared link → just drop the hash
  let openedInPage = false;
  function goDetail(r) { openedInPage = true; location.hash = "#/" + r; }
  function leaveDetail() {
    if (openedInPage) { openedInPage = false; history.back(); }
    else { history.replaceState(null, "", location.pathname + location.search); route(); }
  }
  addEventListener("hashchange", route);

  /* ---------- 9. tabs ---------- */
  function initTabs(root) {
    $$("[data-tabs]", root).forEach(t => {
      const btns = $$("[data-tab]", t), panels = $$("[data-panel]", t);
      btns.forEach(b => b.addEventListener("click", () => {
        btns.forEach(x => { const on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-selected", on); });
        panels.forEach(p => {
          const on = p.dataset.panel === b.dataset.tab;
          if (!on) $$("video", p).forEach(v => v.pause());
          p.hidden = !on;
        });
      }));
    });
  }

  /* ---------- 10. slides carousel ---------- */
  let activeSlides = null;
  function initSlides(root) {
    const box = $("[data-slides]", root);
    activeSlides = null;
    if (!box) return;
    const n = +box.dataset.slides, path = box.dataset.path;
    const img = $(".slide-img", box), count = $(".slide-count", box), thumbs = $(".slide-thumbs", box);
    const url = i => `${path}${String(i + 1).padStart(2, "0")}.jpg`;
    let cur = 0;
    for (let i = 0; i < n; i++) {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("aria-label", `Slide ${i + 1}`);
      b.innerHTML = `<img loading="lazy" alt="" src="${url(i)}">`;
      b.addEventListener("click", () => go(i));
      thumbs.appendChild(b);
    }
    function go(i) {
      cur = (i + n) % n;
      img.classList.add("swap");
      const pre = new Image();
      pre.onload = () => { img.src = pre.src; img.classList.remove("swap"); };
      pre.src = url(cur);
      count.textContent = `${String(cur + 1).padStart(2, "0")} / ${n}`;
      $$("button", thumbs).forEach((b, k) => b.classList.toggle("active", k === cur));
      const tb = thumbs.children[cur];
      thumbs.scrollTo({ left: tb.offsetLeft - thumbs.clientWidth / 2 + tb.clientWidth / 2 });
    }
    $(".prev", box).addEventListener("click", () => go(cur - 1));
    $(".next", box).addEventListener("click", () => go(cur + 1));
    // swipe
    let sx = null;
    img.addEventListener("pointerdown", e => (sx = e.clientX));
    img.addEventListener("pointerup", e => { if (sx !== null && Math.abs(e.clientX - sx) > 40) go(cur + (e.clientX < sx ? 1 : -1)); sx = null; });
    img.addEventListener("click", () => go(cur + 1));
    activeSlides = go;
    activeSlides.cur = () => cur;
    go(0);
  }

  /* ---------- 11. skills filter ---------- */
  function initSkills() {
    const chips = $$(".skill-filter .chip"), cards = $$(".skill-card");
    chips.forEach(c => c.addEventListener("click", () => {
      chips.forEach(x => { const on = x === c; x.classList.toggle("active", on); x.setAttribute("aria-selected", on); });
      const f = c.dataset.filter;
      cards.forEach(k => k.classList.toggle("faded", f !== "all" && k.dataset.group !== f));
    }));
  }

  /* ---------- 12. quick-jump palette ( / or Ctrl+K ) ---------- */
  const items = [
    ["CGFM-Nav · RSS 2027", "#/cgfm-nav", "paper"],
    ["AnchorPoint · CVPR 2027", "#/anchorpoint", "paper"],
    ["MELON-Bench & Melon-Agent", "#/melon-bench", "project"],
    ["SuperMimic Basketball", "#/supermimic-basketball", "project"],
    ["Publications", "#publications", "section"],
    ["Projects", "#projects", "section"],
    ["Education", "#education", "section"],
    ["Skills", "#skills", "section"],
    ["Email me", "mailto:h98798149@gmail.com", "contact"],
    ["GitHub", "https://github.com/KentLiu-robo/", "contact"],
    ["CV (PDF)", "assets/cv/Taowen_Liu_CV.pdf", "contact"],
  ];
  const pal = $(".palette"), pin = $(".palette input"), plist = $(".palette ul");
  let sel = 0, shown = [];
  function renderPalette() {
    const q = pin.value.trim().toLowerCase();
    shown = items.filter(([t, , k]) => !q || (t + " " + k).toLowerCase().includes(q));
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    plist.innerHTML = shown.map(([t, , k], i) => `<li class="${i === sel ? "sel" : ""}" data-i="${i}"><span>${t}</span><span>${k}</span></li>`).join("");
  }
  function openPalette() { pal.hidden = false; pin.value = ""; sel = 0; renderPalette(); pin.focus(); }
  function closePalette() { pal.hidden = true; }
  function choose(i) {
    const it = shown[i]; if (!it) return;
    closePalette();
    const href = it[1];
    if (href.startsWith("#/")) goDetail(href.slice(2));
    else if (href.startsWith("#")) { if (!detail.hidden) { history.replaceState(null, "", location.pathname); closeDetail(true); } $(href).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); }
    else if (href.startsWith("mailto")) location.href = href;
    else open(href, "_blank", "noopener");
  }
  pin.addEventListener("input", () => { sel = 0; renderPalette(); });
  plist.addEventListener("click", e => { const li = e.target.closest("li"); if (li) choose(+li.dataset.i); });
  pal.addEventListener("click", e => { if (e.target.closest("[data-close-palette]")) closePalette(); });
  $("[data-open-palette]").addEventListener("click", openPalette);

  /* ---------- 13. global keys ---------- */
  document.addEventListener("keydown", e => {
    const typing = /input|textarea/i.test(document.activeElement.tagName);
    if (!pal.hidden) {
      if (e.key === "Escape") closePalette();
      else if (e.key === "ArrowDown") { sel = (sel + 1) % shown.length; renderPalette(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { sel = (sel - 1 + shown.length) % shown.length; renderPalette(); e.preventDefault(); }
      else if (e.key === "Enter") choose(sel);
      return;
    }
    if (!lb.hidden) { if (e.key === "Escape") closeLightbox(); return; }
    if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openPalette(); return; }
    if (!detail.hidden) {
      if (e.key === "Escape") leaveDetail();
      if (activeSlides && !typing && (e.key === "ArrowRight" || e.key === "ArrowLeft")) activeSlides(activeSlides.cur() + (e.key === "ArrowRight" ? 1 : -1));
    }
  });

  /* ---------- boot ---------- */
  initScan(); initType(); initNav(); initCards(); initSkills(); observeIn(document);
  route();
})();
