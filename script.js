// Mobile menu, header border on scroll, back-to-top, and current-section highlight.

const header = document.querySelector(".site-header");
const toggle = document.querySelector(".menu-toggle");
const nav = document.getElementById("site-nav");
const toTop = document.querySelector(".to-top");
const navLinks = [...nav.querySelectorAll('a[href^="#"]')];

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
}

toggle.addEventListener("click", () => {
  setMenu(toggle.getAttribute("aria-expanded") !== "true");
});

navLinks.forEach((link) => link.addEventListener("click", () => setMenu(false)));

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("is-open")) {
    setMenu(false);
    toggle.focus();
  }
});

function onScroll() {
  const y = window.scrollY;
  header.classList.toggle("is-scrolled", y > 8);
  toTop.classList.toggle("is-visible", y > 600);
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Mark the nav link for the section currently in view.
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const match = link.getAttribute("href") === `#${entry.target.id}`;
        if (match) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);

sections.forEach((section) => observer.observe(section));
