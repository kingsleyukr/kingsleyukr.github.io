// Save screen: the menu is a tab list. Arrow keys move inside it, Enter opens a screen, Esc returns to the menu.
// Nothing here is needed to read the page: without JavaScript every screen is simply shown one after another.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const store = (box, k, v) => { try { window[box].setItem(k, v); } catch {} };
  const moving = () => root.dataset.motion === "on";
  const narrow = matchMedia("(max-width: 860px)");

  const list = $(".menu ul");
  const tabs = $$(".menu a[data-screen]");
  const screens = $$(".screen");
  const names = screens.map((s) => s.id);

  /* ---------- real lengths, counted from the dates in the page ---------- */
  const now = new Date();
  const NOW = now.getFullYear() * 12 + now.getMonth();
  const fmt = (mo) => {
    const y = Math.floor(mo / 12), m = mo % 12;
    return [y && `${y} year${y > 1 ? "s" : ""}`, m && `${m} month${m > 1 ? "s" : ""}`].filter(Boolean).join(", ");
  };
  let inRole = "";
  $$("[data-since]").forEach((el) => {
    const [y, m] = el.dataset.since.split("-").map(Number);
    inRole = fmt(NOW - (y * 12 + m - 1));
    el.textContent = inRole;
    el.closest("[hidden]")?.removeAttribute("hidden");
  });
  // bars: 1 segment = 6 months
  $$(".slot[data-start]").forEach((slot) => {
    const { start, end } = slot.dataset;
    const [ys, ms] = start.split("-").map(Number);
    const yearsOnly = start.length === 4;
    let months;
    if (!end) months = NOW - (ys * 12 + ms - 1);
    else if (yearsOnly) months = (Number(end) - ys) * 12;
    else { const [ye, me] = end.split("-").map(Number); months = ye * 12 + me - (ys * 12 + ms) + 1; }
    const len = $(".len", slot);
    len.hidden = false;
    $(".len-txt", len).textContent = (yearsOnly ? "about " : "") + fmt(months);
    $(".len-bar", len).style.setProperty("--seg", Math.max(1, Math.round(months / 6)));
  });
  $$("[data-js-only], .keys, .to-menu").forEach((el) => { el.hidden = false; });
  // position in its group, used to stagger the entrance steps
  $$(".menu li, .slot, .bag > div, .extra, .opt, .links > li").forEach((el) => el.style.setProperty("--i", [...el.parentElement.children].indexOf(el)));

  /* ---------- tabs ---------- */
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Menu");
  $$("li", list).forEach((li) => li.setAttribute("role", "presentation"));
  tabs.forEach((t) => {
    t.setAttribute("role", "tab");
    t.id = "tab-" + t.dataset.screen;
    t.dataset.label = t.textContent;
    t.setAttribute("aria-controls", t.dataset.screen);
  });
  screens.forEach((s) => { s.setAttribute("role", "tabpanel"); s.setAttribute("aria-labelledby", "tab-" + s.id); });
  const orient = () => list.setAttribute("aria-orientation", narrow.matches ? "horizontal" : "vertical");
  orient();
  narrow.addEventListener("change", orient);

  /* ---------- pixel dissolve ---------- */
  const cv = $(".dissolve");
  const ctx = cv.getContext("2d");
  const BLOCK = 14, HALF = 130; // block size in px, ms to cover and again to clear
  let raf = 0;
  const cover = (filled) => {
    const w = cv.parentElement.clientWidth, h = $(".screen.on").offsetHeight;
    cv.width = Math.max(1, Math.round(w / BLOCK));
    cv.height = Math.max(1, Math.round(h / BLOCK));
    cv.style.width = w + "px";
    cv.style.height = h + "px";
    ctx.fillStyle = getComputedStyle(root).getPropertyValue("--panel").trim();
    if (filled) ctx.fillRect(0, 0, cv.width, cv.height);
    const cells = Array.from({ length: cv.width * cv.height }, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [cells[i], cells[j]] = [cells[j], cells[i]]; }
    return cells;
  };
  const dissolve = (swap) => {
    cancelAnimationFrame(raf);
    let cells = cover(false), clearing = false, done = 0, t0 = 0;
    cv.classList.add("on");
    const step = (t) => {
      t0 ||= t;
      const upTo = Math.ceil(Math.min(1, (t - t0) / HALF) * cells.length);
      for (; done < upTo; done++) {
        const x = cells[done] % cv.width, y = (cells[done] / cv.width) | 0;
        if (clearing) ctx.clearRect(x, y, 1, 1); else ctx.fillRect(x, y, 1, 1);
      }
      if (done >= cells.length) {
        if (clearing) { cv.classList.remove("on"); return; }
        swap(); // the new screen may be taller: cover it fully, then clear
        cells = cover(true); clearing = true; done = 0; t0 = t;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  /* ---------- showing a screen ---------- */
  let target = null;
  const swapTo = (name) => {
    screens.forEach((s) => {
      const on = s.id === name;
      s.classList.toggle("on", on);
      s.tabIndex = on ? 0 : -1; // a closed screen must not catch the Tab key
      if (on) s.removeAttribute("hidden"); else s.setAttribute("hidden", "until-found");
    });
  };
  const show = (name, { focusTab = false, instant = false, then } = {}) => {
    tabs.forEach((t) => {
      const on = t.dataset.screen === name;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focusTab) t.focus();
    });
    if (name === target) { then?.(); return; }
    const first = target === null;
    target = name;
    const swap = () => { swapTo(name); then?.(); };
    if (first || instant || !moving()) { cancelAnimationFrame(raf); cv.classList.remove("on"); swap(); } else dissolve(swap);
  };
  const behavior = () => (moving() ? "smooth" : "auto");
  const at = () => tabs.findIndex((t) => t.dataset.screen === target);
  const move = (d) => show(tabs[(at() + d + tabs.length) % tabs.length].dataset.screen, { focusTab: true });
  // up and down jump a whole row where the menu is a grid; in a single row or column they step by one
  const perRow = () => { const n = getComputedStyle(list).gridTemplateColumns.split(" ").length; return n < tabs.length ? n : 1; };
  // on small screens, bring the panel up when too little of it is visible
  const bringUp = (limit) => {
    const top = document.getElementById(target).getBoundingClientRect().top;
    if (narrow.matches && (top > innerHeight * limit || top < 0)) scrollBy({ top: top - 20, behavior: behavior() });
  };
  const enter = () => {
    history.replaceState(null, "", "#" + target);
    document.getElementById(target).focus({ preventScroll: true });
    bringUp(0.3);
  };
  const back = () => {
    tabs[at()].focus({ preventScroll: true });
    $(".menu").scrollIntoView({ behavior: behavior(), block: "nearest" });
  };

  // "#chapters" opens a screen; "#chapter-3" opens Chapters at that slot
  const parse = (hash) => {
    const id = hash.slice(1);
    if (names.includes(id)) return { name: id };
    const slot = /^chapter-\d$/.test(id) && document.getElementById(id);
    return slot ? { name: "chapters", slot } : null;
  };
  const goTo = ({ name, slot }, instant) => show(name, {
    instant,
    then: slot && (() => {
      slot.tabIndex = -1;
      slot.focus({ preventScroll: true });
      slot.scrollIntoView({ behavior: behavior(), block: "nearest" });
      slot.classList.remove("hit");
      setTimeout(() => slot.classList.add("hit"), 450);
    }),
  });

  tabs.forEach((t) => t.addEventListener("click", (e) => {
    e.preventDefault();
    history.replaceState(null, "", "#" + t.dataset.screen);
    show(t.dataset.screen, { then: () => bringUp(0.6) });
  }));
  $$('.story a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    history.replaceState(null, "", a.hash);
    goTo(parse(a.hash));
  }));
  addEventListener("hashchange", () => { const p = parse(location.hash); if (p) goTo(p); });
  screens.forEach((s) => s.addEventListener("beforematch", () => show(s.id, { instant: true })));
  $(".to-menu button").addEventListener("click", back);

  /* ---------- keyboard: arrows belong to the menu only while it has focus, so the page scrolls as usual otherwise ---------- */
  list.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const cols = perRow();
    const act = {
      ArrowDown: () => move(cols), ArrowUp: () => move(-cols), ArrowRight: () => move(1), ArrowLeft: () => move(-1),
      Home: () => show(names[0], { focusTab: true }), End: () => show(names[names.length - 1], { focusTab: true }),
      Enter: enter, " ": enter,
    }[e.key];
    if (act) { e.preventDefault(); act(); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const a = document.activeElement;
    const idle = !a || a === document.body || a.id === "main";
    if (e.key === "Escape" && (idle || a.closest(".screens"))) back();
    else if (e.key === "Enter" && idle) { e.preventDefault(); back(); }
  });

  /* ---------- dialogue box: short, true messages, typed ---------- */
  const dlg = $(".dlg"), txt = $(".dlg-text"), ghost = $(".dlg-ghost"), said = $(".dlg [role=status]");
  const msgs = [
    `Save file loaded. Current chapter: DevOps Engineer at Swisscom, ${inRole} in.`,
    matchMedia("(pointer: fine)").matches ? "Pick a screen from the menu. Enter jumps to it, arrow keys move, Esc comes back." : "Pick a screen from the menu to look around.",
    "Extras has two hobby projects you can open. Options has the theme and the animation switch.",
  ];
  let mi = 0, typing = 0, voice = 0;
  const finish = () => { clearInterval(typing); typing = 0; txt.textContent = msgs[mi]; };
  const say = (i) => {
    mi = i;
    ghost.textContent = msgs[i];
    // screen readers get the whole message, once; the typed copy is hidden from them
    clearTimeout(voice);
    voice = setTimeout(() => { said.textContent = msgs[i]; }, 300);
    if (!moving()) { finish(); return; }
    clearInterval(typing);
    let n = 0;
    txt.textContent = "";
    typing = setInterval(() => { n += 2; if (n >= msgs[i].length) finish(); else txt.textContent = msgs[i].slice(0, n); }, 22);
  };
  const advance = () => { if (typing) finish(); else say((mi + 1) % msgs.length); };
  ghost.textContent = msgs[0];
  dlg.hidden = false;
  $(".dlg-next").addEventListener("click", advance);
  document.addEventListener("keydown", (e) => { if (typing && !["Tab", "Shift"].includes(e.key)) finish(); });

  /* ---------- gamepad: d-pad or stick moves, A opens, B goes back ---------- */
  const padHint = $(".pad-hint");
  let padRaf = 0, endBoot = null;
  const was = {};
  const pad = () => [...(navigator.getGamepads?.() || [])].find(Boolean);
  const poll = () => {
    padRaf = 0;
    const p = pad();
    if (!p) { padHint.hidden = true; return; }
    const hit = (k, down) => { const fresh = down && !was[k]; was[k] = down; return fresh; };
    const btn = (i) => !!p.buttons[i]?.pressed, ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const cols = perRow();
    const up = hit("u", btn(12) || ay < -0.6), down = hit("d", btn(13) || ay > 0.6), left = hit("l", btn(14) || ax < -0.6), right = hit("r", btn(15) || ax > 0.6);
    const a = hit("a", btn(0)), b = hit("b", btn(1));
    if (endBoot) { if (up || down || left || right || a || b) endBoot(); }
    else {
      if (up) move(-cols);
      if (down) move(cols);
      if (left) move(-1);
      if (right) move(1);
      if (a) { if (document.activeElement?.getAttribute("role") === "tab") enter(); else advance(); }
      if (b) back();
    }
    if (!document.hidden) padRaf = requestAnimationFrame(poll);
  };
  const wakePad = () => { if (!padRaf && pad()) { padHint.hidden = false; padRaf = requestAnimationFrame(poll); } };
  addEventListener("gamepadconnected", wakePad);

  /* ---------- starfield: a small canvas scaled up, redrawn 12 times a second; scrolling redraws at most once a frame ---------- */
  const sky = document.createElement("canvas");
  sky.className = "stars";
  sky.setAttribute("aria-hidden", "true");
  const g = sky.getContext("2d");
  const P = 3; // one star pixel = 3 css px
  let W = 0, H = 0, stars = [], skyTimer = 0, skyRaf = 0, clear = [];
  const calm = [".title", ".foot"].map((s) => $(s)); // keep stars from landing between the letters here
  const draw = () => {
    skyRaf = 0;
    const t = performance.now(), dark = root.dataset.theme !== "light";
    const cols = dark ? ["#c3bbe0", "#ffd166", "#8fd8ff"] : ["#8d84b8", "#b07a1c", "#4c86a8"];
    const sy = scrollY / P;
    clear = calm.map((el) => { const r = el.getBoundingClientRect(); return [r.left / P - 2, r.top / P - 2, r.right / P + 2, r.bottom / P + 2]; });
    g.clearRect(0, 0, W, H);
    for (const s of stars) {
      const x = Math.floor((((s.x - t * 0.004 * s.z) % W) + W) % W);
      const y = Math.floor((((s.y - sy * s.z * 0.6) % (H * 3)) + H * 3) % (H * 3));
      if (y >= H || clear.some(([l, a, r, b]) => x > l && x < r && y > a && y < b)) continue;
      g.globalAlpha = (dark ? 0.35 : 0.25) + 0.45 * s.z * (0.6 + 0.4 * Math.sin(t / 500 + s.c * 9));
      g.fillStyle = cols[(s.c * 3) | 0];
      g.fillRect(x, y, 1, 1);
    }
  };
  const ask = () => { if (!skyRaf && skyTimer) skyRaf = requestAnimationFrame(draw); };
  const size = () => {
    const w = Math.ceil(root.clientWidth / P), h = Math.ceil(innerHeight / P);
    if (w === W && Math.abs(h - H) < 40) return; // a phone's address bar sliding away is not a new sky
    W = sky.width = w; H = sky.height = h;
    stars = Array.from({ length: Math.round((W * H) / 260) }, () => ({ x: Math.random() * W, y: Math.random() * H * 3, z: [0.25, 0.5, 1][(Math.random() * 3) | 0], c: Math.random() }));
    ask();
  };
  const skyOff = () => { clearInterval(skyTimer); cancelAnimationFrame(skyRaf); skyTimer = skyRaf = 0; };
  const skyOn = () => { if (!skyTimer && moving() && !document.hidden) { skyTimer = setInterval(ask, 83); ask(); } };
  document.body.prepend(sky);
  size();
  addEventListener("resize", size);
  addEventListener("scroll", ask, { passive: true });

  /* ---------- everything rests while the tab is hidden ---------- */
  const wake = () => {
    root.classList.toggle("asleep", document.hidden);
    if (document.hidden) { skyOff(); cancelAnimationFrame(padRaf); padRaf = 0; } else { skyOn(); wakePad(); }
  };
  document.addEventListener("visibilitychange", wake);

  /* ---------- motion switch: the system setting wins, then the visitor's choice ---------- */
  const less = matchMedia("(prefers-reduced-motion: reduce)");
  const mBtn = $("[data-motion-toggle]");
  const setMotion = () => {
    let saved = null;
    try { saved = localStorage.getItem("motion"); } catch {}
    root.dataset.motion = less.matches || (saved || mBtn.dataset.pick) === "off" ? "off" : "on";
    mBtn.disabled = less.matches;
    mBtn.setAttribute("aria-pressed", String(moving()));
    $("[data-motion-note]").hidden = !less.matches;
    sky.hidden = !moving();
    if (moving()) skyOn(); else { skyOff(); if (typing) finish(); }
  };
  mBtn.addEventListener("click", () => { mBtn.dataset.pick = moving() ? "off" : "on"; store("localStorage", "motion", mBtn.dataset.pick); setMotion(); });
  less.addEventListener("change", setMotion);
  setMotion();
  wake();

  /* ---------- opening ---------- */
  const start = parse(location.hash) || { name: "continue" };
  goTo(start, true);

  // the name types in, one pixel letter at a time, then the heading is plain text again
  const typeName = (after) => {
    const h1 = $("h1"), text = h1.textContent;
    const letters = [];
    h1.setAttribute("aria-label", text);
    h1.replaceChildren(...text.split(" ").flatMap((word, i) => {
      const w = document.createElement("span");
      w.className = "fx-w";
      for (const c of word) { const s = document.createElement("span"); s.className = "fx-ch"; s.textContent = c; w.append(s); letters.push(s); }
      return i ? [" ", w] : [w];
    }));
    root.classList.add("naming");
    letters.forEach((s, i) => setTimeout(() => s.classList.add("on"), 350 + i * 55));
    setTimeout(() => { root.classList.remove("naming"); h1.textContent = text; h1.removeAttribute("aria-label"); after(); }, 550 + letters.length * 55);
  };

  if (!root.classList.contains("booting")) { say(0); return; }

  // title screen: once per session, any key, tap, scroll or gamepad button skips it
  store("sessionStorage", "booted", "1");
  const title = document.createElement("div");
  title.className = "boot";
  title.setAttribute("aria-hidden", "true");
  title.innerHTML = `<p class="boot-name">${$("h1").textContent}</p><p class="boot-sub">DevOps Engineer · Swisscom</p><p class="boot-press">${matchMedia("(pointer: coarse)").matches ? "Tap to start" : "Press any key"}</p>`;
  document.body.append(title);
  const skips = ["keydown", "pointerdown", "wheel", "touchmove"];
  const skip = (e) => {
    if (e.type === "keydown" && ["Enter", " ", "Escape"].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
    endBoot();
  };
  endBoot = () => {
    if (!endBoot) return;
    endBoot = null;
    clearTimeout(auto);
    skips.forEach((ev) => removeEventListener(ev, skip, { capture: true }));
    title.classList.add("out");
    setTimeout(() => title.remove(), 480);
    root.classList.remove("booting");
    root.classList.add("entering");
    setTimeout(() => root.classList.remove("entering"), 1000);
    typeName(() => say(0));
  };
  skips.forEach((ev) => addEventListener(ev, skip, { capture: true }));
  const auto = setTimeout(() => endBoot?.(), 2500);
})();
