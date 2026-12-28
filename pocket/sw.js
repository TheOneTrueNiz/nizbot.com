/* NizBot Pocket: lets the player start without a network. SPDX-License-Identifier: GPL-3.0-or-later
   It keeps exactly the files make_app.py wrote, nothing else: never a game, never anything from another server. */
const STAMP = "e00ff681642a", OURS = "nizbot-touch-", NAME = OURS + STAMP, NOTE = "nizbot-old-pages", SUMS = {"LICENSE": "a617fab6d251b3302b1cb2c1c94f52d1c584f6fcb2fc218ec1a475bc08053a61", "LICENSE-BSD-3-Clause": "bdc13a3305feb690cfb0575f866374fac21ea7f64c0f2360fe4fb81a00dc3cb3", "LICENSE-LGPL-2.1": "dc626520dcd53a22f727af3ee42c770e56c97a64fe3adb063799d8ab032fe551", "LICENSE-MIT": "b5d0298c0d37f1d452c9ed9223ba22c4018005a21e0cc758ac88e5b63e2a75d3", "LICENSE-MPL-2.0": "fab3dd6bdab226f1c08630b1dd917e11fcb4ec5e1e020e2c16f83a0a13863e85", "LICENSES-CLOWNMDEMU.txt": "243cd4b60f8c0a8c297605196f860e77ec96eb703c93407cffd0680c17b5bc10", "README.md": "129bdc89b555a96a327b584d9d5f3ce7a867ae17dfc634bbd182f06bd0c62fac", "THIRD-PARTY.md": "0bd7b257aa0ce0f3f208f926d288f2b79be9b2ba99fb2986394c24d789565251", "app.webmanifest": "3e898ebd14a6e1feb7bcc26cb193a25eb8c1110f8e69344c35240ede9d158814", "emulatorjs/LICENSE": "a617fab6d251b3302b1cb2c1c94f52d1c584f6fcb2fc218ec1a475bc08053a61", "emulatorjs/data/compression/extract7z.js": "4ac9933b995a516cb6b3ca4027db860278372a20c21c405d93ceb1998498853a", "emulatorjs/data/cores/clownmdemu-legacy-wasm.data": "bd6e663b393aecbe9062e826990d53c851a260194f1a956a15ee05b9d46ad3a2", "emulatorjs/data/cores/clownmdemu-wasm.data": "905ccb61e8760edd1a39f046d43be04eebd41a59fc9b753165d6e602728e8e42", "emulatorjs/data/cores/mgba-legacy-wasm.data": "e300d2f368c82bf61d77c972c36e367cf16408ec3d50beede080337519a3d696", "emulatorjs/data/cores/mgba-wasm.data": "01fcaf6d4296ef1db6676e0c69400c4474e24572d0b2b99cc097e4ae885e02d7", "emulatorjs/data/cores/nestopia-legacy-wasm.data": "d3b1e6d3f0abd55a174d666303e51e06a208c257207ebeb734982a32595e1ac7", "emulatorjs/data/cores/nestopia-wasm.data": "051de1b67a5b582b8a1bac6b99471d4f9f883ce3b3603d00330c1a066e546375", "emulatorjs/data/cores/reports/clownmdemu.json": "61f59c5075295fc2475af0d7b53b016ae79d8e6eacedc345f7894eb2de79f085", "emulatorjs/data/cores/reports/mgba.json": "08219f6c855a9d996f04ed21169bb0c5ac64d469a8a536468b9876205b5c268d", "emulatorjs/data/cores/reports/nestopia.json": "b85bf8f126f0f0a08ee4fac3e0d358c32da5a5db918b4bee4bd610dd445dc5ef", "emulatorjs/data/cores/reports/smsplus.json": "804d0902bfab64c87923312b3579221017eebb2d0fb3253b8b29b9e3115213a1", "emulatorjs/data/cores/smsplus-legacy-wasm.data": "1030897990a46ec4b8d3557b1274f77d86cc18c32f41b09873594b4d80e8f1b9", "emulatorjs/data/cores/smsplus-wasm.data": "7879304e59053daab6d2eb466516068d021859c2733c8945879c074436fe5ca4", "emulatorjs/data/emulator.css": "0ba5b1ce183b6ecb95c17e54e89fbae77697ebb94ec23caca5fd19f9b569defe", "emulatorjs/data/loader.js": "69e0903bf1e2f62ced78895e7e511fa26e11316f7eb734925c35e919ba1287b2", "emulatorjs/data/src/GameManager.js": "f026130eda3648557498c54c70cbb5b36fd71b088e7e42e5a13e413aab11d888", "emulatorjs/data/src/compression.js": "bd6723ec29fee8de81118cfbddfcb53301b8f41f7c6fb22c2de44dedbf111c2c", "emulatorjs/data/src/emulator.js": "7ee0037fb05092f76fe5ec89cb75e49b60eb44bf1941132b015d5c50cc676083", "emulatorjs/data/src/gamepad.js": "27707ee9256cf3e1a6f32d1c3c42f2aed991d637773699fff566008229cc09c8", "emulatorjs/data/src/nipplejs.js": "cf745190f5dc5db942ad54f5683d56c6d6da445646f4b4fc23c049c9985a04df", "emulatorjs/data/src/shaders.js": "eca67d41801098bbd7bac701ccf011e42e4e30b66ccaf390da613b06f939e9e9", "emulatorjs/data/src/socket.io.min.js": "b0e735814f8dcfecd6cdb8a7ce95a297a7e1e5f2727a29e6f5901801d52fa0c5", "emulatorjs/data/src/storage.js": "06759f310bb2d782d2728e1d3417a0d8f613eff935d2959c1a705670041a6f2e", "emulatorjs/data/version.json": "d8991427000a96fb97daefdb62178071e9bbff911760706148e584ae8d69f9e7", "first.png": "564516bb901116a16ff6c195bdc2f7584fe86b51b6ad96ff1b8ede877b876c10", "icon-192.png": "e8303df23405072bd0ab612db356817acf1dd19404cba7955fae89ce1eed4e09", "icon-512.png": "c9b5428a117d6fd2ff77e94e94154b112051e0a4c22e2fd16d8bcdd796374332", "icon.svg": "772a1f225da57d5c5cecd3dfda2c79f33099754c9d5e71ee7d913068a6edae76", "./": "a766f51cb389301f1b6e9f5c18fad3a2d5285ff3ad4f6131830157940ffcf834", "look-brass.webp": "118d4bc2ebc5c4dec00fba9e8e7c4cf96bee55c3bab01b686099aee30e3a0e30", "look-glass.webp": "a0ad87293b29c27be973f75b06b584b4b000d54755577156848831cc9114cee6", "look-robot.webp": "3dd47be33a5913cd06f9c1d104bf92795fb00365d66f039831472af51569cdbc", "look-walnut.webp": "8f9a033d96395a0e2620c82fcbc55711667af2e4a64eeabd2652fbeeded8b20b", "nizbot-case.css": "2940e1ba54bdae63a16a0b2f1f3bd83deb3af418cd337240dd86a5839b2a54bd", "nizbot-door.css": "f0f22fd9f78ffa7b3233a05e7da3b64c143450d56727f97b77838179ea1336ec", "nizbot-door.js": "50edda5dac67d169c70ed0a8e19318d49f34dc4fd534b3db336272e87689fed8", "nizbot-house.js": "74407b2e0f5793a8b9b4855284e42bc61c665d6c2402e235193154ca46dd04bc", "nizbot-keep.js": "2c69d8693bbe75a7c04592c8fc21e25e68168b22201c894f247b6c0ff58727be", "nizbot-look-brass.css": "ac97101edc0cbe4d14e2096a4ff9503cba082fad59178359cecc65c6315a6d59", "nizbot-look-glass.css": "caa162abf0a190837bad6745c1610427b664f8a4db0af910f7c59f8e341c9c78", "nizbot-look-robot.css": "b2c1fada4ece01b5c7cb767dcbc95fa34c0960460f1e86c11c34615596fb4fcd", "nizbot-look-walnut.css": "f0dd934e8bb6dffd20d820fc2c7db512a510515d0c0106c843d354826a940dcd", "nizbot-looks.js": "18b2f6fdfc5b206f898a4cc56f7037aabff6555765f38c6abef7c8bf14bb937d", "nizbot-open.js": "f1590bd6a7ba8b2e8a547a77dbaea55cfbd3d3b7ae4191fc4f925072380ed061", "nizbot-store.js": "d3f31039a6ae158bf75a52f6c6421e5b1f441e286c8fd3fce01f69cec77e1866", "nizbot-touch.css": "36c9c2489ac885809388332d42a844d935065544a03a18b7b94c17dd8bd40cb5", "nizbot-touch.js": "3e2379b4a0b54239513eec6d4773bc4fa3b62c6b45d9e49ac769805805f5d5ae", "nizbot-words.js": "9632944930b82509076d1044c970b988ce13710ba7173a422e1fd88086619c21"};
// versions before 0.7.1 cannot say "A new version is ready": there this one takes over by itself. To be dropped in March 2027
const EARLY = ["2090ec4e89c0", "fe8e7e71eeaa", "c4529faec174", "3450d82c25e7", "d3afd23c465a"].map(s => OURS + s);
const at = f => new URL(f, registration.scope).href, stores = async () => (await caches.keys()).filter(n => n.startsWith(OURS) && n !== NAME);      // oldest first
const sum = async r => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer()))].map(x => x.toString(16).padStart(2, "0")).join("");

