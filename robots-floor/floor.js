/* Tap a robot: it comes to the front. Arrows, swipe or the arrow keys go to the next, the back key leads back to all of them.
   Without this file every robot is a plain link to its line under "All the numbers". */
(() => {
  const D = JSON.parse(document.getElementById("bots").textContent), box = document.querySelector(".one"), $ = s => box.querySelector(s), line = id => document.querySelector(`.bot[data-id="${id}"]`), nums = document.querySelector(".nums");
  box.hidden = false; const calm = matchMedia("(prefers-reduced-motion:reduce)"); let at = -1;
  const strip = $(".strip"), lay = () => strip.firstChild || strip.append(...D.map(d => { const i = new Image(); i.src = d.small; i.alt = ""; i.style.cssText = `--w:${d.w};--h:${d.h}`; return i; }));
  const big = d => { const i = new Image(); i.src = d.big; return i; };
  function fill(n) {
    lay(); at = n; const d = D[n], pic = $(".stage img"); pic.src = d.small; pic.alt = d.alt; pic.style.viewTransitionName = "bot";
    if (d.big !== d.small) { const b = big(d); b.decode().then(() => { if (at === n) pic.src = d.big; }).catch(() => {}); }
    $("h2").textContent = d.say; $(".name").textContent = d.name; $(".price").textContent = d.price; $(".size").textContent = d.size;
    for (const [q, x] of [[".what", d.more], [".cost", d.cost]]) { $(q).textContent = x; $(q).hidden = !x; }
    const a = $(".buy a"); a.textContent = d.go; a.href = d.url || "#"; a.rel = d.paid ? "sponsored nofollow noopener" : "noopener"; $(".buy").hidden = !d.url; $(".buy span").textContent = d.paid ? "Paid link" : "";
    $(".pays").hidden = !d.paid; const u = $(".up"), v = u.firstChild; u.hidden = !d.up; v.textContent = d.up ? "What a US store asks, and its warranty" : ""; v.href = "#" + (d.up || "");
    $(".prev").disabled = false; [...strip.children].forEach((i, k) => i.classList.toggle("on", k === n));
  }
  const move = f => { if (!document.startViewTransition || calm.matches || document.hidden) { f(); return Promise.resolve(); } return document.startViewTransition(f).finished.catch(() => {}); };
  const mark = (id, on) => { const i = line(id)?.querySelector("img"); if (i) i.style.viewTransitionName = on ? "bot" : ""; };
  function open(n, push) {
    const id = D[n].id; mark(id, true); if (push) history.pushState({ bot: id }, "", "#" + id);
    move(() => { mark(id, false); fill(n); if (!box.open) { box.showModal(); box.focus(); } box.scrollTop = 0; });
  }
  function shut() { if (!box.open) return; const id = D[at].id; move(() => { $(".stage img").style.viewTransitionName = ""; box.close(); mark(id, true); }).then(() => mark(id, false)); line(id)?.focus({ preventScroll: true }); }
  const leave = () => { if (history.state && history.state.bot) history.back(); else { history.replaceState(null, "", location.pathname); shut(); } };
  const step = k => { const n = (at + k + D.length) % D.length; history.replaceState(history.state, "", "#" + D[n].id); fill(n); const p = $(".stage img"); if (!calm.matches && p.animate) p.animate([{ transform: `translateX(${k * 60}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.3,1)" }); };
  document.querySelectorAll(".bot").forEach(a => a.addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(D.findIndex(d => d.id === a.dataset.id), true); }));
  $(".up a").onclick = e => { e.preventDefault(); const r = document.getElementById(D[at].up); history.replaceState(null, "", "#" + r.id); shut(); setTimeout(() => r.scrollIntoView({ block: "center" }), calm.matches ? 0 : 560); };      // the table further up on this page
  $(".prev").onclick = () => step(-1); $(".next").onclick = () => step(1); $(".all").onclick = leave;
  box.addEventListener("cancel", e => { e.preventDefault(); leave(); });
  box.addEventListener("keydown", e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
  let x0 = null, y0 = 0; box.addEventListener("touchstart", e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1); }, { passive: true });
  // an address like #unitree-g1, from another page or a search engine; #row-... leads into the numbers
  function look() { const h = location.hash.slice(1), n = D.findIndex(d => d.id === h); if (n >= 0) { if (box.open) fill(n); else open(n, false); } else { shut(); const r = h && document.getElementById(h); if (r && nums.contains(r)) { nums.open = true; r.scrollIntoView(); } } }
  addEventListener("popstate", look); look();
  D.forEach((d, n) => line(d.id)?.addEventListener("pointerenter", () => { if (d.big !== d.small) big(d); }, { once: true }));
})();
