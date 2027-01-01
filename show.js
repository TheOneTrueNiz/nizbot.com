// The card pictures come shortly before they are needed; the browser's own "lazy" fetched all four at once.
(() => {
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.src = e.target.dataset.src; near.unobserve(e.target); } }), { rootMargin: "500px 0px" });
  document.querySelectorAll("img[data-src]").forEach((i) => near.observe(i));
})();
// The film comes only when it costs nobody anything: no wish for less motion, no data saver, no slow line, page loaded, picture on screen.
// Its buttons come with it. The sound is fetched only after a press on "Sound on", and nothing is remembered.
(() => {
  const h = document.querySelector(".hero"), c = navigator.connection || {};
  const film = h && (matchMedia("(max-width:760px)").matches ? h.dataset.filmPhone : h.dataset.film);
  if (!film || matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(min-width:761px) and (max-height:500px)").matches || c.saveData || /2g|3g/.test(c.effectiveType || "")) return;
  const v = document.createElement("video"), bar = document.createElement("div"), LEN = 17.5, SPARE = .5; let stopped = false, seen = true, want = false, busy = false, rounds = 0, ctx, sound, now, zero = 0;
  const button = (words, press) => { const b = document.createElement("button"); b.type = "button"; b.textContent = words; b.onclick = press; bar.append(b); return b; };
  const runs = () => !stopped && seen && !document.hidden;
  const hush = () => { if (!now) return; const { n, g } = now, t = ctx.currentTime; now = null; v.playbackRate = 1; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .3); n.stop(t + .35); };
  const sing = () => { ctx.resume(); const n = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; n.buffer = sound; n.loop = true; n.loopStart = SPARE; n.loopEnd = SPARE + LEN;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .3); n.connect(g).connect(ctx.destination); zero = t - v.currentTime % LEN; n.start(t, SPARE + v.currentTime % LEN); now = { n, g }; };
  // picture and sound start and stop together; the sound fades and begins again where the picture is
  const set = () => { runs() ? v.play().catch(() => {}) : v.pause(); if (runs() && want && sound) now || sing(); else hush(); };
  // the picture runs a hair faster or slower until it is with the sound again; far apart, the sound begins anew
  const together = () => { if (!now || ctx.state !== "running") return; let d = (ctx.currentTime - zero) % LEN - v.currentTime; if (d > LEN / 2) d -= LEN; if (d < -LEN / 2) d += LEN;
    if (Math.abs(d) > 1) { hush(); set(); } else v.playbackRate = Math.abs(d) < .06 ? 1 : d > 0 ? 1.05 : .95; };
  const go = () => {
    v.muted = v.playsInline = true; v.setAttribute("aria-hidden", "true"); v.src = film; bar.className = "film";
    if (h.dataset.sound) { const b = button("Sound on", async () => {
      if (busy) return; want = !want; rounds = 0; b.textContent = want ? "Sound off" : "Sound on"; if (want && stopped) { stopped = false; pause.textContent = "Pause"; }
      if (want && !sound) { busy = true; try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); const r = await fetch(h.dataset.sound); if (!r.ok) throw 0; sound = await ctx.decodeAudioData(await r.arrayBuffer()); }
        catch (e) { want = false; b.textContent = "No sound right now"; } busy = false; }
      set(); }); }
    const pause = button("Pause", () => { stopped = !stopped; rounds = 0; pause.textContent = stopped ? "Play" : "Pause"; set(); });
    // silent it plays twice and rests on its last frame; with the sound on it goes on until somebody stops it
    v.onended = () => { if (want || ++rounds < 2) { v.currentTime = 0; v.play().catch(() => {}); } else { stopped = true; pause.textContent = "Play"; set(); } };
    v.oncanplay = () => { v.oncanplay = null; h.querySelector("picture").after(v); v.play().then(() => { v.style.opacity = 1; h.append(bar); setInterval(together, 500); new IntersectionObserver((e) => { seen = e[0].isIntersecting; set(); }).observe(h); document.addEventListener("visibilitychange", set); }, () => v.remove()); };
  };
  addEventListener("load", () => setTimeout(go, 400));
})();
