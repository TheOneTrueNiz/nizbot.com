/* NizBot Pocket: finds the one game in the file you chose, also inside a .zip. SPDX-License-Identifier: GPL-3.0-or-later
   No foreign reader: the browser unpacks by itself (DecompressionStream). Nothing in the file is trusted: every number is
   checked against the file's real size, unpacking stops at the promised size, and only the last part of a name is used.
   What counts is what is in the file, not what it is called. */
window.NizbotOpen = (() => {
  const MB = 1 << 20, MAX_GAME = 32 * MB, MAX_ZIP = 64 * MB, MAX_ENTRIES = 2000, GAME = /\.(gb[ac]?|nes|sms|md|gen)$/i;
  const no = text => { throw Object.assign(new Error(text), { plain: true }); };       // plain = a sentence for the player
  const starts = (b, ...v) => v.every((x, i) => b[i] === x);
  const isZip = b => starts(b, 0x50, 0x4B, 3, 4) || starts(b, 0x50, 0x4B, 5, 6);
  const isPacked = b => isZip(b) || starts(b, 0x50, 0x4B, 7, 8) || starts(b, 0x37, 0x7A, 0xBC, 0xAF) || starts(b, 0x52, 0x61, 0x72, 0x21);   // zip, 7z, rar
  // the last part of the path, without control signs and signs that turn the writing direction
  const plainName = n => n.split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff\ufffd]/g, "").slice(-120);

  function crc32(b) {
    let c = -1;
    for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); }
    return ~c >>> 0;
  }
  async function unpack(bytes, size) {                                                 // never holds more than size + one piece
    const out = new Uint8Array(size), r = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    let at = 0;
    for (;;) {
      const { done, value } = await r.read(); if (done) break;
      if (at + value.length > size) { r.cancel().catch(() => {}); no("This .zip is damaged: a file in it is larger than it says."); }
      out.set(value, at); at += value.length;
    }
    if (at !== size) no("This .zip is damaged: a file in it is cut short.");
    return out;
  }

  function list(b, want = GAME) {                                                      // the games (or what is wanted) in a zip, from the list at its end
    const v = new DataView(b.buffer, b.byteOffset, b.length), broken = "This .zip is damaged or not a plain .zip.";
    let end = b.length - 22; const stop = Math.max(0, end - 65535);
    while (end >= stop && !(v.getUint32(end, true) === 0x06054B50 && end + 22 + v.getUint16(end + 20, true) === b.length)) end--;
    if (end < stop) no(broken);
    const count = v.getUint16(end + 10, true), size = v.getUint32(end + 12, true); let at = v.getUint32(end + 16, true);
    if (v.getUint16(end + 4, true) || v.getUint16(end + 8, true) !== count || at + size > end) no(broken);     // several disks, zip64, wrong numbers
    if (count > MAX_ENTRIES) no("This .zip holds too many files. Please unpack it and choose one game.");
    const games = [];
    for (let i = 0; i < count; i++) {
      if (at + 46 > end || v.getUint32(at, true) !== 0x02014B50) no(broken);
      const n = v.getUint16(at + 28, true), next = at + 46 + n + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
      if (next > end) no(broken);
      const path = new TextDecoder().decode(b.subarray(at + 46, at + 46 + n)), name = plainName(path);
      if (want.test(name) && !path.startsWith("__MACOSX/")) games.push({ name, flags: v.getUint16(at + 8, true), method: v.getUint16(at + 10, true), crc: v.getUint32(at + 16, true),
        packed: v.getUint32(at + 20, true), size: v.getUint32(at + 24, true), from: v.getUint32(at + 42, true), end });
      at = next;
    }
    return games;
  }
  async function take(b, g) {
    const v = new DataView(b.buffer, b.byteOffset, b.length);
    if (g.flags & 1) no("This .zip is locked with a password. Please unpack it first.");
    if (g.method !== 0 && g.method !== 8) no("This .zip is packed in a way this page cannot read. Please unpack it first.");
    if (g.size > MAX_GAME) no("The file in this .zip is too large for a game.");
    if (g.from + 30 > g.end || v.getUint32(g.from, true) !== 0x04034B50) no("This .zip is damaged.");
    const at = g.from + 30 + v.getUint16(g.from + 26, true) + v.getUint16(g.from + 28, true);
    if (at + g.packed > g.end) no("This .zip is damaged.");
    if (g.method === 8 && typeof DecompressionStream !== "function") no("This browser cannot open a .zip. Please unpack it first.");
    const part = b.subarray(at, at + g.packed); let game;
    if (g.method === 0) { if (g.packed !== g.size) no("This .zip is damaged."); game = part.slice(); }
    else try { game = await unpack(part, g.size); } catch (x) { if (x.plain) throw x; no("This .zip is damaged: the game in it cannot be unpacked."); }
    if (crc32(game) !== g.crc) no("This .zip is damaged: the game in it has changed.");
    return game;
  }

  function check(name, b) {                                                            // says which core plays it
    if (isPacked(b)) no("There is another packed file inside. Please unpack it first.");
    if (/\.nes$/i.test(name)) { if (b.length < 16 + 8192 || !starts(b, 0x4E, 0x45, 0x53, 0x1A)) no("This .nes file is damaged or not a game."); return "nes"; }
    if (/\.gba$/i.test(name)) { if (b.length < 0xC0 || b[3] !== 0xEA || b[0xB2] !== 0x96) no("This .gba file is damaged or not a game."); return "gba"; }
    if (/\.sms$/i.test(name)) { if (b.length < 8192) no("This .sms file is damaged or not a game."); return "sms"; }
    // no word in the header is asked for: the first instruction must lie inside the file, at an even place
    if (/\.(md|gen)$/i.test(name)) { const at = (b[4] << 24 | b[5] << 16 | b[6] << 8 | b[7]) >>> 0; if (b.length < 0x8000 || at < 0x100 || at >= b.length || at & 1) no("This .md or .gen file is damaged or not a game."); return "md"; }
    if (b.length < 0x150) no("This file is too small to be a game.");
    return "gb";
  }
  /* file: from the file field. pick(names): asked only when a .zip holds several games, gives back the numbers of the wanted ones.
     got(game): called for each game as soon as it is read, so that never more than one is held in memory. Gives back what went wrong. */
  const some = async (file, pick, got) => {
    const zipped = isZip(new Uint8Array(await file.slice(0, 4).arrayBuffer())), wrong = [];
    if (!zipped && !GAME.test(file.name)) no("Please choose a file that ends in .gb, .gbc, .gba, .nes, .sms, .md, .gen or .zip.");
    if (file.size > (zipped ? MAX_ZIP : MAX_GAME)) no(zipped ? "This .zip is too large. Please unpack it and choose one game." : "This file is too large for a game.");
    const b = new Uint8Array(await file.arrayBuffer()); if (!zipped) { await got({ name: file.name, system: check(file.name, b), data: b }); return wrong; }
    const games = list(b).filter(g => !/\.md$/i.test(g.name) || g.size >= 0x8000);      // a README.md is no game
      if (!games.length) no("There is no .gb, .gbc, .gba, .nes, .sms, .md or .gen file in this .zip.");
    for (const i of games.length === 1 ? [0] : await pick(games.map(g => g.name))) {
      const g = games[i]; if (!g) continue;
      try { const data = await take(b, g); await got({ name: g.name, system: check(g.name, data), data }); } catch (x) { if (!x.plain || games.length === 1) throw x; wrong.push(g.name + ": " + x.message); }
    }
    return wrong;
  };
  const open = async (file, pick) => {                                                 // just one: the game, or null
    let one = null; const wrong = await some(file, async names => [await pick(names)], g => { one = g; }); if (!one && wrong.length) no(wrong[0].slice(wrong[0].indexOf(": ") + 2)); return one;
  };
  return Object.assign(open, { some, isZip, list, take, crc32, no });                       // for the saves in nizbot-store.js: the same checks
})();
