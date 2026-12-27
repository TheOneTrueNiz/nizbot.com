/* NizBot Pocket: lets the player start without a network. SPDX-License-Identifier: GPL-3.0-or-later
   It keeps exactly the files make_app.py wrote, nothing else: never a game, never anything from another server. */
const STAMP = "c4529faec174", NAME = "nizbot-touch-" + STAMP, FILES = ["./", "LICENSE", "LICENSE-MIT", "LICENSE-MPL-2.0", "README.md", "THIRD-PARTY.md", "app.webmanifest", "emulatorjs/LICENSE", "emulatorjs/data/compression/extract7z.js", "emulatorjs/data/cores/mgba-legacy-wasm.data", "emulatorjs/data/cores/mgba-wasm.data", "emulatorjs/data/cores/nestopia-legacy-wasm.data", "emulatorjs/data/cores/nestopia-wasm.data", "emulatorjs/data/cores/reports/mgba.json", "emulatorjs/data/cores/reports/nestopia.json", "emulatorjs/data/emulator.css", "emulatorjs/data/loader.js", "emulatorjs/data/src/GameManager.js", "emulatorjs/data/src/compression.js", "emulatorjs/data/src/emulator.js", "emulatorjs/data/src/gamepad.js", "emulatorjs/data/src/nipplejs.js", "emulatorjs/data/src/shaders.js", "emulatorjs/data/src/socket.io.min.js", "emulatorjs/data/src/storage.js", "emulatorjs/data/version.json", "icon-192.png", "icon-512.png", "icon.svg", "nizbot-open.js", "nizbot-touch.css", "nizbot-touch.js"];
const OURS = new Set(FILES.map(f => new URL(f, registration.scope).href));
addEventListener("install", ev => ev.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))));
addEventListener("activate", ev => ev.waitUntil(caches.keys().then(all => Promise.all(all.filter(n => n.startsWith("nizbot-touch-") && n !== NAME).map(n => caches.delete(n))))));
addEventListener("fetch", ev => {
  const url = ev.request.url.split(/[?#]/)[0].replace(/index\.html$/, "");
  if (ev.request.method === "GET" && OURS.has(url)) ev.respondWith(caches.open(NAME).then(c => c.match(url)).then(r => r || fetch(ev.request)));
});
