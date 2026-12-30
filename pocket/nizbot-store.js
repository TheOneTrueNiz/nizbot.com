/* NizBot Pocket: keeps your games and their saves in this browser, and nowhere else. SPDX-License-Identifier: GPL-3.0-or-later
   A game is known by its checksum, not by its name: rename it, add it twice, its saves stay with it. The core and EmulatorJS keep
   saves themselves, under the name we give them; from v0.6.0 on that name is the checksum. What v0.4 and v0.5 kept under the
   file's name is copied when you say so, and never changed or removed. */
window.NizbotStore = (() => {
  const { list, take, crc32, no } = NizbotOpen;
  const FOLDER = { gb: "mGBA", gbc: "mGBA", gba: "mGBA", nes: "Nestopia", sms: "SMS Plus GX", md: "ClownMDEmu", gen: "ClownMDEmu" };   // as the cores name them
  const MAX_SAVE = 32 << 20, MAX_COPY = 256 << 20;
  const ext = name => name.split(".").pop().toLowerCase(), done = r => new Promise((y, n) => { r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); });
  const ended = t => new Promise((y, n) => { t.oncomplete = () => y(); t.onerror = t.onabort = () => n(t.error); });
  const db = (name, version, make) => { const r = indexedDB.open(name, version); r.onupgradeneeded = () => make(r.result); return done(r); };
  const ours = () => db("nizbot-pocket", 1, d => { for (const s of ["games", "files", "shots", "moments"]) d.createObjectStore(s); });
  // the two stores that belong to EmulatorJS 4.2.3; made exactly as it makes them, if they are not there yet
  const cartridge = () => db("/data/saves", 21, d => d.createObjectStore("FILE_DATA").createIndex("timestamp", "timestamp", { unique: false }));
  const states = () => db("EmulatorJS-states", 1, d => d.createObjectStore("states"));
  async function use(open, names, mode, work) {                                        // one transaction: all of it, or nothing
    const d = await open();
    try { const t = d.transaction(names, mode), end = ended(t); const out = await work(...[names].flat().map(n => t.objectStore(n))); await end; return out; } finally { d.close(); }
  }
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const u8 = x => x == null ? null : x instanceof ArrayBuffer ? new Uint8Array(x) : new Uint8Array(x.buffer, x.byteOffset, x.byteLength);

  /* the game's own save (the cartridge's battery) and the player's Save State, by path and key */
  const srm = (e, base) => `/data/saves/${FOLDER[e]}/${base}.srm`;
  const readSrm = path => use(cartridge, "FILE_DATA", "readonly", async s => u8((await done(s.get(path)))?.contents));
  const writeSrm = (e, base, bytes) => use(cartridge, "FILE_DATA", "readwrite", async s => {
    const now = new Date(), dir = `/data/saves/${FOLDER[e]}`;
    if (!await done(s.get(dir))) s.put({ timestamp: now, mode: 16872 }, dir);
    s.put({ timestamp: now, mode: 33206, contents: new Int8Array(bytes) }, srm(e, base));
  });
  const readState = key => use(states, "states", "readonly", async s => u8(await done(s.get(key))));
  const writeState = (key, bytes) => use(states, "states", "readwrite", async s => {
    const keys = await done(s.get("?EJS_KEYS!")) || []; if (!keys.includes(key)) s.put([...keys, key], "?EJS_KEYS!"); s.put(new Uint8Array(bytes), key);
  });

  async function checksum(b) {                                                         // 128 of 256 bits; without https there is no SHA: four CRCs and the length
    if (crypto.subtle) return [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].slice(0, 16).map(x => x.toString(16).padStart(2, "0")).join("");
    const q = Math.ceil(b.length / 3), hex = n => (n >>> 0).toString(16).padStart(8, "0");
    return [0, 1, 2].map(i => hex(crc32(b.subarray(i * q, (i + 1) * q)))).join("") + hex(b.length);
  }
  async function add({ name, data }) {
    const id = await checksum(data), now = Date.now(), was = await moment({ id, ext: ext(name) }, true).catch(() => null);      // deleted once and here again: its Continue is still good
    const isNew = await use(ours, ["games", "files"], "readwrite", async (games, files) => {
      if (await done(games.get(id))) return false;
      games.put({ id, name, ext: ext(name), size: data.length, added: now, played: 0, ...(was ? { played: was.at } : {}) }, id); files.put(data.slice().buffer, id); return true;
    }).catch(x => { if (x && x.name === "QuotaExceededError") no("There is no room left for this game on this device."); throw x; });
    return { id, isNew };
  }
  /* Our own game, told by the title in its head; its version stands at 014C, 0 = from before we counted. For a build that is newer than others here:
     the save of the newest older one, as a copy. An older build never gets a newer save, and equal ones are left alone. */
  const OWN = "NIZBOT STARS", stars = b => b && b.length > 0x150 && String.fromCharCode(...b.subarray(0x134, 0x134 + OWN.length)) === OWN ? b[0x14C] : -1;
  async function older(id, data) {
    const v = stars(data); if (v < 1) return null; let best = null;
    for (const g of await games()) {                                                   // last played first
      if (g.id === id || g.ext !== "gb" && g.ext !== "gbc") continue;
      const w = stars(u8(await use(ours, "files", "readonly", s => done(s.get(g.id))))); if (w < 0 || w >= v || best && w <= best.v) continue;
      const save = await readSrm(srm(g.ext, g.id)); if (save) best = { v: w, srm: save, name: g.name };
    }
    return best;
  }
  /* A game that comes with Pocket: its place is fixed, so a new version of its file finds the save of the one before. What belongs to one file only,
     the last moment and a saved state, goes first: loaded into another version it would break the game. True = something new is on the shelf. */
  async function house(h, data) {
    const g = await use(ours, "games", "readonly", s => done(s.get(h.id))); if (g && g.house >= h.version) return false;
    if (g) {
      await use(ours, "moments", "readwrite", async s => { s.delete(h.id); });
      await use(states, "states", "readwrite", async s => { const k = `${h.id}.${g.ext}.state`; s.delete(k); s.put((await done(s.get("?EJS_KEYS!")) || []).filter(x => x !== k), "?EJS_KEYS!"); });
    } else {
      let s = null; for (const id of h.was || []) if (s = await readSrm(srm(ext(h.name), id))) break;
      s = s || (await older(h.id, data) || {}).srm; if (s) await adopt(h.id, ext(h.name), { srm: s });
    }
    await use(ours, ["games", "files"], "readwrite", async (games, files) => {
      games.put({ added: Date.now(), played: 0, name: h.name, ...g, id: h.id, ext: ext(h.name), size: data.length, house: h.version }, h.id); files.put(data.slice().buffer, h.id);
    });
    return true;
  }
  const change = (id, f) => use(ours, "games", "readwrite", async s => { const g = await done(s.get(id)); if (g) s.put(f(g), id); });
  async function games() {                                                             // last played or added first: a game just put here stands in front, also after closing
    const all = await use(ours, "games", "readonly", s => done(s.getAll())); const when = g => g.house && !g.played ? 0 : Math.max(g.played, g.added); return all.sort((a, b) => when(b) - when(a));      // a game that came with Pocket waits behind their own until it is played
  }
  const removeSave = async g => {
    await use(cartridge, "FILE_DATA", "readwrite", async s => { s.delete(srm(g.ext, g.id)); });
    await use(states, "states", "readwrite", async s => { const k = `${g.id}.${g.ext}.state`; s.delete(k); s.put((await done(s.get("?EJS_KEYS!")) || []).filter(x => x !== k), "?EJS_KEYS!"); });
    await use(ours, "moments", "readwrite", async s => { s.delete(g.id); });
  };
  const forget = async id => { await change(id, g => ({ ...g, played: 0 })); await use(ours, "shots", "readwrite", async s => { s.delete(id); }); };       // after removeSave: as if never played
  // its saves stay, and the moment too: whoever adds the game again goes on from there. What it was called is kept for the copy of the saves
  const removeGame = id => use(ours, ["games", "files", "shots", "moments"], "readwrite", async (games, files, shots, moments) => {
    const g = await done(games.get(id)); if (g) moments.put({ name: g.name, ext: g.ext, house: g.house }, "gone:" + id); for (const s of [games, files, shots]) s.delete(id);
  });

  /* What an older version kept under this file's name. The .srm has the name without its ending: a .gb and a .gba of one name shared it. */
  async function oldSave(name) {
    const clean = name.replace(/[#<$+%>!`&*'|{}/\\?"=@:^\r\n]/ig, "").trim(), e = ext(name); if (!clean || !FOLDER[e]) return null;
    const [s, st] = [await readSrm(srm(e, clean.replace(/\.[^.]*$/, ""))), await readState(clean + ".state")];
    return s || st ? { srm: s, state: st } : null;
  }
  const saved = async g => !!(await readSrm(srm(g.ext, g.id)) || await readState(`${g.id}.${g.ext}.state`));
  // are there saves that an older version kept under names? Then an empty shelf must say that they are not lost
  async function oldOnes() {
    const a = await use(cartridge, "FILE_DATA", "readonly", s => done(s.getAllKeys())), b = await use(states, "states", "readonly", s => done(s.getAllKeys()));
    return [...a, ...b].map(String).filter(k => /\.srm$|\.(gbc?|gba|nes|sms|md|gen)\.state$/.test(k) && !/(^|\/)[0-9a-f]{32}\./.test(k)).length;
  }
  async function adopt(id, e, old) {                                                   // a copy, and never over a save that is there already
    if (old.srm && !await readSrm(srm(e, id))) await writeSrm(e, id, old.srm);
    if (old.state && !await readState(`${id}.${e}.state`)) await writeState(`${id}.${e}.state`, old.state);
  }

  /* The last moment: where "Continue" goes on. It remembers the cartridge save it was made with; if that one has changed since, the
     moment is old and is not used, so it can never roll a newer save back. */
  /* had: what the save was when last looked at. The engine takes it out of its store and puts it back some milliseconds later (seen by Claude: 11):
     so where there was one, "none" is only believed after a fifth of a second. */
  const mark = async (g, had = "none") => { let s = await readSrm(srm(g.ext, g.id)); for (let i = 0; !s && had !== "none" && i < 8; i++) { await new Promise(r => setTimeout(r, 25)); s = await readSrm(srm(g.ext, g.id)); } return s ? `${s.length}:${crc32(s)}` : "none"; };
  async function leave(g, state, picture, wanted = () => true) {                         // wanted: asked again right before it is written; a page that is ending has something newer
    const had = state && await use(ours, "moments", "readonly", s => done(s.get(g.id))), m = state && { state: new Uint8Array(state).buffer, save: await mark(g, had?.save), at: Date.now(), house: g.house };                        // without a state: only the picture
    if (m && !wanted()) return; await use(ours, ["moments", "shots", "games"], "readwrite", async (moments, shots, all) => {
      if (m && !wanted()) return;                                                      // and once more with the store open: a page can be halted at any "await"
      if (m) moments.put(m, g.id); if (picture) shots.put(new Uint8Array(picture).buffer, g.id);
      const x = await done(all.get(g.id)); if (x && m) all.put({ ...x, played: m.at }, g.id);
    });
  }
  /* For the last moment of a page: there is no time to open a store then, nor to wait for one step before the next. So both stand open while a game runs, and save and place are
     handed over in one breath; the browser finishes what was handed over. The save first: a place without its save is not used, a save without its place still counts. */
  function readiness(g) {
    const open = [null, null], hold = (n, d) => { open[n] = d; d.onversionchange = d.onclose = () => { d.close(); open[n] = null; }; }; let shut = false;
    [cartridge, ours].forEach((f, n) => f().then(d => shut ? d.close() : hold(n, d)).catch(() => { }));
    return {
      give(save, state) {
        const [a, b] = open; if (!a || !b) return false; const at = new Date();
        if (save) { const t = a.transaction("FILE_DATA", "readwrite"); t.objectStore("FILE_DATA").put({ timestamp: at, mode: 33206, contents: save }, srm(g.ext, g.id)); t.commit?.(); }
        if (state) { const t = b.transaction("moments", "readwrite"); t.objectStore("moments").put({ state: new Uint8Array(state).buffer, save: save ? `${save.length}:${crc32(save)}` : "none", at: +at, house: g.house }, g.id); t.commit?.(); }
        return true;
      },
      close() { shut = true; open.forEach((d, n) => { d?.close(); open[n] = null; }); }
    };
  }
  async function moment(g, whole) { const m = await use(ours, "moments", "readonly", s => done(s.get(g.id))); return m && m.house === g.house && m.save === await mark(g, m.save) ? whole ? m : new Uint8Array(m.state) : null; }
  /* Everybody who has something worth keeping: the shelf, and games that were deleted while their saves stayed. */
  async function owners() {
    const all = await games(), have = new Set(all.map(g => g.id)), put = (id, g) => { if (/^[0-9a-f]{32}$/.test(id) && !have.has(id)) { have.add(id); all.push({ id, ...g }); } };
    const [keys, kept] = await use(ours, "moments", "readonly", async s => [await done(s.getAllKeys()), await done(s.getAll())]);
    keys.forEach((k, i) => { if (String(k).startsWith("gone:")) put(k.slice(5), kept[i]); });
    // deleted before v0.12 wrote down their names: the folder or the ending says what they were
    for (const k of await use(states, "states", "readonly", s => done(s.getAllKeys()))) { const m = /^([0-9a-f]{32})\.(gbc?|gba|nes|sms|md|gen)\.state$/.exec(k); if (m) put(m[1], { name: "A game deleted earlier." + m[2], ext: m[2] }); }
    for (const k of await use(cartridge, "FILE_DATA", "readonly", s => done(s.getAllKeys()))) { const m = /^\/data\/saves\/([^/]+)\/([0-9a-f]{32})\.srm$/.exec(k), e = m && Object.keys(FOLDER).find(x => FOLDER[x] === m[1]); if (e) put(m[2], { name: "A game deleted earlier." + e, ext: e }); }
    return all;
  }

  /* "Save a copy": every save in one plain .zip, and back in. Inside: CHECKSUM.srm, CHECKSUM.EXT.state, CHECKSUM.EXT.moment (where Continue
     goes on, from v0.12) and names.json. An older version takes what it knows and leaves the rest. */
  function zip(files) {
    const u16 = n => [n & 255, n >> 8], u32 = n => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24], enc = new TextEncoder(), body = [], dir = []; let at = 0, size = 0;
    for (const [name, data] of files) {
      const n = enc.encode(name), mid = [20, 0, 0, 0, 0, 0, 0, 0, 0x21, 0, ...u32(crc32(data)), ...u32(data.length), ...u32(data.length), ...u16(n.length), 0, 0];
      body.push(new Uint8Array([80, 75, 3, 4, ...mid]), n, data); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0, ...mid, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(at)]), n);
      at += 30 + n.length + data.length; size += 46 + n.length;
    }
    return new Blob([...body, ...dir, new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(at), 0, 0])], { type: "application/zip" });
  }
  async function copyOut() {
    const files = [], names = {};
    for (const g of await owners()) {
      const s = await readSrm(srm(g.ext, g.id)), st = await readState(`${g.id}.${g.ext}.state`), m = await moment(g, true); if (!s && !st && !m) continue;
      names[g.id] = { name: g.name, ext: g.ext, ...(g.house ? { house: g.house } : {}), ...(m ? { moment: { save: m.save, at: m.at } } : {}) }; if (m) files.push([`${g.id}.${g.ext}.moment`, new Uint8Array(m.state)]); if (s) files.push([`${g.id}.srm`, s]); if (st) files.push([`${g.id}.${g.ext}.state`, st]);
    }
    if (!files.length) no("There are no saves yet.");
    return zip([["names.json", new TextEncoder().encode(JSON.stringify({ made: "NizBot Pocket", names }, null, 1))], ...files]);
  }
  const houseNow = async id => ((await use(ours, "games", "readonly", s => done(s.get(id)))) || {}).house || ((window.NizbotHouse || []).find(h => h.id === id) || {}).version || 0;
  /* ask(names): the games whose saves are there already and differ; true = replace them, false = leave them. */
  /* before: called when the file has proved to be a copy, before anything here is compared with it */
  async function copyIn(file, ask, before) {
    if (file.size > MAX_COPY) no("This file is too large for a copy of saves.");
    const b = new Uint8Array(await file.arrayBuffer()); if (!NizbotOpen.isZip(b)) no("This is not a copy of saves from NizBot Pocket.");
    const found = list(b, /^([0-9a-f]{32}(\.srm|\.(gbc?|gba|nes|sms|md|gen)\.(state|moment))|names\.json)$/), head = found.find(x => x.name === "names.json");
    if (!head || head.size > 1 << 20) no("This is not a copy of saves from NizBot Pocket.");
    let names; try { names = JSON.parse(new TextDecoder().decode(await take(b, head))).names; } catch (x) { if (x.plain) throw x; } if (!names || typeof names !== "object") no("This copy of saves is damaged.");
    if (before) await before(); const todo = [], differ = new Set();
    for (const x of found) {
      if (x === head) continue; const id = x.name.slice(0, 32), n = Object.hasOwn(names, id) ? names[id] : null, e = n && String(n.ext); if (!e || !Object.hasOwn(FOLDER, e)) continue;
      const isState = x.name.endsWith(".state"), isMoment = x.name.endsWith(".moment"); if (isState && x.name !== `${id}.${e}.state` || isMoment && (x.name !== `${id}.${e}.moment` || !n.moment || typeof n.moment.save !== "string")) continue;
      if (x.size > MAX_SAVE) no("This copy of saves is damaged.");
      if ((isState || isMoment) && (n.house || 0) !== await houseNow(id)) continue;                  // a game of our own keeps one place through all versions; a state belongs to one version only. Its save always comes back
      const data = await take(b, x), there = isMoment ? await moment({ id, ext: e, house: n.house }) : isState ? await readState(x.name) : await readSrm(srm(e, id));
      if (there && same(there, data)) continue;
      // a save alone would make a place that was kept without one old, and it would be gone without a word (Gemini, 12-30)
      if (there || !isState && !isMoment && await moment({ id, ext: e, house: await houseNow(id) || undefined })) differ.add(id); todo.push({ id, e, isState, data, name: String(n.name).slice(0, 120), at: isMoment ? { state: data.slice().buffer, save: n.moment.save, at: Math.min(Number(n.moment.at) || 1, Date.now()), house: n.house } : null });
    }
    const replace = differ.size ? await ask([...new Set(todo.filter(t => differ.has(t.id)).map(t => t.name))]) : false; let count = new Set();
    for (const t of todo) {                                                            // a game is taken whole: never a new state beside an old save
      if (differ.has(t.id) && !replace) continue;
      if (t.at) await use(ours, ["moments", "games"], "readwrite", async (moments, all) => { moments.put(t.at, t.id); const g = await done(all.get(t.id)); if (!g) moments.put({ name: t.name, ext: t.e, house: t.at.house }, "gone:" + t.id); else if (!g.played) all.put({ ...g, played: t.at.at }, t.id); });
      else if (t.isState) await writeState(`${t.id}.${t.e}.state`, t.data); else await writeSrm(t.e, t.id, t.data); count.add(t.id);
    }
    return count.size;
  }
  const keep = async () => { try { return await navigator.storage.persisted() || await navigator.storage.persist(); } catch (x) { return false; } };   // may the browser clear this when room runs short?
  return { add, cartridge: g => readSrm(srm(g.ext, g.id)), house, older, games, file: id => use(ours, "files", "readonly", s => done(s.get(id))).then(u8), picture: id => use(ours, "shots", "readonly", s => done(s.get(id))).then(u8),
           rename: (id, name) => change(id, g => ({ ...g, name: String(name).trim().slice(0, 120) || g.name })), removeGame, removeSave, forget, saved, oldSave, oldOnes, adopt, leave, readiness, moment, copyOut, copyIn, keep };
})();
