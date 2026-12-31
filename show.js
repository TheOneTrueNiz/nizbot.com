// The card pictures come shortly before they are needed; the browser's own "lazy" fetched all four at once.
(() => {
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.src = e.target.dataset.src; near.unobserve(e.target); } }), { rootMargin: "500px 0px" });
  document.querySelectorAll("img[data-src]").forEach((i) => near.observe(i));
})();
// The film comes only when it costs nobody anything: no wish for less motion, no data saver, no slow line, picture on screen, page loaded.
(() => {
  const h = document.querySelector(".hero"), c = navigator.connection || {};
  const film = h && (matchMedia("(max-width:760px)").matches ? h.dataset.filmPhone : h.dataset.film);
  if (!film || matchMedia("(prefers-reduced-motion: reduce)").matches || c.saveData || /2g|3g/.test(c.effectiveType || "")) return;
  const go = () => { const v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.setAttribute("aria-hidden", "true"); v.src = film; v.oncanplay = () => { v.oncanplay = null; h.querySelector("picture").after(v); v.play().then(() => { v.style.opacity = 1; }, () => v.remove()); };
    new IntersectionObserver((e) => e[0].isIntersecting ? v.play().catch(() => {}) : v.pause()).observe(h); };
  addEventListener("load", () => setTimeout(go, 400));
})();