/* One file after the other, each looked at before it is put away. So a download that was cut off goes on where it stopped, what did not change
   comes from the older store, and files of two versions are never mixed, not even while a new one is just being put on the server.
   A version is ready without the engines it could not find here (most of the megabytes): they follow, one by one, or with the first game that needs one. */
const big = f => /\/cores\/.*\.data$/.test(f), order = (a, b) => /legacy/.test(b[0]) - /legacy/.test(a[0]);      // the "legacy" build is the one the player takes
async function fill(engines) {
  const mine = await caches.open(NAME), older = await Promise.all((await stores()).map(n => caches.open(n))), todo = Object.entries(SUMS).sort(order); let failed = null;
  const some = async () => {
    for (let x; x = todo.shift();) try {
      const url = at(x[0]); let got = null; if (await mine.match(url)) continue;
      for (const c of older) { const r = await c.match(url); if (r && await sum(r.clone()) === x[1]) { got = r; break; } }
      if (!got && big(x[0]) && !engines) continue;
      if (!got) { got = await fetch(new Request(url, { cache: "reload" })); if (!got.ok || await sum(got.clone()) !== x[1]) throw new Error("not the file of this version: " + x[0]); }
      await mine.put(url, got);
    } catch (e) { failed = e; }
  };
  await Promise.all(engines ? [some()] : [some(), some(), some()]); if (failed) throw failed;                // the next visit goes on from here
}
addEventListener("install", ev => ev.waitUntil(fill(false).then(stores).then(all => { if (all.some(n => EARLY.includes(n))) skipWaiting(); })));
/* The browser changes to a new version only when this one has nothing left to do. So work that can wait is let go when the page says "stop". */
let halt; const halted = new Promise(r => { halt = r; }), later = work => Promise.race([work, halted]);
addEventListener("message", ev => { if (ev.data === "now") skipWaiting(); if (ev.data === "stop") halt(); if (ev.data === "rest") ev.waitUntil(later(rest())); });         // "now" only when the player has tapped "Tap to use it"

