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
    const id = await checksum(data), now = Date.now();
    const isNew = await use(ours, ["games", "files"], "readwrite", async (games, files) => {
      if (await done(games.get(id))) return false;
      games.put({ id, name, ext: ext(name), size: data.length, added: now, played: 0 }, id); files.put(data.slice().buffer, id); return true;
    }).catch(x => { if (x && x.name === "QuotaExceededError") no("There is no room left for this game on this device."); throw x; });
    return { id, isNew };
  }
  /* A game that comes with Pocket: its place is fixed, so a new version of its file finds the save of the one before. What belongs to one file only,
     the last moment and a saved state, goes first: loaded into another version it would break the game. True = something new is on the shelf. */
  async function house(h, data) {
    const g = await use(ours, "games", "readonly", s => done(s.get(h.id))); if (g && g.house >= h.version) return false;
    if (g) {
      await use(ours, "moments", "readwrite", async s => { s.delete(h.id); });
      await use(states, "states", "readwrite", async s => { const k = `${h.id}.${g.ext}.state`; s.delete(k); s.put((await done(s.get("?EJS_KEYS!")) || []).filter(x => x !== k), "?EJS_KEYS!"); });
    } else for (const id of h.was || []) { const s = await readSrm(srm(ext(h.name), id)); if (s) { await adopt(h.id, ext(h.name), { srm: s }); break; } }
    await use(ours, ["games", "files"], "readwrite", async (games, files) => {
      games.put({ added: Date.now(), played: 0, name: h.name, ...g, id: h.id, ext: ext(h.name), size: data.length, house: h.version }, h.id); files.put(data.slice().buffer, h.id);
    });
    return true;
  }
  const change = (id, f) => use(ours, "games", "readwrite", async s => { const g = await done(s.get(id)); if (g) s.put(f(g), id); });
  async function games() {                                                             // last played or added first: a game just put here stands in front, also after closing
    const all = await use(ours, "games", "readonly", s => done(s.getAll())); return all.sort((a, b) => Math.max(b.played, b.added) - Math.max(a.played, a.added));
  }
  const removeSave = async g => {
    await use(cartridge, "FILE_DATA", "readwrite", async s => { s.delete(srm(g.ext, g.id)); });
    await use(states, "states", "readwrite", async s => { const k = `${g.id}.${g.ext}.state`; s.delete(k); s.put((await done(s.get("?EJS_KEYS!")) || []).filter(x => x !== k), "?EJS_KEYS!"); });
    await use(ours, "moments", "readwrite", async s => { s.delete(g.id); });
  };
  const forget = async id => { await change(id, g => ({ ...g, played: 0 })); await use(ours, "shots", "readwrite", async s => { s.delete(id); }); };       // after removeSave: as if never played
  const removeGame = id => use(ours, ["games", "files", "shots", "moments"], "readwrite", async (...all) => { for (const s of all) s.delete(id); });   // its saves stay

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
  const mark = async g => { const s = await readSrm(srm(g.ext, g.id)); return s ? `${s.length}:${crc32(s)}` : "none"; };
  async function leave(g, state, picture) {
    const m = state && { state: new Uint8Array(state).buffer, save: await mark(g), at: Date.now(), house: g.house };                        // without a state: only the picture
    await use(ours, ["moments", "shots", "games"], "readwrite", async (moments, shots, all) => {
      if (m) moments.put(m, g.id); if (picture) shots.put(new Uint8Array(picture).buffer, g.id);
      const x = await done(all.get(g.id)); if (x && m) all.put({ ...x, played: m.at }, g.id);
    });
  }
  async function moment(g) { const m = await use(ours, "moments", "readonly", s => done(s.get(g.id))); return m && m.house === g.house && m.save === await mark(g) ? new Uint8Array(m.state) : null; }

  /* "Save a copy": every save in one plain .zip, and back in. Inside: CHECKSUM.srm, CHECKSUM.EXT.state and names.json. */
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
    for (const g of await games()) {
      const s = await readSrm(srm(g.ext, g.id)), st = await readState(`${g.id}.${g.ext}.state`); if (!s && !st) continue;
      names[g.id] = { name: g.name, ext: g.ext }; if (s) files.push([`${g.id}.srm`, s]); if (st) files.push([`${g.id}.${g.ext}.state`, st]);
    }
    if (!files.length) no("There are no saves yet.");
    return zip([["names.json", new TextEncoder().encode(JSON.stringify({ made: "NizBot Pocket", names }, null, 1))], ...files]);
  }
  /* ask(names): the games whose saves are there already and differ; true = replace them, false = leave them. */
  async function copyIn(file, ask) {
    if (file.size > MAX_COPY) no("This file is too large for a copy of saves.");
    const b = new Uint8Array(await file.arrayBuffer()); if (!NizbotOpen.isZip(b)) no("This is not a copy of saves from NizBot Pocket.");
    const found = list(b, /^([0-9a-f]{32}(\.srm|\.(gbc?|gba|nes|sms|md|gen)\.state)|names\.json)$/), head = found.find(x => x.name === "names.json");
    if (!head || head.size > 1 << 20) no("This is not a copy of saves from NizBot Pocket.");
    let names; try { names = JSON.parse(new TextDecoder().decode(await take(b, head))).names; } catch (x) { if (x.plain) throw x; } if (!names || typeof names !== "object") no("This copy of saves is damaged.");
    const todo = [], differ = new Set();
    for (const x of found) {
      if (x === head) continue; const id = x.name.slice(0, 32), n = Object.hasOwn(names, id) ? names[id] : null, e = n && String(n.ext); if (!e || !Object.hasOwn(FOLDER, e)) continue;
      const isState = x.name.endsWith(".state"); if (isState && x.name !== `${id}.${e}.state`) continue;
      if (x.size > MAX_SAVE) no("This copy of saves is damaged.");
      const data = await take(b, x), there = isState ? await readState(x.name) : await readSrm(srm(e, id));
      if (there && same(there, data)) continue; if (there) differ.add(id); todo.push({ id, e, isState, data, name: String(n.name).slice(0, 120) });
    }
    const replace = differ.size ? await ask([...new Set(todo.filter(t => differ.has(t.id)).map(t => t.name))]) : false; let count = new Set();
    for (const t of todo) {                                                            // a game is taken whole: never a new state beside an old save
      if (differ.has(t.id) && !replace) continue;
      if (t.isState) await writeState(`${t.id}.${t.e}.state`, t.data); else await writeSrm(t.e, t.id, t.data); count.add(t.id);
    }
    return count.size;
  }
  const keep = async () => { try { return await navigator.storage.persisted() || await navigator.storage.persist(); } catch (x) { return false; } };   // may the browser clear this when room runs short?
  return { add, house, games, file: id => use(ours, "files", "readonly", s => done(s.get(id))).then(u8), picture: id => use(ours, "shots", "readonly", s => done(s.get(id))).then(u8),
           rename: (id, name) => change(id, g => ({ ...g, name: String(name).trim().slice(0, 120) || g.name })), removeGame, removeSave, forget, saved, oldSave, oldOnes, adopt, leave, moment, copyOut, copyIn, keep };
})();
