// Shared helpers: the "Email me" link (the address is never stored whole) and the light/dark toggle.
(() => {
  /* ---------- email ---------- */
  const P = ["hc.xmg", "myelsgnik"];
  const rev = (s) => s.split("").reverse().join("");
  const addr = () => rev(P[1]) + "@" + rev(P[0]);
  document.querySelectorAll("[data-email-box]").forEach((box) => {
    box.hidden = false;
    const open = box.querySelector('[data-email="open"]');
    const arm = () => { open.href = "mailto:" + addr(); };
    if (open) ["pointerdown", "focus", "click"].forEach((t) => open.addEventListener(t, arm));
  });

  /* ---------- theme ---------- */
  const root = document.documentElement;
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  const syncMeta = () => { const c = getComputedStyle(document.body).backgroundColor; metas.forEach((m) => { m.content = c; }); };
  const apply = (t, save) => {
    root.dataset.theme = t;
    if (save) { try { localStorage.setItem("theme", t); } catch {} }
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
      b.setAttribute("aria-pressed", String(t === "dark"));
      b.setAttribute("title", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    });
    requestAnimationFrame(syncMeta);
  };
  // a page can wrap the switch (e.g. in a view transition): listen for "kit:theme", preventDefault(), then call detail.apply()
  const toggle = (b) => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const ev = new CustomEvent("kit:theme", { cancelable: true, detail: { next, source: b, apply: () => apply(next, true) } });
    if (document.dispatchEvent(ev)) apply(next, true);
  };
  document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
    b.hidden = false;
    b.addEventListener("click", () => toggle(b));
  });
  if (root.dataset.theme) apply(root.dataset.theme, false);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    let saved = null; try { saved = localStorage.getItem("theme"); } catch {}
    if (!saved) apply(e.matches ? "dark" : "light", false);
  });
})();
