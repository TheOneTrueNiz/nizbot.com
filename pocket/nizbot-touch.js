/* NizBot Pocket: touch keys for EmulatorJS 4.2.3 - by NizBot.
   SPDX-License-Identifier: GPL-3.0-or-later
   Load it (with nizbot-touch.css) before EmulatorJS's loader.js. For the "gb", "gba" and "nes" systems, and for .sms on the "nes" pad. Without a touch screen it
   does one thing: it keeps the game's own save from being lost. One rule keeps keys from sticking: on every touch event the set of held keys is worked out again from
   the fingers that are on the glass, and only the difference is sent to the emulator. */
(() => {
  if (window.NizbotTouch) return;
  const CROSS = [4, 5, 6, 7];                       // up, down, left, right (RetroPad numbers, as EmulatorJS uses them)
  const FACE = [["b_a", 8], ["b_b", 0]];
  const PILL = [["b_select", 2], ["b_start", 3], ["b_l", 10], ["b_r", 11], ["b_speed_fast", 27], ["b_speed_slow", 29], ["b_speed_rewind", 28]];
  const DEAD = 10, REACH = 1.7, MIN_MS = 40;       // px at the cross center; A/B reach in radii; shortest press the game can see
  const TURN = matchMedia("(orientation: portrait)");
  const coarse = () => matchMedia("(pointer: coarse)").matches;

  let e = null, pad = null;
  const fingers = new Map();                        // touch id -> "cross" | "face" | a pill's key number
  const down = new Map();                           // key -> time it was pressed
  let want = new Set();

  const at = (el, t) => { const r = el.getBoundingClientRect(); return [t.clientX - r.left - r.width / 2, t.clientY - r.top - r.height / 2, r.width / 2]; };

  function keysFor(kind, t) {
    if (kind === "cross") {
      const [x, y] = at(pad.querySelector(".ejs_dpad_main"), t), ax = Math.abs(x), ay = Math.abs(y), k = [];
      if (Math.hypot(x, y) < DEAD) return k;
      if (ax > ay * .6) k.push(x < 0 ? CROSS[2] : CROSS[3]);
      if (ay > ax * .6) k.push(y < 0 ? CROSS[0] : CROSS[1]);
      return k;
    }
    if (kind === "face") return FACE.filter(([c]) => { const [x, y, r] = at(pad.querySelector("." + c), t); return Math.hypot(x, y) <= r * REACH; }).map(f => f[1]);
    return [kind];
  }

  function show(key, on) {
    const i = CROSS.indexOf(key);
    if (i >= 0) pad.querySelector(".ejs_dpad_main").classList.toggle(`ejs_dpad_${["up", "down", "left", "right"][i]}_pressed`, on);
    else pad.querySelector("." + [...FACE, ...PILL].find(p => p[1] === key)[0]).classList.toggle("ejs_virtualGamepad_button_down", on);
  }
  function release(key) { if (want.has(key) || !down.has(key)) return; down.delete(key); e.gameManager.simulateInput(0, key, 0); }
  function hold(next, now) {
    const old = want; want = next;
    for (const k of old) if (!next.has(k)) { show(k, false); const wait = now ? 0 : MIN_MS - (performance.now() - down.get(k)); if (wait > 0) setTimeout(release, wait, k); else release(k); }
    for (const k of next) if (!old.has(k)) { show(k, true); if (!down.has(k)) e.gameManager.simulateInput(0, k, 1); down.set(k, performance.now()); }
  }
  function letGo() { fingers.clear(); if (e && pad) { hold(new Set(), true); for (const k of [...down.keys()]) release(k); } }

  function kindOf(target) {
    const p = PILL.find(q => target.closest("." + q[0])); if (p) return p[1];
    const box = target.closest(".ejs_virtualGamepad_left, .ejs_virtualGamepad_right");   // these swap in left-handed mode
    return box ? box.querySelector(".ejs_dpad_main") ? "cross" : "face" : null;
  }
  function onPad(ev) {
    ev.preventDefault(); ev.stopPropagation();
    if (ev.type === "touchstart") for (const t of ev.changedTouches) { const k = kindOf(t.target); if (k !== null) fingers.set(t.identifier, k); }
    const next = new Set(), here = new Set();
    for (const t of ev.touches) if (fingers.has(t.identifier)) { here.add(t.identifier); for (const k of keysFor(fingers.get(t.identifier), t)) next.add(k); }
    for (const id of fingers.keys()) if (!here.has(id)) fingers.delete(id);
    hold(next);
  }

  // the menu: opens on its button, stays until its button, an action in it, or a tap outside it
  const isOpen = () => !e.elements.menu.classList.contains("ejs_menu_bar_hidden");
  function onParent(ev) {
    const t = ev.target; if (e !== window.EJS_emulator) return;      // the page is starting another game
    if (t.closest(".ejs_virtualGamepad_open")) {
      ev.preventDefault(); ev.stopPropagation();
      if (ev.type === "touchstart") { letGo(); if (isOpen()) e.menu.close(); else e.menu.open(true); }
    } else if (t.closest(".ejs_menu_bar, .ejs_popup_container, .ejs_context_menu, .ejs_virtualGamepad_parent")) return;
    else { ev.preventDefault(); if (ev.type === "touchstart" && isOpen()) { ev.stopPropagation(); if (e.closeSettingsMenu) e.closeSettingsMenu(); e.menu.close(); } }
  }

  function attach(em) {
    e = em; pad = e.virtualGamepad; const parent = e.elements.parent, o = { capture: true, passive: false };
    parent.classList.add("nizbot-on"); const sms = e.getCore() === "smsplus"; parent.dataset.nizbotSystem = sms ? "sms" : e.getControlScheme();
    if (sms) for (const [c, t] of [["b_b", "1"], ["b_a", "2"], ["b_start", "Pause"]]) pad.querySelector("." + c).textContent = t;   // plays with the "nes" pad
    for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"]) { pad.addEventListener(type, onPad, o); parent.addEventListener(type, onParent, o); }
    e.elements.menu.addEventListener("click", ev => { const b = ev.target.closest(".ejs_menu_button"); if (b && b.parentElement === e.elements.menu) e.menu.close(); });
    e.menu.close();                                 // EmulatorJS opens it for 3 s at every start
    dispatchEvent(new Event("resize"));             // the picture has a new box: tell the core
  }

  // A phone call can take the sound away from the page (an iPhone does). The cores keep time by the sound: without it the game stands still, and
  // nothing in 4.2.3 brings it back. So the sound is asked for again: on coming back, on every touch or key, and now and then by itself.
  function wake() {
    const em = window.EJS_emulator, al = em && em.Module && em.Module.AL, a = al && al.currentCtx && al.currentCtx.audioCtx;
    if (a && !document.hidden && a.state !== "running" && a.state !== "closed") a.resume().catch(() => {});
  }
  for (const t of ["touchend", "pointerup", "keydown", "focus", "pageshow"]) addEventListener(t, wake, true);
  document.addEventListener("visibilitychange", wake); setInterval(wake, 1000);

  document.addEventListener("visibilitychange", () => { if (document.hidden && e) { letGo(); try { e.gameManager.saveSaveFiles(); } catch (x) {} } });
  addEventListener("pagehide", letGo);
  TURN.addEventListener("change", letGo);
  setInterval(() => {
    const em = window.EJS_emulator; if (!em || em === e || !em.started || !["gb", "gba", "nes"].includes(em.getControlScheme())) return;
    // With or without a touch screen: 4.2.3 unmounts the save folder on exit and reload while it is still being stored; the
    // browser's copy then ends up empty and the game's own save is lost. Leaving it mounted costs nothing: the page is going.
    em.gameManager.FS.unmount = () => {};
    if (coarse()) attach(em);
  }, 200);
  window.NizbotTouch = { version: "0.7.1", held: () => [...want] };
})();
