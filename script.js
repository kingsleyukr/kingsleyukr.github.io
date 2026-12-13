// The red full stop after the name drops in, then stretches into a line that
// follows the reader down the page and stops at each job.
// Everything here is decoration: with JS off or reduced motion, the page is complete.

(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const qs = (sel, el = document) => el.querySelector(sel);
  const qsa = (sel, el = document) => [...el.querySelectorAll(sel)];
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const NS = "http://www.w3.org/2000/svg";

  if (reduce) return;

  /* ---------- 1. Hero intro: letters rise in, then the full stop drops ---------- */

  const INTRO_MS = 1500;

  function splitName() {
    const h1 = qs(".hero h1");
    if (!h1) return;
    h1.setAttribute("aria-label", "Kingsley Mgbachi");
    let i = 0;
    for (const node of [...h1.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
      const word = document.createElement("span");
      word.className = "word";
      word.setAttribute("aria-hidden", "true");
      for (const c of node.textContent.trim()) {
        const ch = document.createElement("span");
        ch.className = "ch";
        ch.textContent = c;
        ch.style.setProperty("--i", i++);
        word.append(ch);
      }
      node.replaceWith(word);
    }
    qs(".dot", h1)?.setAttribute("aria-hidden", "true");
    h1.style.setProperty("--n", i);
    root.classList.add("play");
  }

  /* ---------- 1b. The name gets heavier where the mouse is ---------- */
  // Each letter keeps the box it has at the resting weight, so the name never
  // reflows and the full stop (where the red line starts) stays put.

  function weightFollow() {
    const hero = qs(".hero");
    const h1 = qs(".hero h1");
    const chars = qsa(".ch", h1);
    if (!chars.length) return;
    const REST = 800;
    const weights = chars.map(() => REST);
    let centres = [];
    let radius = 100;
    let target = null;
    let frame = 0;

    function measure() {
      chars.forEach((c, i) => {
        c.style.width = "";
        c.style.fontWeight = REST;
        weights[i] = REST;
      });
      const rects = chars.map((c) => c.getBoundingClientRect());
      chars.forEach((c, i) => (c.style.width = `${rects[i].width}px`));
      centres = rects.map((r) => ({ x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY }));
      radius = parseFloat(getComputedStyle(h1).fontSize) * 0.9;
    }

    function tick() {
      let busy = false;
      chars.forEach((c, i) => {
        let goal = REST;
        if (target) {
          const dx = target.x - centres[i].x;
          const dy = target.y - centres[i].y;
          goal = 540 + 360 * Math.exp(-(dx * dx + dy * dy) / (2 * radius * radius));
        }
        weights[i] += (goal - weights[i]) * 0.16;
        if (Math.abs(goal - weights[i]) < 0.5) weights[i] = goal;
        else busy = true;
        c.style.fontWeight = Math.round(weights[i]);
      });
      frame = busy ? requestAnimationFrame(tick) : 0;
    }
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    setTimeout(() => {
      document.fonts.ready.then(() => {
        measure();
        h1.classList.add("weighted");
        hero.addEventListener("pointermove", (e) => {
          if (e.pointerType !== "mouse") return;
          target = { x: e.clientX + scrollX, y: e.clientY + scrollY };
          kick();
        });
        hero.addEventListener("pointerleave", () => {
          target = null;
          kick();
        });
        let timer = 0;
        addEventListener("resize", () => {
          clearTimeout(timer);
          timer = setTimeout(measure, 150);
        });
      });
    }, INTRO_MS);
  }

  /* ---------- 2. Decode: each letter of a company name boots up like a terminal ---------- */
  // Every letter steps blank -> underscore -> solid block -> letter, in shuffled order.
  // The letters keep their real width the whole time, so nothing reflows.

  const STEP_MS = 70;
  const STATES = ["d0", "d1", "d2"]; // then plain text

  function decode(el) {
    const text = el.dataset.text || el.textContent;
    el.dataset.text = text;
    el.setAttribute("aria-label", text);
    const letters = [...text].map((c) => {
      const s = document.createElement("span");
      s.textContent = c;
      if (c !== " ") s.className = "dc d0";
      return s;
    });
    el.replaceChildren(...letters);
    const order = letters.filter((s) => s.className).sort(() => Math.random() - 0.5);
    const spread = Math.min(420, order.length * 45);
    const start = performance.now();
    const step = (now) => {
      let busy = false;
      order.forEach((s, rank) => {
        const t = now - start - (rank / order.length) * spread;
        const k = Math.floor(t / STEP_MS);
        if (k < STATES.length) {
          busy = true;
          s.className = `dc ${STATES[clamp(k, 0, 2)]}`;
        } else s.className = "";
      });
      if (busy) requestAnimationFrame(step);
      else el.textContent = text;
    };
    requestAnimationFrame(step);
  }

  /* ---------- 3. The route: one SVG line from the full stop through every job ---------- */

  function route() {
    const main = qs("main");
    const timeline = qs(".timeline");
    const dot = qs(".hero h1 .dot");
    const jobs = qsa(".job");
    if (!main || !timeline || !dot || !jobs.length) return;

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "route");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("class", "route-path");
    const scratch = document.createElementNS(NS, "path");
    scratch.setAttribute("class", "route-scratch");
    const stationLayer = document.createElementNS(NS, "g");
    const traveller = document.createElementNS(NS, "circle");
    traveller.setAttribute("class", "traveller");
    traveller.setAttribute("r", "7");
    svg.append(scratch, path, stationLayer, traveller);
    main.prepend(svg);

    let total = 0;
    let dstr = "";
    let lens = [];
    let xs = [];
    let ys = [];
    let stations = [];
    let mainTop = 0;
    let started = false;
    let current = 0;
    let frame = 0;

    function build() {
      const m = main.getBoundingClientRect();
      mainTop = m.top + scrollY;
      const W = main.clientWidth;
      const H = main.scrollHeight;
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height };
      };
      const d = box(dot);
      const t = box(timeline);
      const narrow = innerWidth <= 768;
      const cx = narrow ? t.x + 28 : t.x + t.w / 2;
      const amp = narrow ? 10 : 48;

      const start = { x: d.x + d.w / 2, y: d.y + d.h / 2 };
      dstr = `M${start.x} ${start.y}`;
      let prev = start;

      // Leave the full stop sideways, then drop down beside the text under the
      // name (never through it): the right edge on phones, the gap before the
      // portrait on wider screens.
      const hero = box(qs(".hero"));
      const textRight = Math.max(
        ...qsa(".hero .role, .hero .intro").map((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getBoundingClientRect().right - m.left;
        })
      );
      const portrait = box(qs(".portrait"));
      const laneX = narrow
        ? W - 8
        : Math.min(textRight + 56, (textRight + portrait.x) / 2);
      const lane = { x: laneX, y: hero.y + hero.h };
      dstr += ` C${laneX} ${start.y} ${laneX} ${start.y} ${laneX} ${Math.min(start.y + 60, lane.y)}`;
      dstr += ` L${lane.x} ${lane.y}`;
      prev = lane;

      const points = [];
      // Phones: swing over to the gutter above the section label, not across it.
      if (narrow) points.push({ x: cx, y: box(qs(".experience > .label")).y - 16 });
      jobs.forEach((job, i) => {
        const h = box(qs("h3", job));
        const jobLeft = narrow ? i % 2 === 0 : box(job).x < cx;
        points.push({ x: cx + (jobLeft ? -amp : amp), y: h.y + h.h / 2, job });
      });
      points.push({ x: cx, y: t.y + t.h });

      stations = [];
      points.forEach((p) => {
        const k = (p.y - prev.y) / 2;
        dstr += ` C${prev.x} ${prev.y + k} ${p.x} ${p.y - k} ${p.x} ${p.y}`;
        if (p.job) {
          scratch.setAttribute("d", dstr);
          stations.push({ len: scratch.getTotalLength(), x: p.x, y: p.y, job: p.job });
        }
        prev = p;
      });

      path.setAttribute("d", dstr);
      total = path.getTotalLength();
      // Dash maths stays in the true path's units, even while the line is bent.
      path.setAttribute("pathLength", total);
      path.style.strokeDasharray = `${total} ${total}`;
      bent = false;

      // Samples every 4px: length -> point. y only ever increases along the path,
      // so the same table also answers "how much line for this scroll height".
      lens = [];
      xs = [];
      ys = [];
      for (let s = 0; s <= total + 3.99; s += 4) {
        const l = Math.min(s, total);
        const pt = path.getPointAtLength(l);
        lens.push(l);
        xs.push(pt.x);
        ys.push(pt.y);
      }

      stationLayer.replaceChildren(
        ...stations.map((s) => {
          const c = document.createElementNS(NS, "circle");
          c.setAttribute("cx", s.x);
          c.setAttribute("cy", s.y);
          c.setAttribute("r", "8");
          s.done = s.job.classList.contains("reached");
          c.setAttribute("class", s.done ? "station reached" : "station");
          s.el = c;
          return c;
        })
      );

      current = Math.min(current, total);
      root.classList.add("route-on");
      draw(true);
    }

    // The tip of the line sits at 62% of the viewport height.
    function targetLength() {
      if (!started || !ys.length) return 0;
      const y = scrollY + innerHeight * 0.62 - mainTop;
      if (y <= ys[0]) return 0;
      let lo = 0;
      let hi = ys.length - 1;
      if (y >= ys[hi]) return total;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (ys[mid] < y) lo = mid + 1;
        else hi = mid;
      }
      return lens[lo];
    }

    // The line leans towards the mouse when it passes nearby, then springs back.
    const SIGMA = 70;
    let pointer = null; // last pointer position in viewport coordinates
    let px = 0;
    let py = 0;
    let bend = 0;
    let bent = false;

    function offsetAt(x, y) {
      if (!bend) return [0, 0];
      const dx = px - x;
      const dy = py - y;
      const f = Math.exp(-(dx * dx + dy * dy) / (2 * SIGMA * SIGMA)) * 0.6 * bend;
      return [dx * f, dy * f];
    }

    function pulse(s) {
      for (const delay of [0, 180]) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "pulse");
        c.setAttribute("cx", s.x);
        c.setAttribute("cy", s.y);
        c.setAttribute("r", "8");
        c.style.animationDelay = `${delay}ms`;
        c.addEventListener("animationend", () => c.remove());
        stationLayer.prepend(c);
      }
    }

    function draw(snap = false) {
      if (!xs.length) {
        frame = 0;
        return;
      }
      const target = targetLength();
      current = snap ? target : current + (target - current) * 0.14;
      if (Math.abs(target - current) < 0.5) current = target;

      // Pointer, smoothed, in the line's own coordinates.
      const want = pointer ? 1 : 0;
      let chasing = false;
      if (pointer) {
        const m = main.getBoundingClientRect();
        const tx = pointer.x - m.left;
        const ty = pointer.y - m.top;
        if (!bend) {
          px = tx;
          py = ty;
        }
        px += (tx - px) * 0.2;
        py += (ty - py) * 0.2;
        chasing = Math.abs(tx - px) + Math.abs(ty - py) > 0.5;
      }
      bend += (want - bend) * 0.1;
      if (Math.abs(want - bend) < 0.005) bend = want;

      if (bend) {
        let d = "";
        for (let i = 0; i < xs.length; i++) {
          const [ox, oy] = offsetAt(xs[i], ys[i]);
          d += `${i ? "L" : "M"}${(xs[i] + ox).toFixed(1)} ${(ys[i] + oy).toFixed(1)}`;
        }
        path.setAttribute("d", d);
        bent = true;
      } else if (bent) {
        path.setAttribute("d", dstr);
        bent = false;
      }

      path.style.strokeDashoffset = total - current;

      // Tip of the line, read from the samples (no layout work per frame).
      const f = current / 4;
      const i = Math.min(Math.floor(f), xs.length - 1);
      const j = Math.min(i + 1, xs.length - 1);
      const tx = xs[i] + (xs[j] - xs[i]) * (f - i);
      const ty = ys[i] + (ys[j] - ys[i]) * (f - i);
      const [ox, oy] = offsetAt(tx, ty);
      traveller.setAttribute("cx", tx + ox);
      traveller.setAttribute("cy", ty + oy);
      svg.classList.toggle("moving", current > 1);

      for (const s of stations) {
        if (bend || s.moved) {
          const [sx, sy] = offsetAt(s.x, s.y);
          s.el.setAttribute("cx", s.x + sx);
          s.el.setAttribute("cy", s.y + sy);
          s.moved = bend > 0;
        }
        if (!s.done && current >= s.len - 1) {
          s.done = true;
          s.el.classList.add("reached");
          s.job.classList.add("reached");
          pulse(s);
          decode(qs("h3", s.job));
        }
      }

      const moving = current !== target || bend !== want || chasing;
      frame = moving ? requestAnimationFrame(() => draw()) : 0;
    }

    const kick = () => {
      if (!frame) frame = requestAnimationFrame(() => draw());
    };

    addEventListener("scroll", kick, { passive: true });
    if (finePointer) {
      addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerType !== "mouse") return;
          pointer = { x: e.clientX, y: e.clientY };
          kick();
        },
        { passive: true }
      );
      root.addEventListener("mouseleave", () => {
        pointer = null;
        kick();
      });
    }
    let resizeTimer = 0;
    new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(build, 120);
    }).observe(main);

    // Measure once the intro has settled (the full stop is still moving before that).
    setTimeout(() => {
      document.fonts.ready.then(() => {
        build();
        started = true;
        kick();
      });
    }, INTRO_MS);
  }

  /* ---------- 4. Pointer effects (mouse only) ---------- */

  function tilt(el, max = 6) {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--rx", `${(-y * 2 * max).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(x * 2 * max).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    });
  }

  function magnetic(el, pull = 6) {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.translate = `${clamp(dx * 0.3, -pull, pull)}px ${clamp(dy * 0.4, -pull, pull)}px`;
    });
    el.addEventListener("pointerleave", () => {
      el.style.translate = "0 0";
    });
  }

  /* ---------- 5. Sections: label ticks and staggered skill rows ---------- */

  function observeSections() {
    qsa(".skills dl > div").forEach((row, i) => row.style.setProperty("--i", i));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -15% 0px" }
    );
    qsa("main > section:not(.hero)").forEach((s) => io.observe(s));
    root.classList.add("obs");
  }

  splitName();
  route();
  observeSections();
  if (finePointer) {
    weightFollow();
    qsa(".tilt").forEach((el) => tilt(el));
    qsa(".contact-line a").forEach((el) => magnetic(el));
  }
})();
