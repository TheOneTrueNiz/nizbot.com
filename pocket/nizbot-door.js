/* NizBot Pocket: the front door. Your games, large and in rows; add, continue, rename, delete, copy the saves. SPDX-License-Identifier: GPL-3.0-or-later
   Drawn by Lens, built by Plex. Names come out of files: they are only ever set as text, never as HTML. */
(() => {
  const APP = window.NizbotApp || null;                                                // the Android app: the page lies inside it, and it can write a file
  const S = NizbotStore, W = NizbotWords, root = document.getElementById("door"), standalone = matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || navigator.standalone === true;
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), still = matchMedia("(prefers-reduced-motion: reduce)");
  const ICON = { back: '<path d="M15 5l-7 7 7 7"/>', out: '<path d="M12 4v11M8 11l4 4 4-4M5 19h14"/>', in: '<path d="M12 15V4M8 8l4-4 4 4M5 19h14"/>', home: '<path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM12 9v6M9 12h6"/>', page: '<path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6"/>', shelf: '<path d="M4 5h7v6H4zM13 5h7v6h-7zM4 14h16M4 18h16"/>', play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', plus: '<path d="M12 5v14M5 12h14"/>', more: '<path d="M5 7h14M5 12h14M5 17h9"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', save: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/>', bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>', tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', cross: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>', two: '<circle cx="7.5" cy="15.5" r="4"/><circle cx="16.5" cy="8.5" r="4"/>', fast: '<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>', lines: '<path d="M5 7h14M5 12h14M5 17h14"/>' };
  const CORE = { nes: "nestopia", sms: "smsplus", md: "clownmdemu" }, SCHEME = { sms: "nes", md: "segaMD" }, system = ext => ({ gbc: "gb", gen: "md" })[ext] || ext;

  // el("button.main", { onclick }, ...children): text children become text, nothing is ever parsed
  function el(what, props = {}, ...kids) {
    const [tag, ...cls] = what.split("."), e = document.createElement(tag); if (cls.length) e.className = cls.join(" ");
    for (const [k, v] of Object.entries(props)) if (k in e) e[k] = v; else e.setAttribute(k, v);
    e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false)); return e;
  }
  const icon = k => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };
  const round = (k, label, onclick, more = "") => el("button.round" + more, { type: "button", "aria-label": label, onclick }, icon(k));
  const main = (k, text, onclick) => el("button.main", { type: "button", onclick }, k && icon(k), el("span", {}, text));
  const line = (k, text, onclick, bad) => el("button.do" + (bad ? ".bad" : ""), { type: "button", onclick }, icon(k), text);
  const say = (() => { let t; return (text, ms = 6000) => { const p = document.getElementById("note"); p.textContent = text; clearTimeout(t); if (ms) t = setTimeout(() => { p.textContent = ""; }, ms); }; })();
  const plain = x => x && x.plain ? x.message : (console.warn(x), "That did not work. Please try it once more.");

  /* sheets: one at a time; the way back closes it, a tap beside it too */
  let shut = null;
  function sheet(fill) {                                                               // gives what close(value) was called with, null when it was just closed
    if (shut) shut(null); say("", 0);                                                  // the note would lie over the keys of the sheet
    return new Promise(end => {
      const was = document.activeElement, dim = el("div.dim", { onclick: () => close(null) }), box = el("div.sheet", { role: "dialog", "aria-modal": "true", tabindex: "-1" });
      const key = ev => { if (ev.key === "Escape") close(null); };
      function close(v, back = true) { if (shut !== gone) return; shut = null; dim.remove(); box.remove(); root.inert = false; removeEventListener("keydown", key); if (was && was.isConnected) was.focus({ preventScroll: true });
        if (back && history.state === "sheet") { addEventListener("popstate", () => end(v), { once: true }); history.back(); } else end(v); }     // only then: the next sheet must not be taken for this one
      const gone = v => close(v); gone.byBack = () => close(null, false); shut = gone;
      box.append(...fill(v => close(v)).flat().filter(Boolean)); const h = box.querySelector("h2"); if (h) { h.id = "sheet-name"; box.setAttribute("aria-labelledby", h.id); }
      document.body.append(dim, box); root.inert = true; box.focus({ preventScroll: true }); addEventListener("keydown", key); history.pushState("sheet", "");
    });
  }
  const ask = (title, text, no, yes, bad) => sheet(close => [el("h2", {}, title), el("p", {}, text), el("div.pair", {}, el("button.quiet", { type: "button", onclick: () => close(false) }, no), el(bad ? "button.gone" : "button.main", { type: "button", onclick: () => close(true) }, yes))]);

  /* pictures: only of tiles that come near the screen */
  let urls = [];
  const near = new IntersectionObserver(all => { for (const x of all) if (x.isIntersecting) { near.unobserve(x.target); x.target.draw(); } }, { rootMargin: "300px" });
  function face(g, name) {
    const f = el("span.face"), drawn = el("span.drawn", {}, el("i", {}, "." + g.ext), el("span", {}, name)); drawn.style.setProperty("--h", W.hue(g.id)); f.append(drawn);
    if (g.played) { f.draw = async () => { const p = await S.picture(g.id).catch(() => null); if (!p || !f.isConnected) return; const u = URL.createObjectURL(new Blob([p], { type: "image/png" })); urls.push(u); const img = el("img", { alt: "", src: u }); await img.decode().then(() => { f.replaceChildren(img); f.classList.add("has-picture"); if (f.shown) f.shown(img); }, () => { }); }; near.observe(f); }
    return f;
  }
  // the finger that held a tile still has to come off: that is no tap, whatever lies under it by then
  function deaf() { const eat = ev => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener("click", eat, true); addEventListener("pointerdown", () => removeEventListener("click", eat, true), { once: true, capture: true }); }
  function holdable(b, g, tap) {                                                       // a tap plays, holding opens the sheet; the right mouse key does too
    let t = 0, held = false, from = null; const stop = () => clearTimeout(t);
    const open = () => { stop(); if (held) return; held = true; if (from) deaf(); hold(g).catch(x => say(plain(x))).finally(() => { held = false; }); };
    b.addEventListener("pointerdown", ev => { held = false; from = [ev.clientX, ev.clientY]; stop(); if (ev.button === 0) t = setTimeout(open, 500); });
    b.addEventListener("pointermove", ev => { if (from && Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) > 10) stop(); });
    for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, () => { stop(); from = null; });
    b.addEventListener("contextmenu", ev => { ev.preventDefault(); open(); }); b.addEventListener("click", ev => { ev.preventDefault(); if (!held) tap(); }); return b;
  }

  /* the shelf */
  let games = [], names = new Map(), kind = "", front = null;                          // front: the game that lies in front
  const kindOf = g => system(g.ext), bar = plus => el("header.bar", {}, el("b", {}, "NizBot Pocket"), round("more", "Look, saves, licenses", info), plus && round("plus", "Add games", choose, ".add"));
  const tint = (box, img) => { try { const c = el("canvas", { width: 1, height: 1 }).getContext("2d"); c.drawImage(img, 0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data, k = Math.min(1, 120 / Math.max(r, g, b, 1)); box.style.setProperty("--c", `rgb(${r * k | 0} ${g * k | 0} ${b * k | 0})`); } catch (x) { } };
  function wheel() {
    const kinds = ["gba", "gb", "nes", "sms", "md"].filter(k => games.some(g => kindOf(g) === k)); if (!kinds.includes(kind)) kind = "";
    const deck = games.filter(g => !kind || kindOf(g) === kind), box = el("div.wheel"), turn = el("div.turn"), h1 = el("h1"), p = el("p"), go = main("play", "", () => play(front)), small = el("small");
    let at = -1, wait = 0;
    const cards = deck.map((g, i) => { const f = face(g, names.get(g.id)), c = holdable(el("button.card", { type: "button", "aria-label": names.get(g.id) }, f), g, () => i === at ? play(g) : turn.scrollTo({ left: i * c.offsetWidth, behavior: still.matches ? "auto" : "smooth" })); f.shown = img => { if (deck[at] === g) tint(box, img); }; return c; });
    turn.append(...cards);
    const now = () => {
      wait = 0; const w = cards[0].offsetWidth; if (!w) return; const x = turn.scrollLeft / w, i = Math.max(0, Math.min(deck.length - 1, Math.round(x)));
      if (!still.matches) for (let k = Math.max(0, i - 2); k <= Math.min(deck.length - 1, i + 2); k++) { const far = Math.min(1, Math.abs(k - x)); cards[k].style.setProperty("--s", 1 - far * .12); cards[k].style.setProperty("--o", 1 - far * .4); }
      if (i === at) return; at = i; const g = front = deck[i], when = W.played(g.played), img = cards[i].querySelector("img");
      box.style.setProperty("--c", `hsl(${W.hue(g.id)} 50% 30%)`); if (img) tint(box, img);
      h1.textContent = names.get(g.id); p.textContent = `.${g.ext}, ${when[0].toLowerCase()}${when.slice(1)}`; go.querySelector("span").textContent = g.played ? "Continue" : "Play"; small.textContent = deck.length > 1 ? `${i + 1} of ${deck.length}` : "";
    };
    turn.addEventListener("scroll", () => { wait ||= requestAnimationFrame(now); }, { passive: true });
    if (kinds.length > 1) box.append(el("div.kinds", {}, ["", ...kinds].map(k => el("button" + (k === kind ? ".on" : ""), { type: "button", "aria-pressed": String(k === kind), onclick: () => { kind = k; front = null; shelf(); } }, k ? "." + k : "All"))));
    box.append(turn, el("div.under", {}, h1, p, go, small));
    box.start = () => { const i = Math.max(0, deck.findIndex(g => front && g.id === front.id)); turn.scrollLeft = i * cards[0].offsetWidth; at = -1; now(); }; return box;
  }
  const row = r => el("section.row", {}, el("h2", {}, r.name), el("div.slide", {}, r.games.map(g => holdable(el("button.tile", { type: "button", "aria-label": "Play " + names.get(g.id) }, face(g, names.get(g.id)), el("span.name-below", {}, names.get(g.id))), g, () => play(g)))));
  let wheelNow = null;
  function shelf() {
    near.disconnect(); urls.splice(0).forEach(u => URL.revokeObjectURL(u)); names = W.titles(games); wheelNow = null; const y = scrollY;
    if (!games.length || homeFirst()) { empty(); return; }
    const rows = games.length > 3 ? W.shelves(games).rows : []; wheelNow = wheel();
    root.replaceChildren(el("div.mix" + (rows.length ? "" : ".alone"), {}, bar(true), wheelNow, rows.map(row), el("p.hint", {}, "Hold a game to rename or delete it."))); wheelNow.start(); scrollTo(0, y);
  }
  addEventListener("resize", () => { if (wheelNow && wheelNow.isConnected) wheelNow.start(); });
  async function load() { games = await S.games(); shelf(); const r = window.NizbotReplay.kept(); if (r && r.fresh) { window.NizbotReplay.seen(); await mine(); } }
  /* the noted keys of the last game: given to us by the player's own tap, kept, or deleted */
  let gift = false;                                                                    // the next file the app reports as saved is the one with the keys
  async function mine() {
    const r = window.NizbotReplay.kept(); if (!r) return; const s = Math.round(r.pictures / 59.7275), long = s < 90 ? s + " seconds" : Math.round(s / 60) + " minutes";
    const what = await sheet(close => [el("h2", {}, "Your keys are noted"), el("p.asked", {}, `${long} of play, on this phone only. In it: which key at which picture, nothing about you.`), line("out", "Give it to us", () => close("give")), line("bin", "Delete it", () => close("bin"), true), el("button.quiet", { type: "button", onclick: () => close(null) }, "Later")]);
    if (what === "bin") { window.NizbotReplay.drop(); say("Deleted."); }
    if (what === "give") { gift = !!APP; const f = window.NizbotReplay.file(); if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia("(pointer: coarse)").matches) await navigator.share({ files: [f] }).catch(() => {}); else { const a = el("a", { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); if (!APP) say("The file is in your downloads."); } }
  }
  /* games that come with Pocket: put on the shelf once, renewed when their file is; one that was deleted stays away until it is asked back */
  const gone = to => { const l = keep("nizbot-house-gone").split(" ").filter(Boolean); if (to) keep("nizbot-house-gone", to(l).join(" ")); return l; };
  async function house() {
    let fresh = false; const have = new Map((await S.games()).map(g => [g.id, g]));
    for (const h of window.NizbotHouse || []) try {
      if (gone().includes(h.id) || have.has(h.id) && have.get(h.id).house >= h.version) continue;
      const r = await fetch(h.file); if (r.ok) fresh = await S.house(h, new Uint8Array(await r.arrayBuffer())) || fresh;
    } catch (x) { console.warn("NizBot Pocket: a game of the house could not be put on the shelf.", x); }           // next time
    if (fresh && !running) await load();
  }

  let tryHere = false;
  const homeFirst = () => iphone && !standalone && !tryHere && games.every(g => g.house && !g.played);      // nothing of theirs here yet: on an iPhone the home screen has a shelf of its own
  async function empty() {
    const shot = el("img.shot", { alt: "", src: "first.png" }), old = await S.oldOnes().catch(() => 0); if (games.length && !homeFirst()) return;
    if (games.length && old) { tryHere = true; shelf(); return; }
    const add = main("plus", "Add your first game", choose), kept = old ? el("p.kept", {}, "Your saves from before are still here. Add the game again and it goes on.") : null;
    if (iphone && !standalone && !tryHere && !old) root.replaceChildren(bar(false), el("section.first.steps", {}, shot, el("div.say", {}, el("h1", {}, "First, put it on your home screen."), el("ol", {}, el("li", {}, "Tap Share, below"), el("li", {}, "Tap Add to Home Screen"), el("li", {}, "Open it from there and add your games")), el("button.main.quiet2", { type: "button", onclick: () => { tryHere = true; shelf(); } }, "Just try it here"))));
    else root.replaceChildren(bar(false), el("section.first", {}, shot, el("div.say", {}, el("h1", {}, "Bring your own games.", el("br"), "Play them anywhere."), kept, add)));
  }

  /* adding games */
  const file = document.getElementById("file"), copy = document.getElementById("copy"); let busy = false;
  function choose() { if (!busy) { file.value = ""; file.click(); } }
  const pick = all => sheet(close => {
    const on = new Set(all.keys()), go = main(null, "", () => close([...on])), count = () => { go.querySelector("span").textContent = `Add ${on.size} game${on.size === 1 ? "" : "s"}`; go.disabled = !on.size; };
    const rows = all.map((n, i) => { const b = el("button.pick.on", { type: "button", "aria-pressed": "true", onclick: () => { if (!on.delete(i)) on.add(i); b.classList.toggle("on", on.has(i)); b.setAttribute("aria-pressed", String(on.has(i))); count(); } }, el("span", {}, W.title(n), el("small", {}, "." + n.split(".").pop().toLowerCase())), el("i.tick", {}, icon("tick"))); return b; });
    count(); return [el("h2", {}, `${all.length} games in this .zip`), el("p", {}, "They stay on this device and go nowhere else."), el("div.picks", {}, rows), go];
  }).then(v => v || []);
  async function add(files) {
    if (busy || !files.length) return; busy = true; try { await addAll(files); } catch (x) { say(plain(x), 12000); } finally { busy = false; }
  }
  async function addAll(files) {
    const fresh = [], old = [], wrong = []; let twice = 0, last = null, n = 0;
    const got = async g => {
      say(`Adding ${++n === 1 ? "your game" : n + " games"} ...`, 0); const { id, isNew } = await S.add(g); last = id; if (isNew) fresh.push(id); else twice++;
      if (!isNew) return;
      const ext = g.name.split(".").pop().toLowerCase(), had = await S.saved({ id, ext }), mine = had ? null : await S.older(id, g.data).catch(() => null), o = had ? null : mine || await S.oldSave(g.name).catch(() => null);
      if (o) old.push({ id, ext, name: g.name, o, mine: !!mine });
    };
    for (const f of files) try { wrong.push(...await NizbotOpen.some(f, pick, got)); } catch (x) { wrong.push((files.length > 1 ? f.name + ": " : "") + plain(x)); }
    if (last) { games = await S.games(); front = games.find(g => g.id === (fresh[0] || last)) || null; kind = ""; shelf(); scrollTo(0, 0); S.keep(); }
    let used = "";
    // only a clear "Start fresh" leaves the old save out: taking it is a copy and breaks nothing
    if (old.length && false !== await (old.length === 1 && old[0].mine ? ask("Take your stars along?", "An older NizBot Stars on your shelf has a save. This one gets a copy of it, the older one keeps its own.", "Start fresh", "Take them along")
      : old.length === 1 ? ask("There is a save for this name. Use it?", `${W.title(old[0].name)} was played here before. The old save stays where it is.`, "Start fresh", "Use it")
      : ask(`There are saves for ${old.length} of these games. Use them?`, "They were played here before. The old saves stay where they are.", "Start fresh", "Use them"))) {
      for (const x of old) { await S.adopt(x.id, x.ext, x.o); try { for (const k of Object.keys(localStorage)) if (k.endsWith("-" + x.name)) localStorage.setItem(k.slice(0, -x.name.length) + `${x.id}.${x.ext}`, localStorage.getItem(k)); } catch (y) { } }     // their settings too
      used = old.length === 1 && old[0].mine ? " Your stars are in." : old.length === 1 ? " Your old save is in." : " Your old saves are in.";
    }
    say(wrong.length ? wrong.slice(0, 3).join(" ") + (wrong.length > 3 ? ` And ${wrong.length - 3} more.` : "") : !last ? "" : fresh.length ? (fresh.length === 1 ? "Added." : fresh.length + " games added.") + used : "It is on your shelf already.", wrong.length ? 12000 : 4000);
  }
  file.onchange = () => add([...file.files]);
  addEventListener("dragover", ev => ev.preventDefault()); addEventListener("drop", ev => { ev.preventDefault(); if (!document.documentElement.classList.contains("playing")) add([...ev.dataTransfer.files]); });

  /* holding a game */
  async function hold(g) {
    const name = names.get(g.id), kept = g.played ? `.${g.ext}, ${W.played(g.played).replace(/^P/, "p")}` : `.${g.ext}, not played yet`;
    const what = await sheet(close => [el("div.who", {}, face(g, name), el("div", {}, el("h2", {}, name), el("p", {}, kept))), main("play", g.played ? "Continue" : "Play", () => close("play")), line("pen", "Rename", () => close("name")), g.played ? line("save", "Delete the save, start over", () => close("save")) : null, (window.NizbotReplay.kept() || {}).id === g.id ? line("out", "Your noted keys", () => close("keys")) : null, line("bin", "Delete the game", () => close("game"), true)]);
    if (what === "keys") await mine();
    if (what === "play") play(g);
    if (what === "name") {
      const field = el("input.name", { type: "text", value: name, maxLength: 120, "aria-label": "Name", autocomplete: "off", spellcheck: false, enterKeyHint: "done" });
      const to = await sheet(close => { field.onkeydown = ev => { if (ev.key === "Enter") close(field.value); }; setTimeout(() => { field.focus(); field.select(); }, 50); return [el("h2", {}, "What shall it be called?"), field, el("div.pair", {}, el("button.quiet", { type: "button", onclick: () => close(null) }, "Cancel"), el("button.main", { type: "button", onclick: () => close(field.value) }, "Rename"))]; });
      if (to && to.trim() && to.trim() !== name) { await S.rename(g.id, to); front = g; await load(); }
    }
    if (what === "save" && await ask("Delete the save?", `${name} begins from the very start. There is no way back.`, "Keep it", "Delete", true)) { await One.clear(g.id); await S.removeSave(g); await S.forget(g.id); front = g; await load(); say("The save is gone."); }
    if (what === "game" && await ask(`Delete ${name}?`, g.house ? "It leaves the shelf. Its save stays, and you find the game again behind the small key." : "The game leaves this device. Its save and your place stay: add the game again and you go on from there.", "Keep it", "Delete", true)) { await One.clear(g.id); await S.removeGame(g.id); window.NizbotReplay.drop(g.id); if (g.house) gone(l => [...l, g.id]); await load(); say("The game is gone, its save is still here."); }
  }

  /* once before the very first game, and later behind the small key */
  const HOW = [["cross", "Slide your thumb across the cross. No need to lift it."], ["two", "Roll your thumb from B to A: both are pressed on the way."], ["fast", "Tap the two arrows: twice as fast, once more: four times, once more: normal. Or hold them for a moment."], ["lines", "The three lines open the menu. My games brings you back here."], ["tick", "Your place is kept by itself. Continue goes on right there."]];
  const how = last => sheet(close => [el("h2", {}, "How to play"), el("div.how", {}, HOW.map(([k, t]) => el("p", {}, icon(k), el("span", {}, t)))), main(last === "Play" ? "play" : null, last, () => close(true))]);
  const keep = (key, to) => { try { if (to !== undefined) localStorage.setItem(key, to); return localStorage.getItem(key) || ""; } catch (x) { return to || ""; } };

  /* playing */
  const One = window.NizbotOne; let running = null, asking = false;
  async function play(g) {
    if (running || !g) return; gift = false;
    if (!keep("nizbot-how") && matchMedia("(pointer: coarse)").matches) { keep("nizbot-how", "1"); if (!await how("Play")) return; }     // closed without Play: the shelf again, and it is not shown twice
    // a build of our own game that we want to watch again: asked before every game, and only when it begins from switching on
    let note = null; const R = window.NizbotReplay;
    if (R.any && !asking) try {
      asking = true; const d = await S.file(g.id).catch(() => null), sum = d && await R.may(d, await S.moment(g).catch(() => null)).catch(() => null);
      if (sum) {
        const yes = await sheet(close => [el("h2", {}, "May we keep which keys you press?"), el("p", {}, "It stays on this phone until you give it to us."), el("p.asked", {}, "Under 18: ask a parent first."), el("div.pair.same", {}, el("button.quiet", { type: "button", onclick: () => close(false) }, "No"), el("button.quiet", { type: "button", onclick: () => close(true) }, "Yes"))]);
        if (yes === null) return;                                                      // just closed: the shelf again
        if (yes) note = { sum, save: await S.cartridge(g).catch(() => null) };
      }
    } finally { asking = false; }
    if (running) return;
    running = {}; const data = await S.file(g.id).catch(() => null);
    if (data) await One.begin(g.id, elsewhere);                                        // before the save is read: another window with this game keeps it now and lets go
    // where to go on is read now, before the engine is there: once it starts it writes its store anew, and for a moment the save is missing in it. unread: not the same as "no place"
    let was = null, unread = false; try { was = await S.moment(g); } catch (x) { unread = true; }
    if (!data) { running = null; say("This game cannot be read anymore. Please add it again."); return; }
    // the engines may follow later (sw.js): without a network, and without the one this game needs, the player would only say "error"
    if (!APP && !navigator.onLine && window.caches && !await caches.match(new URL(`emulatorjs/data/cores/${CORE[system(g.ext)] || "mgba"}-legacy-wasm.data`, document.baseURI).href).catch(() => true)) {
      One.letGo(); running = null; say("This kind of game has not been loaded onto this device yet. Please start it once with a network, then it works without one.", 10000); return;
    }
    say("", 0); history.pushState("play", "");
    const sys = system(g.ext), skin = look(); document.documentElement.dataset.nizbotSkin = skin; document.documentElement.dataset.nizbotKeys = keep("nizbot-keys"); document.documentElement.classList.add("playing");
    Object.assign(window, { EJS_player: "#game", EJS_core: CORE[sys] || "mgba", EJS_controlScheme: SCHEME[sys] || sys, EJS_pathtodata: "emulatorjs/data/", EJS_gameUrl: URL.createObjectURL(new Blob([data])), EJS_gameName: `${g.id}.${g.ext}`, EJS_startOnLoaded: !iphone, EJS_CacheLimit: 0, EJS_disableAutoLang: false, EJS_color: "#6e52f5",
      EJS_Buttons: { exitEmulation: false }, EJS_shaders: NizbotLooks.ALL, EJS_defaultOptions: { "save-state-location": "browser" } });                      // Save State stays on this device
    // .nes: the outer 8 dots left and right were hidden behind a TV's frame, and many games leave rubbish there. The menu shows them again
    if (sys === "nes") Object.assign(window.EJS_defaultOptions, { "nestopia_overscan_h_left": "8", "nestopia_overscan_h_right": "8" });
    // An iPhone lets sound begin only right after a tap: there EmulatorJS shows its own start key once more (EJS_startOnLoaded above)
    // EmulatorJS leaves the keys off when a touch screen does not call itself a phone (a tablet, "Desktop site")
    if (matchMedia("(pointer: coarse)").matches) window.EJS_defaultOptions["virtual-gamepad"] = "enabled";
    // the engine writes "Fast-Forward." and the like over the game; our own sign on the key says it already
    window.EJS_ready = () => { const p = window.EJS_GameManager.prototype, config = p.getRetroArchCfg;
      /* The engine writes its save folder back to the store by itself, and takes what is missing in the folder for deleted. It did so while it was still reading the folder in:
         saves of all games went out of the store for some milliseconds, and for good if the page ended just then (found by Plumb). So: no writing back while it reads,
         and it never takes anything out; only Pocket deletes a save, when you say so. Not readable, four times: the game does not start, else it would begin without its save and write over it. */
      p.mountFileSystems = function () { return new Promise(done => {
        const F = this.FS, I = F.filesystems.IDBFS; this.mkdir("/data"); this.mkdir("/data/saves"); I.removeRemoteEntry = (store, path, ok) => ok(null);
        const put = I.storeRemoteEntry; I.storeRemoteEntry = (store, path, entry, ok) => /\.srm$/.test(path) && !(path.endsWith(`/${g.id}.srm`) && One.mine()) ? ok(null) : put(store, path, entry, ok);      // and writes only the save of the game that is played: another window may have a newer one of the others
        // one spoiled save of another game, or a folder nobody wrote down, must not close all games: it stays in the store as it is and is left out here. Only this game's own has to be readable
        const lay = I.storeLocalEntry; I.storeLocalEntry = (path, entry, ok) => { try { F.mkdirTree(path.slice(0, path.lastIndexOf("/"))); } catch (x) { } lay(path, entry, x => ok(x && path.endsWith(`/${g.id}.srm`) ? x : null)); };
        const m = F.mount(I, { autoPersist: true }, "/data/saves").mount; m.idbPersistState = "reading"; this.EJS.nizbotFolder = m;
        const read = left => F.syncfs(true, x => { if (!x) { m.idbPersistState = 0; (unread ? Promise.resolve() : S.moment(g).then(n => { was = n; }, () => { unread = true; })).then(done); } else if (left) setTimeout(read, 300, left - 1); else { console.warn("NizBot Pocket: the saves could not be read.", x); if (running) running.unread = true; this.EJS.failedToStart = true; } }); read(3);
      }); };
      p.getRetroArchCfg = function () { return config.call(this) + 'video_font_enable = "false"\n' + (/^gbc?$/.test(g.ext) ? 'aspect_ratio_index = "21"\n' : ""); }; };      // 21: square dots. mGBA reports 8:7 for a .gb, which left bars above and below
    window.EJS_onGameStart = async () => {
      NizbotLooks.use(window.EJS_emulator, sys, keep("nizbot-picture") || "Plain", text => { const n = document.getElementById("note"); n.classList.add("inplay"); say(text, 8000); setTimeout(() => n.classList.remove("inplay"), 8000); });
      // put in by hand: 4.2.3 takes every key it does not know for a mistake, also the ones it calls custom
      window.EJS_emulator.elements.menu.prepend(el("button.ejs_menu_button.nizbot-home", { type: "button", onclick: leave }, icon("shelf"), el("span.ejs_menu_text", {}, "My games")));
      if (note) try { running.replay = R.start(window.EJS_emulator, g.id, note.sum, note.save); } catch (x) { console.warn("NizBot Pocket: the keys are not noted.", x); }
      running.ready = (async () => {
        const order = unread ? 0 : was ? await NizbotKeep.goOn(window.EJS_emulator, was).catch(() => 0) : 1;
        running.keep = NizbotKeep(window.EJS_emulator, g, { quiet: order ? 0 : 6e4, mine: One.mine, lost: () => elsewhere(false) });
      })();
      await running.ready;
    };
    const s = el("script", { src: "emulatorjs/data/loader.js" });
    s.onerror = () => { s.remove(); running = null; document.documentElement.classList.remove("playing"); history.back(); say("EmulatorJS is missing: run make_app.py as the read me says and open the folder it writes.", 0); }; document.body.append(s); await started();
  }
  /* Until the game runs, the player's menu has no "My games" yet. If the engine does not come, or not all of it, this is the way back. */
  async function started() {
    const since = Date.now(), here = () => window.EJS_emulator; let bad = false; const lost = () => { if (!here()) bad = true; };
    addEventListener("unhandledrejection", lost); addEventListener("error", lost);
    while (running && !leaving && !(here() && here().started)) {
      await new Promise(r => setTimeout(r, 300)); const e = here(), broken = bad || e && e.failedToStart, late = Date.now() - since > 15000 && !document.querySelector(".ejs_start_button");
      if (!(broken || late) || document.getElementById("stuck")) continue;
      document.body.append(el("div", { id: "stuck", role: "alert" }, el("p", {}, running.unread ? "Your saves could not be read just now, so the game was not started. Nothing is lost. Please try again." : broken ? "This game could not be started. A part of the player did not arrive: with a network it works again." : "This takes long. The network may be slow."), main("shelf", "My games", () => { leaving = left = true; if (history.state === "play") { history.back(); setTimeout(() => location.reload(), 300); } else location.reload(); })));
    }
    removeEventListener("unhandledrejection", lost); removeEventListener("error", lost); const box = document.getElementById("stuck"); if (box && !leaving) box.remove();
  }
  /* The same game was begun in another window, and that one has it now. may: this window is still the owner, so save and place are kept once more, then it lets go.
     Otherwise it slept too long and what it holds is old: nothing is written. */
  async function elsewhere(may) {
    if (leaving) return;                                                               // already on the way to the shelf and still writing: the lock goes with the page, and mine() stops what comes too late
    if (!running) return One.letGo(); leaving = true; const e = window.EJS_emulator, slow = ms => new Promise(r => setTimeout(r, ms));
    try {
      if (running.replay) await Promise.race([running.replay.end("player"), slow(1000)]);
      if (running.ready && may) await Promise.race([running.ready.then(() => running.keep.stop(One.letGo)), slow(2600)]); else if (running.keep) running.keep.drop();
    } catch (x) { console.warn("NizBot Pocket: the game was not kept once more.", x); }
    if (running.keep) running.keep.drop(); One.letGo(); left = true; try { e && e.pause && e.pause(true); } catch (x) { }
    document.body.append(el("div", { id: "stuck", role: "alert" }, el("p", {}, "This game goes on in another window. Your save went with it."), main("shelf", "My games", () => location.reload())));
  }
  // back to the shelf: the moment is kept, then the page starts anew, because the engine cannot be started twice
  let leaving = false, left = false;
  async function leave() {
    if (leaving) return; leaving = true; document.documentElement.classList.add("leaving");
    if (running && running.replay) await Promise.race([running.replay.end("player"), new Promise(r => setTimeout(r, 2500))]);
    if (running && running.ready) await Promise.race([running.ready.then(() => running.keep.stop()), new Promise(r => setTimeout(r, 15000))]);      // save and place belong together: on a slow phone that takes its time
    left = true; if (history.state === "play") { history.back(); setTimeout(() => location.reload(), 300); } else location.reload();
  }
  addEventListener("popstate", () => { if (shut) shut.byBack(); else if (leaving) { if (left) location.reload(); } else if (running) leave(); });      // back once more while it is still writing: wait for it
  if (history.state) history.replaceState(null, "");                                   // reloaded in the middle of a game or a sheet

  /* behind the small key */
  const LOOKS = [["case-robot", "Robot"], ["case-glass", "Glass"], ["case-brass", "Brass"], ["case-walnut", "Walnut"]];              // each with its picture, look-NAME.webp, drawn by Lens
  const look = to => { try { if (to !== undefined) localStorage.setItem("nizbot-skin", to); to = localStorage.getItem("nizbot-skin"); } catch (x) { } return LOOKS.some(l => l[0] === to) ? to : LOOKS[0][0]; };     // a look that is gone, or none yet: the first
  const three = (key, list) => el("div.sizes", {}, list.map(([k, n]) => el("button" + (keep(key) === k ? ".on" : ""), { type: "button", "aria-pressed": String(keep(key) === k), onclick: ev => { keep(key, k); if (key === "nizbot-picture") NizbotLooks.again(); for (const x of ev.currentTarget.parentElement.children) { x.classList.toggle("on", x === ev.currentTarget); x.setAttribute("aria-pressed", String(x === ev.currentTarget)); } } }, n)));
  let install = null; addEventListener("beforeinstallprompt", ev => { ev.preventDefault(); install = ev; });
  async function info() {
    const sure = await S.keep(), looks = el("div.looks", {}, LOOKS.map(([k, n]) => el("button" + (look() === k ? ".on" : ""), { type: "button", "aria-pressed": String(look() === k), onclick: ev => { look(k); for (const x of looks.children) { x.classList.toggle("on", x === ev.currentTarget); x.setAttribute("aria-pressed", String(x === ev.currentTarget)); } } }, el("img", { src: `look-${k.slice(5)}.webp`, alt: "", width: 336, height: 155 }), n)));
    const phone = APP ? null : install ? line("home", "Put Pocket on the home screen", async () => { const p = install; install = null; p.prompt(); }) : iphone && !standalone ? el("p", {}, "In Safari tap Share, then Add to Home Screen. Opened from there it has a shelf of its own, so add your games there.") : !standalone && matchMedia("(pointer: coarse)").matches ? el("p", {}, "In your browser's menu tap Add to Home screen. It then starts like an app, also without a network.") : null, links = document.getElementById("links").content.cloneNode(true);
    if (APP) for (const a of links.querySelectorAll('a[href^="mailto:"]')) a.replaceWith(a.textContent);
    root.replaceChildren(el("main.info", {}, el("header", {}, round("back", "Back to your games", () => history.back()), el("h1", {}, "Pocket")), el("h2", {}, "Look"), looks,
      el("h2", {}, "Picture"), three("nizbot-picture", [["", "Plain"], ["Lines", "Lines"], ["CRT", "CRT"]]), el("p", {}, "Lines and CRT look like an old screen. Where a game is drawn too small for them, it stays plain."),
      el("h2", {}, "Keys"), three("nizbot-keys", [["small", "Small"], ["", "Normal"], ["large", "Large"]]), el("p", {}, "Large keys grow as far as your screen has room."), line("page", "How to play", () => how("Good")),
      ...(window.NizbotHouse || []).filter(h => gone().includes(h.id)).map(h => line("in", `Put ${W.title(h.name)} back on the shelf`, async () => { gone(l => l.filter(x => x !== h.id)); await house(); history.back(); })),
      el("h2", {}, "Your saves"), el("p", {}, APP ? "Games and saves live only in this app on this device. Removing the app removes them. Keep a copy somewhere safe." : "Games and saves live only in this browser on this device. " + (sure ? "It has promised to keep them." : "It may clear them when room runs short.") + " Keep a copy somewhere safe."), line("out", "Save a copy", saveCopy), line("in", "Bring a copy back", () => { copy.value = ""; copy.click(); }),
      phone && el("h2", {}, "On your phone"), phone, el("h2", {}, "About"), links));
    scrollTo(0, 0); wheelNow = null; history.pushState("info", ""); const back = () => { if (history.state === "info" || history.state === "sheet") return; removeEventListener("popstate", back); load(); }; addEventListener("popstate", back);
  }
  async function saveCopy() {
    try {
      const d = new Date(), f = new File([await S.copyOut()], `NizBot-Pocket-saves-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.zip`, { type: "application/zip" });
      if (APP) { const b = new Uint8Array(await f.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); gift = false; APP.save(f.name, btoa(s)); return; }     // it asks where, then calls saved()
      if (iphone && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }).catch(x => { if (x.name !== "AbortError") throw x; }); return; }     // a home screen app there cannot download
      const a = el("a", { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); say("The copy is in your downloads.");
    } catch (x) { say(plain(x)); }
  }
  copy.onchange = async () => {
    if (!copy.files[0]) return;
    try { const n = await S.copyIn(copy.files[0], list => ask(list.length === 1 ? `Replace the save of ${W.title(list[0])}?` : `Replace the saves of ${list.length} games?`, "There is another save here already. The one from the copy would take its place.", "Leave it", "Replace", true), One.clearAll); say(n ? `The saves of ${n} game${n === 1 ? " are" : "s are"} back.` : "Nothing had to be changed."); } catch (x) { say(plain(x)); }
  };

  /* on the home screen, and without a network: only where the browser allows it (https, or this computer itself). A new version waits until the
     page was closed everywhere, reloading is not enough: so it is offered, and never put under a running game */
  if (!APP && window.isSecureContext && navigator.serviceWorker) navigator.serviceWorker.register("sw.js").then(reg => {
    const watch = w => { if (w) w.addEventListener("statechange", see); }, see = () => {
      if (!reg.active || !reg.waiting || document.getElementById("fresh")) return;
      document.body.append(el("button.main", { id: "fresh", type: "button", onclick: ev => {
        const w = reg.waiting; if (!w) return location.reload(); w.addEventListener("statechange", () => { if (w.state === "activated") location.reload(); });
        ev.currentTarget.textContent = "One moment …"; ev.currentTarget.disabled = true; if (reg.active) reg.active.postMessage("stop"); w.postMessage("now");
      } }, "A new version is ready. Tap to use it."));
    };
    navigator.serviceWorker.ready.then(r => setTimeout(() => r.active.postMessage("rest"), 3000));          // the engines that are not here yet, for days without a network
    see(); watch(reg.installing); reg.addEventListener("updatefound", () => watch(reg.installing));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) see(); if (!document.hidden && !running) reg.update().catch(() => {}); });
  }).catch(() => {});

  document.documentElement.dataset.nizbotSkin = look();
  load().then(() => { house().catch(x => console.warn("NizBot Pocket: the games of the house stay as they are.", x)); }).catch(x => { console.warn(x); root.replaceChildren(bar(false), el("section.first", {}, el("img.shot", { alt: "", src: "first.png" }), el("div.say", {}, el("h1", {}, "This browser keeps nothing."), el("p.kept", {}, "Pocket needs a place for your games and saves. A private window does not give it one: please open it in a normal one.")))); });
  window.NizbotDoor = { add, load, saved: good => { const g = gift; gift = false; say(good ? g ? "The file with your keys is saved. Nobody gets it until you send it." : "The copy is saved." : (g ? "The file" : "The copy") + " could not be saved there. Please try another place."); } };
})();