/* A page that is open while this one takes over, perhaps in the middle of a game, goes on with the files of its own version until it is closed.
   Its store is the oldest one: whoever takes over clears away all others. */
let note = null;
const old = () => note = note || caches.match(at("pages"), { cacheName: NOTE }).then(r => r ? r.json() : { ids: [] }).catch(() => ({ ids: [] }));
const windows = async () => (await clients.matchAll({ type: "window", includeUncontrolled: true })).map(c => c.id);
addEventListener("activate", ev => ev.waitUntil((async () => {
  const all = await stores(), ids = await windows(), was = ids.length ? all[0] : undefined; note = null;
  if (was) await (await caches.open(NOTE)).put(at("pages"), new Response(JSON.stringify({ was, ids }))); else await caches.delete(NOTE);
  await Promise.all(all.filter(n => n !== was).map(n => caches.delete(n)));
})()));
async function tidy() { const o = await old(); if (!o.was) return; const now = await windows(); if (o.ids.some(i => now.includes(i))) return; note = null; await caches.delete(NOTE); await caches.delete(o.was); }
let filling = null; const rest = () => filling = filling || fill(true).catch(() => { }).finally(() => { filling = null; });
async function answer(ev) {
  const url = ev.request.url.split(/[?#]/)[0].replace(/index\.html$/, ""), o = await old(), past = ev.request.mode !== "navigate" && o.ids.includes(ev.clientId);
  const store = await caches.open(past ? o.was : NAME), there = await store.match(url); if (there) return there;
  const r = await fetch(ev.request), want = past ? null : SUMS[url.slice(registration.scope.length)];
  if (want && r.ok) { const copy = r.clone(); ev.waitUntil(sum(r.clone()).then(s => s === want && store.put(url, copy)).catch(() => { })); }
  return r;
}
addEventListener("fetch", ev => {
  if (ev.request.method !== "GET" || !ev.request.url.startsWith(registration.scope)) return;
  if (ev.request.mode === "navigate") ev.waitUntil(later(new Promise(r => setTimeout(r, 3000)).then(tidy).then(rest)));      // by then the page before this one is gone
  ev.respondWith(answer(ev));
});
