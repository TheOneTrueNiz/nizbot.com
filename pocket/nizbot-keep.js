/* NizBot Pocket: keeps the last moment of a running game, so "Continue" goes on where you stopped. SPDX-License-Identifier: GPL-3.0-or-later
   A phone may end a page at any time once it is out of sight, and says so only once: when it is hidden. So the moment is taken right
   there, after five seconds and then every 30 while you play, in case nothing is said at all.
   quiet: for so many ms no moment is written, only the cartridge's own save. Give 60000 when goOn gave 0: else a kept moment that did not load this once would be
   overwritten by the start of the game, and be gone. */
window.NizbotKeep = (emu, game, { store = NizbotStore, quiet = 0, mine = () => true, lost } = {}) => {
  const m = emu.gameManager; let ended = false, busy = null, again = false, picture = null, looking = false, over = false, going = false, owed = false, last = Date.now();      // owed: only the cartridge's save was written, the moment comes when the quiet time is over
  const since = Date.now() + quiet;
  async function write() {
    do {
      again = false;
      // the game's own save and the state are read in one go, and nothing newer is read until both are stored: they always belong together
      const can = m.supportsStates(), early = Date.now() < since; if (!going) m.functions.saveSaveFiles(); let state = can ? m.getState() : null; if (state && !going) mend(state);
      // leaving: the moment is the one of the tap. Then 24 pictures go by: mGBA hands out a save only some 15 pictures after the game last wrote (measured by Plumb)
      if (going) { const n = m.getFrameNum(), end = Date.now() + 2500; while (!emu.paused && Date.now() < end && m.getFrameNum() - n < 24) await new Promise(r => setTimeout(r, 16)); m.functions.saveSaveFiles(); if (state && m.getFrameNum() - n < 24) mend(state); }      // stood still in the pause
      if (!mine()) return;                                                             // halted while the pictures went by, and another window has the game by now (Plumb, 12-30)
      await new Promise(r => m.FS.syncfs(false, r)); if (state && early && await store.moment(game)) state = null;      // quiet: the older moment is still good, it stays. If the save has moved on, it is not, and this one counts
      if (state && !ended) await store.leave(game, state, picture, () => !ended && mine()); owed = !state && can; last = Date.now();
    } while (again);
  }
  /* The save as it lies inside the state, put into the save file. The file may only change because the GAME wrote, never because an older state was loaded or
     rewound: that would put an old save over a newer one (found by Plumb). known: the two were seen to be the same, and nothing was loaded since. An order to
     load is carried out some pictures later, in the pause not at all: until 60 have gone by nothing is learned either. */
  let known = false, back = false, order = -Infinity;
  const other = () => { known = false; order = m.getFrameNum?.() ?? Infinity; };
  /* An older state loaded within some 12 pictures after the game saved: the engine has not handed that save out yet, and after the load it would hand out the loaded one
     for good. Nobody can see from outside whether one is on its way (Plumb 33846). So every load waits 24 pictures, less than half a second, until any save is out. Nothing is
     held or put back: what the game writes afterwards counts. A restart or rewinding in between counts instead of the load; so does leaving. The state's bytes are read when it
     is ordered and given under a name of their own: the slot they came from may have been saved into again meanwhile. "Continue" does not pass here. */
  /* .nes .sms .md: these engines hand the save out in the very picture the game writes it, but after a load they hand out the loaded, older one (measured from outside:
     0 pictures; a load takes hold after 1 or 2). So no waiting. newest: the save before the load. loaded: what is handed out right after it. While the engine hands out just that,
     the game has not saved since, and the newest stays in the file. Anything else the game wrote: it counts. (The very bytes of the loaded one, saved again, cannot be told from it.) */
  const holds = !/^(gbc?|gba)$/.test(game.ext), hand = m.functions.saveSaveFiles, bring = m.functions.loadSaveFiles, equal = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  let newest = null, loaded = null, from = 0, wound = false, watch = 0;
  const read = () => { try { return m.FS.readFile(m.getSaveFilePath()); } catch (x) { return null; } };      // null: a game without a save
  function settle() {
    const now = newest && read(); if (!now) return; const n = m.getFrameNum(), older = !equal(now, newest); if (n < from) from = n;
    if (loaded || !back && (n - from >= 4 || older && !wound)) {                       // the load has been carried out. Rewinding: only once it stands still
      if (loaded && !equal(now, loaded)) { newest = loaded = null; return; }            // the game has saved
      loaded = now;
    }
    if (older) m.FS.writeFile(m.getSaveFilePath(), newest);
  }
  if (holds) m.functions.saveSaveFiles = (...a) => { const r = hand(...a); settle(); return r; };
  if (holds && bring) m.functions.loadSaveFiles = (...a) => { newest = loaded = null; return bring(...a); };      // a save file put in by hand counts
  // looked at with every picture, not by a timer: a busy phone lets several pictures pass between two ticks, and what the game saved in them would be taken for the loaded one (seen with .md)
  const follow = () => { cancelAnimationFrame(watch); from = m.getFrameNum(); loaded = null; const look = () => { if (over || !newest || loaded) return; if (!back && m.getFrameNum() !== from) m.functions.saveSaveFiles(); watch = requestAnimationFrame(look); }; watch = requestAnimationFrame(look); };
  const before = () => { m.functions.saveSaveFiles(); newest = NizbotKeep.used(read()); wound = false; if (newest) follow(); };      // a second load before the game has saved: the file holds the first newest
  const load = m.functions.loadState, WAIT = "/nizbot-wait.state"; let waiting = null, looping = false;
  async function later() {
    looping = true;
    try {
      while (waiting && !over && !going) {
        const n = m.getFrameNum(); if (n < waiting.at) waiting.at = n; if (n - waiting.at >= 24) break;
        await new Promise(r => setTimeout(r, 16));
      }
      const w = waiting; waiting = null; if (!w || over || going) return;                // left meanwhile: the newest save and the place before the load are kept
      if (w.go) return w.go(w);
      m.functions.saveSaveFiles(); m.FS.writeFile(WAIT, w.data); other(); load(WAIT, ...w.rest); const from = m.getFrameNum(), gone = setInterval(() => {      // by pictures, not by the clock: the engine reads it in the next one, and a pause may lie before that
        const n = m.getFrameNum(); if (!over && n >= from && n - from < 60) return; clearInterval(gone); if (!waiting && !looping) try { m.FS.unlink(WAIT); } catch (x) { }
      }, 1000);
    } finally { looping = false; }
  }
  if (load) m.functions.loadState = (name, ...rest) => {
    let data = null; if (!over && !going) try { data = m.FS.readFile(name); } catch (x) { }     // an empty slot: the engine says so itself, as ever
    if (data && holds) before();
    if (!data || holds) { waiting = null; other(); return load(name, ...rest); }
    if (short) turn(0);                                                                // a load ends a short press that is still being made up for
    waiting = { data, rest, at: m.getFrameNum() }; if (!looping) later().catch(x => console.warn("NizBot Pocket: the state was not loaded.", x)); return 1;
  };
  let short = 0;                                                                       // the end of a short press on rewinding; any other order takes its place
  const reset = m.functions.restart, wind = m.functions.toggleRewind, turn = on => { clearInterval(short); short = 0; other(); if (holds && on) before(); back = !!on; if (holds && !on && newest) { wound = true; follow(); } return wind(on); };
  if (reset) m.functions.restart = (...a) => { waiting = null; if (back) turn(0); other(); return reset(...a); };
  // rewinding waits like a load; a key let go before that is made up for afterwards, as long as it was held
  if (wind) m.functions.toggleRewind = on => {
    if (on && !back && /^(gbc?|gba)$/.test(game.ext) && !over && !going) {
      waiting = { at: m.getFrameNum(), from: m.getFrameNum(), go: w => {
        turn(1); if (!w.held) return; const n = m.getFrameNum();                       // by pictures: in the pause none go by, and nothing is held
        short = setInterval(() => { const now = m.getFrameNum(); if (now < n || now - n >= w.held) turn(0); }, 16);
      } };
      if (!looping) later().catch(x => console.warn("NizBot Pocket: no rewinding.", x)); return;
    }
    if (!on && waiting && waiting.go) { waiting.held = Math.max(3, m.getFrameNum() - waiting.from); return; }
    if (!on && !back) return;
    if (!on) waiting = null; return turn(on);
  };
  function mend(state, only) {
    try {
      const path = m.getSaveFilePath(), file = m.FS.readFile(path), inside = NizbotKeep.saveIn(state, game.ext, file.length); if (!inside) return;
      let same = true, plain = true; for (let i = 0; i < inside.length; i++) { if (inside[i] !== file[i]) same = false; if (inside[i] !== inside[0]) plain = false; }
      if (same) { if ((!plain || inside[0] === 255) && !back && (order === -Infinity || m.getFrameNum() - order >= 60)) known = true; return; }             // an unused save is 255 throughout; zeros could be anything
      if (known && !only && !plain) { const both = new Uint8Array(file); both.set(inside); m.FS.writeFile(path, both); }
    } catch (x) { }                                                                    // no save file: a game without a save
  }
  // looked at once, so that also a save in the first second is right (Plumb), and at most seven times: each look costs a slow phone a picture.
  // After that every regular writing looks along. Only for the engine whose states we can read
  const learn = (/^(gbc?|gba)$/.test(game.ext) ? [0, .25, .5, 1, 2, 6, 14] : []).map(s => setTimeout(() => { if (!known && !over && !going && runs() && m.supportsStates() && m.FS.readFile) { m.functions.saveSaveFiles(); mend(m.getState(), true); } }, s * 1000));
  const asleep = () => { if (over || going || mine()) return false; drop(); if (lost) lost(); return true; };      // another window has this game now: not one byte from here
  const now = () => { if (over || ended || asleep()) return Promise.resolve(); if (busy) { again = true; return busy; } return busy = write().catch(x => console.warn("NizBot Pocket: the last moment was not kept.", x)).finally(() => { busy = null; }); };
  if (holds && emu.nizbotSave) { newest = emu.nizbotSave; from = -Infinity; m.functions.saveSaveFiles(); } emu.nizbotSave = null;      // Continue: its moment may be older than the file, and is loaded by now
  const runs = () => !document.hidden && !emu.paused;
  async function look() {                                                              // the picture for the tile; it comes only from a running game
    if (looking || !runs()) return; looking = true;
    const p = await Promise.race([m.screenshot(), new Promise(r => setTimeout(r, 1500))]).catch(() => {}); looking = false; if (p && !await Promise.race([NizbotKeep.flat(p), new Promise(r => setTimeout(r, 500))])) picture = p;      // caught in the middle of a black change of scene: the one before stays
  }
  const hidden = () => { if (document.hidden) now(); else asleep(); }, first = setTimeout(async () => { if (runs()) { await look(); now(); } }, 5e3);
  const tick = setInterval(async () => { if (runs() && (Date.now() - last > 25e3 || owed && Date.now() >= since)) { await look(); now(); } }, 5e3);
  /* The game has saved: keep it at once, not with the next beat. A page may be gone without a word, and a plain reload leaves no time to store step by step: until v0.13.7
     that lost the place, on some engines the newest saves too (found by Gemini, measured 12-30). So the save file is looked at every 0.6 s. That alone stores nothing: the folder is told not
     to, else it would write every time. A save written in several goes is waited for, up to 2 s; a game that writes there all the time is kept every 10 s. */
  const quietly = work => { const f = emu.nizbotFolder; if (f && f.idbPersistState) return false; if (f) f.idbPersistState = "looking"; try { work(); } finally { if (f) f.idbPersistState = 0; } return true; };
  const same = (a, b) => { if (!a || !b || a.length !== b.length) return a === b; const n = a.length >> 2, x = new Uint32Array(a.buffer, a.byteOffset, n), y = new Uint32Array(b.buffer, b.byteOffset, n); for (let i = 0; i < n; i++) if (x[i] !== y[i]) return false; for (let i = n << 2; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
  let saw = null, turns = 0, rest = 0;
  const glance = () => {
    if (asleep() || over || ended || going || busy || back || waiting || !runs() || Date.now() < rest) return; let s = null;
    if (!quietly(() => { m.functions.saveSaveFiles(); s = read(); })) return;
    if (!s) { rest = Date.now() + 1e4; return; }                                       // a game without a save, or without one yet: every ten seconds is enough
    if (!saw) { saw = s; return; }
    if (!same(s, saw)) { saw = s; turns++; if (turns < 8) return; rest = Date.now() + 1e4; } else if (!turns) return;      // changed: once more, until it stands still
    turns = 0; now();
  };
  const eye = setInterval(() => { glance(); if (turns) setTimeout(glance, 250); }, 600);
  /* The page ends. On a computer "beforeunload" comes first, and the engine then saves, RESTARTS the game and saves again. Its ear was there first, and a browser asks
     the ears of a window in that order, whatever they ask for (measured). So we stand in its own order "exit": take save and place in one go, hand both over, and let nobody write after that. A phone says only "pagehide", and a page may come back from there: then the game goes on and is kept as before. */
  const lastGo = store.readiness?.(game);
  const end = sure => {
    if (over || ended || going || !lastGo || asleep()) return; ended = true;
    try {
      m.functions.saveSaveFiles(); let state = m.supportsStates() ? m.getState() : null; if (state) mend(state); const save = read();      // in this order: the engine reuses the memory of a state with its next order
      if (state && Date.now() < since) state = null;                                     // quiet: an older moment is still good and stays
      if (!lastGo.give(save && new Uint8Array(save), state)) { ended = false; now(); return; }
    } catch (x) { ended = false; now(); return; }
    if (sure) seal();
  };
  const closing = () => end(true), hiding = () => { if (!lastGo) now(); else if (!ended) end(false); }, shown = e => { if (e.persisted) ended = false; };
  document.addEventListener("visibilitychange", hidden); addEventListener("pagehide", hiding);
  const call = emu.callEvent; if (call) emu.callEvent = (name, ...more) => { if (name === "exit") closing(); return call.call(emu, name, ...more); }; addEventListener("pageshow", shown);
  // save and moment belong together: once both are stored for the last time, the player's own save on closing the page must not follow
  const seal = () => { m.functions.saveSaveFiles = m.saveSaveFiles = () => {}; m.FS.syncfs = (into, done) => { (done || into)(null); }; if (emu.nizbotFolder) Object.defineProperty(emu.nizbotFolder, "idbPersistState", { get: () => "sealed", set() { } }); };      // nor the folder by itself
  // leaving: the moment first, just as it was at the tap; the picture for the tile after it, it can be missed
  const quit = () => { over = true; clearInterval(tick); clearInterval(eye); cancelAnimationFrame(watch); learn.forEach(clearTimeout); clearTimeout(first); document.removeEventListener("visibilitychange", hidden); removeEventListener("pagehide", hiding); removeEventListener("pageshow", shown); lastGo?.close(); };
  function drop() { going = true; clearInterval(short); quit(); seal(); }               // the end without a word: what lies here is old, or already handed over
  // handed: called as soon as save and moment are stored, before the picture
  return { now, drop, async stop(handed) {
    going = true; clearInterval(short); m.simulateInput = m.functions.simulateInput = () => { };                // no key after the tap: it could make the game save once more, newer than the moment, and Continue would go back behind that
    await now(); quit();      // 2: from here on nobody writes, then the picture
    if (m.supportsStates() || handed) seal(); if (handed) handed(); await look(); if (picture) await store.leave(game, null, picture).catch(() => { });
  } };
};
/* A picture of one color says nothing on the shelf, and one takes a dark tile for a lost game (seen by Claude, 12-30). Looked at small, 24 by 24. Not readable: not flat. */
NizbotKeep.flat = async png => {
  if (!png || png[0] !== 0x89 || png[1] !== 0x50) return false;                       // no PNG
  try {
    const b = await createImageBitmap(new Blob([png])), c = document.createElement("canvas"); c.width = c.height = 24; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(b, 0, 0, 24, 24); b.close();
    const d = x.getImageData(0, 0, 24, 24).data; for (let k = 0; k < 3; k++) { let lo = 255, hi = 0; for (let i = k; i < d.length; i += 4) { if (d[i] < lo) lo = d[i]; if (d[i] > hi) hi = d[i]; } if (hi - lo > 12) return false; } return true;
  } catch (x) { return false; }
};
/* Where mGBA keeps the cartridge's save inside a saved state: after RetroArch's head (16 bytes) and mGBA's own block stands a table of
   tag, size and offset; tag 2 is the save. length: that of the save file. Gives a view of it, or null when anything is not as expected. */
NizbotKeep.saveIn = (state, ext, length) => {
  const block = { gb: 0x11800, gbc: 0x11800, gba: 0x61000 }[ext], d = new DataView(state.buffer, state.byteOffset, state.byteLength), word = (at, s) => [...s].every((c, i) => state[at + i] === c.charCodeAt(0));
  if (!block || state.length < 64 + block || !word(0, "RASTATE") || !word(8, "MEM ")) return null;
  // a clock stands behind the save in the file: it is left alone
  const size = [131072, 65536, 32768, 8192, 2048, 512].find(n => n <= length); if (!size || length - size > 64) return null;
  for (let at = 16 + block, n = 0; n < 8 && at + 16 <= state.length; at += 16, n++) {
    const tag = d.getUint32(at, true); if (!tag) return null; if (tag !== 2) continue;
    const has = d.getUint32(at + 4, true), from = 16 + d.getUint32(at + 8, true); if (d.getUint32(at + 12, true) || has < size || from < at || from + has > state.length || ext === "gba" && has !== size) return null;
    return state.subarray(from, from + size);
  }
  return null;
};
// a save the game has written into: an unused one is the same two bytes throughout, and nothing is lost with it
NizbotKeep.used = save => save && save.some((x, i) => x !== save[i & 1]) ? save : null;
/* Goes on at a kept moment. A core says "fine" to the order in any case, may carry it out some pictures later, and in the first second not at
   all (measured: SMS Plus GX). So this looks for itself, picture by picture: in how many bytes is the game another than the kept moment? When the
   order takes hold that number falls at once to less than half. Half a second first, because a game still starting up can grow like the kept
   moment by itself. At most four orders. Start and moment nearly the same (under 512 bytes, mostly counters): it may not be
   seen, and there is little to lose, so two orders are enough and count as done.
   Gives which order took hold, 0 = none could be seen to. */
NizbotKeep.goOn = async (emu, state) => {
  /* Until the moment is loaded, the game on the screen is still the one from switching on. A key pressed in this second went into that game, a save too, and then the load took it all back:
     an old place beside a newer save, now and then the save itself (Plumb and Plex, 12-30; so since the first Continue). So no key counts before. One that is still held then counts from there. */
  const g = emu.gameManager, mute = () => { }, own = Object.hasOwn(g, "simulateInput"), press = g.simulateInput, core = g.functions?.simulateInput;
  for (let k = 0; k < 16; k++) press?.call(g, 0, k, 0);                                 // everything up first: a key that went down before and comes up in this second would stay down for good (Plumb)
  g.simulateInput = mute; if (core) g.functions.simulateInput = mute;
  try { return await NizbotKeep.load(emu, state); } finally {
    if (g.simulateInput === mute) { if (own) g.simulateInput = press; else delete g.simulateInput; } if (core && g.functions.simulateInput === mute) g.functions.simulateInput = core;
    for (const k of window.NizbotTouch?.held?.() || []) if (k < 16) g.simulateInput(0, k, 1);
  }
};
NizbotKeep.load = async (emu, state) => {
  const m = emu.gameManager, wait = ms => new Promise(r => setTimeout(r, ms)), from = m.getFrameNum(), until = Date.now() + 1e4;
  try { emu.nizbotSave = NizbotKeep.used(m.FS.readFile(m.getSaveFilePath())); } catch (x) { }      // for .nes .sms .md: the save as it lies in the file, before the moment brings its own
  while (m.getFrameNum() - from < 30 && Date.now() < until) await wait(16);
  const apart = now => { let n = 0; for (let i = 0; i < state.length; i++) if (now[i] !== state[i]) n++; return n; };
  for (let order = 1; order <= 4; order++) {
    const before = m.getState(); if (before.length !== state.length) return 0;
    const far = apart(before), end = Date.now() + 600; m.loadState(state); if (!far) return order; 
    while (Date.now() < end) { await wait(16); if (apart(m.getState()) * 2 < far) return order; }
    if (far < 512 && far * 20 < state.length && order === 2) return order;
  }
  return 0;
};
